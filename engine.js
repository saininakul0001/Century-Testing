
/* ---------- Rules engine (runs on the host only) ---------- */
function score(sh,h){
  var others=h.map((x,i)=>i).filter(i=>i!==sh),x=Math.min.apply(null,others.map(i=>h[i])),pts=h.map(()=>0);
  if(x<=h[sh]){pts[sh]=G.cfg.penalty;others.forEach(i=>pts[i]=h[i]-x);return{pts:pts,ok:false}}
  pts[sh]=-5;others.forEach(i=>pts[i]=h[i]-h[sh]);return{pts:pts,ok:true}
}
function valid(hand,cs){
  var n=cs.length;
  if(n===1)return true;
  if(n===2)return cs[0].r===cs[1].r;
  if(n===3){var s=cs.slice().sort((a,b)=>a.r-b.r);return s.every(c=>c.s===s[0].s)&&s[1].r===s[0].r+1&&s[2].r===s[1].r+1}
  return false
}
function startRound(){
  var d=[];for(var k=0;k<G.cfg.decks;k++)for(var s=0;s<4;s++)for(var r=1;r<=13;r++)d.push({r:r,s:s,d:k});
  G.deck=shuffle(d);G.discard=[];
  G.players.forEach(p=>p.hand=[]);for(let k=0;k<5;k++)G.players.forEach(p=>p.hand.push(G.deck.pop()));
  G.last=[];if(G.round===0)G.starter=rand(G.players.length);G.turn=(G.starter+G.round)%G.players.length;G.phase="play";G.result=null;G.log="Round "+(G.round+1)+" begins."
}
function drawDeck(){if(!G.deck.length){G.deck=shuffle(G.discard);G.discard=[]}return G.deck.pop()||null}
function doShow(pi){
  var h=G.players.map(p=>total(p.hand)),r=score(pi,h);
  G.players.forEach((p,i)=>p.score+=r.pts[i]); var st=G.players[pi].stats||(G.players[pi].stats={ok:0,cut:0,perfect:0});st[r.ok?"ok":"cut"]++;if(r.ok&&h[pi]===0)st.perfect++;
  G.result={shower:pi,showerName:G.players[pi].name,ok:r.ok,pts:r.pts,totals:h,hands:G.players.map(p=>p.hand.slice())};
  G.phase=G.players.some(p=>p.score>=G.cfg.limit)?"over":"roundEnd";
  if(G.phase==="over")finishMatch();
  G.log=G.players[pi].name+" called show: "+(r.ok?"successful.":"cut!")
}
function act(pi,a){
  if(G.phase!=="play"||G.turn!==pi)return"Not your turn";
  var p=G.players[pi];
  if(a.t==="show"){if(total(p.hand)>G.cfg.show)return"Total must be "+G.cfg.show+" or less to show";doShow(pi);return null}
  if(a.t!=="throw"||!Array.isArray(a.ids)||a.ids.length<1||a.ids.length>3||a.ids.some(id=>typeof id!=="string"))return"Bad move";
  var cs=a.ids.map(id=>p.hand.find(c=>cid(c)===id));
  if(cs.some(c=>!c)||new Set(a.ids).size!==a.ids.length)return"Bad cards";
  if(!valid(p.hand,cs))return"Not a valid throw";
  var take=null;
  if(a.src!=="last"&&a.src!=="deck")return"Bad draw source";
  if(a.src==="deck"&&!G.deck.length&&!G.discard.length&&!G.last.length)return"Deck is empty; take from the table";
  if(a.src==="last"){take=G.last.find(c=>cid(c)===a.take);if(!take)return"Pick a card from the table"}
  p.hand=p.hand.filter(c=>cs.indexOf(c)<0);
  if(take)G.last=G.last.filter(c=>c!==take);else {if(!G.deck.length&&!G.discard.length){G.discard=G.last;G.last=[]}take=drawDeck();}
  G.discard=G.discard.concat(G.last);
  if(take)p.hand.push(take);
  G.last=cs;G.log=p.name+" threw "+cstr(cs)+(a.src==="last"?" and took from the table.":" and drew from the deck.");
  G.turn=(G.turn+1)%G.players.length;return null
}
function ctl(a){
  var n=G.players.length;
  if(a.t==="settings"&&G.phase==="lobby"){var c=normalize(a.cfg||{});if(c.max<n)return"Too many players already joined";G.cfg=c;return null}
  if(a.t==="addbot"&&G.phase==="lobby"&&n<G.cfg.max){var k=G.players.filter(p=>p.bot).length+1;G.players.push({name:uniqueName("Bot "+k),bot:true,score:0,hand:[]})}
  else if(a.t==="rmbot"&&G.phase==="lobby"){for(var i=n-1;i>0;i--)if(G.players[i].bot){G.players.splice(i,1);break}}
  else if(a.t==="start"&&G.phase==="lobby"){if(n<2)return"Need at least 2 players";if(n>5&&G.cfg.decks===1)return"Use two decks for 6–10 players";if(n*5+1>G.cfg.decks*52)return"Not enough cards";startRound()}
  else if(a.t==="next"&&G.phase==="roundEnd"){G.round++;startRound()}
  else if(a.t==="newgame"&&G.phase==="over"){if(G.match>=G.cfg.matches){G.match=0;G.aggregate=[];G.standings=G.players.map(()=>0)}G.round=0;G.players.forEach(p=>{p.score=0;p.stats={ok:0,cut:0,perfect:0}});startRound()}
  return null
}
function hostAct(pi,a){
  if(!a||typeof a!=="object")return "Bad action";
  if(G.pause){if(pi===0&&["resumeOffline","endOffline"].includes(a.t))return resolveOffline(a.t);return "Game paused";} if(G.ended)return "Match ended";
  if(["addbot","rmbot","start","next","newgame","settings"].indexOf(a.t)>-1)return pi===0?ctl(a):"Only the host can do that";
  return act(pi,a)
}
