var SU=["♠","♥","♦","♣"],RK=["","A","2","3","4","5","6","7","8","9","10","J","Q","K"];
var avatar="♠",timerT,timerKey="", G=null,V=null,host=false,peer=null,conn=null,room=null,name="",sel=[],botT,tt,lastKey="";
function $(i){return document.getElementById(i)}
function esc(s){return String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]))}
function val(c){return c.r===13?0:Math.min(c.r,10)}
function cid(c){return c.r+"-"+c.s+"-"+c.d}
function total(h){return h.reduce((a,c)=>a+val(c),0)}
function cstr(cs){return cs.map(c=>RK[c.r]+SU[c.s]).join(" ")}
function toast(m){var t=$("toast");t.textContent=m;t.className="show";clearTimeout(tt);tt=setTimeout(()=>t.className="",2600)}
function rand(n){let a=new Uint32Array(1),lim=4294967296-4294967296%n;do{crypto.getRandomValues(a)}while(a[0]>=lim);return a[0]%n}
function shuffle(a){for(var i=a.length-1;i>0;i--){var j=rand(i+1);var t=a[i];a[i]=a[j];a[j]=t}return a}

function roomValid(s){return typeof s==='string'&&/^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{5}$/.test(s)}
function storageKey(k){return typeof location!=='undefined'&&/\/Century-Testing(?:\/|$)/i.test(location.pathname)?'century-testing:'+k:k}
function validCard(c){return !!c&&Number.isInteger(c.r)&&c.r>=1&&c.r<=13&&Number.isInteger(c.s)&&c.s>=0&&c.s<4&&Number.isInteger(c.d)&&c.d>=0&&c.d<2}
function safeState(m){
 const num=(x,min=-1000000,max=1000000)=>Number.isSafeInteger(x)&&x>=min&&x<=max;
 const str=(x,n)=>typeof x==='string'&&x.length<=n;
 const cards=x=>Array.isArray(x)&&x.length<=5&&x.every(validCard);
 const arr=(x,n)=>Array.isArray(x)&&x.length<=n&&x.every(v=>num(v));
 if(!m||m.t!=='state'||!roomValid(m.room)||!Array.isArray(m.players)||m.players.length<1||m.players.length>10||!num(m.you,0,m.players.length-1)||!num(m.turn,0,m.players.length-1)||!num(m.token,0,4294967295)||!num(m.round,0)||!num(m.match,0,50)||!num(m.deckN,0,104)||!['lobby','play','roundEnd','over'].includes(m.phase)||!cards(m.last)||!str(m.log,500)||!arr(m.standings,10)||!arr(m.aggregate,10)||!m.cfg||typeof m.cfg!=='object')return null;
 if(!m.players.every(p=>p&&str(p.name,14)&&str(p.avatar,4)&&num(p.score)&&num(p.n,0,5)&&cards(p.hand)&&typeof p.bot==='boolean'&&typeof p.offline==='boolean'&&(p.voiceId==null||str(p.voiceId,128))&&(!p.stats||['ok','cut','perfect'].every(k=>p.stats[k]==null||num(p.stats[k],0)))))return null;
 if(m.players.some((p,i)=>i!==m.you&&p.hand.length)||m.players[m.you].hand.length!==m.players[m.you].n)return null;
 if(m.pause&&(!Number.isSafeInteger(m.pause.until)||m.pause.until<0))return null;
 if(m.ended&&!m.ended.cancelled&&(!Array.isArray(m.ended.winner)||m.ended.winner.length>10||!m.ended.winner.every(x=>str(x,14))))return null;
 if(m.matchId!=null&&!str(m.matchId,128))return null;
 if(m.phase==='roundEnd'||m.phase==='over'){let r=m.result,n=m.players.length;if(!r||!num(r.shower,-1,n-1)||!str(r.showerName||'',14)||!arr(r.pts,n)||r.pts.length!==n||!arr(r.totals,n)||r.totals.length!==n||!Array.isArray(r.hands)||r.hands.length!==n||!r.hands.every(cards))return null;}
 if(Object.values(m.cfg).some(x=>x!==null&&!['number','string','boolean'].includes(typeof x)))return null;
 return {...m,cfg:normalize(m.cfg)};
}

function uniqueName(raw){let base=(typeof raw==='string'?raw.trim():'').slice(0,14)||'Player',n=base,i=2;while(G.players.some(p=>p.name.toLowerCase()===n.toLowerCase())){let suffix=' '+i++;n=base.slice(0,14-suffix.length)+suffix}return n}
