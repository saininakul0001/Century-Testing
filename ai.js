/* ---------- Bots ---------- */
function options(h){
  var o=[];
  h.forEach(c=>o.push([c]));
  for(var i=0;i<h.length;i++)for(var j=i+1;j<h.length;j++){
    if(h[i].r===h[j].r)o.push([h[i],h[j]]);
    for(var k=j+1;k<h.length;k++){var t=[h[i],h[j],h[k]];if(valid(h,t))o.push(t)}
  }
  return o
}
function chooseMove(hand,last,cfg,deckN,discardN){
 let t=total(hand),opts=options(hand),difficulty=cfg.difficulty;
 if(t<=cfg.show)return {t:'show'};
 let candidates=[];let sources=last.map(c=>({src:'last',take:cid(c),cost:val(c)}));
 if(deckN||discardN||last.length)sources.push({src:'deck',cost:75/13});
 for(let o of opts){let remain=hand.filter(c=>!o.includes(c));let removed=total(o);for(let src of sources){
 let gain=removed-src.cost;let kings=o.filter(c=>c.r===13).length;
 let utility=gain+(o.length-1)*8-kings*4+(src.src==='deck'?0.4:0);
 if(difficulty==='hard'){let next=src.src==='last'?[...remain,last.find(c=>cid(c)===src.take)]:remain;utility+=next.length>1?0.1:0;}
 candidates.push({utility, kings, move:{t:'throw',ids:o.map(cid),src:src.src,take:src.take||null}});
 }}
 if(candidates.some(x=>!x.kings))candidates=candidates.filter(x=>!x.kings||x.move.ids.length>1&&x.utility>12);
 candidates.sort((a,b)=>b.utility-a.utility);let pool=candidates.filter(x=>x.utility>=candidates[0].utility-(difficulty==='easy'?2: difficulty==='medium'?.5:0));if(pool[0].utility<5){let fresh=candidates.filter(x=>x.move.src==='deck');if(fresh.length)return fresh[0].move}return pool[rand(pool.length)].move;
}
function botMove(){let i=G.turn;return act(i,chooseMove(G.players[i].hand,G.last,G.cfg,G.deck.length,G.discard.length))}
