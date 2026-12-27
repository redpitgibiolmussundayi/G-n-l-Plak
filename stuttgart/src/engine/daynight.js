// Stuttgart Open World — Gün saati (güneş, gökyüzü, ışık, sis, pozlama), sokak lambaları, pencere ışıkları, yağmur/ıslak zemin
// Not: Dosyalar klasik <script> olarak sırayla yüklenir; üst seviye const/let'ler ortak (global) kapsamdadır.
// lighting.js'ten SONRA, facade.js'ten ÖNCE yüklenir (facade.js NIGHT.U.facNight'i kullanır). Kurulum main.js'te: NIGHT.init().
//
// Ayarlar (window.__settings, değiştirince __applySettings()):
//   time       0–24 oyun saati (yerel saat, CET/CEST). Her kare ilerler; ara sahne istediği an doğrudan yazabilir.
//   timeScale  oyun saniyesi / gerçek saniye. 60 = 24 dk'da bir gün (varsayılan). 0 = saat durur.
//   dayOfYear  mevsim (1–365). Varsayılan 288 (Ekim ortası): 14:00'te güneş ~31° → hava fotoğrafıyla uyumlu.
//   rain       0–1 yağmur (R tuşu aç/kapa). Zemin ıslaklığı yağmurla birlikte gelir, yağmur bitince yavaş kurur.
//   nightLights 0/1 lamba ışık havuzları + yakın gerçek ışıklar.  glow 0/1 lamba parlaması (sprite) + ıslak yansıma şeritleri.
//   lampLights  kameraya en yakın kaç lamba gerçek PointLight olsun (0–8, varsayılan 4; değişince shader'lar bir kez derlenir).
// URL: ?time=21 ?rain=1 ?day=320 ?timescale=0 · Tuşlar: T = +1 saat (debug), R = yağmur aç/kapa.
//
// Yöntem (Intel Iris Xe için ucuz):
//  - Lamba ışığı: tüm lambalar BİR dünya-uzayı ışık haritasına (1024², ~0.8 m/texel) pişirilir; her lit malzemenin shader'ı
//    (onBeforeCompile zinciri, otomatik) haritayı örnekleyip albedo ile çarpar → yüzlerce lamba, sıfır ek draw call.
//    Kameraya en yakın N lamba ayrıca gölgesiz PointLight (karakter/duvar yönlü aydınlanma).
//  - Parlama: tek InstancedMesh (billboard, additive). Islak yansıma: zemin üzerinde kameraya doğru uzanan şeritler (tek InstancedMesh).
//  - Islak zemin: aynı shader yaması — yukarı bakan yüzeyler koyulaşır, gürültü tabanlı su birikintileri gökyüzünü yansıtır,
//    çim (yeşil albedo) birikinti almaz. MeshStandard'da roughness da düşer.
//  - Yağmur: kameraya bağlı, dünyaya sabit sarmalanan çizgi parçacıkları (tek LineSegments, hareket shader'da).
//  - Gece güneş gölge geçişleri atlanır; zayıf mavi ay ışığı (gölgesiz).
//
// Diğer ajanlar için:
//   STREET_LIGHTS = [{x,y,h,type,z?}]  (landmark) lamba BAŞLIĞI başına bir kayıt. h: araziden yükseklik (m), z verilirse mutlak.
//                                     type: 'sodium' (sıcak sarı) | 'led' (beyaz-mavi) | 'warm' (3000K fener) | 'white'
//   NIGHT.U.uNight.value   0 gündüz … 1 gece (pencere/tabela ışıkları için).  NIGHT.U.uLamps.value  lambalar yanık oranı 0–1.
//   NIGHT.windowGlow(mat,{cell:[w,h],frac,warm,idAttr})  landmark cam malzemesine gece pencere ışığı ekler.
//   NIGHT.emissiveAtNight(mat,hex,k,'lamps'|'night')     armatür/tabela emissive'ini gece açar.
//   NIGHT.skip(mat)   bu malzemeye ışık haritası/ıslaklık yaması uygulanmasın.

window.__settings=Object.assign({time:14,timeScale:60,dayOfYear:288,rain:0,nightLights:1,glow:1,lampLights:4},window.__settings||{});
{const Q=new URLSearchParams(location.search),S=__settings,n=k=>Q.has(k)&&Q.get(k)!==''&&isFinite(+Q.get(k));
 if(n('time'))S.time=((+Q.get('time'))%24+24)%24;if(n('rain'))S.rain=Math.max(0,Math.min(1,+Q.get('rain')));
 if(n('day'))S.dayOfYear=+Q.get('day');if(n('timescale'))S.timeScale=+Q.get('timescale');}

const NIGHT=(function(){
 const S=__settings,D2R=Math.PI/180,LAT=48.78,LON=9.18;
 const clamp=(x,a,b)=>x<a?a:x>b?b:x,sm=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
 /* ---------- paylaşılan uniform'lar (tüm yamalanmış malzemeler aynı nesneleri görür) ---------- */
 const U={
  ntMap:{value:null},ntB:{value:new THREE.Vector4(X0,Y0,X1-X0,Y1-Y0)},ntHR:{value:new THREE.Vector2(0,1)},
  ntLamp:{value:0},ntWet:{value:0},ntPud:{value:0},ntRefl:{value:1},ntHor:{value:new THREE.Color()},ntZen:{value:new THREE.Color()},
  uNight:{value:0},uLamps:{value:0},facNight:{value:0}};

 /* ---------- güneş konumu (NOAA yaklaşımı, ±0.5°) ---------- */
 function sunPos(hour,doy){
  const dst=doy>=87&&doy<=300?1:0,tz=1+dst;
  const B=2*Math.PI*(doy-81)/364,eot=9.87*Math.sin(2*B)-7.53*Math.cos(B)-1.5*Math.sin(B);
  const lst=hour+(4*(LON-15*tz)+eot)/60,H=15*(lst-12)*D2R;
  const dec=23.44*D2R*Math.sin(2*Math.PI*(284+doy)/365),la=LAT*D2R;
  const se=Math.sin(la)*Math.sin(dec)+Math.cos(la)*Math.cos(dec)*Math.cos(H),e=Math.asin(clamp(se,-1,1));
  const A=Math.atan2(Math.sin(H),Math.cos(H)*Math.sin(la)-Math.tan(dec)*Math.cos(la));   // güneyden batıya
  const ce=Math.cos(e);return {elev:e/D2R,dir:new THREE.Vector3(-Math.sin(A)*ce,Math.sin(e),Math.cos(A)*ce)};}

 /* ---------- güneş yüksekliğine göre anahtar kareler (renkler sRGB/ekran; Eren'in fotoğraflarından) ---------- */
 // e: güneş yüksekliği (°). zen/hor/glow/belt: gökyüzü. sun: güneş rengi, si: yoğunluk. hs/hg/hi: yarımküre dolgusu. ex: pozlama çarpanı.
 const K=[
  {e:-18,zen:0x070d24,hor:0x141b36,glow:0x141b36,belt:0x141b36,sun:0xff8c4a,si:0,hs:0x3c4660,hg:0x221e1a,hi:0.10,ex:1.55,city:0x2a2016},
  {e:-10,zen:0x0d1638,hor:0x1f2848,glow:0x2b2c4c,belt:0x1f2848,sun:0xff8c4a,si:0,hs:0x404c6a,hg:0x221e1a,hi:0.12,ex:1.5,city:0x281e15},
  {e:-6, zen:0x1c2a5e,hor:0x3e4878,glow:0x8a5a72,belt:0x3a4170,sun:0xff8c4a,si:0,hs:0x4a5c90,hg:0x2a2420,hi:0.2,ex:1.38,city:0x1c150f},
  {e:-3, zen:0x34478a,hor:0x8a7fa8,glow:0xe07a55,belt:0x9a7fa6,sun:0xff7a3c,si:0,hs:0x6070a8,hg:0x3a3028,hi:0.3,ex:1.2,city:0x0a0806},
  {e:-1, zen:0x4b5aa0,hor:0xc49aae,glow:0xff7a3c,belt:0xc79ab8,sun:0xff7a3c,si:0.05,hs:0x7682b4,hg:0x4a3c30,hi:0.32,ex:1.08,city:0},
  {e:2,  zen:0x5873b0,hor:0xd6b4b4,glow:0xff9a52,belt:0xc8a8c0,sun:0xff9050,si:0.45,hs:0x8a98c0,hg:0x6a5440,hi:0.22,ex:1.0,city:0},
  {e:6,  zen:0x5a7cb8,hor:0xd8c8be,glow:0xffbe7a,belt:0xc6c4d0,sun:0xffb070,si:0.85,hs:0x98b0d0,hg:0x80705a,hi:0.27,ex:1.0,city:0},
  {e:14, zen:0x5282bd,hor:0xcdd4d8,glow:0xf0dcb8,belt:0xc7d2dc,sun:0xffd8a8,si:1.10,hs:0xa4c0e0,hg:0x8c7b64,hi:0.32,ex:1.0,city:0},
  {e:30, zen:0x4a7fbd,hor:0xc7d6e2,glow:0xe6e2d6,belt:0xc7d6e2,sun:0xffe7cc,si:1.25,hs:0xa8c4e2,hg:0x8f7d66,hi:0.34,ex:1.0,city:0},
  {e:60, zen:0x3f78bf,hor:0xc2d4e4,glow:0xe8ecee,belt:0xc2d4e4,sun:0xfff0dc,si:1.30,hs:0xa8c4e2,hg:0x8f7d66,hi:0.36,ex:1.0,city:0}];
 const _cb=new THREE.Color();
 const CK=['zen','hor','glow','belt','sun','hs','hg','city'],NK=['si','hi','ex'];
 function key(e){let i=0;while(i<K.length-2&&e>K[i+1].e)i++;const a=K[i],b=K[i+1],t=clamp((e-a.e)/(b.e-a.e),0,1);
  const o={};for(const k of CK)o[k]=new THREE.Color(a[k]).lerp(_cb.set(b[k]),t);for(const k of NK)o[k]=a[k]+(b[k]-a[k])*t;
  return o;}

 /* ---------- ay ışığı (gölgesiz, sabit sayıda ışık → shader yeniden derlenmez) ---------- */
 const moon=new THREE.DirectionalLight(0x8ea8dc,0);moon.position.set(-0.35,0.75,0.55);scene.add(moon);

 /* ---------- durum ---------- */
 const st={elev:30,wet:0,lampsOn:0,night:0,lastDir:new THREE.Vector3(),farDir:new THREE.Vector3(),ready:false,shadowLive:true};
 const skySun=skyMat.uniforms.uSun.value;

 /* ======================= lit malzeme yaması (ışık haritası + ıslaklık) ======================= */
 const GLSL_V_PARS='\nvarying vec3 vNtW;varying vec3 vNtN;\n';
 const GLSL_V=`
{vec4 ntP=vec4(transformed,1.0);vec3 ntn=objectNormal;
#ifdef USE_INSTANCING
 ntP=instanceMatrix*ntP;ntn=mat3(instanceMatrix)*ntn;
#endif
 ntP=modelMatrix*ntP;vNtW=ntP.xyz;vNtN=normalize(mat3(modelMatrix)*ntn);}
`;
 const GLSL_F_PARS=`
uniform sampler2D ntMap;uniform vec4 ntB;uniform vec2 ntHR;uniform float ntLamp,ntWet,ntPud,ntNite,ntRefl;uniform vec3 ntHor,ntZen;
varying vec3 vNtW;varying vec3 vNtN;
float ntH(vec2 p){p=fract(p*vec2(127.1,311.7));p+=dot(p,p+19.19);return fract(p.x*p.y);}
float ntNs(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(ntH(i),ntH(i+vec2(1,0)),f.x),mix(ntH(i+vec2(0,1)),ntH(i+vec2(1,1)),f.x),f.y);}
float ntPuddle(vec2 w){float n=ntNs(w*0.16)*0.55+ntNs(w*0.47+7.1)*0.3+ntNs(w*1.6+3.3)*0.15;return smoothstep(0.60,0.70,n);}
float ntWetUp=0.0;
`;
 // MeshStandard: ıslak yüzeyde roughness düşer (gerçek ışıklar: ay, yakın lambalar parlar)
 const GLSL_F_ROUGH=`
#ifdef STANDARD
 if(ntWet>0.001){float up=clamp(normalize(vNtN).y,0.0,1.0);ntWetUp=ntWet*smoothstep(0.6,0.95,up);
  roughnessFactor=mix(roughnessFactor,mix(0.38,0.12,ntPuddle(vec2(vNtW.x,-vNtW.z))*ntPud),ntWetUp*0.85);}
#endif
`;
 const GLSL_F=`
{vec3 nN=normalize(vNtN);float up=nN.y;
 vec2 nW=vec2(vNtW.x,-vNtW.z);vec2 nUv=(nW-ntB.xy)/ntB.zw;
 float nIn=step(0.0,nUv.x)*step(nUv.x,1.0)*step(0.0,nUv.y)*step(nUv.y,1.0);
 vec4 nL=texture2D(ntMap,vec2(nUv.x,nUv.y));
 float nZ=vNtW.y-(ntHR.x+nL.a*ntHR.y);
 vec3 dc=diffuseColor.rgb;
 float grass=smoothstep(1.12,1.45,dc.g/max(max(dc.r,dc.b),0.004));
 float nearG=1.0-smoothstep(0.12,0.5,nZ);   // yalnız zemin seviyesinde (çiçek/çalı/çatı birikinti almaz)
 if(ntWet>0.001){
  float w=ntWet*smoothstep(0.55,0.92,up)*mix(0.5,1.0,nearG);
  float pud=ntPuddle(nW)*ntPud*smoothstep(0.96,0.995,up)*(1.0-grass)*nIn*nearG;
  float k=mix(1.0,0.86,ntWet*(1.0-step(0.55,up)));            // dikey: hafif koyulaşma
  k=mix(k,mix(0.55,0.75,grass),w);k=mix(k,0.30,pud);
  reflectedLight.directDiffuse*=k;reflectedLight.indirectDiffuse*=k;
  vec3 V=normalize(cameraPosition-vNtW);vec3 R=reflect(-V,nN);
  float F=0.02+0.98*pow(1.0-clamp(dot(nN,V),0.0,1.0),5.0);
  vec3 sky=mix(ntHor,ntZen,sqrt(clamp(R.y,0.0,1.0)));
  if(ntRefl>0.5){   // ucuz şehir yansıması: ufuk bandında bina siluetleri + (gece) yanan pencereler. Dairesel gürültü → dikiş yok.
   vec2 rd=normalize(R.xz+1e-4);float az=atan(R.z,R.x)*0.15915494+0.5;
   float bh=0.09+0.26*ntNs(rd*2.1+3.0)+0.12*ntNs(rd*7.3+1.7);
   float bld=1.0-smoothstep(bh-0.03,bh+0.03,R.y);
   vec2 wu=vec2(az*160.0,R.y*34.0);vec2 wf=fract(wu);
   float win=step(0.18,wf.x)*step(wf.x,0.82)*step(0.2,wf.y)*step(wf.y,0.8)*step(0.55,ntH(floor(wu)));
   vec3 bc=ntHor*0.32+vec3(1.0,0.72,0.42)*win*ntNite*1.6+ntHor*win*(1.0-ntNite)*0.25;
   sky=mix(sky,bc,bld*smoothstep(0.0,0.05,R.y)*0.85);}
  reflectedLight.directDiffuse+=sky*F*(w*0.12*(1.0-grass)*nearG+pud*0.55);
  ntWetUp=max(w*(1.0-grass),pud);
 }
 if(ntLamp>0.001&&nIn>0.5){
  vec3 L=nL.rgb*nL.rgb*ntLamp;
  float vf=1.0-smoothstep(6.0,13.0,nZ);
  float nf=up>-0.3?mix(0.5,1.0,clamp(up,0.0,1.0)):0.15;
  reflectedLight.directDiffuse+=L*vf*nf*dc*(1.0+1.2*ntWetUp);
 }
}
`;
 const done=new WeakSet(),skipSet=new WeakSet();let pointCount=0;
 function patchMat(m){
  if(!m||done.has(m)||skipSet.has(m))return;
  if(!(m.isMeshStandardMaterial||m.isMeshLambertMaterial||m.isMeshPhongMaterial))return;
  done.add(m);
  const prev=m.onBeforeCompile,prevKey=m.customProgramCacheKey?m.customProgramCacheKey.bind(m):()=>String(prev);
  m.onBeforeCompile=function(sh,r){
   if(prev)prev.call(this,sh,r);
   Object.assign(sh.uniforms,{ntMap:U.ntMap,ntB:U.ntB,ntHR:U.ntHR,ntLamp:U.ntLamp,ntWet:U.ntWet,ntPud:U.ntPud,ntHor:U.ntHor,ntZen:U.ntZen,ntNite:U.uNight,ntRefl:U.ntRefl});
   if(!sh.vertexShader.includes('#include <worldpos_vertex>')||!sh.fragmentShader.includes('#include <aomap_fragment>'))return;
   sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>'+GLSL_V_PARS).replace('#include <worldpos_vertex>','#include <worldpos_vertex>\n'+GLSL_V);
   let f=sh.fragmentShader.replace('#include <common>','#include <common>'+GLSL_F_PARS).replace('#include <aomap_fragment>','#include <aomap_fragment>\n'+GLSL_F);
   if(m.isMeshStandardMaterial)f=f.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n'+GLSL_F_ROUGH);
   sh.fragmentShader=f;};
  m.customProgramCacheKey=()=>prevKey()+'|nt2';
  m.needsUpdate=true;}
 function patchScene(){scene.traverse(o=>{if(!o.material)return;if(Array.isArray(o.material))o.material.forEach(patchMat);else patchMat(o.material);});}

 /* ======================= lambalar ======================= */
 const TYPES={sodium:{c:[1.0,0.62,0.24],g:[1.0,0.72,0.36],i:1.0},led:{c:[0.80,0.88,1.0],g:[0.88,0.94,1.0],i:1.15},
  warm:{c:[1.0,0.80,0.52],g:[1.0,0.86,0.62],i:1.0},white:{c:[0.95,0.95,0.92],g:[1,1,0.96],i:1.0},
  globe:{c:[1.0,0.76,0.46],g:[1.0,0.86,0.62],i:0.9}};   // Schlossplatz küre fenerleri (fotoğraf 1: sıcak beyaz-sarı)
 // Yedek: landmark STREET_LIGHTS vermezse. Schlossplatz konumları VARSAYIM (fotoğraflardan kabaca; gerçek direk konumları
 // havadan fotoğrafta seçilemedi). Charlottenplatz LED'leri landmark kodundaki streetLamp() çağrılarından (doğrudan koordinatlı olanlar).
 // Kayıt biçimi (landmark ile aynı): {x, y, h: ışık kaynağının MUTLAK yüksekliği (yerel m, 0 = Schlossplatz), type}. rel: araziden yükseklik (yedekler).
 // FALLBACK: landmark STREET_LIGHTS'ı hiç doldurmazsa test için Schlossplatz yolları (VARSAYIM, direkleriyle çizilir).
 const FALLBACK=[
  ...[30,100,160,215,280,335].map(a=>({x:-87.2+29*Math.cos(a*D2R),y:82.2+29*Math.sin(a*D2R),rel:4.6,type:'warm',fb:1})),
  {x:-128,y:104,rel:4.6,type:'warm',fb:1},{x:-140,y:70,rel:4.6,type:'warm',fb:1},{x:-66,y:36,rel:4.6,type:'warm',fb:1},
  {x:-46,y:90,rel:4.6,type:'warm',fb:1},{x:-58,y:124,rel:4.6,type:'warm',fb:1}];
 // EK: landmark'ın zaten çizdiği ama STREET_LIGHTS'a yazmadığı armatürler (schlossplatz.js streetLamp() çağrıları, doğrudan koordinatlı
 // çift kollu Charlottenplatz LED'leri; kol ucu ±1.75 m — kol yönü yaklaşık). Landmark listeye eklerse 2 m içindekiler tekrar edilmez.
 const EXTRA=[...[[99.5,-140.5,35],[110.5,-155.5,35],[170,-150,115],[158,-178,115]].flatMap(([x,y,a])=>[1,-1].map(s=>({x:x+s*1.75*Math.cos(a*D2R),y:y+s*1.75*Math.sin(a*D2R),rel:9.9,type:'led'})))];
 let LAMPS=[],lampSig='';
 const lampSrc=()=>(typeof STREET_LIGHTS!=='undefined'&&Array.isArray(STREET_LIGHTS))?STREET_LIGHTS:[];
 function collectLamps(){
  const sl=lampSrc();st.fallback=!sl.length;lampSig=sl.length+'';
  const src=(st.fallback?FALLBACK:sl).slice();for(const e of EXTRA)if(!src.some(l=>Math.hypot(l.x-e.x,l.y-e.y)<2))src.push(e);
  let seed=12345;const rnd=()=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed/0x7fffffff;};
  LAMPS=src.map(l=>{const T=TYPES[l.type]||TYPES.warm,g=hAt(l.x,l.y),z=l.z!=null?l.z:l.rel!=null?g+l.rel:l.h!=null?l.h:g+6,h=Math.max(2.5,z-g);
   return {x:l.x,y:l.y,h,z,g,T,thr:-1.2+3.6*rnd(),on:0,fb:!!l.fb,i:(l.i||1)*T.i};});}
 function refreshLamps(){const old=new Map(LAMPS.map(l=>[l.x+','+l.y,l.on]));collectLamps();for(const l of LAMPS){const o=old.get(l.x+','+l.y);if(o!=null)l.on=o;}
  bakeLightmap();if(fbPoles){scene.remove(fbPoles,fbHeads);fbPoles=fbHeads=null;}buildFallbackPoles();
  if(glow){scene.remove(glow);glow.geometry.dispose();glow=null;}buildGlow();plTimer=0;}

 /* ---------- ışık haritası (lamba havuzları + arazi yüksekliği) ---------- */
 const LM=1024;let lmTex=null;
 function bakeLightmap(){
  const W=X1-X0,H=Y1-Y0,sx=LM/W,sy=LM/H,acc=new Float32Array(LM*LM*3);
  for(const l of LAMPS){const R=l.h*2.2+4,c=l.T.c,k=l.i;
   const i0=Math.max(0,Math.floor((l.x-R-X0)*sx)),i1=Math.min(LM-1,Math.ceil((l.x+R-X0)*sx));
   const j0=Math.max(0,Math.floor((Y1-(l.y+R))*sy)),j1=Math.min(LM-1,Math.ceil((Y1-(l.y-R))*sy));
   for(let j=j0;j<=j1;j++){const py=Y1-(j+0.5)/sy;for(let i=i0;i<=i1;i++){const px=X0+(i+0.5)/sx,d2=(px-l.x)**2+(py-l.y)**2;if(d2>R*R)continue;
    const q=d2/(l.h*l.h),e=Math.pow(1+q,-1.5)*(1-sm(R*0.55,R,Math.sqrt(d2)))*k;const o=((LM-1-j)*LM+i)*3;   // satır 0 = güney (uv.y yukarı)
    acc[o]+=c[0]*e;acc[o+1]+=c[1]*e;acc[o+2]+=c[2]*e;}}}
  let hmin=1e9,hmax=-1e9;for(let i=0;i<TH.length;i++){hmin=Math.min(hmin,TH[i]);hmax=Math.max(hmax,TH[i]);}
  const hr=Math.max(1,hmax-hmin),data=new Uint8Array(LM*LM*4),MAXL=2.0;
  for(let j=0;j<LM;j++){const py=Y0+(j+0.5)/sy;for(let i=0;i<LM;i++){const o=j*LM+i,px=X0+(i+0.5)/sx;
   for(let c=0;c<3;c++)data[o*4+c]=Math.round(255*Math.sqrt(Math.min(1,acc[o*3+c]/MAXL)));
   data[o*4+3]=Math.round(255*clamp((hAt(px,py)-hmin)/hr,0,1));}}
  if(lmTex)lmTex.dispose();
  lmTex=new THREE.DataTexture(data,LM,LM,THREE.RGBAFormat);lmTex.magFilter=lmTex.minFilter=THREE.LinearFilter;lmTex.needsUpdate=true;
  U.ntMap.value=lmTex;U.ntHR.value.set(hmin,hr);st.lmGain=MAXL;}

 /* ---------- yedek direkler (yalnızca STREET_LIGHTS yokken; landmark kendi armatürlerini çizince kaybolur) ---------- */
 let fbPoles=null,fbHeads=null;const fbHeadMat=new THREE.MeshBasicMaterial({color:0x332a20});
 function buildFallbackPoles(){
  const L=LAMPS.filter(l=>l.fb);if(!L.length)return;
  const pg=new THREE.CylinderGeometry(0.06,0.09,1,8).translate(0,0.5,0),hg=new THREE.CylinderGeometry(0.22,0.14,0.55,6).translate(0,-0.1,0);
  fbPoles=new THREE.InstancedMesh(pg,new THREE.MeshStandardMaterial({color:0x2c2f30,roughness:0.5,metalness:0.4}),L.length);
  fbHeads=new THREE.InstancedMesh(hg,fbHeadMat,L.length);const m=new THREE.Matrix4();
  L.forEach((l,i)=>{m.makeScale(1,l.z-l.g-0.35,1).setPosition(l.x,l.g,-l.y);fbPoles.setMatrixAt(i,m);m.makeTranslation(l.x,l.z,-l.y);fbHeads.setMatrixAt(i,m);});
  fbPoles.castShadow=true;fbPoles.userData.fallbackLamp=fbHeads.userData.fallbackLamp=true;scene.add(fbPoles,fbHeads);}

 /* ---------- parlama sprite'ları (tek InstancedMesh, billboard, additive) ---------- */
 let glow=null,glowCol=null,glowPos=null;
 const glowMat=new THREE.ShaderMaterial({uniforms:{uFog:{value:0.0009},uK:{value:1}},
  vertexShader:`attribute vec3 iPos;attribute vec4 iCol;varying vec2 vUv;varying vec4 vCol;varying float vD;uniform float uFog;
void main(){vUv=position.xy;vCol=iCol;vec4 mv=viewMatrix*vec4(iPos,1.0);float d=-mv.z;vD=d;
 float s=max(0.9,min(d,260.0)*0.022)*iCol.a;mv.xy+=position.xy*s;mv.z+=min(0.8,d*0.3);gl_Position=projectionMatrix*mv;}`,
  fragmentShader:`varying vec2 vUv;varying vec4 vCol;varying float vD;uniform float uFog,uK;
void main(){float r=length(vUv);if(r>1.0)discard;
 float core=exp(-r*r*28.0)*1.5,halo=exp(-r*4.0)*0.3;
 vec2 a=abs(vUv);float ray=exp(-a.y*80.0)*exp(-a.x*3.5)+exp(-a.x*80.0)*exp(-a.y*4.5);
 vec2 b=abs(mat2(0.866,0.5,-0.5,0.866)*vUv);ray+=0.5*exp(-b.y*90.0)*exp(-b.x*5.0);
 float f=exp(-vD*max(uFog,0.0012)*0.6),z=mix(1.0,0.05,smoothstep(220.0,900.0,vD));   // uzakta yüzlerce lamba üst üste binip beyaz patlamasın
 gl_FragColor=vec4(vCol.rgb*(core+halo*f+ray*0.22*f)*uK*z,1.0);}`,
  transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false});
 function buildGlow(){
  const g=new THREE.InstancedBufferGeometry();const b=new THREE.PlaneGeometry(2,2);g.index=b.index;g.attributes.position=b.attributes.position;
  glowPos=new THREE.InstancedBufferAttribute(new Float32Array(LAMPS.length*3),3);glowCol=new THREE.InstancedBufferAttribute(new Float32Array(LAMPS.length*4),4);
  glowCol.setUsage(THREE.DynamicDrawUsage);
  LAMPS.forEach((l,i)=>glowPos.setXYZ(i,l.x,l.z-0.15,-l.y));
  g.setAttribute('iPos',glowPos);g.setAttribute('iCol',glowCol);g.instanceCount=LAMPS.length;
  glow=new THREE.Mesh(g,glowMat);glow.frustumCulled=false;glow.renderOrder=10;glow.userData.noAO=true;scene.add(glow);}

 /* ---------- ıslak zeminde lamba yansıma şeritleri (zemin üzerinde, kameraya doğru) ---------- */
 let strk=null,sA=null,sB=null,sC=null;const MAXS=64;
 const strkMat=new THREE.ShaderMaterial({uniforms:{uB:{value:U.ntB.value},uCls:{value:null},uHasCls:{value:0},uPud:U.ntPud},
  vertexShader:`attribute vec4 iA;attribute vec4 iB;attribute vec3 iC;varying vec2 vUv;varying vec3 vC;varying vec2 vW;
void main(){vUv=position.xy;vC=iC;vec2 d=iB.xy,n=vec2(-d.y,d.x);
 vec2 w=iA.xz+d*position.y*iB.z+n*position.x*iB.w;vW=vec2(w.x,-w.y);
 gl_Position=projectionMatrix*viewMatrix*vec4(w.x,iA.y,w.y,1.0);}`,
  fragmentShader:`uniform vec4 uB;uniform sampler2D uCls;uniform float uHasCls,uPud;varying vec2 vUv;varying vec3 vC;varying vec2 vW;
float ntH(vec2 p){p=fract(p*vec2(127.1,311.7));p+=dot(p,p+19.19);return fract(p.x*p.y);}
float ntNs(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(ntH(i),ntH(i+vec2(1,0)),f.x),mix(ntH(i+vec2(0,1)),ntH(i+vec2(1,1)),f.x),f.y);}
float ntPuddle(vec2 w){float n=ntNs(w*0.16)*0.55+ntNs(w*0.47+7.1)*0.3+ntNs(w*1.6+3.3)*0.15;return smoothstep(0.60,0.70,n);}
void main(){float x=vUv.x*2.0,y=vUv.y*2.0;
 float a=exp(-x*x*7.0)*exp(-y*y*3.0)*(1.0-smoothstep(0.85,1.0,abs(y)))*(1.0-smoothstep(0.8,1.0,abs(x)));
 float p=ntPuddle(vW)*uPud;
 float g=0.0;if(uHasCls>0.5){vec2 c=(vW-uB.xy)/uB.zw;g=texture2D(uCls,c).g;}
 a*=mix(0.45,1.25,p)*(1.0-0.9*smoothstep(0.3,0.6,g));
 a*=0.75+0.5*ntNs(vec2(vW.x*3.0,vW.y*0.7));
 gl_FragColor=vec4(vC*a,1.0);}`,
  transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-8});
 function buildStreaks(){
  const g=new THREE.InstancedBufferGeometry();const b=new THREE.PlaneGeometry(1,1);g.index=b.index;g.attributes.position=b.attributes.position;
  sA=new THREE.InstancedBufferAttribute(new Float32Array(MAXS*4),4);sB=new THREE.InstancedBufferAttribute(new Float32Array(MAXS*4),4);sC=new THREE.InstancedBufferAttribute(new Float32Array(MAXS*3),3);
  for(const a of [sA,sB,sC])a.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('iA',sA);g.setAttribute('iB',sB);g.setAttribute('iC',sC);g.instanceCount=0;
  strk=new THREE.Mesh(g,strkMat);strk.frustumCulled=false;strk.renderOrder=5;strk.userData.noAO=true;scene.add(strk);}

 /* ---------- yakın gerçek ışıklar ---------- */
 const PL=[];
 function buildPointLights(n){for(const p of PL)scene.remove(p);PL.length=0;
  for(let i=0;i<n;i++){const p=new THREE.PointLight(0xffc070,0,24,2);p.castShadow=false;scene.add(p);PL.push(p);}pointCount=n;}

 /* ---------- yağmur ---------- */
 const RN=7000,RB=new THREE.Vector3(44,26,44);
 const rainMat=new THREE.ShaderMaterial({uniforms:{uT:{value:0},uCam:{value:new THREE.Vector3()},uB:{value:RB},uCol:{value:new THREE.Color(0xb8c4d0)},uA:{value:0.3},uWind:{value:new THREE.Vector2(1.2,0.5)}},
  vertexShader:`attribute vec4 seed;attribute float ef;uniform float uT;uniform vec3 uCam,uB;uniform vec2 uWind;varying float vA;
void main(){vec3 vel=vec3(uWind.x,-9.0-2.5*seed.w,uWind.y);vec3 o=uCam-uB*0.5;
 vec3 p=mod(seed.xyz*uB+vel*uT-o,uB)+o;
 float e=ef;p+=vel*0.055*e;
 vec4 mv=viewMatrix*vec4(p,1.0);vA=(1.0-e*0.6)*smoothstep(1.0,4.0,-mv.z)*(1.0-smoothstep(14.0,22.0,-mv.z));
 gl_Position=projectionMatrix*mv;}`,
  fragmentShader:`uniform vec3 uCol;uniform float uA;varying float vA;void main(){gl_FragColor=vec4(uCol,uA*vA);}`,
  transparent:true,depthWrite:false,fog:false});
 let rain=null;
 function buildRain(){const g=new THREE.BufferGeometry(),pos=new Float32Array(RN*2*3),sd=new Float32Array(RN*2*4),ef=new Float32Array(RN*2);for(let i=0;i<RN;i++)ef[i*2+1]=1;
  let s=777;const r=()=>{s=(s*16807)%2147483647;return s/2147483647;};
  for(let i=0;i<RN;i++){const a=[r(),r(),r(),r()];for(let k=0;k<2;k++)sd.set(a,(i*2+k)*4);}
  g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('seed',new THREE.BufferAttribute(sd,4));g.setAttribute('ef',new THREE.BufferAttribute(ef,1));
  rain=new THREE.LineSegments(g,rainMat);rain.frustumCulled=false;rain.visible=false;rain.renderOrder=20;rain.userData.noAO=true;scene.add(rain);}

 /* ======================= güncelleme ======================= */
 const _v=new THREE.Vector3(),_c=new THREE.Color(),_lin=c=>_c.copy(c).convertSRGBToLinear();
 let rainT=0,plTimer=0,patchTimer=0;const near=[];
 function update(dt,frozen){
  if(!st.ready)return;
  if(!frozen&&S.timeScale)S.time=((S.time+dt*S.timeScale/3600)%24+24)%24;
  const sp=sunPos(S.time,S.dayOfYear),e=sp.elev,rn=clamp(S.rain||0,0,1);st.elev=e;
  const k=key(e);
  // yağmur: bulutlu → güneş zayıf, gökyüzü gri
  const gray=c=>{const l=c.r*0.3+c.g*0.55+c.b*0.15;return c.lerp(_cb.setRGB(l*0.9,l*0.97,l*1.1),0.8*rn);};   // bulut: mavimsi gri (fotoğraf: yağmurlu mavi saat)
  ['zen','hor','glow','belt'].forEach(n=>gray(k[n]));
  // gökyüzü
  skySun.copy(sp.dir);const su=skyMat.uniforms;su.uZen.value.copy(k.zen);su.uHor.value.copy(k.hor);su.uGlow.value.copy(k.glow);su.uBelt.value.copy(k.belt);
  su.uSunK.value=sm(-4,1,e)*(1-0.85*rn);su.uStars.value=sm(-7,-14,e)*(1-rn)*0.9;su.uCity.value.set(k.city).multiplyScalar(1+1.5*rn);su.uCloud.value=rn;
  scene.background&&scene.background.copy&&scene.background.copy(k.hor);
  // güneş: ışık yönü en az 4° (çok alçak güneşte gölge hataları), yoğunluk gerçek yüksekliğe göre
  const ld=_v.copy(sp.dir);if(ld.y<0.07){ld.y=0.07;}ld.normalize();
  if(ld.angleTo(st.lastDir)>0.004){SUN_DIR.copy(ld);st.lastDir.copy(ld);
   const far=ld.angleTo(st.farDir)>0.03;if(far)st.farDir.copy(ld);sunDirChanged(far);}
  sun.color.copy(k.sun);sun.intensity=k.si*(1-0.93*rn);
  const live=sun.intensity>0.02&&__settings.shadows>0;if(live!==st.shadowLive){st.shadowLive=live;sunShadowLive=live;_farKey='';if(!live){clearShadow(sun);clearShadow(sunFar);}}
  hemi.color.copy(k.hs);hemi.groundColor.copy(k.hg);hemi.intensity=k.hi*(1+0.9*rn*sm(-4,10,e)+0.25*rn);
  moon.intensity=0.09*sm(-4,-12,e)*(1-0.7*rn);
  // sis: ufuk rengi, yağmurda yoğun
  if(SCENE_FOG){SCENE_FOG.color.copy(k.hor).lerp(_cb.copy(k.zen),0.15);SCENE_FOG.density=(0.00026+0.00298*rn)*(e<-3?1.25:1);glowMat.uniforms.uFog.value=SCENE_FOG.density;}
  renderer.toneMappingExposure=S.exposure*k.ex;
  // cephe camı yansıması (facade.js uniform'ları; sRGB)
  if(typeof wallMat!=='undefined'&&wallMat.userData.facUniforms){const F=wallMat.userData.facUniforms;F.facHor.value.copy(k.hor);F.facZen.value.copy(k.zen);}
  U.ntHor.value.copy(_lin(k.hor)).multiplyScalar(0.8);U.ntZen.value.copy(_lin(k.zen)).multiplyScalar(0.8);
  // gece / lambalar
  st.night=sm(2,-6,e);U.uNight.value=st.night;U.facNight.value=st.night;
  const lampTarget=e<2.5+3*rn?1:0;let onSum=0;
  // saat sıçradıysa (T tuşu, URL, ara sahne, ilk kare) lambalar beklemeden doğru duruma geçer
  let jd=Math.abs(S.time-(st.prevTime==null?-99:st.prevTime));jd=Math.min(jd,24-jd);const snap=jd>0.1;st.prevTime=S.time;
  for(const l of LAMPS){const want=e<l.thr+3*rn?1:0;l.on=snap?want:l.on+(want-l.on)*Math.min(1,dt*(want?0.6:1.5));onSum+=l.on;}
  st.lampsOn=LAMPS.length?onSum/LAMPS.length:lampTarget;U.uLamps.value=st.lampsOn;
  U.ntLamp.value=S.nightLights?st.lampsOn*st.lmGain*0.7:0;
  fbHeadMat.color.setRGB(0.2+1.0*st.lampsOn,0.17+0.8*st.lampsOn,0.12+0.5*st.lampsOn);
  for(const b of BIND){const v=b.mode==='night'?st.night:st.lampsOn;b.m.emissive.copy(b.c).multiplyScalar(b.k*v);}
  // ıslaklık: yağmurla hızlı ıslanır, yavaş kurur
  st.wet+=((rn>0?Math.min(1,0.35+rn):0)-st.wet)*Math.min(1,dt*(rn>0?0.25:0.03));
  if(S._wetNow!=null){st.wet=S._wetNow;S._wetNow=null;}
  U.ntWet.value=st.wet;U.ntPud.value=sm(0.3,0.9,st.wet);
  // parlamalar
  const cam=camera.position;
  if(glow){glow.visible=!!S.glow&&st.lampsOn>0.01;
   if(glow.visible){const fog=1-0.5*rn;for(let i=0;i<LAMPS.length;i++){const l=LAMPS[i],g=l.T.g,a=l.on*fog;glowCol.setXYZW(i,g[0]*a,g[1]*a,g[2]*a,l.h>8?1.25:1.0);}glowCol.needsUpdate=true;}}
  // yansıma şeritleri (ıslak + gece): kameraya en yakın lambalar
  if(strk){let n=0;
   if(S.glow&&st.wet>0.05&&st.lampsOn>0.01){
    if(!strkMat.uniforms.uCls.value&&typeof groundMat!=='undefined'&&groundMat.userData.gdUniforms&&groundMat.userData.gdUniforms.gdReady.value>0.5){strkMat.uniforms.uCls.value=groundMat.userData.gdUniforms.gdClass.value;strkMat.uniforms.uHasCls.value=1;}
    const camH=cam.y;
    for(const l of LAMPS){if(n>=MAXS)break;if(l.on<0.02)continue;const dx=cam.x-l.x,dz=cam.z+l.y,D=Math.hypot(dx,dz);if(D>140||D<0.5)continue;
     const ch=Math.max(0.3,camH-l.g),t=l.h/(l.h+ch);const mx=l.x+dx*t,mz=-l.y+dz*t;
     const dirx=dx/D,dirz=dz/D,len=Math.min(D*0.9,(D*t)*0.55+l.h*0.6),wd=0.5+0.03*D;
     const gy=Math.max(hAt(mx,-mz),l.g)+0.05;
     const a=l.on*st.wet*0.9*l.i;
     sA.setXYZW(n,mx,gy,mz,0);sB.setXYZW(n,dirx,dirz,len,wd);sC.setXYZ(n,l.T.g[0]*a,l.T.g[1]*a,l.T.g[2]*a);n++;}
    sA.needsUpdate=sB.needsUpdate=sC.needsUpdate=true;}
   strk.geometry.instanceCount=n;strk.visible=n>0;}
  // yakın gerçek ışıklar (0.25 sn'de bir seçilir)
  if((plTimer-=dt)<=0&&PL.length){plTimer=0.25;near.length=0;
   const tx=typeof camTarget!=='undefined'?camTarget.x:cam.x,tz=typeof camTarget!=='undefined'?camTarget.z:cam.z;
   for(const l of LAMPS){if(l.on<0.02)continue;near.push([(l.x-tx)**2+(-l.y-tz)**2,l]);}
   near.sort((a,b)=>a[0]-b[0]);}
  for(let i=0;i<PL.length;i++){const p=PL[i],e2=near[i];
   if(!e2||!S.nightLights||e2[0]>60*60){p.intensity=0;continue;}const l=e2[1];
   p.position.set(l.x,l.z-0.4,-l.y);p.color.setRGB(l.T.c[0],l.T.c[1],l.T.c[2]);p.distance=l.h*2.6+6;p.intensity=1.6*l.on*l.i;}
  // yağmur
  if(rain){rain.visible=rn>0.01;if(rain.visible){rainT+=dt;rainMat.uniforms.uT.value=rainT;rainMat.uniforms.uCam.value.copy(cam);
   rain.geometry.setDrawRange(0,Math.floor(RN*2*Math.min(1,0.15+rn)));
   const amb=0.25+0.75*sm(-6,10,e);rainMat.uniforms.uCol.value.setRGB(0.75*amb+0.25*st.lampsOn*0.6,0.8*amb+0.2*st.lampsOn*0.5,0.88*amb+0.1*st.lampsOn*0.4);rainMat.uniforms.uA.value=0.22+0.12*rn;}}
  // yeni eklenen malzemeleri yamala (ara sahne aktörleri vb.); landmark lambaları sonradan eklediyse yeniden pişir
  if((patchTimer+=dt)>2){patchTimer=0;patchScene();if(lampSrc().length+''!==lampSig)refreshLamps();}
 }

 // Gece gölge haritası donar; Lambert'te gölge maskesi tüm doğrudan ışığı (lamba/ay) çarptığı için haritayı "gölgesiz"e (beyaz) temizle.
 function clearShadow(L){const m=L.shadow&&L.shadow.map;if(!m)return;const rt=renderer.getRenderTarget(),cc=renderer.getClearColor(new THREE.Color()),ca=renderer.getClearAlpha();
  renderer.setRenderTarget(m);renderer.setClearColor(0xffffff,1);renderer.clear(true,true,false);renderer.setRenderTarget(rt);renderer.setClearColor(cc,ca);}

 /* ---------- ayar uygula ---------- */
 function apply(){
  if(!st.ready)return;
  const n=clamp(Math.round(S.lampLights==null?4:S.lampLights),0,8);if(n!==pointCount)buildPointLights(n);
  if(fbPoles){fbPoles.visible=fbHeads.visible=st.fallback;}
 }

 /* ---------- yardımcılar (landmark vb.) ---------- */
 const BIND=[];
 function emissiveAtNight(mat,hex,k,mode){if(!mat||!mat.emissive)return;BIND.push({m:mat,c:new THREE.Color(hex==null?0xffd9a0:hex),k:k==null?1:k,mode:mode||'lamps'});}
 function windowGlow(mat,o){o=o||{};const cell=o.cell||[3.4,4.2],frac=o.frac==null?0.35:o.frac,warm=o.warm!==false,ida=o.idAttr;
  const prev=mat.onBeforeCompile,prevKey=mat.customProgramCacheKey.bind(mat);
  mat.onBeforeCompile=function(sh,r){if(prev)prev.call(this,sh,r);sh.uniforms.uNight=U.uNight;
   sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWgW;'+(ida?'attribute float '+ida+';varying float vWgId;':''))
    .replace('#include <worldpos_vertex>','#include <worldpos_vertex>\n{vec4 q=vec4(transformed,1.0);\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;\n#endif\nvWgW=(modelMatrix*q).xyz;'+(ida?'vWgId='+ida+';':'')+'}');
   sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform float uNight;varying vec3 vWgW;'+(ida?'varying float vWgId;':'')+
    '\nfloat wgH(vec3 p){p=fract(p*vec3(0.1031,0.1030,0.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}')
    .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
if(uNight>0.001){vec3 id=${ida?'vec3(vWgId,7.0,3.0)':`floor(vec3(vWgW.x/${cell[0].toFixed(2)},vWgW.y/${cell[1].toFixed(2)},vWgW.z/${cell[0].toFixed(2)}))`};
 float on=step(wgH(id),${frac.toFixed(3)});vec3 lc=${warm?'mix(vec3(1.0,0.70,0.38),vec3(1.0,0.86,0.62),wgH(id+5.0))':'vec3(0.85,0.92,1.0)'};
 totalEmissiveRadiance+=lc*on*uNight*(0.55+0.6*wgH(id+9.0));}`);};
  mat.customProgramCacheKey=()=>prevKey()+'|wg'+cell.join(',')+frac+warm+(ida||'');mat.needsUpdate=true;}

 function init(){
  buildStreaks();buildRain();refreshLamps();
  st.ready=true;st.lastDir.set(0,0,0);st.farDir.set(0,0,0);apply();patchScene();
  window.__night={st,LAMPS:()=>LAMPS,sunPos,key,dbg:()=>({streaks:strk?strk.geometry.instanceCount:-1,sv:strk&&strk.visible,lamps:LAMPS.length,fb:st.fallback,wet:+st.wet.toFixed(2),on:+st.lampsOn.toFixed(2),pl:PL.map(p=>+p.intensity.toFixed(2)),glow:glow&&glow.visible})};
  addEventListener('keydown',e=>{if(e.repeat)return;
   if(e.code==='KeyT'){S.time=(S.time+1)%24;}
   if(e.code==='KeyR'){S.rain=S.rain>0?0:1;}});
 }
 return {U,uniforms:U,init,update,apply,patchMat,skip:m=>skipSet.add(m),windowGlow,emissiveAtNight,sunPos,state:st,rebuildLights:()=>{if(st.ready)refreshLamps();}};
})();
