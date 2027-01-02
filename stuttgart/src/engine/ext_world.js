// Stuttgart Open World — Genişletilmiş harita (ext): chunk yükleyici, arazi, binalar, ağaçlar, çarpışma kancaları
// Not: Dosyalar klasik <script> olarak sırayla yüklenir. Bu dosya terrain.js'ten SONRA yüklenir (scene, wallMat, facade*, loader, NIGHT hazır).
// Veri: data/map_ext.js (manifest) + data/ext/chunk_<i>_<j>.js (dinamik <script>) + assets/aerial/ext/tile_*.jpg (karo dokusu).
// Çekirdek (data/map.js, ground.jpg) DEĞİŞMEZ; ext binaları M.buildings'e karışmaz.
// Ayarlar: __settings.ext (0/1), __settings.drawDist (m, varsayılan 800). Dokunmatikte yarıçap otomatik küçülür.
//
// Kademe (oyuncuya kutu uzaklığı d):
//   t0 d<220     : arazi adım 2 (4,1 m), doku 1024, bina+ağaç, yakın halka gölge atar
//   t1 d<520     : arazi adım 4, doku 1024, bina+ağaç
//   t2 d<R       : arazi adım 4, doku 512,  bina+ağaç (R = drawDist)
//   t3 d<R+600   : yalnız arazi (adım 8, doku 256) — ufuk; ham veri bırakılır
// Hepsi zaman bütçeli üretici (generator) işleriyle kare başına ~5 ms içinde kurulur; uzaklaşan chunk dispose edilir.
(function(){
const EXT=window.MAP_EXT;
const SET=window.__settings;
const NOOP={on:false,update(){},rayMeshes(){return[];},stats(){return{on:false};},active(){return false;}};
if(!EXT||!EXT.chunks||typeof facadeBuilding!=='function'){window.EXT_WORLD=NOOP;return;}
if(SET.aerialHi===undefined)SET.aerialHi=(typeof TOUCH!=='undefined'&&TOUCH.on)||SET.shadows===0?0:1;
if(SET.ext===undefined)SET.ext=1;if(SET.drawDist===undefined)SET.drawDist=800;

const EC=EXT.grid.cell,GX0=EXT.grid.x0,GY1=EXT.grid.y1,NC=EXT.grid.cols,NR=EXT.grid.rows,GI=EXT.grid.i0||0,GJ=EXT.grid.j0||0,NG=200,TXN=201;
const EB=EXT.bounds;                      // [xmin,xmax,ymin,ymax]
const ENT=new Map(EXT.chunks.map(e=>[e.id,e]));
const CH=new Map();                       // id -> chunk durumu
const BUDGET=5.0;                         // ms / kare
const now=()=>performance.now();
const RD_ON=window.YOLLAR&&YOLLAR.on;
let DL=0,lastH=0,fc=0,curJob=null,loadingN=0,ROOFC=null,TREEC=null;

/* ---------- ayar ---------- */
const touchOn=()=>typeof TOUCH!=='undefined'&&TOUCH.on;
const active=()=>!!SET.ext;
function radius(){const R=+SET.drawDist||800;return touchOn()?Math.min(R,420):R;}
function thresholds(){const R=radius();return [Math.min(220,R*0.3),Math.min(520,R*0.65),R,R+(touchOn()?300:600)];}

/* ---------- koordinat / yükseklik ---------- */
const BWO=!!(window.BW&&BW.on);
function idAt(x,y){if(BWO)return (Math.floor((x-GX0)/EC)+GI)+'_'+(Math.floor((GY1-y)/EC)+GJ);let i=Math.floor((x-GX0)/EC),j=Math.floor((GY1-y)/EC);i=i<0?0:i>=NC?NC-1:i;j=j<0?0:j>=NR?NR-1:j;return (i+GI)+'_'+(j+GJ);}
function sampleC(C,x,y){const b=C.e.bounds;let fx=(x-b[0])/EC*NG,fy=(b[3]-y)/EC*NG;
 fx=fx<0?0:fx>NG?NG:fx;fy=fy<0?0:fy>NG?NG:fy;let i=fx|0,j=fy|0;if(i>NG-1)i=NG-1;if(j>NG-1)j=NG-1;
 const u=fx-i,v=fy-j,h=C.h,k=j*TXN+i;
 return h[k]*(1-u)*(1-v)+h[k+1]*u*(1-v)+h[k+TXN]*(1-u)*v+h[k+TXN+1]*u*v;}
// hAt'in çekirdek dışı kolu (core.js). Yüklü değilse manifest ortalaması, o da yoksa son bilinen değer; asla NaN.
window.extH=function(x,y){
 if(!(x===x&&y===y))return lastH;
 if(!active()){const c=hAtCore(x,y);return c===c?c:lastH;}
 if(BWO&&BW.dis(x,y)){const C=CH.get(idAt(x,y));if(C&&C.h){const v=sampleC(C,x,y);if(v===v){lastH=v;return v;}}const t=BW.tahmin(x,y);return t===null?lastH:t;}
 if(x<EB[0])x=EB[0];else if(x>EB[1])x=EB[1];if(y<EB[2])y=EB[2];else if(y>EB[3])y=EB[3];
 const id=idAt(x,y),C=CH.get(id);
 if(C&&C.h){const v=sampleC(C,x,y);if(v===v){lastH=v;return v;}}
 const e=ENT.get(id);
 if(e){const v=(e.hmin+e.hmax)*0.5;if(v===v)return v;}
 const c=hAtCore(x,y);return c===c?c:lastH;};

/* ---------- malzemeler (ortak) ---------- */
function patchNight(m){try{if(typeof NIGHT!=='undefined'&&NIGHT.patchMat)NIGHT.patchMat(m);}catch(e){}}
// ağaç: gövde + 1-3 taç topağı tek geometri (aTr = gövde bayrağı) × örnek rengi (fotoğraftan taç rengi); yaprak kümesi gürültüsü shader'da
function treeGeo(blobs){
 const pos=[],nor=[],tr=[];
 const blob=(cx,cy,cz,R,detail)=>{const ico=new THREE.IcosahedronGeometry(1,detail),ip=ico.attributes.position;
  for(let i=0;i<ip.count;i++){const x=ip.getX(i),y=ip.getY(i),z=ip.getZ(i);pos.push(cx+x*R,cy+y*R*0.86,cz+z*R);const l=Math.hypot(x,y,z)||1;nor.push(x/l,y/l,z/l);tr.push(0);}ico.dispose();};
 if(blobs===1)blob(0,1.45,0,1.0,0);
 else if(blobs===3){blob(0,1.45,0,0.92,0);blob(0.52,1.2,0.22,0.66,0);blob(-0.35,1.78,-0.3,0.64,0);}
 else{blob(0,1.45,0,0.92,1);blob(0.55,1.15,0.25,0.68,0);blob(-0.4,1.8,-0.32,0.66,0);}
 const S=5,r0=0.07,h0=1.2;
 for(let k=0;k<S;k++){const a0=k/S*Math.PI*2,a1=(k+1)/S*Math.PI*2,c0=Math.cos(a0),s0=Math.sin(a0),c1=Math.cos(a1),s1=Math.sin(a1);
  const q=[[c0*r0,0,s0*r0,c0,0,s0],[c1*r0,0,s1*r0,c1,0,s1],[c1*r0*0.6,h0,s1*r0*0.6,c1,0,s1],[c0*r0*0.6,h0,s0*r0*0.6,c0,0,s0]];
  for(const t of [[0,2,1],[0,3,2]])for(const i of t){const v=q[i];pos.push(v[0],v[1],v[2]);nor.push(v[3],v[4],v[5]);tr.push(1);}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setAttribute('aTr',new THREE.Float32BufferAttribute(tr,1));
 g.computeBoundingSphere();return g;}
const TREE_HI=treeGeo(2),TREE_MID=treeGeo(3),TREE_LO=treeGeo(1);
const NOISE_GLSL=`float exN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);
 float a=fract(sin(dot(i,vec2(127.1,311.7)))*43758.5453),b=fract(sin(dot(i+vec2(1.0,0.0),vec2(127.1,311.7)))*43758.5453),c=fract(sin(dot(i+vec2(0.0,1.0),vec2(127.1,311.7)))*43758.5453),d=fract(sin(dot(i+vec2(1.0,1.0),vec2(127.1,311.7)))*43758.5453);
 return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}`;
const treeMat=new THREE.MeshLambertMaterial({color:0xffffff});
treeMat.onBeforeCompile=sh=>{
 sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float aTr;varying float vTr;varying vec3 vTW;')
  .replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvTr=aTr;{vec4 twp=vec4(transformed,1.0);\n#ifdef USE_INSTANCING\ntwp=instanceMatrix*twp;\n#endif\nvTW=(modelMatrix*twp).xyz;}');
 sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying float vTr;varying vec3 vTW;\n'+NOISE_GLSL)
  .replace('#include <color_fragment>','#include <color_fragment>\n{float cd=1.0/gl_FragCoord.w;if(cd<10.0&&cd<4.0+6.0*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(0.06711056,0.00583715)))))discard;}   // kameraya yapışan ağaç görüşü kapatmasın\n{float tn=exN(vTW.xz*2.3+vTW.y*1.7)*0.55+exN(vTW.xz*6.1+vTW.y*3.9+5.0)*0.45;float lh=smoothstep(0.0,5.0,vTW.y);\n diffuseColor.rgb=mix(diffuseColor.rgb*(0.55+0.9*tn),vec3(0.085,0.06,0.04)*(0.8+0.4*tn),vTr);}');};
treeMat.customProgramCacheKey=()=>'exttree2';
patchNight(treeMat);

const phTex=(()=>{const t=new THREE.DataTexture(new Uint8Array([112,122,96,255]),1,1,THREE.RGBAFormat);t.encoding=THREE.sRGBEncoding;t.needsUpdate=true;return t;})();
// ext çatısı: çekirdek çatı dokuları (applyRoofDetail, 110-260 m arası) + uzakta bina başına ölçülmüş renk (roofTint). Fotoğraf dokusu yok.
const roofMatX=new THREE.MeshLambertMaterial({color:0xffffff,side:THREE.DoubleSide});
roofMatX.defines=Object.assign(roofMatX.defines||{},{ROOF_TINT_ATTR:1});
roofMatX.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <color_fragment>',
 '#include <color_fragment>\n#ifdef ROOF_TINT_ATTR\n{float rxW=smoothstep(110.0,260.0,length(vRfW-cameraPosition));diffuseColor.rgb=mix(diffuseColor.rgb,vRfT,rxW);}\n#endif');};
if(typeof applyRoofDetail==='function')applyRoofDetail(roofMatX);
roofMatX.customProgramCacheKey=()=>'roofdetail1ext';
patchNight(roofMatX);
// ext arazisi: sınıf haritası yok → yakında dünya-uzayı mikro detay (çim: kaba, sert zemin: ince); 25-90 m arası söner
function terrOnCompile(sh){
 sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vTrW;').replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvTrW=(modelMatrix*vec4(transformed,1.0)).xyz;');
 sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vTrW;\n'+NOISE_GLSL)
  .replace('#include <map_fragment>','#include <map_fragment>\n{float tdW=1.0-smoothstep(25.0,90.0,length(vTrW-cameraPosition));\n if(tdW>0.01){float lum=dot(diffuseColor.rgb,vec3(0.2126,0.7152,0.0722));\n  float grn=clamp((diffuseColor.g-max(diffuseColor.r,diffuseColor.b))/(lum+0.02)*3.0,0.0,1.0);vec2 p=vTrW.xz;\n  float fn=exN(p*2.7)*0.45+exN(p*9.0+7.0)*0.35+exN(p*31.0+3.0)*0.2;\n  diffuseColor.rgb*=1.0+mix(0.30,0.6,grn)*tdW*(fn-0.5)*1.4;}}');}

/* ---------- sınır: sis duvarı ----------
   Ext ızgarasının dış kenarında arazi kesilir (NW/W'de +130-170 m yükselir). Dört dikey düzlem, sis rengiyle (scene.fog.color, her kare daynight/render_plus günceller)
   doldurulur; üstte 150→380 m arası şeffaflaşır (ufuk pusu bandı). Oyuncu sınırdan 12 m içeride durdurulur (extBlockedOut). 1 draw call. */
const WALL=(()=>{
 const x0=EB[0],x1=EB[1],y0=EB[2],y1=EB[3],lo=-60,hi=420,p=[];
 const q=(ax,az,bx,bz)=>{p.push(ax,lo,az,bx,lo,bz,bx,hi,bz,ax,lo,az,bx,hi,bz,ax,hi,az);};
 q(x0,-y1,x1,-y1);q(x1,-y1,x1,-y0);q(x1,-y0,x0,-y0);q(x0,-y0,x0,-y1);
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.computeBoundingSphere();
 const m=new THREE.MeshBasicMaterial({color:0xbccddb,fog:true,transparent:true,depthWrite:false,side:THREE.DoubleSide});
 m.onBeforeCompile=sh=>{
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying float vWy;').replace('#include <begin_vertex>','#include <begin_vertex>\nvWy=position.y;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying float vWy;')
   .replace('#include <fog_fragment>','{float wa=1.0-smoothstep(150.0,380.0,vWy);\n#ifdef USE_FOG\n gl_FragColor=vec4(fogColor,wa);\n#else\n gl_FragColor=vec4(0.74,0.8,0.86,wa);\n#endif\n}');};
 m.customProgramCacheKey=()=>'extwall1';
 const mesh=new THREE.Mesh(g,m);mesh.renderOrder=50;mesh.frustumCulled=false;mesh.matrixAutoUpdate=false;mesh.visible=false;scene.add(mesh);return mesh;})();
// dış zemin düzlemi (terrain.js, y=-7,5) Neckar vadisinde (DGM1 -15 m) ext arazisini deler → ext açıkken aşağı al
const OUT_Y0=(typeof outer!=='undefined')?outer.position.y:0;
// kamera far: ızgara köşegeni uzun; sis duvarı far düzlemine takılıp çapraz kesilmesin (ext kapalıyken eski 2000)
const FAR0=camera.far;
function syncOuter(on){if(typeof outer!=='undefined')outer.position.y=on?-40:OUT_Y0;WALL.visible=on&&!BWO;camera.far=on?(window.PANO_OFF?3600:7000):FAR0;camera.updateProjectionMatrix();}

/* ---------- veri yükleme ---------- */
fetch('data/ext/roof_colors_ext.json').then(r=>r.json()).then(j=>{ROOFC=j.chunks||{};}).catch(()=>{ROOFC={};});
fetch('data/ext/tree_colors_ext.json').then(r=>r.json()).then(j=>{TREEC=j.chunks||{};}).catch(()=>{TREEC={};});
function loadScript(C){if(C.e.bw){C.loading=true;loadingN++;BW.yukle(C).then(d=>{C.loading=false;loadingN--;if(C.dead)return;C.d=d;}).catch(e=>{C.loading=false;loadingN--;C.failAt=now();console.warn('BW karo',C.id,e);});return;}if(window.MAP_EXT_CHUNKS&&window.MAP_EXT_CHUNKS[C.id]){C.d=window.MAP_EXT_CHUNKS[C.id];if(window.EXT_CHUNK_FIX)EXT_CHUNK_FIX(C.id,C.d);return;}C.loading=true;loadingN++;const s=document.createElement('script');s.src=C.e.file;s.async=true;C.script=s;
 s.onload=()=>{C.loading=false;loadingN--;C.d=(window.MAP_EXT_CHUNKS&&window.MAP_EXT_CHUNKS[C.id])||null;if(!C.d)C.failAt=now();else if(window.EXT_CHUNK_FIX)EXT_CHUNK_FIX(C.id,C.d);if(C.dead)freeRaw(C);};
 s.onerror=()=>{C.loading=false;loadingN--;C.failAt=now();};
 document.head.appendChild(s);}
function freeRaw(C){C.d=null;if(window.MAP_EXT_CHUNKS)delete window.MAP_EXT_CHUNKS[C.id];if(C.script){C.script.remove();C.script=null;}}
// DGM1'deki küçük tümsekler (park etmiş araç, çalı, ölçüm gürültüsü) yumuşatılır; duvar, set ve şev gibi 0,5 m'den büyük kırıklar kalır. Karo kenarı değişmez.
const DZ1=new Float32Array(TXN*TXN),DZ2=new Float32Array(TXN*TXN);
function duzle(f){if(/[?&]noduz/.test(location.search))return;const n=TXN,R=3,m=2*R+1;let A=f,B=DZ1;
 for(let ps=0;ps<2;ps++){for(let r=0;r<n;r++){let s=0;for(let k=-R;k<=R;k++)s+=A[r*n+Math.max(0,Math.min(n-1,k))];for(let c=0;c<n;c++){B[r*n+c]=s/m;s+=A[r*n+Math.min(n-1,c+R+1)]-A[r*n+Math.max(0,c-R)];}}
  const D=ps?DZ1:DZ2;for(let c=0;c<n;c++){let s=0;for(let k=-R;k<=R;k++)s+=B[Math.max(0,Math.min(n-1,k))*n+c];for(let r=0;r<n;r++){D[r*n+c]=s/m;s+=B[Math.min(n-1,r+R+1)*n+c]-B[Math.max(0,r-R)*n+c];}}
  A=D;B=ps?DZ1:new Float32Array(n*n);}
 for(let r=1;r<n-1;r++)for(let c=1;c<n-1;c++){const o=r*n+c,d=A[o]-f[o],a=Math.abs(d);if(a>.6)continue;const k=Math.min(1,Math.min(r,c,n-1-r,n-1-c)/4),w=a<.25?1:(.6-a)/.35;f[o]+=d*w*k*.9;}}
// dış mahalle karosu: sıkı ağaç listesi ve fark kodlu arazi (tools/buyuk/karo.py)
function acDis(C){const d=C.d,b=C.e.bounds;if(d.tq){const q=d.tq,T=[];for(let i=0;i<q.length;i+=3)T.push([q[i]/10+b[0],q[i+1]/10+b[2],q[i+2]/10]);d.trees=T;d.tq=null;let t='';for(let i=0;i<d.tk.length;i++)t+=d.tp[d.tk.charCodeAt(i)-48];d.tc=t;}
 if(d.B&&!d.buildings){if(d.bw)for(const e of d.B)e[0]='';d.buildings=d.B.map(e=>BINA_DIS.ac(e,b));d.B=null;}}
function decodeD(C){const t=C.d.terrain,bin=atob(t.q),n=t.nx,a=new Int16Array(n*n);for(let r=0;r<n;r++)for(let c=0;c<n;c++){const k=r*n+c,p=c?a[k-1]:r?a[k-n]:t.h0;let v=bin.charCodeAt(k);if(v>127)v-=256;a[k]=p+v*t.s;}return a;}
function decodeH(C){if(C.d.terrain.q){C.d.terrain.a=decodeD(C);}if(C.d.terrain.a5){const q=C.d.terrain.a5,a=new Int32Array(q.length);for(let i=0;i<a.length;i++)a[i]=q[i]*5;C.d.terrain.a=a;}const bin=C.d.terrain.a?'':atob(C.d.terrain.cm),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);
 const a=C.d.terrain.a||new Int16Array(u.buffer);let f;const n0=C.d.terrain.nx;
 if(n0===TXN){f=new Float32Array(a.length);for(let i=0;i<a.length;i++)f[i]=a[i]/100;}
 else{f=new Float32Array(TXN*TXN);const q=NG/(n0-1);   // hafif karo: seyrek ızgara, çift doğrusal
  for(let r=0;r<TXN;r++)for(let c=0;c<TXN;c++){const x=c/q,y=r/q,i=Math.min(n0-2,x|0),j=Math.min(n0-2,y|0),u=x-i,v=y-j,k=j*n0+i;f[r*TXN+c]=((a[k]*(1-u)+a[k+1]*u)*(1-v)+(a[k+n0]*(1-u)+a[k+n0+1]*u)*v)/100;}}
 duzle(f);
 if(window.YOL_ZEMIN)YOL_ZEMIN.oy(f,TXN,TXN,C.e.bounds[0],C.e.bounds[3],EC/NG,EC/NG);
 if(window.RAYLAR)RAYLAR.oy(f,TXN,C.e.bounds[0],C.e.bounds[3],EC/NG);
 C.h=f;}
// hafif karo binası [ad,h,z,saçak,x,y,…] -> w/r yüzeyleri (dörtgen: beşik çatı, diğer: düz çatı)
function liteB(e,b0){const h=e[1],z=e[2],ev=Math.max(2.5,Math.min(h,e[3])),p=[];for(let k=4;k<e.length;k+=2)p.push([e[k]+b0[0],e[k+1]+b0[2]]);
 let A=0;const n=p.length;for(let i=0;i<n;i++){const a=p[i],b=p[(i+1)%n];A+=a[0]*b[1]-b[0]*a[1];}if(A<0)p.reverse();
 const w=[],r=[],gable=n===4&&h-ev>1.5,fp=[];for(const q of p)fp.push(q[0],q[1]);
 if(gable){const L=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),s=L(p[0],p[1])+L(p[2],p[3])<L(p[1],p[2])+L(p[3],p[0])?0:1,P=i=>p[(i+s)%4],mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2],m0=mid(P(0),P(1)),m1=mid(P(2),P(3)),V=(q,t)=>[q[0],q[1],t];
  w.push([...V(P(0),0),...V(P(1),0),...V(P(1),ev),...V(m0,h),...V(P(0),ev)],[...V(P(2),0),...V(P(3),0),...V(P(3),ev),...V(m1,h),...V(P(2),ev)],[...V(P(1),0),...V(P(2),0),...V(P(2),ev),...V(P(1),ev)],[...V(P(3),0),...V(P(0),0),...V(P(0),ev),...V(P(3),ev)]);
  r.push([...V(P(1),ev),...V(P(2),ev),...V(m1,h),...V(m0,h)],[...V(P(3),ev),...V(P(0),ev),...V(m0,h),...V(m1,h)]);}
 else{const t=(h+ev)/2,rr=[];for(let i=0;i<n;i++){const a=p[i],b=p[(i+1)%n];w.push([a[0],a[1],0,b[0],b[1],0,b[0],b[1],t,a[0],a[1],t]);rr.push(a[0],a[1],t);}r.push(rr);}
 return{n:e[0],h,z,w,r,fp:[fp],t:3};}
function loadTex(path,res,cb,e){
 if(TEL.on)res=Math.min(res,512);const pk=EXT.pack&&e&&e.lite;if(pk)res=Math.min(res,512);
 const fin=t=>{if(!t)return cb(null);t.encoding=THREE.sRGBEncoding;t.anisotropy=Math.min(8,maxAniso);t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;cb(t);};
 const viaLoader=()=>loader.load(path,fin,undefined,()=>cb(null));
 if(res>=1024||!window.createImageBitmap||!window.fetch){viaLoader();return;}
 (pk?YOLLAR.packBlob('assets/aerial/ext/lite_'+(e.pk||'r'+e.j)+'.json',e.id,'image/jpeg'):fetch(path).then(r=>{if(!r.ok)throw 0;return r.blob();}))
  .then(b=>createImageBitmap(b,{resizeWidth:res,resizeHeight:res,resizeQuality:'medium',imageOrientation:'flipY'}))
  .then(bm=>{const t=new THREE.Texture(bm);t.flipY=false;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;
   t.onUpdate=()=>{try{bm.close();}catch(e){}t.canli=true;t.onUpdate=null;};t.needsUpdate=true;fin(t);})
  .catch(viaLoader);}

/* ---------- arazi ---------- */
function buildTerrain(C,step){
 const n=NG/step+1,ds=EC/NG,b=C.e.bounds,h=C.h,x0=b[0],y1=b[3];
 const bi=C.e.i-GI,bj=C.e.j-GJ;
 const edgeOut=[bj===0,bi===NC-1,bj===NR-1,bi===0];   // kuzey, doğu, güney, batı: ızgara dışına bakan kenar
 const nv=n*n,pos=new Float32Array((nv+4*n)*3),nor=new Float32Array((nv+4*n)*3),uv=new Float32Array((nv+4*n)*2);
 const H=(c,r)=>h[(r<0?0:r>NG?NG:r)*TXN+(c<0?0:c>NG?NG:c)];
 for(let r=0;r<n;r++)for(let c=0;c<n;c++){const k=r*n+c,cc=c*step,rr=r*step;
  pos[k*3]=x0+cc*ds-C.ox;pos[k*3+1]=h[rr*TXN+cc]-(window.EXT_SINK?EXT_SINK(x0+cc*ds,y1-rr*ds,step,h[rr*TXN+cc]):0);pos[k*3+2]=-(y1-rr*ds-C.oy);
  const gx=(H(cc+step,rr)-H(cc-step,rr))/(2*step*ds),gy=(H(cc,rr-step)-H(cc,rr+step))/(2*step*ds);   // gy: kuzeye doğru eğim
  let nx=-gx,ny=1,nz=gy;const l=Math.hypot(nx,ny,nz);nor[k*3]=nx/l;nor[k*3+1]=ny/l;nor[k*3+2]=nz/l;
  uv[k*2]=cc/NG;uv[k*2+1]=1-rr/NG;}
 const idx=new Uint32Array(((n-1)*(n-1)*2+4*(n-1)*2)*3);let q=0;
 const YM=window.YOL_ZEMIN?YOL_ZEMIN.yama(b,step,ds,h,TXN):null;   // tünel ağzı: bu hücreler 1 m ızgarayla ayrıca örülür
 for(let r=0;r<n-1;r++)for(let c=0;c<n-1;c++){const a=r*n+c,b2=a+1,c2=a+n,d=c2+1;if(YM&&YM.at.has(r*(n-1)+c))continue;
  idx[q++]=a;idx[q++]=c2;idx[q++]=b2;idx[q++]=b2;idx[q++]=c2;idx[q++]=d;}
 // etek (skirt): LOD/çekirdek dikişindeki çatlakları ve dış kenarı kapatır
 const edges=[[...Array(n).keys()].map(c=>c),[...Array(n).keys()].map(r=>r*n+n-1),[...Array(n).keys()].map(c=>(n-1)*n+c),[...Array(n).keys()].map(r=>r*n)];
 let sk=nv;
 for(let e=0;e<4;e++){const depth=edgeOut[e]?150:4,list=edges[e],s0=sk;
  for(let m=0;m<n;m++){const v=list[m];pos[sk*3]=pos[v*3];pos[sk*3+1]=pos[v*3+1]-depth;pos[sk*3+2]=pos[v*3+2];nor[sk*3+1]=1;uv[sk*2]=uv[v*2];uv[sk*2+1]=uv[v*2+1];sk++;}
  for(let m=0;m<n-1;m++){const a=list[m],b2=list[m+1],a2=s0+m,b3=s0+m+1;if(YM&&YOL_ZEMIN.agizda((pos[a*3]+pos[b2*3])/2,-(pos[a*3+2]+pos[b2*3+2])/2))continue;   // tünel ağzında perde yok
   idx[q++]=a;idx[q++]=a2;idx[q++]=b2;idx[q++]=b2;idx[q++]=a2;idx[q++]=b3;}}
 const cat=(a,b)=>{const o=new Float32Array(a.length+b.length);o.set(a);o.set(b,a.length);return o;};let P_=pos,N_=nor,U_=uv,I_=idx.subarray(0,q);if(YM){const o=pos.length/3;P_=cat(pos,YM.P);N_=cat(nor,YM.N);U_=cat(uv,YM.U);I_=new Uint32Array(q+YM.I.length);I_.set(idx.subarray(0,q));for(let i=0;i<YM.I.length;i++)I_[q+i]=YM.I[i]+o;}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P_,3));g.setAttribute('normal',new THREE.BufferAttribute(N_,3));g.setAttribute('uv',new THREE.BufferAttribute(U_,2));
 g.setIndex(new THREE.BufferAttribute(I_,1));g.computeBoundingSphere();g.computeBoundingBox();return g;}

/* ---------- binalar ---------- */
let OXc=0,OYc=0;
const yer=(m,C)=>{m.position.set(C.ox,0,-C.oy);m.updateMatrix();};
function addWallX(f,bp,zo,P_,N_,U_){const pts=[];for(let k=0;k<f.length;k+=3)pts.push(new THREE.Vector3(f[k],f[k+1],f[k+2]+zo));
 const {n,tris}=triangulate(pts);const hh=new THREE.Vector3(-n.y,n.x,0);if(hh.lengthSq()<1e-6)hh.set(1,0,0);hh.normalize();
 const fw=facadeWall(pts,hh,zo,bp);
 for(const t0 of tris){const A=pts[t0[0]],Bv=pts[t0[1]],Cv=pts[t0[2]];const cr=new THREE.Vector3().subVectors(Bv,A).cross(new THREE.Vector3().subVectors(Cv,A));const t=cr.dot(n)>=0?t0:[t0[0],t0[2],t0[1]];
  for(const i of t){const p=pts[i];P_.push(p.x-OXc,p.z,OYc-p.y);N_.push(n.x,n.z,-n.y);facadeVertex(p,zo,fw,U_);}}}
function addRoofX(f,zo,P_,N_,T_,tint){const pts=[];for(let k=0;k<f.length;k+=3)pts.push(new THREE.Vector3(f[k],f[k+1],f[k+2]+zo));
 const {n,tris}=triangulate(pts);const nn=n.clone();if(nn.z<0)nn.negate();
 for(const t of tris){const tri=t.map(i=>pts[i]);const e1=tri[1].clone().sub(tri[0]),e2=tri[2].clone().sub(tri[0]);const fz=e1.x*e2.y-e1.y*e2.x;const ord=fz>=0?[0,1,2]:[0,2,1];
  for(const i of ord){const p=tri[i];P_.push(p.x-OXc,p.z,OYc-p.y);N_.push(nn.x,nn.z,-nn.y);T_.push(tint[0],tint[1],tint[2]);}}}
const ROOF_DEF=[0.42,0.36,0.33];
function roofTintX(rc,bi){let c=rc&&rc.colors&&rc.colors[bi];if(!c&&rc&&rc.shaded_only)c=rc.shaded_only[bi];if(!c||c.length<3)return ROOF_DEF;
 const k=Math.max(c[0],c[1],c[2])>1.5?1/255:1;return [c[0]*k,c[1]*k,c[2]*k];}
const hex3=(s,i)=>{const v=parseInt(s.substr(i*6,6),16);return v===v?[(v>>16)/255,(v>>8&255)/255,(v&255)/255]:ROOF_DEF;};
function bboxOf(fp){let a=1e9,c=1e9,d=-1e9,e=-1e9;for(const f of fp)for(let k=0;k<f.length;k+=2){if(f[k]<a)a=f[k];if(f[k]>d)d=f[k];if(f[k+1]<c)c=f[k+1];if(f[k+1]>e)e=f[k+1];}return [a,c,d,e];}
function resetFAC(){FAC.a=[];FAC.b=[];FAC.c=[];FAC.d=[];}
function* buildBuildings(C){
 acDis(C);if(!C.d.buildings)C.d.buildings=(C.d.L||[]).map(e=>liteB(e,C.e.bounds));
 const L=C.d.buildings,rs=C.d.rc,rc=rs?{colors:{get:1}}:ROOFC&&ROOFC[C.id];
 const wp=[],wn=[],wu=[],rp=[],rn=[],rt=[],bl=[];resetFAC();
 OXc=C.ox;OYc=C.oy;for(let bi=0;bi<L.length;bi++){const b=L[bi];
  try{const bp=b.bp=facadeBuilding(b);for(const f of b.w)addWallX(f,bp,b.z,wp,wn,wu);const tint=rs?hex3(rs,bi):roofTintX(rc,bi);for(const f of b.r)addRoofX(f,b.z,rp,rn,rt,tint);b.rt=tint;}catch(e){}
  if(b.fp&&b.fp.length){b.bb=bboxOf(b.fp);bl.push({bb:b.bb,fp:b.fp});}
  if((bi&3)===3&&now()>DL){yield;if(C.dead){resetFAC();return;}OXc=C.ox;OYc=C.oy;}}
 const wg=mkGeo(wp,wn,wu);facadeAttach(wg);
 const rg=new THREE.BufferGeometry();rg.setAttribute('position',new THREE.Float32BufferAttribute(rp,3));rg.setAttribute('normal',new THREE.Float32BufferAttribute(rn,3));rg.setAttribute('roofTint',new THREE.Float32BufferAttribute(rt,3));
 C.wm=new THREE.Mesh(wg,wallMat);C.rm=new THREE.Mesh(rg,roofMatX);
 for(const m of [C.wm,C.rm]){m.matrixAutoUpdate=false;yer(m,C);scene.add(m);}
 C.bl=bl;C.dl=L.length&&L[0].cls!==undefined?L:null;C.has.bld=true;C.tris=(wp.length+rp.length)/9;applyFlags(C);}
function dropBuildings(C){for(const k of ['wm','rm']){const m=C[k];if(m){scene.remove(m);m.geometry.dispose();C[k]=null;}}unregColl(C);C.bl=null;C.dl=null;dropSus(C);C.has.bld=false;C.tris=0;}
/* ---------- yakın detaylar (oluk, baca, Gaube, balkon, kapı …; src/engine/bina_dis.js) ---------- */
const susMat=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});patchNight(susMat);
function* buildSus(C){const G=new BINA_DIS.Ag(C.ox,C.oy),L=C.dl;for(let i=0;i<L.length;i++){try{BINA_DIS.sus(L[i],G,L,false);}catch(e){}if((i&7)===7&&now()>DL){yield;if(C.dead||!C.dl)return;}}
 C.has.sus=true;if(!G.p.length)return;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(G.p,3));g.setAttribute('normal',new THREE.Int8BufferAttribute(G.n.map(v=>Math.round(v*127)),3,true));g.setAttribute('color',new THREE.Uint8BufferAttribute(G.c.map(v=>Math.round(Math.max(0,Math.min(1,v))*255)),3,true));
 C.sm=new THREE.Mesh(g,susMat);C.sm.matrixAutoUpdate=false;yer(C.sm,C);C.sm.castShadow=C.sm.receiveShadow=true;C.sm.name='bina-detay';scene.add(C.sm);C.stris=G.p.length/9;}
function dropSus(C){if(C.sm){scene.remove(C.sm);C.sm.geometry.dispose();C.sm=null;}C.has.sus=false;C.stris=0;}
const wantSus=C=>C.tier===0&&!!C.dl;

/* ---------- ağaçlar (InstancedMesh) ---------- */
const _m=new THREE.Matrix4(),_q=new THREE.Quaternion(),_e=new THREE.Euler(),_p=new THREE.Vector3(),_s=new THREE.Vector3(),_c=new THREE.Color(),_up=new THREE.Vector3(0,1,0);
function buildTrees(C){
 acDis(C);const cut=(window.YOLLAR&&YOLLAR.treeCut(C.id));const keep=[],T=(C.d.trees||[]).filter((t,i)=>{if(cut&&cut.has(i))return false;keep.push(i);return true;}),tc=TREEC&&TREEC[C.id]&&TREEC[C.id].colors,n=T.length,ts=C.d.tc;
 C.tl=T;C.has.trees=true;if(!n)return;
 const im=new THREE.InstancedMesh(TREE_MID,treeMat,n);im.instanceMatrix.setUsage(THREE.StaticDrawUsage);
 if(window.EXT_TREE_CUT)C.tl=T.filter(t=>!EXT_TREE_CUT(t[0],t[1]));
 for(let i=0;i<n;i++){const t=T[i],r=window.EXT_TREE_CUT&&EXT_TREE_CUT(t[0],t[1])?0.0001:Math.max(1.6,t[2]),hs=Math.abs(Math.sin(i*12.9898+t[0]*0.37))*1;
  _q.setFromAxisAngle(_up,hs*6.283);const sx=r*(0.9+0.2*hs),sy=r*(0.85+0.3*((hs*7.3)%1));
  _p.set(t[0]-C.ox,sampleC(C,t[0],t[1])-0.1,C.oy-t[1]);_s.set(sx,sy,sx);_m.compose(_p,_q,_s);im.setMatrixAt(i,_m);
  const c=ts?hex3(ts,keep[i]).map(v=>v*255):tc&&tc[keep[i]];if(c&&c[0]+c[1]+c[2]>12)_c.setRGB(c[0]/255*1.08,c[1]/255*1.08,c[2]/255*1.05);else _c.setRGB(0.36,0.46,0.25);
  im.setColorAt(i,_c);}
 im.instanceMatrix.needsUpdate=true;im.instanceColor.needsUpdate=true;
 im.frustumCulled=false;im.matrixAutoUpdate=false;yer(im,C);scene.add(im);C.im=im;
 C.box=new THREE.Box3(new THREE.Vector3(C.e.bounds[0]-6,C.e.hmin-8,-C.e.bounds[3]-6),new THREE.Vector3(C.e.bounds[1]+6,C.e.hmax+45,-C.e.bounds[2]+6));}
function dropTrees(C){if(C.im){scene.remove(C.im);if(C.im.dispose)C.im.dispose();C.im=null;}C.tl=null;C.has.trees=false;unregColl(C);}

/* ---------- çarpışma kayıtları (yalnız yakın chunk) ---------- */
const XG=new Map(),TXG=new Map(),GC_=16,TGC=8;
function regColl(C){
 if(C.bl&&!C.collB){C.collB=true;for(const b of C.bl){const bb=b.bb;for(let gx=Math.floor(bb[0]/GC_);gx<=Math.floor(bb[2]/GC_);gx++)for(let gy=Math.floor(bb[1]/GC_);gy<=Math.floor(bb[3]/GC_);gy++){const k=gx+','+gy;let l=XG.get(k);if(!l)XG.set(k,l=[]);l.push(b);}}}
 if(C.tl&&!C.collT){C.collT=true;for(const t of C.tl){const k=Math.floor(t[0]/TGC)+','+Math.floor(t[1]/TGC);let l=TXG.get(k);if(!l)TXG.set(k,l=[]);l.push(t);}}}
function unregColl(C){
 if(C.collB){C.collB=false;for(const b of C.bl){const bb=b.bb;for(let gx=Math.floor(bb[0]/GC_);gx<=Math.floor(bb[2]/GC_);gx++)for(let gy=Math.floor(bb[1]/GC_);gy<=Math.floor(bb[3]/GC_);gy++){const k=gx+','+gy,l=XG.get(k);if(l){const i=l.indexOf(b);if(i>=0)l.splice(i,1);if(!l.length)XG.delete(k);}}}}
 if(C.collT){C.collT=false;for(const t of C.tl){const k=Math.floor(t[0]/TGC)+','+Math.floor(t[1]/TGC),l=TXG.get(k);if(l){const i=l.indexOf(t);if(i>=0)l.splice(i,1);if(!l.length)TXG.delete(k);}}}}
window.extInBld=function(x,y){const l=XG.get(Math.floor(x/GC_)+','+Math.floor(y/GC_));if(!l)return false;
 for(let i=0;i<l.length;i++){const b=l[i],bb=b.bb;if(x<bb[0]||x>bb[2]||y<bb[1]||y>bb[3])continue;for(const f of b.fp)if(pip(f,x,y))return true;}return false;};
window.extTreeBlocked=function(x,y){const l=TXG.get(Math.floor(x/TGC)+','+Math.floor(y/TGC));if(!l)return false;for(const t of l)if(Math.hypot(x-t[0],y-t[1])<0.55)return true;return false;};
// çekirdek dışı oyun alanı sınırı: ext sınırından 12 m içeride yumuşak engel; arazisi yüklenmemiş chunk'a girilmez
window.extBlockedOut=function(x,y){if(x>=X0&&x<=X1&&y>=Y0&&y<=Y1)return false;if(!active())return true;{const K=BWO?BW.B:EB;if(x<K[0]+12||x>K[1]-12||y<K[2]+12||y>K[3]-12)return true;}const C=CH.get(idAt(x,y));return !(C&&C.h);};

/* ---------- kademe / istenen durum ---------- */
function boxDist(x,y,b){const dx=x<b[0]?b[0]-x:x>b[1]?x-b[1]:0,dy=y<b[2]?b[2]-y:y>b[3]?y-b[3]:0;return Math.hypot(dx,dy);}
function tierOf(d,prev){const T=thresholds();let t=0;while(t<4&&d>=T[t])t++;
 if(prev!=null&&prev<=3&&Math.abs(t-prev)===1){const k=Math.min(t,prev);if(Math.abs(d-T[k])<40)return prev;}return t;}
const DES=[{step:2,tex:1024,bld:true,trees:true},{step:4,tex:1024,bld:true,trees:true},{step:4,tex:512,bld:true,trees:true},{step:8,tex:256,bld:false,trees:false}];
function applyFlags(C){const t=C.tier,near=t<=1,cast=t===0&&C.d_<250;
 if(C.tm)C.tm.receiveShadow=near;
 if(C.wm){C.wm.castShadow=cast;C.wm.receiveShadow=near;}
 if(C.rm){C.rm.castShadow=cast;C.rm.receiveShadow=near;}
 if(C.im){C.im.geometry=t===0?TREE_HI:t===1?TREE_MID:TREE_LO;C.im.receiveShadow=near;}}
function needsWork(C){if(C.dead||C.failAt&&now()-C.failAt<8000)return false;const D=DES[C.tier],H=C.has;
 return !C.h||H.step!==D.step||(H.tex<D.tex&&!C.texBusy)||H.bld!==D.bld||H.trees!==D.trees||(wantSus(C)?!H.sus:H.sus&&C.tier>1);}
function needsRaw(C){const D=DES[C.tier],H=C.has;return !C.h||(D.bld&&!H.bld)||(D.trees&&!H.trees);}

/* ---------- iş (generator) ---------- */
function* work(C){
 if(C.e.bw){if(!C.rdU&&C.d&&C.d.sdf&&RD_ON)C.rdU=BW.sdf(C,C.d);}else if(RD_ON&&!C.rdU&&(!C.e.dis||C.e.sdf))C.rdU=YOLLAR.chunkU(C.e);
 const D=DES[C.tier];
 if(!C.h){decodeH(C);yield;if(C.dead)return;}
 if(C.has.step!==D.step||!C.tm){
  const g=buildTerrain(C,D.step);
  if(!C.tm){const mat=new THREE.MeshLambertMaterial({color:0xffffff,map:phTex,side:THREE.DoubleSide});mat.onBeforeCompile=sh=>{terrOnCompile(sh);if(RD_ON&&C.rdU)YOLLAR.patch(sh,C.rdU);};mat.customProgramCacheKey=()=>'extterr1'+(RD_ON&&C.rdU?'|yol2':'');patchNight(mat);C.mat=mat;
   C.tm=new THREE.Mesh(g,mat);C.tm.renderOrder=0.5;C.tm.matrixAutoUpdate=false;yer(C.tm,C);scene.add(C.tm);}
  else{C.tm.geometry.dispose();C.tm.geometry=g;}
  C.has.step=D.step;C.ttris=(g.index.count)/3;applyFlags(C);yield;if(C.dead)return;}
 if(C.e.bw){if(!C.su&&C.d&&C.d.wasser){C.su=BW.su(C,C.d.wasser);if(C.su)scene.add(C.su);}if(!C.kp&&C.d&&C.d.kopru&&window.YOLLAR&&YOLLAR.koprKoy)C.kp=YOLLAR.koprKoy(C.d.kopru);if(!C.has.tex&&!C.texBusy){C.texBusy=true;C.has.tex=9999;BW.doku(C).then(t=>{C.texBusy=false;if(!t)return;if(C.dead||!C.mat){t.dispose();return;}t.encoding=THREE.sRGBEncoding;t.anisotropy=Math.min(8,maxAniso);C.tex=t;C.mat.map=t;});}}
 else if(C.has.tex<D.tex&&!C.texBusy){C.texBusy=true;const want=D.tex;
  loadTex(C.e.aerial,want,t=>{C.texBusy=false;if(C.dead||!t){if(t)t.dispose();if(!C.dead)C.has.tex=want;return;}
   const old=C.tex;C.tex=t;if(!C.hiTex)C.mat.map=t;C.has.tex=want;if(old)old.dispose();},C.e);}
 if(D.bld&&!C.has.bld&&C.d){yield*buildBuildings(C);if(C.dead)return;yield;}
 else if(!D.bld&&C.has.bld)dropBuildings(C);
 if(D.trees&&!C.has.trees&&C.d){buildTrees(C);applyFlags(C);yield;if(C.dead)return;}
 else if(!D.trees&&C.has.trees)dropTrees(C);
 if(wantSus(C)&&!C.has.sus){yield*buildSus(C);if(C.dead)return;yield;}else if(C.has.sus&&!wantSus(C)&&C.tier>1)dropSus(C);
 if(!D.bld&&!D.trees&&C.d&&!C.e.bw)freeRaw(C);}

/* ---------- yaşam döngüsü ---------- */
function mkChunk(e){return {id:e.id,e,tier:3,d_:1e9,has:{step:0,tex:0,bld:false,trees:false},h:null,d:null,tm:null,wm:null,rm:null,im:null,mat:null,tex:null,bl:null,tl:null,box:null,ox:e.bw?e.bounds[0]:0,oy:e.bw?e.bounds[2]:0,su:null,blob:null,
 collB:false,collT:false,dead:false,texBusy:false,loading:false,script:null,failAt:0,tris:0,ttris:0};}
function unload(C){C.dead=true;if(curJob&&curJob.C===C){curJob=null;resetFAC();}
 unregColl(C);dropSus(C);C.dl=null;
 for(const k of ['tm','wm','rm','im']){const m=C[k];if(m){scene.remove(m);if(m.geometry&&m.geometry!==TREE_HI&&m.geometry!==TREE_MID&&m.geometry!==TREE_LO)m.geometry.dispose();if(m.dispose)m.dispose();C[k]=null;}}
 if(C.su){scene.remove(C.su);C.su.geometry.dispose();C.su=null;}C.blob=null;if(C.kp){YOLLAR.koprAl(C.kp);C.kp=null;}dropHi(C);if(C.mat){C.mat.dispose();C.mat=null;}if(C.tex){C.tex.dispose();C.tex=null;}
 if(C.rdU){YOLLAR.freeU(C.rdU);C.rdU=null;}if(!C.loading)freeRaw(C);C.h=null;C.bl=C.tl=null;CH.delete(C.id);}
/* ---------- hi-res zemin dokusu (aerialHi): yakınken 0,2 m/px, en çok 2 adet, yüklenince swap ---------- */
const HI_IN=300,HI_OUT=380,HI_MAX=2;let hiLoadMs=0,hiLoads=0;
function dropHi(C){if(C.hiTex){if(C.mat&&C.mat.map===C.hiTex){C.mat.map=C.tex||phTex;C.mat.needsUpdate=false;}const t=C.hiTex;C.hiTex=null;t.dispose();}C.hiBusy=false;}
function hiUpdate(){
 const all=[...CH.values()].filter(C=>C.e.aerialHi&&!C.dead);
 if(!SET.aerialHi){for(const C of all)if(C.hiTex)dropHi(C);return;}
 const want=all.filter(C=>C.d_<(C.hiTex||C.hiBusy?HI_OUT:HI_IN)).sort((a,b)=>a.d_-b.d_).slice(0,HI_MAX);
 for(const C of all)if(!want.includes(C)&&C.hiTex)dropHi(C);
 for(const C of want){if(C.hiTex||C.hiBusy||!C.mat||!C.tex||(C.failHi&&now()-C.failHi<8000))continue; // 0,4 m dokusu hazır olmadan bekle: boş doku/titreme yok
  C.hiBusy=true;const t0=now();
  loader.load(C.e.aerialHi.file,t=>{
   if(C.dead||!C.hiBusy||!SET.aerialHi||!C.mat){t.dispose();C.hiBusy=false;return;}
   t.encoding=THREE.sRGBEncoding;t.anisotropy=Math.min(4,maxAniso);t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;
   // bu arada 2'den fazla olduysa en uzağı bırak
   const have=all.filter(o=>o.hiTex);if(have.length>=HI_MAX){have.sort((a,b)=>b.d_-a.d_);dropHi(have[0]);}
   C.hiTex=t;C.hiBusy=false;C.mat.map=t;hiLoadMs=now()-t0;hiLoads++;},undefined,()=>{C.hiBusy=false;C.failHi=now();});}}
let acik=false;let lastEval=0,lastX=1e9,lastY=1e9;
function evaluate(){
 const px=P.x,py=P.y,list=[];
 const BL=BWO?BW.liste(px,py,radius()+700):[];if(BWO)for(const C of [...CH.values()])if(C.e.bw&&boxDist(px,py,C.e.bounds)>radius()+700)unload(C);
 for(const e of BL.length?EXT.chunks.concat(BL):EXT.chunks){const d=boxDist(px,py,e.bounds);let C=CH.get(e.id);
  const t=tierOf(d,C?C.tier:null);
  if(t>3){if(C)unload(C);continue;}
  if(!C){C=mkChunk(e);CH.set(e.id,C);}
  C.d_=d;C.tier=t;applyFlags(C);
  // sıralama anahtarı: yakın + gidiş yönü
  const cx=(e.bounds[0]+e.bounds[1])/2-px,cy=(e.bounds[2]+e.bounds[3])/2-py,l=Math.hypot(cx,cy)||1;
  C.key=d-120*Math.max(0,(cx*Math.cos(P.a)+cy*Math.sin(P.a))/l);
  // çarpışma kayıtları (yalnız çok yakın)
  if(C.d_<150)regColl(C);else if(C.d_>260)unregColl(C);
  if(C.im)C.im.visible=t<=2;}
 // paketle gelip hiç kullanılmayan uzak karoların ham verisi bellekte kalmasın
 if(EXT.pack&&window.MAP_EXT_CHUNKS)for(const id in MAP_EXT_CHUNKS){if(CH.has(id))continue;const e=ENT.get(id);if(!e||boxDist(px,py,e.bounds)>radius()+1700)delete MAP_EXT_CHUNKS[id];}
 hiUpdate();
 lastX=px;lastY=py;lastEval=now();}
const _fr=new THREE.Frustum(),_pm=new THREE.Matrix4();
function update(dt){
 if(!active()){if(WALL.visible||acik){acik=false;syncOuter(false);}if(CH.size){for(const C of [...CH.values()])unload(C);}return;}
 if(!WALL.visible&&!BWO||BWO&&!acik){acik=true;syncOuter(true);}if(BWO){BW.kare(P.x,P.y,radius()+600);const d=BW.dis(P.x,P.y);if(typeof outer!=='undefined'){const y=d?-900:-40;if(outer.position.y!==y){outer.position.y=y;outer.updateMatrix();outer.updateMatrixWorld(true);}}}
 if(ROOFC===null||TREEC===null)return;
 fc++;
 if(fc===1||now()-lastEval>300||Math.hypot(P.x-lastX,P.y-lastY)>20)evaluate();
 // ağaç görünürlüğü: InstancedMesh kendi sınır küresine sahip olmadığından chunk kutusuyla elle kırp
 _pm.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);_fr.setFromProjectionMatrix(_pm);
 for(const C of CH.values())if(C.im)C.im.visible=C.tier<=2&&(!C.box||_fr.intersectsBox(C.box));
 DL=now()+BUDGET;
 // 1) çalışan iş
 while(now()<DL){
  if(!curJob){let best=null;for(const C of CH.values()){if(!needsWork(C))continue;if(needsRaw(C)&&!C.d)continue;if(!best||C.key<best.key)best=C;}
   if(!best)break;curJob={C:best,gen:work(best)};}
  const r=curJob.gen.next();if(r.done){const C=curJob.C;curJob=null;if(!C.dead)applyFlags(C);}}
 // 2) komut dosyası yükleme (aynı anda 1)
 for(let q=0;loadingN<(BWO&&(BW.bekle||BW.dis(P.x,P.y))?(BW.tel?2:6):1)&&q<6;q++){let best=null;for(const C of CH.values()){if(C.dead||C.loading||C.d||!needsRaw(C))continue;if(C.failAt&&now()-C.failAt<8000)continue;if(!best||C.key<best.key)best=C;}
  if(!best)break;loadScript(best);}}

/* ---------- dış API ---------- */
// Kamera ışını için yakın chunk mesh'leri
function rayMeshes(x,y,rad){const out=[];for(const C of CH.values()){if(boxDist(x,y,C.e.bounds)>rad)continue;if(C.tm)out.push(C.tm);if(C.wm)out.push(C.wm);if(C.rm)out.push(C.rm);}return out;}
function stats(){let tr=0,n=0,bl=0,tl=0,hn=0;const by=[0,0,0,0];for(const C of CH.values()){n++;tr+=(C.ttris||0)+(C.tris||0);by[C.tier]++;if(C.has.bld)bl++;if(C.has.trees)tl++;if(C.hiTex)hn++;}
 return {on:true,chunks:n,tiers:by,bld:bl,trees:tl,tris:Math.round(tr),loading:loadingN,job:!!curJob,R:radius(),hiTex:hn,hiGpuMB:+(hn*2048*2048*4*1.333/1048576).toFixed(1),hiLoadMs:Math.round(hiLoadMs),hiLoads};}
window.EXT_WORLD={on:true,update,rayMeshes,stats,active,chunks:CH,dispose(){for(const C of [...CH.values()])unload(C);}};
})();
