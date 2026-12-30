/* Hauptbahnhof ray alanı: Gleisvorfeld → Mittnachtstraße / Abstellbahnhof. Veri: data/bahn/gleise_hbf.json (tools/bahn, DOP20'den ölçülen eksenler, DGM1 kotu).
   Çakıl+travers şeridi, 1435 mm raylar, direk, çapraz taşıyıcı, havai hat. ANNAHME: travers tipi (beton), direk yerleri, tel yüksekliği 5,5 m.
   Mittnachtstraße S-Bahn istasyonu henüz açık değil (kaba inşaat): orada ray çizilmez, yanındaki işleyen hatlar çizilir. Kapatmak için ?noraylar */
const RAYLAR=window.RAYLAR={ready:false,tracks:[],oy(){},alan(){return false;}};
(function(){
'use strict';if(/[?&]noraylar/.test(location.search))return;
const R=RAYLAR,CS=205,CELL=new Map(),HG=new Map(),HU=new Map(),BB=[1e9,-1e9,1e9,-1e9];
// arazi raya çıkıyorsa indirilir (yalnız ray şeridinde)
R.oy=function(f,n,x0,y1,d){if(!R.ready||x0>BB[1]||x0+d*n<BB[0]||y1<BB[2]||y1-d*n>BB[3])return;
 for(const p of R.pts){const i0=Math.ceil((p[0]-4.6-x0)/d),i1=Math.floor((p[0]+4.6-x0)/d),j0=Math.ceil((y1-p[1]-4.6)/d),j1=Math.floor((y1-p[1]+4.6)/d);
  for(let j=Math.max(0,j0);j<=Math.min(n-1,j1);j++)for(let i=Math.max(0,i0);i<=Math.min(n-1,i1);i++){const o=j*n+i,h=p[2]-.34;if(f[o]>h&&f[o]<h+4)f[o]=h;}}};
const lade=f=>fetch('data/bahn/'+f).then(r=>r.json());
Promise.all([lade('gleise_hbf.json'),lade('gleise_netz.json').catch(()=>({verb:[],fahrwege:{}}))]).then(([D,NETZ])=>{R.netz=NETZ;
 R.pts=[];for(const t of D.gleise.concat(NETZ.verb.map(p=>({p,f:null})))){const P=[],q=t.p;let s=0;for(let i=0;i<q.length;i+=3){const x=q[i],y=q[i+1],z=q[i+2],k=i/3;if(i){const a=P[P.length-1],l=Math.hypot(x-a.x,y-a.y);if(l<.05)continue;const m=Math.ceil(l/7.5);for(let j=1;j<=m;j++){const u=j/m;P.push({x:a.x+(x-a.x)*u,y:a.y+(y-a.y)*u,z:a.z+(z-a.z)*u,s:s+l*u,f:t.f?a.f+(t.f[k]-a.f)*u:.5});}s+=l;}else P.push({x,y,z,s:0,f:t.f?t.f[0]:.5});}
  for(let i=0;i<P.length;i++){const a=P[Math.max(0,i-1)],b=P[Math.min(P.length-1,i+1)],l=Math.hypot(b.x-a.x,b.y-a.y)||1;P[i].c=(b.x-a.x)/l;P[i].d=(b.y-a.y)/l;}
  R.tracks.push(P);for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i],m=Math.ceil((b.s-a.s)/2);for(let j=0;j<m;j++){const u=j/m,p=[a.x+(b.x-a.x)*u,a.y+(b.y-a.y)*u,a.z+(b.z-a.z)*u,a.c,a.d];R.pts.push(p);BB[0]=Math.min(BB[0],p[0]);BB[1]=Math.max(BB[1],p[0]);BB[2]=Math.min(BB[2],p[1]);BB[3]=Math.max(BB[3],p[1]);const k=Math.floor(p[0]/10)+'_'+Math.floor(p[1]/10);let g=HG.get(k);if(!g)HG.set(k,g=[]);g.push(p);}}}
 for(const t of D.stadtbahn||[]){const q=t.p;for(let i=3;i<q.length;i+=3){const dx=q[i]-q[i-3],dy=q[i+1]-q[i-2],l=Math.hypot(dx,dy),m=Math.max(1,Math.ceil(l/2));for(let j=0;j<m;j++){const u=j/m,p=[q[i-3]+dx*u,q[i-2]+dy*u,q[i-1]+(q[i+2]-q[i-1])*u,dx/l,dy/l],k=Math.floor(p[0]/10)+'_'+Math.floor(p[1]/10);let g=HU.get(k);if(!g)HU.set(k,g=[]);g.push(p);}}}
 // peronların altı ve salon: arazi yalnız indirilir, ray sayılmaz (tools/bahn/hbf_oben.js)
 for(let i=0,q=D.senkung||[];i<q.length;i+=3)R.pts.push([q[i],q[i+1],q[i+2],1,0]);
 R.D=D;R.ready=true;zwischen();bauen(D);}).catch(e=>console.error('Raylar',e));
// (x,y) çevresindeki ray noktaları
R.near=function(x,y,r,u){const M=u?HU:HG;const o=[],m=Math.ceil(r/10),i=Math.floor(x/10),j=Math.floor(y/10);for(let a=-m;a<=m;a++)for(let b=-m;b<=m;b++){const g=M.get((i+a)+'_'+(j+b));if(g)for(const p of g)if((p[0]-x)**2+(p[1]-y)**2<r*r)o.push(p);}return o;};
// bu noktada ray var mı (araç, ağaç gizlemek için; Stadtbahn rayları sayılmaz)
R.auf=(x,y,r,z)=>R.ready&&x>BB[0]-4&&x<BB[1]+4&&y>BB[2]-4&&y<BB[3]+4&&R.near(x,y,r||2.6).some(p=>z==null||Math.abs(z-p[2])<4.5);   // z: tünelin üstündeki yol/ağaç kalsın
{const alt=window.EXT_TREE_CUT;window.EXT_TREE_CUT=(x,y)=>(alt?alt(x,y):false)||R.auf(x,y,4.6,hAt(x,y))||!!(R.zw&&hAt(x,y)-(R.zw.get(Math.round(x/3)*65536+Math.round(y/3))||0)<4&&R.zw.has(Math.round(x/3)*65536+Math.round(y/3)));}
/* raylar arası çakıl: iki yanında da ray olan yerler (3 m ızgara). Arazi bunun altına indirilir. Renk: gri çakıl, yer yer ot ve pas (ANNAHME) */
const ZW=new Map();
function zwischen(){const g=3,K=new Map(),t0=performance.now(),in0=(x,y)=>{if(typeof HBF_OBEN==='undefined'||!HBF_OBEN.uv||!HBF_OBEN.ready)return false;const q=HBF_OBEN.uv(x,y);if(q[0]<134)return q[1]>-14&&q[1]<158;if(q[0]>455)return false;for(const [a,b] of [[0,0],[1.6,0],[-1.6,0],[0,1.6],[0,-1.6]])if(HBF_OBEN.peron(x+a,y+b)>=0)return true;return false;};
 const kand=new Set();for(let i=0;i<R.pts.length;i+=2){const p=R.pts[i],a=Math.round(p[0]/g),b=Math.round(p[1]/g);for(let u=-4;u<=4;u++)for(let v=-4;v<=4;v++)kand.add((a+u)*65536+(b+v));}
 for(const k of kand){const j=((k%65536)+65536)%65536,i=(k-j)/65536,x=i*g,y=j*g,N=R.near(x,y,12.5);if(!N.length)continue;let d1=1e9,A=null;for(const q of N){const d=(q[0]-x)**2+(q[1]-y)**2;if(d<d1){d1=d;A=q;}}d1=Math.sqrt(d1);let z=A[2],ok=d1<2.3;
  if(!ok){const ax=(A[0]-x)/d1,ay=(A[1]-y)/d1;let d2=1e9,C=null;for(const q of N){const d=Math.hypot(q[0]-x,q[1]-y);if(d<d2&&((q[0]-x)*ax+(q[1]-y)*ay)/d<-.6){d2=d;C=q;}}if(C&&Math.abs(C[2]-A[2])<1.3){ok=true;z=(A[2]*d2+C[2]*d1)/(d1+d2);}}
  if(ok&&!in0(x,y))K.set(k,z-.27);}
 R.zw=K;const rauschen=(x,y)=>.5+.25*Math.sin(x*.21+Math.sin(y*.13)*2)+.25*Math.sin(y*.17-x*.09+1.7);
 for(const [k,z] of K){const j=((k%65536)+65536)%65536,i=(k-j)/65536;R.pts.push([i*g,j*g,z+.2,1,0]);const e=[k,k+65536,k+65537,k+1];if(!e.every(q=>K.has(q)))continue;const c=Math.floor(i*g/CS)+'_'+Math.floor(j*g/CS);let M=ZW.get(c);if(!M)ZW.set(c,M={P:[],C:[],U:[]});
  const V=e.map((q,n)=>{const X=(i+(n===1||n===2?1:0))*g,Y=(j+(n>1?1:0))*g,r=rauschen(X,Y),h=Math.abs(Math.sin(X*12.9898+Y*78.233)*43758.5453)%1,gr=Math.max(0,r-.62)*2.2*h;return [X,K.get(q),Y,.86+.16*h-.34*gr,.84+.15*h-.06*gr,.80+.14*h-.42*gr];});
  for(const n of [0,1,2,0,2,3]){const v=V[n];M.P.push(v[0],v[1],-v[2]);M.C.push(v[3],v[4],v[5]);M.U.push(v[0]/2.6,v[2]/2.6);}}
 R.zwMs=Math.round(performance.now()-t0);}
function kies(){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');let s=31;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;g.fillStyle='#5a544e';g.fillRect(0,0,256,256);
 for(let i=0;i<8200;i++){const v=64+rnd()*92;g.fillStyle=`rgb(${v|0},${v*.95|0},${v*.89|0})`;const r=1.4+rnd()*2.4,x=rnd()*256,y=rnd()*256;for(const [a,b] of [[0,0],[x<6?256:0,y<6?256:0]]){g.beginPath();g.ellipse(x+a,y+b,r*1.25,r,rnd()*3,0,7);g.fill();}}
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;t.encoding=THREE.sRGBEncoding;return t;}
// ray alanı (8 m pay): yaya çıkmaz
R.alan=(x,y)=>R.ready&&x>BB[0]-9&&x<BB[1]+9&&y>BB[2]-9&&y<BB[3]+9&&R.near(x,y,8).length>0;
function doku(){const c=document.createElement('canvas');c.width=256;c.height=512;const g=c.getContext('2d');let s=7;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;
 g.fillStyle='#5f5953';g.fillRect(0,0,256,512);const cak=(n,x0,x1,y0,y1)=>{for(let i=0;i<n;i++){const v=62+rnd()*88,w=v*(.9+rnd()*.06);g.fillStyle=`rgb(${v|0},${w|0},${w*.94|0})`;const r=1.2+rnd()*2.1,x=x0+rnd()*(x1-x0),y=y0+rnd()*(y1-y0);g.beginPath();g.ellipse(x,y,r*1.25,r,rnd()*3,0,7);g.fill();}};cak(9000,0,256,0,512);
 for(let k=0;k<4;k++){const y=k*128+38;g.fillStyle='rgba(20,17,14,.6)';g.fillRect(33,y-4,190,63);const q=g.createLinearGradient(0,y,0,y+54);q.addColorStop(0,'#857f76');q.addColorStop(.5,'#a19b90');q.addColorStop(1,'#77716a');g.fillStyle=q;g.fillRect(35,y,186,54);
  g.fillStyle='rgba(92,58,36,.45)';for(const x of [77,179])g.fillRect(x-17,y,34,54);g.fillStyle='#38332f';for(const x of [77,179])for(const d of [-11,7])g.fillRect(x+d,y+19,5,16);cak(60,33,223,y,y+54);}
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;t.encoding=THREE.sRGBEncoding;return t;}
const mk=()=>({P:[],N:[],U:[],I:[]});
function quad(A,a,b,c,d,n,u){const o=A.P.length/3;for(const p of [a,b,c,d]){A.P.push(p[0],p[2],-p[1]);A.N.push(n[0],n[2],-n[1]);}if(u)A.U.push(...u);A.I.push(o,o+1,o+2,o,o+2,o+3);}
function geo(A){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(A.P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(A.N,3));if(A.U.length)g.setAttribute('uv',new THREE.Float32BufferAttribute(A.U,2));g.setIndex(A.I);g.computeBoundingSphere();return g;}
function bauen(D){const NETZ_=R.netz;const cell=(x,y)=>{const k=Math.floor(x/CS)+'_'+Math.floor(y/CS);let c=CELL.get(k);if(!c)CELL.set(k,c={x:(Math.floor(x/CS)+.5)*CS,y:(Math.floor(y/CS)+.5)*CS,b:mk(),r:mk(),u:mk(),w:[]});return c;};
 R.tracks.forEach((P,ti)=>{const dz=(ti%7)*.004-.17;for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i],C=cell((a.x+b.x)/2,(a.y+b.y)/2),at=(p,n,z)=>[p.x-p.d*n,p.y+p.c*n,p.z+z],v0=a.s/2.4,v1=b.s/2.4,h=1.8;
   quad(C.b,at(a,-h,dz),at(b,-h,dz),at(b,h,dz),at(a,h,dz),[0,0,1],[0,v0,0,v1,1,v1,1,v0]);
   quad(C.b,at(a,-h-.6,dz-.5),at(b,-h-.6,dz-.5),at(b,-h,dz),at(a,-h,dz),[a.d*.25,-a.c*.25,1],[.93,v0,.93,v1,1,v1,1,v0]);quad(C.b,at(a,h,dz),at(b,h,dz),at(b,h+.6,dz-.5),at(a,h+.6,dz-.5),[-a.d*.25,a.c*.25,1],[0,v0,0,v1,.07,v1,.07,v0]);
   for(const g of [-.7535,.7535]){const l=g-.036,r=g+.036;quad(C.r,at(a,l,0),at(b,l,0),at(b,r,0),at(a,r,0),[0,0,1],[0,1,0,1,0,1,0,1]);quad(C.r,at(a,l-.03,-.165),at(b,l-.03,-.165),at(b,l,0),at(a,l,0),[a.d*.5,-a.c*.5,1],[0,0,0,0,0,0,0,0]);quad(C.r,at(a,r,0),at(b,r,0),at(b,r+.03,-.165),at(a,r+.03,-.165),[-a.d*.5,a.c*.5,1],[0,0,0,0,0,0,0,0]);}
   const mes=p=>{const f=p.f-Math.floor(p.f);return 5.95+1.05*(2*f-1)**2;},L=(p,z)=>[p.x,p.z+z,-p.y];C.w.push(...L(a,5.5),...L(b,5.5),...L(a,mes(a)),...L(b,mes(b)));if(i%2)C.w.push(...L(b,5.5),...L(b,mes(b)));}});
 // Stadtbahn sokakta: gömülü (oluklu) ray + tel
 for(const t of D.stadtbahn||[])if(t.ciz){const q=t.p;for(let i=3;i<q.length;i+=3){const a={x:q[i-3],y:q[i-2],z:q[i-1]},b={x:q[i],y:q[i+1],z:q[i+2]},l=Math.hypot(b.x-a.x,b.y-a.y),c=(b.x-a.x)/l,d=(b.y-a.y)/l,C=cell((a.x+b.x)/2,(a.y+b.y)/2),at=(p,n,z)=>[p.x-d*n,p.y+c*n,p.z+z];
  for(const g of [-.7535,.7535]){const s=g>0?-1:1;quad(C.u,at(a,g-.04,0),at(b,g-.04,0),at(b,g+.04,0),at(a,g+.04,0),[0,0,1],[0,1,0,1,0,1,0,1]);const m=g+s*.075;quad(C.u,at(a,m-.035,0),at(b,m-.035,0),at(b,m+.035,0),at(a,m+.035,0),[0,0,1],[0,0,0,0,0,0,0,0]);}
  C.w.push(a.x,a.z+5.5,-a.y,b.x,b.z+5.5,-b.y);}}
 const mb=new THREE.MeshStandardMaterial({map:doku(),roughness:.96,metalness:0,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}),
  rt=(()=>{const t=new THREE.DataTexture(new Uint8Array([108,82,66,255,214,214,216,255]),1,2,THREE.RGBAFormat);t.encoding=THREE.sRGBEncoding;t.needsUpdate=true;return t;})(),mr=new THREE.MeshStandardMaterial({map:rt,roughness:.36,metalness:.12}),mu=new THREE.MeshStandardMaterial({map:rt,roughness:.4,metalness:.1,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6}),ml=new THREE.LineBasicMaterial({color:0x3a3d3f,transparent:true,opacity:.5});
 const G=new THREE.Group();G.name='raylar';let tri=0;const add=(m,sh)=>{m.userData.sabitGolge=true;m.matrixAutoUpdate=false;m.updateMatrix();m.receiveShadow=!!sh;G.add(m);return m;};
 for(const c of CELL.values()){c.m=[add(new THREE.Mesh(geo(c.b),mb),1),add(new THREE.Mesh(geo(c.r),mr),1)];if(c.u.I.length)c.m.push(add(new THREE.Mesh(geo(c.u),mu),1));const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(c.w,3));c.l=add(new THREE.LineSegments(g,ml));tri+=(c.b.I.length+c.r.I.length)/3;c.b=c.r=c.u=c.w=null;}
 // Cannstatt hattı: hattın araziden yüksek kaldığı yerde istinat duvarı (arazi yüksekse toprağın içinde kalır). ANNAHME: biçim
 if(NETZ_.mauer){const A=mk();for(const q of NETZ_.mauer)for(let i=3;i<q.length;i+=3){const dx=q[i]-q[i-3],dy=q[i+1]-q[i-2],l=Math.hypot(dx,dy);if(l<.1)continue;const c=dx/l,d=dy/l;for(const s of [-2.5,2.5]){const at=(k,z)=>[q[k]-d*s,q[k+1]+c*s,q[k+2]+z],n=[-d*Math.sign(s),c*Math.sign(s),0],a=i-3,b=i;s<0?quad(A,at(b,-6),at(a,-6),at(a,-.42),at(b,-.42),n):quad(A,at(a,-6),at(b,-6),at(b,-.42),at(a,-.42),n);}}
  const m=add(new THREE.Mesh(geo(A),new THREE.MeshStandardMaterial({color:0x9a907f,emissive:0x2a2722,roughness:.95,side:THREE.DoubleSide})),1);m.name='rosenstein-mauer';}
 {const mz=new THREE.MeshStandardMaterial({map:kies(),vertexColors:true,roughness:1,metalness:0});for(const [k,M] of ZW){const [a,b]=k.split('_').map(Number),g=new THREE.BufferGeometry(),N=new Float32Array(M.P.length);for(let i=1;i<N.length;i+=3)N[i]=1;g.setAttribute('position',new THREE.Float32BufferAttribute(M.P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setAttribute('color',new THREE.Float32BufferAttribute(M.C,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(M.U,2));g.computeBoundingSphere();
   const c=cell((a+.5)*CS,(b+.5)*CS),m=add(new THREE.Mesh(g,mz),1);if(c.m)c.z=m;else c.m=[m,m],c.l=m,c.z=m;tri+=M.P.length/9;}ZW.clear();}
 // direk (kafes görünümlü dikme) + çapraz kafes kiriş
 const bx=(L,a,b,w)=>{const g=new THREE.BoxBufferGeometry(w,1,w),d=new THREE.Vector3().subVectors(b,a),l=d.length();g.scale(1,l,1);g.applyMatrix4(new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(.5),new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize()),new THREE.Vector3(1,1,1)));L.push(g);},V=(x,y,z)=>new THREE.Vector3(x,y,z),
  join=L=>{const P=[],N=[],I=[];for(const g of L){const o=P.length/3;P.push(...g.attributes.position.array);N.push(...g.attributes.normal.array);for(const i of g.index.array)I.push(i+o);}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setIndex(I);return g;};
 const M=[];for(const s of [-.17,.17])bx(M,V(s,-1,0),V(s*.7,8.6,0),.09);for(let k=0;k<9;k++)bx(M,V(k%2?.16:-.16,k*.95,0),V(k%2?-.15:.15,k*.95+.95,0),.04);bx(M,V(0,-1,0),V(0,.35,0),.7);
 const J=[];for(const [y,z] of [[8.5,0],[7.7,0]])bx(J,V(-.5,y,z),V(.5,y,z),.1);const mst=new THREE.MeshStandardMaterial({color:0x6d7370,roughness:.7,metalness:.35}),n=D.masten.length/4,im=new THREE.InstancedMesh(join(M),mst,n),m4=new THREE.Matrix4(),q=new THREE.Quaternion(),UPV=V(0,1,0);
 for(let i=0;i<n;i++){const [x,y,z,a]=D.masten.slice(i*4,i*4+4);m4.compose(V(x,z-.2,-y),q.setFromAxisAngle(UPV,a+Math.PI/2),V(1,1,1));im.setMatrixAt(i,m4);}
 const jm=new THREE.InstancedMesh(join(J),mst,D.joche.length),dg=[];D.joche.forEach((j,i)=>{const dx=j[2]-j[0],dy=j[3]-j[1],l=Math.hypot(dx,dy);m4.compose(V((j[0]+j[2])/2,j[4]-.2,-(j[1]+j[3])/2),q.setFromAxisAngle(UPV,Math.atan2(dy,dx)),V(l,1,1));jm.setMatrixAt(i,m4);const k=Math.max(2,Math.round(l/.9));for(let t=0;t<k;t++){const p=t/k,r=(t+1)/k;dg.push(j[0]+dx*p,j[4]-.2+(t%2?8.5:7.7),-j[1]-dy*p,j[0]+dx*r,j[4]-.2+(t%2?7.7:8.5),-j[1]-dy*r);}});
 for(const m of [im,jm]){m.frustumCulled=false;add(m);}{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(dg,3));R.dg=add(new THREE.LineSegments(g,ml));}
 // tünel ağzı: beton alın + karanlık boşluk (yer DOP20; ölçü ANNAHME)
 for(const t of D.tunnelmund||[]){const q=R.near(t.x+Math.cos(t.a)*4,t.y+Math.sin(t.a)*4,5),z=q.length?Math.min(...q.map(p=>p[2])):hAt(t.x,t.y),g=new THREE.Group(),bk=(w,h,d,x,y,zz,m)=>{const o=new THREE.Mesh(new THREE.BoxBufferGeometry(d,h,w),m);o.position.set(x,y,zz);o.userData.sabitGolge=true;o.receiveShadow=true;g.add(o);},bt=new THREE.MeshStandardMaterial({color:0x8e8b85,roughness:.92}),kr=new THREE.MeshBasicMaterial({color:0x050506});
  bk(t.b,t.h,.2,-.5,t.h/2-.4,0,kr);bk(t.b+1.4,1.0,1.2,-.3,t.h+.1,0,bt);for(const k of [-1,1])bk(.7,t.h+.5,1.2,-.3,t.h/2-.3,k*(t.b/2+.35),bt);g.position.set(t.x,z,-t.y);g.rotation.y=t.a;G.add(g);R.mund=[t.x,t.y,z];}
 scene.add(G);R.group=G;R.info={hucre:CELL.size,ucgen:tri,ray_km:+(R.tracks.reduce((a,t)=>a+t[t.length-1].s,0)/1000).toFixed(1)};
 const sicht=()=>{const x=camera.position.x,y=-camera.position.z;let any=false;for(const c of CELL.values()){const d=Math.max(Math.abs(x-c.x),Math.abs(y-c.y))-CS/2;if(c.z)c.z.visible=d<700;if(c.z===c.m[0])continue;c.m[0].visible=d<330;c.m[1].visible=d<200;if(c.m[2])c.m[2].visible=d<260;c.l.visible=d<230;if(d<500)any=true;}im.visible=jm.visible=R.dg.visible=any;};sicht();setInterval(sicht,300);}
})();
