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
