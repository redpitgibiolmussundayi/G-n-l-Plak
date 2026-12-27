// Stuttgart Open World — Ağaçlar
// Gövde+dallar (prosedürel boru) + alfa kesimli yaprak kartları (canvas atlas), küresel normaller,
// tür başına InstancedMesh, yakın/uzak LOD. Konumlar data/map.js M.trees [x,y,taç yarıçapı] (DOP20).
// Not: Dosyalar klasik <script> olarak sırayla yüklenir; üst seviye const/let'ler ortak (global) kapsamdadır.
{
const T=M.trees,n=T.length;
const rng=s=>()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};
const hash=i=>Math.abs(Math.sin(i*12.9898+78.233)*43758.5453)%1;
const HEX=h=>'#'+h.toString(16).padStart(6,'0');

/* ---------- türler (renkler sRGB, yaz sonu yeşili) ---------- */
const SP=[
 {name:'cinar',     trunkH:1.00,cr:[1,.78,1],  cards:120,size:.95,leaf:'plane',   cols:[0x4f6b2c,0x5f7a30,0x6f8a3a,0x7d9440],bark:'plane', barkCol:0x8a8473,w:34},
 {name:'cinar_budanmis',trunkH:0.80,cr:[1.05,.55,1.05],cards:130,size:.85,leaf:'plane',cols:[0x4f6b2c,0x5f7a30,0x6f8a3a,0x7d9440],bark:'plane',barkCol:0x8a8473,w:0,pruned:true},
 {name:'hlamur',    trunkH:0.85,cr:[.95,.95,.95],cards:130,size:.8,leaf:'linden', cols:[0x44652a,0x54742e,0x66843a,0x76923f],bark:'dark',  barkCol:0x4b4238,w:22},
 {name:'kestane',   trunkH:0.80,cr:[1.05,.85,1.05],cards:110,size:1.1,leaf:'chestnut',cols:[0x3d5e26,0x4b6c2b,0x5b7c31,0x6a8a37],bark:'dark',barkCol:0x544537,w:16},
 {name:'akcaagac',  trunkH:0.85,cr:[.9,.9,.9],  cards:120,size:.85,leaf:'maple',  cols:[0x58762f,0x688738,0x7a9a40,0x8aa648],bark:'dark',  barkCol:0x6a5e50,w:10},
];

/* ---------- dokular ---------- */
function leafPath(g,kind,s){ // (0,0) merkez, yukarı +y ucu
 g.beginPath();
 if(kind==='linden'){g.moveTo(0,-s);g.bezierCurveTo(s*.9,-s*.5,s*.8,s*.6,0,s);g.bezierCurveTo(-s*.8,s*.6,-s*.9,-s*.5,0,-s);}
 else if(kind==='chestnut'){g.moveTo(0,s*1.3);g.bezierCurveTo(s*.55,s*.5,s*.5,-s*.8,0,-s*1.3);g.bezierCurveTo(-s*.5,-s*.8,-s*.55,s*.5,0,s*1.3);}
 else{ // plane / maple: loblu
  const L=5;for(let i=0;i<=L*2;i++){const a=i/(L*2)*Math.PI*2,r=(i%2?.55:1)*s;const x=Math.cos(a)*r,y=Math.sin(a)*r;i?g.lineTo(x,y):g.moveTo(x,y);}
 }
 g.closePath();
}
function leafAtlas(sp,seed){
 const N=512,C=256,mk=()=>{const c=document.createElement('canvas');c.width=c.height=N;return c;};
 const cc=mk(),ca=mk(),gc=cc.getContext('2d'),ga=ca.getContext('2d');
 gc.fillStyle=HEX(sp.cols[0]);gc.fillRect(0,0,N,N);ga.fillStyle='#000';ga.fillRect(0,0,N,N);
 const R=rng(seed);
 for(let cell=0;cell<4;cell++){
  const ox=(cell%2)*C+C/2,oy=(cell>>1)*C+C/2;
  const cnt=sp.leaf==='chestnut'?80:150;
  // arkadan öne: koyu -> açık
  for(let i=0;i<cnt;i++){
   const t=i/cnt,a=R()*6.283,d=Math.sqrt(R())*(C*.42);
   const x=ox+Math.cos(a)*d,y=oy+Math.sin(a)*d*.95;
   const s=(sp.leaf==='linden'?8.5:sp.leaf==='chestnut'?7.5:10)*(.8+R()*.5),rot=R()*6.283;
   // kenar koyulaşması + yukarı sağ aydınlık
   const edge=d/(C*.42),up=(-(y-oy)+(x-ox)*.4)/(C*.42);
   const ci=Math.max(0,Math.min(3,Math.floor(t*2+ (up+1)*.8+R()*.9 - edge*1.2)));
   [[gc,0],[ga,1]].forEach(([g,al])=>{
    g.save();g.translate(x,y);g.rotate(rot);
    if(cx_clip(g,x,y,cell,C)){}
    leafPath(g,sp.leaf,s);
    if(al){g.fillStyle='#fff';g.fill();}
    else{g.fillStyle=HEX(sp.cols[ci]);g.fill();g.strokeStyle='rgba(20,35,10,.35)';g.lineWidth=1;g.stroke();
     g.beginPath();g.moveTo(0,-s*.8);g.lineTo(0,s*.8);g.strokeStyle='rgba(230,240,170,.25)';g.stroke();}
    g.restore();});
  }
 }
 const tc=new THREE.CanvasTexture(cc),ta=new THREE.CanvasTexture(ca);
 [tc,ta].forEach(t=>{t.anisotropy=4;});tc.encoding=THREE.sRGBEncoding;
 return {map:tc,alpha:ta};
}
function cx_clip(){return false;}
function barkTex(sp,seed){
 const W=128,H=256,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d'),R=rng(seed);
 g.fillStyle=HEX(sp.barkCol);g.fillRect(0,0,W,H);
 if(sp.bark==='plane'){ // çınar: krem/yeşil-gri benekler
  const cols=['#b9b59b','#cfc9ae','#7d8267','#9aa07f','#6f6b5a','#d8d2b8'];
  for(let i=0;i<70;i++){const x=R()*W,y=R()*H,w=8+R()*26,h=8+R()*24;g.fillStyle=cols[Math.floor(R()*cols.length)];g.globalAlpha=.55+R()*.4;
   g.beginPath();g.ellipse(x,y,w,h,R()*3,0,6.283);g.fill();g.ellipse&&0;
   // dikişsiz tekrar
   g.beginPath();g.ellipse(x-W,y,w,h,0,0,6.283);g.fill();g.beginPath();g.ellipse(x+W,y,w,h,0,0,6.283);g.fill();}
  g.globalAlpha=1;
 }else{ // dikey çatlaklı koyu kabuk
  for(let i=0;i<46;i++){const x=R()*W,w=1+R()*3;g.fillStyle=R()<.5?'rgba(20,14,8,.55)':'rgba(150,130,105,.35)';
   g.fillRect(x,0,w,H);g.fillRect(x-W,0,w,H);}
 }
 g.globalAlpha=1;for(let i=0;i<600;i++){g.fillStyle=`rgba(${R()<.5?'0,0,0':'255,255,240'},${.04+R()*.07})`;g.fillRect(R()*W,R()*H,1+R()*2,1+R()*6);}
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.encoding=THREE.sRGBEncoding;t.anisotropy=4;return t;
}

/* ---------- gövde + dallar (birim: taç yarıçapı = 1) ---------- */
function tube(P,pts,rad,sides,vScale,R){ // pts: [Vector3], rad: [r] -> P'ye ekler
 const base=P.pos.length/3,N=pts.length;
 for(let i=0;i<N;i++){
  const a=pts[Math.max(0,i-1)],b=pts[Math.min(N-1,i+1)];const tg=new THREE.Vector3().subVectors(b,a).normalize();
  const up=Math.abs(tg.y)>.9?new THREE.Vector3(1,0,0):new THREE.Vector3(0,1,0);
  const u=new THREE.Vector3().crossVectors(tg,up).normalize(),v=new THREE.Vector3().crossVectors(tg,u).normalize();
  for(let j=0;j<=sides;j++){const an=j/sides*6.283,cs=Math.cos(an),sn=Math.sin(an);
   const nx=u.x*cs+v.x*sn,ny=u.y*cs+v.y*sn,nz=u.z*cs+v.z*sn;
   const rr=rad[i]*(1+(j%2?.05:-.03));
   P.pos.push(pts[i].x+nx*rr,pts[i].y+ny*rr,pts[i].z+nz*rr);P.nor.push(nx,ny,nz);P.uv.push(j/sides*(rad[0]>.05?1:.5),pts[i].y*vScale);}
 }
 for(let i=0;i<N-1;i++)for(let j=0;j<sides;j++){const a=base+i*(sides+1)+j,b=a+sides+1;P.idx.push(a,b,a+1,a+1,b,b+1);}
}
function buildTree(sp,seed,lod){
 const R=rng(seed),P={pos:[],nor:[],uv:[],idx:[]},V=(x,y,z)=>new THREE.Vector3(x,y,z);
 const th=sp.trunkH,tips=[];
 const lean=(R()-.5)*.08,lz=(R()-.5)*.08,rb=sp.pruned?.11:.075;
 const pts=[],rad=[];const seg=6;
 for(let i=0;i<=seg;i++){const t=i/seg;pts.push(V(lean*t*t*2+Math.sin(t*3+seed)*.015,t*th,lz*t*t*2));rad.push(rb*(1-t*.38)*(i===0?1.35:1));}
 tube(P,pts,rad,lod?6:9,.7,R);
 const top=pts[seg],nb=sp.pruned?4:3+(R()<.5?1:0),a0=R()*6.28;
 const ccy=th+sp.cr[1]*.62; // taç merkezi
 for(let b=0;b<nb;b++){
  const a=a0+b/nb*6.283+(R()-.5)*.5,len=(sp.pruned?.55:.6)+R()*.2,rise=sp.pruned?.42:.6+R()*.25;
  const bp=[],br=[];
  for(let i=0;i<=4;i++){const t=i/4;bp.push(V(top.x+Math.cos(a)*len*t*sp.cr[0]*.9+Math.sin(t*4+b)*.03,top.y+rise*Math.pow(t,.8)*sp.cr[1]-t*t*.05,top.z+Math.sin(a)*len*t*sp.cr[2]*.9));br.push(rb*.62*(1-t*.8)+.006);}
  tube(P,bp,br,lod?5:7,.7,R);tips.push(bp[4],bp[3]);
  // alt dal
  if(!sp.pruned){const s0=bp[2],a2=a+(R()-.5)*1.4;const sp2=[],sr=[];for(let i=0;i<=3;i++){const t=i/3;sp2.push(V(s0.x+Math.cos(a2)*.4*t,s0.y+.35*t,s0.z+Math.sin(a2)*.4*t));sr.push(rb*.3*(1-t*.8)+.005);}tube(P,sp2,sr,5,.7,R);tips.push(sp2[3]);}
 }
 const trunk=new THREE.BufferGeometry();
 trunk.setAttribute('position',new THREE.Float32BufferAttribute(P.pos,3));trunk.setAttribute('normal',new THREE.Float32BufferAttribute(P.nor,3));
 trunk.setAttribute('uv',new THREE.Float32BufferAttribute(P.uv,2));trunk.setIndex(P.idx);

 // yaprak kartları
 const cnt=Math.round(sp.cards*(lod?.3:1)),sz=sp.size*(lod?1.55:1);
 const pos=[],nor=[],uv=[],col=[],idx=[];
 const cen=V(0,ccy,0),CR=sp.cr;
 for(let k=0;k<cnt;k++){
  let p;
  if(k<tips.length*2&&k%2===0&&tips.length){p=tips[(k>>1)%tips.length].clone().add(V((R()-.5)*.5,(R()-.2)*.35,(R()-.5)*.5));}
  else{ // elipsoit kabuğa yakın nokta
   const u=R()*2-1,a=R()*6.283,rr=Math.sqrt(1-u*u),m=Math.pow(R(),.38);
   p=V(rr*Math.cos(a)*CR[0]*m,cen.y+u*CR[1]*m,rr*Math.sin(a)*CR[2]*m);
   if(p.y<th+.25)p.y=th+.25+R()*.3; // gövdenin altına sarkmasın
  }
  // yön: rasgele eğik kart
  const nrm=V(R()-.5,R()-.35,R()-.5).normalize();
  const t1=new THREE.Vector3().crossVectors(nrm,Math.abs(nrm.y)>.9?V(1,0,0):V(0,1,0)).normalize(),t2=new THREE.Vector3().crossVectors(nrm,t1);
  const rot=R()*6.283,c=Math.cos(rot),s=Math.sin(rot);
  const e1=t1.clone().multiplyScalar(c).addScaledVector(t2,s),e2=t2.clone().multiplyScalar(c).addScaledVector(t1,-s);
  const w=sz*(.7+R()*.5)*.5;
  const cell=Math.floor(R()*4),u0=(cell%2)*.5,v0=(cell>>1)*.5;
  // küresel normal (merkezden dışa), alt kısım hafif aşağı bakmasın
  const sn=p.clone().sub(cen);sn.x/=CR[0];sn.y/=CR[1];sn.z/=CR[2];const rl=Math.min(1,sn.length());sn.normalize();sn.y=sn.y*.8+.25;sn.normalize();
  // AO: alt ve iç kısım koyu
  const ao=Math.max(.4,Math.min(1,.46+.4*((sn.y+1)/2)+.4*rl*rl+(R()-.5)*.12));
  const b0=pos.length/3;
  [[-1,-1,0,0],[1,-1,1,0],[1,1,1,1],[-1,1,0,1]].forEach(([sx,sy,uu,vv])=>{
   pos.push(p.x+(e1.x*sx+e2.x*sy)*w,p.y+(e1.y*sx+e2.y*sy)*w,p.z+(e1.z*sx+e2.z*sy)*w);
   nor.push(sn.x,sn.y,sn.z);uv.push(u0+uu*.5,v0+vv*.5);col.push(ao,ao,ao);});
  idx.push(b0,b0+1,b0+2,b0,b0+2,b0+3);
 }
 const leaf=new THREE.BufferGeometry();
 leaf.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));leaf.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));
 leaf.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));leaf.setAttribute('color',new THREE.Float32BufferAttribute(col,3));leaf.setIndex(idx);
 return {trunk,leaf,top:ccy+CR[1]};
}

/* ---------- malzemeler ---------- */
const wind={value:0};
function windPatch(mat){
 mat.onBeforeCompile=sh=>{
  sh.uniforms.uWind=wind;
  sh.vertexShader='uniform float uWind;\n'+sh.vertexShader.replace('#include <begin_vertex>',
   `#include <begin_vertex>
   #ifdef USE_INSTANCING
   float ph=instanceMatrix[3].x*.37+instanceMatrix[3].z*.23;
   #else
   float ph=0.;
   #endif
   float amp=.035*max(0.,position.y-.6);
   transformed.x+=sin(uWind*1.7+ph+position.y*2.3+position.z*3.1)*amp;
   transformed.z+=sin(uWind*1.3+ph*1.3+position.x*2.7+position.y*1.9)*amp*.8;`);
  // küresel normallerin arka yüzde ters dönmemesi için çift taraflı aydınlatmayı tek yüne zorla
  sh.vertexShader=sh.vertexShader.replace(/gl_FrontFacing/g,'true');
  sh.fragmentShader=sh.fragmentShader.replace(/gl_FrontFacing/g,'true');
  // kamera ile oyuncu arasına giren yapraklar noktalı biçimde kaybolur (kamera tacın içinde kalmasın)
  sh.fragmentShader=sh.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\n{float ld=1.0/gl_FragCoord.w;if(ld<10.5){float lh=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(0.06711056,0.00583715))));if(lh>=smoothstep(7.0,10.5,ld))discard;}}');
 };
}
const mats={};
SP.forEach((sp,si)=>{
 const at=leafAtlas(sp,1000+si*77);
 const lm=new THREE.MeshLambertMaterial({map:at.map,alphaMap:at.alpha,alphaTest:.5,vertexColors:true,side:THREE.DoubleSide});windPatch(lm);
 const bm=new THREE.MeshLambertMaterial({map:barkTex(sp,2000+si*31)});
 mats[sp.name]={leaf:lm,bark:bm};
});

/* ---------- şablonlar ve instance'lar ---------- */
const VAR=3; // tür başına varyant sayısı
const S=SP.map((sp,si)=>{
 const vs=[];for(let v=0;v<VAR;v++){vs.push({hi:buildTree(sp,si*100+v*13+5,false),lo:buildTree(sp,si*100+v*13+5,true)});}
 return vs;});
// tür ataması
const kind=new Array(n),vari=new Array(n),M4=new Array(n),tint=new Array(n);
const total=SP.reduce((a,s)=>a+s.w,0);
const m=new THREE.Matrix4(),q=new THREE.Quaternion(),sc=new THREE.Vector3(),pp=new THREE.Vector3(),Y=new THREE.Vector3(0,1,0),col=new THREE.Color();
T.forEach((t,i)=>{
 const h=hash(i)*total;let a=0,k=0;for(let j=0;j<SP.length;j++){a+=SP[j].w;if(h<a){k=j;break;}}
 const centre=Math.hypot(t[0]+50,t[1]-50)<260;
 if(centre&&t[2]<4.8&&hash(i+.5)<.55)k=1; // meydan çevresi: budanmış çınar sıraları
 kind[i]=k;vari[i]=Math.floor(hash(i*3.1)*VAR);
 const r=Math.max(2.4,t[2]*1.0),gz=hAt(t[0],t[1]);
 const hs=r*(1+(hash(i*7.7)-.5)*.14);
 m.compose(pp.set(t[0],gz-.1,-t[1]),q.setFromAxisAngle(Y,hash(i*5.3)*6.283),sc.set(hs,hs*(.92+hash(i*2.2)*.2),hs));M4[i]=m.clone();
 col.setHSL(0,0,1);const g=.88+hash(i*9.1)*.24;tint[i]=new THREE.Color(g*(.97+hash(i*1.3)*.06),g,g*(.92+hash(i*4.4)*.1));
});
const LOD_D=110,groups=[];
SP.forEach((sp,si)=>{for(let v=0;v<VAR;v++){
 const ids=[];for(let i=0;i<n;i++)if(kind[i]===si&&vari[i]===v)ids.push(i);if(!ids.length)continue;
 const mk=(geo,mat,cast,ic)=>{const im=new THREE.InstancedMesh(geo,mat,ids.length);im.frustumCulled=false;im.castShadow=cast;im.receiveShadow=true;im.count=0;im.userData.sabitGolge=true;   // LOD yenilemesi (110 m) yakın gölgeyi değiştirmez
  
  if(ic)im.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(ids.length*3),3);scene.add(im);return im;};
 const lmat=mats[sp.name].leaf.clone();lmat.color.setRGB(...[[1,1,1],[.9,.93,.86],[1.08,1.04,.92]][v]);windPatch(lmat);
 const tr=mk(S[si][v].hi.trunk,mats[sp.name].bark,true),trl=mk(S[si][v].lo.trunk,mats[sp.name].bark,false);
 const lh=mk(S[si][v].hi.leaf,lmat,true,false),ll=mk(S[si][v].lo.leaf,lmat,true,false);
 groups.push({ids,tr,trl,lh,ll});}});
const cv=new THREE.Vector3();
function refresh(){
 const cx=camera.position.x,cz=camera.position.z;
 groups.forEach(g=>{let nh=0,nl=0;
  g.ids.forEach(i=>{const e=M4[i].elements,d=Math.hypot(e[12]-cx,e[14]-cz),near=d<LOD_D;
   if(near){g.tr.setMatrixAt(nh,M4[i]);g.lh.setMatrixAt(nh,M4[i]);nh++;}
   else{g.trl.setMatrixAt(nl,M4[i]);g.ll.setMatrixAt(nl,M4[i]);nl++;}});
  g.tr.count=g.lh.count=nh;g.trl.count=g.ll.count=nl;
  [g.tr,g.trl,g.lh,g.ll].forEach(o=>{o.instanceMatrix.needsUpdate=true;if(o.instanceColor)o.instanceColor.needsUpdate=true;});});
}
refresh();
let lx=1e9,lz=1e9;
(function tick(){const p=camera.position;if(Math.hypot(p.x-lx,p.z-lz)>12){lx=p.x;lz=p.z;refresh();}wind.value=performance.now()/1000;requestAnimationFrame(tick);})();
window.__trees={refresh,groups,S,mats,windPatch};
}
