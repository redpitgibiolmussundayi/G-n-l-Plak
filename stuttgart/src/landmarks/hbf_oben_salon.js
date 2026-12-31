/* Stuttgart Hbf (oben), Paket 2: büyük salon (u −8…82). hbf_oben.js'ten SONRA, hbf.js'ten ÖNCE yüklenir.
   Veri: data/bahn/hbf_oben.json → salon (çatı çokgeni: kutu, şerit, yarık başlangıçları). Kesit PDF s. 19: kutu tepesi peronun 9,5 m, şerit 6,2 m üstünde.
   Görünüş: foto 1341, 356, 1346, 1616 (s. 21–23), baş kısım k288–k316 (s. 15–16).
   ANNAHME: kolon yeri/aralığı (kenardan 2,2 m, ~11 m), kiriş ve makas ölçüleri, lamba aralığı, baş kısmın yüksekliği (6,2 m), kutuların baş kısımdan sonra başlaması, beton ada kotu, kırmızı ayakların ölçüsü. */
const HBF_SALON=window.HBF_SALON={ready:false};
(function(){
'use strict';
const S=HBF_SALON,O=HBF_OBEN;let Y0=null;
const lerp=(a,b,t)=>a+(b-a)*t,DX=2.2,UE=81.7,ZB=6.2,ZS=8.9;                     // ZB: kutu alt kirişi/şerit, ZS: saçak altı (peron üstünden)
S.sinir=(e,u)=>[lerp(e.a[0],e.b[0],(u-30)/51.3),lerp(e.a[1],e.b[1],(u-30)/51.3)];   // kutu/şerit kenarları u'da
// yerleşim: çerçeveler, kolonlar, levha askıları; çarpışma ve hbf.js aynı listeyi kullanır
S.yer=function(){if(Y0)return Y0;Y0={cerceve:[],peron:[],beton:[],engel:[],levha:[],bas:[],isik:[]};const D=O.D&&O.D.salon;if(!D)return Y0;
 for(const e of D.kutu){const s=e.s+1.5,F=[];for(let i=0;i<7;i++)F.push(+lerp(s,80.9,i/6).toFixed(2));Y0.cerceve[e.k]=F;
  for(const u of F){const q=O.kenar(e.k,u);for(const v of [q[0]+DX,q[1]-DX]){Y0.peron.push([u,v]);Y0.engel.push([u,v,.24]);}}
  for(let j=0;j<3;j++){const u=e.s+1.6+3.75*[2,9,16][j]+.65,q=S.sinir(e,u);Y0.isik.push([u,lerp(q[0],q[1],j%2?.73:.27),ZS-.09]);}   // ışık kaynağı gerçek lambanın üstünde
  Y0.levha[e.k]=[e.k?[7,5.38]:[F[0],ZB-.18],[80.9,ZB-.18]];}                      // [u, askı kotu]: önde makas (Gleis 1/2'de ilk çerçeve), arkada son çerçeve
 D.serit.forEach((e,i)=>{if(i===6)return;for(let j=0;j<7;j++){const u=lerp(e.s+1.5,80.9,j/6),q=S.sinir(e,u);Y0.beton.push([u,(q[0]+q[1])/2,5.95]);}});
 // baş kısım: tek sıra kare beton kolon, u −3,4; yürüme yolu batıda ~10 m, peron ağızlarının önü açık
 for(const v of [-3.6,9.7,29.6,49.8,70,89.8,109.9,130,148.2]){Y0.bas.push([-3.4,v]);Y0.engel.push([-3.4,v,.42]);}
 return Y0;};

function bauen(){const D=O.D.salon,PT=O.D.kot.peron,N=S.yer(),yuz=O.yuz,UP=[0,0,1],DN=[0,0,-1],R=THREE.RepeatWrapping,C=THREE.ClampToEdgeWrapping,rnd=O.rnd;
 const V=(u,v,z)=>{const p=O.xy(u,v);return [p[0],p[1],PT+z];},o0=O.xy(0,0),eu=O.xy(1,0).map((a,i)=>a-o0[i]),ev=O.xy(0,1).map((a,i)=>a-o0[i]),nU=s=>[eu[0]*s,eu[1]*s,0],nV=s=>[ev[0]*s,ev[1]*s,0];
 const ahsap=O.Y(),sac=O.Y(),cam=O.Y(),cub=O.Y(),ada=O.Y();
 // birim kutu instance listeleri: ince (gölgesiz), ana (gölgeli), beton, lamba
 const L={ince:[],ana:[],beton:[],lamba:[]},YS='#52645c',YD='#3c4b45',YA='#6f8d82',KR='#421a1d';
 const kir=(l,a,b,w,h,c)=>L[l].push([V(...a),V(...b),w,h,c]);
 const dortgen=(A,u0,u1,f,z,n,us,vs)=>{const p=f(u0),q=f(u1);yuz(A,[V(u0,p[0],z[0]),V(u1,q[0],z[0]),V(u1,q[1],z[1]),V(u0,p[1],z[1])],n,[u0/us,p[0]/vs,u1/us,q[0]/vs,u1/us,q[1]/vs,u0/us,p[1]/vs]);};
 const camV=(u0,u1,v0,v1,z0,z1,n)=>yuz(cam,[V(u0,v0,z0),V(u1,v1,z0),V(u1,v1,z1),V(u0,v0,z1)],n,[u0/4,0,u1/4,0,u1/4,1,u0/4,1]);
 const camE=(u,v0,v1,z0,zs,zt,n)=>{const c=(v0+v1)/2;for(const [a,b,za,zb] of [[v0,c,zs,zt],[c,v1,zt,zs]])yuz(cam,[V(u,a,z0),V(u,b,z0),V(u,b,zb),V(u,a,za)],n,[a/4,0,b/4,0,b/4,1,a/4,1]);};
 // ---- 8 yüksek kutu
 for(const e of D.kutu){const k=e.k,s=e.s,f=u=>S.sinir(e,u),F=N.cerceve[k],mid=u=>{const q=f(u);return (q[0]+q[1])/2;};
  dortgen(ahsap,s,UE,u=>[f(u)[0]-.2,mid(u)],[ZS,ZS+.38],DN,3,3);dortgen(ahsap,s,UE,u=>[mid(u),f(u)[1]+.2],[ZS+.38,ZS],DN,3,3);
  dortgen(sac,s-.15,UE+.15,u=>[f(u)[0]-.3,mid(u)],[ZS+.22,9.5],UP,4,2);dortgen(sac,s-.15,UE+.15,u=>[mid(u),f(u)[1]+.3],[9.5,ZS+.22],UP,4,2);
  const a=f(s),b=f(UE);
  for(const i of [0,1]){const g=i?1:-1,y=i?.3:-.3;yuz(sac,[V(s-.15,a[i]+y,ZS-.06),V(UE+.15,b[i]+y,ZS-.06),V(UE+.15,b[i]+y,ZS+.22),V(s-.15,a[i]+y,ZS+.22)],nV(g),[0,0,20,0,20,.1,0,.1]);
   camV(s,UE,a[i],b[i],ZB+.15,ZS,nV(g));kir('ana',[s,a[i],ZB],[UE,b[i],ZB],.26,.34,YD);kir('ince',[s,a[i],7.62],[UE,b[i],7.62],.1,.12,YS);kir('ince',[s,a[i],ZS-.08],[UE,b[i],ZS-.08],.16,.16,YD);}
  // alınlar: önde baş kısmın üstünde, arkada alçak çatının üstüne kadar inen sütlü cam (foto 1341)
  camE(s,a[0],a[1],ZB+.1,ZS,ZS+.4,nU(-1));camE(UE,b[0],b[1],4.28,ZS,ZS+.4,nU(1));
  kir('ince',[UE,b[0],4.36],[UE,b[1],4.36],.16,.2,YD);kir('ince',[UE,b[0],ZB],[UE,b[1],ZB],.12,.16,YS);kir('ince',[s,a[0],ZS-.05],[s,a[1],ZS-.05],.12,.14,YS);
  for(const i of [0,1])kir('ince',[UE,b[i],4.28],[UE,b[i],ZS],.16,.16,YD);
  for(const u of F){const q=f(u),m=mid(u),pk=O.kenar(k,u),c=[pk[0]+DX,pk[1]-DX];
   kir('ana',[u,q[0],ZB],[u,q[1],ZB],.24,.36,YD);                                 // enine ana kiriş: kolonların başı, levhalar buna asılı
   for(const i of [0,1]){const g=i?1:-1;kir('ana',[u,c[i],0],[u,c[i],ZB-.18],.32,.36,YS);kir('ana',[u,q[i],ZB],[u,q[i],ZS],.2,.24,YS);kir('ince',[u,q[i],ZS-.12],[u,m,ZS+.24],.16,.24,YD);
    kir('ince',[u,c[i],4.9],[u,c[i]-g*1.05,ZB-.2],.1,.1,YS);kir('ince',[u,q[i],7.75],[u,q[i]-g*1.1,ZS],.1,.1,YS);}}
  for(const t of [.27,.73]){const la=u=>{const q=f(u);return lerp(q[0],q[1],t);};kir('ince',[s,la(s),ZS+.12],[UE,la(UE),ZS+.12],.1,.12,YD);for(let u=s+1.6;u<UE-1.4;u+=3.75)L.lamba.push([V(u,la(u),ZS-.04),V(u+1.3,la(u+1.3),ZS-.04),.16,.09,'#ffffff']);}}
 // ---- 7 alçak şerit (V kesit), yanlarda sık çubuklu etek; Gleis 2–3 arasında yok
 D.serit.forEach((e,i)=>{const s=e.s,f=u=>S.sinir(e,u),mid=u=>{const q=f(u);return (q[0]+q[1])/2;},a=f(s),b=f(UE);
  dortgen(ahsap,s,UE,u=>[f(u)[0],mid(u)],[ZB,5.98],DN,3,3);dortgen(ahsap,s,UE,u=>[mid(u),f(u)[1]],[5.98,ZB],DN,3,3);
  dortgen(sac,s,UE,u=>[f(u)[0],mid(u)],[ZB+.2,6.18],UP,4,2);dortgen(sac,s,UE,u=>[mid(u),f(u)[1]],[6.18,ZB+.2],UP,4,2);
  for(const j of [0,1]){const g=j?1:-1;yuz(cub,[V(s,a[j],5.1),V(UE,b[j],5.1),V(UE,b[j],ZB),V(s,a[j],ZB)],nV(g),[s/3.2,0,UE/3.2,0,UE/3.2,1,s/3.2,1]);
   kir('ana',[s,a[j],ZB+.06],[UE,b[j],ZB+.06],.18,.3,YD);kir('ince',[s,a[j],5.08],[UE,b[j],5.08],.12,.14,YD);}
  for(const [u,q] of [[s,a],[UE,b]])kir('ince',[u,q[0],ZB+.04],[u,q[1],ZB+.04],.2,.28,YD);
  for(let u=s+2;u<UE-1.4;u+=5.6)L.lamba.push([V(u,mid(u)+.5,5.93),V(u+1.3,mid(u+1.3)+.5,5.93),.15,.08,'#ffffff']);});
 for(const [u,v,h] of N.beton){L.beton.push([V(u,v,0),V(u,v,h),.55,.55,'#ffffff']);L.beton.push([V(u,v,0),V(u,v,.5),.8,.8,'#d9d6cf']);kir('ince',[u,v-2.3,5.92],[u,v+2.3,5.92],.2,.22,YD);}
 // yarıkların üstünden geçen ince bağ kirişleri (Gleis 2–3 arası tamamen açık)
 D.bosluk.forEach((g,i)=>{if(!i)return;const sol=D.kutu.concat(D.serit),A=sol.find(e=>Math.abs(e.a[1]-g[0])<.02),B=sol.find(e=>Math.abs(e.a[0]-g[1])<.02),n=7;
  for(let j=0;j<n;j++){const u=lerp(g[2]+(g[2]>20?1.5:3),80.9,j/(n-1));kir('ince',[u,S.sinir(A,u)[1],ZB+.08],[u,S.sinir(B,u)[0],ZB+.08],.16,.26,YA);}});
 // ---- baş kısım: 6,2 m'de kapalı bant, koyu trapez sac, yeşil makaslar, beton kolonlar
 const bu=v=>{const w=D.bati;if(v<=w[0][0])return w[0][1];for(let i=1;i<w.length;i++)if(v<=w[i][0]){const a=w[i-1],b=w[i];return b[0]-a[0]<.01?b[1]:lerp(a[1],b[1],(v-a[0])/(b[0]-a[0]));}return w[w.length-1][1];};
 const dil=[];for(const e of D.kutu)dil.push([e.a[0],e.a[1],e.s]);for(const e of D.serit)dil.push([e.a[0],e.a[1],e.s]);for(const g of D.bosluk)dil.push(g.slice());dil.sort((a,b)=>a[0]-b[0]);dil[0][0]=-5.4;dil[dil.length-1][1]=151;
 for(const [v0,v1,s] of dil){const br=[v0,...D.bati.map(b=>b[0]).filter(v=>v>v0+.05&&v<v1-.05),v1];
  for(let i=1;i<br.length;i++){const a=br[i-1],b=br[i];if(b-a<.02)continue;const p=bu(a+.005),q=bu(b-.005);
   yuz(sac,[V(p,a,ZB),V(s,a,ZB),V(s,b,ZB),V(q,b,ZB)],DN,[p/4,a/2,s/4,a/2,s/4,b/2,q/4,b/2]);yuz(sac,[V(p,a,ZB+.24),V(s,a,ZB+.24),V(s,b,ZB+.24),V(q,b,ZB+.24)],UP,[p/4,a/2,s/4,a/2,s/4,b/2,q/4,b/2]);kir('ana',[p,a,ZB+.08],[q,b,ZB+.08],.2,.4,YD);}
  kir('ince',[s,v0,ZB+.08],[s,v1,ZB+.08],.18,.36,YD);}
 for(const [p,s] of [[-5.4,4.65],[151,25.8]])kir('ana',[bu(p),p,ZB+.08],[s,p,ZB+.08],.2,.4,YD);
 for(let i=1;i<dil.length;i++){const a=dil[i-1][2],b=dil[i][2];if(Math.abs(a-b)>.4)kir('ince',[a,dil[i][0],ZB+.08],[b,dil[i][0],ZB+.08],.18,.36,YD);}
 const makas=(a,b)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(2,Math.round(l/2.4)),p=(t,z)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),z],zo=6.08,zu=5.45;kir('ana',p(0,zo),p(1,zo),.18,.16,YS);kir('ana',p(0,zu),p(1,zu),.16,.14,YS);
  for(let i=0;i<n;i++){const o=i%2;kir('ince',p(i/n,o?zo:zu),p((i+1)/n,o?zu:zo),.08,.08,YS);}};
 const VT=N.bas.map(p=>p[1]);makas([-3.4,-5.2],[-3.4,150.6]);makas([1.6,-5.2],[1.6,150.6]);makas([7,14.1],[7,104.5]);makas([7,115.7],[7,150.8]);makas([7,107.7],[7,112]);
 for(const v of VT){const d=dil.find(d=>v>=d[0]&&v<=d[1]);makas([bu(v)+.1,v],[d?d[2]-.1:12,v]);}
 for(const [u,v] of N.bas){L.beton.push([V(u,v,0),V(u,v,5.4),.6,.6,'#ffffff']);L.beton.push([V(u,v,5.4),V(u,v,ZB),.3,.3,'#8f918c']);}
 for(let v=0;v<149;v+=6.7)for(const u of [-.6,4]){const d=dil.find(d=>v>=d[0]&&v<=d[1]);if(d&&d[2]>u+1.5)L.lamba.push([V(u,v,5.98),V(u,v+1.3,5.98),.16,.09,'#ffffff']);}
 // ---- raylar arası beton ada
 for(const q of D.ada)for(let i=1;i<q.length;i++){const a=q[i-1],b=q[i],zA=-.01;yuz(ada,[V(a[0],a[1],zA),V(b[0],b[1],zA),V(b[0],b[2],zA),V(a[0],a[2],zA)],UP,[a[0]/4,a[1]/4,b[0]/4,b[1]/4,b[0]/4,b[2]/4,a[0]/4,a[2]/4]);
  for(const j of [1,2])yuz(ada,[V(a[0],a[j],-1.1),V(b[0],b[j],-1.1),V(b[0],b[j],zA),V(a[0],a[j],zA)],nV(j>1?1:-1),[a[0]/4,0,b[0]/4,0,b[0]/4,.28,a[0]/4,.28]);
  for(const [t,g,on] of [[a,-1,i===1],[b,1,i===q.length-1]])if(on)yuz(ada,[V(t[0],t[1],-1.1),V(t[0],t[2],-1.1),V(t[0],t[2],zA),V(t[0],t[1],zA)],nU(g),[t[1]/4,0,t[2]/4,0,t[2]/4,.28,t[1]/4,.28]);}
 // ---- Gleis 16 dışındaki şeridi taşıyan koyu kırmızı ayaklar (foto 1341)
 {const e=D.serit[6];for(let j=0;j<6;j++){const u=lerp(28,79,j/5),q=S.sinir(e,u),v=q[1],w=O.xy(u,v+2.6),zg=Math.min(-.02,hAt(w[0],w[1])-PT);
  kir('ana',[u,q[0]+.2,5.86],[u,v+.7,5.86],.22,.24,KR);for(const d of [0,.75]){kir('ana',[u,v+.1+d,5.8],[u,v+2.2+d,zg-.3],.17,.17,KR);}for(let i=1;i<6;i++){const t=i/6,z=lerp(5.8,zg,t),x=v+.1+2.1*t;kir('ince',[u,x,z],[u,x+.75,z-.12],.09,.09,KR);}
  kir('ana',[u-1.2,v+.1,5.8],[u-1.2,v+.3,zg-.3],.15,.15,KR);}}

 // ---- dokular
 const tA=O.tuval(256,256,(g,w,h)=>{g.fillStyle='#6d5237';g.fillRect(0,0,w,h);for(let i=0;i<16;i++){const c=92+rnd()*34|0;g.fillStyle='rgb('+c+','+(c*.8|0)+','+(c*.6|0)+')';g.fillRect(i*16,0,15,h);g.fillStyle='rgba(40,26,14,.6)';g.fillRect(i*16+15,0,1.4,h);}for(let i=0;i<500;i++){g.fillStyle='rgba(50,34,18,.16)';g.fillRect((rnd()*16|0)*16+rnd()*12,rnd()*h,1.2,16+rnd()*50);}g.fillStyle='rgba(30,20,12,.55)';g.fillRect(0,0,w,2);g.fillRect(0,h/2,w,2);},R,R);
 const tS=O.tuval(64,64,(g,w,h)=>{for(let i=0;i<4;i++){const y=i*h/4;g.fillStyle='#53585a';g.fillRect(0,y,w,h/4);g.fillStyle='#3d4244';g.fillRect(0,y+h/8,w,h/8);g.fillStyle='#6b7072';g.fillRect(0,y,w,1.5);}},R,R);
 // sütlü, sararmış plaka: 4 m'de 16 dikey çubuk, ortada yatay ek, kirli alt kenar
 const tC=O.tuval(512,256,(g,w,h)=>{for(let i=0;i<16;i++){const y=rnd(),c=[224-y*14,209-y*18,174-y*26];g.fillStyle='rgb('+c.map(a=>a|0).join()+')';g.fillRect(i*32,0,32,h);for(let j=0;j<5;j++){g.fillStyle='rgba(150,118,66,'+(.05+rnd()*.09).toFixed(2)+')';g.fillRect(i*32+rnd()*26,0,3+rnd()*7,h);}}
  const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,'rgba(120,92,48,.28)');q.addColorStop(.25,'rgba(120,92,48,0)');q.addColorStop(.7,'rgba(120,92,48,0)');q.addColorStop(1,'rgba(96,74,42,.45)');g.fillStyle=q;g.fillRect(0,0,w,h);g.fillStyle='#4a5f55';for(let i=0;i<16;i++)g.fillRect(i*32,0,2.6,h);g.fillRect(0,0,w,3);g.fillRect(0,h-3,w,3);},R,C);
 const tK=O.tuval(256,64,(g,w,h)=>{g.clearRect(0,0,w,h);g.fillStyle='#4d6f62';for(let i=0;i<8;i++)g.fillRect(i*32+4,0,7,h);},R,C);
 // beton kolon: doku x'i kolon boyunca (6 m), boya pul pul dökülmüş
 const tB=O.tuval(512,64,(g,w,h)=>{g.fillStyle='#d2cfc8';g.fillRect(0,0,w,h);O.kum(g,1500,0,0,w,h,170,232);for(let i=0;i<46;i++){const x=rnd()*w,y=rnd()*h,r=2+rnd()*rnd()*13;g.fillStyle=['rgba(150,144,134,.6)','rgba(118,110,99,.5)','rgba(228,226,220,.7)'][rnd()*3|0];g.beginPath();for(let a=0;a<9;a++){const q=r*(.45+rnd()*.7);g.lineTo(x+Math.cos(a*.7)*q*1.3,y+Math.sin(a*.7)*q);}g.fill();}},R,R);
 const tD=O.tuval(256,256,(g,w,h)=>{g.fillStyle='#8b8780';g.fillRect(0,0,w,h);for(let i=0;i<150;i++){const c=rnd()<.5?60:160;g.fillStyle='rgba('+c+','+(c-3)+','+(c-8)+',.045)';g.beginPath();g.ellipse(rnd()*w,rnd()*h,6+rnd()*36,4+rnd()*20,rnd()*3,0,7);g.fill();}O.kum(g,5200,0,0,w,h,96,165);g.fillStyle='rgba(60,57,52,.6)';g.fillRect(0,0,w,1.5);g.fillRect(0,0,1.5,h);},R,R);
 const DS=THREE.DoubleSide,mC=O.mat('salon-cam',{map:tC,side:DS,shadowSide:DS,roughness:.7,emissive:0xffffff,emissiveMap:tC,emissiveIntensity:.3}),mL=O.mat('salon-lamba',{color:0xf6f5ec,emissive:0xffffff,emissiveIntensity:.25,roughness:.5}),mA=O.mat('salon-ahsap',{map:tA,emissive:0xffe2b0,emissiveMap:tA,emissiveIntensity:0}),mS=O.mat('salon-sac',{map:tS,roughness:.7,shadowSide:THREE.DoubleSide}),mI=O.mat('salon-celik',{color:0xffffff,roughness:.62,metalness:.12}),mB=O.mat('salon-beton',{map:tB}),mD=O.mat('salon-ada',{map:tD}),mK=O.mat('salon-cubuk',{map:tK,alphaTest:.45,side:DS});
 const M=S.meshes={ahsap:O.mesh(ahsap,mA,'salon-ahsap'),sac:O.mesh(sac,mS,'salon-sac'),cam:O.mesh(cam,mC,'salon-cam'),cubuk:O.mesh(cub,mK,'salon-cubuk'),ada:O.mesh(ada,mD,'salon-ada')};
 M.sac.castShadow=M.cam.castShadow=true;   // büyük çatı gölgesini sac verir; sütlü cam da güneşi keser (net ışık lekesi geçirmez), çubuk ve ince kiriş gölgesiz
 // ---- instance'lar: birim kutu, iki nokta arasına gerilir
 const c0=O.xy(37,73),kure=new THREE.Sphere(new THREE.Vector3(c0[0],PT+4,-c0[1]),104),X=new THREE.Vector3(),YY=new THREE.Vector3(),Z=new THREE.Vector3(),UPV=new THREE.Vector3(0,1,0),m4=new THREE.Matrix4(),col=new THREE.Color();
 const staebe=S.staebe=(ad,l,mt,kure,cast)=>{const g=new THREE.BoxBufferGeometry(1,1,1),im=new THREE.InstancedMesh(g,mt,l.length);g.boundingSphere=kure;
  l.forEach(([a,b,w,h,c],i)=>{X.set(b[0]-a[0],b[2]-a[2],-(b[1]-a[1]));const n=X.length();X.divideScalar(n);if(Math.abs(X.y)>.97)Z.set(eu[0],0,-eu[1]).cross(X).normalize();else Z.crossVectors(X,UPV).normalize();YY.crossVectors(Z,X).normalize();
   m4.makeBasis(X.clone().multiplyScalar(n),YY.clone().multiplyScalar(h),Z.clone().multiplyScalar(w));m4.setPosition((a[0]+b[0])/2,(a[2]+b[2])/2,-(a[1]+b[1])/2);im.setMatrixAt(i,m4);im.setColorAt(i,col.set(c));});
  im.name=ad;im.castShadow=!!cast;im.receiveShadow=!/lamba/.test(ad);im.matrixAutoUpdate=false;scene.add(im);O.tris+=12*l.length;return im;};
 const inst=(ad,mt,cast)=>{M[ad]=staebe('salon-'+ad,L[ad],mt,kure,cast);};
 inst('ince',mI);inst('ana',mI,true);inst('beton',mB,true);inst('lamba',mL);
 // gece: lamba ışığının peron ve adaya düşen kısmı (kendi dokusuyla toplanır, yalnız gece çizilir; nokta ışık açmaktan ucuz). ANNAHME: şiddet
 const zem=[[O.Y(),O.meshes[0].material.map],[O.Y(),O.meshes[1].material.map],[O.Y(),tD]],zc=zem.map(()=>[]),gu=u=>u<2?.55:u>90?0:u>76?(90-u)/14:1;
 {const q4=(i,a,b,p,q,uv)=>{yuz(zem[i][0],[V(a,p[0],.012),V(b,q[0],.012),V(b,q[1],.012),V(a,p[1],.012)],UP,uv);for(const u of [a,b,b,a]){const g=gu(u);zc[i].push(g,g,g);}},us=[.8,2,20,40,60,76,83,90];
  for(let k=0;k<8;k++)for(let i=1;i<us.length;i++){const a=us[i-1],b=us[i],p=O.kenar(k,a),q=O.kenar(k,b);q4(0,a,b,[p[0]+1.65,p[1]-1.65],[q[0]+1.65,q[1]-1.65],[a/8,p[0]/8,b/8,q[0]/8,b/8,q[1]/8,a/8,p[1]/8]);
   q4(1,a,b,[p[0],p[0]+1.65],[q[0],q[0]+1.65],[0,a/2,0,b/2,1,b/2,1,a/2]);q4(1,a,b,[p[1]-1.65,p[1]],[q[1]-1.65,q[1]],[1,a/2,1,b/2,0,b/2,0,a/2]);}
  for(const q of D.ada)for(let i=1;i<q.length;i++){const a=q[i-1],b=q[i];q4(2,a[0],b[0],[a[1],a[2]],[b[1],b[2]],[a[0]/4,a[1]/4,b[0]/4,b[1]/4,b[0]/4,b[2]/4,a[0]/4,a[2]/4]);}}
 const gece=zem.map(([A,t],i)=>{const mt=new THREE.MeshBasicMaterial({map:t,vertexColors:true,color:0xeef2ff,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,opacity:0,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),o=O.mesh(A,mt,'salon-gece'+i);mt.customProgramCacheKey=()=>'hbfoben-salon-gece';o.geometry.setAttribute('color',new THREE.Float32BufferAttribute(zc[i],3));o.receiveShadow=false;o.renderOrder=1;return o;});
 // gündüz camlar arkadan aydınlık görünür, gece lamba ışığı alır; tavan gece lambalardan hafif aydınlanır
 const NT=()=>typeof NIGHT!=='undefined'&&NIGHT.state?NIGHT.state:{night:0,elev:30};
 const sicht=()=>{const [u,v]=O.uv(camera.position.x,-camera.position.z),d=Math.hypot(Math.max(0,-8-u,u-82),Math.max(0,-6-v,v-153)),n=NT().night||0;
  for(const k in M)M[k].visible=d<(k==='ince'||k==='lamba'||k==='cubuk'?170:900);
  mC.emissiveIntensity=lerp(.34,.13,n);mL.emissiveIntensity=lerp(.35,1.35,n);mA.emissiveIntensity=.2*n;for(const o of gece){o.visible=n>.03&&d<300;o.material.opacity=.42*n;}};sicht();setInterval(sicht,300);
 S.ready=true;console.info('Hbf Salon:',N.peron.length,'çelik,',N.beton.length+N.bas.length,'beton kolon ·',Object.values(L).map(l=>l.length).join('/'),'instance');}
const say=setInterval(()=>{if(!O.ready||!O.meshes||!TEL.izin('Hbf salon',330))return;clearInterval(say);try{bauen();}catch(e){console.error('Hbf Salon',e);}},250);
})();
