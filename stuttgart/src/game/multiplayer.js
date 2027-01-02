// Çok oyunculu (kapalı beta). Artifact'ın "room" özelliğiyle sayfayı aynı anda açanlar birbirini görür.
// Paylaşılan durum (presence): {n:isim, x,y,z, a:yön, s:hız, c:renk no, j:giriş zamanı, t:saat, r:yağmur, m:mesaj, k:mesaj no, o:oyunda mı, v:[araba türü no, renk], h:kamera modunda (görünmez), w:oda sahibi, e:son admin komutları [{k,h:hedef|'*',t:'tp'|'don'|'coz',x,y,z}]}
// Admin = odayı kuran; yoksa odaya ilk giren. Komut ancak admin sayılan oyuncudan gelirse uygulanır (arkadaş odası düzeyinde güven).
// Gelen her şey GÜVENİLMEZ veri: sayılar denetlenir, yazılar sadece textContent / canvas ile çizilir.
// Claude dışında (GitHub Pages) aynı işi oda koduyla src/game/oda.js yapar.
// Yerel deneme: ?mptest=1 → iki sekme BroadcastChannel ile bağlanır. Yayalar ve arabalar her oyuncuda ayrıdır.
const MP=(function(){
const COL=['#ffd02e','#e9a35a','#6cc4f5','#f58ab8','#b79cf7','#7be0b0'];
const api={peers:new Map(),on:false};let room=null,me=null,joined=0,ben=null,sahip=false,komut=[],komutNo=0,donmus=new Set(),playing=false,sub=[],msgNo=0;
const num=(v,a,b)=>typeof v==='number'&&isFinite(v)&&v>=a&&v<=b;
const str=(v,n)=>typeof v==='string'?v.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g,'').trim().slice(0,n):'';
const mk=(t,id,txt,par)=>{const e=document.createElement(t);if(id)e.id=id;if(txt)e.textContent=txt;(par||document.body).appendChild(e);return e;};
const store={get(){try{return localStorage.getItem('sow_isim')||'';}catch(e){return '';}},set(v){try{localStorage.setItem('sow_isim',v);}catch(e){}}};
const st=document.createElement('style');st.textContent=`
#mpGiris{position:fixed;inset:0;z-index:90;display:flex;align-items:center;justify-content:center;background:rgba(15,18,14,.86);padding:12px;overflow:auto}
#mpKart{width:min(400px,100%);background:#0d1220;border:1px solid #28324c;border-radius:14px;padding:20px;color:#f3f4f8;margin:auto}
#mpKart h2{font-size:22px;letter-spacing:.02em}#mpKart .et{color:#ffd02e;font-weight:600;font-size:14px;margin:2px 0 10px}
#mpKart p{color:#a4aec7;font-size:14px;line-height:1.4;margin:8px 0}
#mpKart label{display:block;font-size:14px;margin-bottom:5px}
#mpIsim,#mpYaz{width:100%;background:#0a0d16;color:#f3f4f8;border:1px solid #4a5675;border-radius:8px;padding:10px 12px;font:16px Barlow,system-ui,sans-serif;-webkit-user-select:text;user-select:text}
.mpB{min-height:44px;border-radius:9px;border:1px solid #4a5675;background:#1b2338;color:#f3f4f8;font:600 15px Barlow,system-ui,sans-serif;padding:0 14px;cursor:pointer;touch-action:manipulation}
#mpOda{display:flex;flex-direction:column;gap:8px;margin-top:10px}#mpOda[hidden],#mpKur[hidden]{display:none}#mpKur,#mpKatil{background:#ffd02e;color:#0d1220;border:0}#mpKodS{display:flex;gap:8px}#mpKod{flex:1;min-width:0;background:#0a0d16;color:#f3f4f8;border:1px solid #4a5675;border-radius:8px;padding:10px 12px;font:600 16px ui-monospace,monospace;letter-spacing:.12em;text-transform:uppercase;-webkit-user-select:text;user-select:text}.mpB:disabled{opacity:.5}#mpBasla.sade{background:#1b2338;color:#f3f4f8;border:1px solid #4a5675}
@media(max-height:440px){#mpKart{padding:12px 18px;width:min(520px,100%)}#mpKart h2{font-size:18px}#mpKart p{margin:5px 0;font-size:13px}#mpKart .et{margin-bottom:5px}}
#mpBasla{width:100%;margin-top:12px;background:#ffd02e;color:#0d1220;border:0}
#mpPanel{position:fixed;left:22px;bottom:70px;z-index:42;display:none;flex-direction:column;gap:6px;align-items:flex-start;max-width:260px}
#mpPanel.ac{display:flex}#mpListe{display:none;flex-direction:column;gap:6px;background:rgba(13,18,32,.92);border:1px solid #28324c;border-radius:12px;padding:10px;width:250px}
#mpPanel.liste #mpListe{display:flex}
.mpS{display:flex;align-items:center;gap:8px;font-size:14px;color:#f3f4f8}.mpS span{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.mpS i{width:10px;height:10px;border-radius:50%;flex:none}
.mpA{flex-wrap:wrap;gap:5px}.mpS.mpA .mpB{padding:0 8px;font-size:12px}
.mpS .mpB{min-height:36px;font-size:13px;padding:0 10px}
#mpSohbet{position:fixed;left:50%;transform:translateX(-50%);bottom:64px;z-index:43;pointer-events:none;display:flex;flex-direction:column;align-items:center;gap:4px}
#mpSohbet div{background:rgba(13,18,32,.85);color:#f3f4f8;border-radius:9px;padding:5px 11px;font-size:14px;max-width:70vw}
body.touch #mpPanel{left:calc(16px + env(safe-area-inset-left));bottom:auto;top:calc(62px + env(safe-area-inset-top))}
body.cut #mpPanel,body.adm #mpPanel{display:none}`;document.head.appendChild(st);

/* ---------- giriş ekranı ---------- */
const G=mk('div','mpGiris'),K=mk('div','mpKart','',G);mk('h2','','Stuttgart Open World',K);mk('div','','Kapalı Beta · Early Access'+(window.SURUM?' · Sürüm '+SURUM:''),K).className='et';
const lb=mk('label','','Oyundaki adın',K),inp=mk('input','mpIsim','',K);lb.htmlFor='mpIsim';inp.maxLength=16;inp.autocomplete='off';inp.value=store.get();
const durum=mk('p','mpDurum','Bağlanıyor…',K);durum.setAttribute('role','status');
mk('p','','Erken sürüm: eksikler ve hatalar var. Yayalar ve arabalar herkeste farklı görünür.',K);
const bas=mk('button','mpBasla','Oyuna gir',K);bas.className='mpB';
// oda kodu düğmeleri (Claude'un kendi odası yoksa görünür)
const odaK=mk('div','mpOda','');K.insertBefore(odaK,bas);odaK.hidden=true;
const oyn=mk('button','mpKur','Oda kur',odaK),kodS=mk('div','mpKodS','',odaK),kodI=mk('input','mpKod','',kodS),kat=mk('button','mpKatil','Katıl',kodS);
oyn.className=kat.className='mpB';kodI.maxLength=12;kodI.placeholder='Oda kodu';kodI.setAttribute('aria-label','Oda kodu');kodI.autocomplete='off';kodI.autocapitalize='characters';
const mesgul=v=>{for(const b of [oyn,kat,bas])b.disabled=v;};
async function odaya(is,yazi){me.n=str(inp.value,16)||'Oyuncu';mesgul(true);durum.textContent=yazi;try{const o=await is();baglan(o);gir();if(!TOUCH.on)panel.classList.add('liste');imza='';ciz();}catch(e){durum.textContent=(e&&e.message||'Bağlanılamadı')+'. Tekrar dene.';}mesgul(false);}
oyn.addEventListener('click',()=>odaya(()=>ODA.kur().then(r=>{r.kuran=true;return r;}),'Oda kuruluyor…'));const katil=()=>odaya(()=>ODA.katil(kodI.value),'Odaya bağlanılıyor…');kat.addEventListener('click',katil);
kodI.addEventListener('keydown',e=>{if(e.key==='Enter'){e.stopPropagation();katil();}});
async function paylas(){if(!room||!room.kod)return;const url=ODA.link(room.kod),text='Stuttgart Open World odama gel! Oda kodu: '+room.kod;
 try{if(navigator.share&&TOUCH.on){await navigator.share({title:'Stuttgart Open World',text,url});return;}await navigator.clipboard.writeText(text+'\n'+url);satir('Oda','link kopyalandı, arkadaşına yapıştır');}catch(e){if(e&&e.name==='AbortError')return;satir('Oda','kodu arkadaşına söyle: '+room.kod);}}
for(const ev of ['keydown','keyup'])G.addEventListener(ev,e=>{e.stopPropagation();if(ev==='keydown'&&e.key==='Enter'&&!e.isComposing&&e.target===inp&&odaK.hidden)gir();});
bas.addEventListener('click',gir);
function gir(){if(playing)return;me.n=str(inp.value,16)||'Oyuncu';store.set(me.n);playing=true;G.remove();inp.blur();panel.classList.add('ac');
 // Bağlıyken intro atlanır: herkes hemen aynı dünyada olsun
 if((others().length||room&&room.kod)&&typeof CUTSCENE!=='undefined'&&CUTSCENE.active)dispatchEvent(new KeyboardEvent('keydown',{code:'Space',bubbles:true,cancelable:true}));
 if((others().length||room&&room.kod)&&typeof CUTSCENE!=='undefined')CUTSCENE.iptal();
 push(true);ciz();}
api.gir=gir;api.giris={G,K,inp,bas};   // ana menü: src/ui/ana_menu.js
me={n:store.get()||'Oyuncu',c:Math.floor(Math.random()*COL.length)};joined=Date.now();

/* ---------- oyun içi panel ---------- */
const panel=mk('div','mpPanel'),dug=mk('button','mpAc','Oyuncular',panel),liste=mk('div','mpListe','',panel),sohbet=mk('div','mpSohbet');dug.className='mpB';sohbet.setAttribute('aria-live','polite');
dug.addEventListener('click',()=>{panel.classList.toggle('liste');ciz();dug.blur();});
const satirlar=mk('div','','',liste),yaz=mk('input','mpYaz','',liste);satirlar.style.cssText='display:flex;flex-direction:column;gap:6px;overflow-y:auto;max-height:calc(100vh - 222px)';yaz.maxLength=80;yaz.placeholder='Mesaj yaz, Enter';yaz.setAttribute('aria-label','Mesaj');yaz.autocomplete='off';
for(const ev of ['keydown','keyup'])yaz.addEventListener(ev,e=>{e.stopPropagation();if(ev!=='keydown')return;if(e.key==='Escape')yaz.blur();
 if(e.key==='Enter'&&!e.isComposing){const m=str(yaz.value,80);yaz.value='';yaz.blur();if(m){me.m=m;msgNo=Date.now();push(true);satir(me.n,m);}}});
addEventListener('keydown',e=>{if(playing&&e.code==='KeyT'&&!e.repeat&&!e.ctrlKey&&!e.metaKey){e.preventDefault();panel.classList.add('liste');ciz();yaz.focus();}});
yaz.addEventListener('focus',()=>{for(const k in keys)keys[k]=false;});
function satir(n,m){const d=mk('div','',n+': '+m,sohbet);while(sohbet.children.length>4)sohbet.firstChild.remove();setTimeout(()=>d.remove(),9000);}
const others=()=>[...api.peers.values()].filter(p=>p.o);
let imza='';
function ciz(){const o=others(),bag=!!(room&&room.connected());dug.textContent='Oyuncular ('+(1+o.length)+')';
 const yeni=JSON.stringify([room&&room.kod,bag,me.n,playing,benAdmin(),admin().id,o.map(p=>[p.id,p.n,p.c,p.h,donmus.has(p.id)])]);if(yeni===imza)return;imza=yeni;satirlar.textContent='';
 if(room&&room.kod){const r=mk('div','','',satirlar);r.className='mpS';mk('span','','Oda: '+room.kod,r).style.fontWeight='700';const b=mk('button','mpLink','Linki gönder',r);b.className='mpB';b.addEventListener('click',()=>{paylas();b.blur();});}
 const ad=admin().id,yet=benAdmin(),dg=(t,f,r)=>{const b=mk('button','',t,r);b.className='mpB';b.addEventListener('click',()=>{f();b.blur();});};
 const s=(n,c,p)=>{const r=mk('div','','',satirlar);r.className='mpS';mk('i','','',r).style.background=COL[c];mk('span','',n+((p?p.id:ben)===ad&&playing?' · admin':'')+(p&&p.h?' · kamerada':''),r);if(p){const b=mk('button','','Yanına git',r);b.className='mpB';b.addEventListener('click',()=>{git(p);b.blur();});}};
 s(me.n+' (sen)',me.c);for(const p of o){s(p.n,p.c,p);if(yet){const r=mk('div','','',satirlar);r.className='mpS mpA';dg('Yanıma çek',()=>buraya(p.id),r);dg('Gönder',()=>__adm.sec(p.n+' buraya gelsin',(x,y)=>emir(p.id,'tp',x,y,null)),r);const dn=donmus.has(p.id);dg(dn?'Çöz':'Dondur',()=>{if(dn)donmus.delete(p.id);else donmus.add(p.id);emir(p.id,dn?'coz':'don');ciz();},r);}}
 if(yet&&o.length>1){const r=mk('div','','',satirlar);r.className='mpS mpA';dg('Herkesi yanıma çek',()=>buraya('*'),r);}
 if(!o.length)mk('div','',bag?'Henüz başka kimse yok.':'Bağlantı yok, tek başınasın.',satirlar).style.cssText='font-size:13px;color:#a4aec7';
 if(!playing&&!odaK.hidden)return;if(!playing)durum.textContent=!bag?'Çevrimdışı: şu an tek başına oynayabilirsin.':o.length?'Oyunda: '+o.map(p=>p.n).join(', '):'Bağlandın. Şu an oyunda başka kimse yok.';}
function git(p){const yer=typeof YOLLAR!=='undefined'&&YOLLAR.deckH?YOLLAR.deckH(p.tx,p.ty,null):null,h=hAt(p.tx,p.ty),ust=yer!==null&&yer>h?yer:h;
 const ox=p.tx-Math.cos(p.ta)*1.5,oy=p.ty-Math.sin(p.ta)*1.5;__adm.tp(ox,oy,Math.abs(p.tz-ust)>1.2?p.tz:null,Math.cos(p.ta),Math.sin(p.ta),8);}

/* ---------- diğer oyuncuların karakteri ---------- */
function etiket(n,c){const cv=document.createElement('canvas');cv.width=256;cv.height=64;const x=cv.getContext('2d');x.font='600 30px system-ui,sans-serif';const w=Math.min(248,x.measureText(n).width+30);
 x.fillStyle='rgba(13,18,32,.8)';x.fillRect(128-w/2,8,w,48);x.fillStyle=COL[c];x.fillRect(128-w/2,52,w,4);x.fillStyle='#f3f4f8';x.textAlign='center';x.textBaseline='middle';x.fillText(n,128,31,232);
 const t=new THREE.CanvasTexture(cv);t.encoding=THREE.sRGBEncoding;const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false,fog:false}));s.scale.set(1.7,.425,1);s.position.y=2.12;s.userData.noAO=true;return s;}
function kur(p){p.root=new THREE.Group();p.root.name='oyuncu';p.root.visible=false;scene.add(p.root);p.tag=etiket(p.n,p.c);p.root.add(p.tag);
 const r=new THREE.Mesh(new THREE.RingGeometry(.5,.62,28),new THREE.MeshBasicMaterial({color:COL[p.c],transparent:true,opacity:.8}));r.rotation.x=-Math.PI/2;r.position.y=.05;p.ring=r;p.root.add(r);
 if(typeof GERCEK!=='undefined'&&GERCEK.yukle)GERCEK.yukle('assets/characters/kenan.glb').then(M=>{if(p.gone)return;p.M=M;const c=new THREE.Color(COL[p.c]);   // aynı model, ceket rengi oyuncuya göre
   for(const m of M.meshes){m.material=m.material.clone();if(/body/.test(m.material.name))m.material.color.lerp(c,.55);}p.root.add(M.model);M.model.visible=!p.arac;}).catch(()=>yedek(p));else yedek(p);}
function yedek(p){if(p.gone)return;const m=new THREE.Mesh(new THREE.CylinderGeometry(.24,.28,1.75,12),new THREE.MeshLambertMaterial({color:COL[p.c]}));m.position.y=.88;p.root.add(m);}
function sil(p){p.gone=true;if(!p.root)return;if(p.ar)SUR.sil(p.ar);scene.remove(p.root);p.tag.material.map.dispose();p.tag.material.dispose();if(p.M)p.M.meshes.forEach(m=>{for(const k of ['map','normalMap'])if(m.material[k])m.material[k].dispose();m.geometry.dispose();m.material.dispose();});}
const admin=()=>{let a={id:ben,w:sahip?1:0,j:joined,o:playing};for(const p of others())if(p.w>a.w||(p.w===a.w&&p.j<a.j))a=p;return a;},benAdmin=()=>admin().id===ben&&playing;
function emir(h,t,x,y,z){komutNo=Math.max(komutNo+1,Date.now());komut.push({k:komutNo,h,t,...(t==='tp'?{x:rr(x,10),y:rr(y,10),z:z==null?null:rr(z,10)}:{})});komut=komut.slice(-6);me.e=komut;push(true);}
function uygula(p){for(const c of p.yeni||[]){if(!c||!num(c.k,0,1e16)||c.k<=p.ek)continue;p.ek=c.k;if(admin().id!==p.id||(c.h!=='*'&&c.h!==ben))continue;
  if(c.t==='don'||c.t==='coz')MOD.dondur(c.t==='don');else if(c.t==='tp'&&num(c.x,-1e4,1e4)&&num(c.y,-1e4,1e4)){if(MOD.kam)MOD.kamera(false);const a=Math.random()*6.28;__adm.tp(c.x+Math.cos(a)*1.4,c.y+Math.sin(a)*1.4,num(c.z,-300,900)?c.z:null);satir(p.n,'seni ışınladı');}}}
const buraya=h=>{const yz=hAt(P.x,P.y);emir(h,'tp',P.x,P.y,MOD.kam||Math.abs(hero.position.y-yz)<1.2?null:hero.position.y);};
function al(q){if(q.sameTab){ben=q.peer;return;}if(q.kind==='agent')return;   // ben: kendi kimliğim, admin komutları buna bakar (silme). 'agent' oyuncu değil, Claude oturumudur
 const d=q.presence||{};if(!num(d.x,-1e4,1e4)||!num(d.y,-1e4,1e4)||!num(d.z,-300,900))return;
 let p=api.peers.get(q.peer);const n=str(d.n,16)||'Oyuncu',c=num(d.c,0,COL.length-1)?Math.floor(d.c):1;
 if(!p){if(api.peers.size>=12)return;p={id:q.peer,n,c,ek:Array.isArray(d.e)?Math.max(0,...d.e.map(v=>v&&num(v.k,0,1e16)?v.k:0)):0,x:d.x,y:d.y,z:d.z,a:0,v:0,k:num(d.k,0,1e16)?d.k:0};api.peers.set(q.peer,p);kur(p);}
 if(p.n!==n||p.c!==c){p.n=n;p.c=c;p.root.remove(p.tag);p.tag.material.map.dispose();p.tag.material.dispose();p.tag=etiket(n,c);p.root.add(p.tag);p.ring.material.color.set(COL[c]);}
 p.tx=d.x;p.ty=d.y;p.tz=d.z;p.ta=num(d.a,-1e4,1e4)?d.a:0;p.s=num(d.s,0,30)?d.s:0;p.j=num(d.j,0,1e14)?d.j:Infinity;p.t=num(d.t,0,24)?d.t:null;p.r=num(d.r,0,1)?d.r:null;
 p.h=d.h===1;{const v=Array.isArray(d.v)&&window.SUR&&SUR.TUR[d.v[0]]&&num(d.v[1],0,0xffffff)?d.v[0]+'_'+Math.floor(d.v[1]):'';if(v!==(p.arac||'')){if(p.ar){p.root.remove(p.ar);SUR.sil(p.ar);p.ar=null;}p.arac=v;if(v){p.ar=SUR.govde(SUR.TUR[d.v[0]],Math.floor(d.v[1]));p.ar.rotation.y=-Math.PI/2;p.root.add(p.ar);}if(p.M)p.M.model.visible=!v;p.ring.visible=!v;}}p.w=d.w===1?1:0;p.yeni=Array.isArray(d.e)?d.e.slice(0,6):[];
 const o=d.o===1;if(o&&!p.o&&playing)satir(n,'oyuna girdi');p.o=o;
 if(num(d.k,0,1e16)&&d.k>p.k){p.k=d.k;const m=str(d.m,80);if(m&&playing)satir(n,m);}
 if(playing&&o)uygula(p);}
function ayril(id){const p=api.peers.get(id);if(!p)return;api.peers.delete(id);if(p.o&&playing)satir(p.n,'oyundan çıktı');sil(p);if(MOD.don&&benAdmin())MOD.dondur(false);}

/* ---------- gönderme ---------- */
let sonG=0,sonD='';const rr=(v,k)=>Math.round(v*k)/k;
function push(z){if(!room)return;const n=performance.now();if(!z&&n-sonG<90)return;const S=__settings,
 d={n:me.n,c:me.c,j:joined,o:playing?1:0,x:rr(P.x,100),y:rr(P.y,100),z:rr(hero.position.y,100),a:rr(P.a,100),s:rr(Math.abs(P.spd||0),10),t:rr(((S.time%24)+24)%24,100),r:rr(Math.min(1,Math.max(0,S.rain||0)),10)};
 if(MOD.kam)d.h=1;if(window.SUR&&SUR.ici){d.v=[SUR.TUR.indexOf(SUR.araba.tur),SUR.araba.g.userData.renk];d.s=0;}if(sahip)d.w=1;if(me.e)d.e=me.e;if(me.m){d.m=me.m;d.k=msgNo;}const j=JSON.stringify(d);if(!z&&j===sonD)return;sonD=j;sonG=n;room.presence(d).catch(()=>{});}

/* ---------- her kare ---------- */
let lt=performance.now(),sonSaat=0;
(function dongu(){requestAnimationFrame(dongu);const n=performance.now(),dt=Math.min(.1,(n-lt)/1000);lt=n;if(!room)return;push(false);
 const cs=typeof CUTSCENE!=='undefined'&&CUTSCENE.active;
 for(const p of api.peers.values()){const uz=Math.hypot(p.tx-p.x,p.ty-p.y),k=uz>30?1:Math.min(1,dt*9);p.x+=(p.tx-p.x)*k;p.y+=(p.ty-p.y)*k;p.z+=(p.tz-p.z)*k;
  let da=(p.ta-p.a)%(2*Math.PI);if(da>Math.PI)da-=2*Math.PI;if(da<-Math.PI)da+=2*Math.PI;p.a+=da*Math.min(1,dt*10);
  p.root.position.set(p.x,p.z,-p.y);p.root.rotation.y=p.a+Math.PI/2;const u=camera.position.distanceTo(p.root.position);p.root.visible=!!p.o&&!p.h&&!cs&&u<400;
  const b=Math.max(1,u/14);p.tag.scale.set(1.7*b,.425*b,1);p.tag.position.y=(p.arac?1.6:1.9)+.22*b;if(p.M&&p.root.visible)GERCEK.yuru(p.M,dt,p.s);if(p.ar)SUR.isik(p.ar,false);}
 // saat ve yağmur: en önce girenin dünyası geçerli
 if(playing&&n-sonSaat>2000){sonSaat=n;let h=null;for(const p of others())if(p.j<joined&&(!h||p.j<h.j))h=p;
  if(h&&h.t!=null){const S=__settings;let f=Math.abs(S.time%24-h.t);f=Math.min(f,24-f);if(f>.05||(h.r!=null&&Math.abs((S.rain||0)-h.r)>.05)){S.time=h.t;if(h.r!=null)S.rain=h.r;__applySettings();}}ciz();}
})();
// mini harita: diğer oyuncular (dışarıdaysa kenarda)
const _dm=drawMini;drawMini=function(){_dm();if(!mmImg)return;const S=1024/GW*2.2;for(const p of others()){if(p.h)continue;let x=(p.x-P.x)*S,y=(P.y-p.y)*S;const k=Math.max(Math.abs(x)/190,Math.abs(y)/150,1);x=204+x/k;y=164+y/k;
 mc.beginPath();mc.arc(x,y,9,0,7);mc.fillStyle=COL[p.c];mc.strokeStyle='#0d1220';mc.lineWidth=3;mc.fill();mc.stroke();}};

/* ---------- bağlantı ---------- */
function testOda(){const id=Math.random().toString(36).slice(2),bc=new BroadcastChannel('sow'),M=new Map([[id,{peer:id,sameTab:true,kind:'viewer',presence:{}}]]);let f=()=>{};
 bc.onmessage=e=>{const {i,p,b}=e.data,v=M.has(i);if(b){M.delete(i);f({joined:[],updated:[],left:[{peer:i}]});return;}const q={peer:i,sameTab:false,kind:'viewer',presence:p};M.set(i,q);f({joined:v?[]:[q],updated:v?[q]:[],left:[]});};
 addEventListener('pagehide',()=>bc.postMessage({i:id,b:1}));let P0={};setInterval(()=>bc.postMessage({i:id,p:P0}),1000);
 return {ben:id,presence:async p=>{P0=Object.assign({},P0,p);bc.postMessage({i:id,p:P0});},onPeers:h=>{f=h;},connected:()=>true,onConnection(){}};}
(async()=>{try{room=/[?&]mptest=1/.test(location.search)?testOda():window.claude&&claude.use?await claude.use('room'):null;}catch(e){room=null;}
 if(room){baglan(room);return;}
 if(typeof ODA==='undefined'||!ODA.var()){ciz();return;}
 odaK.hidden=false;bas.hidden=true;durum.textContent='Oda kur, linki arkadaşına at. Ya da onun kodunu yaz.';
 const k=ODA.temiz(new URLSearchParams(location.search).get('oda'));if(k){kodI.value=k;oyn.hidden=true;durum.textContent='Adını yaz, Katıl\'a bas.';if(inp.value){durum.textContent='Oyun yükleniyor, sonra odaya katılacaksın…';
  const bek=()=>{if(playing||kat.disabled)return;if(window.__g)setTimeout(()=>{if(!playing&&!kat.disabled)katil();},1200);else setTimeout(bek,300);};bek();}}   // yükleme bitmeden bağlanınca yavaş cihazda süre doluyor
 ciz();
})();
function baglan(r){room=r;api.on=true;if(r.ben)ben=r.ben;if(r.kod){try{if(r.kuran)localStorage.setItem('sow_oda',r.kod);sahip=localStorage.getItem('sow_oda')===r.kod;}catch(e){sahip=!!r.kuran;}}const bitti=()=>{for(const id of [...api.peers.keys()])ayril(id);room=null;api.on=false;ciz();};
 room.onPeers(c=>{for(const q of c.joined)al(q);for(const q of c.updated)al(q);for(const q of c.left)ayril(q.peer);ciz();},bitti);
 room.onConnection(()=>{ciz();},()=>{});push(true);ciz();setTimeout(ciz,2500);}
return api;})();
