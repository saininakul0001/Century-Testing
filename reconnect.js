function onClose(c){
 let i=G.players.findIndex(p=>p.conn===c);if(i<0)return;
 if(G.phase==="lobby"){G.players.splice(i,1);advanceToken();push();return}
 if(G.ended||G.phase==="over")return;
 G.players[i].offline=true;G.players[i].conn=null;
 if(!G.pause)G.pause={until:Date.now()+60000};advanceToken();push();
}
function resolveOffline(action){
 if(!G.pause||Date.now()<G.pause.until)return "Wait for reconnection";
 let keep=G.players.map((p,i)=>i).filter(i=>!G.players[i].offline);
 if(keep.length<2){G.ended={cancelled:true};G.pause=null;return null}
 if(action==="endOffline"){G.ended={winner:G.players.filter(p=>!p.offline&&p.score===Math.min(...keep.map(i=>G.players[i].score))).map(p=>p.name)};G.pause=null;return null}
 let old=G.players,turn=G.turn;while(!keep.includes(turn))turn=(turn+1)%old.length;
 old.filter(p=>p.offline).forEach(p=>G.discard.push(...p.hand));
 G.players=keep.map(i=>old[i]);G.standings=keep.map(i=>G.standings[i]||0);G.aggregate=keep.map(i=>G.aggregate?.[i]||0);G.turn=keep.indexOf(turn);G.starter=G.turn;
 if(G.result){let r=G.result;for(let k of ['pts','totals','hands'])r[k]=keep.map(i=>r[k][i]);r.shower=keep.includes(r.shower)?keep.indexOf(r.shower):0;}
 G.pause=null;G.deadlineKey=null;return null
}
