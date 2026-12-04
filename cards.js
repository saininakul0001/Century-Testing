/* ---------- UI ---------- */
var soundOn=false, audioCtx, dealtRound=-1;
function cardSound(){if(!soundOn)return;try{audioCtx=audioCtx||new (window.AudioContext||window.webkitAudioContext)();audioCtx.resume();var n=audioCtx.createBuffer(1,Math.floor(audioCtx.sampleRate*.085),audioCtx.sampleRate),d=n.getChannelData(0);for(var i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,3)*.13;var src=audioCtx.createBufferSource();src.buffer=n;src.connect(audioCtx.destination);src.start()}catch(e){}}
function cardH(c,att,cls){
  if(!validCard(c))return "";
  let rank=RK[c.r],suit=SU[c.s],r=c.r;
  let suitNames=["Spades","Hearts","Diamonds","Clubs"];
  let positions={1:[[50,50]],2:[[50,22],[50,78]],3:[[50,22],[50,50],[50,78]],4:[[34,22],[66,22],[34,78],[66,78]],5:[[34,22],[66,22],[50,50],[34,78],[66,78]],6:[[34,22],[66,22],[34,50],[66,50],[34,78],[66,78]],7:[[34,22],[66,22],[34,50],[66,50],[34,78],[66,78],[50,36]],8:[[34,22],[66,22],[34,50],[66,50],[34,78],[66,78],[50,36],[50,64]],9:[[34,22],[66,22],[34,41],[66,41],[34,59],[66,59],[34,78],[66,78],[50,50]],10:[[34,22],[66,22],[34,41],[66,41],[34,59],[66,59],[34,78],[66,78],[50,31],[50,69]]};
  let face=r<=10
    ?positions[r].map(([x,y])=>`<span class="pip" aria-hidden="true" style="left:${x}%;top:${y}%;transform:translate(-50%,-50%) rotate(${y>50?180:0}deg);font-size:${r===1?'2.3em':'0.82em'}">${suit}</span>`).join('')
    :`<span class="court" aria-hidden="true">${r===13?'♚':r===12?'♛':'♞'}<small>${rank}${suit}</small></span>`;
  let isSel=(' '+(cls||'')+' ').indexOf(' sel ')>-1;
  return `<button type="button" class="card ${c.s===1||c.s===2?'red ':''}${cls||''}" ${att} aria-pressed="${isSel?'true':'false'}" aria-label="${rank} of ${suitNames[c.s]}"><span class="corner" aria-hidden="true">${rank}<span>${suit}</span></span>${face}<span class="corner bottom" aria-hidden="true">${rank}<span>${suit}</span></span></button>`;
}

