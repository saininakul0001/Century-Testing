function syncSelection(hand){
  var validIds={};
  for(var i=0;i<hand.length;i++)validIds[cid(hand[i])]=true;
  var clean=[],seen={};
  for(var j=0;j<sel.length;j++){
    var id=sel[j];
    if(validIds[id]&&!seen[id]){seen[id]=true;clean.push(id)}
  }
  sel=clean;
  return hand.filter(c=>seen[cid(c)]);
}
function render(){
  drawChat();if(typeof renderVoiceUI==="function")renderVoiceUI();
  var h="",a=$("app");if(V)saveHistory();
  if(!V&&connecting){a.innerHTML='<section><h2>Connecting to multiplayer…</h2><p>' +esc(networkStage)+'</p><p id="networkClock"></p><button type="button" data-a="cancelConnect">Cancel</button></section>';return}
  if(!V){
    var nm="";try{nm=localStorage.getItem(storageKey("c-name"))||""}catch(e){}
    h=(networkMessage?'<section role="alert"><b>Connection failed</b><p>'+esc(networkMessage)+'</p></section>':'')+'<header class="hero"><span class="eyebrow">♠ &nbsp; PRIVATE TABLES · REAL FRIENDS &nbsp; ♠</span><h1>Century</h1><p>Keep your hand low. Make every move count.</p></header><section class="identity"><label for="nm">Player identity</label><input id="nm" maxlength="14" value="'+esc(nm)+'" placeholder="Your name"><label>Avatar <select id="avatar"><option>♠</option><option>♥</option><option>♦</option><option>♣</option><option>★</option></select></label></section><div class="launcher"><section class="mode"><span class="mode-icon">♜</span><h2>Play vs Computer</h2><p>Practice at your own pace.</p><label for="nb">Opponents</label><select id="nb">'+[1,2,3,4,5,6,7,8,9].map(n=>"<option>"+n+"</option>").join("")+'</select><button type="button" data-a="solo">Start solo match</button></section><section class="mode"><span class="mode-icon">♣</span><h2>Play with Friends</h2><p>Your friends. Your private table.</p><button type="button" data-a="create">Create private room</button><div class="row join-row"><input id="rc" maxlength="5" aria-label="Room code" placeholder="Room code"><button type="button" class="ghost" data-a="join">Join room</button></div></section></div><details class="drawer"><summary>Game rules &amp; match settings</summary>'+settings(normalize())+'</details><div class="launcher secondary"><details class="drawer"><summary>Stats &amp; match history</summary>'+statsHTML()+'<p>'+history().length+' played · '+history().filter(x=>x.win).length+' won</p>'+history().slice(0,30).map(x=>'<p>'+esc(x.date.slice(0,10))+' · '+(x.win?'Win':'Loss')+' · '+esc(x.score)+' points · '+esc(x.players.map(p=>p.name+': '+p.score).join(', '))+'</p>').join('')+'</details><section><h3>Manual scorekeeper</h3><p>Keep score at a physical table.</p><a class="link-cta" href="scorekeeper.html">Open scorekeeper →</a></section></div><details class="drawer"><summary>Quick rules &amp; card values</summary><p>K = 0 · A = 1 · 2–10 = face value · J/Q = 10</p><p>Throw a single card, a pair, or three consecutive cards of one suit. Draw from the deck or last thrown cards. Call SHOW when your total is within the configured limit (default 5). Lowest score wins.</p></details>';
    a.innerHTML=h;if(typeof inviteCode==="function")$("rc").value=inviteCode(location.href);return
  }
  if(reconnectUntil&&Date.now()>=reconnectUntil){a.innerHTML='<section><h2>Reconnection expired</h2><button type="button" data-a="leave">Return home</button></section>';return}
  if(reconnectUntil){a.innerHTML='<section><h2>Offline — reconnecting</h2><p id="reconnectClock"></p><button type="button" data-a="leave">Leave</button></section>';return}
  if(V.ended){a.innerHTML='<section><h2>'+ (V.ended.cancelled?'Match cancelled':'Winner: '+esc(V.ended.winner.join(' & ')))+'</h2><button type="button" data-a="leave">Return home</button></section>';return}
  if(V.pause){a.innerHTML='<section><h2>Game paused</h2>'+V.players.map(p=>'<p>'+esc(p.name)+' — '+(p.offline?'Offline':'Online')+' · '+esc(p.score)+'</p>').join('')+'<p id="reconnectClock"></p>'+(V.you===0&&Date.now()>=V.pause.until?'<button type="button" data-a="resumeOffline">Resume without offline players</button><button type="button" data-a="endOffline">Declare winner</button>':'')+'<button type="button" data-a="leave">Leave</button></section>';return}
  var me=V.you,my=V.players[me],mine=V.phase==="play"&&V.turn===me;
  var key=V.round+":"+V.phase;if(key!==lastKey){sel=[];lastKey=key}
  h='<div class="top"><span>'+(V.room?"Connected room <b>"+esc(V.room)+"</b> · ":"")+"Round "+(V.round+1)+'</span><div class="row"><button type="button" class="ghost" data-a="sound">Sound '+(soundOn?'on':'off')+'</button><button type="button" class="ghost" data-a="leave">Leave</button></div></div>';
  if(V.phase==="lobby"){
    h+='<div class="lobby-grid"><section class="invitation"><h2>Invite friends</h2><p class="hint">Share this Room ID with friends:</p><div class="code">'+esc(V.room||"")+'</div><button type="button" data-a="copyRoom">Copy room code</button>'+(typeof inviteHTML==="function"?inviteHTML(V.room):"")+'</section><section class="roster"><h3>Table roster ('+V.players.length+"/"+V.cfg.max+")</h3><ul>"+
    V.players.map((p,i)=>"<li><span class=\"seat-avatar\">"+esc(p.avatar||"♠")+"</span> "+esc(p.name)+(p.bot?" (computer)":"")+(i===0?" · host":"")+"</li>").join("")+"</ul>";
    h+=me===0?'<details class="drawer"><summary>Room settings</summary>'+settings(V.cfg)+'</details><button type="button" data-a="settings">Apply settings</button><div class="row"><button type="button" class="ghost" data-a="addbot">Add computer</button><button type="button" class="ghost" data-a="rmbot">Remove computer</button><button type="button" data-a="start">Start game</button></div>':'<p class="hint">Waiting for the host to start…</p>';
    a.innerHTML=h+"</section></div>";return
  }
  h+='<p id="countdown" role="status"></p><div class="tabletop '+(dealtRound!==V.round?'deal':'')+'"><div class="opps">'+V.players.map((p,i)=>'<div class="opp'+(V.phase==="play"&&i===V.turn?" turn":"")+'"><b>'+esc(p.avatar||"♠")+" "+esc(p.name)+(i===me?" (you)":"")+"</b><span>"+esc(p.n)+' cards</span><div class="mini-hand">'+(i===me?'':'<i></i>'.repeat(p.n))+'</div><span class="sc">'+esc(p.score)+"</span></div>").join("")+"</div>";
  h+='<section class="mid"><div><small>Deck</small><button type="button" class="card back" data-a="deck" aria-label="Draw from deck">'+esc(V.deckN)+'</button></div><div><small>Last thrown</small><div class="row">'+
  (V.last.length?V.last.map(c=>cardH(c,'data-take="'+esc(cid(c))+'"')).join(""): '<span class="hint">NIL</span>')+'</div></div></section><p class="log">'+esc(V.log||"")+"</p>";
  var hand=my.hand.slice().sort((x,y)=>x.r-y.r||x.s-y.s),t=total(hand),cs=syncSelection(hand);
  if(V.phase==="play"){
    h+='<div class="row hand">'+hand.map(c=>cardH(c,'data-sel="'+esc(cid(c))+'"',sel.indexOf(cid(c))>-1?"sel":"")).join("")+"</div>";
    var m=!mine?"Waiting for "+esc(V.players[V.turn].name)+"…":!cs.length?("Choose any single card, a pair, or a valid sequence. "+(V.cfg.hints?"Higher-value throws are optional suggestions. ":"")+"Then tap the deck or a card on the table to draw."):valid(hand,cs)?"Valid throw. Now tap the deck or a card on the table.":"Not a valid throw: any single card, a pair, or 3 in a row of one suit.";
    if(pendingAction)m="Processing move — waiting for host…";
    h+='<p class="hint">' +(pendingAction?"Waiting for host… ":"")+'Your total: <b>'+t+"</b>. "+m+"</p>"+((mine&&(cs.length||t<=V.cfg.show))?'<div class="action-bar">'+(cs.length?'<button type="button" class="ghost" data-a="clearSel">Clear selection</button>':'')+(t<=V.cfg.show?'<button type="button" data-a="show">Call show</button>':'')+'</div>':'')
  }else{
    var r=V.result;
    h+='<section><h3>'+esc(r.showerName||V.players[r.shower]?.name||"Departed player")+" called show: "+(r.ok?"successful":"cut")+'</h3><table><tr><th>Player</th><th>Hand</th><th>Total</th><th>Pts</th></tr>'+
    V.players.map((p,i)=>"<tr><td>"+esc(p.name)+"</td><td>"+cstr(r.hands[i])+"</td><td>"+esc(r.totals[i])+"</td><td>"+(r.pts[i]>0?"+":"")+esc(r.pts[i])+"</td></tr>").join("")+"</table>";
    if(V.phase==="over"){h+="<h3>Tournament: "+esc(V.match)+" / "+V.cfg.matches+"</h3>"+V.players.map((p,i)=>"<p>"+esc(p.name)+": "+esc(V.standings[i])+" tournament points</p>").join("");if(V.match>=V.cfg.matches&&V.cfg.matches>1)h+="<h3>Champion: "+esc(V.players.filter((p,i)=>champions(V).includes(i)).map(p=>p.name).join(" & "))+"</h3>";var mn=Math.min(...V.players.map(p=>p.score));h+="<h3>Game over. Winner: "+esc(V.players.filter(p=>p.score===mn).map(p=>p.name).join(" & "))+" ("+mn+")</h3>"}
    h+=me===0?'<button type="button" data-a="'+(V.phase==="over"?"newgame":"next")+'">'+(V.phase==="over"?"New game":"Next round")+"</button>":'<p class="hint">Waiting for the host…</p>';
    h+="</section>"
  }
  a.innerHTML=h+"</div>";dealtRound=V.round;if(pendingAction)a.querySelectorAll("[data-sel],[data-take],[data-a=deck],[data-a=show],[data-a=clearSel]").forEach(b=>b.disabled=true);if(V.phase==="over")a.querySelector(".tabletop").classList.add("celebrate")
}
$("app").addEventListener("click",e=>{
  var b=e.target.closest("button");if(!b)return;var d=b.dataset;
  if(d.a==="cancelConnect"){cancelNetwork();return}
  if(d.a==="copyInvite"||d.a==="shareInvite"){shareInvite(d.a==="shareInvite");return}
  if(d.a==="copyRoom"){copyRoom();return}
  if(d.a==="leave"){location.reload();return}
  if(!V){
    if(!["solo","create","join"].includes(d.a))return;
    avatar=$("avatar").value;name=($("nm").value.trim()||"Player").slice(0,14);try{localStorage.setItem(storageKey("c-name"),name)}catch(x){}
    if(d.a==="solo"){host=true;G=newG();G.cfg=readCfg();if(+$ ("nb").value+1>G.cfg.max){toast("Increase max players");return}for(var i=1;i<=+$("nb").value;i++)G.players.push({name:uniqueName("Bot "+i),bot:true,score:0,hand:[]});var err=ctl({t:"start"});if(err){G=null;toast(err);return}push()}
    else if(d.a==="create"){host=true;G=newG();G.cfg=readCfg();tryPeer()}
    else{var c=$("rc").value.trim();if(c.length<5){toast("Enter the 5-character Room ID");return}joinRoom(c)}
    return
  }
  var mine=V.phase==="play"&&V.turn===V.you;
  if(d.a==="voice"){toggleVoice();return}
  if(d.a==="sound"){soundOn=!soundOn;cardSound();render();return}
  if(pendingAction&&(d.sel||d.take||["deck","show","clearSel"].includes(d.a))){toast("Waiting for host…");return;}
  if(d.a==="clearSel"){sel=[];render();return}
  if(d.sel){cardSound();var k=sel.indexOf(d.sel);if(k>-1)sel.splice(k,1);else sel.push(d.sel);render();return}
  if(d.a==="deck"||d.take){
    if(!mine){toast("Not your turn");return}
    var hand=V.players[V.you].hand,cs=syncSelection(hand);
    if(!cs.length){render();toast("Select cards to throw first");return}
    if(!valid(hand,cs)){toast("Invalid throw — clear or change selection");return}
    cardSound();send({t:"throw",ids:sel.slice(),src:d.take?"last":"deck",take:d.take||null});return
  }
  if(d.a==="leave"){location.reload();return}
  if(d.a==="settings"){send({t:"settings",cfg:readCfg()});return}if(d.a)send({t:d.a})
});
setInterval(()=>{let nc=$("networkClock");if(nc)nc.textContent=Math.max(0,Math.ceil((networkEnd-Date.now())/1000))+" seconds remaining";if(host&&G?.pause&&Date.now()>=G.pause.until){if(G.players.filter(p=>!p.offline).length<2){resolveOffline("endOffline");advanceToken();push()}else if(!G.pause.expired){G.pause.expired=true;advanceToken();push()}}let clock=$("reconnectClock");if(clock){let until=reconnectUntil||V?.pause?.until;clock.textContent=Math.max(0,Math.ceil((until-Date.now())/1000))+" seconds remaining";}if(reconnectUntil&&Date.now()>=reconnectUntil){clearTimeout(retryT);if($("reconnectClock")&&!V?.pause)render()}let el=$("countdown");if(el)el.textContent=V?.deadline?"Turn time: "+Math.max(0,Math.ceil((V.deadline-Date.now())/1000))+"s":""},250);
render();


function appearance(){try{let x=JSON.parse(localStorage.getItem(storageKey("c-appearance"))||"{}");$("themeSelect").value=x.theme||"green";$("backSelect").value=x.back||"theme";$("lowfxToggle").checked=!!x.low}catch(e){}applyAppearance()}
function applyAppearance(){document.body.dataset.theme=$("themeSelect").value||"green";document.body.dataset.back=$("backSelect").value||"theme";document.body.classList.toggle("lowfx",$("lowfxToggle").checked);try{localStorage.setItem(storageKey("c-appearance"),JSON.stringify({theme:document.body.dataset.theme,back:document.body.dataset.back,low:$("lowfxToggle").checked}))}catch(e){}}
if($("themeSelect")&&$("backSelect")&&$("lowfxToggle")){appearance();$("themeSelect").onchange=applyAppearance;$("backSelect").onchange=applyAppearance;$("lowfxToggle").onchange=applyAppearance;}

if($("fullscreenBtn"))$("fullscreenBtn").onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.().catch(()=>{});

