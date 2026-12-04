var mic=null,voiceCalls=new Map(),voicePending=false;
var voiceStatus='Voice off',voiceRetry=new Map();
var blockedAudio=new Set();
var voiceMuted=false,voiceDeafened=false,voiceAutoplayBlocked=false,voiceSpeaking=new Set();

function voiceStateKind(){
  if(!mic)return 'idle';
  var s=(voiceStatus||'').toLowerCase();
  if(s.includes('failed')||s.includes('timed out')||s.includes('blocked'))return 'error';
  if(s==='voice connected')return 'connected';
  return 'connecting';
}

function renderVoiceUI(){
  var panel=document.getElementById('voicePanel');
  if(!panel)return;
  panel.hidden=!mic;
  panel.dataset.state=voiceStateKind();
  var st=document.getElementById('voiceStatus');
  if(st)st.textContent=voiceStatus||'Voice off';
  var playBtn=document.getElementById('voicePlay');
  if(playBtn)playBtn.hidden=!voiceAutoplayBlocked;
  var muteBtn=document.getElementById('voiceMute');
  if(muteBtn){
    muteBtn.setAttribute('aria-pressed',String(voiceMuted));
    muteBtn.textContent=voiceMuted?'Unmute':'Mute';
    muteBtn.classList.toggle('is-active',voiceMuted);
  }
  var deafenBtn=document.getElementById('voiceDeafen');
  if(deafenBtn){
    deafenBtn.setAttribute('aria-pressed',String(voiceDeafened));
    deafenBtn.textContent=voiceDeafened?'Undeafen':'Deafen';
    deafenBtn.classList.toggle('is-active',voiceDeafened);
  }
  var peersEl=document.getElementById('voicePeers');
  if(peersEl&&mic){
    var chips=[];
    var selfName=(V&&V.players&&V.players[V.you]?V.players[V.you].name:'You');
    var selfSpeaking=!voiceMuted&&voiceSpeaking.has('self');
    chips.push('<span class="voice-chip'+(selfSpeaking?' speaking':'')+(voiceMuted?' muted':'')+'">'+esc(selfName)+' (you)</span>');
    if(V&&V.players){
      V.players.forEach(function(p,i){
        if(i===V.you||p.offline||!p.voiceId)return;
        if(!voiceCalls.has(p.voiceId))return;
        var sp=!voiceDeafened&&voiceSpeaking.has(p.voiceId);
        chips.push('<span class="voice-chip'+(sp?' speaking':'')+'">'+esc(p.name)+'</span>');
      });
    }
    peersEl.innerHTML=chips.join('');
  }
}

function setVoiceSpeaking(id,active){
  var key=id||'self';
  if(active)voiceSpeaking.add(key);else voiceSpeaking.delete(key);
  renderVoiceUI();
}

function voiceNote(s){
  voiceStatus=s;
  renderVoiceUI();
}

function voiceAllowed(id){return !!V?.players.some(p=>!p.offline&&p.voiceId===id)}

function setupVoice(){
  const owner=peer;
  owner.on('call',call=>{
    if(peer!==owner||!mic||!voiceAllowed(call.peer)||owner.id<call.peer||voiceCalls.has(call.peer)){call.close();return}
    attachVoice(call);
    try{call.answer(mic)}catch(e){dropVoice(call);voiceNote('Voice answer failed; retrying')}
  });
}

function dropVoice(call){
  if(voiceCalls.get(call.peer)===call)voiceCalls.delete(call.peer);
  voiceSpeaking.delete(call.peer);
  try{call.close()}catch(e){}
  renderVoiceUI();
}

function attachVoice(call){
  if(!call)throw Error('No media connection');
  voiceCalls.set(call.peer,call);
  let audio=document.createElement('audio');
  audio.autoplay=true;
  audio.playsInline=true;
  audio.controls=false;
  audio.hidden=true;
  audio.muted=voiceDeafened;
  document.getElementById('voiceAudio').appendChild(audio);
  let timer=setTimeout(()=>{voiceNote('Voice connection timed out; retrying');dropVoice(call);cleanup()},15000);
  function cleanup(){
    clearTimeout(timer);
    if(voiceCalls.get(call.peer)===call)voiceCalls.delete(call.peer);
    voiceSpeaking.delete(call.peer);
    blockedAudio.delete(audio);voiceAutoplayBlocked=blockedAudio.size>0;audio.remove();
    renderVoiceUI();
  }
  call.on('stream',stream=>{
    clearTimeout(timer);
    audio.srcObject=stream;
    audio.muted=voiceDeafened;
    voiceNote('Voice connected');
    audio.play().then(()=>{
      voiceAutoplayBlocked=false;
      renderVoiceUI();
    }).catch(()=>{
      voiceAutoplayBlocked=true;
      voiceNote('Audio blocked — tap Enable audio');
    });
  });
  call.on('close',cleanup);
  call.on('error',()=>{cleanup();dropVoice(call);voiceNote('Voice connection failed; retrying')});
  renderVoiceUI();
}

function syncVoice(){
  if(!mic||!peer?.id||!V||reconnectUntil)return;
  let ids=V.players.filter(p=>!p.offline).map(p=>p.voiceId).filter(id=>id&&id!==peer.id);
  for(let [id,c] of voiceCalls)if(!ids.includes(id))dropVoice(c);
  for(let id of ids)if(peer.id<id&&!voiceCalls.has(id)&&Date.now()-(voiceRetry.get(id)||0)>=5000){
    voiceRetry.set(id,Date.now());
    try{attachVoice(peer.call(id,mic))}catch(e){voiceNote('Voice call failed; retrying')}
  }
}

function toggleMute(){
  if(!mic)return;
  voiceMuted=!voiceMuted;
  mic.getAudioTracks().forEach(t=>{t.enabled=!voiceMuted});
  if(voiceMuted)voiceSpeaking.delete('self');
  renderVoiceUI();
}

function toggleDeafen(){
  if(!mic)return;
  voiceDeafened=!voiceDeafened;
  for(let a of document.querySelectorAll('#voiceAudio audio'))a.muted=voiceDeafened;
  renderVoiceUI();
}

async function toggleVoice(){
  if(voicePending)return;
  if(mic){
    mic.getTracks().forEach(t=>t.stop());
    mic=null;
    voiceMuted=false;
    voiceDeafened=false;
    voiceAutoplayBlocked=false;
    voiceSpeaking.clear();
    for(let c of [...voiceCalls.values()])dropVoice(c);
    voiceRetry.clear();blockedAudio.clear();
    voiceNote('Voice off');
    render();
    return;
  }
  voicePending=true;
  try{
    mic=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true},video:false});
    voiceMuted=false;
    voiceDeafened=false;
    voiceAutoplayBlocked=false;
    voiceNote('Connecting voice…');
    syncVoice();
    render();
  }catch(e){
    toast('Microphone unavailable or permission denied');
  }finally{
    voicePending=false;
  }
}

setInterval(syncVoice,5000);
document.getElementById('voicePlay')?.addEventListener('click',()=>{
  var els=[...document.querySelectorAll('#voiceAudio audio')];
  if(!els.length){voiceAutoplayBlocked=false;renderVoiceUI();return}
  Promise.all(els.map(a=>a.play())).then(()=>{
    voiceAutoplayBlocked=false;
    voiceNote('Voice connected');
  }).catch(()=>{
    voiceAutoplayBlocked=true;
    voiceNote('Audio blocked — tap Enable audio again');
  });
});
document.getElementById('voiceMute')?.addEventListener('click',toggleMute);
document.getElementById('voiceDeafen')?.addEventListener('click',toggleDeafen);
document.getElementById('voiceLeave')?.addEventListener('click',toggleVoice);

