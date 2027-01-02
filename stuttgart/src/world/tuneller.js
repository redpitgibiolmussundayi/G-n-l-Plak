// Stuttgart Open World — Araba tünelleri: gerçek güzergâh (OSM), ağız kotu (DGM1), içinde yürünür ve trafik akar.
// Veri: data/yol_profil.js (tools/yol/yol_profil.js). VARSAYIM (açık veri yok): kesit (dikdörtgen, 4,7 m), duvar kaplaması, lamba düzeni, içerideki boy kesiti.
// Fluchtweg tabelaları 25 m'de bir (RABT ölçüsü). Kapatmak: ?notunel
(function(){
'use strict';
const YZ=window.YOL_ZEMIN,TI=window.YOL_TUNEL;if(!YZ||!TI||/[?&]notunel/.test(location.search))return;
const EK=window.TUNEL_EK,CH=4.7,YAN=1,GC=24,G=new Map(),T=window.TUNEL={yol:[]};
for(const r of YZ.yollar){if(r.f!==1)continue;const m=TI.yol[r.ri];if(!m)continue;const n=r.n,ks=YZ.kesit(r.ri,r.hw),w={r,m,hw:ks.hw,yh:ks.yh,ch:ks.h,st:ks.s,X:new Float32Array(n),Y:new Float32Array(n),Z:r.Z,NX:new Float32Array(n),NY:new Float32Array(n),n,S:r.S,L:r.S[n-1],mesh:null};
 for(let i=0;i<n;i++){const a=Math.max(0,i-1),b=Math.min(n-1,i+1),dx=r.X[b]-r.X[a],dy=r.Y[b]-r.Y[a],l=Math.hypot(dx,dy)||1;w.NX[i]=dy/l;w.NY[i]=-dx/l;w.X[i]=r.X[i]+w.NX[i]*r.s;w.Y[i]=r.Y[i]+w.NY[i]*r.s;}   // N = sağ
 const ag=YZ.agiz.filter(a=>a.ri===r.ri);w.a0=ag.find(a=>a.bas);w.a1=ag.find(a=>!a.bas);
 w.bb=[Math.min(...w.X)-w.hw,Math.max(...w.X)+w.hw,Math.min(...w.Y)-w.hw,Math.max(...w.Y)+w.hw];const k=T.yol.push(w)-1;
 for(let i=1;i<n;i++){const M=w.hw+5;for(let gx=Math.floor((Math.min(w.X[i],w.X[i-1])-M)/GC);gx<=Math.floor((Math.max(w.X[i],w.X[i-1])+M)/GC);gx++)for(let gy=Math.floor((Math.min(w.Y[i],w.Y[i-1])-M)/GC);gy<=Math.floor((Math.max(w.Y[i],w.Y[i-1])+M)/GC);gy++){const q=gx+','+gy;let l=G.get(q);if(!l)G.set(q,l=[]);l.push(k,i);}}}
// noktanın tünel koridorundaki yeri: {w,z,s,v}; ağız dışında 5 m'ye kadar s<0 / s>L. ek: yan pay (m). haric: atlanacak yol
const tavan=(w,v)=>w.st&&w.st.kemer?w.st.kemer+(w.ch-w.st.kemer)*Math.sqrt(Math.max(0,1-v*v/(w.hw*w.hw))):w.ch;
function yer(x,y,z,ek,haric,kosul){const l=G.get(Math.floor(x/GC)+','+Math.floor(y/GC));if(!l)return null;let B=null;
 for(let q=0;q<l.length;q+=2){const w=T.yol[l[q]],i=l[q+1];if(w===haric||kosul&&!kosul(w))continue;const ex=w.X[i]-w.X[i-1],ey=w.Y[i]-w.Y[i-1],L2=ex*ex+ey*ey;if(L2<1e-4)continue;let t=((x-w.X[i-1])*ex+(y-w.Y[i-1])*ey)/L2;const L=Math.sqrt(L2),pa=i===1?(w.a0?5:.3)/L:.12,pb=i===w.n-1?(w.a1?5:.3)/L:.12;if(t<-pa||t>1+pb)continue;
  const v=((x-w.X[i-1])*ey-(y-w.Y[i-1])*ex)/L,o=w.hw+(ek||0)-Math.abs(v);if(o<0)continue;const zz=w.Z[i-1]+(w.Z[i]-w.Z[i-1])*t;if(z!=null&&(z<zz-2||z>zz+w.ch))continue;if(!B||o>B.o)B={w,z:zz,s:w.S[i-1]+t*L,v,o};}
 return B;}
T.yer=yer;const ic=b=>b&&b.s>=0&&b.s<=b.w.L;
T.floorH=(x,y,z)=>{const b=yer(x,y,z);return b?b.z+(Math.abs(b.v)>b.w.yh?.13:0):null;};
T.icinde=(x,y,z)=>ic(yer(x,y,z));
T.blocked=(x,y,z)=>{const b=yer(x,y,z,.4);if(!b)return null;if(!ic(b))return Math.abs(b.v)<b.w.hw-.35?false:null;return b.o<.8;};
T.zYol=(ri,x,y)=>{const b=yer(x,y,null,3,null,w=>w.r.ri===ri);return b?b.z:null;};
T.var=ri=>!!TI.yol[ri]&&T.yol.some(w=>w.r.ri===ri);

/* ---------- dokular ---------- */
const cvs=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t;};
let sd=7;const rnd=()=>(sd=sd*16807%2147483647)/2147483647;
const kir=(x,w,h,n,r,a,k)=>{for(let i=0;i<n;i++){const X=rnd()*w,Y=rnd()*h,R=r*(.4+rnd()),g=x.createRadialGradient(X,Y,0,X,Y,R);g.addColorStop(0,`rgba(${k},${a*rnd()})`);g.addColorStop(1,`rgba(${k},0)`);x.fillStyle=g;x.fillRect(X-R,Y-R,2*R,2*R);}};
const mb=map=>new THREE.MeshBasicMaterial({map,vertexColors:true,fog:false,side:THREE.DoubleSide});
let MT=null;const RM=new Map();
function mats(){if(MT)return MT;
 // duvar: 25 m × 4,7 m
 const wall=cvs(2048,512,(x,W,H)=>{const px=W/25,py=H/CH,Y=m=>H-m*py;x.fillStyle='#6f6c66';x.fillRect(0,0,W,H);x.fillStyle='#c9c5b6';x.fillRect(0,Y(3.3),W,2.9*py);const g=x.createLinearGradient(0,Y(1.6),0,Y(.3));g.addColorStop(0,'rgba(60,54,44,0)');g.addColorStop(1,'rgba(60,54,44,.55)');x.fillStyle=g;x.fillRect(0,Y(1.6),W,1.4*py);
  kir(x,W,H,220,60,.10,'70,64,52');x.strokeStyle='rgba(70,66,58,.55)';x.lineWidth=1.5;for(let i=0;i<=20;i++){x.beginPath();x.moveTo(i*1.25*px,Y(3.3));x.lineTo(i*1.25*px,Y(.4));x.stroke();}x.beginPath();x.moveTo(0,Y(1.85));x.lineTo(W,Y(1.85));x.stroke();
  x.fillStyle='#55524c';x.fillRect(0,Y(.42),W,.42*py);x.fillStyle='#8a867d';x.fillRect(0,Y(3.36),W,5);
  // Rettungszeichen (yeşil, iki yöne ok), 25 m'de bir
  const ex=12*px,ey=Y(1.55),w=1.2*px,h=.5*py;x.fillStyle='#00875a';x.fillRect(ex,ey,w,h);x.fillStyle='#fff';x.fillRect(ex+w*.4,ey+h*.12,w*.2,h*.76);x.fillStyle='#00875a';x.beginPath();x.arc(ex+w*.5,ey+h*.3,h*.09,0,7);x.fill();x.lineWidth=h*.1;x.strokeStyle='#00875a';x.beginPath();x.moveTo(ex+w*.5,ey+h*.4);x.lineTo(ex+w*.49,ey+h*.6);x.lineTo(ex+w*.55,ey+h*.82);x.moveTo(ex+w*.49,ey+h*.6);x.lineTo(ex+w*.44,ey+h*.8);x.moveTo(ex+w*.44,ey+h*.5);x.lineTo(ex+w*.56,ey+h*.48);x.stroke();
  x.fillStyle='#fff';for(const s of [-1,1]){const c=ex+w*(.5+s*.3);x.beginPath();x.moveTo(c+s*w*.1,ey+h*.5);x.lineTo(c-s*w*.02,ey+h*.25);x.lineTo(c-s*w*.02,ey+h*.75);x.fill();x.fillRect(c-(s>0?w*.1:0),ey+h*.42,w*.1,h*.16);}});
 const ceil=cvs(256,512,(x,W,H)=>{x.fillStyle='#4b4945';x.fillRect(0,0,W,H);kir(x,W,H,90,50,.25,'25,23,20');for(const u of [.3,.7]){const g=x.createRadialGradient(u*W,H/2,4,u*W,H/2,90);g.addColorStop(0,'rgba(255,236,200,.55)');g.addColorStop(1,'rgba(255,236,200,0)');x.fillStyle=g;x.fillRect(u*W-90,H/2-90,180,180);x.fillStyle='#fffaf0';x.fillRect(u*W-5,H/2-42,10,84);}});   // boy 9 m
 const con=cvs(512,512,(x,W,H)=>{x.fillStyle='#c9c7c2';x.fillRect(0,0,W,H);kir(x,W,H,40,120,.03,'70,66,58');x.strokeStyle='rgba(60,58,52,.35)';for(let i=0;i<=4;i++){x.beginPath();x.moveTo(i*128,0);x.lineTo(i*128,H);x.moveTo(0,i*128);x.lineTo(W,i*128);x.stroke();}});
 return MT={wall:mb(wall),ceil:mb(ceil),con:new THREE.MeshLambertMaterial({map:con,vertexColors:true,side:THREE.DoubleSide}),kara:new THREE.MeshBasicMaterial({color:0x050505,side:THREE.DoubleSide,fog:false})};}
// gerçek duvar ve ışık (data/tunel_stil.js)
const SM=new Map();function stilMat(w){const M=mats(),s=w.st;if(!s)return M;let o=SM.get(s);if(o)return o;const CH=s.h;
 const wall=cvs(2048,512,(x,W,H)=>{const px=W/25,py=H/CH,Y=m=>H-m*py;x.fillStyle=s.ust;x.fillRect(0,0,W,H);
  if(s.tugla){x.strokeStyle='rgba(90,60,40,.28)';x.lineWidth=1;for(let j=0,h=s.altH;h<CH;h+=.16,j++){x.beginPath();x.moveTo(0,Y(h));x.lineTo(W,Y(h));for(let i=j%2*.25;i<25;i+=.5){x.moveTo(i*px,Y(h));x.lineTo(i*px,Y(h+.16));}x.stroke();}}
  kir(x,W,Y(s.altH),90,70,.12,'40,36,30');x.fillStyle=s.alt;x.fillRect(0,Y(s.altH),W,(s.altH-.4)*py);
  if(s.fayans){x.strokeStyle='rgba(110,104,92,.30)';x.lineWidth=1;for(let i=0;i<=100;i++){x.beginPath();x.moveTo(i*.25*px,Y(s.altH));x.lineTo(i*.25*px,Y(.4));x.stroke();}for(let h=.4;h<s.altH;h+=.2){x.beginPath();x.moveTo(0,Y(h));x.lineTo(W,Y(h));x.stroke();}}
  else{x.strokeStyle='rgba(70,66,58,.5)';x.lineWidth=1.5;for(let i=0;i<=20;i++){x.beginPath();x.moveTo(i*1.25*px,Y(s.altH));x.lineTo(i*1.25*px,Y(.4));x.stroke();}}
  const g=x.createLinearGradient(0,Y(1.6),0,Y(.3));g.addColorStop(0,'rgba(60,54,44,0)');g.addColorStop(1,'rgba(60,54,44,.5)');x.fillStyle=g;x.fillRect(0,Y(1.6),W,1.4*py);x.fillStyle='#55524c';x.fillRect(0,Y(.42),W,.42*py);
  if(s.kacis!==0){const im=M.wall.map.image,ih=im.height,p0=ih/4.7;x.drawImage(im,12*im.width/25-3,ih-1.6*p0,1.2*im.width/25+6,.62*p0,12*px-3,Y(1.6),1.2*px+6,.62*py);}});   // kaçış levhası aynı
 const ceil=cvs(512,512,(x,W,H)=>{x.fillStyle=s.ust;x.fillRect(0,0,W,H);if(s.tugla){x.strokeStyle='rgba(90,60,40,.25)';for(let i=0;i<W;i+=6){x.beginPath();x.moveTo(i,0);x.lineTo(i,H);x.stroke();}}x.fillStyle='rgba(20,18,16,.18)';x.fillRect(0,0,W,H);kir(x,W,H,90,60,.22,'25,23,20');
  const U={cift_cizgi:[.36,.64],kose:[.05,.95],iki_sira:[.38,.62],tepe:[.5],sira:[.3,.7]}[s.isik],surekli=s.isik==='cift_cizgi',n=surekli?1:s.isik==='tepe'?1:2;const [r,G,b]=[1,3,5].map(i=>parseInt(s.ir.slice(i,i+2),16));
  for(const u of U){if(surekli){const g=x.createLinearGradient(u*W-70,0,u*W+70,0);g.addColorStop(0,`rgba(${r},${G},${b},0)`);g.addColorStop(.5,`rgba(${r},${G},${b},.5)`);g.addColorStop(1,`rgba(${r},${G},${b},0)`);x.fillStyle=g;x.fillRect(u*W-70,0,140,H);x.fillStyle=s.ir;x.fillRect(u*W-4,0,8,H);}
   else for(let k=0;k<n;k++){const y=(k+.5)*H/n,g=x.createRadialGradient(u*W,y,4,u*W,y,130);g.addColorStop(0,`rgba(${r},${G},${b},.6)`);g.addColorStop(1,`rgba(${r},${G},${b},0)`);x.fillStyle=g;x.fillRect(u*W-130,y-130,260,260);x.fillStyle=s.ir;x.fillRect(u*W-7,y-40,14,80);}}});
 o={...M,wall:mb(wall),ceil:mb(ceil)};SM.set(s,o);return o;}
// yol: enine tam koridor, boyuna 18 m (iki kesik çizgi dönemi); çizgi genişlikleri RMS: 0,12 m
function yolMat(w){const m=w.m,YAN=w.hw-w.yh,LW=w.st?w.st.sg:m.lw,OR=w.st&&w.st.orta?w.st.orta/2:.12,k=[m.l,m.b,m.o,LW,OR,w.hw.toFixed(2)].join();let o=RM.get(k);if(o)return o;const W2=w.hw*2;
 o=mb(cvs(512,1024,(x,W,H)=>{const px=W/W2,py=H/18;x.fillStyle='#545454';x.fillRect(0,0,W,H);for(let i=0;i<9000;i++){const c=50+rnd()*60|0;x.fillStyle=`rgba(${c},${c},${c},.5)`;x.fillRect(rnd()*W,rnd()*H,2,2);}kir(x,W,H,40,60,.25,'25,25,25');
  x.fillStyle='#8b8880';x.fillRect(0,0,YAN*px,H);x.fillRect(W-YAN*px,0,YAN*px,H);x.fillStyle='#bab6ab';x.fillRect((YAN-.15)*px,0,.15*px,H);x.fillRect(W-YAN*px,0,.15*px,H);
  const ln=(v,wd,ds)=>{x.fillStyle='#e9e7de';const X=(w.hw+v-wd/2)*px;if(!ds)x.fillRect(X,0,wd*px,H);else for(let s=0;s<18;s+=9)x.fillRect(X,s*py,wd*px,3*py);};
  const h=w.st?w.yh:m.l*m.lw/2;ln(-h+.02,.12);ln(h-.02,.12);for(let i=1;i<m.l;i++){const v=-h+i*2*h/m.l;if(!m.o&&i===m.b){ln(v-OR,.12);ln(v+OR,.12);}else ln(v,.12,true);}}));RM.set(k,o);return o;}

/* ---------- ağ ---------- */
const root=new THREE.Group();root.name='tuneller';scene.add(root);
const q=(b,a,c,d,e,ua,uc,ud,ue,ka,kc)=>{b.P.push(...a,...c,...d,...a,...d,...e);b.U.push(...ua,...uc,...ud,...ua,...ud,...ue);for(const k of [ka,kc,kc,ka,kc,ka])b.C.push(k,b.nt?k:k*.97,b.nt?k*.985:k*.9);};
// yüzü 'yon' (three) yönüne bakan dörtgen: normal ters olursa gölge lekesi çıkar
const qy=(b,yon,a,c,d,e,ua,uc,ud,ue,k)=>{const x1=c[0]-a[0],y1=c[1]-a[1],z1=c[2]-a[2],x2=d[0]-a[0],y2=d[1]-a[1],z2=d[2]-a[2];if((y1*z2-z1*y2)*yon[0]+(z1*x2-x1*z2)*yon[1]+(x1*y2-y1*x2)*yon[2]<0)q(b,a,e,d,c,ua,ue,ud,uc,k,k);else q(b,a,c,d,e,ua,uc,ud,ue,k,k);};
const q_=(b,yon,a,c,d,e,u0,u1,h0,h1)=>qy(b,yon,a,c,d,e,[u0,0],[u1,0],[u1,h1],[u0,h0],1);
function kur(w){const M=stilMat(w),CH=w.ch,g=new THREE.Group(),B=[0,1,2,3,4].map(i=>({P:[],U:[],C:[],nt:i===3}));   // 0 yol 1 duvar 2 tavan 3 beton 4 ağız önü yolu (gün ışığı)
 const pt=(i,v,h,f)=>{const X=w.X[i]+w.NX[i]*v,Y=w.Y[i]+w.NY[i]*v;return[X,w.Z[i]+h,-Y];};
 const isik=s=>{let d=1e9;if(w.a0)d=Math.min(d,s);if(w.a1)d=Math.min(d,w.L-s);return .82+.5*Math.exp(-d/18);};
 const HS=w.st&&w.st.kemer||CH,KE=[];if(HS<CH)for(let k=0;k<=12;k++){const t=Math.PI*(1-k/12);KE.push([Math.cos(t)*w.hw,HS+(CH-HS)*Math.sin(t)]);}else KE.push([-w.hw,CH],[w.hw,CH]);   // tavan kesiti: kemer ya da düz
 const komsu=(x,y,z)=>yer(x,y,z+1,-.25,w,o=>o.m.c===w.m.c);
 for(let i=1;i<w.n;i++){const s0=w.S[i-1],s1=w.S[i],a=isik(s0),b=isik(s1),H=w.hw;
  q(B[0],pt(i-1,-H,.02),pt(i,-H,.02),pt(i,H,.02),pt(i-1,H,.02),[0,s0/18],[0,s1/18],[1,s1/18],[1,s0/18],a*.8,b*.8);
  const KS=KE.length-1;for(let k=0;k<KS;k++){const [v0,h0]=KE[k],[v1,h1]=KE[k+1];q(B[2],pt(i-1,v0,h0),pt(i,v0,h0),pt(i,v1,h1),pt(i-1,v1,h1),[k/KS,s0/9],[k/KS,s1/9],[(k+1)/KS,s1/9],[(k+1)/KS,s0/9],a,b);}
  for(const sg of [-1,1]){const mx=(w.X[i-1]+w.X[i])/2+(w.NX[i-1]+w.NX[i])/2*sg*H,my=(w.Y[i-1]+w.Y[i])/2+(w.NY[i-1]+w.NY[i])/2*sg*H;if(komsu(mx,my,(w.Z[i-1]+w.Z[i])/2))continue;
   q(B[1],pt(i-1,sg*H,0),pt(i,sg*H,0),pt(i,sg*H,HS),pt(i-1,sg*H,HS),[s0/25,0],[s1/25,0],[s1/25,HS/CH],[s0/25,HS/CH],a,b);}}
 // harita sınırında karanlık kapak (sınır duvarı görünmesin)
 {const b=[-1938.4,2976.8,-3311.4,4471],dis=i=>w.X[i]<b[0]+6||w.X[i]>b[1]-6||w.Y[i]<b[2]+6||w.Y[i]>b[3]-6;for(let i=1;i<w.n;i++)if(dis(i)!==dis(i-1)){const H=w.hw,gk=new THREE.BufferGeometry();gk.setAttribute('position',new THREE.Float32BufferAttribute([...pt(i,-H,0),...pt(i,H,0),...pt(i,H,CH),...pt(i,-H,0),...pt(i,H,CH),...pt(i,-H,CH)],3));const m=new THREE.Mesh(gk,M.kara);m.userData.sabitGolge=true;g.add(m);}}
 // uçlar: ağız çerçevesi, genişlik değişimi, harita sonu
 for(const [i,ag,sn] of [[0,w.a0,-1],[w.n-1,w.a1,1]]){const H=w.hw,fx=w.NY[i]*-1*sn,fy=w.NX[i]*sn,dis=(v,h,o)=>{const p=pt(i,v,h);return[p[0]+fx*o,p[1],p[2]-fy*o];};   // f: dışarı
  if(!ag&&w.m.i<0)continue;   // elle yapılmış tüpe bağlanan açık uç (data/tunel_ek.js)
  if(!ag){const ucta=komsu(w.X[i]+fx*1.5,w.Y[i]+fy*1.5,w.Z[i]);if(!ucta){const gk=new THREE.BufferGeometry();gk.setAttribute('position',new THREE.Float32BufferAttribute([...pt(i,-H,0),...pt(i,H,0),...pt(i,H,CH),...pt(i,-H,0),...pt(i,H,CH),...pt(i,-H,CH)],3));const km=new THREE.Mesh(gk,M.kara);km.userData.sabitGolge=true;g.add(km);}
   for(const sg of [-1,1]){const x=w.X[i]+w.NX[i]*sg*(H+.6),y=w.Y[i]+w.NY[i]*sg*(H+.6);if(yer(x+fx*.6,y+fy*.6,w.Z[i]+1,-.25,w,o=>o.m.c===w.m.c)&&yer(x-fx*.6,y-fy*.6,w.Z[i]+1,-.25,w,o=>o.m.c===w.m.c))continue;q(B[1],pt(i,sg*H,0),pt(i,sg*(H+4),0),pt(i,sg*(H+4),CH),pt(i,sg*H,CH),[0,0],[.16,0],[.16,1],[0,1],.8,.8);}continue;}
  const TEK=EK&&EK.tek&&EK.tek.includes(w.r.ri),AK=EK&&EK.beyaz&&EK.beyaz.includes(w.r.ri)&&sn<0,KK=AK?1.28:1;const C=B[3],bx=(v0,v1,h0,h1,o0,o1,kk=KK)=>{const u=v=>v/4,t=[[v0,h0],[v1,h0],[v1,h1],[v0,h1]];const F=o=>t.map(e=>dis(e[0],e[1],o)),A=F(o1),D=F(o0),uv=t.map(e=>[u(e[0]),u(e[1])]);const o=[0,1,2].map(k=>(A[0][k]+A[2][k]+D[0][k]+D[2][k])/4),ort=(...p)=>[0,1,2].map(k=>p.reduce((s,e)=>s+e[k],0)/p.length-o[k]);qy(C,ort(...A),...A,...uv,kk);for(let e=0;e<4;e++){const n=(e+1)%4;qy(C,ort(A[e],A[n],D[n],D[e]),A[e],A[n],D[n],D[e],[0,0],[1,0],[1,.3],[0,.3],.9*kk);}};
  const top=CH+1.55;if(TEK){bx(-H-.6,H+.6,CH,CH+.3,-2.4,.1,.4);bx(-H+.05,-H+.55,-1,CH,-3,.1,.4);bx(H,H+.6,-1,CH,-1.2,.1,.5);   // iki tüp tek geniş ağızda: orta duvar geride ve karanlıkta (Eren'in fotoğrafları, Dez. 2026)
   if(w.r.f===1&&sn>0){const z0=w.Z[i],TP=Math.max(CH+.35,(window.ZPLAN?ZPLAN.orta(w.X[i]-fx*5,w.Y[i]-fy*5)+.03:hAt(w.X[i]-fx*8,w.Y[i]-fy*8)+.06)-z0),V0=-9.04-H+.1,V1=H-.1,D=(o,h)=>[fx*o,h,-fy*o],kes=[[window.ZPLAN?-3.4:0,TP],[6,TP],[6,TP-.35],[3.6,CH-.45],[0,CH-.45]];
    for(let e=0;e<4;e++){const a=kes[e],b=kes[e+1],yn=[D(0,1),D(1,0),D(.5,-.8),D(0,-1)][e],n0=B[3].C.length;for(let v=V0;v<V1-.01;v+=(V1-V0)/5){const v1=v+(V1-V0)/5;qy(C,yn,dis(v,a[1],a[0]),dis(v1,a[1],a[0]),dis(v1,b[1],b[0]),dis(v,b[1],b[0]),[v/4,0],[v1/4,0],[v1/4,.6],[v/4,.6],[1,.8,.5,.4][e]);}
     if(e===0)for(let k=n0;k<C.C.length;k+=3){C.C[k]=.27;C.C[k+1]=.32;C.C[k+2]=.17;}}   // üstü çim
    for(const v of [V0,V1])qy(C,[(w.NX[i])*Math.sign(v),0,-w.NY[i]*Math.sign(v)],dis(v,CH-.45,0),dis(v,CH-.45,3.6),dis(v,TP,6),dis(v,TP,0),[0,0],[1,0],[1,1],[0,1],.8);
    bx(V0,V1,TP+.98,TP+1.03,5.82,5.88,.4);bx(V0,V1,TP+.1,TP+.14,5.83,5.87,.4);for(let v=V0+.1;v<V1;v+=.3)qy(C,D(1,0),dis(v-.012,TP+.1,5.85),dis(v+.012,TP+.1,5.85),dis(v+.012,TP+1,5.85),dis(v-.012,TP+1,5.85),[0,0],[0,0],[0,0],[0,0],.4);}}
  else if(AK){bx(-H-.7,H+1,CH,top,-2.4,.35);bx(-H-.7,-H,-1,CH,-1.2,.35);bx(H,H+1,-1,CH,-1.2,.35,.7);}
  else{bx(-H-3,H+3,CH,top,-2.4,.35);bx(-H-3,-H,-1,CH,-1.2,.35);bx(H,H+3,-1,CH,-1.2,.35);}
  if(HS<CH)for(let k=0;k<KE.length-1;k++){const a=KE[k],b=KE[k+1],t=[[a[0],a[1]],[b[0],b[1]],[b[0],CH+.12],[a[0],CH+.12]].map(e=>dis(e[0],e[1],.3));qy(C,[fx,0,-fy],...t,...[a,b,[b[0],CH],[a[0],CH]].map(e=>[e[0]/4,e[1]/4]),1);}   // kemerin köşe dolgusu
  // ağız önündeki asfalt (arazi ızgarasının açıldığı yer)
  const z=ag.g;q(B[4],dis(-H,.02,-.1),dis(-H,.03-z*5,5),dis(H,.03-z*5,5),dis(H,.02,-.1),[0,0],[0,5/18],[1,5/18],[1,0],1,1);
  // korkuluk (Absturzsicherung) ağız üstünde
  if(!TEK)for(const h of [top+.45,top+.95])bx(-H-3,H+3,h,h+.06,-.1,0);if(!TEK)for(let v=-H-3;v<=H+3.01;v+=(2*H+6)/Math.round((2*H+6)/1.8))bx(v-.03,v+.03,top,top+1,-.09,-.03);}
 const ym=yolMat(w);if(!ym.gun)ym.gun=new THREE.MeshLambertMaterial({map:ym.map,side:THREE.DoubleSide});
 [ym,M.wall,M.ceil,M.con,ym.gun].forEach((mt,k)=>{const b=B[k];if(!b.P.length)return;const e=new THREE.BufferGeometry();e.setAttribute('position',new THREE.Float32BufferAttribute(b.P,3));e.setAttribute('uv',new THREE.Float32BufferAttribute(b.U,2));e.setAttribute('color',new THREE.Float32BufferAttribute(b.C,3));e.computeVertexNormals();e.computeBoundingSphere();const m=new THREE.Mesh(e,mt);m.castShadow=k===2||k===3;m.receiveShadow=k>=3;m.name='tunel'+k;m.userData.sabitGolge=true;m.matrixAutoUpdate=false;g.add(m);});
 root.add(g);w.mesh=g;}
/* ---------- rampa istinat duvarları: arazi yoldan 0,8 m'den yüksekse. Karoların arazisi yüklenince kurulur ---------- */
const rHazir=r=>{for(let i=0;i<r.n;i+=3)if(r.R[i]&&!(r.X[i]>=X0&&r.X[i]<=X1&&r.Y[i]>=Y0&&r.Y[i]<=Y1)&&typeof extBlockedOut==='function'&&(()=>{const b=[-1938.4,2976.8,-3311.4,4471];return r.X[i]>b[0]+13&&r.X[i]<b[1]-13&&r.Y[i]>b[2]+13&&r.Y[i]<b[3]-13;})()&&extBlockedOut(r.X[i],r.Y[i]))return false;return true;};
function rampaKur(q){
 const r=q.r,H=r.hw+.45,C={P:[],U:[],C:[],nt:1};for(const sg of [-1,1]){const SG=window.ZPLAN&&r.ri===289&&sg>0?1.15:2.95;if(r.ri===9003&&sg>0)continue;let on=null,u=0;for(let i=0;i<r.n;i++){const a=Math.max(0,i-1),b=Math.min(r.n-1,i+1),dx=r.X[b]-r.X[a],dy=r.Y[b]-r.Y[a],l=Math.hypot(dx,dy)||1,nx=dy/l*sg,ny=-dx/l*sg,x=r.X[i]+dy/l*r.s+nx*H,y=r.Y[i]-dx/l*r.s+ny*H,z=r.Z[i]+r.K[i]*H*sg;
   let t=r.R[i]?Math.max(hAt(x+nx*2.4,y+ny*2.4),hAt(x+nx*3.4,y+ny*3.4)):-1e9;if(t<z+.45||t>z+14)t=null;else if(window.TUNEL_EK&&YZ.rampa.some(o=>o.r!==r&&o.r.R&&(()=>{const e=o.r;for(let k=1;k<e.n;k++){if(!e.R[k])continue;const ex=e.X[k]-e.X[k-1],ey=e.Y[k]-e.Y[k-1],q=((x-e.X[k-1])*ex+(y-e.Y[k-1])*ey)/(ex*ex+ey*ey||1);if(q<0||q>1)continue;if(Math.abs(((x-e.X[k-1])*ey-(y-e.Y[k-1])*ex)/Math.hypot(ex,ey)-e.s)<e.hw+1)return true;}return false;})()))t=null;const su=t===null?null:{x,y,z:z-.6,t,nx,ny,d:hAt(x+nx*2.95,y+ny*2.95)+(SG<2?.1:.05)};if(on&&su){const L=Math.hypot(x-on.x,y-on.y)/4,ak=EK&&EK.beyaz&&EK.beyaz.includes(r.ri)&&sg<0,K=ak?1.28:.86,N=(p,o,h)=>[p.x+p.nx*o,h,-p.y-p.ny*o],D=(yn,o0,h0,o1,h1,k,v0=0,v1=.1)=>qy(C,yn,N(on,o0,on[h0[0]]+h0[1]),N(su,o0,su[h0[0]]+h0[1]),N(su,o1,su[h1[0]]+h1[1]),N(on,o1,on[h1[0]]+h1[1]),[u,v0],[u+L,v0],[u+L,v1],[u,v1],k),ic=[-nx,0,ny],ds=[nx,0,-ny],ust=[0,1,0];
    // duvar: 0,35 m kalın, zeminden 0,75 m yukarı; üstünde koyu metal ray; arkasında dar taş kaldırım
    D(ic,0,['z',0],0,['t',.75],K,0,(on.t-on.z)/4);D(ust,0,['t',.75],.35,['t',.75],K*1.05);D(ds,.35,['t',-.1],.35,['t',.75],K*.9);D(ust,.35,[SG<2?'d':'t',.05],SG,['d',0],.74,0,.65);
    if(!ak){D(ic,-.02,['t',.88],-.02,['t',1.04],.24);D(ust,-.02,['t',1.04],.14,['t',1.04],.3);D(ds,.14,['t',.88],.14,['t',1.04],.24);const px=(on.x+su.x)/2+nx*.06,py=(on.y+su.y)/2+ny*.06,h=(on.t+su.t)/2,ex=(su.x-on.x)/(L*4)*.04,ey=(su.y-on.y)/(L*4)*.04;qy(C,ic,[px-ex,h+.7,-py+ey],[px+ex,h+.7,-py-ey],[px+ex,h+.9,-py-ey],[px-ex,h+.9,-py+ey],[0,0],[0,0],[0,0],[0,0],.22);}
    u+=L;}if(!on!==!su){const p=on||su;qy(C,[0,.01,0],[p.x,p.z,-p.y],[p.x+p.nx*.35,p.z,-p.y-p.ny*.35],[p.x+p.nx*.35,p.t+.75,-p.y-p.ny*.35],[p.x,p.t+.75,-p.y],[0,0],[.1,0],[.1,.3],[0,.3],.8);}on=su;}}
 if(!C.P.length){q.mesh=null;q.bos=1;return;}const e=new THREE.BufferGeometry();e.setAttribute('position',new THREE.Float32BufferAttribute(C.P,3));e.setAttribute('uv',new THREE.Float32BufferAttribute(C.U,2));e.setAttribute('color',new THREE.Float32BufferAttribute(C.C,3));e.computeVertexNormals();e.computeBoundingSphere();const m=q.mesh=new THREE.Mesh(e,mats().con);m.castShadow=m.receiveShadow=true;m.name='tunelrampa';m.userData.sabitGolge=true;m.matrixAutoUpdate=false;root.add(m);}
// kamera uzak düzleminden uzun tüneller: görüş sonunda karanlık perde (gökyüzü görünmesin)
let PE=null;function perde(px,py){if(!PE){PE=[0,1].map(()=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),mats().kara);m.visible=false;m.userData.sabitGolge=true;m.name='tunelperde';root.add(m);return m;});}let W=null,s=0,B=160;for(const w of T.yol){if(w.L<500||!w.mesh||!w.mesh.visible)continue;for(let i=0;i<w.n;i+=2){const d=Math.hypot(w.X[i]-px,w.Y[i]-py);if(d<B){B=d;W=w;s=w.S[i];}}}
 const D=Math.min(460,camera.far*.8);PE.forEach((m,k)=>{const S=k?s+D:s-D;m.visible=!!W&&S>2&&S<W.L-2;if(!m.visible)return;let i=1;while(i<W.n-1&&W.S[i]<S)i++;m.position.set(W.X[i],W.Z[i]+W.ch/2,-W.Y[i]);m.rotation.set(0,Math.atan2(W.NY[i],W.NX[i]),0);m.scale.set(W.hw*2,W.ch,1);});}
let tA=0;T.guncelle=function(px,py){if(T.yol.some(w=>w.mesh))perde(px,py);let kur1=true;for(const w of T.yol){const d=Math.hypot(Math.max(w.bb[0]-px,0,px-w.bb[1]),Math.max(w.bb[2]-py,0,py-w.bb[3]));if(d<450&&!w.mesh&&kur1){kur(w);kur1=false;}if(w.mesh)w.mesh.visible=d<550;}
 let r1=true;for(const q of YZ.rampa){const d=Math.hypot(q.x-px,q.y-py);if(q.mesh)q.mesh.visible=d<600;else if(r1&&!q.bos&&d<450&&rHazir(q.r)){rampaKur(q);r1=false;}}};

/* ---------- kamera: tünelden dışarı taşmasın ---------- */
const _t=new THREE.Vector3(),_d=new THREE.Vector3(),prev=scene.onBeforeRender;
const acik=(x,y,z)=>{const b=yer(x,y,null,0);if(b&&ic(b)&&z>b.z+.25&&z<b.z+tavan(b.w,b.v)-.35&&b.o>.4)return true;if(b&&!ic(b))return z>b.z+.2;return !b&&z>hAt(x,y)+.3;};
scene.onBeforeRender=function(r,s,cam){if(prev)prev.apply(this,arguments);if(cam!==camera||typeof P==='undefined'||typeof hero==='undefined')return;const n=performance.now();if(n-tA>300){tA=n;T.guncelle(P.x,P.y);}
 const hz=hero.position.y,b=yer(P.x,P.y,hz);T.ici=ic(b);if(!T.ici)return;_t.set(P.x,hz+1.5,-P.y);_d.copy(cam.position).sub(_t);const L=_d.length();if(L<1e-3)return;_d.multiplyScalar(1/L);let ok=L;
 for(let t=.3;t<=L;t+=.3)if(!acik(_t.x+_d.x*t,-(_t.z+_d.z*t),_t.y+_d.y*t)){ok=Math.max(.4,t-.4);break;}
 if(ok<L-1e-3){cam.position.copy(_t).addScaledVector(_d,ok);cam.lookAt(_t);cam.updateMatrixWorld();}};
})();
