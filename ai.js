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
function chooseMove(hand,last,cfg,deckN,discardN,allowShow=true){
 let t=total(hand),opts=options(hand),difficulty=cfg.difficulty;
 if(allowShow&&t<=cfg.show)return {t:'show'};
 let candidates=[];let sources=last.map(c=>({src:'last',take:cid(c),cost:val(c)}));
 if(deckN||discardN||last.length)sources.push({src:'deck',cost:85/13});
 for(let o of opts)for(let src of sources){
 let remain=hand.filter(c=>!o.includes(c)), kings=o.filter(c=>c.r===13).length;
 let next=src.src==='last'?[...remain,last.find(c=>cid(c)===src.take)]:remain;
 let expected=total(remain)+src.cost;
 let utility=total(o)-src.cost+(o.length-1)*5-kings*6;
 if(src.src==='last'&&expected<=cfg.show)utility+=15;
 if(difficulty==='hard')utility+=Math.max(0,...options(next).filter(x=>x.length>1).map(x=>total(x)*.15));
 candidates.push({utility,move:{t:'throw',ids:o.map(cid),src:src.src,take:src.take||null}});
 }
 if(!candidates.length)return null;
 candidates.sort((a,b)=>b.utility-a.utility);
 // Exploration breaks deterministic discard cycles without changing game rules.
 let fresh=candidates.filter(x=>x.move.src==='deck');
 if(fresh.length&&rand(100)<(difficulty==='easy'?30: difficulty==='medium'?20:12))return fresh[rand(Math.min(3,fresh.length))].move;
 let pool=candidates.filter(x=>x.utility>=candidates[0].utility-(difficulty==='easy'?4:difficulty==='medium'?1:0));return pool[rand(pool.length)].move;
}
function botMove(allowShow=true){let i=G.turn;return act(i,chooseMove(G.players[i].hand,G.last,G.cfg,G.deck.length,G.discard.length,allowShow))}
