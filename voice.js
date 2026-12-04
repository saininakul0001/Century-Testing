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

var remoteAudio=new Map();
function renderVoiceUI(){
 const panel=document.getElementById('voicePanel'),toggle=document.getElementById('voiceToggle'),bar=document.getElementById('voiceBar');
 panel.hidden=!(V&&V.room);if(panel.hidden){panel.classList.remove('open');bar.inert=true;bar.setAttribute('aria-hidden','true');toggle.setAttribute('aria-expanded','false');}
 const connected=[...remoteAudio.values()].some(a=>a.srcObject?.getAudioTracks().some(t=>t.readyState==='live'&&!t.muted)&&!a.paused);
 const state=!mic?'disconnected':voiceMuted?'muted':connected?'connected':'connecting';
 panel.dataset.state=state;toggle.setAttribute('aria-label','Voice chat: '+state);toggle.classList.toggle('speaking',!voiceMuted&&voiceSpeaking.has('self'));
 document.getElementById('voiceStatus').textContent=voiceStatus;
 for(const id of ['voiceJoin','voiceMute','voiceDeafen','voiceLeave','voicePlay'])document.getElementById(id).hidden=id==='voiceJoin'?!!mic:id==='voicePlay'?!(mic&&blockedAudio.size):!mic;
 for(const [id,active,label,undo] of [['voiceMute',voiceMuted,'Mute','Unmute'],['voiceDeafen',voiceDeafened,'Deafen','Undeafen']]){const el=document.getElementById(id);el.textContent=active?undo:label;el.setAttribute('aria-pressed',String(active));el.classList.toggle('is-active',active);}
}
function setVoiceSpeaking(id,active){
  var key=id||'self';
  if(voiceSpeaking.has(key)===!!active)return;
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
  const audio=remoteAudio.get(call.peer);if(audio){remoteAudio.delete(call.peer);blockedAudio.delete(audio);audio.srcObject=null;audio.remove();voiceAutoplayBlocked=blockedAudio.size>0;}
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
  document.getElementById('voiceAudio').appendChild(audio);remoteAudio.set(call.peer,audio);
  let timer=setTimeout(()=>{voiceNote('Voice connection timed out; retrying');dropVoice(call);cleanup()},15000);
  function cleanup(){
    clearTimeout(timer);
    if(voiceCalls.get(call.peer)===call)voiceCalls.delete(call.peer);
    voiceSpeaking.delete(call.peer);
    if(remoteAudio.get(call.peer)===audio)remoteAudio.delete(call.peer);blockedAudio.delete(audio);voiceAutoplayBlocked=blockedAudio.size>0;audio.remove();
    renderVoiceUI();
  }
  call.on('stream',stream=>{
    clearTimeout(timer);
    if(voiceCalls.get(call.peer)!==call)return;
    audio.srcObject=stream;
    audio.muted=voiceDeafened;
    voiceNote('Remote audio received');
    audio.play().then(()=>{
      blockedAudio.delete(audio);voiceAutoplayBlocked=blockedAudio.size>0;
      renderVoiceUI();
    }).catch(()=>{
      if(remoteAudio.get(call.peer)!==audio)return;
      blockedAudio.add(audio);voiceAutoplayBlocked=true;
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
  if(voicePending||(!mic&&!V?.room))return;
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
document.getElementById('voicePlay').addEventListener('click',async()=>{await Promise.allSettled([...blockedAudio].map(async a=>{await a.play();blockedAudio.delete(a)}));voiceAutoplayBlocked=blockedAudio.size>0;renderVoiceUI()});
document.getElementById('voiceToggle').addEventListener('click',function(){const panel=document.getElementById('voicePanel'),bar=document.getElementById('voiceBar');const open=panel.classList.toggle('open');bar.inert=!open;bar.setAttribute('aria-hidden',String(!open));this.setAttribute('aria-expanded',String(open))});
document.getElementById('voiceJoin').addEventListener('click',toggleVoice);
document.getElementById('voiceMute').addEventListener('click',toggleMute);
document.getElementById('voiceDeafen').addEventListener('click',toggleDeafen);
document.getElementById('voiceLeave').addEventListener('click',toggleVoice);
// Local microphone activity only; no recording or transmission beyond existing voice calls.
var meterContext=null,meterStream=null,meter=null,meterData=null;
setInterval(()=>{if(!mic||voiceMuted){voiceSpeaking.delete('self');if(!mic&&meterContext){meterContext.close().catch(()=>{});meterContext=null;meterStream=null;meter=null;}return;}try{if(meterStream!==mic){if(meterContext)meterContext.close().catch(()=>{});const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;meterContext=new AC();meterStream=mic;meter=meterContext.createAnalyser();meter.fftSize=512;meterData=new Float32Array(512);meterContext.createMediaStreamSource(mic).connect(meter);meterContext.resume().catch(()=>{});}meter.getFloatTimeDomainData(meterData);setVoiceSpeaking('self',Math.sqrt(meterData.reduce((s,x)=>s+x*x,0)/meterData.length)>.035);}catch(e){}},200);
