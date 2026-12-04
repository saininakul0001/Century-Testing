/* ---------- Networking (PeerJS: room code = host peer id) ---------- */
function rejectJoin(c,message){try{c.send({t:"err",m:message})}catch(e){}setTimeout(()=>{try{c.close()}catch(e){}},150)}
function onData(c,m){
  if(!m||typeof m!=="object")return;
  var i=G.players.findIndex(p=>p.conn===c);
  if(m.t==="join"){
    if(i>=0)return;
    if(typeof m.key!=="string"||!/^[a-f0-9]{32}$/.test(m.key)){rejectJoin(c,"Invalid session key");return}
    let old=G.players.find(p=>p.key&&p.key===m.key);
    if(old){
      if(old.offline&&(!G.pause||Date.now()>=(old.offlineUntil||G.pause.until))){rejectJoin(c,"Reconnection expired");return}
      if(!old.offline&&old.conn?.open&&old.conn.peer!==c.peer){rejectJoin(c,"Session already active");return}
      let wasOffline=old.offline;
      let previous=old.conn;old.conn=c;old.offline=false;delete old.offlineUntil;
      if(previous&&previous!==c)try{previous.close()}catch(e){}
      if(G.pause){let pending=G.players.filter(p=>p.offline);if(!pending.length){G.pause=null;G.deadlineKey=null;}else G.pause.until=Math.max(...pending.map(p=>p.offlineUntil));}
      if(wasOffline){advanceToken();push()}else{c.send(view(G.players.indexOf(old)));render()}return;
    }
    if(G.phase!=="lobby"||G.players.length>=G.cfg.max){rejectJoin(c,"Room is full or already started");return}
    G.players.push({name:uniqueName(m.name),avatar:["♠","♥","♦","♣","★"].includes(m.avatar)?m.avatar:"♠",bot:false,score:0,hand:[],conn:c,key:typeof m.key==="string"?m.key:null});advanceToken();push();return
  }
  if(i>=0&&m.t==="chat"){hostChat(i,m.text);return}
  if(i<0||m.t!=="act"||!m.a)return;
  if(m.a.token!==G.moveToken){c.send({t:"actResult",request:m.request,token:m.a.token,error:"Turn changed. Check your cards and try again."});c.send(view(i));return}
  var e=hostAct(i,m.a);if(e)c.send({t:"actResult",request:m.request,token:m.a.token,error:e});else{advanceToken();push();c.send({t:"actResult",request:m.request,token:m.a.token})}
}
