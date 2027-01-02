// Kurucu menüsü (sadece geliştirme / kapalı beta). Bilgisayarda F2 veya `, telefonda sol üstteki "Kurucu" düğmesi.
// Işınlanma, tam harita (dokun → oraya git), saat, yağmur, duvardan geçme, hız, grafik, FPS, ara sahne tekrarı.
(function(){
// [ad, x, y, z|null, bakış yönü (dünya dx,dy), kamera mesafesi]; L = Hbf yerel koordinatı (u,w)
const L=(u,w,z,lu,lw,d)=>{const p=hbfToWorld(u,w),q=hbfToWorld(u+lu,w+lw);return [p[0],p[1],z,q[0]-p[0],q[1]-p[1],d];};
const SPOTS={
 'Hauptbahnhof':[['Hbf önü',...L(27,32,null,0,-1,10)],['Schalterhalle',...L(23,-8,-3.65,0,-1,7)],['Klett-Passage',10,585,-7.45,1,.2,6],['Stadtbahn',15.9,572.4,-13.25,.86,-.5,6],['S-Bahn tief',-59,618,-19.75,.5,.86,6],
  ['Gleis 1–16',...L(-49.9,-196,1.74,0,-1,7)],['Gleis 15: Cannstatt treni',216,808,1.74,.51,.86,8],['Tünel girişi',...L(57,-3,null,1,-.1,8)]],
 'LBBW':[['LBBW meydanı',-30,822,1.55,18,16,10],['Sarı rampa',8,862,1.55,10,24,8]],
 'Königstraße':[['Königstraße başı',42,475,null,-.52,-.85,8],['Pusteblume',-52,321,null,-.52,-.85,8],['Domkirche',-107,239,null,.6,-.4,9],['Obere Königstraße',-260,-20,null,-.52,-.85,8],['Patio şantiyesi',-329,-140,null,.6,-.6,9],['Rotebühlplatz ucu',-478,-385,null,-.52,-.85,9]],
 'Schlossplatz':[['Jubiläumssäule',-80,75],['Königsbau kafe',-150,125],['Musikpavillon',-145,104],['U-Bahn Bolzstraße',-130,152],['Kleiner Schlossplatz',-180,50],['Ehrenhof',10,22],['Planietunnel',-23,-65],['Charlottenplatz',110,-200]],
 'Bad Cannstatt':[['Bahnhof meydanı',2664,2714,null,.3,-.95,10],['Bahnhof salonu',2690.5,2664.3,-22.9,.95,-.3,7],['Unterführung',2680.4,2646,-22.8,-.28,-.96,6],['S-Bahn Gleis 2/3',2656,2632.4,-17.8,.96,-.29,8],['Gleis 4/5 (Hbf treni)',2646,2622.5,-17.9,.96,-.28,8],['Güney girişi',2651,2553,null,.2,.98,9],['Wilhelmsplatz',2609,2821,null,.8,.6,9],['Stadtbahn durağı',2578,2807,null,-.66,-.75,9],['Yaya köprüsü',2538,2768.5,-20.7,.66,.75,7],['Marktstraße',2545,2912,null,-.93,.38,8],['Altes Rathaus',2399,3016,null,.6,.8,9],['Marktplatz',2478,2996,null,-.5,.87,9],['Klösterle',2334,3053,null,-.1,1,8]],
 'Stuttgart manzarası':[['Kriegsberg (Nord)',-333,999,null,0.16,-0.99,7],['Nord yamacı',-470,1895,null,0.16,-0.99,7],['Feuerbacher Heide',-1445,1730,null,0.58,-0.82,7],['Batı yamacı',-1565,1100,null,0.76,-0.65,7],['Killesberg yönü',-215,1910,null,0.03,-1.00,7]],
 'Neckar':[['Baraj (Wehr)',2076,2562,null,.75,-.66,9],['Schleuse',2160,2560,null,.6,-.8,9],['Neckarsteg',2060,2676.4,-24.6,1,.01,8],['Behelfsbrücke',2224,3026,-24.6,-.75,.66,8],['Wilhelmsbrücke (kapalı)',2262,3189,null,.75,-.66,9],['Mühlsteg',2560,3528,-25.9,.74,-.67,8]],
 'Ana yollar':[['Olgastraße',179.1,-622.4,null,0.53,0.85,9],['Österreichischer Platz',-566.8,-953.6,null,-0.47,-0.88,9],['Marienplatz',-858.8,-1498.4,null,0.09,-1.0,9],['Neue Weinsteige',62.6,-2029.3,null,-0.37,0.93,9],['Degerloch',-807.2,-3130.8,null,-0.72,-0.7,9],['Neckartor (B14)',804.9,1231.1,null,0.62,0.78,9],['Neckar köprüsü',2211.4,2471.7,null,-0.83,-0.56,9],['Bad Cannstatt',2629.5,2899.1,null,-0.64,-0.77,9],['Heilbronner Straße',25.0,1700.4,null,-0.34,-0.94,9],['Pragsattel',199.1,3506.4,null,0.63,-0.77,9],['Feuerbach',-1503.5,3818.6,null,-0.96,0.28,9],['Theodor-Heuss-Straße',-401.2,63.4,null,0.63,0.78,9]]};
{const b=MAP_EXT.bounds;for(const k in SPOTS)SPOTS[k]=SPOTS[k].filter(s=>s[1]>b[0]&&s[1]<b[1]&&s[2]>b[2]&&s[2]<b[3]);}
if(window.BW&&BW.on)SPOTS['Baden-Württemberg (deneme)']=BW.sehir.map((s,k)=>[s[0],'bw',k]);
const ALL=Object.values(SPOTS).flat();
const css=`#adm{position:fixed;top:70px;right:16px;width:290px;max-height:calc(100% - 90px);overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;z-index:60;background:rgba(14,16,14,.95);color:#e9ecdf;
font:13px/1.35 system-ui,sans-serif;border:1px solid #ffd02e55;border-radius:12px;padding:12px;display:none}
#adm h3{margin:0;font-size:14px;color:#ffd02e}#adm .hd{display:flex;justify-content:space-between;align-items:center;margin-bottom:6px}
#adm button{background:#2a2f26;color:#e9ecdf;border:1px solid #444;border-radius:7px;padding:6px 8px;margin:2px;cursor:pointer;font:inherit;font-size:12px;touch-action:manipulation}
#adm button:hover{border-color:#ffd02e}#adm .row{margin:10px 0}#adm input[type=range]{width:100%;height:28px}
#adm input[type=number]{width:70px;background:#222;color:#eee;border:1px solid #444;border-radius:4px;padding:3px;font-size:16px}
#adm button.on{background:#ffd02e;color:#111}#admPos{font-family:monospace;color:#aab;white-space:pre-line}
.admBtn{left:calc(12px + env(safe-area-inset-left));top:calc(10px + env(safe-area-inset-top))}#admMapB{left:calc(116px + env(safe-area-inset-left))}
body.touch #adm{top:0;bottom:0;left:0;right:auto;width:min(330px,88vw);max-height:none;border-radius:0 14px 14px 0;padding:calc(12px + env(safe-area-inset-top)) 14px 24px calc(14px + env(safe-area-inset-left))}
body.touch #adm button{min-height:42px;padding:8px 12px;font-size:14px;margin:3px 2px}
#amap{position:fixed;inset:0;z-index:65;background:#0a0d16;display:none;touch-action:none;overflow:hidden}
#amap canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none}
#amap .x{right:calc(14px + env(safe-area-inset-right));top:calc(12px + env(safe-area-inset-top))}
#amap .go{left:50%;transform:translateX(-50%);bottom:calc(28px + env(safe-area-inset-bottom));background:#ffd02e;color:#0d1220;border:0;display:none}
#amap p{position:absolute;left:calc(14px + env(safe-area-inset-left));top:calc(14px + env(safe-area-inset-top));margin:0;font:600 14px system-ui;color:#f3f4f8;background:#0d1220dd;padding:9px 12px;border-radius:10px;max-width:60vw}
#amap small{position:absolute;left:50%;bottom:6px;transform:translateX(-50%);font:9px system-ui;color:#ddd;white-space:nowrap}
#amap .tb{position:absolute;z-index:2;min-height:44px;border-radius:12px;padding:0 16px;font:600 15px system-ui;cursor:pointer}#amap .x{background:#0d1220;color:#f3f4f8;border:1px solid #ffd02e88}`;
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
const d=document.createElement('div');d.id='adm';d.innerHTML=`<div class="hd"><h3>Kurucu menüsü</h3><button id="admX2">Kapat ✕</button></div>
<div id="admPos"></div>
<div class="row"><button id="admMap">Tam harita</button><button id="admNoclip">Duvardan geç</button><button id="admFast">Hız x4</button></div>
${Object.entries(SPOTS).map(([g,l])=>`<div class="row"><b>${g}</b><br>${l.map(s=>`<button data-tp="${ALL.indexOf(s)}">${s[0]}</button>`).join('')}</div>`).join('')}
<div class="row"><b>Saat <span id="admTv"></span></b><input type="range" id="admT" min="0" max="24" step="0.25">
<button data-ts="0">Durdur</button><button data-ts="60">Normal</button><button data-ts="600">Hızlı</button><button id="admRain">Yağmur</button></div>
<div class="row"><b>Grafik</b><br><button data-q="low">Düşük</button><button data-q="medium">Orta</button><button data-q="high">Yüksek</button></div>
<div class="row">x <input type="number" id="admX"> y <input type="number" id="admY"> <button id="admGo">Git</button></div>
<div class="row"><button id="admCut">Introyu oynat</button></div>
<div style="color:#889;font-size:11px">Bilgisayarda: F2 / \` aç-kapat · T saat +1 · R yağmur</div>`;
document.body.appendChild(d);
const $a=id=>document.getElementById(id);
const S=()=>window.__settings||{};
const apply=()=>{if(window.__applySettings)__applySettings();};
let noclip=false,fast=false;const origBlocked=blocked;
blocked=function(x,y){return noclip?false:origBlocked(x,y);};
const isOpen=()=>d.style.display==='block';
function show(v){d.style.display=v?'block':'none';document.body.classList.toggle('adm',v);}

/* ışınlanma: hedef kat (yer altı/peron) kurulana kadar oyuncu o yükseklikte tutulur, sonra en yakın serbest noktaya oturur */
let hold=null;
function snap(z){for(let r=0;r<=9;r+=.6)for(let k=0;k<(r?14:1);k++){const a=k/14*6.2832,x=hold.x+Math.cos(a)*r,y=hold.y+Math.sin(a)*r;P.x=x;P.y=y;hero.position.y=z;const g=groundH(x,y);
  if(Math.abs(g-z)<.35&&!origBlocked(x+.02,y)&&!origBlocked(x-.02,y)&&!origBlocked(x,y+.02))return true;}P.x=hold.x;P.y=hold.y;return false;}
const surfZ=(x,y)=>{const h=hAt(x,y),d=window.YOLLAR&&YOLLAR.deckH?YOLLAR.deckH(x,y,null):null;return d!==null&&d>h?d+.05:h;};   // köprü üstü
function tp(x,y,z,dx,dy,dist){if(x==='bw')return BW.sehirGit(y);if(window.BW&&BW.on&&BW.dis(x,y)){hold=null;return BW.git(x,y,'Harita');}if(window.MOD&&MOD.isinla(x,y,z,dx,dy))return;P.x=x;P.y=y;P.spd=0;camCur=null;
  if(dx||dy){const a=Math.atan2(dy,dx);P.a=a;camYaw=a+Math.PI;camPitch=z!=null?.16:.24;camDist=dist||9;}
  hold={x,y,z:z==null?null:z,t:performance.now()};if(z==null)hero.position.y=surfZ(x,y);
  if(typeof toast==='function'&&Math.hypot(x+80,y-75)>350)toast('Yükleniyor…','Bu bölgenin haritası birkaç saniyede gelir.');}
function holdStep(){if(!hold)return;const dt=performance.now()-hold.t;
  if(hold.z==null){hold=null;return;}
  P.x=hold.x;P.y=hold.y;hero.position.y=hold.z;const ok=(dt>250)&&snap(hold.z);
  if(ok){hold=null;camCur=null;}else{P.x=hold.x;P.y=hold.y;hero.position.y=hold.z;if(dt>45000)hold=null;}}

/* tam harita: 2,8 × 2,8 km hava fotoğrafı (ext_overview.jpg), sürükle / iki parmak / tekerlek, dokun → git */
const MG=MAP_EXT.grid,MX=MG.x0,MY=MG.y1,IW=MG.cols*128,IH=MG.rows*128,MS=MG.cell/128;let mapEl=null,mapOpen=false,secim=null,redraw=()=>{};
const PINS=[['Hbf',...hbfToWorld(23,0)],['Gleise 1–16',...hbfToWorld(-48,-230)],['LBBW',-10,838],['Schlossplatz',-87,82],['Neues Schloss',26,31],['Königsbau',-150,125],['Charlottenplatz',131,-190],['Marienplatz',-930,-1525],['Olgaeck',392,-1010],['Bad Cannstatt',2640,2850],['Neckar köprüsü',2160,2420],['Pragsattel',94,3640],['Feuerbach',-1240,4090],['Degerloch',-820,-3050],['Weilimdorf',-5045,4152],['Botnang',-4105,116],['Vaihingen',-5231,-5171],['Möhringen',-2431,-5565],['Plieningen',2483,-8512],['Hohenheim',2244,-7335],['Sillenbuch',2392,-3629],['Hedelfingen',5270,-2364],['Untertürkheim',5132,277],['Zuffenhausen',-1032,5753],['Stammheim',-2200,7300],['Münster',2849,4839]];
{const b=MAP_EXT.bounds;for(let i=PINS.length-1;i>=0;i--)if(PINS[i][1]<b[0]||PINS[i][1]>b[1]||PINS[i][2]<b[2]||PINS[i][2]>b[3])PINS.splice(i,1);}
function buildMap(){const el=document.createElement('div');el.id='amap';el.innerHTML='<canvas></canvas><p>Haritada bir yere dokun</p><button class="tb x">Kapat ✕</button><button class="tb go">Buraya git</button><small>Datengrundlage: LGL, www.lgl-bw.de · dl-de/by-2-0 · Yollar © OpenStreetMap contributors</small>';document.body.appendChild(el);
  const c=el.querySelector('canvas'),x=c.getContext('2d'),go=el.querySelector('.go'),img=new Image();let k=1,ox=0,oy=0,sel=null,W=0,H=0,dpr=1;
  const to=(wx,wy)=>[(wx-MX)/MS*k+ox,(MY-wy)/MS*k+oy],from=(sx,sy)=>[MX+(sx-ox)/k*MS,MY-(sy-oy)/k*MS];
  const clampV=()=>{const m=Math.max(W/IW,H/IH);k=Math.max(m,Math.min(9,k));ox=Math.min(0,Math.max(W-IW*k,ox));oy=Math.min(0,Math.max(H-IH*k,oy));};
  redraw=()=>{dpr=Math.min(2,devicePixelRatio||1);W=innerWidth;H=innerHeight;c.width=W*dpr;c.height=H*dpr;clampV();x.setTransform(dpr,0,0,dpr,0,0);x.fillStyle='#2a3026';x.fillRect(0,0,W,H);if(img.complete&&img.naturalWidth)x.drawImage(img,ox,oy,IW*k,IH*k);
   x.font='600 13px system-ui';x.textBaseline='middle';for(const [n,px,py] of PINS){const [a,b]=to(px,py),w=x.measureText(n).width+14;x.fillStyle='#0d1220dd';x.beginPath();x.rect(a-w/2,b-28,w,20);x.fill();x.fillStyle='#ffd02e';x.beginPath();x.arc(a,b,4,0,7);x.fill();x.fillStyle='#f3f4f8';x.fillText(n,a-w/2+7,b-18);}
   const [a,b]=to(P.x,P.y);x.save();x.translate(a,b);x.rotate(-P.a+Math.PI/2);x.fillStyle='#4aa8ff';x.strokeStyle='#fff';x.lineWidth=2.5;x.beginPath();x.moveTo(0,-13);x.lineTo(9,10);x.lineTo(0,5);x.lineTo(-9,10);x.closePath();x.fill();x.stroke();x.restore();
   if(sel){const [p,q]=to(...sel);x.strokeStyle='#ff5a3c';x.lineWidth=3;x.beginPath();x.arc(p,q,12,0,7);x.moveTo(p-18,q);x.lineTo(p+18,q);x.moveTo(p,q-18);x.lineTo(p,q+18);x.stroke();}};
  img.onload=()=>redraw();img.src='assets/aerial/ext_overview.jpg';
  const pts=new Map();let mv=0,pd=0;const zoom=(f,sx,sy)=>{const k0=k;k*=f;const m=Math.max(W/IW,H/IH);k=Math.max(m,Math.min(9,k));ox=sx-(sx-ox)*k/k0;oy=sy-(sy-oy)*k/k0;redraw();};
  c.addEventListener('pointerdown',e=>{if(!pts.size)mv=0;pts.set(e.pointerId,[e.clientX,e.clientY]);try{c.setPointerCapture(e.pointerId);}catch(_){}pd=0;e.preventDefault();});
  c.addEventListener('pointermove',e=>{const o=pts.get(e.pointerId);if(!o)return;const n=[e.clientX,e.clientY];if(pts.size===1){ox+=n[0]-o[0];oy+=n[1]-o[1];mv+=Math.hypot(n[0]-o[0],n[1]-o[1]);redraw();}pts.set(e.pointerId,n);
   if(pts.size===2){mv=99;const [p,q]=[...pts.values()],l=Math.hypot(p[0]-q[0],p[1]-q[1]);if(pd)zoom(l/pd,(p[0]+q[0])/2,(p[1]+q[1])/2);pd=l;}});
  const up=e=>{const had=pts.delete(e.pointerId);pd=0;if(had&&!pts.size&&mv<9&&e.type==='pointerup'){sel=from(e.clientX,e.clientY);go.style.display='block';redraw();}};c.addEventListener('pointerup',up);c.addEventListener('pointercancel',up);
  c.addEventListener('wheel',e=>{e.preventDefault();zoom(e.deltaY>0?.87:1.15,e.clientX,e.clientY);},{passive:false});
  el.querySelector('.x').onclick=()=>{secim=null;openMap(false);};go.onclick=()=>{const s=sel;sel=null;go.style.display='none';openMap(false);const f=secim;secim=null;if(s){if(f)f(s[0],s[1]);else tp(s[0],s[1],null);}};
  addEventListener('resize',()=>{if(mapOpen)redraw();});
  el.center=()=>{W=innerWidth;H=innerHeight;k=Math.max(W/IW,H/IH,1.6);const [a,b]=to(P.x,P.y);ox+=W/2-a;oy+=H/2-b;sel=null;go.style.display='none';};return el;}
function openMap(v){if(!mapEl)mapEl=buildMap();if(v){mapEl.querySelector('.go').textContent='Buraya git';mapEl.querySelector('p').textContent='Haritada bir yere dokun';}mapOpen=v;mapEl.style.display=v?'block':'none';if(v){show(false);mapEl.center();redraw();}}

d.addEventListener('click',e=>{const b=e.target;if(b.tagName!=='BUTTON')return;
  if(b.dataset.tp!==undefined){const s=ALL[+b.dataset.tp];tp(...s.slice(1));if(document.body.classList.contains('touch'))show(false);}
  if(b.dataset.ts!==undefined){S().timeScale=+b.dataset.ts;apply();}
  if(b.dataset.q){S().quality=b.dataset.q;apply();}
  if(b.id==='admX2')show(false);
  if(b.id==='admMap')openMap(true);
  if(b.id==='admGo')tp(+$a('admX').value,+$a('admY').value,null);
  if(b.id==='admRain'){S().rain=S().rain>0?0:1;apply();}
  if(b.id==='admNoclip'){noclip=!noclip;b.classList.toggle('on',noclip);}
  if(b.id==='admFast'){fast=!fast;b.classList.toggle('on',fast);}
  if(b.id==='admCut'){show(false);if(window.__cut&&__cut.start)__cut.start('kapidan_cikis');}
  b.blur&&b.blur();});
$a('admT').addEventListener('input',e=>{S().time=+e.target.value;apply();});
addEventListener('keydown',e=>{if(e.code==='F2'||e.code==='Backquote'){e.preventDefault();show(!isOpen());}});
if(/[?&]touch=1/.test(location.search)||matchMedia('(pointer:coarse)').matches||('ontouchstart' in window&&navigator.maxTouchPoints>0)){
  const mk=(id,t,fn)=>{const b=document.createElement('button');b.id=id;b.className='tb admBtn';b.textContent=t;b.addEventListener('click',()=>{fn();b.blur();});document.body.appendChild(b);};
  mk('admOpenB','⚙ Kurucu',()=>show(true));}
// hız x4: konum farkını büyüt · FPS sayacı
let lx=null,ly=null,fr=0,ft=performance.now(),fps=0;
(function loop(now){const P=__g.P;fr++;if(now-ft>1000){fps=Math.round(fr*1000/(now-ft));fr=0;ft=now;}
  holdStep();
  if(fast&&lx!==null){const dx=P.x-lx,dy=P.y-ly;if(Math.hypot(dx,dy)<2){P.x+=dx*3;P.y+=dy*3;}}
  lx=P.x;ly=P.y;
  if(isOpen()){const t=S().time||0;$a('admPos').textContent=`${fps} FPS\nx ${P.x.toFixed(1)}  y ${P.y.toFixed(1)}  saat ${String(Math.floor(t)).padStart(2,'0')}:${String(Math.floor((t%1)*60)).padStart(2,'0')}`;
    $a('admTv').textContent=t.toFixed(1);if(document.activeElement!==$a('admT'))$a('admT').value=t;
    $a('admRain').classList.toggle('on',(S().rain||0)>0);for(const b of d.querySelectorAll('[data-q]'))b.classList.toggle('on',b.dataset.q===S().quality);}
  requestAnimationFrame(loop);})(performance.now());
window.__adm={sec(ad,f){openMap(true);secim=f;mapEl.querySelector('.go').textContent=ad;mapEl.querySelector('p').textContent=ad+': haritada bir yere dokun';},tp,ALL,openMap,show,get holding(){return !!hold;}};
})();
