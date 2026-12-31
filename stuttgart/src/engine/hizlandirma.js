// Stuttgart Open World — Hızlandırma: ızgaralı kamera ışını, arazi LOD'u, 60 FPS için otomatik kalite
// Not: Dosyalar klasik <script> olarak sırayla yüklenir. core.js'ten SONRA, landmark'lardan ÖNCE yüklenir
// (schlossplatz.js walls.raycast'i sarmalıyor). post.js her karede HIZ.frame() çağırır.
const HIZ=(function(){
 /* ---------- 1) kamera ışını ----------
  three.js ışını mesh'in BÜTÜN üçgenlerinde dener (arazi + binalar = kare süresinin ~%45'i). Kısa ışınlarda (kamera)
  büyük mesh'ler için 2B ızgara indeksi kurulur, yalnız ışının geçtiği hücreler denenir. Sonuç aynı: en yakın isabet. */
 const CELL=8,MIN_TRI=600,MAX_LEN=250,grids=new WeakMap(),_raycast=THREE.Mesh.prototype.raycast;
 function buildGrid(g){
  const pos=g.attributes.position,ix=g.userData.rayIndex||(g.index&&g.index.array)||null,n=((ix?ix.length:pos.count)/3)|0,a=pos.array;
  g.computeBoundingBox();const bb=g.boundingBox,s=bb.getSize(new THREE.Vector3()),U=0,V=s.y>s.z?1:2;   // yatay iki eksen (arazi yerelde xy, binalar xz)
  const u0=bb.min.x,v0=V===1?bb.min.y:bb.min.z,nu=Math.max(1,Math.ceil(s.x/CELL)),nv=Math.max(1,Math.ceil((V===1?s.y:s.z)/CELL));
  const start=new Uint32Array(nu*nv+1),box=new Uint16Array(n*4);
  const cl=(x,m)=>x<0?0:x>=m?m-1:x;
  for(let t=0;t<n;t++){let au=1e9,av=1e9,bu=-1e9,bv=-1e9;for(let k=0;k<3;k++){const i=(ix?ix[t*3+k]:t*3+k)*3,u=a[i+U],v=a[i+V];if(u<au)au=u;if(u>bu)bu=u;if(v<av)av=v;if(v>bv)bv=v;}
   const i0=cl(((au-u0)/CELL)|0,nu),i1=cl(((bu-u0)/CELL)|0,nu),j0=cl(((av-v0)/CELL)|0,nv),j1=cl(((bv-v0)/CELL)|0,nv);
   box[t*4]=i0;box[t*4+1]=i1;box[t*4+2]=j0;box[t*4+3]=j1;for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++)start[j*nu+i+1]++;}
  for(let i=1;i<start.length;i++)start[i]+=start[i-1];
  const fill=start.slice(),list=new Uint32Array(start[start.length-1]);
  for(let t=0;t<n;t++)for(let j=box[t*4+2];j<=box[t*4+3];j++)for(let i=box[t*4];i<=box[t*4+1];i++)list[fill[j*nu+i]++]=t;
  return {ver:pos.version,pos,ix,V,u0,v0,nu,nv,start,list};}
 const _inv=new THREE.Matrix4(),_ray=new THREE.Ray(),_A=new THREE.Vector3(),_B=new THREE.Vector3(),_C=new THREE.Vector3(),_P=new THREE.Vector3(),_best=new THREE.Vector3();
 THREE.Mesh.prototype.raycast=function(rc,out){
  const g=this.geometry,m=this.material,pos=g&&g.attributes&&g.attributes.position;
  if(!pos||this.isSkinnedMesh||this.isInstancedMesh||!m||Array.isArray(m)||g.morphAttributes.position||pos.isInterleavedBufferAttribute||!(rc.far<=MAX_LEN)||
   (g.index?g.index.count:pos.count)/3<MIN_TRI)return _raycast.call(this,rc,out);
  let G=grids.get(g);if(!G||G.pos!==pos||G.ver!==pos.version){G=buildGrid(g);grids.set(g,G);}
  _inv.copy(this.matrixWorld).invert();_ray.copy(rc.ray).applyMatrix4(_inv);
  const o=_ray.origin,d=_ray.direction,ou=o.x,ov=G.V===1?o.y:o.z,du=d.x*rc.far,dv=(G.V===1?d.y:d.z)*rc.far,L2=du*du+dv*dv||1e-9;
  const i0=Math.max(0,Math.floor((Math.min(ou,ou+du)-G.u0)/CELL)),i1=Math.min(G.nu-1,Math.floor((Math.max(ou,ou+du)-G.u0)/CELL)),
   j0=Math.max(0,Math.floor((Math.min(ov,ov+dv)-G.v0)/CELL)),j1=Math.min(G.nv-1,Math.floor((Math.max(ov,ov+dv)-G.v0)/CELL));
  const a=pos.array,ix=G.ix,cull=m.side!==THREE.DoubleSide,back=m.side===THREE.BackSide,R=CELL*0.7072;let best=Infinity,face=-1;
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
   const cu=G.u0+(i+.5)*CELL-ou,cv=G.v0+(j+.5)*CELL-ov,k=Math.max(0,Math.min(1,(cu*du+cv*dv)/L2));if(Math.hypot(cu-k*du,cv-k*dv)>R)continue;
   for(let q=G.start[j*G.nu+i],e=G.start[j*G.nu+i+1];q<e;q++){const t=G.list[q]*3;
    _A.fromArray(a,(ix?ix[t]:t)*3);_B.fromArray(a,(ix?ix[t+1]:t+1)*3);_C.fromArray(a,(ix?ix[t+2]:t+2)*3);
    if(!(back?_ray.intersectTriangle(_C,_B,_A,true,_P):_ray.intersectTriangle(_A,_B,_C,cull,_P)))continue;
    _P.applyMatrix4(this.matrixWorld);const D=rc.ray.origin.distanceTo(_P);if(D<rc.near||D>rc.far||D>=best)continue;best=D;face=G.list[q];_best.copy(_P);}}
  if(face>=0)out.push({distance:best,point:_best.clone(),object:this,faceIndex:face});};

 /* ---------- 2) çekirdek arazi LOD'u ----------
  410×410 hücre (336 bin üçgen) yerine karo başına, yükseklik hatası ekranda görünmeyecek kadar seyrek ızgara.
  Çukur/tünel gibi yerlerin hatası büyük olduğundan oralar tam detayda kalır. Komşu karo kenarları dikilir (çatlak yok). */
 const TS=40,STEPS=[8,4,2],ERR=0.0025;let T=null,lodX=1e9,lodZ=1e9;
 function initLod(){
  const g=ground.geometry,z=g.attributes.position.array,H=(i,j)=>z[(j*TX+i)*3+2],nx=Math.ceil((TX-1)/TS),ny=Math.ceil((TY-1)/TS),tiles=[];
  if(!g.userData.rayIndex)g.userData.rayIndex=g.index.array;
  for(let b=0;b<ny;b++)for(let a=0;a<nx;a++){const i0=a*TS,j0=b*TS,w=Math.min(TS,TX-1-i0),h=Math.min(TS,TY-1-j0),err={1:0},DL=ground.userData.delik;let delikli=false;if(DL)for(const q of DL){const i=q%(TX-1),j=q/(TX-1)|0;if(i>=i0&&i<i0+w&&j>=j0&&j<j0+h){delikli=true;break;}}
   for(const s of STEPS){if(delikli||w%s||h%s){err[s]=Infinity;continue;}let e=0;
    for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){const ci=Math.min(w-s,i-i%s),cj=Math.min(h-s,j-j%s),u=(i-ci)/s,v=(j-cj)/s,A=H(i0+ci,j0+cj),B=H(i0+ci+s,j0+cj),C=H(i0+ci,j0+cj+s),D=H(i0+ci+s,j0+cj+s);
     const q=u+v<=1?A+(B-A)*u+(C-A)*v:D+(C-D)*(1-u)+(B-D)*(1-v);const f=Math.abs(q-H(i0+i,j0+j));if(f>e)e=f;}
    err[s]=e;}
   tiles.push({i0,j0,w,h,err,delikli,s:1,cx:X0+(i0+w/2)/(TX-1)*(X1-X0),cz:-(Y1-(j0+h/2)/(TY-1)*(Y1-Y0)),r:Math.hypot(w/(TX-1)*(X1-X0),h/(TY-1)*(Y1-Y0))/2});}
  T={nx,ny,tiles,ver:g.attributes.position.version,buf:new THREE.BufferAttribute(new Uint32Array(g.userData.rayIndex.length),1)};
  T.buf.setUsage(THREE.DynamicDrawUsage);g.setIndex(T.buf);}
 function updateLod(){
  if(typeof ground==='undefined')return;const g=ground.geometry;
  if(!T||T.ver!==g.attributes.position.version){initLod();lodX=1e9;}
  const cx=camera.position.x,cz=camera.position.z;if(Math.hypot(cx-lodX,cz-lodZ)<12)return;lodX=cx;lodZ=cz;
  let changed=!T.done;
  for(const t of T.tiles){const d=Math.max(0,Math.hypot(t.cx-cx,t.cz-cz)-t.r-12);let s=1;if(d>30)for(const k of STEPS)if(t.err[k]<d*ERR){s=k;break;}if(s!==t.s){t.s=s;changed=true;}}
  if(!changed)return;T.done=true;
  const out=T.buf.array,at=(a,b)=>a<0||b<0||a>=T.nx||b>=T.ny?1:T.tiles[b*T.nx+a].s;let n=0;
  for(let b=0;b<T.ny;b++)for(let a=0;a<T.nx;a++){const t=T.tiles[b*T.nx+a],s=t.s,W=t.w,Hh=t.h,l=Math.max(s,at(a-1,b)),r=Math.max(s,at(a+1,b)),u=Math.max(s,at(a,b-1)),dn=Math.max(s,at(a,b+1));
   // kenar köşesini daha seyrek komşunun ızgarasına oturt; karo sonunu aşma
   const sn=(v,k,m)=>v===m?m:v-v%k,V=(i,j)=>{if(i===0)j=sn(j,l,Hh);else if(i===W)j=sn(j,r,Hh);if(j===0)i=sn(i,u,W);else if(j===Hh)i=sn(i,dn,W);return (t.j0+j)*TX+t.i0+i;};
   for(let j=0;j<Hh;j+=s)for(let i=0;i<W;i+=s){if(t.delikli&&ground.userData.delik.has((t.j0+j)*(TX-1)+t.i0+i))continue;const A=V(i,j),B=V(i,j+s),C=V(i+s,j+s),D=V(i+s,j);
    if(A!==B&&B!==D&&A!==D){out[n++]=A;out[n++]=B;out[n++]=D;}if(B!==C&&C!==D&&B!==D){out[n++]=B;out[n++]=C;out[n++]=D;}}}
  g.setDrawRange(0,n);T.buf.updateRange.offset=0;T.buf.updateRange.count=n;T.buf.needsUpdate=true;api.groundTris=n/3;}

 /* ---------- 2b) küçük/uzak parça eleme ----------
  Her çizim çağrısı işlemciye pahalı. Ekranda birkaç piksel kalan mesh'ler layers ile atlanır (visible'a dokunulmaz: onu landmark'lar yönetir).
  Gölge haritasına çok küçük parçalar (zincir, çiçek, sandalye ayağı) girmez. Hareketli/iskeletli objeler hariç. */
 const SMALL_CAST=0.45,FAR_K=170,info=new WeakMap(),_s=new THREE.Sphere(),_m=new THREE.Matrix4();let list=[],scanT=0,cullT=0,hidden=0,scans=0;
 function feature(o){   // tek parçanın dünya boyutu (yarıçap, m) + bütün kümenin küresi
  const g=o.geometry;if(!g.attributes.position)return null;
  let r=0,sp=null;
  if(o.isInstancedMesh){const p=g.attributes.position,b=new THREE.Box3().setFromBufferAttribute(p);r=b.getSize(new THREE.Vector3()).length()/2;let k=0;const bb=new THREE.Box3(),v=new THREE.Vector3(),c=b.getCenter(new THREE.Vector3());
   for(let i=0;i<o.count;i++){o.getMatrixAt(i,_m);k=Math.max(k,_m.getMaxScaleOnAxis());bb.expandByPoint(v.copy(c).applyMatrix4(_m));}r*=k;sp=bb.isEmpty()?null:bb.getBoundingSphere(new THREE.Sphere());if(sp)sp.radius+=r;}
  else{if(!g.boundingSphere)g.computeBoundingSphere();sp=g.boundingSphere.clone();r=sp.radius;}
  return sp&&r>0?{r,sp,ver:o.isInstancedMesh?o.instanceMatrix.version:0,n:o.count}:null;}
 function scan(){list=[];scene.traverse(o=>{if(!o.isMesh||o.isSkinnedMesh||(o.frustumCulled===false&&!o.isInstancedMesh)||o.userData.sabitGolge||!o.geometry||o.renderOrder>0.7&&o.renderOrder<4)return;   // renderOrder 1–3: stencil maskeleri
   for(let p=o;p;p=p.parent)if(p.name==='character'||p.name==='yayalar')return;
   let I=info.get(o);if(!I){I=feature(o);if(!I)return;info.set(o,I);if(o.castShadow&&I.r<SMALL_CAST&&o.isInstancedMesh)o.castShadow=false;}
   if(o.isInstancedMesh&&!instSeen.has(o)){if(I.ver!==o.instanceMatrix.version||I.n!==o.count)return;if(scans>1)addInst(o,I);}   // hareketli küme (araba vb.) hariç
   list.push([o,I]);});scans++;}
 function cull(now){if(now>scanT){scanT=now+4000;for(const [o] of list)o.layers.mask=1;scan();}
  if(now<cullT)return;cullT=now+250;hidden=0;const c=camera.position;
  for(const [o,I] of list){_s.copy(I.sp).applyMatrix4(o.matrixWorld);const d=c.distanceTo(_s.center)-_s.radius,far=d>I.r*FAR_K;o.layers.mask=far?0:1;if(far)hidden++;}}

 /* ---------- 2c) köşe birleştirme ----------
  Modellerin çoğu indekssiz: komşu üçgenler köşelerini paylaşmıyor, ekran kartı aynı köşeyi 3–6 kez hesaplıyor.
  Bütün öznitelikleri bit bit aynı olan köşeler tek köşeye indirilir → görüntü birebir aynı, köşe yükü az. */
 const welded=new WeakMap(),weldStat={mesh:0,once:0,sonra:0,ms:0};
 // ext bina mesh'lerini landmark'lar sonradan üçgen sırasına göre düzenler (hbf_umgebung.js) → dokunma
 const isExt=o=>{if(typeof EXT_WORLD==="undefined"||!EXT_WORLD.chunks)return false;for(const C of EXT_WORLD.chunks.values())if(C.tm===o||C.wm===o||C.rm===o||C.im===o)return true;return false;};
 const canWeld=o=>{const g=o.geometry,m=o.material;if(!g||g.index||!g.attributes.position||o.isSkinnedMesh||Array.isArray(m)||m.isShaderMaterial||g.groups.length||Object.keys(g.morphAttributes).length)return false;
  if(o===walls||o===roofs||o===ground||isExt(o)||g.drawRange.count!==Infinity||g.drawRange.start||g.attributes.position.count<300)return false;
  for(const k in g.attributes){const a=g.attributes[k];if(a.isInterleavedBufferAttribute||a.isInstancedBufferAttribute||a.usage!==THREE.StaticDrawUsage||a.count!==g.attributes.position.count)return false;}return true;};
 function weld(g){
  const t0=performance.now(),names=Object.keys(g.attributes),n=g.attributes.position.count,V=[];
  for(const k of names){const a=g.attributes[k],A=a.array;V.push([A.BYTES_PER_ELEMENT===4?new Uint32Array(A.buffer,A.byteOffset,A.length):A,a.itemSize]);}
  let cap=1;while(cap<n*2)cap<<=1;const tab=new Int32Array(cap).fill(-1),idx=new Uint32Array(n),src=new Uint32Array(n);let u=0;
  for(let i=0;i<n;i++){let h=2166136261;for(const [A,z] of V)for(let c=i*z,e=c+z;c<e;c++)h=Math.imul(h^A[c],16777619)^(h>>>15);h=(h^(h>>>13))&(cap-1);
   for(;;){const q=tab[h];if(q<0){tab[h]=u;src[u]=i;idx[i]=u++;break;}const j=src[q];let same=true;for(const [A,z] of V){for(let c=0;c<z;c++)if(A[j*z+c]!==A[i*z+c]){same=false;break;}if(!same)break;}if(same){idx[i]=q;break;}h=(h+1)&(cap-1);}}
  weldStat.ms+=performance.now()-t0;if(u>n*.9)return null;
  const G=new THREE.BufferGeometry();for(const k of names){const a=g.attributes[k],z=a.itemSize,B=new a.array.constructor(u*z);for(let q=0;q<u;q++)for(let c=0;c<z;c++)B[q*z+c]=a.array[src[q]*z+c];const b=new THREE.BufferAttribute(B,z,a.normalized);b.name=a.name;G.setAttribute(k,b);}
  G.setIndex(new THREE.BufferAttribute(u<65536?Uint16Array.from(idx):idx,1));G.name=g.name;G.userData=g.userData;
  if(!g.boundingSphere)g.computeBoundingSphere();G.boundingSphere=g.boundingSphere.clone();if(g.boundingBox)G.boundingBox=g.boundingBox.clone();
  weldStat.once+=n;weldStat.sonra+=u;return G;}
 const seenV=new WeakMap();
 // ms bütçesi kadar mesh birleştirir. Köşeleri çalışırken değişen (version artan) geometriye dokunmaz.
 function weldScan(ms){const t=performance.now();scene.traverse(o=>{if(performance.now()-t>ms||!o.isMesh||!o.geometry||welded.get(o)===o.geometry)return;const g=o.geometry;
   if(!canWeld(o)){welded.set(o,g);return;}
   let v=0;for(const k in g.attributes)v+=g.attributes[k].version;const old=seenV.get(g);if(old===undefined){seenV.set(g,v);return;}if(old!==v){welded.set(o,g);return;}
   let G=welded.get(g);if(G===undefined){G=weld(g);welded.set(g,G);}if(G){o.geometry=G;g.dispose();weldStat.mesh++;}welded.set(o,o.geometry);});}

 /* ---------- 2d) tekrarlı eşyaları tek tek eleme ----------
  InstancedMesh tek parça sayıldığından bank/lamba/sütunların arkada kalanları da çiziliyordu. Görüş alanı dışındakiler ve
  ekranda birkaç piksel kalanlar her karede ayıklanır. Gölge önbelleği çizilirken (fullInstances) hepsi geri gelir. */
 const INST=[],instSeen=new WeakSet(),_fr=new THREE.Frustum(),_pm=new THREE.Matrix4();let instOn=!/[?&]eleme=0/.test(location.search),drawnI=0,totalI=0;
 function addInst(o,I){
  if(instSeen.has(o)||!o.isInstancedMesh||o.count<4)return;const g=o.geometry,p=g.attributes.position;
  for(const k in g.attributes)if(g.attributes[k].isInstancedBufferAttribute)return;
  if(o.count*(g.index?g.index.count:p.count)/3<1500)return;instSeen.add(o);
  if(!g.boundingBox)g.computeBoundingBox();const n=o.count,c=g.boundingBox.getCenter(new THREE.Vector3()),R=g.boundingBox.getSize(new THREE.Vector3()).length()/2,S=new Float32Array(n*4),v=new THREE.Vector3();
  o.updateMatrixWorld();for(let i=0;i<n;i++){o.getMatrixAt(i,_m);_m.premultiply(o.matrixWorld);v.copy(c).applyMatrix4(_m);S[i*4]=v.x;S[i*4+1]=v.y;S[i*4+2]=v.z;S[i*4+3]=R*_m.getMaxScaleOnAxis();}
  INST.push({o,n,S,M:o.instanceMatrix.array.slice(0,n*16),C:o.instanceColor?o.instanceColor.array.slice(0,n*3):null,vis:new Uint8Array(n).fill(1),ver:o.instanceMatrix.version,k:n,full:true});}
 function put(E,all){const o=E.o,M=o.instanceMatrix.array,C=E.C&&o.instanceColor.array;let k=0;
  if(all){M.set(E.M);if(C)C.set(E.C);k=E.n;}
  else for(let i=0;i<E.n;i++)if(E.vis[i]){const a=i*16;for(let q=0;q<16;q++)M[k*16+q]=E.M[a+q];if(C){C[k*3]=E.C[i*3];C[k*3+1]=E.C[i*3+1];C[k*3+2]=E.C[i*3+2];}k++;}
  o.count=k;E.k=k;E.full=!!all;o.instanceMatrix.needsUpdate=true;if(C)o.instanceColor.needsUpdate=true;E.ver=o.instanceMatrix.version;}
 function cullInstances(){
  if(!instOn)return;camera.updateMatrixWorld();_pm.multiplyMatrices(camera.projectionMatrix,_m.copy(camera.matrixWorld).invert());_fr.setFromProjectionMatrix(_pm);
  const P=_fr.planes,cx=camera.position.x,cy=camera.position.y,cz=camera.position.z;drawnI=totalI=0;
  for(let e=INST.length-1;e>=0;e--){const E=INST[e],o=E.o;if(E.ver!==o.instanceMatrix.version||E.k!==o.count){INST.splice(e,1);continue;}   // başkası değiştirdi: hareketli, bırak
   if(!o.visible||!o.layers.mask)continue;const S=E.S;let ch=false;
   for(let i=0;i<E.n;i++){const a=i*4,x=S[a],y=S[a+1],z=S[a+2],r=S[a+3],dx=x-cx,dy=y-cy,dz=z-cz,far=r*FAR_K;let v=dx*dx+dy*dy+dz*dz<far*far?1:0;
    if(v){const pad=r+(E.vis[i]?1.5:.3);for(let q=0;q<5;q++){const p=P[q],nn=p.normal;if(nn.x*x+nn.y*y+nn.z*z+p.constant<-pad){v=0;break;}}}
    if(v!==E.vis[i]){E.vis[i]=v;ch=true;}}
   if(ch||E.full)put(E,false);drawnI+=E.k;totalI+=E.n;}}
 function fullInstances(){for(const E of INST)if(E.o.castShadow&&E.k!==E.n&&E.ver===E.o.instanceMatrix.version)put(E,true);}

 /* ---------- 3) otomatik kalite: hedef 60 FPS ----------
  Son 48 karenin %70'lik dilimi (tek tük yükleme takılmaları etkilemez) hedefin üstündeyse her seferinde bir basamak iner. Kapatmak: __settings.autoFps=false ya da ?autofps=0 */
 let S=window.__settings;   // daynight.js nesneyi yenisiyle değiştirir → her karede güncel olanı al
 if(S.autoFps===undefined)S.autoFps=!/[?&]autofps=0/.test(location.search);
 // Sıra: görüntüye en az dokunan, en çok kazandıran önce (Iris Xe 1080p ölçümü: AO ~4 ms, parlama+vinyet ~4 ms). Çözünürlük en son.
 // Işık/gölge haritası SAYISINI burada değiştirme: bütün shader'lar yeniden derlenir, oyun saniyelerce donar.
 const DOWN=[['ortam gölgesi kapalı',()=>{S.ao=false;}],['parlama kapalı, gölge örneği 4',()=>{S.bloom=S.vignette=S.grade=0;S.shTaps=4;}],
  ['çözünürlük %88',()=>{S.pixelRatio=Math.min(S.pixelRatio,devicePixelRatio||1)*.88;}],['görüş 550 m, daha az yaya',()=>{S.drawDist=Math.min(S.drawDist,550);S.npcNear=Math.min(S.npcNear||14,4);}],
  ['çözünürlük %77',()=>{S.pixelRatio*=.875;}],['çözünürlük %65',()=>{S.pixelRatio*=.85;}]];
 const WIN=48,ring=new Float32Array(WIN),KEY='sow3d_kalite';let ri=0,rn=0,last=0,wait=0,lvl=0,q0=null;
 let upT=0,loadT=performance.now();const failed=new Map();   // failed: basamak → tekrar denenebileceği an
 const setLevel=n=>{const q=S.quality;RENDER_PLUS.setQuality(q);let name='tam kalite';lvl=0;while(lvl<n){name=DOWN[lvl][0];DOWN[lvl++][1]();}window.__applySettings();return name;},save=()=>{try{localStorage.setItem(KEY,JSON.stringify({q:S.quality,l:lvl}));}catch(e){}};
 function governor(now){const d=now-last;last=now;S=window.__settings;
  if(q0!==S.quality){const first=q0===null;q0=S.quality;lvl=0;rn=0;wait=now+9000;upT=now+40000;
   // açılışta geçen seferki basamağın bir üstünden başla (bilgisayar bugün daha rahatsa kalite geri gelsin); menüden kalite seçilirse sıfırdan
   if(first&&S.autoFps){try{const j=JSON.parse(localStorage.getItem(KEY));if(j&&j.q===S.quality&&j.l>1)setLevel(Math.min(j.l-1,DOWN.length));}catch(e){}}}
  if(!S.autoFps||document.hidden||d>400||now<wait){rn=0;return;}
  if((rn&15)===0&&typeof EXT_WORLD!=='undefined'&&EXT_WORLD.stats){const e=EXT_WORLD.stats();if((e.loading||e.job)&&now-loadT<15000){rn=0;return;}if(!e.loading&&!e.job)loadT=now;}   // harita yüklenirken karar verme (en çok 15 sn)
  ring[ri=(ri+1)%WIN]=d;if(++rn<WIN)return;rn=0;const med=Float32Array.from(ring).sort()[Math.floor(WIN*.7)];api.medMs=med;
  if(med>18.5){if(lvl<DOWN.length){failed.set(lvl,now+180000);const n=setLevel(lvl+1);save();wait=now+900;upT=now+25000;console.info('Otomatik kalite: '+n+' (kare '+med.toFixed(1)+' ms)');}}
  // 25 sn sorunsuzsa bir basamak geri yükselt; o basamak az önce yetmediyse 3 dk bekle
  else if(lvl>0&&now>upT&&!(failed.get(lvl-1)>now)){const n=setLevel(lvl-1);save();wait=now+900;upT=now+25000;console.info('Otomatik kalite yükseldi: '+n);}}

 let weldT=0;
 const api={kaynakli:o=>welded.get(o)===o.geometry,setLevel,owns:o=>instSeen.has(o),fullInstances,cullInstances,weldStat,prepare(){weldScan(1e9);weldScan(1500);},get inst(){return drawnI+'/'+totalI+' ('+INST.length+')';},set eleme(v){instOn=v;if(!v)for(const E of INST)put(E,true);},frame(){const now=performance.now();updateLod();cull(now);cullInstances();if(now>weldT){weldT=now+150;weldScan(3);}governor(now);},groundTris:0,medMs:0,get hidden(){return hidden;},get level(){return lvl;}};
 return api;
})();
window.__hiz=HIZ;
