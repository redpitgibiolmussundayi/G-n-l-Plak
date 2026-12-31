/* Stuttgart Hbf (oben), Paket 1: 8 ada peronun gövdesi (gerçek çokgen), kenar taşı + Leitstreifen, çakıl yatak, 16 tampon.
   Veri: data/bahn/hbf_oben.json (tools/bahn/hbf_oben.js). Raylar: src/world/raylar.js. Kotlar: peron +1,70 · ray üstü +0,94 · yatak +0,80 (JSON).
   Foto 1341, 1355, 1616: koyu asfalt, açık beton kenar taşı, krem oluklu şerit, galvaniz çelik tampon, beyaz numara levhası.
   ANNAHME: kenar taşı 0,85 m, aradaki asfalt 0,45 m, Leitstreifen 0,35 m, tampon ölçüleri (yükseklik 1,1 m, boy 2,9 m), asfalt yamaları.
   hbf.js'ten ÖNCE yüklenir (saçak ve mobilya peron eksenini buradan alır); çizim HBF hazır olunca yapılır. */
const HBF_OBEN=window.HBF_OBEN={ready:false,D:null,tris:0,anzeigen:[]};   // anzeigen: peron göstergeleri {g:[gleis…], p:4 köşe (three)}; hbf_tafel.js çizer
(function(){
'use strict';
const O=HBF_OBEN;let sn=0,cs=1,OX=0,OY=0,E=[];
O.xy=(u,v)=>[OX+u*sn+v*cs,OY+u*cs-v*sn];O.uv=(x,y)=>[(x-OX)*sn+(y-OY)*cs,(x-OX)*cs-(y-OY)*sn];
const ara=(L,u)=>{if(u<=L[0][0])return L[0][1];for(let i=1;i<L.length;i++)if(u<=L[i][0]){const a=L[i-1],b=L[i];return a[1]+(b[1]-a[1])*(u-a[0])/(b[0]-a[0]);}return L[L.length-1][1];};
O.ara=ara;O.kenar=(k,u)=>[ara(E[k].lo,u),ara(E[k].hi,u)];                                   // peron k (0–7), u'daki iki kenar v
O.mitte=(k,u)=>{const e=O.kenar(k,u);return O.xy(u,(e[0]+e[1])/2);};
O.peron=(x,y)=>{if(!E.length)return -1;const [u,v]=O.uv(x,y);if(u<0||u>450||v<-8||v>147)return -1;for(let k=0;k<E.length;k++){const e=E[k];if(u<e.u0||u>e.u1)continue;if(v>=ara(e.lo,u)&&v<=ara(e.hi,u))return k;}return -1;};
fetch('data/bahn/hbf_oben.json').then(r=>r.json()).then(D=>{const a=D.uv.azimut*Math.PI/180;sn=Math.sin(a);cs=Math.cos(a);OX=D.uv.x;OY=D.uv.y;
 E=D.perone.map(p=>{const q=p.p,u1=Math.max(...q.map(a=>a[0])),i=q.findIndex(a=>a[0]>u1-.6),lo=q.slice(0,i+1),hi=q.slice(i+1).reverse();   // önce küçük v kenarı, uçtan dönüş büyük v kenarı
  if(lo[0][0]>hi[hi.length-1][0])throw Error('peron yönü');return {lo,hi,u0:Math.max(lo[0][0],hi[0][0]),u1:Math.min(lo[lo.length-1][0],hi[hi.length-1][0])};});
 O.D=D;O.ready=true;}).catch(e=>{console.error('Hbf oben',e);O.ready=true;});

let tohum=11;const rnd=()=>(tohum=tohum*16807%2147483647)/2147483647;
const tuval=(w,h,ciz,ws,wt)=>{const c=document.createElement('canvas');c.width=w;c.height=h;ciz(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.wrapS=ws;t.wrapT=wt;t.anisotropy=8;t.encoding=THREE.sRGBEncoding;return t;};
const kum=(g,n,x,y,w,h,a,b,r)=>{for(let i=0;i<n;i++){const v=a+rnd()*(b-a)|0;g.fillStyle='rgba('+v+','+v+','+(v-2)+',.5)';g.fillRect(x+rnd()*w,y+rnd()*h,r||1.5,r||1.5);}};
function asfalt(g,w,h){g.fillStyle='#625f5b';g.fillRect(0,0,w,h);
 for(let i=0;i<5;i++){const v=80+rnd()*30|0;g.fillStyle='rgba('+v+','+(v-2)+','+(v-6)+',.5)';g.fillRect(rnd()*w*.7,rnd()*h*.7,60+rnd()*110,50+rnd()*150);}
 kum(g,14000,0,0,w,h,66,136);g.strokeStyle='rgba(28,27,26,.55)';g.lineWidth=1.3;for(let i=0;i<4;i++){let x=60+rnd()*390,y=40+rnd()*300;g.beginPath();g.moveTo(x,y);for(let k=0;k<7;k++){x+=(rnd()-.5)*26;y+=rnd()*22;g.lineTo(x,y);}g.stroke();}}
// enine kesit 0…1,65 m: kenar taşı 0,85 · asfalt 0,45 · oluklu şerit 0,35; boyuna 2 m
function kenarT(g,w,h){const m=w/1.65,t=.85*m,s=1.3*m;g.fillStyle='#625f5b';g.fillRect(0,0,w,h);kum(g,2600,0,0,w,h,66,136);
 g.fillStyle='#a7a4a1';g.fillRect(0,0,t,h);kum(g,3600,0,0,t,h,130,190);g.fillStyle='rgba(60,58,55,.8)';for(const y of [0,h/2])g.fillRect(0,y,t,2);g.fillRect(t-1.5,0,2.5,h);
 g.fillStyle='#c4bda9';g.fillRect(s,0,w-s,h);g.fillStyle='rgba(118,111,96,.8)';for(let i=0;i<7;i++)g.fillRect(s+(i+.6)*(w-s)/7,0,2.2,h);g.fillStyle='rgba(90,85,75,.6)';for(let i=0;i<7;i++)g.fillRect(s,i*h/7,w-s,1.2);}
function cakil(g,w,h){g.fillStyle='#55504a';g.fillRect(0,0,w,h);for(let i=0;i<9500;i++){const v=58+rnd()*82;g.fillStyle='rgb('+(v|0)+','+(v*.94|0)+','+(v*.87|0)+')';const r=1.6+rnd()*2.6;g.beginPath();g.ellipse(rnd()*w,rnd()*h,r*1.25,r,rnd()*3,0,7);g.fill();}}
function nummern(g,w,h){g.fillStyle='#e6e7e5';g.fillRect(0,0,w,h);g.fillStyle='#14161a';g.font='bold 44px Arial,Helvetica,sans-serif';g.textAlign='center';g.textBaseline='middle';for(let n=0;n<16;n++)g.fillText(n+1,(n%4+.5)*w/4,((n>>2)+.54)*h/4);}

const Y=()=>({P:[],N:[],U:[],I:[]});
function yuz(A,p,n,uv){const o=A.P.length/3;for(const q of p){A.P.push(q[0],q[2],-q[1]);A.N.push(n[0],n[2],-n[1]);}A.U.push(...uv);
 const a=p[0],b=p[1],c=p[2],x=(b[1]-a[1])*(c[2]-a[2])-(b[2]-a[2])*(c[1]-a[1]),y=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]),z=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]),t=x*n[0]+y*n[1]+z*n[2]>0;
 A.I.push(...(t?[o,o+1,o+2,o,o+2,o+3]:[o,o+2,o+1,o,o+3,o+2]));}
function mesh(A,m,ad){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(A.P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(A.N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(A.U,2));g.setIndex(A.I);
 const o=new THREE.Mesh(g,m);o.name=ad;o.receiveShadow=true;o.matrixAutoUpdate=false;scene.add(o);O.tris+=A.I.length/3;return o;}
O.yuz=yuz;O.Y=Y;O.mesh=mesh;O.tuval=tuval;O.kum=kum;O.rnd=rnd;
const mat=O.mat=(ad,o)=>{const m=new THREE.MeshStandardMaterial(Object.assign({roughness:.94,metalness:0},o));m.customProgramCacheKey=()=>'hbfoben-'+ad;if(typeof NIGHT!=='undefined'&&NIGHT.patchMat)NIGHT.patchMat(m);return m;};

function bauen(){const D=O.D,PT=D.kot.peron,SO=D.kot.ray,ZB=D.kot.yatak-.1,R=THREE.RepeatWrapping,C=THREE.ClampToEdgeWrapping,UP=[0,0,1];
 const V=(u,v,z)=>{const p=O.xy(u,v);return [p[0],p[1],z];},yn=(du,dv)=>{const l=Math.hypot(du,dv)||1;return [(du*sn+dv*cs)/l,(du*cs-dv*sn)/l,0];};
 const A=Y(),K=Y(),B=Y();
 E.forEach((e,k)=>{const us=[...new Set([...e.lo,...e.hi].map(p=>Math.max(e.u0,Math.min(e.u1,p[0]))))].sort((a,b)=>a-b).filter((u,i,L)=>!i||u-L[i-1]>.05);
  for(let i=1;i<us.length;i++){const a=us[i-1],b=us[i],p=O.kenar(k,a),q=O.kenar(k,b);
   yuz(A,[V(a,p[0],PT),V(b,q[0],PT),V(b,q[1],PT),V(a,p[1],PT)],UP,[a/8,p[0]/8,b/8,q[0]/8,b/8,q[1]/8,a/8,p[1]/8]);
   for(const s of [0,1]){const sg=s?-1:1,n=yn(sg*(q[s]-p[s]),-sg*(b-a)),w=x=>Math.max(0,Math.min(1.65,(x[1]-x[0])/2-.35)),wa=w(p),wb=w(q);   // uçta daralan peronda şerit daralır, üst üste binmez
    yuz(K,[V(a,p[s],PT-1.2),V(b,q[s],PT-1.2),V(b,q[s],PT),V(a,p[s],PT)],n,[.42,a/2,.42,b/2,.02,b/2,.02,a/2]);
    if(wa>.3||wb>.3)yuz(K,[V(a,p[s],PT+.006),V(b,q[s],PT+.006),V(b,q[s]+sg*wb,PT+.006),V(a,p[s]+sg*wa,PT+.006)],UP,[0,a/2,0,b/2,wb/1.65,b/2,wa/1.65,a/2]);}}
  for(const [u,s] of [[e.u0,-1],[e.u1,1]]){const p=O.kenar(k,u);yuz(K,[V(u,p[0],PT-1.2),V(u,p[1],PT-1.2),V(u,p[1],PT),V(u,p[0],PT)],yn(s,0),[.42,p[0]/2,.42,p[1]/2,.02,p[1]/2,.02,p[0]/2]);}});
 // salon altındaki yatak: hava fotoğrafında çatı göründüğü için zemin dokusu orada kullanılamaz (u 0,8…136)
 for(let u=.8;u<136;u+=33.8)yuz(B,[V(u,-10.5,ZB),V(u+33.8,-10.5,ZB),V(u+33.8,149.5,ZB),V(u,149.5,ZB)],UP,[u/3,-3.5,(u+33.8)/3,-3.5,(u+33.8)/3,49.83,u/3,49.83]);
 // LoD2 "Hauptbahnhof" + "1/1" (u 80–160) peron 15/16 ve Gleis 16'nın üstüne kapalı kutu koyuyordu: hbf.js gizler, burada yalnız ray dışındaki kısmı durur (yükseklik LoD2, cephe sade: ANNAHME)
 {const z0=-6,z1=6,a=80,b=160,p=148.2,q=156.9,t=(l,h)=>[.05,0,.05,l/2,.4,l/2,.4,0];yuz(K,[V(a,p,z0),V(b,p,z0),V(b,p,z1),V(a,p,z1)],yn(0,-1),t(b-a));yuz(K,[V(a,q,z0),V(b,q,z0),V(b,q,z1),V(a,q,z1)],yn(0,1),t(b-a));
  yuz(K,[V(a,p,z0),V(a,q,z0),V(a,q,z1),V(a,p,z1)],yn(-1,0),t(q-p));yuz(K,[V(b,p,z0),V(b,q,z0),V(b,q,z1),V(b,p,z1)],yn(1,0),t(q-p));yuz(K,[V(a,p,z1),V(b,p,z1),V(b,q,z1),V(a,q,z1)],UP,t(b-a));}
 O.meshes=[mesh(A,mat('asfalt',{map:tuval(512,512,asfalt,R,R)}),'hbf-oben-asfalt'),mesh(K,mat('kenar',{map:tuval(256,256,kenarT,C,R),polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}),'hbf-oben-kenar'),mesh(B,mat('yatak',{map:tuval(256,256,cakil,R,R)}),'hbf-oben-yatak')];
 // tampon (Bremsprellbock): yerel x = u yönü (trene doğru), y = yukarı (0 = ray üstü), z = v yönü
 const L=[],box=(x0,x1,y0,y1,z0,z1)=>{const g=new THREE.BoxBufferGeometry(x1-x0,y1-y0,z1-z0);g.translate((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);L.push([g,[.62,.65,.67]]);return L[L.length-1];},
  egik=(x0,y0,x1,y1,z,t)=>{const l=Math.hypot(x1-x0,y1-y0),g=new THREE.BoxBufferGeometry(l,t,t);g.rotateZ(Math.atan2(y1-y0,x1-x0));g.translate((x0+x1)/2,(y0+y1)/2,z);L.push([g,[.56,.59,.61]]);};
 for(const z of [-.7535,.7535]){box(-2.7,.2,.0,.13,z-.1,z+.1);box(-.18,.06,.1,.8,z-.09,z+.09);egik(-2.2,.12,-.1,.86,z,.15);box(-1.35,-1.2,.1,.44,z-.06,z+.06);box(-2.75,-2.45,-.02,.22,z-.16,z+.16);}
 box(-.24,.1,.74,1.1,-1.18,1.18);box(-.3,.16,.7,1.14,-1.3,-1.06);box(-.3,.16,.7,1.14,1.06,1.3);box(-1.32,-1.2,.3,.44,-.75,.75);box(-2.6,-2.48,.02,.16,-.75,.75);
 box(.1,.13,.72,1.42,-.95,-.4)[1]=[.09,.1,.11];box(-.04,.0,1.1,1.62,-.7,-.66);
 const g=new THREE.BufferGeometry(),P=[],N=[],F=[],I=[];for(const [b,c] of L){const o=P.length/3,p=b.attributes.position;P.push(...p.array);N.push(...b.attributes.normal.array);for(let i=0;i<p.count;i++)F.push(...c);for(const i of b.index.array)I.push(i+o);}
 g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('color',new THREE.Float32BufferAttribute(F,3));g.setIndex(I);
 const im=new THREE.InstancedMesh(g,mat('tampon',{vertexColors:true,roughness:.55,metalness:.25}),D.prellboecke.length),T=Y(),m4=new THREE.Matrix4(),q=new THREE.Quaternion(),top=new THREE.Vector3(0,1,0),one=new THREE.Vector3(1,1,1);
 D.prellboecke.forEach((b,i)=>{const p=V(b.u,b.v,SO),d=yn(1,b.dv),e=[d[1],-d[0]];m4.compose(new THREE.Vector3(p[0],SO,-p[1]),q.setFromAxisAngle(top,Math.atan2(d[1],d[0])),one);im.setMatrixAt(i,m4);
  // beyaz numara levhası, iki yüz
  const c=(b.g-1)%4/4,r=1-((b.g-1)>>2)/4,W=(x,z,y)=>[p[0]+d[0]*x+e[0]*z,p[1]+d[1]*x+e[1]*z,SO+y];
  for(const s of [-1,1])yuz(T,[W(-.07+s*.012,s*.17,1.12),W(-.07+s*.012,-s*.17,1.12),W(-.07+s*.012,-s*.17,1.46),W(-.07+s*.012,s*.17,1.46)],[d[0]*s,d[1]*s,0],[c,r-.25,c+.25,r-.25,c+.25,r,c,r]);});
 im.name='hbf-oben-tampon';im.castShadow=im.receiveShadow=true;im.frustumCulled=false;scene.add(im);O.tris+=I.length/3*im.count;
 O.meshes.push(im,mesh(T,mat('nummer',{map:tuval(256,256,nummern,C,C),roughness:.6}),'hbf-oben-nummer'));
 // uzakta çizilmez
 const sicht=()=>{const [u,v]=O.uv(camera.position.x,-camera.position.z),d=Math.hypot(Math.max(0,-u,u-450),Math.max(0,-8-v,v-148));O.meshes.forEach((m,i)=>m.visible=d<(i>2?160:650));};sicht();setInterval(sicht,400);
 console.info('Hbf oben: 8 peron, 16 tampon ·',Math.round(O.tris),'üçgen');}
const say=setInterval(()=>{if(!O.ready||typeof HBF==='undefined'||!HBF.ready||!TEL.izin('Hbf üst',330))return;clearInterval(say);if(O.D)try{bauen();}catch(e){console.error('Hbf oben',e);}},250);
})();
