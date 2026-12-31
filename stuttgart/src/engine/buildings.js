// Stuttgart Open World — LoD2 binalarından duvar/çatı mesh'leri
// Not: Dosyalar klasik <script> olarak sırayla yüklenir; üst seviye const/let'ler ortak (global) kapsamdadır.
/* ---------- buildings ---------- */
const wallPos=[],wallNor=[],wallUv=[],wallCol=[],roofPos=[],roofNor=[],roofUv=[];
const GW=X1-X0,GH=Y1-Y0;
function addWall(f,bp,zo){const pts=[];for(let k=0;k<f.length;k+=3)pts.push(new THREE.Vector3(f[k],f[k+1],f[k+2]+zo));
 const {n,tris}=triangulate(pts);const h=new THREE.Vector3(-n.y,n.x,0);if(h.lengthSq()<1e-6)h.set(1,0,0);h.normalize();
 const fw=facadeWall(pts,h,zo,bp);   // cephe UV/öznitelikleri: src/textures/facade.js
 for(const t0 of tris){const A=pts[t0[0]],Bv=pts[t0[1]],Cv=pts[t0[2]];const cr=new THREE.Vector3().subVectors(Bv,A).cross(new THREE.Vector3().subVectors(Cv,A));const t=cr.dot(n)>=0?t0:[t0[0],t0[2],t0[1]];for(const i of t){const p=pts[i];wallPos.push(p.x,p.z,-p.y);wallNor.push(n.x,n.z,-n.y);facadeVertex(p,zo,fw,wallUv);}}}
function addRoof(f,zo){const pts=[];for(let k=0;k<f.length;k+=3)pts.push(new THREE.Vector3(f[k],f[k+1],f[k+2]+zo));
 const {n,tris}=triangulate(pts);let nn=n.clone();if(nn.z<0)nn.negate();
 for(const t of tris){const tri=t.map(i=>pts[i]);const e1=tri[1].clone().sub(tri[0]),e2=tri[2].clone().sub(tri[0]);const fz=e1.x*e2.y-e1.y*e2.x;const ord=fz>=0?[0,1,2]:[0,2,1];
  for(const i of ord){const p=tri[i];roofPos.push(p.x,p.z,-p.y);roofNor.push(nn.x,nn.z,-nn.y);roofUv.push((p.x-X0)/GW,(p.y-Y0)/GH);}}}
for(const b of M.buildings){const bp=facadeBuilding(b);for(const f of b.w)addWall(f,bp,b.z);for(const f of b.r)addRoof(f,b.z);}
function mkGeo(pos,nor,uv,col){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));if(col)g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));return g;}
const wallGeo=mkGeo(wallPos,wallNor,wallUv);facadeAttach(wallGeo);
const wallMat=facadeMaterial();
const walls=new THREE.Mesh(wallGeo,wallMat);walls.castShadow=walls.receiveShadow=true;scene.add(walls);
const roofMat=new THREE.MeshLambertMaterial({color:0xffffff,side:THREE.DoubleSide});
const roofs=new THREE.Mesh(mkGeo(roofPos,roofNor,roofUv),roofMat);roofs.castShadow=roofs.receiveShadow=true;scene.add(roofs);
for(const a of [wallPos,wallNor,wallUv,wallCol,roofPos,roofNor,roofUv])a.length=0;   // ham listeler artık gereksiz
