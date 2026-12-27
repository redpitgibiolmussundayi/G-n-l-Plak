// Oda kodu ile bağlanma (Claude dışındaki yayın kopyası): herkese açık MQTT köprüsü üstünden. Kıraathane'deki net.js ile aynı fikir,
// fark: ev sahibi yok (kuran çıkınca oda kapanmaz) ve mesajlar oda kodundan türetilen anahtarla şifrelenir (köprü sahibi okuyamaz).
// Kod: 5 harf/rakam + köprü numarası. Dönen nesne multiplayer.js'in beklediği "room" arayüzüdür: presence, onPeers, connected, onConnection.
const ODA=(function(){
const KOPRU=['wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt','wss://test.mosquitto.org:8081/mqtt'],ABC='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',te=new TextEncoder(),td=new TextDecoder();
{const q=new URLSearchParams(location.search).get('kopru');if(q&&/^(localhost|127\.0\.0\.1)$/.test(location.hostname))KOPRU.splice(0,3,q);}   // yalnız yerel deneme
const rid=n=>{const u=crypto.getRandomValues(new Uint8Array(n));let s='';for(const v of u)s+=ABC[v%32];return s;},temiz=c=>String(c||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6);
let lib=null;const yukle=()=>lib||(lib=new Promise((ok,no)=>{if(window.mqtt)return ok();const s=document.createElement('script');s.src='lib/mqtt.min.js';s.onload=()=>ok();s.onerror=()=>{lib=null;no(new Error('Bağlantı dosyası yüklenemedi'));};document.head.appendChild(s);}));
const sha=s=>crypto.subtle.digest('SHA-256',te.encode(s));
async function ac(kod,ki){await yukle();const konu='stuttgartow/v1/'+[...new Uint8Array(await sha('konu|'+kod))].slice(0,12).map(v=>v.toString(16).padStart(2,'0')).join(''),key=await crypto.subtle.importKey('raw',await sha('anahtar|'+kod),'AES-GCM',false,['encrypt','decrypt']);
 const ben=rid(10),peers=new Map(),R={kod,ben,durum:{}};let fP=()=>{},fC=()=>{},bag=false,kapali=false,sira=0,sonG=0,kirli=false;
 const c=mqtt.connect(KOPRU[ki],{clientId:'sow_'+rid(12),keepalive:30,reconnectPeriod:2500,connectTimeout:7000,clean:true});
 async function yolla(o){if(!bag)return;const iv=crypto.getRandomValues(new Uint8Array(12)),e=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,te.encode(JSON.stringify(Object.assign({i:ben,q:++sira},o))))),m=new Uint8Array(12+e.length);m.set(iv);m.set(e,12);try{c.publish(konu,m,{qos:0});}catch(_){}}
 const dur=()=>{sonG=Date.now();kirli=false;return yolla({p:R.durum});};
 c.on('message',async(t,m)=>{try{if(m.length>6000||m.length<30)return;m=new Uint8Array(m);const o=JSON.parse(td.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:m.slice(0,12)},key,m.slice(12))));if(kapali||typeof o.i!=='string'||o.i.length>12||o.i===ben||typeof o.q!=='number')return;
   const v=peers.get(o.i);if(o.b){if(v){peers.delete(o.i);fP({joined:[],updated:[],left:[v]});}return;}
   if(v&&o.q<=v.q)return;if(!v&&peers.size>=12)return;const q={peer:o.i,sameTab:false,kind:'viewer',presence:o.p&&typeof o.p==='object'?o.p:{},q:o.q,son:Date.now()};peers.set(o.i,q);fP({joined:v?[]:[q],updated:v?[q]:[],left:[]});if(!v)setTimeout(dur,100+Math.random()*250);   // yeni gelen beni hemen görsün
  }catch(_){}});
 await new Promise((ok,no)=>{let bitti=false;const to=setTimeout(()=>{if(!bitti){bitti=true;c.end(true);no(new Error('Bağlanılamadı'));}},9000);
  c.on('connect',()=>c.subscribe(konu,{qos:0},e=>{if(e){if(!bitti){bitti=true;clearTimeout(to);c.end(true);no(e);}return;}bag=true;fC(true);dur();if(!bitti){bitti=true;clearTimeout(to);ok();}}));
  c.on('close',()=>{if(bag){bag=false;fC(false);}});c.on('error',()=>{});});
 const iv=setInterval(()=>{const n=Date.now();if((kirli&&n-sonG>=125)||n-sonG>3000)dur();for(const [k,v] of peers)if(n-v.son>12000){peers.delete(k);fP({joined:[],updated:[],left:[v]});}},60);
 R.presence=async p=>{Object.assign(R.durum,p);kirli=true;};R.onPeers=f=>{fP=f;if(peers.size)f({joined:[...peers.values()],updated:[],left:[]});};R.connected=()=>bag;R.onConnection=f=>{fC=f;f(bag);};
 R.kac=()=>peers.size;R.kapat=()=>{if(kapali)return;yolla({b:1}).finally(()=>{kapali=true;clearInterval(iv);setTimeout(()=>c.end(true),250);});};
 addEventListener('pagehide',R.kapat);return R;}
return {temiz,var:()=>!!(window.crypto&&crypto.subtle&&window.WebSocket),
 async kur(){let h;for(let i=0;i<KOPRU.length;i++)try{return await ac(rid(5)+(i+1),i);}catch(e){h=e;}throw h;},
 async katil(k){k=temiz(k);const i=+k[5]-1;if(k.length!==6||!(i>=0&&i<Math.max(3,KOPRU.length)))throw new Error('Kod 6 karakter olmalı');return ac(k,Math.min(i,KOPRU.length-1));},
 link:k=>{const u=new URL(location.href);u.hash='';const kp=u.searchParams.get('kopru');u.search='';if(kp)u.searchParams.set('kopru',kp);u.searchParams.set('oda',k);return u.href;}};})();
