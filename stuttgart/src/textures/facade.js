// Stuttgart Open World — Cephe sistemi (dokular ajanının alanı)
// Not: Dosyalar klasik <script> olarak sırayla yüklenir; üst seviye const/let'ler ortak (global) kapsamdadır.
//
// Fikir: LoD2 duvarları metre bazlı UV alır (u = duvar boyunca m, v = bina tabanından yukarı m). Shader bu
// koordinatlardan kat/aks ızgarasını kurar: zemin kat (vitrin/rustik), normal katlar, en üstte korniş, üstü (kalkan
// duvarı) düz sıva. Pencere aksı her duvarda tamsayıya yuvarlanır (köşede yarım pencere yok), katlar bina başına sabit.
// Pencere/sıva detayları prosedürel atlas dokusundan gelir (motor bağımsız PNG/JPG, üretici: src/textures/tools/):
//   assets/textures/facade_albedo.jpg 1024² sRGB   8 stil x (normal kat + zemin kat modülü)   make_facade_atlas.py
//   assets/textures/facade_mask.png    512²         R boyanabilir, G cam, B camda dikey konum / dışında tabela bandı
// Bina başına (deterministik, adres+taban izinden hash): stil, sıva/taş rengi, cam tonu, kat yüksekliği, aks genişliği,
// mağaza zemin katı, jaluzi. Camlarda gökyüzü/karşı bina yansıması (emissive, Fresnel), güneş parlaması (düşük roughness).
// Uzakta (mip ≥ ~4) modül ortalamasına geçilir → moiré ve atlas taşması yok.
//
// v2 (Aralık 2026): 2. atlas (facade_albedo2.jpg / facade_mask2.png, üretici make_facade_atlas2.py) ile stil 8..15:
//   8 nk50_putz · 9 nk50_band · 10 schalbeton · 11 beton_glas · 12 vorhang (cam-çelik) · 13 stone30 · 14 gruender · 15 sand_schlicht
//   window.FACADE_VARIANT(b) → {style,tint,glass,era,label}: LoD2 alan/yükseklik/çatı/isim ipuçlarına göre deterministik tip seçimi.
//   Cephe kabartması: albedo parlaklığından ekran-uzayı normal sapması (derz, kalıp izi, söve); ıslakta roughness düşer + su izi.
//   window.ROOF_TINT(i) + applyRoofDetail(mat) + roofTintPush/roofTintAttach: çatı malzeme dokuları (Ziegel/Schiefer/Kupfer/Kies/Bitumen).
// Motor arayüzü (src/engine/buildings.js çağırır):
//   facadeBuilding(b) → bp            bina parametreleri (bina başına bir kez)
//   facadeWall(pts, h, zo, bp) → fw   duvar parametreleri (pts: THREE.Vector3 yerel x,y,z(+zo); h: yatay teğet)
//   facadeVertex(p, zo, fw, uvArr)    köşe başına: uv'yi uvArr'a, cephe özniteliklerini kendi dizilerine ekler
//   facadeAttach(geo)                 facA/facB/facC/facD özniteliklerini geometriye bağlar
//   facadeMaterial()                  duvar malzemesi (MeshStandardMaterial + shader yaması)
const loader=new THREE.TextureLoader();
const maxAniso=renderer.capabilities.getMaxAnisotropy();

/* ---------- stil tablosu (atlas sırası make_facade_atlas.py ile aynı) ---------- */
// bay: hedef aks genişliği (m) · fl: kat yüksekliği · gr: zemin kat · co: korniş yüksekliği · bl: jaluzi olabilir · rf: yansıtıcı cam
const FAC_STYLES=[
 {id:'nk_2fl',      bay:3.0,fl:3.25,gr:4.3,co:0.30,bl:1,rf:0},
 {id:'nk_3fl',      bay:3.3,fl:3.20,gr:4.3,co:0.25,bl:1,rf:0},
 {id:'nk_stone',    bay:2.9,fl:3.30,gr:4.3,co:0.35,bl:1,rf:0},
 {id:'modern_band', bay:3.0,fl:3.50,gr:4.3,co:0.22,bl:1,rf:1},
 {id:'modern_stone',bay:3.1,fl:3.60,gr:4.5,co:0.30,bl:1,rf:1},
 {id:'hist_sand',   bay:3.4,fl:4.10,gr:4.6,co:0.80,bl:0,rf:0},
 {id:'hist_baroque',bay:3.5,fl:4.30,gr:4.6,co:0.70,bl:0,rf:0},
 {id:'hist_old',    bay:2.8,fl:3.20,gr:3.6,co:0.45,bl:0,rf:0},
 {id:'nk50_putz',   bay:3.0,fl:3.20,gr:4.0,co:0.25,bl:1,rf:0},
 {id:'nk50_band',   bay:3.0,fl:3.30,gr:4.2,co:0.22,bl:1,rf:0},
 {id:'schalbeton',  bay:3.0,fl:3.60,gr:4.5,co:0.20,bl:0,rf:0},
 {id:'beton_glas',  bay:3.0,fl:3.50,gr:4.5,co:0.30,bl:0,rf:1},
 {id:'vorhang',     bay:3.0,fl:3.60,gr:4.5,co:0.22,bl:0,rf:1},
 {id:'stone30',     bay:3.0,fl:3.60,gr:4.5,co:0.45,bl:1,rf:0},
 {id:'gruender',    bay:3.3,fl:3.90,gr:4.6,co:0.70,bl:0,rf:0},
 {id:'sand_schlicht',bay:3.3,fl:4.00,gr:4.6,co:0.60,bl:0,rf:0},
];
const FAC_HIST=new Set([5,6,7,14,15]);
// Gerçekçi renk paletleri (sRGB hex, ekranda görünen)
const FAC_PAL={
 plaster:['#e8dcc4','#d9cdb3','#cfc6b8','#e2d6bd','#d8c7a2','#c9bfae','#efe9dd','#bfb8ad','#e6d3b0','#dcd6cc','#d4c9b0','#ebe2cf','#e0d2b4','#d6d0c4'],
 modern:['#e9e7e2','#d6d4cf','#c7c5c0','#efe9dd','#bfbbb3','#dcd8cf'],
 stone:['#d8d2c4','#cfc8b8','#bdb8ae','#d9ceb6','#c8c4bc','#d4c7aa'],
 sand:['#d3c29c','#cbb892','#d8c9a6','#c4b390'],
 concrete:['#a9a7a2','#9c9a95','#b4b2ad','#8f8d88','#a39f97','#b9b6ae'],
 glass:['#2f3a37','#2e3843','#26292d','#39362f','#34424f','#2a3338'],
};
// Bilinen binalar (adres → stil, renk). Kaynak: genel bilgi; LoD2 "Funktion" taşımadığı için elle. Emin olunmayanlar işaretli.
const FAC_KNOWN={
 'Schloßplatz 4':        {s:15,c:'#e8dcc0'}, // Neues Schloss — sade açık kumtaşı/sıva (landmark ajanı ayrıca modelliyor)
 'Königstraße 28':       {s:5,c:'#d6c6a0'},  // Königsbau — klasisist kumtaşı
 'Schloßplatz 2':        {s:13,c:'#d2c3a0'}, // Kunstgebäude 1961-65 — sadeleştirilmiş taş cephe (Bonatz)
 'Kleiner Schloßplatz 1':{s:12,c:'#d9d7d2',g:'#26303a'},  // Kunstmuseum — yansıtıcı cam küp
 'Schillerplatz 6':      {s:7,c:'#e3d6bb'},  // Altes Schloss
 'Schillerplatz 5':      {s:7,c:'#e4c995'},  // Alte Kanzlei — okr sıva
 'Schillerplatz 4':      {s:6,c:'#e8dcc2'},  // Prinzenbau
 'Schillerplatz 1':      {s:5,c:'#c9b691'},  // Fruchtkasten — kumtaşı
 'Oberer Schloßgarten 6':{s:5,c:'#d4c5a3'},  // Staatstheater — kumtaşı
 'Dorotheenstraße 4':    {s:14,c:'#e3d2ad'}, // Markthalle — Jugendstil sıva + kumtaşı
 'Konrad-Adenauer-Straße 2':{s:6,c:'#ebe3cf'},// Wilhelmspalais — klasisist
 'Konrad-Adenauer-Straße 3':{s:11,c:'#c5c3be',g:'#2e3843'},// Landtag BW 1961 (Kurt Viertel) — beton + cam modernizmi
 'Königstraße 9':        {s:9,c:'#d4c8ac'},  // (emin değil) 1950'ler Nachkriegsbau
};
// Alışveriş sokakları: zemin katta vitrin olasılığı yüksek
const FAC_SHOP_RE=/Königstraße|Schulstraße|Marktplatz|Marktstraße|Kirchstraße|Hirschstraße|Eberhardstraße|Bolzstraße|Stiftstraße|Charlottenplatz|Sporerstraße|Dorotheenstraße|Holzstraße|Lautenschlagerstraße|Friedrichstraße|Karlspassage|Rathauspassage|Kronprinzstraße|Calwer|Stephanstraße|Esslinger/;

function facHash(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
function facRng(seed){let s=seed||1;return ()=>{s=Math.imul(s^(s>>>15),2246822507);s=Math.imul(s^(s>>>13),3266489909);s^=s>>>16;return (s>>>0)/4294967296;};}
function facPick(r,arr){return arr[Math.min(arr.length-1,Math.floor(r()*arr.length))];}
function facWeighted(r,opts){let t=0;for(const o of opts)t+=o[1];let x=r()*t;for(const o of opts){if((x-=o[1])<=0)return o[0];}return opts[0][0];}
const facHex=h=>[parseInt(h.slice(1,3),16)/255,parseInt(h.slice(3,5),16)/255,parseInt(h.slice(5,7),16)/255];

/* ---------- bina tipi (FACADE_VARIANT) ---------- */
const FAC_AUTO_RE={konig:/Königstraße|Schulstraße|Calwer|Eberhardstraße|Bolzstraße|Sporerstraße|Lautenschlagerstraße|Friedrichstraße|Kronprinzstraße|Stiftstraße/,
 verkehr:/Konrad-Adenauer|Urbanstraße|Willy-Brandt|Planie|Neckarstraße|Hauptstätter|Charlottenplatz|Theodor-Heuss|Holzstraße/,
 altstadt:/Schillerplatz|Marktplatz|Münzplatz|Hirschstraße|Kirchstraße|Stiftsstraße|Dorotheenstraße|Karlsplatz/};
const FAC_ERA={0:'1950er',1:'1950er',2:'1950er',3:'1960-70er',4:'1960-70er',5:'19.Jh',6:'Gründerzeit',7:'Altstadt',8:'1950er',9:'1950er',10:'1960er',11:'1960-70er',12:'modern',13:'1930/60er',14:'Gründerzeit',15:'klassizistisch'};
const FAC_METRICS=new WeakMap();
function facMetrics(b){
 let m=FAC_METRICS.get(b);if(m)return m;
 const eaves=new Map();let rmin=1e9,rmax=-1e9,area=0;
 for(const f of b.w){let zmin=1e9;for(let k=2;k<f.length;k+=3)zmin=Math.min(zmin,f[k]);let top=1e9,L=0;
  for(let k=0;k<f.length;k+=3){if(f[k+2]>zmin+0.5)top=Math.min(top,f[k+2]);const k2=(k+3)%f.length;L=Math.max(L,Math.hypot(f[k2]-f[k],f[k2+1]-f[k+1]));}
  if(top<1e9&&zmin<1.5){const key=Math.round(top*2)/2;eaves.set(key,(eaves.get(key)||0)+L);}}
 for(const f of b.r)for(let k=2;k<f.length;k+=3){rmin=Math.min(rmin,f[k]);rmax=Math.max(rmax,f[k]);}
 if(b.fp)for(const p of b.fp){let a=0;for(let k=0;k<p.length;k+=2){const k2=(k+2)%p.length;a+=p[k]*p[k2+1]-p[k2]*p[k+1];}area+=Math.abs(a/2);}
 let E=b.h,best=-1;for(const [k,v] of eaves)if(v>best){best=v;E=k;}
 m={E,flat:(rmax-rmin)<1.5,rise:rmax-rmin,area};FAC_METRICS.set(b,m);return m;
}
// Deterministik bina tipi. Girdi: LoD2 bina (b.n adres, b.h, b.fp, b.w, b.r). Çıktı: {style 0..15, tint '#rrggbb', glass '#rrggbb', era, label}.
// Kaynak/varsayım: Stuttgart-Mitte'nin çoğu 1944 sonrası yeniden inşa (Nachkrieg); Königstraße'de 50'ler + modern mağaza cepheleri,
// Konrad-Adenauer-Str./Planie'de 60-70'ler beton/cam, Altstadt'ta alçak dik çatılı eski sıva; yüksek düz çatılı büyük gövdeler cam-çelik/beton.
function FACADE_VARIANT(b){
 const m=facMetrics(b);const {E,flat,area}=m;
 const seed=facHash(b.n+'|'+(b.fp&&b.fp[0]?b.fp[0].slice(0,4).join(','):'')+'|'+b.h);const r=facRng(seed);
 const known=FAC_KNOWN[b.n];let style,tint,glass=null;
 const dis=b.cls!==undefined&&window.BINA_DIS?BINA_DIS.stil(b,m,r):null;   // dış mahalle: türe göre (bina_dis.js)
 if(dis){style=dis.style;tint=dis.tint;}
 else if(known){style=known.s;tint=known.c;glass=known.g||null;}
 else{
  const kg=FAC_AUTO_RE.konig.test(b.n),vk=FAC_AUTO_RE.verkehr.test(b.n);
  let opts;
  if(E<5.5)opts=[[0,3],[1,2],[8,2.5],[3,1]];
  else if(flat&&(E>24||area>2500))opts=[[12,3],[11,2.5],[4,1.5],[3,1],[10,1.6],[13,0.8]];
  else if(flat)opts=[[9,3],[8,3],[0,1.6],[1,1.4],[2,1.4],[3,1.4],[10,1.2],[11,1.5],[13,1],[12,0.8],[14,0.8],[4,0.6]];
  else opts=[[14,3],[8,2.6],[0,2],[1,2],[2,1.6],[13,0.6],[6,0.5],[7,0.7],[5,0.35],[15,0.3]];
  if(kg)opts=opts.map(([k,w])=>[k,w*(k===9||k===8||k===12||k===13?1.8:k===14||k===5?0.7:1)]);
  if(vk)opts=opts.map(([k,w])=>[k,w*(k===10||k===11||k===12||k===4?2.2:1)]);
  style=facWeighted(r,opts);
  // Altstadt (Schillerplatz/Marktplatz çevresi): dik çatılı alçak binalar → eski şehir sıvası
  const fp=b.fp&&b.fp[0];if(fp&&!flat&&E<20&&m.rise>5){const cx=fp[0],cy=fp[1];if((cx<-150&&cy<-20&&cy>-300||FAC_AUTO_RE.altstadt.test(b.n))&&r()<0.5)style=7;}
  const S=style;
  tint=facPick(r,S===3||S===12?FAC_PAL.modern:S===4||S===13?FAC_PAL.stone:S===5||S===15?FAC_PAL.sand:S===10||S===11?FAC_PAL.concrete:FAC_PAL.plaster);
 }
 if(!glass)glass=(style===4||style===3||style===11||style===12)?facPick(r,['#34424f','#2e3843','#39362f','#2a3338']):facPick(r,FAC_PAL.glass);
 return {style,tint,glass,era:FAC_ERA[style],label:FAC_STYLES[style].id,dis};
}
window.FACADE_VARIANT=FACADE_VARIANT;

/* ---------- bina parametreleri ---------- */
function facadeBuilding(b){
 const seed=facHash(b.n+'|'+(b.fp&&b.fp[0]?b.fp[0].slice(0,4).join(','):'')+'|'+b.h);const r=facRng(seed^0x5bd1e995);
 const {E}=facMetrics(b);
 const V=FACADE_VARIANT(b);const style=V.style,tint=V.tint,glass=V.glass;
 const st=FAC_STYLES[style];const jit=()=>0.94+0.12*r();
 const hist=FAC_HIST.has(style);
 let shop=hist?1:(FAC_SHOP_RE.test(b.n)?(r()<0.9?1:0):(r()<0.3?1:0));
 if(style===7&&!/Schillerplatz|Marktplatz/.test(b.n))shop=r()<0.5?1:0;
 const D=V.dis;if(D)shop=D.shop||0;
 const co=st.co*(0.9+0.2*r());
 let gr=shop?st.gr*jit():0.6;                              // vitrin yoksa 0.6 m süpürgelik, katlar onun üstünden başlar
 const avail=E-gr-co;let fl=(D&&b.cls<2?2.8:st.fl)*jit(),n=Math.round(avail/fl);
 if(n<1){n=0;shop=1;gr=Math.max(2.4,Math.min(st.gr,E-co));}
 else{fl=avail/n;const lo=D?2.55:2.9,hi=hist?6.2:4.2;if(fl<lo){n=Math.max(1,Math.floor(avail/lo));fl=avail/n;}if(fl>hi){n=Math.ceil(avail/hi);fl=avail/n;}}
 return {seed:(seed%9973)/9973*97,style,bay:st.bay*jit(),fl:n?fl:3.3,gr,co,shop,bl:st.bl&&r()<0.85?1:0,rf:st.rf,
  tint:facHex(tint),glass:facHex(glass),n,blind:D&&D.blind?1:0,alt:D&&D.alt,fw:D&&D.alt&&r()<0.24};
}

/* ---------- duvar parametreleri ---------- */
function facadeWall(pts,h,zo,bp){
 let pmin=1e9,pmax=-1e9,zmin=1e9;for(const p of pts){const q=p.x*h.x+p.y*h.y;pmin=Math.min(pmin,q);pmax=Math.max(pmax,q);zmin=Math.min(zmin,p.z);}
 let top=1e9;for(const p of pts)if(p.z>zmin+0.5)top=Math.min(top,p.z);if(top===1e9)top=zmin+0.01;
 const L=pmax-pmin;const n=Math.max(1,Math.round(L/bp.bay));
 const noWin=bp.blind||L<1.4||(top-zmin)<1.0?1:0;
 const flags=bp.shop+2*noWin+4*bp.bl+8*bp.rf;
 return {pmin,h,bayW:L/n,top:top-zo,bp,flags};
}
const FAC={a:[],b:[],c:[],d:[]};
function facadeVertex(p,zo,fw,uvArr){
 const bp=fw.bp;uvArr.push(p.x*fw.h.x+p.y*fw.h.y-fw.pmin,p.z-zo);
 FAC.a.push(bp.style,fw.bayW,fw.top,bp.fl);FAC.b.push(bp.gr,bp.seed,bp.co,fw.flags);
 FAC.c.push(bp.tint[0],bp.tint[1],bp.tint[2]);FAC.d.push(bp.glass[0],bp.glass[1],bp.glass[2]);
}
function facadeAttach(geo){
 geo.setAttribute('facA',new THREE.Float32BufferAttribute(FAC.a,4));geo.setAttribute('facB',new THREE.Float32BufferAttribute(FAC.b,4));
 geo.setAttribute('facC',new THREE.Float32BufferAttribute(FAC.c,3));geo.setAttribute('facD',new THREE.Float32BufferAttribute(FAC.d,3));
 FAC.a=FAC.b=FAC.c=FAC.d=null;   // bellek: GPU'ya gitti
}

/* ---------- malzeme ---------- */
function facadeMaterial(){
 const U={facAlb:{value:null},facMask:{value:null},facAlb2:{value:null},facMask2:{value:null},facReady:{value:0},
  facHor:{value:new THREE.Color(typeof SKY_HORIZON!=='undefined'?SKY_HORIZON:0xc7d6e2)},facZen:{value:new THREE.Color(typeof SKY_ZENITH!=='undefined'?SKY_ZENITH:0x4a7fbd)},
  facNight:typeof NIGHT!=='undefined'?NIGHT.U.facNight:{value:0},
  facWet:typeof NIGHT!=='undefined'?NIGHT.U.ntWet:{value:0}};   // ıslaklık (yağmur) — daynight.js günceller   // MOTOR KANCASI: gece pencere ışığı (src/engine/daynight.js günceller)
 const aniso=Math.min(8,maxAniso);let left=4;
 const ld=(f,k)=>{U[k].value=loader.load('assets/textures/'+f,t=>{t.anisotropy=aniso;t.needsUpdate=true;if(--left===0)U.facReady.value=1;},undefined,()=>console.warn('Cephe dokusu yüklenemedi: '+f));};
 ld('facade_albedo.jpg','facAlb');ld('facade_mask.png','facMask');ld('facade_albedo2.jpg','facAlb2');ld('facade_mask2.png','facMask2');
 const mat=new THREE.MeshStandardMaterial({color:0xffffff,roughness:0.9,metalness:0,side:THREE.DoubleSide});
 mat.userData.facUniforms=U;
 mat.onBeforeCompile=sh=>{
  Object.assign(sh.uniforms,U);
  sh.vertexShader=sh.vertexShader
   .replace('#include <common>','#include <common>\nattribute vec4 facA;attribute vec4 facB;attribute vec3 facC;attribute vec3 facD;\nvarying vec4 vFacA;varying vec4 vFacB;varying vec3 vFacC;varying vec3 vFacD;varying vec2 vFacUv;')
   .replace('#include <begin_vertex>','#include <begin_vertex>\nvFacA=facA;vFacB=facB;vFacC=pow(facC,vec3(2.2));vFacD=pow(facD,vec3(2.2));vFacUv=uv;');
  sh.fragmentShader=sh.fragmentShader
   .replace('#include <common>','#include <common>\n'+FAC_GLSL_PARS)
   .replace('#include <map_fragment>',FAC_GLSL_MAIN)
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,0.14,facGlassAmt);\nroughnessFactor=mix(roughnessFactor,0.52,facWet*0.75*(1.0-facGlassAmt));')
   .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+FAC_GLSL_BUMP)
   .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n'+FAC_GLSL_REFL);
 };
 return mat;
}

const FAC_NOISE_FN=`
float facH1(vec3 p){p=fract(p*vec3(0.1031,0.1030,0.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float facN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);
 return mix(mix(facH1(vec3(i,1.0)),facH1(vec3(i+vec2(1,0),1.0)),f.x),mix(facH1(vec3(i+vec2(0,1),1.0)),facH1(vec3(i+vec2(1,1),1.0)),f.x),f.y);}
`;
const FAC_PLASTER_FN=`
// Sıva dokusu (Rauputz tanesi + büyük ölçek leke + yağmur izi + zemin kiri + onarım yamaları). uv = cephe metre koordinatı (u yatay, v yukarı). Ortalama ≈ 1.
// Düz renkli büyük yüzeyi (Brandwand, kalkan duvarı, penceresiz yan duvar) asla tek renk bırakmaz. Uzakta tane desenleri derivatiften sönerler.
float facPlaster(vec2 uv,float seed){
 vec2 p=uv+seed*13.0;float fw=max(fwidth(uv.x),fwidth(uv.y));
 float f1=1.0-smoothstep(0.012,0.04,fw*1.0),f2=1.0-smoothstep(0.05,0.16,fw);
 float grain=1.0+(facN(p*24.0)-0.5)*0.12*f1+(facN(p*7.5)-0.5)*0.10*f2;
 float big=facN(p*vec2(0.21,0.17))*0.55+facN(p*vec2(0.75,0.62))*0.45;
 float stain=0.86+0.26*big;
 float streak=smoothstep(0.52,0.86,facN(vec2(p.x*2.6,p.y*0.085)))*smoothstep(0.35,0.7,facN(vec2(p.x*0.4,p.y*0.05)+4.0));
 float soil=mix(0.80,1.0,smoothstep(0.0,2.4,uv.y));
 float rp=facN(p*vec2(0.085,0.11)+7.0);float rep=smoothstep(0.58,0.74,rp);
 float moss=smoothstep(0.7,0.95,facN(p*vec2(0.5,0.3)+11.0))*(1.0-smoothstep(0.0,3.0,uv.y))*0.25;
 return grain*stain*(1.0-0.14*streak)*soil*(1.0+0.07*rep)*(1.0-moss*0.35);
}
// Pencesiz büyük yüzey (Brandwand / yan duvar) için güçlendirilmiş sıva: facPlaster + onarım yamaları (dikdörtgen, daha açık/koyu sıva) + büyük ölçek ton dalgalanması + yağmur oluğu izleri.
float facPlasterBlank(vec2 uv,float seed){
 vec2 p=uv+seed*13.0;float base=facPlaster(uv,seed);
 vec2 cs=vec2(6.3,3.9);vec2 q=p/cs+vec2(seed*0.37,0.0);vec2 ci=floor(q),cf=fract(q);
 float h=facH1(vec3(ci,5.0)),h2=facH1(vec3(ci,9.0)),h3=facH1(vec3(ci,13.0));
 vec2 a=vec2(0.08+0.30*h2,0.10+0.30*h3),b=a+vec2(0.28+0.40*h3,0.25+0.40*h2);
 vec2 fwq=fwidth(q);float fws=max(fwq.x,fwq.y);
 float inR=smoothstep(0.0,0.004+fws,cf.x-a.x)*smoothstep(0.0,0.004+fws,b.x-cf.x)*smoothstep(0.0,0.004+fws,cf.y-a.y)*smoothstep(0.0,0.004+fws,b.y-cf.y);
 float on=step(0.45,h);float tone=(h2>0.5?1.0:-1.0);
 float pch=1.0+on*inR*tone*(0.10+0.07*h3);
 float big=1.0+(facN(p*vec2(0.06,0.05)+2.0)-0.5)*0.34+(facN(p*vec2(0.5,0.35)+6.0)-0.5)*0.10;
 float drip=1.0-0.16*smoothstep(0.5,0.85,facN(vec2(p.x*1.3,p.y*0.05)+8.0))*smoothstep(0.45,0.75,facN(vec2(p.x*0.18,p.y*0.03)));
 // Maueranker: ~3.4 x 3.7 m ızgarada seyrek koyu levha + çubuk (yalnız yakında)
 vec2 ac=vec2(3.4,3.7);vec2 aq=(p+vec2(1.1,0.9))/ac;vec2 ai=floor(aq);vec2 ad=(fract(aq)-0.5)*ac;
 float av=1.0-smoothstep(0.02,0.07,fws*ac.x);
 float ah=facH1(vec3(ai,21.0));
 float plate=step(abs(ad.x),0.09)*step(abs(ad.y),0.09)+step(abs(ad.x),0.28)*step(abs(ad.y),0.028);
 float anc=step(0.62,ah)*plate*av;
 return base*pch*big*drip*(1.0-0.38*anc);
}
`;
const FAC_GLSL_PARS=`
uniform sampler2D facAlb,facMask,facAlb2,facMask2;uniform float facReady;uniform vec3 facHor,facZen;uniform float facNight,facWet;
varying vec4 vFacA;varying vec4 vFacB;varying vec3 vFacC;varying vec3 vFacD;varying vec2 vFacUv;
${FAC_NOISE_FN}${FAC_PLASTER_FN}vec3 facAccent(float h){ // tabela renkleri
 if(h<0.18)return vec3(0.035,0.038,0.042); if(h<0.33)return vec3(0.75,0.75,0.73); if(h<0.46)return vec3(0.02,0.07,0.045);
 if(h<0.58)return vec3(0.16,0.025,0.03); if(h<0.70)return vec3(0.02,0.04,0.11); if(h<0.82)return vec3(0.30,0.24,0.16); return vec3(0.09,0.09,0.09);}
vec4 facTex(sampler2D t,vec2 uv,vec2 gx,vec2 gy,float lod){
#if __VERSION__ >= 300
 return textureGrad(t,uv,gx,gy);
#else
 return texture2D(t,uv);
#endif
}
vec4 facTexL(sampler2D t,vec2 uv,float l){
#if __VERSION__ >= 300
 return textureLod(t,uv,l);
#else
 return texture2D(t,uv,10.0);
#endif
}
vec4 facAlbS(bool sec,vec2 uv,vec2 gx,vec2 gy){if(sec)return facTex(facAlb2,uv,gx,gy,0.0);return facTex(facAlb,uv,gx,gy,0.0);}
vec4 facMaskS(bool sec,vec2 uv,vec2 gx,vec2 gy){if(sec)return facTex(facMask2,uv,gx,gy,0.0);return facTex(facMask,uv,gx,gy,0.0);}
vec4 facAlbL(bool sec,vec2 uv,float l){if(sec)return facTexL(facAlb2,uv,l);return facTexL(facAlb,uv,l);}
vec4 facMaskL(bool sec,vec2 uv,float l){if(sec)return facTexL(facMask2,uv,l);return facTexL(facMask,uv,l);}
float facGlassAmt=0.0;float facReflK=0.0;vec3 facEmis=vec3(0.0);float facHgt=0.0;float facBumpAmt=0.0;
`;

const FAC_GLSL_MAIN=`
{
 float style=floor(vFacA.x+0.5),bayW=vFacA.y,wTop=vFacA.z,fh=vFacA.w;
 float gH=vFacB.x,seed=vFacB.y,cH=vFacB.z,flags=floor(vFacB.w+0.5);
 float shop=mod(flags,2.0),noWin=mod(floor(flags/2.0),2.0),blAllow=mod(floor(flags/4.0),2.0),refl=mod(floor(flags/8.0),2.0);
 vec2 fuv=vFacUv;vec2 dfx=dFdx(fuv),dfy=dFdy(fuv);
 vec3 tint=vFacC;
 float u=fuv.x,v=fuv.y,corn0=wTop-cH;
 // bölge: 0 düz sıva, 1 normal kat, 2 zemin kat, 3 korniş
 float region=0.0,ly=0.0,modH=fh,fIdx=-1.0;
 if(v>=wTop+0.03)region=0.0;
 else if(v>=corn0)region=3.0;
 else if(noWin>0.5||facReady<0.5)region=0.0;
 else if(shop>0.5&&v<gH){region=2.0;ly=v/gH;modH=gH;}
 else{float vv=v-gH;if(vv>=0.0){fIdx=floor(vv/fh);ly=fract(vv/fh);if(gH+(fIdx+1.0)*fh<=corn0+0.06)region=1.0;}}
 float bIdx=floor(u/bayW);
 // düşük frekans leke (cephe koordinatında, bina başına kaydırmalı)
 vec2 np=vec2(u,v)+seed*13.0;
 float stain=facN(np*vec2(0.35,0.22))*0.6+facN(np*vec2(1.3,0.5))*0.4;
 float weather=0.95+0.08*stain;
 weather*=mix(0.86,1.0,smoothstep(0.0,1.2,v));                          // zemine yakın sıçrama kiri
 weather*=mix(0.86,1.0,smoothstep(0.0,0.45,corn0-v)*step(v,corn0)+step(corn0,v)); // korniş altı gölge
 vec3 col;
 float glassAmt=0.0;
 if(region<0.5){
  float pl=v<gH&&shop<0.5?0.78:1.0;                                    // süpürgelik (vitrin yoksa)
  col=tint*pl*weather*facPlaster(vec2(u,v),seed);
 }else if(region>2.5){
  float c=(v-corn0)/max(cH,0.05);
  float k=c<0.18?0.55:c<0.38?0.82:c<0.86?1.04:0.93;                     // profil: alt gölge, gövde, üst damla
  col=tint*k*mix(0.9,1.0,stain);
 }else{
  bool sec=style>7.5;float st2=sec?style-8.0:style;
  float col4=mod(st2,4.0),row=floor(st2/4.0),k=region>1.5?1.0:0.0;
  vec2 m0=vec2(col4*0.25,1.0-(row*2.0+k+1.0)*0.25);
  vec2 gx=vec2(dfx.x/bayW,dfx.y/modH)*0.25,gy=vec2(dfy.x/bayW,dfy.y/modH)*0.25;
  vec2 tx=gx*1024.0,ty=gy*1024.0;float a=dot(tx,tx),b=dot(ty,ty);
  float lod=max(0.0,max(0.5*log2(max(min(a,b),1e-8)),0.5*log2(max(max(a,b),1e-8))-3.0));
  float far=smoothstep(4.6,6.0,lod);
  vec3 mean=pow(facAlbL(sec,m0+0.125,8.0).rgb,vec3(2.2));vec3 mmk=facMaskL(sec,m0+0.125,7.0).rgb;
  vec3 cf=mix(mean,tint*mean/0.793,mmk.r)*weather;
  cf=mix(cf,vFacD*1.2,mmk.g*0.85);
  col=cf;glassAmt=mmk.g*0.7;
  if(far<0.999){
   float t=min(exp2(lod)/256.0,0.3);
   vec2 l=clamp(vec2(fract(u/bayW),ly),vec2(t),vec2(1.0-t));
   vec2 auv=m0+l*0.25;
   vec3 alb=pow(facAlbS(sec,auv,gx,gy).rgb,vec3(2.2));vec3 mk=facMaskS(sec,auv,gx,gy).rgb;
   facHgt=dot(alb,vec3(0.3,0.59,0.11))*(1.0-0.5*mk.g);facBumpAmt=(1.0-far)*(region>1.5?0.7:1.0);
   vec3 cn=mix(alb,tint*alb/0.793,mk.r)*mix(1.0,weather,mk.r);
   // tabela bandı (camın dışında B)
   float acc=mk.b*(1.0-step(0.5,mk.g));
   cn=mix(cn,facAccent(facH1(vec3(floor(bIdx/2.0+seed),seed,7.0)))*alb/0.61,acc);
   // cam: pencere başına iç ton, jaluzi, perde
   vec3 wh=vec3(bIdx,fIdx,seed);
   float r1=facH1(wh),r2=facH1(wh+17.0),r3=facH1(wh+31.0);
   vec3 gc=vFacD*(0.65+0.75*r1)*(0.55+0.45*alb.g);
   float blind=0.0;
   if(blAllow>0.5&&region<1.5){
    if(r2<0.32){float frac=0.12+0.88*r3;blind=step(mk.b,frac)*step(0.02,mk.b);
     float slat=0.86+0.14*step(0.5,fract(v/0.075));gc=mix(gc,vec3(0.50,0.49,0.46)*slat,blind);}
    else if(r2<0.50){gc=mix(gc,vec3(0.32,0.30,0.27),0.55*smoothstep(0.15,0.6,mk.b));}  // perde
   }
   if(region>1.5){                                                       // vitrin: aydınlatılmış dükkân içi
    float sb=facH1(vec3(floor(bIdx/2.0),seed,3.0));
    vec3 inr=mix(vec3(0.085,0.075,0.062),vec3(0.06,0.068,0.075),step(0.6,sb));
    inr+=vec3(0.30,0.27,0.22)*exp(-mk.b*9.0)*(0.5+sb);                     // tavan ışıkları
    inr*=0.75+0.6*facN(vec2(u*0.7,v*0.9)+sb*40.0);                        // iç mekân ton farkı (düşük frekans, moiré yok)
    inr+=vec3(0.06,0.05,0.04)*smoothstep(0.35,0.6,mk.b)*facN(vec2(u*1.6,3.0)+sb*17.0);   // ürün/raf izi
    gc=inr;facEmis=inr*0.4*mk.g;
   }
   float g=mk.g;
   cn=mix(cn,gc,g);
   // MOTOR KANCASI (gece): pencere başına deterministik %25–45 yanık (vitrinde %80), sıcak sarı-beyaz; yansıtıcı camlı ofiste bazıları soğuk beyaz
   if(facNight>0.001){float lr=facH1(wh+53.0),fr=region>1.5?0.8:0.25+0.2*fract(seed*7.31);
    vec3 lc=mix(vec3(1.0,0.66,0.34),vec3(1.0,0.84,0.6),facH1(wh+71.0));lc=mix(lc,vec3(0.82,0.9,1.0),step(0.55,facH1(wh+79.0))*refl);
    facEmis=mix(facEmis,max(facEmis*2.5,lc*(0.5+0.6*facH1(wh+89.0))*(0.65+0.5*mk.b)*g*(1.0-0.8*blind)),facNight*step(lr,fr));}
   col=mix(cn,cf,far);facEmis*=1.0-far;
   facEmis+=far*facNight*mmk.g*vec3(1.0,0.74,0.45)*0.2;
   glassAmt=mix(g*(1.0-blind),glassAmt,far);
  }else facEmis=facNight*mmk.g*vec3(1.0,0.74,0.45)*0.2;   // MOTOR KANCASI: uzakta ortalama pencere ışığı
 }
 if(facWet>0.001){float stk=facN(vec2(u*2.6,v*0.11)+seed*3.0)*0.65+facN(vec2(u*7.0,v*0.3)+seed)*0.35;col*=1.0-facWet*0.16*smoothstep(0.45,0.85,stk)*(1.0-glassAmt);}
 facGlassAmt=glassAmt;facReflK=refl;
 diffuseColor.rgb*=col;
}
`;

// cephe kabartması: albedo parlaklığı = göreli yükseklik (derz/söve/kalıp izi), ekran-uzayı türev (three.js bumpmap_pars ile aynı matematik)
const FAC_GLSL_BUMP=`
if(facBumpAmt>0.001){
 vec2 dH=vec2(dFdx(facHgt),dFdy(facHgt))*0.022*facBumpAmt;
 vec3 sX=dFdx(-vViewPosition),sY=dFdy(-vViewPosition);
 vec3 R1=cross(sY,normal),R2=cross(normal,sX);
 float fDet=dot(sX,R1);fDet*=(float(gl_FrontFacing)*2.0-1.0);
 vec3 vGr=sign(fDet)*(dH.x*R1+dH.y*R2);
 normal=normalize(abs(fDet)*normal-vGr);
}
`;
const FAC_GLSL_REFL=`
totalEmissiveRadiance+=facEmis;
if(facGlassAmt>0.001){
 vec3 Vv=normalize(vViewPosition);vec3 Rv=reflect(-Vv,normal);vec3 Rw=(vec4(Rv,0.0)*viewMatrix).xyz;
 float ndv=clamp(abs(dot(normal,Vv)),0.0,1.0);
 float F=mix(0.06+0.10*facReflK,0.7,pow(1.0-ndv,5.0));
 vec3 hor=pow(facHor,vec3(2.2)),zen=pow(facZen,vec3(2.2));
 vec3 sky=mix(hor,zen,sqrt(clamp(Rw.y,0.0,1.0)));
 float bl=facN(vFacUv*vec2(0.25,0.6)+vFacB.y);                      // karşı binalar: kırık ufuk çizgisi
 vec3 env=Rw.y<0.0?vec3(0.05,0.05,0.05):mix(vec3(0.20,0.18,0.15)*(0.7+0.6*bl),sky,smoothstep(0.05,0.32,Rw.y+0.12*(bl-0.5)));
 totalEmissiveRadiance+=env*F*facGlassAmt*(0.85+0.5*facReflK);
}
`;


/* Dışarıdaki (landmark/umgebung) MeshStandard/Lambert malzemelerine sıva detayı ekler: applyPlasterDetail(mat).
   Köşe rengi/doku olduğu gibi kalır, yalnız metre koordinatlı sıva çarpanı (tane, leke, yağmur izi, zemin kiri) uygulanır → düz renkli yan duvar kalmaz.
   Duvar düzlemi koordinatı: u = yatay teğet (dünya x,z), v = yükseklik. */
window.applyPlasterDetail=function(mat){
 if(!mat||mat.userData.plasterDetail)return;mat.userData.plasterDetail=1;
 const prev=mat.onBeforeCompile,prevKey=mat.customProgramCacheKey?mat.customProgramCacheKey.bind(mat):()=>'';
 mat.onBeforeCompile=function(sh,r){
  if(prev)prev.call(this,sh,r);
  if(!sh.fragmentShader.includes('#include <map_fragment>'))return;
  sh.vertexShader=sh.vertexShader
   .replace('#include <common>','#include <common>\nvarying vec3 vPlW;varying vec3 vPlN;')
   .replace('#include <begin_vertex>','#include <begin_vertex>\nvPlW=(modelMatrix*vec4(position,1.0)).xyz;vPlN=normalize(mat3(modelMatrix)*objectNormal);');
  sh.fragmentShader=sh.fragmentShader
   .replace('#include <common>','#include <common>\nvarying vec3 vPlW;varying vec3 vPlN;\n'+FAC_NOISE_FN+FAC_PLASTER_FN)
   .replace('#include <map_fragment>','#include <map_fragment>\n{vec3 pn=normalize(vPlN);float hz=length(pn.xz);vec2 tg=hz>0.2?vec2(pn.z,-pn.x)/hz:vec2(1.0,0.0);\n vec2 uvp=hz>0.2?vec2(dot(vPlW.xz,tg),vPlW.y):vPlW.xz;\n diffuseColor.rgb*=mix(1.0,facPlasterBlank(uvp,0.0),0.95*(1.0-smoothstep(0.35,0.6,abs(pn.y))));}');
 };
 mat.customProgramCacheKey=function(){return prevKey()+'|pl2';};
 mat.needsUpdate=true;
};

/* =====================================================================================================================
   ÇATI MALZEMESİ (v3)  —  Ziegel / Schiefer / Kupfer (patina) / Kies / Bitumen / Gründach
   v3 (Aralık 2026, "lekeli çatı" düzeltmesi): çatı mesh'i DOP20 fotoğrafını UV olarak taşır, ama fotoğraf çatıda gölge/bulanıklık yüzünden
   leke gibi görünüyordu. Artık çatı rengi ASLA fotoğraftan alınmaz: yalnızca bina başına köşe özniteliği 'roofTint' (r128 Lambert'te
   cameraPosition tanımsız olduğu için eski mesafe kapısı 110 m'den uzakta fotoğrafa düşüyordu — kök neden). Malzeme (Ziegel/Schiefer/Kupfer/
   Kies/Bitumen/Gründach) = çatı eğimi + roofTint rengi; yüzey deseni eğim düzleminde metre koordinatıyla üretilir; poligon lekesi yok.
   window.ROOF_TINT_FOR(b,measured): ölçülmüş renk (data/roof_colors.json, gölgesiz piksel) varsa onu parlaklık ipucu olarak, yoksa
   (missing / shaded_only) çatı tipine (düz/eğimli, tarihî/modern) göre deterministik varsayılan malzeme rengini döndürür.
   Motor arayüzü: roofTint (vec3 köşe özniteliği, sRGB 0..1), define ROOF_TINT_ATTR; varying vRfD (görüş mesafesi, m) dışarıdan da okunabilir.
   ===================================================================================================================== */
let FAC_ROOFCOL=null,FAC_ROOFINFO=null;
function facRoofLoad(){
 if(FAC_ROOFCOL)return;FAC_ROOFCOL={};FAC_ROOFINFO={};
 try{const x=new XMLHttpRequest();x.open('GET','data/roof_colors.json',false);x.send();
  if(x.status===200){const j=JSON.parse(x.responseText);if(j&&j.colors)FAC_ROOFCOL=j.colors;if(j&&j.info)FAC_ROOFINFO=j.info;}}catch(e){}
}
// ROOF_TINT(i): M.buildings[i] için ölçülmüş çatı rengi [r,g,b] 0..1 (sRGB); veri yoksa [1,1,1] ("bilinmiyor").
window.ROOF_TINT=function(i){
 facRoofLoad();
 const c=FAC_ROOFCOL[i];if(!c||c.length<3)return [1,1,1];
 const k=Math.max(c[0],c[1],c[2])>1.5?1/255:1;return [c[0]*k,c[1]*k,c[2]*k];
};
// Gerçekçi çatı paletleri (sRGB hex; Stuttgart: ağırlıkla Ziegel/Falzziegel, 50-70'ler düz çatılarda Kies/Bitumen, tarihî yapılarda Schiefer/Kupfer)
const ROOF_PAL={
 ziegel:['#965339','#8a4b37','#7f4637','#95593f','#744839','#8c5239','#6b463a','#7c5547','#9c5e44','#71443b'],
 ziegelOld:['#7d5a49','#6c5348','#8a6a58','#5e4a42','#745246'],   // yaşlı/lekeli, gri-kahve
 ziegelGrau:['#8c8985','#807d79','#979390'],                          // Betondachstein / gri Falzziegel (ölçüm açık + doygunluksuz)
 schiefer:['#3a3f47','#343840','#444952','#2f343b'],
 kupfer:['#6f9c8a','#5f8f80','#78a592'],
 kies:['#9a968d','#8e8b84','#a7a399','#85837d'],
 bitumen:['#3c3c3f','#303134','#45454a'],
 gruen:['#66794a','#5b6f48','#71804f'],
};
// Çatı rengi: b = LoD2 binası, measured = ölçülmüş [r,g,b] (0..1 sRGB) ya da null. Döner: [r,g,b] 0..1 sRGB (hiç bir zaman [1,1,1] değil).
// Mantık: çatı tipi (düz/eğimli) facMetrics'ten; malzeme dağılımı bina tipine göre; ölçülmüş parlaklık yalnız koyu/açık kararında ve ton ayarında kullanılır
// (havadan fotoğrafın tonu sisli/gri olduğundan, renk tonu fotoğraftan alınmaz → leke yok). Gölgeli (shaded_only) ölçümler GÜVENİLMEZ, verilmez.
window.ROOF_TINT_FOR=function(b,measured){
 const m=facMetrics(b);const seed=facHash((b.n||'')+'|r|'+(b.fp&&b.fp[0]?b.fp[0].slice(0,4).join(','):'')+'|'+b.h);const r=facRng(seed);
 const V=FACADE_VARIANT(b);const hist=FAC_HIST.has(V.style);
 let lum=-1,grn=false,sat=0;if(measured&&measured.length>=3){const k=Math.max(measured[0],measured[1],measured[2])>1.5?1/255:1;lum=(0.299*measured[0]+0.587*measured[1]+0.114*measured[2])*k;
  grn=(measured[1]-measured[0])*k>0.035&&(measured[1]-measured[2])*k>0.01&&(measured[1]-measured[0])*k<0.25;sat=(Math.max(measured[0],measured[1],measured[2])-Math.min(measured[0],measured[1],measured[2]))*k;}
 const hx=facHex,sc=(c,f)=>[Math.min(1,c[0]*f),Math.min(1,c[1]*f),Math.min(1,c[2]*f)];
 const bright=lum>0?Math.max(0.82,Math.min(1.18,lum/0.56)):1;   // ölçülmüş parlaklık → ton çarpanı (sınırlı)
 let col;
 if(m.flat){
  const dark=lum>0?lum<0.42:r()<0.42;
  const g=r();
  if(g<0.09)col=hx(facPick(r,ROOF_PAL.gruen));
  else if(dark)col=sc(hx(facPick(r,ROOF_PAL.bitumen)),0.9+0.25*r());
  else col=sc(hx(facPick(r,ROOF_PAL.kies)),bright);
 }else{
  const dk=lum>0&&lum<0.33;
  const pS=hist?0.30:0.10,pK=0.0;
  const q=r();
  if(dk||q<pS)col=hx(facPick(r,ROOF_PAL.schiefer));
  else if(grn&&sat>0.06&&lum>0.4&&lum<0.75&&r()<0.8)col=hx(facPick(r,ROOF_PAL.kupfer));   // ölçüm belirgin yeşil → patinalı bakır
  else if(lum>0.64&&sat<0.08&&r()<0.5)col=sc(hx(facPick(r,ROOF_PAL.ziegelGrau)),0.9+0.2*r());
  else if(r()<0.22)col=sc(hx(facPick(r,ROOF_PAL.ziegelOld)),bright);
  else col=sc(hx(facPick(r,ROOF_PAL.ziegel)),bright*(0.94+0.12*r()));
 }
 return col;
};
// buildings.js döngüsünde: roofTintPush(roofTintArr, bi, roofPos.length/3 - n0)  (n0: o binanın çatı köşe sayısından önceki değer)
function roofTintPush(arr,bi,nVerts,b){const c=b?window.ROOF_TINT_FOR(b,(function(){const t=window.ROOF_TINT(bi);return t[0]>=1&&t[1]>=1&&t[2]>=1?null:t;})()):window.ROOF_TINT(bi);for(let k=0;k<nVerts;k++)arr.push(c[0],c[1],c[2]);}
function roofTintAttach(geo,arr,mat){geo.setAttribute('roofTint',new THREE.Float32BufferAttribute(arr,3));if(mat){mat.defines=Object.assign(mat.defines||{},{ROOF_TINT_ATTR:1});mat.needsUpdate=true;}}

const FAC_ROOF_PARS=`
varying vec3 vRfW;varying vec3 vRfN;varying float vRfD;
#ifdef ROOF_TINT_ATTR
varying vec3 vRfT;
#endif
float rfH(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float rfN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(rfH(i),rfH(i+vec2(1,0)),f.x),mix(rfH(i+vec2(0,1)),rfH(i+vec2(1,1)),f.x),f.y);}
float rfL(vec3 c){return dot(c,vec3(0.2126,0.7152,0.0722));}
// kiremit / kayrak: sıra yüksekliği rh, kiremit genişliği cw; sıra başına yarım kaydırma. Döner: parlaklık çarpanı (ort ≈ 1)
float rfTiles(vec2 p,float rh,float cw,float gapW,float lapK,float tonev){
 float row=floor(p.y/rh);float fu=p.x/cw+mod(row,2.0)*0.5;float cid=floor(fu);vec2 f=vec2(fract(fu),fract(p.y/rh));
 float tone=1.0-tonev+2.0*tonev*rfH(vec2(cid,row));
 float gap=smoothstep(0.0,gapW,f.x)*smoothstep(1.0,1.0-gapW,f.x);
 float lap=smoothstep(0.0,0.4,f.y);
 return tone*mix(0.55,1.0,gap)*mix(lapK,1.0,lap)*1.22;
}
`;
const FAC_ROOF_MAIN=`
{
  vec3 nW=normalize(vRfN);if(nW.y<0.0)nW=-nW;
  float sl=smoothstep(0.045,0.11,1.0-nW.y);                       // 0 düz, 1 eğimli
  // renk ipucu: yalnız bina başına roofTint (ROOF_TINT_FOR); yoksa tipik varsayılan. Fotoğraf (map) KULLANILMAZ.
  vec3 cc=mix(vec3(0.30,0.28,0.26),vec3(0.28,0.10,0.065),sl);
  #ifdef ROOF_TINT_ATTR
   if(vRfT.r+vRfT.g+vRfT.b<2.9)cc=vRfT;
  #endif
  float lum=rfL(cc);
  float bh=rfH(floor(cc.rg*997.0)+floor(cc.b*313.0));             // bina başına sabit rastgele sayı (ton/kir)
  float cop=smoothstep(0.015,0.05,cc.g-cc.r)*smoothstep(0.02,0.08,cc.g-cc.r*0.5-0.02);
  float dark=1.0-smoothstep(0.045,0.085,lum);
  float wK=sl*cop;
  float wS=sl*(1.0-cop)*dark;
  float wZ=max(sl-wK-wS,0.0);
  float wG=(1.0-sl)*cop;
  float wB=(1.0-sl)*(1.0-cop)*(1.0-smoothstep(0.07,0.14,lum));
  float wKi=max((1.0-sl)-wB-wG,0.0);
  // eğim düzleminde metre koordinatı (düz çatıda x,z)
  vec3 hd=normalize(vec3(nW.z,0.0,-nW.x)+vec3(1e-4,0.0,0.0));vec3 sd=cross(nW,hd);
  vec2 pp=mix(vRfW.xz,vec2(dot(vRfW,hd),dot(vRfW,sd)),sl);
  float fwp=fwidth(pp.x)+fwidth(pp.y);float pa=1.0-smoothstep(0.08,0.35,fwp);   // uzakta ince desen kendiliğinden söner
  // ortak yaşlanma: düşük frekans kir/yosun (leke DEĞİL: yumuşak, kenarsız), eğim boyunca yağmur izi
  float big=rfN(pp*0.16+bh*37.0)*0.55+rfN(pp*0.55+bh*11.0)*0.45;
  float streak=rfN(vec2(pp.x*2.1,pp.y*0.12)+bh*19.0);
  float age=0.86+0.26*big;age*=1.0-0.10*smoothstep(0.55,0.9,streak)*mix(0.4,1.0,sl);
  vec3 col=vec3(0.0);
  if(wZ>0.01){
   float rg=cc.r/(cc.g+0.004);
   vec3 tc=cc*(clamp(lum,0.05,0.14)*0.8/max(lum,0.04));                               // Ziegel: roofTint tonu, kiremit albedosuna normalize
   tc=mix(vec3(rfL(tc)),tc,0.95);                                 // fotoğraf/palette sisini azalt: doygunluk
   float k=rfTiles(pp,0.34,0.20,0.08,0.62,0.13);k=mix(1.0,k,pa);
   k*=0.94+0.12*rfN(pp*0.9);
   vec3 mossC=vec3(0.07,0.10,0.045);float moss=smoothstep(0.66,0.92,rfN(pp*0.45+bh*53.0))*0.55*(0.4+0.6*bh);
   vec3 z=tc*k*age;z=mix(z,mossC*k*(0.8+0.5*rfN(pp*5.0)),moss*pa+moss*0.3*(1.0-pa));
   col+=wZ*z;}
  if(wS>0.01){
   vec3 sc=vec3(0.040,0.045,0.056)*mix(1.0,clamp(lum/0.05,0.8,1.35),0.5);
   float k=rfTiles(pp,0.21,0.27,0.05,0.5,0.08);k=mix(1.0,k,pa);k*=0.94+0.1*rfN(pp*vec2(0.9,0.3));
   col+=wS*sc*k*(0.92+0.16*big);}
  if(wK>0.01){
   vec3 pc=vec3(0.14,0.25,0.20);pc=mix(pc,cc*0.9,0.25);
   float fu=pp.x/0.62;float fx=fract(fu)*0.62;float d=min(fx,0.62-fx);
   float seam=1.0-smoothstep(0.012,0.022+fwp*0.6,d);
   float st=0.88+0.22*rfN(vec2(pp.x*2.3,pp.y*0.13)+3.0);st*=0.95+0.1*rfN(pp*0.9);
   float k=mix(1.0,st*(1.0+0.28*seam*(step(fx,0.31)*2.0-1.0)),pa);col+=wK*pc*k;}
  if(wKi>0.01){
   vec3 gc=cc*(0.27/max(lum,0.1));gc=mix(vec3(rfL(gc)),gc,0.8);
   float g=0.86+0.28*rfH(floor(pp*22.0));g=mix(1.0,g,pa*(1.0-smoothstep(0.05,0.2,fwp)));
   float pch=0.90+0.22*rfN(pp*0.5+bh*23.0);                    // çakıl yoğunluğu / su izi
   float wet=1.0-0.18*smoothstep(0.6,0.85,rfN(pp*0.28+bh*5.0));
   col+=wKi*gc*g*pch*wet*(0.93+0.14*big);}
  if(wB>0.01){
   vec3 bc=cc*(0.055/max(lum,0.03));
   float bw=1.05;float fy=fract(pp.y/bw)*bw;float ov=1.0-smoothstep(0.015,0.03+fwp*0.5,min(fy,bw-fy));
   float k=(0.90+0.20*big)*mix(1.0,1.0+0.7*ov,pa)*(0.97+0.06*rfH(floor(pp*16.0))*pa);
   col+=wB*bc*k;}
  if(wG>0.01){                                                    // Gründach: sedum-yeşil, benekli
   vec3 gc=vec3(0.075,0.115,0.045);
   float sd2=rfN(pp*1.7)*0.5+rfN(pp*5.3)*0.3+rfH(floor(pp*18.0))*0.2*pa;
   vec3 gcol=mix(gc*0.7,gc*1.5+vec3(0.03,0.01,0.0)*step(0.8,rfN(pp*2.9+4.0)),sd2);
   col+=wG*gcol*(0.9+0.2*big);}
  diffuseColor.rgb=col;
}
`;
function applyRoofDetail(mat){
 const prev=mat.onBeforeCompile;
 mat.onBeforeCompile=sh=>{
  if(prev)prev.call(mat,sh);
  sh.vertexShader=sh.vertexShader
   .replace('#include <common>','#include <common>\nvarying vec3 vRfW;varying vec3 vRfN;varying float vRfD;\n#ifdef ROOF_TINT_ATTR\nattribute vec3 roofTint;varying vec3 vRfT;\n#endif')
   .replace('#include <begin_vertex>','#include <begin_vertex>\nvRfW=(modelMatrix*vec4(position,1.0)).xyz;vRfN=normalize(mat3(modelMatrix)*objectNormal);\n#ifdef ROOF_TINT_ATTR\n{vec3 rt=pow(roofTint,vec3(2.2));float rbl=max(rt.b-max(rt.r,rt.g*0.9),0.0);rt.b-=rbl*0.8;rt.r+=rbl*0.45;rt.g+=rbl*0.3;vRfT=rt;}\n#endif')
   .replace('#include <project_vertex>','#include <project_vertex>\nvRfD=length(mvPosition.xyz);');
  sh.fragmentShader=sh.fragmentShader
   .replace('#include <common>','#include <common>\n'+FAC_ROOF_PARS)
   .replace('#include <map_fragment>','#include <map_fragment>\n'+FAC_ROOF_MAIN);
 };
 mat.customProgramCacheKey=()=>'roofdetail3';
 mat.needsUpdate=true;
}
