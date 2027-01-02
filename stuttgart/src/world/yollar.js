// Stuttgart Open World — Araba yolları: asfalt/bordür/kaldırım (SDF, arazi shader'ında), şerit çizgileri, oklar, geçitler, ray, köprüler
// Veri: assets/roads/sdf_*.png (R = yol kenarına uzaklık, G = kaldırım dış kenarı), data/ext/yol_<i>_<j>.json, data/bridges.json (tools/yol/yollar.py; © OpenStreetMap contributors)
// Kapatmak: ?noyol
(function(){
'use strict';
const Y=window.YOLLAR={on:!/[?&]noyol/.test(location.search)};if(!Y.on)return;
const EXT=window.MAP_EXT,EC=EXT.grid.cell,TL=new THREE.TextureLoader();
const none=new THREE.DataTexture(new Uint8Array([0,0,0,255]),1,1,THREE.RGBAFormat);none.needsUpdate=true;
const white=new THREE.DataTexture(new Uint8Array([128,128,128,255]),1,1,THREE.RGBAFormat);white.needsUpdate=true;
const SH={ydA:{value:white},ydM:{value:new THREE.Vector3(.216,.216,.216)},ydP:{value:white},ydPM:{value:new THREE.Vector3(.216,.216,.216)},ydWet:{value:0},ydCam:{value:camPos0()},zmT:{value:white}};
TL.load('assets/textures/zemin_paket.jpg',t=>{t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;SH.zmT.value=t;});   // R çimen, G toprak, B çakıl parlaklığı (ambientCG, CC0; tools/zemin)
function camPos0(){return typeof camera!=='undefined'?camera.position:new THREE.Vector3();}   // r128 Lambert'e cameraPosition göndermiyor
Y._SH=SH;setTimeout(()=>{try{const mean=cv=>{const n=cv.width,d=cv.getContext('2d').getImageData(0,0,n,n).data;let r=0,g=0,b=0,c=0;for(let i=0;i<d.length;i+=20){r+=Math.pow(d[i]/255,2.2);g+=Math.pow(d[i+1]/255,2.2);b+=Math.pow(d[i+2]/255,2.2);c++;}return[r/c,g/c,b/c];};
 const a=TEX_HBF.asphalt.map;SH.ydM.value.set(...mean(a.image));SH.ydA.value=a;
 setTimeout(()=>{const g=TEX_HBF.granit.map;SH.ydPM.value.set(...mean(g.image));SH.ydP.value=g;},300);}catch(e){console.warn('yollar: doku',e);}},900);
const REG=new Set();
// Yayın paketi (tools/yol/paket.py, MAP_EXT.pack): satır başına tek JSON içinde base64 dosyalar; en çok 5 paket bellekte
const PK=new Map();Y.packBlob=function(url,id,type){let p=PK.get(url);if(!p){p=fetch(url).then(r=>{if(!r.ok)throw r.status;return r.json();});p.catch(()=>PK.delete(url));}else PK.delete(url);PK.set(url,p);if(PK.size>5)PK.delete(PK.keys().next().value);
 return p.then(j=>{const b=atob(j[id]),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new Blob([u],{type});});};
function sdfU(url,x0,y1,size,px,pk){const U={ydS:{value:none},ydB:{value:new THREE.Vector4(x0,y1,size,px)},t:null,dead:false};
 const done=t=>{if(U.dead){t.dispose();return;}t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;t.minFilter=THREE.LinearFilter;t.generateMipmaps=false;t.flipY=false;t.anisotropy=1;t.needsUpdate=true;U.t=t;U.img=t.image;U.px=px;REG.add(U);U.ydS.value=t;};
 if(pk&&EXT.pack)Y.packBlob('assets/roads/sdf_'+pk[1]+'.json',pk[0],'image/png').then(b=>createImageBitmap(b,{colorSpaceConversion:'none',premultiplyAlpha:'none'})).then(bm=>done(new THREE.Texture(bm))).catch(e=>console.warn('sdf',pk[0],e));
 else TL.load(url,done,undefined,()=>{});return U;}
Y.chunkU=e=>sdfU('assets/roads/sdf_'+e.id+'.png',e.bounds[0],e.bounds[3],EC,512,[e.id,e.pk||'r'+e.j]);
Y.freeU=U=>{U.dead=true;REG.delete(U);U.ydS.value=none;if(U.t)U.t.dispose();U.t=null;};
const PARS=`
uniform vec3 ydCam;uniform sampler2D zmT;uniform sampler2D ydS,ydA,ydP;uniform vec4 ydB;uniform vec3 ydM,ydPM;uniform float ydWet;
float ydH(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ydN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(ydH(i),ydH(i+vec2(1,0)),f.x),mix(ydH(i+vec2(0,1)),ydH(i+vec2(1,1)),f.x),f.y);}`;
const MAIN=W=>`
{float ybl=max(0.0,diffuseColor.b-max(diffuseColor.r,diffuseColor.g)*0.98);diffuseColor.rgb+=vec3(ybl*0.35,ybl*0.35,-ybl*0.65);   // gölge temizliğinden kalan mavi ton
 vec2 yp=vec2(${W}.x,-${W}.z);vec2 yu=(vec2(yp.x-ydB.x,ydB.y-yp.y)/ydB.z*(ydB.w-1.0)+0.5)/ydB.w;
 if(yu.x>0.0&&yu.x<1.0&&yu.y>0.0&&yu.y<1.0){
 vec2 sd=(texture2D(ydS,yu).rg*255.0-128.0)/31.75;
 if(sd.y>-0.5||sd.x>-0.5){
  float yd=length(${W}-cameraPosition);float aw=clamp(fwidth(sd.x),0.015,1.2);float aw2=clamp(fwidth(sd.y),0.015,1.2);
  float rd=smoothstep(-aw,aw,sd.x);float sw=smoothstep(-aw2,aw2,sd.y)*(1.0-rd);
  float nr=1.0-smoothstep(22.0,85.0,yd);float big=ydN(yp*0.07)*0.6+ydN(yp*0.31+9.0)*0.4;
  if(rd+sw>0.003){
   // asfalt: agrega + büyük lekeler + onarım yamaları + kenarda kir/olk
   vec3 a=vec3(1.0);if(nr>0.01){vec3 a1=pow(texture2D(ydA,yp/2.0).rgb,vec3(2.2)),a2=pow(texture2D(ydA,mat2(0.866,-0.5,0.5,0.866)*yp/1.7+0.31).rgb,vec3(2.2));a=mix(vec3(1.0),mix(a1,a2,smoothstep(0.3,0.7,ydN(yp*0.23)))/ydM,0.55*nr);}
   vec2 pq=yp/vec2(11.3,7.9);vec2 pi=floor(pq),pf=fract(pq);float h1=ydH(pi+3.0),h2=ydH(pi+9.0),h3=ydH(pi+17.0);vec2 pa=vec2(0.1+0.3*h2,0.1+0.3*h3),pb=pa+vec2(0.2+0.4*h3,0.15+0.35*h2);
   float pt=step(pa.x,pf.x)*step(pf.x,pb.x)*step(pa.y,pf.y)*step(pf.y,pb.y)*step(0.72,h1)*(1.0-smoothstep(60.0,160.0,yd));
   vec3 as=vec3(0.118,0.119,0.122)*(0.86+0.28*big)*a*(1.0-pt*(h2>0.5?0.16:-0.10));
   float gut=1.0-smoothstep(0.0,0.42,sd.x);as*=1.0-0.30*gut*(1.0-smoothstep(60.0,200.0,yd));
   // kaldırım: açık gri plaka, bordüre paralel derz yok (30 cm ızgara yakında)
   vec3 pv=vec3(0.262,0.248,0.228)*(0.88+0.24*big);
   if(nr>0.01){vec3 g=pow(texture2D(ydP,yp/2.4).rgb,vec3(2.2))/ydPM;pv*=mix(vec3(1.0),g,0.8*nr);}
   // bordür: 16 cm açık granit + ışık alan üst kenar, yol tarafında koyu dip
   float kb=smoothstep(-0.17-aw,-0.17+aw,sd.x)*(1.0-smoothstep(-0.01-aw*0.5,0.01+aw*0.5,sd.x))*step(-0.3,sd.y);
   float dv=smoothstep(0.0,0.03,sd.x)*(1.0-smoothstep(0.05,0.14+aw,sd.x));
   pv=mix(pv,vec3(0.42,0.405,0.38)*(0.9+0.2*ydN(yp*3.0)),kb*(1.0-smoothstep(90.0,220.0,yd)*0.6));as*=1.0-0.45*dv*(1.0-smoothstep(25.0,90.0,yd));
   float wet=ydWet;if(wet>0.001){float pud=smoothstep(0.58,0.68,ydN(yp*0.35+3.0)*0.6+ydN(yp*1.3)*0.4);as*=1.0-wet*(0.30+0.28*pud);pv*=1.0-wet*0.28;}
   diffuseColor.rgb=mix(diffuseColor.rgb,mix(pv,as,rd),rd+sw*0.94);
  }}}}`;
// Yol dışı zemin (ext karoları): sdf B kanalındaki sınıfa göre gerçek doku; uçak fotoğrafı yalnız geniş alan tonu ve uzak renk verir. Kapatmak: ?nozemin
const ZEM=/[?&]nozemin/.test(location.search)?'':`
{vec2 yp=vec2(vTrW.x,-vTrW.z);if(!(yp.x>-150.0&&yp.x<300.0&&yp.y>375.0&&yp.y<900.0)){
 float zd=length(vTrW-cameraPosition),zn=1.0-smoothstep(30.0,130.0,zd),n1=ydN(yp*0.9),n2=ydN(yp*0.11+5.0),n3=ydN(yp*0.37+21.0);
 vec2 zw=(vec2(n1,ydN(yp*0.9+31.0))-0.5)*0.9*zn;vec2 zu=(vec2(yp.x+zw.x-ydB.x,ydB.y-yp.y-zw.y)/ydB.z*(ydB.w-1.0)+0.5)/ydB.w;
 vec3 zq=texture2D(ydS,clamp(zu,0.0,1.0)).rgb;float zc=zq.b*3.0,zr=clamp(fwidth(zc),0.06,0.5);
 if(zc>0.002&&zq.r<0.56){   // yolun içi zaten asfalt: atla
 float zs=abs(normalize(cross(dFdx(vTrW),dFdy(vTrW))).y);
 float gr=smoothstep(2.5-zr,2.5+zr,zc),pvw=smoothstep(1.5-zr,1.5+zr,zc)*(1.0-gr),ki=1.0-smoothstep(0.5-zr,0.5+zr,zc),zh=1.0-smoothstep(0.52,0.62,zs);gr=max(gr,(1.0-smoothstep(0.80,0.90,zs))*(1.0-zh));pvw*=1.0-gr;ki*=1.0-gr;float asw=max(0.0,1.0-gr-pvw-ki);   // dik yer: çimenli şev, çok dik: beton duvar
 vec3 t1=texture2D(zmT,yp/1.9).rgb*2.0,t2=texture2D(zmT,mat2(0.8,-0.6,0.6,0.8)*yp/3.1+0.37).rgb*2.0;vec3 tt=mix(vec3(1.0),mix(t1,t2,0.45),mix(0.25,1.0,zn));
 vec3 G=mix(vec3(0.054,0.073,0.025),vec3(0.105,0.120,0.048),clamp(n2*0.75+n3*0.35,0.0,1.0))*tt.r;
 G=mix(G,vec3(0.105,0.090,0.052)*tt.g,smoothstep(0.62,0.86,n3*0.6+n2*0.45)*0.7);
 vec3 A=vec3(0.150,0.149,0.146)*(0.84+0.30*n2);A*=mix(vec3(1.0),pow(texture2D(ydA,yp/1.8).rgb,vec3(2.2))/ydM,0.5*zn);
 vec3 T=vec3(0.255,0.242,0.224)*(0.88+0.22*n2);T*=mix(vec3(1.0),pow(texture2D(ydP,yp/2.4).rgb,vec3(2.2))/ydPM,0.8*zn);
 vec3 K=vec3(0.27,0.25,0.225)*tt.b*(0.85+0.3*n3);
 vec3 Z=G*gr+T*pvw+A*asw+K*ki;Z=mix(Z,vec3(0.225,0.215,0.198)*(0.85+0.25*n3),zh);
 #ifdef USE_MAP
 vec3 fo=mapTexelToLinear(texture2D(map,vUv,4.5)).rgb;float fl=dot(fo,vec3(0.2126,0.7152,0.0722));Z*=clamp(0.72+fl*1.9,0.78,1.25);
 #endif
 if(ydWet>0.001)Z*=1.0-ydWet*mix(0.30,0.16,gr);
 diffuseColor.rgb=mix(diffuseColor.rgb,Z,mix(0.96,0.45,smoothstep(120.0,480.0,zd)));
 }}}`;
// yolun içi mi (yayalar için): SDF'nin CPU kopyası, ilk soruda okunur
Y.inRoad=function(x,y){for(const U of REG){const b=U.ydB.value,u=(x-b.x)/b.z,v=(b.y-y)/b.z;if(u<0||u>1||v<0||v>1)continue;
 if(!U.cpu){const c=document.createElement('canvas');c.width=c.height=U.px;const g=c.getContext('2d');g.drawImage(U.img,0,0);const d=g.getImageData(0,0,U.px,U.px).data;U.cpu=new Uint8Array(U.px*U.px);for(let i=0;i<U.cpu.length;i++)U.cpu[i]=d[i*4];}
 return U.cpu[Math.round(v*(U.px-1))*U.px+Math.round(u*(U.px-1))]>134;}return false;};
Y.patch=function(sh,U,W){W=W||'vTrW';Object.assign(sh.uniforms,SH,{ydS:U.ydS,ydB:U.ydB});if(window.NIGHT&&NIGHT.U&&NIGHT.U.ntWet)sh.uniforms.ydWet=NIGHT.U.ntWet;
 sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>'+PARS).replace('#include <alphamap_fragment>',(W==='vTrW'?ZEM:'')+MAIN(W)+'\n#include <alphamap_fragment>').replace(/cameraPosition/g,'ydCam');};
Y.patchCore=function(mat){const U=sdfU('assets/roads/sdf_core.png',X0,Y1,X1-X0,1024),prev=mat.onBeforeCompile;mat.onBeforeCompile=function(sh,r){if(prev)prev.call(this,sh,r);Y.patch(sh,U,'vGdW');};
 const pk=mat.customProgramCacheKey?mat.customProgramCacheKey.bind(mat):()=>'';mat.customProgramCacheKey=()=>pk()+'|yolcore1';};

/* ---------- veri ---------- */
// Fotoğraftan ölçülmüş işaretler (tools/yol/serit): eski anahtarları değiştirir, n k h t ekler. Kapatmak: ?noserit
let YALL=null,SER=null,HARF={};const SERIT=!/[?&]noserit/.test(location.search);
Y.seritIc=(x,y)=>SERIT&&(window.SERIT_ALAN||[]).some(q=>{const X=x-q[0],Y_=y-q[1],c=Math.cos(q[2]),s=Math.sin(q[2]);return Math.abs(X*c+Y_*s)<q[3]&&Math.abs(-X*s+Y_*c)<q[4];});
const serit=()=>SER||(SER=SERIT?fetch('data/serit.json').then(r=>r.ok?r.json():{}).then(j=>{HARF=j._harf||{};return j;}).catch(()=>({})):Promise.resolve({}));
const DAT=new Map();   // id -> {d,cut}
const coreIds=['3_3','4_3','3_4','4_4'];
const ENT=new Map();for(const e of EXT.chunks)if(!e.lite||e.yol)ENT.set(e.id,e.bounds);const YPK=new Map();for(const e of EXT.chunks)if(e.dis&&e.yol)YPK.set(e.id,e.pk);const YPD=new Map();
for(const id of coreIds){const [i,j]=id.split('_').map(Number),x0=X0+(i-3)*EC,y1=Y1-(j-3)*EC;ENT.set(id,[x0,x0+EC,y1-EC,y1]);}
function get(id){let o=DAT.get(id);if(o)return o;o={d:null,cut:null};DAT.set(id,o);if(!ENT.has(id))return o;
 (EXT.pack&&YPK.has(id)?(u=>{let p=YPD.get(u);if(!p)YPD.set(u,p=fetch(u).then(r=>r.json()));return p;})('data/ext/yol_'+YPK.get(id)+'.json').then(a=>a[id]):EXT.pack?(YALL||(YALL=fetch('data/yol.json').then(r=>r.json()))).then(a=>a[id]):fetch('data/ext/yol_'+id+'.json').then(r=>r.ok?r.json():null)).then(j=>serit().then(S=>S[id]?Object.assign({},j,S[id]):j)).then(j=>{o.d=j||{};if(j&&j.tx)o.cut=new Set(j.tx);}).catch(()=>{o.d={};});return o;}
Y.treeCut=id=>get(id).cut;

/* ---------- köprüler ---------- */
let BR=null;const BG=new Map(),BC=6;
Y.deckH=function(x,y,zr){const l=BG.get(Math.floor(x/BC)+','+Math.floor(y/BC));if(!l)return null;let b=null;
 for(const t of l){const d=(t[4]-t[7])*(t[0]-t[6])+(t[6]-t[3])*(t[1]-t[7]);if(Math.abs(d)<1e-9)continue;const u=((t[4]-t[7])*(x-t[6])+(t[6]-t[3])*(y-t[7]))/d,v=((t[7]-t[1])*(x-t[6])+(t[0]-t[6])*(y-t[7]))/d,w=1-u-v;if(u<-.02||v<-.02||w<-.02)continue;const z=u*t[2]+v*t[5]+w*t[8];if((zr==null||z<zr+1.5)&&(b===null||z>b))b=z;}return b;};
const koprEkle=(j,KS)=>{for(const T of j.top)for(let i=0;i<T.length;i+=9){const t=T.slice(i,i+9);for(let gx=Math.floor(Math.min(t[0],t[3],t[6])/BC);gx<=Math.floor(Math.max(t[0],t[3],t[6])/BC);gx++)for(let gy=Math.floor(Math.min(t[1],t[4],t[7])/BC);gy<=Math.floor(Math.max(t[1],t[4],t[7])/BC);gy++){const k=gx+','+gy;let l=BG.get(k);if(!l)BG.set(k,l=[]);l.push(t);if(KS){t.dis=KS;KS.add(k);}}}};
fetch('data/bridges.json').then(r=>r.json()).then(j=>{koprEkle(j);BR=j;buildBridges(j);}).catch(e=>console.warn('bridges.json',e));
// dış mahalle köprüleri: 4×4 karoluk paketler, yaklaşınca yüklenir, uzaklaşınca bırakılır
const KP=new Map();if(EXT.kopru)setInterval(()=>{if(typeof P==='undefined'||!__settings.ext)return;for(const [pk,x0,x1,y0,y1] of EXT.kopru){const d=Math.hypot(Math.max(x0-P.x,0,P.x-x1),Math.max(y0-P.y,0,P.y-y1)),o=KP.get(pk);
  if(d<900&&!o){const q={m:[],ks:new Set()};KP.set(pk,q);fetch('data/ext/kopru_'+pk+'.json').then(r=>r.json()).then(j=>{if(KP.get(pk)!==q)return;koprEkle(j,q.ks);q.m=buildBridges(j,true);}).catch(()=>KP.delete(pk));}
  else if(d>1500&&o){KP.delete(pk);koprAl(o);}}},700);
function koprAl(o){for(const m of o.m){scene.remove(m);m.geometry.dispose();}for(const k of o.ks){const l=BG.get(k);if(!l)continue;const n=l.filter(t=>t.dis!==o.ks);if(n.length)BG.set(k,n);else BG.delete(k);}}
Y.koprAl=koprAl;Y.koprKoy=j=>{const q={m:[],ks:new Set()};koprEkle(j,q.ks);q.m=buildBridges(j,true);return q;};   // BW akışı (src/bw)
const KM={};
function buildBridges(BR,dis){const ms=[];
 const mk=(P,N,C,U,m,key)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));if(C)g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));if(U)g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));m.customProgramCacheKey=()=>key;if(dis){if(KM[key])m=KM[key];else KM[key]=m;}const o=new THREE.Mesh(g,m);ms.push(o);o.name='kopruler';o.receiveShadow=true;o.frustumCulled=!!dis;o.matrixAutoUpdate=false;if(!m.userData.np){m.userData.np=1;try{NIGHT.patchMat(m);}catch(e){}}scene.add(o);return o;};
 const top=(T,uv)=>{const P=[],N=[],U=[];for(let i=0;i<T.length;i+=3){P.push(T[i],T[i+2],-T[i+1]);N.push(0,1,0);U.push(T[i]/uv,T[i+1]/uv);}return[P,N,U];};
 const mA=new THREE.MeshLambertMaterial({color:new THREE.Color(1.22,1.24,1.26)}),mW=new THREE.MeshLambertMaterial({color:new THREE.Color(.8,.78,.75)});
 setTimeout(()=>{try{mA.map=TEX_HBF.asphalt.map;mA.needsUpdate=true;mW.map=TEX_HBF.granit.map;mW.needsUpdate=true;}catch(e){}},1500);
 {const [P,N,U]=top(BR.top[0],2);if(P.length)mk(P,N,null,U,mA,'yolkoprA');}{const [P,N,U]=top(BR.top[1],2.4);if(P.length)mk(P,N,null,U,mW,'yolkoprW');}{const [P,N]=top(BR.top[2],2);if(P.length)mk(P,N,null,null,new THREE.MeshLambertMaterial({color:0x6f6a64}),'yolkoprG');}
 const P=[],C=[],N=[],BE=[.60,.585,.56],BD=[.42,.41,.40],ST=[.30,.33,.33];
 const q=(a,b,c,d,n,k)=>{for(const v of [a,b,c,a,c,d]){P.push(v[0],v[2],-v[1]);N.push(n[0],n[2],-n[1]);C.push(k[0],k[1],k[2]);}};
 for(const R of BR.edge)for(let i=0;i+5<R.length;i+=3){const a=[R[i],R[i+1],R[i+2]],b=[R[i+3],R[i+4],R[i+5]],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy);if(L<.02)continue;q([a[0],a[1],a[2]-1.1],[b[0],b[1],b[2]-1.1],[b[0],b[1],b[2]+.06],[a[0],a[1],a[2]+.06],[dy/L,-dx/L,0],BE);}
 for(const T of BR.top)for(let i=0;i<T.length;i+=3){P.push(T[i],T[i+2]-1.1,-T[i+1]);N.push(0,-1,0);C.push(...BD);}
 for(const R of BR.rails)for(let i=0;i+5<R.length;i+=3){const a=[R[i],R[i+1],R[i+2]],b=[R[i+3],R[i+4],R[i+5]],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy);if(L<.05)continue;const nn=[dy/L,-dx/L,.35];
  const bar=(z,w)=>{q([a[0],a[1],a[2]+z],[b[0],b[1],b[2]+z],[b[0],b[1],b[2]+z+w],[a[0],a[1],a[2]+z+w],nn,ST);};bar(1.0,.08);bar(.68,.03);bar(.4,.03);bar(0,.22);
  const m=Math.max(1,Math.round(L/2));for(let k=0;k<m;k++){const t=k/m,x=a[0]+dx*t,y=a[1]+dy*t,z=a[2]+(b[2]-a[2])*t,ux=dx/L*.035,uy=dy/L*.035;q([x-ux,y-uy,z],[x+ux,y+uy,z],[x+ux,y+uy,z+1.02],[x-ux,y-uy,z+1.02],nn,ST);}}
 const bm=mk(P,N,C,null,new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}),'yolkopr1');if(!dis)Y.bridgeMesh=bm;P.length=C.length=N.length=0;return ms;}

/* ---------- işaret mesh'i ---------- */
const U2={hsPx:{value:.001}};
const mat=new THREE.MeshLambertMaterial({color:0xffffff,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4});
mat.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U2);
 sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 aOff;uniform float hsPx;varying float vHsA;varying float vHsK;varying vec2 vHsW;')
  .replace('#include <begin_vertex>','#include <begin_vertex>\n{float kk=aOff.y;vec3 of=vec3(aOff.x,0.0,aOff.z);float hd=-(modelViewMatrix*vec4(position,1.0)).z;float hw=length(of);float k=hw>0.0?max(1.0,hd*hsPx*0.8/hw):1.0;transformed+=of*k;vHsK=kk;vHsA=(1.0/k)*(1.0-smoothstep(150.0,270.0,hd));vHsW=transformed.xz;}');
 sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying float vHsA;varying float vHsK;varying vec2 vHsW;\nfloat hsH(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}\nfloat hsN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hsH(i),hsH(i+vec2(1,0)),f.x),mix(hsH(i+vec2(0,1)),hsH(i+vec2(1,1)),f.x),f.y);}')
  .replace('#include <color_fragment>','#include <color_fragment>\n{float n=hsN(vHsW*9.0)*0.5+hsN(vHsW*1.4)*0.5;vec3 wh=vec3(0.55,0.55,0.50)*(0.86+0.28*n),st=vec3(0.20,0.20,0.205)*(0.8+0.4*n);diffuseColor.rgb=mix(wh,st,vHsK);diffuseColor.a*=clamp(vHsA*mix(0.74+0.5*smoothstep(0.15,0.6,n),1.0,vHsK),0.0,0.97);}');};
mat.customProgramCacheKey=()=>'yolisaret1';
const szV=new THREE.Vector2();
const MESH=new Map();let job=null;
const DASH={l:[3,6],c:[3,3],f:[.5,.25]},WID={l:.12,c:.12,m:.13,e:.22,s:.5,f:.12,r:.07};
function surfOf(id){
 if(coreIds.includes(id)){const nx=TX,ny=TY,sx=(X1-X0)/(nx-1),sy=(Y1-Y0)/(ny-1);return{step:1,f:(x,y)=>tri((x-X0)/sx,(Y1-y)/sy,nx,ny,(c,r)=>TH[r*nx+c])};}
 const C=EXT_WORLD.chunks&&EXT_WORLD.chunks.get(id);if(!C||!C.tm||!C.has.step||C.has.step>4)return null;const n=200/C.has.step+1,p=C.tm.geometry.attributes.position,b=C.e.bounds,cell=EC/(n-1);
 return{step:C.has.step,f:(x,y)=>tri((x-b[0])/cell,(b[3]-y)/cell,n,n,(c,r)=>p.getY(r*n+c))};}
function tri(fx,fy,nx,ny,h){fx=fx<0?0:fx>nx-1.0001?nx-1.0001:fx;fy=fy<0?0:fy>ny-1.0001?ny-1.0001:fy;const c=fx|0,r=fy|0,u=fx-c,v=fy-r,a=h(c,r),b=h(c+1,r),d=h(c,r+1),e=h(c+1,r+1);return u+v<=1?a+(b-a)*u+(d-a)*v:e+(d-e)*(1-u)+(b-e)*(1-v);}
function* build(id,d,S){
 const P=[],N=[],O=[];let cnt=0,br=0,K=0;const H=(x,y)=>{if(br){const z=Y.deckH(x,y,null);if(z!==null)return z+.035;}if(window.YOL_ZEMIN){const z=YOL_ZEMIN.rampaH(x,y);if(z!==null)return z+.03;}return S.f(x,y)+(YENI&&CP0(x,y)?.045:.02);};
 let YENI=false;const CP0=typeof CHARLOTTENPLATZ!=='undefined'&&CHARLOTTENPLATZ.inRoad?(x,y)=>x>15&&x<270&&y>-345&&y<-60&&CHARLOTTENPLATZ.inRoad(x,y):()=>false,CP=(x,y)=>!YENI&&CP0(x,y);   // orada kendi çizgileri var; ölçülmüş paftada yenisi geçerli
 const CB=typeof CHARLOTTENPLATZ!=='undefined'&&CHARLOTTENPLATZ.acik?CHARLOTTENPLATZ.acik:()=>false;   // B14 çukuru: kendi kotu ve çizgileri var
 const V=(x,y,ox,oy)=>{P.push(x,H(x,y),-y);N.push(0,1,0);O.push(ox,K,-oy);};
 const seg=(x0,y0,x1,y1,w)=>{const L=Math.hypot(x1-x0,y1-y0);if(L<.01||window.ZPLAN&&(ZPLAN.cizgisiz(x0,y0)||ZPLAN.cizgisiz(x1,y1))||CP(x0,y0)||CP(x1,y1)||YENI&&(CB(x0,y0)||CB(x1,y1)))return;const n=Math.ceil(L/2),ox=(y1-y0)/L*w/2,oy=-(x1-x0)/L*w/2;
  for(let i=0;i<n;i++){const ax=x0+(x1-x0)*i/n,ay=y0+(y1-y0)*i/n,bx=x0+(x1-x0)*(i+1)/n,by=y0+(y1-y0)*(i+1)/n;V(ax,ay,-ox,-oy);V(ax,ay,ox,oy);V(bx,by,ox,oy);V(ax,ay,-ox,-oy);V(bx,by,ox,oy);V(bx,by,-ox,-oy);cnt++;}};
 const T3=(a,b,c)=>{if(CP(a[0],a[1])||window.ZPLAN&&ZPLAN.cizgisiz(a[0],a[1]))return;for(const p of [a,b,c])V(p[0],p[1],0,0);};
 for(const k of ['l','c','m','e','s','f','r'])for(const L of d[k]||[]){br=L[0];K=k==='r'?1:0;const w=WID[k],ds=DASH[k];let ph=0;
  for(let i=1;i+3<L.length;i+=2){const ax=L[i],ay=L[i+1],bx=L[i+2],by=L[i+3],l=Math.hypot(bx-ax,by-ay);if(l<.01)continue;
   if(!ds){seg(ax,ay,bx,by,w);}
   else{const per=ds[0]+ds[1];let q=0;while(q<l-1e-3){const m=ph%per,on=m<ds[0],s=Math.max(.001,Math.min(l-q,(on?ds[0]:per)-m));if(on&&s>.02)seg(ax+(bx-ax)*q/l,ay+(by-ay)*q/l,ax+(bx-ax)*(q+s)/l,ay+(by-ay)*(q+s)/l,w);q+=s;ph+=s;}}
   if(cnt>300){cnt=0;yield;}}}
 K=0;
 for(const z of d.z||[]){br=z[4];const h=z[2]*Math.PI/180,c=Math.cos(h),s=Math.sin(h);for(let o=-z[3]/2+.35;o<z[3]/2-.1;o+=1){const x=z[0]+s*o,y=z[1]-c*o;seg(x-c*2,y-s*2,x+c*2,y+s*2,.5);}}
 yield;
 for(const a of d.a||[]){br=a[4];const h=a[2]*Math.PI/180,c=Math.cos(h),s=Math.sin(h),F=(x,y)=>[a[0]+s*x+c*y,a[1]-c*x+s*y],ln=(p,q,w)=>{const u=F(...p),v=F(...q);seg(u[0],u[1],v[0],v[1],w);},k=a[3];
  ln([0,-2.4],[0,k.includes('g')?.9:.5],.16);if(k.includes('g'))T3(F(-.36,.8),F(.36,.8),F(0,2.4));
  for(const [ch,m] of [['l',-1],['r',1]])if(k.includes(ch)){const y0=k.includes('g')?-1.1:0;ln([0,y0],[m*.5,y0+.8],.18);const t=[F(m*.2,y0+1.1),F(m*.72,y0+.45),F(m*1.05,y0+1.4)];m<0?T3(t[1],t[0],t[2]):T3(t[0],t[1],t[2]);}}
 yield;YENI=true;K=0;
 for(const L of d.n||[]){br=L[0];const w=L[1],on=L[2],per=on+L[3];let ph=L[4];
  for(let i=5;i+3<L.length;i+=2){const ax=L[i],ay=L[i+1],bx=L[i+2],by=L[i+3],l=Math.hypot(bx-ax,by-ay);if(l<.01)continue;
   if(!on)seg(ax,ay,bx,by,w);else{let q=0;while(q<l-1e-3){const m=ph%per,o=m<on-1e-4,s=Math.max(.001,Math.min(l-q,(o?on:per)-m));if(o&&s>.02)seg(ax+(bx-ax)*q/l,ay+(by-ay)*q/l,ax+(bx-ax)*(q+s)/l,ay+(by-ay)*(q+s)/l,w);q+=s;ph+=s;}}
   if(cnt>300){cnt=0;yield;}}}
 yield;
 // 5 m'lik düz/dönüş okları (RMS): sap 15 cm, uç 60 cm
 for(const a of d.k||[]){br=a[4];const h=a[2]*Math.PI/180,c=Math.cos(h),s=Math.sin(h),F=(x,y)=>[a[0]+s*x+c*y,a[1]-c*x+s*y],Q=(...p)=>{for(let i=2;i<p.length;i++)T3(F(...p[0]),F(...p[i-1]),F(...p[i]));},k=a[3],g=k.includes('g');
  Q([-.075,-2.5],[.075,-2.5],[.075,g?.55:.75],[-.075,g?.55:.75]);if(g)Q([-.3,.55],[.3,.55],[0,2.5]);
  for(const [ch,m] of [['l',-1],['r',1]])if(k.includes(ch)){if(g){Q([m*.075,-1.3],[m*.4,-.75],[m*.4,-.45],[m*.075,-.95]);Q([m*.4,-1.15],[m*.95,-.55],[m*.4,.05]);}else{Q([-m*.075,.75],[m*.075,.6],[m*.35,1.15],[m*.35,1.45]);Q([m*.35,.75],[m*.95,1.35],[m*.35,1.95]);}}}
 yield;br=0;
 // tarama alanları: fotoğraftaki şekil; uzun üçgenler araziye otursun diye 3 m'ye bölünür
 const TB=(a,b,c,n)=>{const l=[[a,b,c],[b,c,a],[c,a,b]].map(q=>[Math.hypot(q[0][0]-q[1][0],q[0][1]-q[1][1]),q]).sort((p,q)=>q[0]-p[0])[0];if(l[0]>3&&n<9){const [p,q,r]=l[1],m=[(p[0]+q[0])/2,(p[1]+q[1])/2];TB(p,m,r,n+1);TB(m,q,r,n+1);}else if(!CB(a[0],a[1]))T3(a,b,c);};
 for(const g of d.h||[]){const R=g.map(r=>{const o=[];for(let i=0;i+1<r.length;i+=2)o.push(new THREE.Vector2(r[i],r[i+1]));return o;}),V2=R.flat();let F=[];try{F=THREE.ShapeUtils.triangulateShape(R[0],R.slice(1));}catch(e){continue;}for(const f of F){const p=f.map(i=>[V2[i].x,V2[i].y]);if((p[1][0]-p[0][0])*(p[2][1]-p[0][1])-(p[1][1]-p[0][1])*(p[2][0]-p[0][0])<0)p.reverse();TB(...p,0);}if((cnt+=F.length)>300){cnt=0;yield;}}
 yield;
 for(const t of d.t||[]){const h=t[3]*Math.PI/180,c=Math.cos(h),s=Math.sin(h);for(const q of HARF[t[0]]||[])seg(t[1]+s*q[0]+c*q[1],t[2]-c*q[0]+s*q[1],t[1]+s*q[2]+c*q[3],t[2]-c*q[2]+s*q[3],q[4]);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('aOff',new THREE.Float32BufferAttribute(O,3));g.computeBoundingSphere();
 const m=new THREE.Mesh(g,mat);m.renderOrder=-1;m.matrixAutoUpdate=false;m.receiveShadow=true;m.onBeforeRender=(r,s,cam)=>{r.getDrawingBufferSize(szV);U2.hsPx.value=2*Math.tan(cam.fov*Math.PI/360)/Math.max(1,szV.y);};return m;}
mat.side=THREE.DoubleSide;
try{setTimeout(()=>{try{NIGHT.patchMat(mat);}catch(e){}},0);}catch(e){}
function drop(id){const o=MESH.get(id);if(o){scene.remove(o.m);o.m.geometry.dispose();MESH.delete(id);}}
const bd=(x,y,b)=>Math.hypot(x<b[0]?b[0]-x:x>b[1]?x-b[1]:0,y<b[2]?b[2]-y:y>b[3]?y-b[3]:0);
let t0=0,wrapped=false;
function tick(){
 if(!wrapped&&typeof groundH==='function'&&typeof EXT_WORLD!=='undefined'){wrapped=true;const g0=groundH;window.groundH=function(x,y){const g=g0(x,y);if(!BR)return g;const z=typeof hero!=='undefined'?hero.position.y:null,d=Y.deckH(x,y,z===null?null:Math.max(z,g));return d!==null&&d>g?d:g;};}
 const now=performance.now();
 if(!job&&now-t0>250){t0=now;const R=typeof TOUCH!=='undefined'&&TOUCH.on?130:240,px=camera.position.x,py=-camera.position.z;let best=null,bk=1e9;
  for(const [id,b] of ENT){const d=bd(px,py,b);if(d>R+80){if(MESH.has(id))drop(id);continue;}if(d>R)continue;const o=get(id);if(!o.d||!BR)continue;const S=surfOf(id);if(!S)continue;const M0=MESH.get(id);if(M0&&M0.step===S.step)continue;if(d<bk){bk=d;best={id,S,d:o.d};}}
  if(best)job={id:best.id,step:best.S.step,g:build(best.id,best.d,best.S)};}
 if(job){const e=performance.now()+3;while(performance.now()<e){const r=job.g.next();if(r.done){drop(job.id);scene.add(r.value);MESH.set(job.id,{m:r.value,step:job.step});job=null;break;}}}}
Y.tick=tick;Y.stats=()=>({mesh:MESH.size,tri:[...MESH.values()].reduce((a,o)=>a+o.m.geometry.attributes.position.count/3,0)});
(function loop(){try{tick();}catch(e){console.error('yollar',e);job=null;}requestAnimationFrame(loop);})();
})();
