/* Bahnhof Bad Cannstatt (Martin Mayer): kumtaşı ana yapı, Walmdach, üç uzun pencere, batı kanadı (Gaststätte), doğuda uzun salon; içi gezilen Empfangshalle; meydanda Imbiss, Schienen heykeli.
   Kaynak: PDF s. 5-9 (fotoğraf [17]-[22],[28],[30]), LoD2 hattı ve kotları. Annahme: salon iç ölçüleri, kemer sayısı, küçük eşya yerleri. Kapı, Unterführung ve merdiven yerleri OSM iç mekân verisinden; peronlar cannstatt_gleise.js. */
(function(){
'use strict';const C=window.CANN;if(!C||!C.api)return;const X=C.api,{acc,mkFrame,beam,rnd,hex,mul,merge,Tm,UP,PI,LIFT,root,col,f0,tafel}=X;
const O=[2680.2,2673.2],e=[.9584,-.2855],s=[-.2855,-.9584],P=(u,v)=>[O[0]+e[0]*u+s[0]*v,O[1]+e[1]*u+s[1]*v],UV=(x,y)=>{const a=x-O[0],b=y-O[1];return[a*e[0]+b*e[1],a*s[0]+b*s[1]];};
const MW=17.45,MD=22.5,WL=30.9,WV=5.65,SA=[.84,.75,.59],SD=[.72,.6,.44],MU=[.86,.87,.85],DACH=[.3,.15,.115],lin=c=>c.map(v=>Math.pow(v,1.45));
// salon: kanat boyunca; ana oda: yüksek blok
// iç mekân kendi eksenlerinde (180 derece dönük): iu = MW-u (salon iu<0, yani doğuya), iv = VT-v (büyük iv = meydan tarafı)
const VT=17.6,H={u0:-35.4,u1:0,v0:3.6,v1:12.6,h:6.9},R={u0:.6,u1:16.9,v0:.6,v1:17,h:11.4},PU=[7,12.9],PH=2.43,TU=[7.7,12.2];let zF=0;const IP=(u,v)=>P(MW-u,VT-v);
const wall=(a,b)=>mkFrame({a:P(...a),b:P(...b),g:[0,0]});   // a->b: dışarıdan bakınca soldan sağa
function gitter(A,F,u,w,z0,z1,nx,nz){A.metal.quad(F.P(u-w/2,.04,z0),F.P(u+w/2,.04,z0),F.P(u+w/2,.04,z1),F.P(u-w/2,.04,z1),[.2,.25,.3],F.out);for(let i=0;i<=nx;i++){const x=u-w/2+w*i/nx;A.metal.box(F,x-.035,x+.035,.04,.1,z0,z1,MU,{fr:0});}for(let j=0;j<=nz;j++){const z=z0+(z1-z0)*j/nz;A.metal.box(F,u-w/2,u+w/2,.04,.09,z-.03,z+.03,MU);}for(const q of [-1,1])A.sand.box(F,u+q*(w/2+.12)-.12,u+q*(w/2+.12)+.12,-.02,.12,z0-.1,z1+.2,SD);A.sand.box(F,u-w/2-.3,u+w/2+.3,-.02,.22,z0-.28,z0-.06,SD);A.sand.box(F,u-w/2-.24,u+w/2+.24,-.02,.12,z1,z1+.24,SD);}
function aussen(){const A=acc(2688,2662),Z=v=>zF+v,B=acc(2662,2670),MA=acc(2702,2656),E=13.9;
 const quad=(Ac,F,u0,u1,z0,z1,c,d)=>Ac.quad(F.P(u0,d||0,z0),F.P(u1,d||0,z0),F.P(u1,d||0,z1),F.P(u0,d||0,z1),c,F.out);
 const sims=(A,F,L,z,k)=>{A.sand.box(F,-.35,L+.35,0,.35,z-.75,z-.55,SD);for(let u=.1;u<L;u+=.62)A.sand.box(F,u,u+.3,0,.55,z-.55,z-.18,SA);A.sand.box(F,-.7,L+.7,0,.75,z-.18,z+.04,SD);if(k)for(let u=.4;u<L;u+=.62)A.sand.box(F,u,u+.3,0,.28,z-1.05,z-.78,SA);};
 // ana blok: N (meydan), W, S, E
 const sides=[[[0,0],[MW,0]],[[0,MD],[0,0]],[[MW,MD],[0,MD]],[[MW,0],[MW,MD]]].map(([a,b])=>wall(b,a));
 const TA=MW-TU[1],TB=MW-TU[0];sides.forEach(({F,L},i)=>{if(i===0){const a=L-TB,b=L-TA;quad(A.sand,F,0,a,Z(-1),Z(E),SA);quad(A.sand,F,b,L,Z(-1),Z(E),SA);quad(A.sand,F,a,b,Z(2.9),Z(E),SA);for(const [x,y] of [[-.05,a],[b,L+.05]])A.sand.box(F,x,y,0,.14,Z(-1),Z(.9),SD);for(const x of [a-.4,b])A.sand.box(F,x,x+.4,0,.32,Z(-.6),Z(3.1),SD);A.sand.box(F,a-.6,b+.6,0,.9,Z(3.05),Z(3.3),SD);for(let k=0;k<3;k++)A.sand.box(F,a-.5,b+.5,-.4,.5+(2-k)*.36,Z(-.9),Z(-.3+k*.15),[.66,.63,.58]);}else if(i===3){quad(A.sand,F,0,18.2,Z(-1),Z(E),SA);quad(A.sand,F,18.2,L,Z(6),Z(E),SA);}else{quad(A.sand,F,0,L,Z(-1),Z(E),SA);A.sand.box(F,-.05,L+.05,0,.14,Z(-1),Z(.9),SD);}sims(A,F,L,Z(E),i<2);});
 {const {F,L}=sides[0];for(const t of [.274,.479,.70])gitter(A,F,L*t,1.95,Z(5.1),Z(11.7),4,13);for(const t of [.274,.479,.70]){A.sand.box(F,L*t-.28,L*t+.28,0,.3,Z(11.9),Z(12.8),SD);}   // kilit taşı süsleri
  A.sand.box(F,0,L,0,.1,Z(4.2),Z(4.4),SD);
  for(const [t,dx] of [[.16,.5],[.80,.5]]){const u=L*t;beam(A.metal,F,u,Z(4.6),u+dx,Z(8.4),.07,1.5,[.8,.8,.8]);A.taf;A.metal.quad(F.P(u+dx,1.5,Z(8.4)),F.P(u+dx+1.15,1.5,Z(7.4)),F.P(u+dx+1.25,1.5,Z(4.9)),F.P(u+dx*.35,1.5,Z(5.6)),[.94,.94,.93],F.out);}}
 // Walmdach
 {const o=.95,z0=Z(E+.02),z1=Z(18.2),c=[[-o,-o],[MW+o,-o],[MW+o,MD+o],[-o,MD+o]].map(q=>[...P(...q),z0]),r0=[...P(MW/2,MW/2-.4),z1],r1=[...P(MW/2,MD-MW/2+.4),z1],W=A.wall,k=DACH,nO=(a)=>[a[0],a[1],.6];W.quad(c[0],c[1],r0,r0,k,nO([-s[0],-s[1]]));W.quad(c[2],c[3],r1,r1,k,nO(s));W.quad(c[1],c[2],r1,r0,mul(k,.92),nO(e));W.quad(c[3],c[0],r0,r1,mul(k,.96),nO([-e[0],-e[1]]));A.sand.quad(c[0],c[1],c[2],c[3],SD,[0,0,-1]);
  // kiremit sırası izlenimi: ince koyu çizgiler
  for(let j=1;j<15;j++){const t=j/15,L=(a,b)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t+.03],T=(a,b,d)=>[a[0]+(b[0]-a[0])*(t+.012),a[1]+(b[1]-a[1])*(t+.012),a[2]+(b[2]-a[2])*(t+.012)+.03];for(const [a,b,ra,rb,n] of [[c[0],c[1],r0,r0,[-s[0],-s[1]]],[c[1],c[2],r0,r1,e],[c[2],c[3],r1,r1,s],[c[3],c[0],r1,r0,[-e[0],-e[1]]]])A.metal.quad(L(a,ra),L(b,rb),T(b,rb),T(a,ra),mul(k,.5),nO(n));}}
 // batı kanadı N cephesi (doğudan batıya): kapı 6,4 m'de, pencereler 3,75 m aralıklı
 {const {F,L}=wall([0,WV],[-WL,5.75]),top=-23.48+7.15,d0=4.9,d1=7.9,S=B.sand;for(const [a,b,z0,z1] of [[0,d0,Z(-1),top],[d1,L,Z(-1),top],[d0,d1,Z(3),top]])quad(S,F,a,b,z0,z1,SA);B.metal.box(F,d0,d1,-.25,-.12,Z(-.5),Z(3),[.22,.2,.17]);for(const x of [d0+.1,(d0+d1)/2+.08])B.metal.quad(F.P(x+.15,-.1,Z(.9)),F.P(x+1.15,-.1,Z(.9)),F.P(x+1.15,-.1,Z(2.7)),F.P(x+.15,-.1,Z(2.7)),[.16,.2,.24],F.out);for(const [a,b] of [[0,d0],[d1,L]])S.box(F,a,b,0,.12,Z(-1),Z(.8),SD);S.box(F,-.05,L+.3,0,.45,top-.22,top+.02,SD);
  for(let i=0;i<8;i++){const u=2.7+i*3.72;if(i===1){gitter(B,F,u,1.5,Z(3.75),Z(5.1),4,3);continue;}gitter(B,F,u,1.55,Z(1.7),Z(5.15),4,8);}
  // giriş saçağı + açık kapı kanatları
  const u=(d0+d1)/2;S.box(F,d0-.35,d0,0,.3,Z(-.3),Z(3.2),SD);S.box(F,d1,d1+.35,0,.3,Z(-.3),Z(3.2),SD);B.metal.box(F,d0-.7,d1+.7,0,1.9,Z(3.1),Z(3.3),[.3,.28,.25]);const c=[F.P(d0-.8,0,Z(3.9)),F.P(d1+.8,0,Z(3.9)),F.P(d1+.8,2,Z(3.3)),F.P(d0-.8,2,Z(3.3))];B.wall.quad(...c,mul(DACH,1.1),[F.out[0],F.out[1],1]);
  // ikinci küçük kapı saçağı (ana yapıya bitişik)
  B.metal.box(F,.2,1.5,.02,.1,Z(0),Z(2.4),[.16,.14,.13]);B.wall.quad(F.P(0,0,Z(3.4)),F.P(1.8,0,Z(3.4)),F.P(1.8,1.5,Z(2.8)),F.P(0,1.5,Z(2.8)),DACH,[F.out[0],F.out[1],1]);
  B.metal.box(F,u-.7,u+.7,.3,.42,Z(3.5),Z(4.1),[.9,.9,.88]);
  // batı ve güney yanı
  for(const [a,b,h] of [[[-WL,5.75],[-30.6,22.6],7.15],[[-30.6,22.6],[0,22.5],7.65]]){const q=wall(a,b),A2=acc(...P(...a));quad(A2.sand,q.F,0,q.L,Z(-1),-23.48+h,SA);const n=Math.floor(q.L/4.4);if(h<7.5)for(let i=0;i<n;i++)gitter(A2,q.F,q.L*(i+.5)/n,1.5,Z(1.7),Z(5),4,8);}}
 // doğu kanadı (uzun salon): alçak sundurma + kiremit çatı; ortada büyük yarım daire pencere, üstte küçük pencere sırası (PDF [21])
 {const U1=51.2,{F,L}=wall([U1,0],[MW,0]);for(let c=0;c<4;c++){const S=acc(...P(MW+(c+.5)*(U1-MW)/4,3)).sand,a=L-(c+1)*L/4,b=L-c*L/4;quad(S,F,a,b,Z(-1),Z(7.7),SA);S.box(F,a,b,0,.12,Z(-1),Z(.8),SD);S.box(F,a,b,0,.45,Z(7.45),Z(7.75),SD);}const n=8;for(let i=0;i<n;i++){const u=L*(i+.5)/n;if(i===3||i===4)continue;const A2=acc(...P(U1-u,0));gitter(A2,F,u,1.6,Z(1.6),Z(4.1),4,6);gitter(A2,F,u,1.6,Z(5.3),Z(6.6),4,3);}
  {const u=L/2,A2=acc(...P(U1-u,0)),z=Z(3.6),r=2.7;for(let k=0;k<14;k++){const a=k/14*PI,b=(k+1)/14*PI,p=(t,R,d)=>F.P(u+Math.cos(t)*R,d,z+Math.sin(t)*R);A2.metal.quad(p(0,0,.04),p(a,r,.04),p(b,r,.04),p(0,0,.04),[.2,.25,.3],F.out);A2.sand.quad(p(a,r,.1),p(a,r+.4,.1),p(b,r+.4,.1),p(b,r,.1),SD,F.out);}for(let k=1;k<8;k++){const a=k/8*PI;beam(A2.metal,F,u,z,u+Math.cos(a)*r,z+Math.sin(a)*r,.07,.08,MU);}for(const q of [1,1.9]){for(let k=0;k<14;k++){const a=k/14*PI,b=(k+1)/14*PI;beam(A2.metal,F,u+Math.cos(a)*q,z+Math.sin(a)*q,u+Math.cos(b)*q,z+Math.sin(b)*q,.06,.08,MU);}}for(const x of [-1.9,0,1.9])gitter(A2,F,u+x,1.4,Z(.9),Z(3.2),3,5);}
  const q=wall([MW,18],[31.3,18]);quad(MA.sand,q.F,0,q.L,Z(-1),Z(9.2),SA);
  const a=[...P(MW,-.7),Z(7.75)],b=[...P(31.6,-.7),Z(7.75)],c=[...P(31.6,10.4),Z(15.9)],d=[...P(MW,10.4),Z(15.9)],g=[...P(31.6,18.5),Z(9.3)],h=[...P(MW,18.5),Z(9.3)];MA.wall.quad(a,b,c,d,DACH,[-s[0],-s[1],1]);MA.wall.quad(d,c,g,h,mul(DACH,.92),[s[0],s[1],1]);}}

/* ---------- iç mekân ---------- */
function innen(){const PK=[.76,.655,.59],PKd=[.66,.565,.505],STN=[.42,.375,.35],STd=[.34,.3,.28],BR=[.2,.175,.155],BL=[.36,.32,.28],Ac=(u,v)=>acc(...IP(u,v)).inn,Z=v=>zF+v;
 // iç dörtgen: (u,v,z) köşeleri + iç normal
 const q=(a,b,c,d,k,n)=>Ac((a[0]+c[0])/2,(a[1]+c[1])/2).quad([...IP(a[0],a[1]),Z(a[2])],[...IP(b[0],b[1]),Z(b[2])],[...IP(c[0],c[1]),Z(c[2])],[...IP(d[0],d[1]),Z(d[2])],lin(k),[-e[0]*n[0]-s[0]*n[1],-e[1]*n[0]-s[1]*n[1],n[2]||0]);
 const bx=(u0,u1,v0,v1,z0,z1,k)=>{q([u0,v0,z0],[u1,v0,z0],[u1,v0,z1],[u0,v0,z1],mul(k,.94),[0,-1]);q([u0,v1,z0],[u1,v1,z0],[u1,v1,z1],[u0,v1,z1],mul(k,.94),[0,1]);q([u0,v0,z0],[u0,v1,z0],[u0,v1,z1],[u0,v0,z1],mul(k,.84),[-1,0]);q([u1,v0,z0],[u1,v1,z0],[u1,v1,z1],[u1,v0,z1],mul(k,.84),[1,0]);q([u0,v0,z1],[u1,v0,z1],[u1,v1,z1],[u0,v1,z1],mul(k,1.05),[0,0,1]);q([u0,v0,z0],[u1,v0,z0],[u1,v1,z0],[u0,v1,z0],mul(k,.6),[0,0,-1]);};
 // dama zemin (45 derece)
 const T=.62,inR=(u,v)=>u>R.u0-.2&&u<R.u1+.2&&v>R.v0-.2&&v<R.v1+.2||u>H.u0-.1&&u<R.u0&&v>H.v0-1.3&&v<H.v1+1.3;
 for(let i=-66;i<66;i++)for(let j=-66;j<66;j++){const u=(i+j)*T*.7071-7,v=(i-j)*T*.7071+8.1;if(!inR(u,v))continue;const h=T*.7071,d=(i+j&1)===0,sh=.93+.12*rnd(i*31+j*7),k=d?[.17,.18,.2]:[.58,.58,.54],far=1-.12*Math.min(1,Math.abs(v-8.1)/6);q([u-h,v,.006],[u,v-h,.006],[u+h,v,.006],[u,v+h,.006],mul(k,sh*far),[0,0,1]);}
 q([H.u0-.5,H.v0-1.4,-.01],[R.u0,H.v0-1.4,-.01],[R.u0,H.v1+1.4,-.01],[H.u0-.5,H.v1+1.4,-.01],[.3,.3,.29],[0,0,1]);q([R.u0-.1,R.v0,-.01],[R.u1,R.v0,-.01],[R.u1,R.v1+.5,-.01],[R.u0-.1,R.v1+.5,-.01],[.3,.3,.29],[0,0,1]);
 // ---- ana oda ----
 const seg=(a,b,z0,z1,k,n)=>q([a[0],a[1],z0],[b[0],b[1],z0],[b[0],b[1],z1],[a[0],a[1],z1],k,n);
 const two=(a,b,n,z)=>{seg(a,b,0,2.9,STN,n);seg(a,b,2.9,z||R.h,PK,n);};
 two([R.u1,R.v0],[R.u1,R.v1],[-1,0]);
 for(let z=.45;z<2.9;z+=.48)seg([R.u1-.01,R.v0],[R.u1-.01,R.v1],z,z+.025,STd,[-1,0]);
 // güney duvarı + Unterführung ağzı; kuzey duvarı + meydan kapıları
 seg([R.u0,R.v0],[PU[0],R.v0],0,2.9,STN,[0,1]);seg([PU[1],R.v0],[R.u1,R.v0],0,2.9,STN,[0,1]);seg([PU[0],R.v0],[PU[1],R.v0],PH,2.9,STN,[0,1]);seg([R.u0,R.v0],[R.u1,R.v0],2.9,R.h,PKd,[0,1]);
 seg([R.u0,R.v1],[TU[0],R.v1],0,2.9,STN,[0,-1]);seg([TU[1],R.v1],[R.u1,R.v1],0,2.9,STN,[0,-1]);seg([R.u0,R.v1],[R.u1,R.v1],2.9,R.h,PK,[0,-1]);
 for(const [u,n] of [[TU[0],1],[TU[1],-1]])q([u,R.v1,0],[u,VT+.1,0],[u,VT+.1,2.9],[u,R.v1,2.9],STd,[n,0]);q([TU[0],R.v1,2.9],[TU[1],R.v1,2.9],[TU[1],VT+.1,2.9],[TU[0],VT+.1,2.9],STd,[0,0,-1]);for(const u of [TU[0],TU[0]+1.5,TU[0]+3,TU[1]])bx(u-.05,u+.05,VT-.1,VT+.05,0,2.9,[.3,.31,.32]);bx(TU[0],TU[1],VT-.1,VT+.05,2.3,2.42,[.3,.31,.32]);
 // W duvarı: büyük kemer (merkez salon ekseni)
 {const cv=(H.v0+H.v1)/2,r=4.35,z0=2.7,n=22;seg([R.u0,R.v0],[R.u0,cv-r],0,2.9,STN,[1,0]);seg([R.u0,cv+r],[R.u0,R.v1],0,2.9,STN,[1,0]);seg([R.u0,R.v0],[R.u0,cv-r],2.9,R.h,PK,[1,0]);seg([R.u0,cv+r],[R.u0,R.v1],2.9,R.h,PK,[1,0]);for(let k=0;k<n;k++){const a=k/n*PI,b=(k+1)/n*PI,va=cv-Math.cos(a)*r,vb=cv-Math.cos(b)*r,za=z0+Math.sin(a)*r*.95,zb=z0+Math.sin(b)*r*.95;q([R.u0,va,za],[R.u0,vb,zb],[R.u0,vb,R.h],[R.u0,va,R.h],PK,[1,0]);q([R.u0,va,za],[R.u0,vb,zb],[-.6,vb,zb],[-.6,va,za],PKd,[0,-Math.cos((a+b)/2)>0?-1:1,-1]);}for(const w of [-1,1])q([R.u0,cv+w*r,0],[-.6,cv+w*r,0],[-.6,cv+w*r,z0],[R.u0,cv+w*r,z0],STd,[0,-w]);}
 // üç uzun pencere içeriden, tavan
 for(const t of [.274,.479,.70]){const u=MW*t,v=R.v1-.02;seg([u-.98,v],[u+.98,v],5.1,11.1,[.9,.95,1],[0,-1]);for(let i=0;i<=4;i++)seg([u-.98+i*.49-.03,v-.01],[u-.98+i*.49+.03,v-.01],5.1,11.1,[.5,.5,.48],[0,-1]);for(let j=0;j<=12;j++)seg([u-.98,v-.012],[u+.98,v-.012],5.1+j*.5-.025,5.1+j*.5+.025,[.5,.5,.48],[0,-1]);}
 const decke=(u0,u1,v0,v1,h,du,dv)=>{q([u0,v0,h],[u1,v0,h],[u1,v1,h],[u0,v1,h],BR,[0,0,-1]);for(let u=u0+du/2;u<u1;u+=du)bx(u-.1,u+.1,v0,v1,h-.34,h,BL);for(let v=v0+dv/2;v<v1;v+=dv)bx(u0,u1,v-.09,v+.09,h-.28,h-.01,mul(BL,.92));};
 decke(R.u0,R.u1,R.v0,R.v1,R.h,1.63,1.52);decke(H.u0,-.6,H.v0,H.v1,H.h,1.05,1.29);
 // ---- salon kemerleri ----
 const n=9,bw=(H.u1-.6-H.u0)/n;for(const [v,d] of [[H.v0,-1],[H.v1,1]]){for(let i=0;i<n;i++){const a=H.u0+i*bw,m=a+bw/2,r=bw/2-.42,zs=3.5,N=12,dep=v+d*1.2,door=false;
   for(const w of [-1,1]){const u0=w<0?a:m+r,u1=w<0?m-r:a+bw;seg([u0,v],[u1,v],0,2.4,STN,[0,-d]);seg([u0,v],[u1,v],2.4,H.h,PK,[0,-d]);const x=w<0?m-r:m+r;q([x,v,0],[x,dep,0],[x,dep,2.4],[x,v,2.4],STd,[-w,0]);q([x,v,2.4],[x,dep,2.4],[x,dep,zs],[x,v,zs],PKd,[-w,0]);}
   for(let k=0;k<N;k++){const p=k/N*PI,o=(k+1)/N*PI,ua=m-Math.cos(p)*r,ub=m-Math.cos(o)*r,za=zs+Math.sin(p)*r,zb=zs+Math.sin(o)*r;q([ua,v,za],[ub,v,zb],[ub,v,H.h],[ua,v,H.h],PK,[0,-d]);q([ua,v,za],[ub,v,zb],[ub,dep,zb],[ua,dep,za],PKd,[-Math.cos((p+o)/2)<0?1:-1,0,-1]);}
   // kemer içi: dükkân/duvar + üst pencere
   {seg([m-r,dep],[m+r,dep],0,5.2,PKd,[0,-d]);const kind=(i+(d>0?1:0))%4,g=dep-d*.03;if(kind===0||kind===2){seg([m-r+.1,g],[m+r-.1,g],.35,2.5,kind?[.98,.9,.74]:[.9,.94,.96],[0,-d]);for(let k=0;k<9;k++){const u=m-r+.25+k*(2*r-.5)/9;for(let y=0;y<3;y++)seg([u,g-d*.01],[u+.2,g-d*.01],.6+y*.6,.75+y*.6+rnd(i*9+k+y)*.22,[[.7,.25,.2],[.3,.45,.6],[.75,.65,.35],[.35,.5,.3]][Math.floor(rnd(k*3+y*7+i)*4)],[0,-d]);}seg([m-r+.05,g-d*.02],[m+r-.05,g-d*.02],2.5,2.62,[.2,.2,.2],[0,-d]);}
    else if(kind===1){for(let k=0;k<4;k++){const u=m-r+.15+k*.66;bx(u,u+.56,Math.min(dep,dep-d*.5),Math.max(dep,dep-d*.5),0,1.95,k<3?[.78,.14,.1]:[.75,.76,.78]);seg([u+.1,dep-d*.51],[u+.46,dep-d*.51],1.05,1.6,[.55,.75,.9],[0,-d]);}}
    else{seg([m-.55,g],[m+.55,g],0,2.15,[.55,.14,.09],[0,-d]);seg([m+.75,g],[m+1.25,g],1,1.75,[.95,.8,.2],[0,-d]);}}
   seg([m-.62,dep-d*.02],[m+.62,dep-d*.02],3.15,4.65,[.93,.97,1],[0,-d]);for(const k of [-.2,.2])seg([m+k-.025,dep-d*.03],[m+k+.025,dep-d*.03],3.15,4.65,[.6,.58,.54],[0,-d]);seg([m-.62,dep-d*.03],[m+.62,dep-d*.03],3.85,3.9,[.6,.58,.54],[0,-d]);
   // duvar lambası: siyah kol + beyaz küre
   if(i){const l=v-d*.85;bx(a-.03,a+.03,Math.min(v,l),Math.max(v,l),3.3,3.38,[.1,.1,.1]);bx(a-.05,a+.05,Math.min(v,v-d*.08),Math.max(v,v-d*.08),2.9,3.4,[.1,.1,.1]);kug.push([...IP(a,l),Z(3.1)]);}}}
 // batı ucu: Drogerie girişi, saat
 {const u=H.u0+.02,cv=(H.v0+H.v1)/2;seg([u,H.v0-1.2],[u,H.v1+1.2],0,H.h,PK,[1,0]);seg([u+.01,cv-3],[u+.01,cv+3],0,2.6,[1,.95,.82],[1,0]);for(let k=0;k<=6;k++)seg([u+.02,cv-3+k-.03],[u+.02,cv-3+k+.03],0,2.6,[.25,.25,.25],[1,0]);for(let k=0;k<16;k++)seg([u+.015,cv-2.9+k*.37],[u+.015,cv-2.62+k*.37],.5,1.1+rnd(k)*.9,[[.8,.3,.25],[.3,.55,.7],[.85,.75,.4],[.6,.75,.6]][k%4],[1,0]);wtafel([u+.03,cv+2.1],[u+.03,cv-2.1],3.05,3.6,'ROSSMANN',null,'#d3131c');uhr([u+.05,cv],4.6,.55,[1,0]);}
 // yan tonoz uçları (kemer arkası) kapat
 for(const [v0,v1] of [[H.v0-1.2,H.v0],[H.v1,H.v1+1.2]])seg([-.6,v0],[-.6,v1],0,H.h,PK,[-1,0]);
 // ---- ana odadaki eşya ----
 {// siyah cam büfe (sol), ışıklı raflar
  bx(.62,4.6,13.7,16.98,0,.5,[.42,.27,.16]);bx(.62,4.6,13.7,16.98,2.45,3.05,[.1,.11,.11]);seg([.62,13.68],[4.6,13.68],.5,2.45,[1,.88,.66],[0,-1]);seg([4.62,13.7],[4.62,16.98],.5,2.45,[1,.88,.66],[1,0]);for(let k=0;k<=4;k++)bx(.62+k*.98,.7+k*.98,13.64,13.7,0,2.5,[.08,.08,.08]);for(let k=0;k<=3;k++)bx(4.6,4.66,13.7+k*1.07,13.78+k*1.07,0,2.5,[.08,.08,.08]);for(let k=0;k<20;k++)for(let y=0;y<4;y++)seg([.75+k*.19,13.67],[.87+k*.19,13.67],.62+y*.45,.8+y*.45+rnd(k+y*9)*.18,[[.75,.25,.2],[.25,.4,.65],[.9,.75,.3],[.9,.9,.85],[.3,.5,.3]][Math.floor(rnd(k*5+y*3)*5)],[0,-1]);
  // sağ (kuzey) taraf: Geldautomat, pano, fast food yazısı
  bx(3.2,4.5,.62,1.25,0,2.5,[.1,.2,.72]);seg([3.4,1.27],[4.3,1.27],1.0,1.75,[.6,.8,.95],[0,1]);wtafel([3.2,1.28],[4.5,1.28],2.1,2.4,'Geldautomat','#1535b5','#ffffff');bx(5.2,6.4,.6,.72,.95,2.2,[.7,.7,.68]);seg([5.3,.74],[6.3,.74],1.05,2.1,[.88,.9,.86],[0,1]);wtafel([2.75,.66],[4.95,.66],3.1,3.62,"McDonald's",'#14361f','#f4c312');bx(13.6,14.4,.6,.72,.95,2.2,[.95,.8,.2]);
  wtafel([R.u0+.05,3.1],[R.u0+.05,.9],2.1,2.38,'← Gleis 1–8','#1b2f6b','#ffffff');
  // reklam panoları ve duvar saati
  bx(R.u1-.14,R.u1,4,8.5,4,6.6,[.55,.62,.66]);seg([R.u1-.15,4.15],[R.u1-.15,8.35],4.15,6.45,[.86,.9,.9],[-1,0]);uhr([(PU[0]+PU[1])/2,R.v0+.03],5.6,1.0,[0,1]);}
 // ---- mavi kalkış ekranı Unterführung ağzında ----
 bx(PU[0]+1,PU[1]-1,R.v0+.2,R.v0+.4,PH+.05,PH+.75,[.08,.1,.16]);wtafel([PU[0]+1.1,R.v0+.42],[PU[1]-1.1,R.v0+.42],PH+.12,PH+.68,'S1  S2  S3   Abfahrt','#1a4fd0','#ffffff');}
const kug=[],WT=[];
function wtafel(a,b,z0,z1,t,bg,fg){WT.push([a,b,z0,z1,t,bg,fg]);}
function uhr(c,z,r,n){const N=24,K=acc(...IP(...c)).inn,t=[-n[1],n[0]],p=(k,rr,d)=>{const a=k/N*2*PI;return[...IP(c[0]+t[0]*Math.cos(a)*rr+n[0]*d,c[1]+t[1]*Math.cos(a)*rr+n[1]*d),zF+z+Math.sin(a)*rr];},o=[-e[0]*n[0]-s[0]*n[1],-e[1]*n[0]-s[1]*n[1],0];for(let k=0;k<N;k++){K.quad(p(k,0,.03),p(k,r,.03),p(k+1,r,.03),p(k,0,.03),lin([.3,.24,.18]),o);K.quad(p(k,r*.9,.04),p(k,r,.04),p(k+1,r,.04),p(k+1,r*.9,.04),lin([.12,.1,.09]),o);}for(let k=0;k<12;k++){const a=k*2;K.quad(p(a-.25,r*.68,.05),p(a-.18,r*.88,.05),p(a+.18,r*.88,.05),p(a+.25,r*.68,.05),lin([.9,.84,.66]),o);}for(const [a,l] of [[4,.5],[13,.72]]){K.quad(p(a+6,.04,.06),p(a,r*l,.06),p(a,r*l,.06),p(a-6,.04,.06),lin([.92,.88,.74]),o);}}
/* ---------- meydan ---------- */
function platz(){const m=C.mM,bxg=(a,b,c)=>new THREE.BoxGeometry(a,b,c),cy=(a,b,h,n)=>new THREE.CylinderGeometry(a,b,h,n||14),yaw=Math.atan2(e[1],e[0]),at=(x,y,L,r)=>{const me=new THREE.Mesh(merge(L),m);me.position.set(x,f0(x,y)+LIFT,-y);me.rotation.y=yaw;me.castShadow=me.receiveShadow=true;root.add(me);if(r)col(x,y,r);return me;};
 // SCHNELL IMBISS (PDF [20]): beyaz çepeçevre alınlık, krem gövde, kahverengi tezgâh, yeşilimsi çatı
 {const x=2661,y=2690.3,cr=[.86,.74,.5],br=[.36,.2,.12],L=[[bxg(4.6,.28,4.6),Tm(0,.14,0),[.34,.3,.28]],[bxg(4.3,1.0,4.3),Tm(0,.7,0),cr],[bxg(4.9,.09,4.9),Tm(0,1.24,0),br],[bxg(4.1,1.3,4.1),Tm(0,1.9,0),[.2,.23,.25]],[bxg(7.4,.1,7.4),Tm(0,2.62,0),[.75,.74,.72]],[bxg(7.6,.62,7.6),Tm(0,2.98,0),[.93,.93,.92]],[new THREE.ConeGeometry(4.6,1.25,4),Tm(0,3.9,0,0,PI/4,0),[.42,.45,.36]],[cy(.24,.24,.7,8),Tm(.4,4.6,0),[.25,.24,.23]],[cy(.52,.3,.22,8),Tm(.4,5.0,0),[.2,.19,.18]]];for(const a of [-1,1])for(const b of [-1,1])L.push([bxg(.18,2.6,.18),Tm(a*2.1,1.3,b*2.1),br]);for(const a of [0,PI/2,PI,PI*1.5])L.push([bxg(2.6,.42,.04),Tm(Math.sin(a)*2.08,1.6,Math.cos(a)*2.08,0,a,0),[.94,.94,.92]],[bxg(.9,.75,.04),Tm(Math.sin(a)*2.08+Math.cos(a)*.7,2.1,Math.cos(a)*2.08-Math.sin(a)*.7,0,a,0),[.8,.62,.4]]);at(x,y,L);for(let a=-2;a<=2;a+=1)for(let b=-2;b<=2;b+=1)col(x+a,y+b,.75);
  const z=f0(x,y)+LIFT;for(const n of [[0,-1],[1,0],[0,1],[-1,0]]){const o=[e[0]*n[0]+s[0]*n[1],e[1]*n[0]+s[1]*n[1]],t=[-o[1],o[0]],a=[x+o[0]*3.82-t[0]*3.7,y+o[1]*3.82-t[1]*3.7],b=[x+o[0]*3.82+t[0]*3.7,y+o[1]*3.82+t[1]*3.7],q=mkFrame({a,b,g:[0,0]});tafel(acc(x,y),q.F,q.L/2,z+2.98,4.7,.0,'SCHNELL IMBISS','#eeeeec','#1f36a0',"900 {}px 'Arial Black',Arial,sans-serif");const a2=[x+o[0]*2.12-t[0]*1.3,y+o[1]*2.12-t[1]*1.3],b2=[x+o[0]*2.12+t[0]*1.3,y+o[1]*2.12+t[1]*1.3],q2=mkFrame({a:a2,b:b2,g:[0,0]});tafel(acc(x,y),q2.F,q2.L/2,z+1.6,2.5,0,'Rote Wurst · Gyros · Schnitzel','#f1f0ec','#c4261d');}
  for(const [a,b] of [[-3.1,2.9],[3.1,2.9]]){const p=[x+e[0]*a-s[0]*b,y+e[1]*a-s[1]*b];at(p[0],p[1],[[cy(.28,.25,.85,12),Tm(0,.43,0),[.2,.21,.22]],[cy(.29,.29,.12,12),Tm(0,.8,0),[.1,.4,.75]]],.3);}}
 // "Schienen" (Karl-Heinz Franke, 1985): kırmızı ray, yukarı kıvrılan, üstünde vagon tekerlekleri
 {const x=2677.2,y=2693,rd=[.74,.11,.07],L=[[cy(3.2,3.3,.22,28),Tm(0,.08,0),[.45,.43,.4]]],cv=new THREE.CatmullRomCurve3([[2.9,.45],[1.6,.42],[.3,.6],[-.7,1.25],[-1.15,2.3],[-1.2,3.6],[-1.15,5.2],[-1.05,6.6]].map(p=>new THREE.Vector3(p[0],p[1],0)));for(const z of [-.62,.62]){L.push([new THREE.TubeGeometry(cv,40,.09,6,false),Tm(0,0,z),rd]);L.push([new THREE.TubeGeometry(cv,40,.05,5,false),Tm(.12,.12,z),mul(rd,.8)]);}
  for(const [t,r] of [[.1,.48],[.3,.62],[.5,.6],[.66,.62],[.8,.55],[.94,.45]]){const p=cv.getPoint(t),n=cv.getTangent(t),ox=-n.y*-1,q=[p.x+n.y*(r+.12),p.y-n.x*(r+.12)*-1];const c=[p.x+(n.y>0.5?1:0)*(r+.14)+(n.y<=.5?n.y*(r+.1):0),p.y+(n.y>0.5?0:(r+.14))];L.push([cy(.09,.09,1.7,8),Tm(c[0],c[1],0,PI/2),rd]);for(const z of [-.62,.62]){L.push([cy(r,r,.14,22),Tm(c[0],c[1],z,PI/2),rd],[cy(r+.09,r+.09,.05,22),Tm(c[0],c[1],z-Math.sign(z)*.09,PI/2),mul(rd,.86)],[cy(r*.32,r*.32,.3,12),Tm(c[0],c[1],z,PI/2),mul(rd,1.1)]);}L.push([bxg(.4,.24,1.5),Tm(c[0]-.1,c[1]-.1,0),mul(rd,.8)]);}
  at(x,y,L);for(const a of [-1.2,0,1.2,2.4])col(x+e[0]*a,y+e[1]*a,.9);}
 // bayrak direkleri
 for(const [x,y] of [[2668.5,2687],[2673.5,2685.5]])at(x,y,[[cy(.05,.08,9,8),Tm(0,4.5,0),[.88,.88,.87]]],.15);}
function kugeln(){if(kug.length)for(const k of kug){const me=new THREE.Mesh(C._kg||(C._kg=new THREE.SphereGeometry(.17,12,9)),C._km||(C._km=new THREE.MeshBasicMaterial({color:0xfff3d8})));me.position.set(k[0],k[2],-k[1]);root.add(me);}
 for(const [a,b,z0,z1,t,bg,fg] of WT){const A=IP(...a),B=IP(...b),{F,L}=mkFrame({a:A,b:B,g:[0,0]});const w=Math.min(L,(z1-z0)*8);if(bg)acc(...A).metal.box(F,0,L,-.03,.0,zF+z0,zF+z1,hex(bg));tafel(acc(...A),F,L/2,zF+(z0+z1)/2,w,.02,t,bg,fg);}}
// yürüme kuralı: salon içi serbest, duvarlar kapalı
const m=.35,iuv=(x,y)=>{const [u,v]=UV(x,y);return[MW-u,VT-v];},room=(u,v)=>u>R.u0+m&&u<R.u1-m&&v>R.v0+m&&v<R.v1-m&&!(u<5&&v>13.3)&&!(u>2.9&&u<4.8&&v<1.6)||u>H.u0+m&&u<R.u0+m+.1&&v>H.v0+m&&v<H.v1-m&&!(u>-1&&Math.abs(v-8.1)>4)||u>TU[0]+m&&u<TU[1]-m&&v>=R.v1-m-.1&&v<VT+2.2||u>PU[0]+m&&u<PU[1]-m&&v>-.6&&v<=R.v0+m+.1;
const box=(u,v)=>u>H.u0-1.5&&u<MW+.3&&v>-.4&&v<VT+.3;
const w0=C.wand;C.wand=(x,y,z)=>{if(zF&&x>2650&&x<2740&&y>2636&&y<2682&&z<zF+3){const [u,v]=iuv(x,y);if(room(u,v))return false;if(box(u,v))return true;}return w0?w0(x,y,z):null;};
C.surf.push({b:[2650,2740,2636,2682],z:(x,y)=>{if(!zF)return null;const [u,v]=iuv(x,y);if(room(u,v))return zF;if(u>TU[0]-.5&&u<TU[1]+.5&&v>=VT-.2&&v<VT+1.7)return zF-Math.max(0,Math.min(2,Math.floor((v-VT-.35)/.36)))*.15;return null;}});
C.innen=(x,y)=>{const [u,v]=iuv(x,y);return room(u,v);};
C.bhf={P,UV,MW,VT,PU,PH,lin,mul,uk:()=>zF};
C.mods.push(()=>{const d=P(7.5,-3);zF=f0(d[0],d[1])+LIFT+.45;   // kapı önünde 3 basamak (OSM)
 aussen();innen();platz();kugeln();});
})();
