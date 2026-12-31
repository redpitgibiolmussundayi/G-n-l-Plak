/* =====================================================================================================
 LBBW (Kurt-Georg-Kiesinger-Platz), Steinerner Hof ve Bridge/Ramp. Kaynak: docs/lbbw-foto-referans.md (foto 1131, 1136, 1140, 1142,
 1182, 1239, 1240; fotoğraflar yalnız model için, doku olarak kullanılmadı; logo yok).
 Plan ve yükseklik: LoD2 karosu 3_1 (#19 kavisli cephe, #57 kama, #96, #2, #27, #6, #77). LoD2'nin yalnız açıkta kalan DUVARLARI gizlenir
 ve yerine detaylı cephe çizilir; çatılar LoD2'den kalır.
 ANNAHME: meydan/avlu kotu 1,55 · açık kat yüksekliği 9,4 m · kolon/lamel aralığı ve ölçüleri · vitrin derinliği 4,8 m · geçidin yeri ·
   rampa üst kotu 4,5 · silindir yüksekliği 9,5 m · #6 kanadı altındaki boşluk derinliği 7 m (arkası cam duvar) · şantiye çiti/konteyner yeri.
 Wasser Hof modellenmedi.
 OYNANIŞ: collision.js → LBBW.blocked(x,y,z) (true/false/null) ve LBBW.floorH(x,y,z) (kot/null).
===================================================================================================== */
const LBBW=(function(){
 'use strict';
 const Z0=1.55,CEIL=Z0+9.4,TOP19=32.48,TOP57=37.36,ZT=4.5;
 const S={ready:false,tris:0,meshes:0,Z0,CEIL,floorH,blocked,onRamp:null,rampPath:null,hidden:0};

 /* ---------- plan (dünya x,y) ---------- */
 const FRONT=[[-49.2,844.1],[-44.4,843.6],[-36.4,842.3],[-29.5,840.5],[-22.8,838.4],[-16.2,835.7],[-9.8,832.6],[-3.7,829.1],[2.6,824.9],[8.6,820.2]];
 const F57=[[8.6,820.2],[7.1,817.6],[9,815.9],[11.7,813.4],[14.3,810.8],[17.7,807.1]];
 const GLEIS=[[17.7,807.1],[33.1,832.6],[39,842.4]];
 const WEST19=[[-40.4,858.8],[-49.2,844.1]],NOTCH=[[-37.7,866.7],[-41.9,859.7],[-40.4,858.8]];
 const BACK19=[[17.1,834.2],[-0.6,844.8],[-10.9,851.1],[-36.2,865.8]];
 const W57=[[26.9,850.5],[17.1,834.2],[8.6,820.2]];
 const W96=[[55,897.1],[48.4,886.1],[39.6,871.5],[35.1,864.1],[26.9,850.5]];
 const W6=[[18.4,919.1],[55,897.1]];
 const W2=[[-0.6,844.8],[18.4,919.1]];
 const W77W=[[1.9,929],[-28.6,878.4],[-36,866.2]];   // batı dış yüzü (1131: lamelli taş cephe)
 const W77=[[-23.6,858.7],[-10.8,879.9],[14.3,921.6],[18.4,919.1]];
 const W27=[[48.4,886.1],[38.8,892.8],[31,885.7],[31.4,885],[35.1,864.1]];
 // açık alt kat: ön vitrin çizgisi (cepheden 4,8 m içeride) ve geçidin batı duvarı
 const GL=[[-43,848.4],[-36,847],[-29,845.2],[-22,842.8],[-15,840],[-8,836.4],[-3.2,834.4]];
 const WGL=[[-37.4,857],[-43,848.4]];
 const PASSW=[[-3.2,834.4],[-4.5,847.2]];
 const ALC=[[18.4,919.1],[22,925.1],[58.6,903.1],[55,897.1]];   // #6 kanadı altı
 // yürünebilir dış hat (meydan + kolonlu kat + geçit + Steinerner Hof + kanat altı)
 const OPEN=[[-53,822],[-48,803],[-38,791],[-18,788],[-7,794],[3,801],[9,804.5],[17.2,806.8],
  [14.3,810.8],[11.7,813.4],[9,815.9],[7.1,817.6],[8.6,820.2],[17.1,834.2],[26.9,850.5],[35.1,864.1],[31.4,885],[31,885.7],[38.8,892.8],[48.4,886.1],[55,897.1],
  [58.6,903.1],[22,925.1],[18.4,919.1],[-0.6,844.8],[-4.5,847.2],[-3.2,834.4],...GL.slice(0,-1).reverse(),[-37.4,857],[-40.4,858.8],[-52,857],[-60,842],[-56,828]];
 // Bina altı geçit (Çıkış D/E, PDF s. 10–12: p8, p9) avludan Gleis 1 tarafına + Service-Gebäude önündeki alan. OSM yolu + DOP20. ANNAHME: geçit eni ~8 m, tavan = açık kat (video 7:01–7:14: yüksek geçit, siyah yuvarlak kolonlar), asansör kabini
 const PA=[26.9,850.5],PB=[31.3,857.8],PC=[39,842.4],PD=[35,835.8],PZ=CEIL-.02;
 const PASS=[PD,PC,[39.6,843.2],PB,[30.6,858.4],[25.9,851.2],PA],PASS0=[PD,PC,PB,PA];
 const YARD=[[34.6,836.2],[39.4,843.2],[45,839.2],[43.1,832],[42.4,822.6],[52.2,815],[47,807.9],[33.5,810.2],[28.4,817.5],[30.6,828.6],[33.1,832.6]];
 const inOpen=(x,y)=>pip(OPEN,x,y)||pip(PASS,x,y)||pip(YARD,x,y);
 const LIFT=[33.6,840.6,.516,.857,1.5,1.1];   // asansör: merkez, eksen, yarı ölçüler (OSM iki nokta)
 const SERV=[[42.8,822.2],[48,830],[57.8,824.4],[52.6,815.6]];   // Service-Gebäude (DOP20), peronun 9,3 m üstü (ÖLÇÜM 2023)
 const SOFFIT=[...FRONT,[17.1,834.2],[-0.6,844.8],[-4.5,847.2],[-3.2,834.4],...GL.slice(0,-1).reverse(),[-37.4,857],[-40.4,858.8]];
 // güney kenar: altı çukur, buradan düşülmez (boydan boya çit)
 const EDGE=[[-53,822],[-48,803],[-38,791],[-18,788],[-7,794],[3,801],[9,804.5],[17.2,806.8]];

 /* ---------- yol (polyline) yardımcıları: bina solda → dışa normal (ty,-tx) ---------- */
 function Path(p){const c=[0];for(let i=1;i<p.length;i++)c.push(c[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));
  const L=c[c.length-1];return {p,c,L,at(s,off){let i=1;while(i<p.length-1&&c[i]<s)i++;const a=p[i-1],b=p[i],l=c[i]-c[i-1],k=(s-c[i-1])/l,tx=(b[0]-a[0])/l,ty=(b[1]-a[1])/l,o=off||0;
    return {x:a[0]+(b[0]-a[0])*k+ty*o,y:a[1]+(b[1]-a[1])*k-tx*o,tx,ty,nx:ty,ny:-tx};},
   cuts(s0,s1){const r=[s0];for(const v of c)if(v>s0+.05&&v<s1-.05)r.push(v);r.push(s1);return r;}};}
 function pip(f,x,y){let c=false;for(let i=0,j=f.length-1;i<f.length;j=i++){const a=f[i],b=f[j];if(((a[1]>y)!==(b[1]>y))&&(x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0]))c=!c;}return c;}
 function segD(p,x,y){let d=1e9;for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1)));d=Math.min(d,Math.hypot(x-a[0]-dx*t,y-a[1]-dy*t));}return d;}

 /* ---------- engeller: kolonlar, silindir, konteyner, dubalar ---------- */
 const FP=Path(FRONT);
 const COLS=[];   // [x,y,yarıçap,kare?,tx,ty]
 {const c=FP.at(1.3,-1.1);COLS.push([c.x,c.y,.68,0]);
  for(const s of [8.5,15.5,22.5,29.5,36.5,43.5]){const q=FP.at(s,-.9);COLS.push([q.x,q.y,.62,1,q.tx,q.ty]);}
  for(const s of [51,58]){const q=FP.at(s,-1.1);COLS.push([q.x,q.y,.55,0]);}
  COLS.push([1,843,.6,0],[10,837.8,.6,0],[36.2,844.6,.5,0],[29.4,848.6,.5,0]);
  const B=Path(W6);for(const s of [5,17,29,39])COLS.push([B.at(s,-.9).x,B.at(s,-.9).y,.65,0]);}
 const CYL=[13,884,1.75];
 const BOXES=[[-14,800.2,-3,3.05,1.3]];   // konteyner: merkez, açı°, yarı boy, yarı en
 const BOLL=[];for(let i=0;i<10;i++){const t=i/9;BOLL.push([21.6+t*3.4,878+t*31]);}
 function solidAt(x,y){
  for(const c of COLS)if(Math.abs(x-c[0])<1.2&&Math.abs(y-c[1])<1.2&&Math.hypot(x-c[0],y-c[1])<c[2]+.28)return true;
  if(Math.hypot(x-CYL[0],y-CYL[1])<CYL[2]+.3)return true;
  for(const b of BOXES){const a=b[2]*Math.PI/180,dx=x-b[0],dy=y-b[1],u=dx*Math.cos(a)+dy*Math.sin(a),v=-dx*Math.sin(a)+dy*Math.cos(a);if(Math.abs(u)<b[3]+.3&&Math.abs(v)<b[4]+.3)return true;}
  for(const b of BOLL)if(Math.hypot(x-b[0],y-b[1])<.42)return true;
  {const dx=x-LIFT[0],dy=y-LIFT[1];if(Math.abs(dx*LIFT[2]+dy*LIFT[3])<LIFT[4]+.3&&Math.abs(dy*LIFT[2]-dx*LIFT[3])<LIFT[5]+.3)return true;}
  if(pip(SERV,x,y)||segD(SERV.concat([SERV[0]]),x,y)<.35)return true;
  return false;}

 /* ---------- Bridge/Ramp ---------- */
 const RP=Path([[17.5,876],[21,903],[22,914],[22.5,920.5]]),RLEN=RP.c[2],RHW=1.25;   // iç genişlik 2,5
 S.rampPath=RP;S.cols=COLS;
 const rampH=s=>Z0+(ZT-Z0)*Math.max(0,Math.min(1,s/RLEN));
 function rampLoc(x,y){let best=null;for(let i=1;i<RP.p.length;i++){const a=RP.p[i-1],b=RP.p[i],l=RP.c[i]-RP.c[i-1],tx=(b[0]-a[0])/l,ty=(b[1]-a[1])/l,t=(x-a[0])*tx+(y-a[1])*ty,n=(x-a[0])*ty-(y-a[1])*tx;
   const tc=Math.max(i===1?-3:0,Math.min(i===RP.p.length-1?l+3:l,t)),d=Math.hypot(t-tc,n);if(!best||d<best.d)best={d,n:Math.abs(n),s:RP.c[i-1]+t};}return best;}
 function onRamp(x,y,z){if(x<10||x>30||y<870||y>926||z==null)return null;const r=rampLoc(x,y);
  return r.n<RHW+.05&&r.s>=-.05&&r.s<=RP.L+.05&&Math.abs(z-rampH(r.s))<1.1?r:null;}
 S.onRamp=onRamp;

 /* ---------- çarpışma / zemin ---------- */
 const BB=[-62,62,780,930],inBB=(x,y)=>x>BB[0]&&x<BB[1]&&y>BB[2]&&y<BB[3];
 const BODY=[[0,0],[.3,0],[-.3,0],[0,.3],[0,-.3]];
 function blocked(x,y,z){if(!S.ready||z==null||!inBB(x,y)||z<Z0-1.6||z>8||typeof P==='undefined')return null;
  const cur=onRamp(P.x,P.y,z),r=rampLoc(x,y);
  if(cur){                                                   // rampada: korkuluklar ve üst uç bariyeri
   if(r.s<0.3&&cur.s<1.5)return r.n<RHW-.28?false:true;
   return r.n<RHW-.28&&r.s<=RP.L-.35?false:true;}
  if(r.s>-.35&&r.s<RP.L&&r.n<RHW+1.15){                       // rampa/havuz: yalnız alt ağızdan girilir
   return r.s<0.9&&r.n<RHW-.28?false:true;}
  if(solidAt(x,y))return true;
  if(z<Z0+1.6&&y<827&&x>-54&&x<18&&segD(EDGE,x,y)<.45)return true;
  if(!inOpen(x,y)){
   if(y<812&&x>-44&&x<9&&segD(EDGE,x,y)<6&&!(typeof HBF_GLEISE!=='undefined'&&HBF_GLEISE.inTunnel(x,y,z)))return true;
   return null;}
  for(let i=1;i<BODY.length;i++){const bx=x+BODY[i][0],by=y+BODY[i][1];if(!inOpen(bx,by)&&typeof inBld==='function'&&inBld(bx,by))return true;}
  return false;}
 const slabH=(x,y)=>Math.max(Z0,hAt(x,y)+.09);
 function floorH(x,y,z){if(!S.ready||z==null||!inBB(x,y))return null;
  if(onRamp(x,y,z)){const r=rampLoc(x,y);return rampH(r.s);}
  if(!inOpen(x,y))return null;const h=slabH(x,y);return z>h-1.8&&z<h+1.8?h:null;}

 /* ---------- geometri biriktirici ---------- */
 const V=(x,y,z)=>new THREE.Vector3(x,z,-y);
 const hex=h=>[(h>>16&255)/255,(h>>8&255)/255,(h&255)/255];
 const UP=new THREE.Vector3(0,1,0),DN=new THREE.Vector3(0,-1,0);
 function Acc(){this.p=[];this.n=[];this.c=[];this.t=[];}
 Acc.prototype.tri=function(a,b,c,col,uv,out){let n=b.clone().sub(a).cross(c.clone().sub(a)).normalize(),I=[0,1,2];if(out&&n.dot(out)<0){n.negate();I=[0,2,1];}
  const v=[a,b,c],U=uv||[[0,0],[0,0],[0,0]];for(const i of I){this.p.push(v[i].x,v[i].y,v[i].z);this.n.push(n.x,n.y,n.z);this.c.push(col[0],col[1],col[2]);this.t.push(U[i][0],U[i][1]);}};
 Acc.prototype.quad=function(a,b,c,d,col,uv,out){const U=uv||[[0,0],[1,0],[1,1],[0,1]];this.tri(a,b,c,col,[U[0],U[1],U[2]],out);this.tri(a,c,d,col,[U[0],U[2],U[3]],out);};
 Acc.prototype.bar=function(p,q,t,col){const d=q.clone().sub(p).normalize(),e=Math.abs(d.y)>.9?new THREE.Vector3(1,0,0):UP,e1=d.clone().cross(e).normalize(),e2=d.clone().cross(e1).normalize();
  const c=(o,i,j)=>o.clone().addScaledVector(e1,i*t).addScaledVector(e2,j*t),k=[[1,1],[-1,1],[-1,-1],[1,-1]];
  for(let i=0;i<4;i++){const j=(i+1)%4,o=e1.clone().multiplyScalar(k[i][0]+k[j][0]).addScaledVector(e2,k[i][1]+k[j][1]);this.quad(c(p,...k[i]),c(p,...k[j]),c(q,...k[j]),c(q,...k[i]),col,null,o);}};
 // kutu: merkez (x,y), eksen (tx,ty), yarı ölçüler
 Acc.prototype.box=function(x,y,tx,ty,ha,hb,z0,z1,col,uvs){const P=(a,b,z)=>V(x+tx*a-ty*b,y+ty*a+tx*b,z),k=[[-ha,-hb],[ha,-hb],[ha,hb],[-ha,hb]],u=uvs||3.6;
  for(let i=0;i<4;i++){const a=k[i],b=k[(i+1)%4],l=Math.hypot(b[0]-a[0],b[1]-a[1]),A=P(a[0],a[1],z0),B=P(b[0],b[1],z0),o=A.clone().add(B).multiplyScalar(.5).sub(V(x,y,z0));
   this.quad(A,B,P(b[0],b[1],z1),P(a[0],a[1],z1),col,[[0,z0/u],[l/u,z0/u],[l/u,z1/u],[0,z1/u]],o);}
  this.quad(P(...k[0],z1),P(...k[1],z1),P(...k[2],z1),P(...k[3],z1),col,null,UP);this.quad(P(...k[0],z0),P(...k[1],z0),P(...k[2],z0),P(...k[3],z0),col,null,DN);};
 Acc.prototype.cyl=function(x,y,r,z0,z1,col,n,cap,uv){for(let i=0;i<n;i++){const a=i/n*6.2832,b=(i+1)/n*6.2832,A=[x+Math.cos(a)*r,y+Math.sin(a)*r],B=[x+Math.cos(b)*r,y+Math.sin(b)*r],o=V(Math.cos((a+b)/2),Math.sin((a+b)/2),0);
   this.quad(V(A[0],A[1],z0),V(B[0],B[1],z0),V(B[0],B[1],z1),V(A[0],A[1],z1),col,uv?[[i/n*uv,0],[(i+1)/n*uv,0],[(i+1)/n*uv,(z1-z0)/3.6],[i/n*uv,(z1-z0)/3.6]]:null,o);
   if(cap)this.tri(V(x,y,z1),V(A[0],A[1],z1),V(B[0],B[1],z1),col,null,UP);}};

 /* ---------- cephe parçaları ---------- */
 let A=null;
 const C={stone:hex(0xd7d9da),stoneW:hex(0xe4e5e4),stoneD:hex(0xa59a97),glass:hex(0xffffff),black:hex(0x17191c),frame:hex(0x24272b),steel:hex(0x7b848d),steelD:hex(0x4c5258),
  yellow:hex(0xedc839),plank:hex(0x8a6e52),plankD:hex(0x6b5440),rust:hex(0x5b3d31),rustD:hex(0x3f2b23),red:hex(0x8e2f2a),white:hex(0xeceeef),lamp:hex(0xfff4d6),water:hex(0x10181c),
  ylw:hex(0xe0b21e),rd:hex(0xc0392b),blu:hex(0x2f78c4),canvas:hex(0xd8d4ca),wire:hex(0x9aa0a6),door:hex(0x8d969d)};
 const wq=(acc,F,s0,s1,z0,z1,off,col,uv,dirSign)=>{const c=F.cuts(s0,s1);for(let i=1;i<c.length;i++){const a=F.at(c[i-1]+1e-4,off),b=F.at(c[i]-1e-4,off),o=V(a.nx,a.ny,0).multiplyScalar(dirSign||1);
   acc.quad(V(a.x,a.y,z0),V(b.x,b.y,z0),V(b.x,b.y,z1),V(a.x,a.y,z1),col,uv?uv(c[i-1],c[i],z0,z1):null,o);}};
 const stoneUV=(s0,s1,z0,z1)=>[[s0/3.6,z0/3.6],[s1/3.6,z0/3.6],[s1/3.6,z1/3.6],[s0/3.6,z1/3.6]];
 const stone=(F,s0,s1,z0,z1,off,col)=>{if(s1-s0>.02&&z1-z0>.02)wq(A.stone,F,s0,s1,z0,z1,off||0,col||C.stone,stoneUV);};
 // yatay yüz (lento/denizlik): off0→off1 arası, z kotunda
 const ledge=(acc,F,s0,s1,off0,off1,z,col,up)=>{const c=F.cuts(s0,s1);for(let i=1;i<c.length;i++){const a=F.at(c[i-1]+1e-4,off0),b=F.at(c[i]-1e-4,off0),d=F.at(c[i-1]+1e-4,off1),e=F.at(c[i]-1e-4,off1);acc.quad(V(a.x,a.y,z),V(b.x,b.y,z),V(e.x,e.y,z),V(d.x,d.y,z),col,null,up?UP:DN);}};
 // cam hücresi (atlas: satır 0 avlu perdesi, 1 lamel arası şerit, 2 alt kat vitrin; 4 çeşit)
 let seed=11;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
 const cellUV=(row,v)=>{const u0=v/4+.004,u1=(v+1)/4-.004,v0=1-(row+1)/4+.004,v1=1-row/4-.004;return [[u0,v0],[u1,v0],[u1,v1],[u0,v1]];};
 const glaze=(F,s0,s1,z0,z1,off,row,bw,fh)=>{if(s1-s0<.05||z1-z0<.05)return;const n=Math.max(1,Math.round((s1-s0)/bw)),m=Math.max(1,Math.round((z1-z0)/fh)),ds=(s1-s0)/n,dz=(z1-z0)/m;
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){const v=(rnd()*4)|0;wq(A.glass,F,s0+i*ds,s0+(i+1)*ds,z0+j*dz,z0+(j+1)*dz,off,C.glass,()=>cellUV(row,v));}};
 // dikey taş lameller + arkasında koyu cam şeritler
 const fins=(F,s0,s1,z0,zTop,o)=>{o=o||{};const sp=o.sp||1.28,fw=o.fw||.46,d=o.d||.55,n=Math.max(1,Math.round((s1-s0)/sp)),ds=(s1-s0)/n,zg=zTop-1.25;
  glaze(F,s0,s1,z0,zg,-d,1,ds,3.45);stone(F,s0,s1,zg,zTop-.15,-d,C.stoneD);
  ledge(A.stone,F,s0,s1,0,-d,z0,C.stoneW,true);ledge(A.stone,F,s0,s1,0,-d,zTop-.15,C.stone,true);
  for(let i=0;i<=n;i++){const s=Math.max(s0+fw/2,Math.min(s1-fw/2,s0+i*ds)),q=F.at(s,-d/2);A.stone.box(q.x,q.y,q.tx,q.ty,fw/2,d/2,z0,zTop,C.stoneW);}};
 const squares=(F,s,z,off)=>{const q=F.at(s,(off||0)+.03);A.plain.quad(V(q.x-q.tx*.28,q.y-q.ty*.28,z),V(q.x+q.tx*.28,q.y+q.ty*.28,z),V(q.x+q.tx*.28,q.y+q.ty*.28,z+.56),V(q.x-q.tx*.28,q.y-q.ty*.28,z+.56),C.frame,null,V(q.nx,q.ny,0));};
 // siyah doğramalı geri çekilmiş vitrin (2 kat)
 const shopWall=(F,z1)=>{glaze(F,0,F.L,Z0,z1,0,2,3.2,(z1-Z0)/2);
  for(let s=0;s<=F.L+.01;s+=F.L/Math.max(1,Math.round(F.L/3.2))){const q=F.at(Math.min(s,F.L),.06);A.gloss.box(q.x,q.y,q.tx,q.ty,.06,.08,Z0,z1,C.black);}
  for(const z of [Z0+.1,(Z0+z1)/2,z1-.12])for(let i=1;i<F.p.length;i++){const a=F.at(F.c[i-1]+1e-4,.07),b=F.at(F.c[i]-1e-4,.07);A.gloss.bar(V(a.x,a.y,z),V(b.x,b.y,z),.09,C.black);}};
 // avlu perdesi: mavi yansımalı cam ızgara + beyaz yatay taş bantlar + seyrek taş payeler
 const curtain=(F,z0,z1,o)=>{o=o||{};const fh=o.fh||3.5,band=o.band||.95;let z=z0;
  while(z<z1-1.2){const zt=Math.min(z1,z+fh);stone(F,0,F.L,z,Math.min(zt,z+band),.12,C.stoneW);ledge(A.stone,F,0,F.L,.12,-.05,Math.min(zt,z+band),C.stoneW,true);ledge(A.stone,F,0,F.L,.12,-.05,z,C.stoneD,false);
   if(zt-z-band>.3)glaze(F,0,F.L,z+band,zt,-.05,0,3.6,zt-z-band);z=zt;}
  stone(F,0,F.L,z,z1,.12,C.stoneW);
  if(o.pier!==0){const n=Math.floor(F.L/(o.pier||10.8));for(let i=1;i<=n;i++){const q=F.at(i*F.L/(n+1),.08);A.stone.box(q.x,q.y,q.tx,q.ty,.35,.14,z0,z1,C.stone);}}};
 const sign=(F,s,z,w,h,key,off)=>{const u=SIGN[key],n=10,c=s-w/2;for(let i=0;i<n;i++){const a=F.at(c+w*i/n,(off||0)+.07),b=F.at(c+w*(i+1)/n,(off||0)+.07),u0=u[0]+(u[2]-u[0])*i/n,u1=u[0]+(u[2]-u[0])*(i+1)/n;
   A.sign.quad(V(a.x,a.y,z),V(b.x,b.y,z),V(b.x,b.y,z+h),V(a.x,a.y,z+h),[1,1,1],[[u0,u[1]],[u1,u[1]],[u1,u[3]],[u0,u[3]]],V(a.nx,a.ny,0));}};
 // serbest duran düz levha (iki yüz): merkez, eksen, genişlik, z0, h
 const board=(x,y,tx,ty,w,z,h,key)=>{const u=SIGN[key];for(const s of [1,-1]){const nx=ty*s,ny=-tx*s,P=(a,zz)=>V(x+tx*a*s+nx*.04,y+ty*a*s+ny*.04,zz);
   A.sign.quad(P(-w/2,z),P(w/2,z),P(w/2,z+h),P(-w/2,z+h),[1,1,1],[[u[0],u[1]],[u[2],u[1]],[u[2],u[3]],[u[0],u[3]]],V(nx,ny,0));}};

 /* ---------- dokular ---------- */
 const ctex=(w,h,fn,rep)=>{const cv=document.createElement('canvas');cv.width=w;cv.height=h;fn(cv.getContext('2d'),w,h);const t=new THREE.CanvasTexture(cv);t.encoding=THREE.sRGBEncoding;t.anisotropy=8;if(rep)t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;};
 const speck=(g,w,h,n,a)=>{for(let i=0;i<n;i++){g.fillStyle=rnd()<.5?'rgba(60,60,60,'+a+')':'rgba(255,255,255,'+a+')';g.fillRect(rnd()*w,rnd()*h,1.5,1.5);}};
 const SIGN={};
 function textures(){
  const stoneT=ctex(256,256,(g,w,h)=>{const pw=w/3,ph=h/4;for(let r=0;r<4;r++)for(let k=0;k<3;k++){const v=238+((rnd()*17)|0);g.fillStyle=`rgb(${v},${v},${v})`;g.fillRect(k*pw,r*ph,pw+1,ph+1);}
   speck(g,w,h,2600,.12);g.fillStyle='rgba(90,90,95,.45)';for(let r=0;r<4;r++)g.fillRect(0,r*ph,w,1.5);for(let k=0;k<3;k++)g.fillRect(k*pw,0,1.5,h);},true);
  // zemin: 3,6 m kare, büyük koyu gri plaka
  const floorT=ctex(512,512,(g,w,h)=>{const ph=h/6,pw=w/4;for(let r=0;r<6;r++)for(let k=-1;k<5;k++){const X=k*pw+(r%2)*pw/2,v=152+((rnd()*24)|0);g.fillStyle=`rgb(${v-2},${v},${v+4})`;g.fillRect(X,r*ph,pw+1,ph+1);g.fillStyle='rgba(45,47,52,.6)';g.fillRect(X,r*ph,pw,2);g.fillRect(X,r*ph,2,ph);}speck(g,w,h,9000,.14);},true);
  const soffT=ctex(256,256,(g,w,h)=>{g.fillStyle='#dcdcda';g.fillRect(0,0,w,h);speck(g,w,h,900,.08);g.fillStyle='rgba(120,122,126,.5)';for(let i=0;i<4;i++){g.fillRect(i*64,0,1.5,h);g.fillRect(0,i*64,w,1.5);}},true);
  // cam atlası + gece pencereleri
  const draw=(night)=>(g,w,h)=>{g.fillStyle='#000';g.fillRect(0,0,w,h);
   for(let v=0;v<4;v++){const X=v*256;
    for(let row=0;row<3;row++){const Y=row*256,lit=row===2?v>0:v===2||(v===3&&row===0);
     if(!night){const gr=g.createLinearGradient(X,Y,X+(v%2?256:90),Y+256);const S_=row===0?[['#9cc0e6','#3f6fa8','#1d3452'],['#7fa9d8','#2f5688','#182c48'],['#b7d2ee','#5a86bb','#26456b'],['#5c86b6','#24456c','#152742']]:row===1?[['#4a6684','#1f2f42','#121c28'],['#2c3e52','#18242f','#0f161e'],['#6b8aac','#2b415a','#17222f'],['#3a5068','#1b2836','#101821']]:[['#55737a','#2a4148','#172428'],['#486266','#233439','#14201f'],['#769a92','#355052','#1b2b2c'],['#46585e','#243238','#141d21']];
      gr.addColorStop(0,S_[v][0]);gr.addColorStop(.45,S_[v][1]);gr.addColorStop(1,S_[v][2]);g.fillStyle=gr;g.fillRect(X,Y,256,256);
      if(row===0&&v%2){g.fillStyle='rgba(215,230,245,.22)';g.beginPath();g.moveTo(X,Y+180);g.lineTo(X+256,Y+60);g.lineTo(X+256,Y+130);g.lineTo(X,Y+250);g.fill();}
      if(row===2&&v===2){g.fillStyle='rgba(110,160,135,.35)';for(let i=0;i<9;i++)g.fillRect(X+14+i*27,Y+30,11,200);}}
     else if(lit){g.fillStyle=row===2?['#000','#a9a488','#c4d4cc','#726c55'][v]:v===2?'#d8c28a':'#5d5a48';g.fillRect(X+8,Y+(row===1?30:12),240,row===1?190:232);
      if(row===2){g.fillStyle='rgba(0,0,0,.45)';g.fillRect(X,Y+12,256,26);for(let i=0;i<7;i++)g.fillRect(X+14+rnd()*220,Y+190+rnd()*30,14+rnd()*40,50);g.fillStyle='rgba(255,255,255,.35)';for(let i=0;i<3;i++)g.fillRect(X+30+i*80,Y+48,44,6);}}
     // doğramalar
     g.fillStyle=night?'#000':row===0?'#1b222b':'#0b0d10';
     if(row===0){for(const k of [0,84,170,250])g.fillRect(X+k,Y,6,256);g.fillRect(X,Y,256,7);g.fillRect(X,Y+160,256,6);g.fillRect(X,Y+250,256,6);}
     else if(row===1){g.fillRect(X,Y,10,256);g.fillRect(X+246,Y,10,256);g.fillRect(X,Y,256,26);g.fillRect(X,Y+170,256,8);g.fillRect(X+125,Y,5,256);}
     else{g.fillRect(X,Y,8,256);g.fillRect(X+248,Y,8,256);g.fillRect(X+124,Y,8,256);g.fillRect(X,Y,256,10);g.fillRect(X,Y+74,256,7);g.fillRect(X,Y+244,256,12);}}}};
  const glassT=ctex(1024,1024,draw(false)),glassN=ctex(1024,1024,draw(true));
  // yazı atlası (logo yok, sade yazı)
  const signT=ctex(1024,512,(g,w,h)=>{g.clearRect(0,0,w,h);
   const reg=(k,X,Y,W,H)=>{SIGN[k]=[X/1024,1-(Y+H)/512,(X+W)/1024,1-Y/512];};
   const T=(t,x,y,sz,col,mw,al)=>{g.font='bold '+sz+'px Arial, sans-serif';g.textAlign=al||'center';g.textBaseline='middle';g.fillStyle=col;g.fillText(t,x,y,mw);};
   reg('name',0,0,1024,96);T('Landesbank Baden-Württemberg',512,50,70,'#2b3440',1010);
   const plate=(k,X,Y,W,H,bg,fg,lines,sz)=>{reg(k,X,Y,W,H);g.fillStyle=bg;g.fillRect(X,Y,W,H);lines.forEach((t,i)=>T(t,X+14,Y+(i+.75)*H/(lines.length+.5),sz,fg,W-24,'left'));};
   plate('info1',0,96,256,256,'#aab2b9','#20262c',['Durchgang zur','Heilbronner Straße ↗','Empfang','Sparkassenverband','Landesbank BW'],23);
   plate('info2',256,96,256,256,'#aab2b9','#20262c',['Durchgang zum','Pariser Platz ↗','Zugang Stufen','Besucherempfang','Servicecenter'],23);
   plate('way',512,96,256,128,'#f4f4f0','#1b1b1d',['Gleise 1–16  →','barrierefreier Weg'],30);
   plate('nope',512,224,256,128,'#f4f4f0','#b3261e',['Kein Durchgang','Zugang gesperrt'],30);
   plate('door',768,96,256,96,'#1d2733','#ffffff',['S-Bahn · Gleise  →'],30);
   plate('cont',768,192,256,96,'#8e2f2a','#e8d9d5',['376833  2261','BAULOG'],26);},false);
  const glowT=ctex(64,64,(g)=>{const r=g.createRadialGradient(32,32,2,32,32,31);r.addColorStop(0,'rgba(255,240,205,1)');r.addColorStop(.5,'rgba(255,230,185,.35)');r.addColorStop(1,'rgba(255,230,185,0)');g.fillStyle=r;g.fillRect(0,0,64,64);});
  return {stoneT,floorT,soffT,glassT,glassN,signT,glowT};}

 /* ---------- cepheler ---------- */
 function facades(){
  /* #19 içbükey ön cephe */
  {const F=FP,zg=CEIL+3.7,s0=2.6;
   stone(F,0,s0,CEIL,TOP19);stone(F,s0,F.L,CEIL,zg);fins(F,s0,F.L,zg,TOP19);
   sign(F,31,CEIL+1.25,17,1.6,'name');
   const q=F.at(0,0);A.stone.box(q.x+.2,q.y+.15,q.tx,q.ty,.2,.2,CEIL,TOP19,C.stone);}
  /* #19 batı ucu: kuzeyde lamelli pencere, ön köşede düz taş (1131) */
  {const F=Path(WEST19),zg=CEIL+3.7;stone(F,0,F.L,CEIL,zg);fins(F,.5,10.4,zg,TOP19);stone(F,0,.5,zg,TOP19);stone(F,10.4,F.L,zg,TOP19);sign(F,7.5,CEIL+1.2,9.6,.9,'name');}
  {const F=Path(NOTCH);stone(F,0,F.L,Z0-.6,TOP19+1.4);ledge(A.stone,F,0,F.L,0,-1.2,TOP19+1.4,C.stoneD,true);for(let z=Z0+4;z<TOP19-1;z+=3.45)squares(F,F.L-2.6,z);}
  stone(Path([[-40.4,858.8],[-37.4,857]]),0,3.5,Z0-.5,CEIL);shopWall(Path([[-4.5,847.2],[-0.6,844.8]]),CEIL);   // açık katın iki köşe kapaması
  shopWall(Path(WGL),CEIL);shopWall(Path(GL),CEIL);shopWall(Path(PASSW),CEIL);
  curtain(Path(BACK19),CEIL,TOP19);
  {const F=Path(W77W),zg=CEIL+3.7;shopWall(F,CEIL);stone(F,0,F.L,Z0-1,Z0);
   for(let s=0;s<=F.L;s+=F.L/9){const q=F.at(Math.min(F.L-.5,Math.max(.5,s)),.1);A.stone.box(q.x,q.y,q.tx,q.ty,.5,.15,Z0-1,CEIL,C.stone);}
   stone(F,0,F.L,CEIL,zg);for(let k=0;k<3;k++){const a=k*F.L/3;stone(F,a,a+4,zg,40.1);fins(F,a+4,a+F.L/3,zg,40.1);}}
  /* #57 güneybatı yüzü: lameller + düz kama ucu, altta kapılı açıklık (1182) */
  {const F=Path(F57),L=F.L,zg=CEIL+2.2,a=3+.9,b=3+10.2,d0=3+2.1,d1=3+9.6,dz=Z0+7.6;   // ilk 3 m: basamak yüzü
   stone(F,0,a,zg,TOP57);stone(F,b,L,zg,TOP57);fins(F,a,b,zg,TOP57);
   stone(F,0,d0,Z0-.4,zg);stone(F,d1,L,Z0-.4,zg);stone(F,d0,d1,dz,zg);
   glaze(F,d0,d1,Z0,dz,-.9,2,2.5,3.8);ledge(A.stone,F,d0,d1,0,-.9,dz,C.stoneD,false);
   for(const s of [d0,d1]){const p=F.at(s,0),r=F.at(s,-.9);A.stone.quad(V(p.x,p.y,Z0),V(r.x,r.y,Z0),V(r.x,r.y,dz),V(p.x,p.y,dz),C.stoneD,null,V(p.tx,p.ty,0).multiplyScalar(s===d0?1:-1));}
   for(let s=d0;s<=d1+.01;s+=(d1-d0)/3){const q=F.at(s,-.84);A.gloss.box(q.x,q.y,q.tx,q.ty,.07,.07,Z0,dz,C.black);}
   sign(F,(d0+d1)/2,Z0+3.6,4.2,.8,'door',-.9);}
  /* #57 Gleis yüzü (1239): lamel grubu, küçük kare delikler, dar cam şerit, kare dizileri */
  {const F=Path(GLEIS),L=F.L,z0=Z0-.5,za=Z0+6.5;
   stone(F,0,4,z0,TOP57);stone(F,4,12.8,z0,za);fins(F,4,12.8,za,TOP57-.6,{sp:1.45,fw:.4,d:.45});stone(F,4,12.8,TOP57-.6,TOP57);
   stone(F,12.8,18.4,z0,TOP57);for(let z=za-2;z<TOP57-3;z+=3.45)squares(F,14.3,z);
   glaze(F,18.4,20,Z0+1,TOP57-.8,-.2,1,1.6,3.45);stone(F,18.4,20,z0,Z0+1);stone(F,18.4,20,TOP57-.8,TOP57);
   for(const s of [18.4,20]){const p=F.at(s,0),r=F.at(s,-.2);A.stone.quad(V(p.x,p.y,Z0+1),V(r.x,r.y,Z0+1),V(r.x,r.y,TOP57-.8),V(p.x,p.y,TOP57-.8),C.stoneD,null,V(p.tx,p.ty,0).multiplyScalar(s<19?1:-1));}
   stone(F,20,30.5,z0,TOP57);for(const z of [Z0+5,Z0+6.6,Z0+13,Z0+14.6])for(const s of [21.6,23.2,27.6,29.2])for(const d of [0,.7])squares(F,s+d,z);
   sign(F,25.3,Z0+9.4,10,.94,'name');
   const gP=33.55;stone(F,30.5,gP,z0,Z0+17);stone(F,gP,L,PZ,Z0+17);fins(F,30.5,L,Z0+17,TOP57-1.4,{sp:1.35});stone(F,30.5,L,TOP57-1.4,TOP57-1.3);}
  /* avlu yüzleri */
  {const F=Path(W57);shopWall(F,Z0+4.6);stone(F,0,F.L,Z0+4.6,CEIL,0,C.stoneW);curtain(F,CEIL,TOP57-1);}
  {const F=Path(W96),q=F.at(F.L-8.52),F2=Path([...W96.slice(0,-1),[q.x,q.y]]);shopWall(F2,Z0+4.6);curtain(F2,Z0+4.6,PZ+.6,{fh:3.5,pier:0});curtain(F,PZ+.6,36.27);const T=Path([[q.x,q.y],PA]);stone(T,0,T.L,PZ,PZ+.6,.12,C.stoneW);}
  passage();
  stone(Path([PA,PC]),0,Path([PA,PC]).L,36.1,TOP57);stone(Path([PC,PA]),0,Path([PC,PA]).L,36.1,TOP57);
  {const F=Path(W27);curtain(F,Z0,9.8,{fh:3.6,pier:0});}
  {const F=Path(W2);                                   // #2 alçak yapı (1142): yeşilimsi vitrin, taş bant, cam şerit
   shopWall(F,Z0+4.8);stone(F,0,F.L,Z0+4.8,Z0+6.6,.15,C.stone);ledge(A.stone,F,0,F.L,.15,0,Z0+4.8,C.stoneD,false);
   glaze(F,0,F.L,Z0+6.6,Z0+9.3,-.05,0,2.7,2.7);stone(F,0,F.L,Z0+9.3,14.2,.15,C.stone);ledge(A.stone,F,0,F.L,.15,-.05,Z0+9.3,C.stoneD,false);
   for(let s=1;s<F.L;s+=3){const a=F.at(s,.1),b=F.at(Math.min(F.L,s+3),.1);A.plain.bar(V(a.x,a.y,15.1),V(b.x,b.y,15.1),.04,C.steel);A.plain.bar(V(a.x,a.y,14.2),V(a.x,a.y,15.1),.03,C.steel);}}
  curtain(Path(W77),14.2,40.1,{pier:14});
  curtain(Path(W6),CEIL,36.29);
  /* #6 kanadı altı: tavan, arkada cam duvar */
  {const b=Path([ALC[1],ALC[2]]);glaze(b,0,b.L,Z0,CEIL,0,2,3.6,4.7);
   for(const [p,q] of [[ALC[0],ALC[1]],[ALC[2],ALC[3]]]){const F=Path([p,q]);glaze(F,0,F.L,Z0,CEIL,0,2,3.5,4.7);}}
 }

 /* ---------- bina altı geçit, asansör, Service-Gebäude, ses duvarı (PDF s. 11–12) ---------- */
 function passage(){
  const ant=hex(0x363b41),antD=hex(0x272b30),blue=hex(0x7f95b5),tin=hex(0xa9adaf),rust=C.rust;
  for(const [a,b] of [[PA,PD],[PC,PB]]){const F=Path([a,b]);stone(F,0,F.L,Z0-.2,PZ);}   // iki yan duvar (dışa normal: geçide bakar)
  for(const [a,b] of [[PD,PA],[PB,PC]]){const F=Path([a,b]);stone(F,0,F.L,Z0-.2,PZ);}
  {const v=PASS0;for(const t of [[0,1,2],[0,2,3]]){const p=t.map(i=>v[i]);A.soff.tri(V(p[0][0],p[0][1],PZ),V(p[1][0],p[1][1],PZ),V(p[2][0],p[2][1],PZ),[1,1,1],p.map(q=>[q[0]/4.8,q[1]/4.8]),DN);}}
  for(const k of [.2,.4,.6,.8])for(const e of [.3,.7]){const a=[PA[0]+(PD[0]-PA[0])*k,PA[1]+(PD[1]-PA[1])*k],b=[PB[0]+(PC[0]-PB[0])*k,PB[1]+(PC[1]-PB[1])*k],x=a[0]+(b[0]-a[0])*e,y=a[1]+(b[1]-a[1])*e;
   A.lamp.quad(V(x-.6,y-.1,PZ-.03),V(x+.6,y-.1,PZ-.03),V(x+.6,y+.1,PZ-.03),V(x-.6,y+.1,PZ-.03),C.lamp,null,DN);A.glow.quad(V(x-2.4,y-2.4,Z0+.05),V(x+2.4,y-2.4,Z0+.05),V(x+2.4,y+2.4,Z0+.05),V(x-2.4,y+2.4,Z0+.05),[.6,.6,.6],null,UP);}
  {const [x,y,tx,ty,a,b]=LIFT;A.gloss.box(x,y,tx,ty,a,b,Z0,Z0+2.9,hex(0x8fa0ab));A.plain.box(x,y,tx,ty,a+.05,b+.05,Z0+2.9,Z0+3.05,C.steelD);for(const u of [-a,0,a])for(const w of [-b,b])A.plain.bar(V(x+tx*u-ty*w,y+ty*u+tx*w,Z0),V(x+tx*u-ty*w,y+ty*u+tx*w,Z0+2.95),.05,C.steelD);}
  // zemin
  for(const poly of [PASS,YARD])for(const t of THREE.ShapeUtils.triangulateShape(poly.map(p=>new THREE.Vector2(p[0],p[1])),[])){const go=(a,b,c,d)=>{const e=[[a,b,c],[b,c,a],[c,a,b]].map(q=>[Math.hypot(q[0][0]-q[1][0],q[0][1]-q[1][1]),q]).sort((p,q)=>q[0]-p[0])[0];if(e[0]>2.2&&d<12){const [p,q,r]=e[1],m=[(p[0]+q[0])/2,(p[1]+q[1])/2];go(p,m,r,d+1);go(m,q,r,d+1);return;}
    A.floor.tri(...[a,b,c].map(p=>V(p[0],p[1],slabH(p[0],p[1])+(poly===PASS?.006:0))),[1,1,1],[a,b,c].map(p=>[(p[0]*.857-p[1]*.515)/3.6,(p[0]*.515+p[1]*.857)/3.6]),UP);};go(poly[t[0]],poly[t[1]],poly[t[2]],0);}
  // Service-Gebäude: antrasit panel, iki sıra geniş pencere
  {const F=Path(SERV.slice().concat([SERV[0]])),zt=1.7+9.3;for(const sg of [1,-1])for(let i=1;i<F.p.length;i++){const a=F.p[i-1],b=F.p[i],L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.round(L/2.4),mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2,o=V(mx-50.3,my-823,0),l=Math.hypot(mx-50.3,my-823),ox=(mx-50.3)/l*.04,oy=(my-823)/l*.04,P=(t,z,e)=>V(a[0]+(b[0]-a[0])*t+ox*(e||0),a[1]+(b[1]-a[1])*t+oy*(e||0),z);if(sg<0)continue;
     A.plain.quad(P(0,Z0-.6),P(1,Z0-.6),P(1,zt),P(0,zt),ant,null,o);
     for(let k=0;k<n;k++)for(const [z0,z1] of [[Z0+1,Z0+3],[Z0+5.4,Z0+7.8]])A.gloss.quad(P((k+.1)/n,z0,1),P((k+.9)/n,z0,1),P((k+.9)/n,z1,1),P((k+.1)/n,z1,1),blue,null,o);
     for(let k=0;k<=n;k++)A.plain.bar(P(k/n,Z0,1),P(k/n,zt,1),.03,antD);A.plain.bar(P(0,zt),P(1,zt),.12,antD);}
   A.plain.quad(V(...SERV[0],zt),V(...SERV[1],zt),V(...SERV[2],zt),V(...SERV[3],zt),C.white,null,UP);}
  // ses duvarı: altta beton, üstte yatay gri sac, paslı kolonlar
  {const F=Path([[48,830],[115.1,941.5]]);for(let s=0;s<F.L-.1;s+=2.6){const e=Math.min(F.L,s+2.6),a=F.at(s,0),b=F.at(e,0),P=(q,z)=>V(q.x,q.y,Z0+z);for(const d of [1,-1]){const o=V(a.nx,a.ny,0).multiplyScalar(d);A.plain.quad(P(a,-.8),P(b,-.8),P(b,1),P(a,1),C.stoneD,null,o);for(let j=0;j<6;j++)A.plain.quad(P(a,1+j*.5),P(b,1+j*.5),P(b,1.5+j*.5),P(a,1.5+j*.5),j%2?tin:hex(0x989da0),null,o);}
    A.plain.box(a.x,a.y,a.tx,a.ty,.14,.16,Z0-.5,Z0+4.2,rust);}}
  // yön çizgileri: avludan geçide, Gleis 1'e (sarı-yeşil + kırmızı, p8)
  {const Q=Path([[-13,829],[-3.5,829.3],[2,834],[14.5,849],[27,855],[33,850],[37.3,840.5],[37.4,824],[40,815.5],[48.4,812.2]]);
   for(const [col,o] of [[C.blu,-.2],[C.rd,0],[hex(0xaebf85),1]])for(let s=0;s<Q.L-.1;s+=1){const e=Math.min(Q.L,s+1),P=p=>V(p.x,p.y,slabH(p.x,p.y)+.03);A.plain.quad(P(Q.at(s,o-.07)),P(Q.at(e,o-.07)),P(Q.at(e,o+.07)),P(Q.at(s,o+.07)),col,null,UP);}}
  // şantiye çiti (güney sınırı)
  fence(Path([[47,807.9],[33.5,810.2],[28.4,817.5]]),0,22,true);
 }

 /* ---------- kolonlar, tavan, spotlar ---------- */
 const SPOTS=[];
 function arcade(){
  for(const c of COLS){const far=c[1]>880;
   if(c[3])A.gloss.box(c[0],c[1],c[4],c[5],.62,.45,Z0-.1,CEIL,C.black);
   else A.gloss.cyl(c[0],c[1],c[2],Z0-.1,CEIL,C.black,14);
   if(c[3])A.plain.box(c[0],c[1],c[4],c[5],.66,.49,Z0,Z0+.25,C.steelD);else A.plain.cyl(c[0],c[1],c[2]+.05,Z0,Z0+.25,C.steelD,14,true);void far;}
  for(const poly of [SOFFIT,ALC]){const pts=poly.map(p=>new THREE.Vector2(p[0],p[1]));
   for(const t of THREE.ShapeUtils.triangulateShape(pts,[])){const v=t.map(i=>poly[i]);A.soff.tri(V(v[0][0],v[0][1],CEIL),V(v[1][0],v[1][1],CEIL),V(v[2][0],v[2][1],CEIL),[1,1,1],v.map(p=>[p[0]/4.8,p[1]/4.8]),DN);}}
  for(let s=4;s<FP.L-1;s+=3.5){const q=FP.at(s,-2.4);SPOTS.push([q.x,q.y]);}
  for(let s=6;s<FP.L-16;s+=7){const q=FP.at(s,-3.9);SPOTS.push([q.x,q.y]);}
  for(const p of [[-1,834],[4,830],[8,826],[0,840],[5,836],[10,832],[-1,845],[14,834],[-42,853],[-44,848]])SPOTS.push(p);
  {const F=Path(W6);for(let s=2;s<F.L;s+=4.5){const q=F.at(s,-3);SPOTS.push([q.x,q.y]);}}
  for(const [x,y] of SPOTS){const d=.16,z=CEIL-.02;A.lamp.quad(V(x-d,y-d,z),V(x+d,y-d,z),V(x+d,y+d,z),V(x-d,y+d,z),C.lamp,null,DN);
   for(const [r,zz,up] of [[1.5,CEIL-.035,false],[2.7,slabH(x,y)+.035,true]])A.glow.quad(V(x-r,y-r,zz),V(x+r,y-r,zz),V(x+r,y+r,zz),V(x-r,y+r,zz),up?[.45,.45,.45]:[1,1,1],null,up?UP:DN);}
 }

 /* ---------- zemin: tek kotta büyük plaka (arazi yüksekse arazinin üstünde) ---------- */
 function floor(){
  const pts=OPEN.map(p=>new THREE.Vector2(p[0],p[1]));
  const emit=(a,b,c,d)=>{const l=[[a,b,c],[b,c,a],[c,a,b]].map(e=>[Math.hypot(e[0][0]-e[1][0],e[0][1]-e[1][1]),e]).sort((p,q)=>q[0]-p[0])[0];
   if(l[0]>2.2&&d<14){const [p,q,r]=l[1],m=[(p[0]+q[0])/2,(p[1]+q[1])/2];emit(p,m,r,d+1);emit(m,q,r,d+1);return;}
   const v=[a,b,c].map(p=>V(p[0],p[1],slabH(p[0],p[1])));A.floor.tri(v[0],v[1],v[2],[1,1,1],[a,b,c].map(p=>[(p[0]*.857-p[1]*.515)/3.6,(p[0]*.515+p[1]*.857)/3.6]),UP);};
  for(const t of THREE.ShapeUtils.triangulateShape(pts,[]))emit(OPEN[t[0]],OPEN[t[1]],OPEN[t[2]],0);
  // güney kenar: çukura inen taş yüz
  const E=Path(EDGE);for(let s=0;s<E.L-.1;s+=2){const a=E.at(s,0),b=E.at(Math.min(E.L,s+2),0),za=slabH(a.x,a.y),zb=slabH(b.x,b.y),ga=Math.min(za-.2,hAt(a.x,a.y)-.3),gb=Math.min(zb-.2,hAt(b.x,b.y)-.3);
   for(const d of [1,-1])A.stone.quad(V(a.x,a.y,ga),V(b.x,b.y,gb),V(b.x,b.y,zb),V(a.x,a.y,za),C.stoneD,[[s/3.6,ga/3.6],[(s+2)/3.6,gb/3.6],[(s+2)/3.6,zb/3.6],[s/3.6,za/3.6]],V(a.nx,a.ny,0).multiplyScalar(d));}
 }

 /* ---------- şantiye kenarı (1239, 1244): paslı profilli perde, tel çit, kırmızı konteyner, yön çizgileri ---------- */
 function fence(F,s0,s1,rust){
  for(let s=s0;s<s1-.3;s+=2.4){const e=Math.min(s1,s+2.4),a=F.at(s,0),b=F.at(e,0),za=slabH(a.x,a.y),zb=slabH(b.x,b.y),P=(k,z)=>V(a.x+(b.x-a.x)*k,a.y+(b.y-a.y)*k,za+(zb-za)*k+z);
   if(rust){for(const d of [1,-1])A.plain.quad(P(0,0),P(1,0),P(1,2.5),P(0,2.5),C.rust,null,V(a.nx,a.ny,0).multiplyScalar(d));
    for(let k=0;k<1;k+=.2){A.plain.bar(P(k,0),P(k,2.5),.05,C.rustD);}A.plain.bar(P(0,2.5),P(1,2.5),.07,C.rustD);}
   else{for(const z of [.18,1.0,1.95])A.plain.bar(P(0,z),P(1,z),.02,C.wire);for(let k=0;k<=1.001;k+=1/9)A.plain.bar(P(k,.18),P(k,1.95),.01,C.wire);for(const k of [0,1])A.plain.bar(P(k,0),P(k,2.05),.032,C.wire);A.plain.box(P(0,0).x,-P(0,0).z,a.tx,a.ty,.12,.36,za,za+.1,C.steelD);}}}
 function siteDressing(){
  const E=Path(EDGE);fence(E,.3,15,true);fence(E,15.4,E.L,false);
  for(const b of BOXES){const a=b[2]*Math.PI/180,tx=Math.cos(a),ty=Math.sin(a),z=slabH(b[0],b[1]);
   A.plain.box(b[0],b[1],tx,ty,b[3],b[4],z,z+2.6,C.red);for(let u=-b[3]+.25;u<b[3];u+=.42)for(const s of [1,-1]){const x=b[0]+tx*u-ty*s*(b[4]+.03),y=b[1]+ty*u+tx*s*(b[4]+.03);A.plain.bar(V(x,y,z+.15),V(x,y,z+2.45),.045,hex(0x74241f));}
   board(b[0]+tx*(b[3]+.06),b[1]+ty*(b[3]+.06),-ty,tx,1.5,z+1.3,.56,'cont');}
  board(-6.5,826.6,.857,-.515,1.8,Z0+1.3,.9,'way');A.plain.bar(V(-6.5,826.6,Z0),V(-6.5,826.6,Z0+1.3),.05,C.steelD);   // Gleise: bina altından
 }

 /* ---------- avlu: silindir kule, dubalar, levha direkleri, şemsiyeler, sütunlar ---------- */
 function court(){
  const [cx,cy,cr]=CYL;A.gloss.cyl(cx,cy,cr,Z0,Z0+9.5,hex(0x4d5358),20,true);
  for(let z=Z0;z<=Z0+9.5;z+=1.58)A.plain.cyl(cx,cy,cr+.02,z,z+.06,C.steel,20);
  for(let i=0;i<12;i++){const a=i/12*6.2832;A.plain.bar(V(cx+Math.cos(a)*(cr+.02),cy+Math.sin(a)*(cr+.02),Z0),V(cx+Math.cos(a)*(cr+.02),cy+Math.sin(a)*(cr+.02),Z0+9.5),.022,C.steel);}
  for(const [x,y] of BOLL){A.gloss.cyl(x,y,.11,Z0,Z0+.95,C.black,8,true);A.lamp.box(x,y,1,0,.1,.1,Z0+.95,Z0+1.08,C.lamp);A.gloss.cyl(x,y,.13,Z0+1.08,Z0+1.13,C.black,8,true);
   A.glow.quad(V(x-1.1,y-1.1,Z0+.04),V(x+1.1,y-1.1,Z0+.04),V(x+1.1,y+1.1,Z0+.04),V(x-1.1,y+1.1,Z0+.04),[.6,.6,.6],null,UP);}
  for(const [x,y,h] of [[13.2,874.6,4.4],[14.9,875.2,3.6]]){A.gloss.box(x,y,1,0,.16,.11,Z0,Z0+h,C.black);A.lamp.box(x,y-.12,1,0,.045,.01,Z0+1.6,Z0+h-.4,hex(0xdfe4e8));}
  // geçitte kapalı kafe şemsiyeleri (1240)
  {const F=Path(W57);for(const s of [18,21.5,25]){const q=F.at(s,1.7);A.plain.bar(V(q.x,q.y,Z0),V(q.x,q.y,Z0+3.1),.04,C.steelD);
    for(let i=0;i<7;i++){const a=i/7*6.2832,b=(i+1)/7*6.2832,P=(t,r,z)=>V(q.x+Math.cos(t)*r,q.y+Math.sin(t)*r,z);
     A.plain.quad(P(a,.34,Z0+1.5),P(b,.34,Z0+1.5),P(b,.2,Z0+2.5),P(a,.2,Z0+2.5),C.canvas,null,P(a,1,0).sub(P(a,0,0)));A.plain.tri(P(a,.2,Z0+2.5),P(b,.2,Z0+2.5),P(a,0,Z0+3.15),C.canvas,null,UP);}
    A.plain.box(q.x,q.y,1,0,.3,.3,Z0,Z0+.07,C.steelD);}}
  for(const [x,y] of [[2,832.5],[5.5,834.5],[9,829.5]])A.gloss.cyl(x,y,.09,Z0,Z0+3.4,C.black,8,true);
 }

 /* ---------- Bridge/Ramp (1140, 1142, 1199, 1201) ---------- */
 function ramp(){
  const P=(s,n,z)=>{const q=RP.at(s,n);return V(q.x,q.y,z);},h=rampH,TL=RP.c[1],hw=RHW+.1;   // TL: sarı kafes boyu
  // kalas yüzey: basamak basamak (görünüm), gri yan ana kirişler
  for(let s=0;s<RP.L-.05;){const long=((s/4.2)|0)%2===0,e=Math.min(RP.L,s+(long?.62:.6)),z=h(s)+.045;
   for(const [a,b] of [[s,e]]){A.plain.quad(P(a,-RHW,z),P(b,-RHW,z),P(b,RHW,z),P(a,RHW,z),((s/.6)|0)%2?C.plank:C.plankD,null,UP);
    A.plain.quad(P(b,-RHW,z),P(b,-RHW,h(b)-.02),P(b,RHW,h(b)-.02),P(b,RHW,z),C.plankD,null,V(RP.at(b,0).tx,RP.at(b,0).ty,0));
    A.plain.quad(P(a,-RHW,z+.008),P(a+.06,-RHW,z+.008),P(a+.06,RHW,z+.008),P(a,RHW,z+.008),hex(0x34281d),null,UP);}
   s=e;}
  for(const s of RP.cuts(0,RP.L).slice(1).reduce((r,v,i,a)=>{const u=i?a[i-1]:0,n=Math.ceil((v-u)/3);for(let k=0;k<n;k++)r.push([u+(v-u)*k/n,u+(v-u)*(k+1)/n]);return r;},[])){const [a,b]=s;
   A.plain.quad(P(a,-hw,h(a)-.42),P(b,-hw,h(b)-.42),P(b,hw,h(b)-.42),P(a,hw,h(a)-.42),C.steelD,null,DN);
   for(const n of [-hw,hw])for(const d of [1,-1]){const q=RP.at((a+b)/2,0);A.plain.quad(P(a,n,h(a)-.42),P(b,n,h(b)-.42),P(b,n,h(b)+.12),P(a,n,h(a)+.12),C.steel,null,V(q.nx,q.ny,0).multiplyScalar(d*Math.sign(n)));}
   for(const n of [-RHW+.06,RHW-.06])A.plain.bar(P(a,n,h(a)+1.02),P(b,n,h(b)+1.02),.035,C.steel);}
  // üst sınır: girişten uca eğimli inen sarı üst kiriş, "V" yapan alt kiriş
  const top=s=>s<=TL?h(0)+6+(h(TL)+1.75-h(0)-6)*s/TL:h(s)+1.25,VL=TL*.62;
  const bot=s=>s<VL?h(0)+5.45+(h(VL)+.12-h(0)-5.45)*s/VL:h(VL)+.12+(h(TL)+1.75-h(VL)-.12)*(s-VL)/(TL-VL);
  // sık dikey çubuk korkuluk
  for(let s=.15;s<RP.L-.1;s+=.27)for(const n of [-hw,hw])A.plain.bar(P(s,n,h(s)+.12),P(s,n,top(s)),.017,C.steel);
  for(let s=TL;s<RP.L-.1;s+=2.5)for(const n of [-hw,hw])A.plain.bar(P(s,n,top(s)),P(Math.min(RP.L,s+2.5),n,top(Math.min(RP.L,s+2.5))),.05,C.steel);
  const Y=C.yellow,N=9,st=[];for(let i=0;i<=N;i++)st.push(TL*i/N);
  for(const n of [-hw,hw]){A.plain.bar(P(0,n,top(0)),P(TL,n,top(TL)),.13,Y);
   A.plain.bar(P(0,n,bot(0)),P(VL,n,bot(VL)),.12,Y);A.plain.bar(P(VL,n,bot(VL)),P(TL,n,bot(TL)),.12,Y);
   for(let i=0;i<N;i++){const a=st[i],b=st[i+1];A.plain.bar(P(a,n,bot(a)),P(a,n,top(a)),.065,Y);A.plain.bar(P(a,n,i%2?top(a):bot(a)),P(b,n,i%2?bot(b):top(b)),.065,Y);}}
  for(let i=0;i<=N;i++){const s=st[i];A.plain.bar(P(s,-hw,top(s)),P(s,hw,top(s)),i?.07:.12,Y);
   if(i<N&&i%2===0){A.plain.bar(P(s,-hw,top(s)),P(st[i+1],hw,top(st[i+1])),.055,Y);A.plain.bar(P(s,hw,top(s)),P(st[i+1],-hw,top(st[i+1])),.055,Y);}}
  // giriş: gri dikmeler + kiriş + yukarıda sarı X, iki yana açık metal kapılar
  for(const n of [-hw-.1,hw+.1])A.plain.bar(P(0,n,Z0),P(0,n,top(0)+.1),.13,C.steel);
  A.plain.bar(P(0,-hw,Z0+3.5),P(0,hw,Z0+3.5),.12,C.steel);
  A.plain.bar(P(0,-hw,Z0+3.6),P(0,hw,top(0)),.08,Y);A.plain.bar(P(0,hw,Z0+3.6),P(0,-hw,top(0)),.08,Y);A.plain.bar(P(0,-hw,top(0)),P(0,hw,top(0)),.13,Y);
  {const q=RP.at(0,0);for(const [s,key] of [[-1,'info1'],[1,'info2']]){const x=q.x+q.nx*s*(hw+.75)-q.tx*.25,y=q.y+q.ny*s*(hw+.75)-q.ty*.25;
    A.plain.box(x,y,q.nx,q.ny,.6,.07,Z0+.05,Z0+3.35,C.door);board(x-q.tx*.06,y-q.ty*.06,q.nx,q.ny,1.0,Z0+1.0,1.3,key);}}
  // üst uç bariyeri
  {const e=RP.L-.1;for(const z of [.5,1.05])A.plain.bar(P(e,-RHW,h(e)+z),P(e,RHW,h(e)+z),.05,C.rd);for(const n of [-RHW,0,RHW])A.plain.bar(P(e,n,h(e)),P(e,n,h(e)+1.1),.05,C.white);const q=RP.at(e,0);board(q.x,q.y,q.nx,q.ny,1.6,h(e)+1.15,.7,'nope');}
  // kafes ayaklar ve alçak havuz
  for(const s of [14,20.5,27,32.5]){const zb=h(s)-.42;for(const n of [-.8,.8]){const q=RP.at(s,n),k=[[-.3,-.3],[.3,-.3],[.3,.3],[-.3,.3]];
     for(let i=0;i<4;i++){const a=k[i],b=k[(i+1)%4];A.plain.bar(V(q.x+a[0],q.y+a[1],Z0),V(q.x+a[0],q.y+a[1],zb),.035,C.wire);A.plain.bar(V(q.x+a[0],q.y+a[1],Z0+.1),V(q.x+b[0],q.y+b[1],zb),.025,C.wire);A.plain.bar(V(q.x+a[0],q.y+a[1],zb),V(q.x+b[0],q.y+b[1],zb),.025,C.wire);}}}
  {const a=5,b=RLEN-.5,w=2.3;for(let s=a;s<b;s+=3){const e=Math.min(b,s+3);A.gloss.quad(P(s,-w,Z0+.03),P(e,-w,Z0+.03),P(e,w,Z0+.03),P(s,w,Z0+.03),C.water,null,UP);
     for(const n of [-w,w]){const p=RP.at(s,n),r=RP.at(e,n);A.stone.box((p.x+r.x)/2,(p.y+r.y)/2,p.tx,p.ty,(e-s)/2,.14,Z0,Z0+.14,C.stoneW);}}
   for(const s of [a,b]){const q=RP.at(s,0);A.stone.box(q.x,q.y,q.nx,q.ny,w,.14,Z0,Z0+.14,C.stoneW);}}
 }

 /* ---------- kamera vekili: büyük duvar yüzeyleri + tavan ---------- */
 let PROXY=null;
 function proxy(){const a=new Acc(),w=(p,z0,z1)=>{const F=Path(p);wq(a,F,0,F.L,z0,z1,0,[1,1,1]);};
  for(const [p,z0,z1] of [[FRONT,CEIL,TOP19],[WEST19,CEIL,TOP19],[NOTCH,Z0,TOP19],[GL,Z0,CEIL],[WGL,Z0,CEIL],[PASSW,Z0,CEIL],[[[-40.4,858.8],[-37.4,857]],Z0,CEIL],[[[-4.5,847.2],[-0.6,844.8]],Z0,CEIL],[BACK19,CEIL,TOP19],[F57,Z0,TOP57],[[GLEIS[0],GLEIS[1],PD],Z0,TOP57],[[PD,PC],PZ,TOP57],[W57,Z0,TOP57],[[...W96.slice(0,-1),PB],Z0,36],[[PB,PA],PZ,36],[[PA,PD],Z0,PZ],[[PC,PB],Z0,PZ],[SERV.concat([SERV[0]]),Z0,11],[W27,Z0,9.8],[W2,Z0,14.2],[W6,CEIL,36],[[ALC[1],ALC[2]],Z0,CEIL],[W77,14.2,40]])w(p,z0,z1);
  for(const t of [[0,1,2],[0,2,3]]){const v=t.map(i=>PASS0[i]);a.tri(...v.map(p=>V(p[0],p[1],PZ)),[1,1,1]);}
  for(const poly of [SOFFIT,ALC]){const pts=poly.map(p=>new THREE.Vector2(p[0],p[1]));for(const t of THREE.ShapeUtils.triangulateShape(pts,[])){const v=t.map(i=>poly[i]);a.tri(V(v[0][0],v[0][1],CEIL),V(v[1][0],v[1][1],CEIL),V(v[2][0],v[2][1],CEIL),[1,1,1]);}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(a.p,3));g.computeBoundingSphere();
  const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));m.updateMatrixWorld(true);m.matrixAutoUpdate=false;return m;}

 /* ---------- kuruluş ---------- */
 let MAT=null;
 function build(){
  const t0=performance.now(),T=textures();
  A={};for(const k of ['stone','glass','gloss','plain','floor','soff','lamp','glow','sign'])A[k]=new Acc();
  facades();arcade();floor();siteDressing();court();ramp();
  const lam=o=>new THREE.MeshLambertMaterial(Object.assign({vertexColors:true},o||{}));
  MAT={stone:lam({map:T.stoneT}),glass:lam({map:T.glassT,emissive:0xffffff,emissiveMap:T.glassN,emissiveIntensity:0}),
   gloss:new THREE.MeshPhongMaterial({vertexColors:true,shininess:90,specular:0x6a7078}),plain:lam(),floor:lam({map:T.floorT}),
   soff:lam({map:T.soffT,emissive:0xffffff,emissiveMap:T.soffT,emissiveIntensity:.08}),lamp:new THREE.MeshBasicMaterial({vertexColors:true,color:0x999999}),
   glow:new THREE.MeshBasicMaterial({vertexColors:true,map:T.glowT,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}),
   sign:lam({map:T.signT,alphaTest:.4})};
  for(const k of ['stone','plain','floor','gloss'])try{if(typeof NIGHT!=='undefined'&&NIGHT.patchMat)NIGHT.patchMat(MAT[k]);}catch(e){}
  const grp=new THREE.Group();grp.name='lbbw';S.tris=0;
  for(const k in A){const a=A[k];if(!a.p.length)continue;const g=new THREE.BufferGeometry();
   g.setAttribute('position',new THREE.Float32BufferAttribute(a.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(a.n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(a.c,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(a.t,2));g.computeBoundingSphere();
   const m=new THREE.Mesh(g,MAT[k]);m.name='lbbw-'+k;m.matrixAutoUpdate=false;m.castShadow=k==='stone'||k==='plain'||k==='gloss'||k==='soff';m.receiveShadow=k==='stone'||k==='plain'||k==='floor';if(k==='glow')m.renderOrder=4;grp.add(m);S.tris+=a.p.length/9;}
  A=null;scene.add(grp);S.group=grp;S.meshes=grp.children.length;PROXY=proxy();S.ready=true;
  console.info('LBBW: '+S.tris+' üçgen, '+S.meshes+' draw call, '+Math.round(performance.now()-t0)+' ms');}

 /* ---------- LoD2 açık duvarlarını gizle (hbf.js hideIn ile aynı sayım yöntemi; yüz bazında) ---------- */
 const HIDE={19:[FRONT,WEST19,NOTCH,BACK19,[[-36.2,865.8],[-36,866.2],[-37.7,866.7]]],57:[F57,GLEIS,W57,[PA,PC]],96:[W96,GLEIS,[PA,PC]],2:[W2],27:[W27],6:[W6],77:[W77,W77W]};
 function hideIn(C){
  const L=C.d.buildings,wp=C.wm.geometry.attributes.position;let wi=0;const list=[];
  const cnt=(f,zo)=>{const p=[];for(let k=0;k<f.length;k+=3)p.push(new THREE.Vector3(f[k],f[k+1],f[k+2]+zo));return triangulate(p).tris.length*3;};
  const near=(paths,x,y)=>paths.some(p=>segD(p,x,y)<.7);
  for(let bi=0;bi<L.length;bi++){const b=L[bi],H=HIDE[bi];for(const f of b.w){const n=cnt(f,b.z);
    if(H){let ok=true;for(let k=0;k<f.length;k+=3)if(!near(H,f[k],f[k+1])){ok=false;break;}if(ok)list.push([wi,n]);}wi+=n;}}
  const a=wp.array;
  if(wi===wp.count){for(const [s,n] of list)for(let i=s+1;i<s+n;i++){a[i*3]=a[s*3];a[i*3+1]=a[s*3+1];a[i*3+2]=a[s*3+2];}S.hidden=list.length;}
  else{console.warn('lbbw: LoD2 üçgen sayımı tutmadı, uzamsal gizleme',wi,wp.count);const P_=Object.values(HIDE).flat();
   for(let t=0;t<wp.count;t+=3){let ok=true;for(let k=0;k<3;k++)if(!near(P_,a[(t+k)*3],-a[(t+k)*3+2])){ok=false;break;}if(ok){for(let k=1;k<3;k++){a[(t+k)*3]=a[t*3];a[(t+k)*3+1]=a[t*3+1];a[(t+k)*3+2]=a[t*3+2];}S.hidden++;}}}
  wp.needsUpdate=true;C.wm.userData.lbbwHid=true;}

 /* ---------- kancalar ---------- */
 if(typeof EXT_WORLD!=='undefined'&&EXT_WORLD.chunks){
  let acc=0;const up=EXT_WORLD.update;
  EXT_WORLD.update=function(dt){up.apply(this,arguments);if(!window.__settings||!__settings.ext||typeof P==='undefined')return;
   acc+=dt||.016;if(S.ready&&acc<.25)return;acc=0;const c=EXT_WORLD.chunks.get('3_1');if(!c||!c.h)return;
   if(!S.ready&&!S.failed&&Math.hypot(P.x,P.y-860)<900&&TEL.izin('LBBW',330,0,860)){try{build();}catch(e){S.failed=true;console.error('LBBW',e);}}
   if(S.ready&&c.wm&&c.d&&c.has&&c.has.bld&&!c.wm.userData.lbbwHid){try{hideIn(c);}catch(e){console.warn('lbbw gizleme',e);c.wm.userData.lbbwHid=true;}}};
  const rm=EXT_WORLD.rayMeshes;
  EXT_WORLD.rayMeshes=function(x,y,rad){const out=rm.apply(this,arguments);if(PROXY&&Math.hypot(x,y-860)<rad+90)out.push(PROXY);return out;};}
 /* gece ışıkları + açık alt katta kamera tavanın altında kalır */
 {const prev=scene.onBeforeRender,T=new THREE.Vector3();
  scene.onBeforeRender=function(r,s,cam){if(prev)prev.apply(this,arguments);if(cam!==camera||!S.ready||typeof P==='undefined')return;
   const nv=(typeof NIGHT!=='undefined'&&NIGHT.U&&NIGHT.U.uNight)?NIGHT.U.uNight.value:0;
   MAT.glass.emissiveIntensity=.95*nv;MAT.glass.color.setScalar(1.4-.4*nv);MAT.soff.emissiveIntensity=.08+.28*nv;MAT.lamp.color.setScalar(.6+.7*nv);MAT.glow.opacity=.62*nv;
   const z=hero.position.y;if(z<CEIL-2&&z>0&&inBB(P.x,P.y)&&(pip(SOFFIT,P.x,P.y)||pip(ALC,P.x,P.y))&&cam.position.y>CEIL-.35&&!(typeof CUTSCENE!=='undefined'&&CUTSCENE.active)){
    T.set(P.x,z+1.5,-P.y);const k=(CEIL-.35-T.y)/(cam.position.y-T.y);cam.position.lerpVectors(T,cam.position,Math.max(.25,k));cam.lookAt(T);cam.updateMatrixWorld();}};}
 return S;})();
