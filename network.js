var connecting=false, networkTimeout, reconnectUntil=0,retryT,joinKey,networkMessage='',networkStage='',networkEnd=0,networkEpoch=0;
function disposePeer(){let p=peer;peer=null;conn=null;if(p)try{p.destroy()}catch(e){}}
function cancelNetwork(){networkEpoch++;clearTimeout(networkTimeout);clearTimeout(retryT);connecting=false;networkMessage='';disposePeer();render()}
function networkFail(message){networkEpoch++;clearTimeout(networkTimeout);clearTimeout(retryT);connecting=false;networkMessage=message;disposePeer();render()}
function stage(s){networkStage=s;render()}
function beginNetwork(s){networkEpoch++;clearTimeout(networkTimeout);clearTimeout(retryT);disposePeer();connecting=true;networkMessage='';networkEnd=Date.now()+25000;stage(s);return networkEpoch}
function tryPeer(){
 if(connecting)return;const epoch=beginNetwork('Registering room with signalling server…');
 if(typeof Peer!=='function'){networkFail('PeerJS library failed to load. Reload the page.');return}
 function attempt(n){if(epoch!==networkEpoch)return;const alphabet='ABCDEFGHJKMNPQRSTUVWXYZ23456789';room=Array.from({length:5},()=>alphabet[rand(alphabet.length)]).join('');let p;
 try{p=peer=new Peer('century-'+room)}catch(e){networkFail('Room initialization failed: '+e.message);return}
 const active=()=>epoch===networkEpoch&&peer===p;
 p.on('open',()=>{if(!active())return;clearTimeout(networkTimeout);connecting=false;try{push()}catch(e){V=null;networkFail('Lobby initialization failed: '+e.message)}});
 p.on('error',e=>{if(!active())return;if(connecting&&e.type==='unavailable-id'&&n<4){disposePeer();attempt(n+1);return}if(connecting)networkFail('Room creation failed: '+(e.type||e.message||'unknown error'));else toast('Network error: '+(e.type||e.message))});
 p.on('disconnected',()=>{if(active()&&!connecting&&!p.destroyed)try{p.reconnect()}catch(e){toast('Room server disconnected')}});
 const incoming=new Set();p.on('connection',cn=>{if(!active()||incoming.size>=20){cn.close();return}incoming.add(cn);const expiry=setTimeout(()=>{if(!G.players.some(q=>q.conn===cn))cn.close()},10000);let heard=Date.now();const watch=setInterval(()=>{if(Date.now()-heard>12000){closed();try{cn.close()}catch(e){}}},3000);cn.on('data',m=>{heard=Date.now();if(m?.t==='ping'){try{cn.send({t:'pong'})}catch(e){};return}onData(cn,m)});const closed=()=>{clearInterval(watch);clearTimeout(expiry);incoming.delete(cn);onClose(cn)};cn.on('close',closed);cn.on('error',closed)});
 try{setupVoice()}catch(e){console.warn('Voice initialization failed',e)}
 }
 networkTimeout=setTimeout(()=>{if(epoch===networkEpoch&&connecting)networkFail('Room server did not respond within 25 seconds. Signalling connection failed.')},25000);attempt(0)
}
function joinRoom(code){
 if(connecting)return;host=false;room=code.toUpperCase().trim();if(!roomValid(room)){toast('Enter a valid room code');return}
 const epoch=beginNetwork('Connecting to signalling server…');if(typeof Peer!=='function'){networkFail('PeerJS library failed to load. Reload the page.');return}
 let storageKey=typeof location!=='undefined'&&/\/Century-Testing(?:\/|$)/i.test(location.pathname)?'testing-rejoin-'+room:'century-rejoin-'+room;joinKey=Array.from({length:4},()=>rand(4294967296).toString(16).padStart(8,'0')).join('');try{joinKey=sessionStorage.getItem(storageKey)||joinKey;sessionStorage.setItem(storageKey,joinKey)}catch(e){}
 let p;try{p=peer=new Peer()}catch(e){networkFail('Join initialization failed: '+e.message);return}const active=()=>epoch===networkEpoch&&peer===p;
 let inFlight=false, heard=Date.now(), attemptAt=0;
 function retry(){clearTimeout(retryT);if(active()&&reconnectUntil&&Date.now()<reconnectUntil)retryT=setTimeout(()=>{retryT=null;if(!active())return;try{if(p.disconnected)p.reconnect();else connect()}catch(e){retry()}},2000)}
 function lost(c){if(!active()||conn!==c)return;inFlight=false;conn=null;clearPending();if(connecting){networkFail('Room connection closed before joining.');return}if(V){if(!reconnectUntil)reconnectUntil=Date.now()+60000;render();retry()}}
 function connect(){if(!active()||p.destroyed||p.disconnected||conn?.open||inFlight)return;inFlight=true;attemptAt=Date.now();heard=attemptAt;if(connecting)stage('Room server connected. Contacting host…');let c;try{c=p.connect('century-'+room,{reliable:true});conn=c}catch(e){inFlight=false;if(connecting)networkFail('Host connection failed: '+e.message);else retry();return}
 c.on('open',()=>{if(!active()||conn!==c)return;inFlight=false;if(connecting)stage('Host connected. Waiting for room approval…');try{c.send({t:'join',name,avatar,key:joinKey})}catch(e){lost(c)}});
 c.on('data',m=>{if(!active()||conn!==c||!m)return;heard=Date.now();if(m.t==='pong')return;if(m.t==='state'){m=safeState(m);if(!m||m.room!==room){toast('Invalid room state ignored');return}connecting=false;clearTimeout(networkTimeout);reconnectUntil=0;clearTimeout(retryT);if(pendingAction&&(m.token!==pendingAction.token||m.pause||m.ended))clearPending();V=m;render()}else if(m.t==='actResult'){if(pendingAction&&m.request===pendingAction.request){clearPending();render();if(m.error)toast(m.error)}}else if(m.t==='chat')receiveChat(m);else if(m.t==='err'){if(connecting)networkFail(m.m);else{toast(m.m);if(m.m==='Session already active'){lost(c);try{c.close()}catch(e){}}else if(m.m==='Reconnection expired'){reconnectUntil=Date.now();render()}}}});
 c.on('close',()=>lost(c));c.on('error',()=>lost(c));}
 const monitor=setInterval(()=>{if(!active()){clearInterval(monitor);return}if(!V||connecting)return;const c=conn;if(c&&(Date.now()-heard>12000||(inFlight&&Date.now()-attemptAt>8000))){lost(c);try{c.close()}catch(e){};return}if(c?.open)try{c.send({t:'ping'})}catch(e){lost(c)}else if(!inFlight&&reconnectUntil&&!retryT)retry()},3000);
 p.on('error',e=>{if(!active())return;if(connecting)networkFail('Join failed: '+(e.type||e.message||'unknown error'));else{toast('Network error: '+(e.type||e.message));retry()}});p.on('open',connect);p.on('disconnected',()=>{if(active()&&reconnectUntil)retry()});
 networkTimeout=setTimeout(()=>{if(active()&&connecting)networkFail('Join timed out: '+networkStage)},25000);try{setupVoice()}catch(e){console.warn('Voice initialization failed',e)}
}
function copyRoom(){let code=V?.room;if(!code)return;if(navigator.clipboard?.writeText)navigator.clipboard.writeText(code).then(()=>toast('Room code copied: '+code)).catch(()=>prompt('Copy room code',code));else prompt('Copy room code',code)}
