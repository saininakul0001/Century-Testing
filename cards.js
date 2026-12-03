/* ---------- UI ---------- */
var soundOn=false, audioCtx, dealtRound=-1;
function cardSound(){if(!soundOn)return;try{audioCtx=audioCtx||new (window.AudioContext||window.webkitAudioContext)();audioCtx.resume();var n=audioCtx.createBuffer(1,Math.floor(audioCtx.sampleRate*.085),audioCtx.sampleRate),d=n.getChannelData(0);for(var i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,3)*.13;var src=audioCtx.createBufferSource();src.buffer=n;src.connect(audioCtx.destination);src.start()}catch(e){}}
function cardH(c,att,cls){
  let rank=RK[c.r],suit=SU[c.s],r=c.r;
  let positions={1:[[50,50]],2:[[50,20],[50,80]],3:[[50,20],[50,50],[50,80]],4:[[32,20],[68,20],[32,80],[68,80]],5:[[32,20],[68,20],[50,50],[32,80],[68,80]],6:[[32,20],[68,20],[32,50],[68,50],[32,80],[68,80]],7:[[32,20],[68,20],[32,50],[68,50],[32,80],[68,80],[50,35]],8:[[32,20],[68,20],[32,50],[68,50],[32,80],[68,80],[50,35],[50,65]],9:[[32,20],[68,20],[32,40],[68,40],[32,60],[68,60],[32,80],[68,80],[50,50]],10:[[32,20],[68,20],[32,40],[68,40],[32,60],[68,60],[32,80],[68,80],[50,30],[50,70]]};
  let face=r<=10?positions[r].map(([x,y])=>`<span class="pip" style="left:${x}%;top:${y}%;transform:translate(-50%,-50%) rotate(${y>50?180:0}deg);font-size:${r===1?'2.4em':'0.85em'}">${suit}</span>`).join(''):`<span class="court">${r===13?'♚':r===12?'♛':'♞'}<small>${rank}${suit}</small></span>`;
  let isSel=(' '+(cls||'')+' ').indexOf(' sel ')>-1;
  return `<button type="button" class="card ${c.s===1||c.s===2?'red ':''}${cls||''}" ${att} aria-pressed="${isSel?'true':'false'}" aria-label="${rank} of ${["Spades","Hearts","Diamonds","Clubs"][c.s]}"><span class="corner">${rank}<span>${suit}</span></span>${face}<span class="corner bottom">${rank}<span>${suit}</span></span></button>`;
}

