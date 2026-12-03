function send(a){
  if(host){var e=hostAct(0,a);if(e)toast(e);else push()}
  else if(conn&&conn.open&&V)conn.send({t:"act",a:{...a,token:V.token}})
}
/* ---------- Networking (PeerJS: room code = host peer id) ---------- */
function onData(c,m){
  if(!m||typeof m!=="object")return;
  var i=G.players.findIndex(p=>p.conn===c);
  if(m.t==="join"){
    if(i>=0)return;
    let old=G.players.find(p=>p.key&&p.key===m.key);if(old&&old.offline&&G.pause&&Date.now()<G.pause.until){old.conn=c;old.offline=false;if(!G.players.some(p=>p.offline)){G.pause=null;G.deadlineKey=null;}advanceToken();push();return}
    if(G.phase!=="lobby"||G.players.length>=G.cfg.max){c.send({t:"err",m:"Room is full or already started"});return}
    G.players.push({name:String(m.name||"Player").slice(0,14),avatar:["♠","♥","♦","♣","★"].includes(m.avatar)?m.avatar:"♠",bot:false,score:0,hand:[],conn:c,key:typeof m.key==="string"?m.key:null});advanceToken();push();return
  }
  if(i>=0&&m.t==="chat"){hostChat(i,m.text);return}
  if(i<0||m.t!=="act"||!m.a)return;
  if(m.a.token!==G.moveToken){c.send({t:"actResult",request:m.request,token:m.a.token,error:"Turn changed. Check your cards and try again."});c.send(view(i));return}
  var e=hostAct(i,m.a);if(e)c.send({t:"actResult",request:m.request,token:m.a.token,error:e});else{advanceToken();push();c.send({t:"actResult",request:m.request,token:m.a.token})}
}
