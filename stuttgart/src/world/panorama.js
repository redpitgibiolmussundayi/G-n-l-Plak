// Uzak Stuttgart manzarası (her kalitede, telefonda da): ayrıntılı karolar yüklenmemişken yerlerini sade arazi + bina gövdeleri alır.
// Veri: data/panorama.json (tools/panorama.js, LGL LoD2/DGM1). 3×3 karoluk kümeler; ayrıntılı karo gelince kümenin o parçası indeksten çıkar.
// Fernsehturm (LoD2'de sadece kutu) burada modellenir: 216,6 m; gövde ölçüleri bilinen değerler, ayrıntılar Annahme. Kapatmak: ?nopano
const PANO=(function(){
const api={on:false,cells:[]};if(!window.EXT_WORLD||!EXT_WORLD.on||/[?&]nopano/.test(location.search))return api;
const G=MAP_EXT.grid,EC=G.cell,B=MAP_EXT.bounds,ENT=new Map(MAP_EXT.chunks.map(e=>[e.id,e])),touch=()=>typeof TOUCH!=='undefined'&&TOUCH.on;
const i16=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new Int16Array(u.buffer);};
const tMat=new THREE.MeshLambertMaterial({color:0xffffff}),bMat=new THREE.MeshLambertMaterial({vertexColors:true});
bMat.onBeforeCompile=sh=>{sh.uniforms.pnNight=api.U;
 sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vPW;varying vec3 vPN;').replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvPW=(modelMatrix*vec4(transformed,1.0)).xyz;vPN=normal;');
 sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vPW;varying vec3 vPN;uniform float pnNight;float pnL=0.0;')
  // pencere ızgarası: 3 m × 3 m; piksel altına inince ortalamaya söner (titremesin)
  .replace('#include <color_fragment>',`#include <color_fragment>
 if(abs(vPN.y)<0.3){vec2 t=normalize(vec2(-vPN.z,vPN.x)+1e-5);vec2 q=vec2(dot(vPW.xz,t),vPW.y)/3.0;float fw=max(fwidth(q.x),fwidth(q.y)),k=1.0-smoothstep(0.35,1.1,fw);vec2 c=floor(q),f=fract(q);
  float w=step(0.28,f.x)*step(f.x,0.72)*step(0.25,f.y)*step(f.y,0.78);float r=fract(sin(dot(c,vec2(12.9898,78.233))+dot(floor(vPW.xz/60.0),vec2(3.1,7.7)))*43758.5453);
  diffuseColor.rgb*=mix(0.80,1.0-0.62*w,k);pnL=mix(0.10,w*step(0.62,r),max(k,0.0))*pnNight;}`)
  .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.0,0.72,0.38)*pnL*1.3;');};
bMat.extensions={derivatives:true};bMat.customProgramCacheKey=()=>'pano1';tMat.customProgramCacheKey=()=>'panoT1';api.U={value:0};
const root=new THREE.Group();root.name='panorama';scene.add(root);
let D=null;const cells=api.cells;
function BIRAK(){this.array=null;}   // dışarıda: build içindeki geçici listeleri (90 MB) hayatta tutmasın
function build(cell){   // bir küme: arazi + binalar, karo başına indeks aralıkları
 const tp=[],tu=[],ti=[],bp=[],bn=[],bc=[];cell.parts=[];
 for(const id of cell.ids){const e=ENT.get(id),d=D[id];if(!d)continue;const b0=e.bounds,T=i16(d.t),N=d.g||16,v0=tp.length/3,s0=ti.length;
  for(let r=0;r<=N;r++)for(let c=0;c<=N;c++){const x=b0[0]+c*EC/N,y=b0[3]-r*EC/N;tp.push(x,T[r*(N+1)+c]/10,-y);tu.push((x-B[0])/(B[1]-B[0]),(y-B[2])/(B[3]-B[2]));}
  for(let r=0;r<N;r++)for(let c=0;c<N;c++){const a=v0+r*(N+1)+c;ti.push(a,a+N+1,a+1,a+1,a+N+1,a+N+2);}
  const oran=TEL.on?[.6,.3,0][TEL.sev]:1,S=oran?i16(d.b):new Int16Array(0),pt={id,t0:s0,t1:ti.length,b0:bp.length/3,ends:[]};let q=0,k=0;
  while(q<S.length){let n=S[q];const g=n>100;if(g)n-=100;const z=S[q+1]/10-1.5,ev=S[q+1]/10+S[q+2]/10,top=S[q+1]/10+S[q+3]/10,c5=S[q+4]+32768,P=[];for(let i=0;i<n;i++)P.push([S[q+5+i*2]/10+b0[0],S[q+6+i*2]/10+b0[2]]);q+=5+n*2;k++;
   const rc=[(c5>>11)/31,(c5>>5&63)/63,(c5&31)/31],hs=Math.abs(Math.sin(P[0][0]*12.9+P[0][1]*7.3)*43758.5)%1,wl=.52+.24*hs,wc=[wl,wl*(.93+.03*hs),wl*(.80+.12*((hs*7)%1))];
   const tri=(a,b,c,nx,ny,nz,C)=>{for(const v of [a,b,c]){bp.push(v[0],v[2],-v[1]);bn.push(nx,ny,nz);bc.push(C[0],C[1],C[2]);}};
   const wt=g?ev:top;let s=0;if(g){const L=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);s=L(P[0],P[1])+L(P[2],P[3])<L(P[1],P[2])+L(P[3],P[0])?0:1;}
   for(let i=0;i<n;i++){const a=P[i],b=P[(i+1)%n],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=(b[1]-a[1])/l,ny=-(b[0]-a[0])/l,A0=[a[0],a[1],z],B0=[b[0],b[1],z],A1=[a[0],a[1],wt],B1=[b[0],b[1],wt];tri(A0,B0,B1,nx,0,-ny,wc);tri(A0,B1,A1,nx,0,-ny,wc);
    if(g&&(i+s)%2===0)tri(A1,B1,[(a[0]+b[0])/2,(a[1]+b[1])/2,top],nx,0,-ny,wc);}
   if(g){const Q=i=>P[(i+s)%4],m=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2,top],m0=m(Q(0),Q(1)),m1=m(Q(2),Q(3));
    for(const [u,v,mv,mu] of [[Q(1),Q(2),m1,m0],[Q(3),Q(0),m0,m1]]){const l=Math.hypot(v[0]-u[0],v[1]-u[1])||1,ox=(v[1]-u[1])/l,oy=-(v[0]-u[0])/l,w=Math.abs((mu[0]-u[0])*ox+(mu[1]-u[1])*oy)||1,H=top-ev,hl=Math.hypot(H,w),U=[u[0],u[1],ev],V=[v[0],v[1],ev];tri(U,V,mv,ox*H/hl,w/hl,-oy*H/hl,rc);tri(U,mv,mu,ox*H/hl,w/hl,-oy*H/hl,rc);}}
   else for(const t of (n===3?[[0,1,2]]:n===4?[[0,1,2],[0,2,3]]:THREE.ShapeUtils.triangulateShape(P.map(p=>new THREE.Vector2(p[0],p[1])),[])))tri([...P[t[0]],top],[...P[t[1]],top],[...P[t[2]],top],0,1,0,rc);
   if(oran<1&&k>=Math.ceil(d.n*oran)){pt.ends.push(bp.length/3);break;}
   if(k===Math.ceil(d.n*.3)||k===Math.ceil(d.n*.6)||k===d.n)pt.ends.push(bp.length/3);}
  while(pt.ends.length<3)pt.ends.push(bp.length/3);cell.parts.push(pt);}
 const tg=new THREE.BufferGeometry();tg.setAttribute('position',new THREE.Float32BufferAttribute(tp,3));tg.setAttribute('uv',new THREE.Float32BufferAttribute(tu,2));tg.setIndex(ti);tg.computeVertexNormals();cell.ti=tg.index.array.slice();
 const bg=new THREE.BufferGeometry();bg.setAttribute('position',new THREE.Float32BufferAttribute(bp,3));bg.setAttribute('normal',new THREE.Int8BufferAttribute(bn.map(v=>Math.round(v*127)),3,true));bg.setAttribute('color',new THREE.Uint8BufferAttribute(bc.map(v=>Math.round(Math.min(1,v)*255)),3,true));
 bg.setIndex(new THREE.BufferAttribute(new Uint32Array(bp.length/3),1));
 cell.tm=new THREE.Mesh(tg,tMat);cell.bm=new THREE.Mesh(bg,bMat);for(const m of [cell.tm,cell.bm]){m.geometry.computeBoundingSphere();m.matrixAutoUpdate=false;m.userData.noAO=true;m.userData.sabitGolge=true;m.layers.mask=1;root.add(m);}
 for(const g of [tg,bg])for(const k in g.attributes)g.attributes[k].onUpload(BIRAK);   // ekran kartına gidince kopyayı bırak
 for(const id of cell.ids)delete D[id];cell.key='';cell.ok=true;}
function sync(cell){   // hangi karolar sade çizilecek, uzaklığa göre kaç bina
 const dx=Math.max(cell.b[0]-P.x,0,P.x-cell.b[1]),dy=Math.max(cell.b[2]-P.y,0,P.y-cell.b[3]),d=Math.hypot(dx,dy),lv=touch()?(d>1800?0:d>900?1:2):(d>2600?1:2);
 let key=lv+'';const st=cell.parts.map(p=>{const C=EXT_WORLD.chunks.get(p.id),t=C&&C.tm?0:1,b=C&&C.has.bld?0:1;key+=t+''+b;return [t,b];});if(key===cell.key)return;cell.key=key;
 const I=cell.tm.geometry.index;let n=0;cell.parts.forEach((p,i)=>{if(st[i][0]){I.array.set(cell.ti.subarray(p.t0,p.t1),n);n+=p.t1-p.t0;}});cell.tm.geometry.setDrawRange(0,n);I.needsUpdate=true;cell.tm.visible=n>0;
 const J=cell.bm.geometry.index;let m=0;cell.parts.forEach((p,i)=>{if(st[i][1])for(let v=p.b0;v<p.ends[lv];v++)J.array[m++]=v;});cell.bm.geometry.setDrawRange(0,m);J.needsUpdate=true;cell.bm.visible=m>0;}
fetch('data/panorama.json').then(r=>r.json()).then(j=>{D=j.chunks;const M=new Map();for(const e of MAP_EXT.chunks){const k=Math.floor((e.i+1)/3)+'_'+Math.floor((e.j+7)/3);let c=M.get(k);if(!c)M.set(k,c={ids:[],b:[1e9,-1e9,1e9,-1e9]});c.ids.push(e.id);const b=e.bounds;c.b=[Math.min(c.b[0],b[0]),Math.max(c.b[1],b[1]),Math.min(c.b[2],b[2]),Math.max(c.b[3],b[3])];}
 cells.push(...M.values());api.on=true;}).catch(e=>console.warn('panorama',e));
const B_H=(B[3]-B[2])/(B[1]-B[0]);const doku=t=>{t.encoding=THREE.sRGBEncoding;t.anisotropy=Math.min(4,maxAniso);tMat.map=t;tMat.needsUpdate=true;};
if(touch()&&window.createImageBitmap){const w=TEL.on&&TEL.sev?768:1536,h=Math.round(w*B_H);
 // telefonda doku sınırı 1024: ham piksel olarak verilince sınır uygulanmaz, uzak zemin bulanık kalmaz; kopya yüklenince bırakılır
 fetch('assets/aerial/ext_overview.jpg').then(r=>r.blob()).then(b=>createImageBitmap(b,{resizeWidth:w,resizeHeight:h,imageOrientation:'flipY'})).then(b=>{const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(b,0,0);b.close&&b.close();const im=g.getImageData(0,0,w,h);c.width=c.height=1;
  const t=new THREE.DataTexture(new Uint8Array(im.data.buffer),w,h,THREE.RGBAFormat);t.canli=true;t.flipY=false;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.needsUpdate=true;t.onUpdate=()=>{t.onUpdate=null;t.image={data:null,width:w,height:h};};doku(t);}).catch(()=>loader.load('assets/aerial/ext_overview.jpg',doku));}
else loader.load('assets/aerial/ext_overview.jpg',doku);

/* ---------- Fernsehturm ---------- */
const FT={x:680,y:-2447,z:237};
(function(){const g=new THREE.Group(),con=new THREE.MeshLambertMaterial({color:0xb9b4aa}),al=new THREE.MeshLambertMaterial({color:0x8d949a}),gl=new THREE.MeshLambertMaterial({color:0x2c3a44}),rd=new THREE.MeshLambertMaterial({color:0xb5241c}),wh=new THREE.MeshLambertMaterial({color:0xe8e6e0});
 const c=(r1,r0,h,y,m,s)=>{const q=new THREE.Mesh(new THREE.CylinderGeometry(r1,r0,h,s||24),m);q.position.y=y+h/2;q.castShadow=false;g.add(q);return q;};
 {const pr=[];for(let i=0;i<=12;i++){const t=i/12;pr.push(new THREE.Vector2(2.6+2.8*Math.pow(1-t,2.2),t*136));}g.add(new THREE.Mesh(new THREE.LatheGeometry(pr,24),con));}
 c(6.4,5.2,3,135,al);[0,1,2,3].forEach(i=>{const r=6.6+i*.35;c(r,r-.2,1.1,138+i*3.2,al);c(r-.15,r-.15,2.1,139.1+i*3.2,gl);});c(7.6,7.6,.5,150.8,al);c(4.6,4.6,3,151.3,al);c(5.2,5.2,.3,154.3,al);
 for(let i=0;i<8;i++){const r=1.05-i*.1;c(r-.08,r,7.6,154.6+i*7.75,i%2?wh:rd,8);}
 // gece ışıkları: sepetin camları içeriden yanar; direkte kırmızı uçak uyarı ışıkları. Parıltılar uzakta da en az birkaç piksel kalır.
 {const cv=document.createElement('canvas');cv.width=cv.height=64;const x=cv.getContext('2d'),q=x.createRadialGradient(32,32,0,32,32,32);q.addColorStop(0,'rgba(255,255,255,1)');q.addColorStop(.22,'rgba(255,255,255,.75)');q.addColorStop(.5,'rgba(255,255,255,.18)');q.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=q;x.fillRect(0,0,64,64);const t=new THREE.CanvasTexture(cv);
  const isik=(y,c,m,px,r)=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,color:c,transparent:true,depthWrite:false,fog:false,blending:THREE.AdditiveBlending}));s.position.y=y;s.userData.noAO=true;g.add(s);return {s,m,px,r};};
  api.isik=[isik(145,0xffc67a,30,13),isik(155,0xff2a18,5,6,1),isik(185,0xff2a18,5,6,1),isik(216,0xff2a18,7,9,1)];api.cam=gl;}g.position.set(FT.x,FT.z,-FT.y);g.name='fernsehturm';scene.add(g);api.turm=g;
 g.traverse(o=>{if(o.isMesh){o.userData.sabitGolge=true;o.userData.noAO=true;}});
 const old=window.EXT_CHUNK_FIX;window.EXT_CHUNK_FIX=function(id,d){if(old)old(id,d);const far=(x,y)=>Math.abs(x-FT.x)>40||Math.abs(y-FT.y)>40,b=ENT.get(id).bounds;
  if(d.L){const rc=d.rc,k=[],R=[];d.L.forEach((e,i)=>{if(e[1]>150&&!far(e[4]+b[0],e[5]+b[2]))return;k.push(e);if(rc)R.push(rc.substr(i*6,6));});d.L=k;if(rc)d.rc=R.join('');}
  if(d.buildings)for(const q of d.buildings)if(q.h>150&&q.fp&&q.fp[0]&&!far(q.fp[0][0],q.fp[0][1])){q.w=[];q.r=[];}};})();
const _w=new THREE.Vector3();
function turmIsik(nt){if(!api.isik)return;api.cam.emissive.setRGB(1,.66,.30);api.cam.emissiveIntensity=1.5*nt;const k=2*Math.tan(camera.fov*Math.PI/360)/Math.max(1,renderer.domElement.clientHeight),yan=.72+.28*Math.sin(performance.now()/650);
 for(const l of api.isik){l.s.visible=nt>.15;if(!l.s.visible)continue;l.s.getWorldPosition(_w);const d=camera.position.distanceTo(_w);l.s.scale.setScalar(Math.max(l.m,l.px*k*d));l.s.material.opacity=Math.min(1,nt)*(l.r?yan:.62);}}
let bi=0,ts=0;
(function loop(){requestAnimationFrame(loop);const on=api.on&&!!__settings.ext&&!(typeof UBAHN_STATION!=='undefined'&&UBAHN_STATION.underground);root.visible=on;if(api.turm)api.turm.visible=!!__settings.ext;if(!on)return;
 const nt=(typeof NIGHT!=='undefined'&&NIGHT.U&&NIGHT.U.uNight)?NIGHT.U.uNight.value:0;api.U.value=nt;turmIsik(nt);
 if(bi<cells.length){if(TEL.on){const n=performance.now();if(n<ts||typeof P==='undefined')return;ts=n+350;const uz=c=>Math.hypot((c.b[0]+c.b[1])/2-P.x,(c.b[2]+c.b[3])/2-P.y);let e=bi;for(let i=bi;i<cells.length;i++)if(uz(cells[i])<uz(cells[e]))e=i;if(uz(cells[e])>4200){for(let i=0;i<bi;i++)sync(cells[i]);return;}[cells[bi],cells[e]]=[cells[e],cells[bi]];build(cells[bi++]);for(let i=0;i<bi;i++)sync(cells[i]);return;}build(cells[bi++]);ts=0;return;}const n=performance.now();if(n<ts)return;ts=n+400;for(const c of cells)sync(c);})();
return api;})();
