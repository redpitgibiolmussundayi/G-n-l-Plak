// Temiz zemin planı: data/zemin_plan.js çizgilerinden düzgün kotlu yol, bordür, kaldırım, meydan. Arazi ızgarası (TH) burada plana oturtulur
// (terrain.js'ten önce), yüzeyler ZPLAN.kur() ile çizilir (kulturmeile.js çağırır). Kapatmak: ?nozplan
(function(){
'use strict';
const V=window.ZPLAN_VERI;if(!V||/[?&](nozplan|nokultur)/.test(location.search))return;
const KB=.13,Z=window.ZPLAN={V};
const pip=(p,x,y)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++)if((p[i][1]>y)!==(p[j][1]>y)&&x<(p[j][0]-p[i][0])*(y-p[i][1])/(p[j][1]-p[i][1])+p[i][0])c=!c;return c;};
const DX=(X1-X0)/(TX-1),DY=(Y1-Y0)/(TY-1),ham=Float32Array.from(TH);
const H0=(x,y)=>{const fx=Math.max(0,Math.min(TX-1.001,(x-X0)/DX)),fy=Math.max(0,Math.min(TY-1.001,(Y1-y)/DY)),i=fx|0,j=fy|0,u=fx-i,v=fy-j,k=j*TX+i;return(ham[k]*(1-u)+ham[k+1]*u)*(1-v)+(ham[k+TX]*(1-u)+ham[k+TX+1]*u)*v;};
/* ---- istasyonlar: K çizgisi 1 m'de bir, yumuşatılmış ---- */
const ornek=(p,ds)=>{const S=[0];for(let i=1;i<p.length;i++)S.push(S[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));const L=S[S.length-1],n=Math.round(L/ds),o=[];let k=1;for(let i=0;i<=n;i++){const s=L*i/n;while(k<p.length-1&&S[k]<s)k++;const t=(s-S[k-1])/(S[k]-S[k-1]);o.push([p[k-1][0]+(p[k][0]-p[k-1][0])*t,p[k-1][1]+(p[k][1]-p[k-1][1])*t]);}return o;};
const yumus=(a,sg)=>{const R=Math.ceil(sg*3),o=a.map(v=>Array.isArray(v)?v.slice():v);for(let i=0;i<a.length;i++){const r=Math.min(R,i,a.length-1-i);let w=0;const s=Array.isArray(a[0])?a[0].map(()=>0):[0];for(let k=-r;k<=r;k++){const g=Math.exp(-k*k/(2*sg*sg));w+=g;const v=a[i+k];if(Array.isArray(v))v.forEach((q,c)=>s[c]+=q*g);else s[0]+=v*g;}o[i]=Array.isArray(a[0])?s.map(q=>q/w):s[0]/w;}return o;};
const K=Z.K=yumus(ornek(V.K,1),2.2),n=K.length,N=K.map((p,i)=>{const a=K[Math.max(0,i-1)],b=K[Math.min(n-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1]);return[-(b[1]-a[1])/l,(b[0]-a[0])/l];});   // N = doğuya (kaldırım tarafı)
for(const q of N)if(false)q;Z.N=N;
const kes=(i,cz,mx)=>{const p=K[i],q=N[i];let B=mx;for(let k=1;k<cz.length;k++){const a=cz[k-1],b=cz[k],ex=b[0]-a[0],ey=b[1]-a[1],d=q[0]*ey-q[1]*ex;if(Math.abs(d)<1e-6)continue;const t=((a[0]-p[0])*ey-(a[1]-p[1])*ex)/d,u=((a[0]-p[0])*q[1]-(a[1]-p[1])*q[0])/d;if(u>=-.001&&u<=1.001&&t>.3&&t<B)B=t;}return B;};
// kaldırım genişliği (E'ye kadar)
const W=Z.W=yumus(K.map((p,i)=>Math.min(p[1]<-200?13.4:30,kes(i,V.E,30))),1);
// yolun batı kenarı: tünel rampası duvarının arkası (289'un sağı) ya da sabit genişlik
const r9=window.YOL_ZEMIN?YOL_ZEMIN.yollar.find(o=>o.ri===289):null,sol=r9?Array.from(r9.X,(x,i)=>{const a=Math.max(0,i-1),b=Math.min(r9.n-1,i+1),dx=r9.X[b]-r9.X[a],dy=r9.Y[b]-r9.Y[a],l=Math.hypot(dx,dy);return[x+dy/l*5.3,r9.Y[i]-dx/l*5.3];}).filter(p=>p[1]<8):null;
const Wy=Z.Wy=yumus(K.map((p,i)=>{if(p[1]<-113||p[1]>0||!sol)return 7;for(let k=1;k<sol.length;k++){if(sol[k][1]<p[1]-N[i][1]*7)continue;const a=sol[k-1],b=sol[k],t=Math.max(0,Math.min(1,(p[1]+3-a[1])/(b[1]-a[1]||1)));const x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t;return Math.max(5.5,Math.min(11,(p[0]-x)*N[i][0]+(p[1]-y)*N[i][1]))+.5;}return 7;}),3);
/* ---- kot: her istasyonda ham araziden sağlam doğru uydur (yol + kaldırım), boyuna yumuşat ---- */
{const z=[],e=[];for(let i=0;i<n;i++){const p=K[i],q=N[i],s=[];for(let d=-Math.min(5,Wy[i]-1);d<=Math.max(2,Math.min(9,W[i]-1.5));d+=1)s.push([d,H0(p[0]+q[0]*d,p[1]+q[1]*d)]);let a=0,b=0,g=s;for(let it=0;it<3;it++){let sx=0,sy=0,xx=0,xy=0,m=g.length;for(const [x,y] of g){sx+=x;sy+=y;xx+=x*x;xy+=x*y;}b=(m*xy-sx*sy)/(m*xx-sx*sx||1);a=(sy-b*sx)/m;const r=s.map(v=>[Math.abs(v[1]-a-b*v[0]),v]).sort((u,v)=>u[0]-v[0]);g=r.slice(0,Math.max(4,Math.round(r.length*.7))).map(v=>v[1]);}z.push(a);e.push(Math.max(-.04,Math.min(.05,b)));}
 Z.z=yumus(z,9);Z.e=yumus(e,9);}
// nokta → istasyon koordinatı {i, d}
const NB=K.findIndex(p=>p[1]<-215.5);   // bunun güneyinde çizgi kıvrılıyor: kot kuzeyden uzatılır
const bul=(x,y)=>{let B=1e9,k=0;for(let i=0;i<NB;i++){const d=(K[i][0]-x)**2+(K[i][1]-y)**2;if(d<B){B=d;k=i;}}if(B>900)return null;const q=N[k],X=x-K[k][0],Y=y-K[k][1],t=X*-q[1]+Y*q[0];let j=k,f=t;/* boyuna kesir */const a=Math.max(0,Math.min(n-1,k+(-(X*-q[1]+Y*q[0]))));return{i:a,d:X*q[0]+Y*q[1],k};};
const ar=(A,i)=>{const a=Math.max(0,Math.min(n-1.001,i)),k=a|0;return A[k]+(A[k+1]-A[k])*(a-k);};
const yolZ=(i,d)=>ar(Z.z,i)+ar(Z.e,i)*Math.max(-8,Math.min(12,d));   // yol/kaldırım altı düzlem
/* ---- meydanlar: düzlem ---- */
const duz=p=>{const s=[],b=[Math.min(...p.map(q=>q[0])),Math.max(...p.map(q=>q[0])),Math.min(...p.map(q=>q[1])),Math.max(...p.map(q=>q[1]))];for(let x=b[0];x<=b[1];x+=2)for(let y=b[2];y<=b[3];y+=2)if(pip(p,x,y))s.push([x-b[0],y-b[2],H0(x,y)]);let g=s,c=[0,0,0];for(let it=0;it<4;it++){let a=[0,0,0,0,0,0,0,0,0];for(const [x,y,z] of g){a[0]+=x*x;a[1]+=x*y;a[2]+=x;a[3]+=y*y;a[4]+=y;a[5]+=1;a[6]+=x*z;a[7]+=y*z;a[8]+=z;}
  const M=[[a[0],a[1],a[2],a[6]],[a[1],a[3],a[4],a[7]],[a[2],a[4],a[5],a[8]]];for(let i=0;i<3;i++){let m=i;for(let r=i+1;r<3;r++)if(Math.abs(M[r][i])>Math.abs(M[m][i]))m=r;[M[i],M[m]]=[M[m],M[i]];for(let r=0;r<3;r++)if(r!==i){const f=M[r][i]/M[i][i];for(let k=i;k<4;k++)M[r][k]-=f*M[i][k];}}c=[0,1,2].map(i=>M[i][3]/M[i][i]);
  const med=s.map(v=>Math.abs(v[2]-c[0]*v[0]-c[1]*v[1]-c[2])).sort((u,v)=>u-v);const l=med[Math.floor(med.length*.75)]+.01;g=s.filter(v=>Math.abs(v[2]-c[0]*v[0]-c[1]*v[1]-c[2])<=l);}
 return(x,y)=>c[0]*(x-b[0])+c[1]*(y-b[2])+c[2];};
const MY=Z.MY=V.meydan.map(([m,p])=>({m,p,z:duz(p)}));if(V.cimlik){const p=V.cimlik,a=duz(p);MY.push({m:'cim',p,z:(x,y)=>{const u=MY[0].z(x,y),b=bul(x,y),k=b?ar(Z.z,b.i)+KB+.1:u,d=Math.max(0,Math.min(1,(b?b.d-12:9)/10));return k+(u-k)*d*d*(3-2*d);}});}
if(V.bahce)MY.push({m:'cim',p:V.bahce,z:duz(V.bahce)});
const SON=K.findIndex(p=>p[1]<-214),CAP=[];for(let i=SON-1;i<n;i++)CAP.push(K[i]);CAP.push([K[SON-1][0]+N[SON-1][0]*(W[SON-1]+.5),K[SON-1][1]+N[SON-1][1]*(W[SON-1]+.5)]);
/* ---- merdiven bandı: alt kenar kaldırım kotu, üst kenar meydan kotu ---- */
const kald=(x,y)=>{const b=bul(x,y);return yolZ(b.i,b.d)+KB;};
Z.kald=kald;
const MR=Z.MR=V.merdiven.map((m,q)=>{const L=s=>ornek(s,Math.max(.5,1)),say=Math.max(20,Math.round(Math.hypot(m.alt[0][0]-m.alt[m.alt.length-1][0],m.alt[0][1]-m.alt[m.alt.length-1][1])));
 const bol=p=>{const S=[0];for(let i=1;i<p.length;i++)S.push(S[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));return Array.from({length:say+1},(_,i)=>{const s=S[S.length-1]*i/say;let k=1;while(k<p.length-1&&S[k]<s)k++;const t=(s-S[k-1])/(S[k]-S[k-1]);return[p[k-1][0]+(p[k][0]-p[k-1][0])*t,p[k-1][1]+(p[k][1]-p[k-1][1])*t];});};
 const a=bol(m.alt),u=bol(m.ust);return{n:m.n,a,u,za:yumus(a.map(p=>kald(...p)),3),zu:yumus(u.map(p=>MY[q].z(...p)),3),p:a.concat(u.slice().reverse())};});
// merdivende yer: t (0 alt..1 üst), kot
const mer=(x,y)=>{for(const m of MR){if(!pip(m.p,x,y))continue;for(let i=1;i<m.a.length;i++){const q=[m.a[i-1],m.a[i],m.u[i],m.u[i-1]];if(!pip(q,x,y))continue;const A=[(q[0][0]+q[1][0])/2,(q[0][1]+q[1][1])/2],U=[(q[2][0]+q[3][0])/2,(q[2][1]+q[3][1])/2],dx=U[0]-A[0],dy=U[1]-A[1],t=Math.max(0,Math.min(1,((x-A[0])*dx+(y-A[1])*dy)/(dx*dx+dy*dy)));return{m,t,z:(m.za[i]+(m.zu[i]-m.za[i])*Math.min(1,(Math.floor(t*m.n)+1)/m.n)),r:m.za[i]+(m.zu[i]-m.za[i])*t};}}return null;};
/* ---- çimenli kapak ve geçit: batı yolu ile bu yol arasında düz yüzey ---- */
const ORTA=[V.cimen.concat(),V.gecit.concat()],bat=[[184.6,-98.9],[176.2,-116.9],[170.6,-124.7]].map(p=>[p[1],H0(p[0]-4,p[1]+1.5)]);
const orta=(x,y)=>{const b=bul(x,y);if(!b)return null;const g=Math.max(0,Math.min(1,(-6.5-b.d)/20)),zb=y>-100?bat[0][1]:y<-124?bat[2][1]:bat[0][1]+(bat[2][1]-bat[0][1])*(-100-y)/24;return yolZ(b.i,-6.5)*(1-g)+zb*g;};Z.orta=orta;
/* ---- araziye yaz ---- */
const kaldIc=(x,y)=>{const b=bul(x,y);if(!b||b.i<=0||b.i>=n-1.01)return null;return b.d>=0&&b.d<=ar(W,b.i)+.6?b:null;},yolIc=(x,y)=>{const b=bul(x,y);if(!b||b.i<=0||b.i>=n-1.01)return null;return b.d<0&&b.d>-ar(Wy,b.i)?b:null;};
for(let j=0;j<TY;j++){const y=Y1-j*DY;if(y<-232||y>22)continue;for(let i=0;i<TX;i++){const x=X0+i*DX;if(x<140||x>300)continue;const o=j*TX+i;let z=null,w=1;const m=mer(x,y);
 if(m)z=m.r-.12;else{const my=MY.find(q=>pip(q.p,x,y));if(my){z=my.z(x,y)-(my.m==='cim'?.35:.02);if(my.p===V.bahce){let D=9;for(let k=2;k<V.E.length;k++){const a=V.E[k-1],c=V.E[k],ex=c[0]-a[0],ey=c[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*ex+(y-a[1])*ey)/(ex*ex+ey*ey)));D=Math.min(D,Math.hypot(x-a[0]-ex*t,y-a[1]-ey*t));}if(D<3)z=kald(x,y)-KB-.05;}}else if(ORTA.some(p=>pip(p,x,y)))z=orta(x,y);else{const b=bul(x,y);if(!b)continue;if(pip(CAP,x,y)){TH[o]=yolZ(Math.min(b.i,n-1.01),Math.min(b.d,13))-.02;continue;}const wd=ar(W,b.i),wy=ar(Wy,b.i);if(b.d>wd+(y<-202?4.5:.6)||b.d<-wy-3)continue;z=yolZ(b.i,b.d);if(b.d<-wy)w=1-(-wy-b.d)/3;w=Math.min(w,Math.min(1,b.i/8),Math.min(1,(n-1-b.i)/2));}}
 if(z===null||w<=0)continue;TH[o]=ham[o]+(z-ham[o])*w;}}
/* ---- sorgular ---- */
Z.ic=(x,y)=>x>150&&x<300&&y>-226&&y<16&&(!!kaldIc(x,y)||!!mer(x,y)||MY.some(q=>pip(q.p,x,y)));
Z.cizgisiz=(x,y)=>x>150&&x<290&&y>-152&&y<-3&&(!!kaldIc(x,y)||!!yolIc(x,y)||ORTA.some(p=>pip(p,x,y)));
Z.h=(x,y)=>{if(x<150||x>300||y<-226||y>16)return null;const m=mer(x,y);if(m)return m.z;for(const q of MY)if(pip(q.p,x,y))return q.z(x,y)+.04;const b=pip(CAP,x,y)?bul(x,y):kaldIc(x,y);return b?yolZ(b.i,b.d)+KB:null;};
Z.yolda=(x,y)=>x>150&&x<290&&y>-226&&y<16&&!!yolIc(x,y);
// yolun üstüne ya da kaldırımda yanlış yere düşen eski ağaçlar
{const L=V.kare.concat(V.yuvarlak);for(const t of M.trees)if((Z.yolda(t[0],t[1])||Z.ic(t[0],t[1]))&&!L.some(q=>Math.hypot(q[0]-t[0],q[1]-t[1])<.6)){t[0]=-5000;t[1]=-5000;}}
/* ---- eski Charlottenplatz verisine yeni sınır (schlossplatz.js çağırır) ---- */
Z.yamala=D=>{const R=[],F=[];for(let i=0;i<D.road.length/2;i++){if(i===14){R.push(184.2,-98.4);F.push(0);R.push(205.6,-106.6);F.push(0);let ilk=true;for(let k=0;k<n;k+=2){if(K[k][1]>-107)continue;R.push(+K[k][0].toFixed(2),+K[k][1].toFixed(2));F.push(1);}}if(i>=14&&i<=26)continue;R.push(D.road[2*i],D.road[2*i+1]);F.push(D.rf[i]);}
 D.road=R;D.rf=F;D.holes[2].p=V.ada;D.holes.push({k:'grass',p:V.cimen.flat()},{k:'pave',p:V.gecit.flat()});return D;};
/* ---------- çizim ---------- */
Z.kur=function(grp,RD){let sd=5;const rnd=()=>(sd=sd*16807%2147483647)/2147483647;
 const tex=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t;};
 // açık granit plaka: 4,8 × 4,8 m; sıra 0,6 m, boylar 0,8–1,6 m
 const plaka=tex(1024,1024,(x,WW,HH)=>{x.fillStyle='#8f8d88';x.fillRect(0,0,WW,HH);const u=WW/4.8;for(let r=0;r<8;r++){let a=-rnd()*1.2;const y=r*.6*u;const ilk=a;while(a<4.8){const l=[.8,1.0,1.2,1.6][(rnd()*4)|0],k=196+rnd()*16;for(const o of [0]){x.fillStyle=`rgb(${k|0},${(k-1)|0},${(k-5)|0})`;x.fillRect(a*u+1.5,y+1.5,l*u-3,.6*u-3);}a+=l;}}
   const im=x.getImageData(0,0,WW,HH),d=im.data;for(let i=0;i<d.length;i+=4){const g=(rnd()-.5)*15;d[i]+=g;d[i+1]+=g;d[i+2]+=g;}x.putImageData(im,0,0);for(let i=0;i<26;i++){const X=rnd()*WW,Y=rnd()*HH,R=40+rnd()*110,g=x.createRadialGradient(X,Y,0,X,Y,R);g.addColorStop(0,`rgba(70,66,58,${.05*rnd()})`);g.addColorStop(1,'rgba(70,66,58,0)');x.fillStyle=g;x.fillRect(X-R,Y-R,2*R,2*R);}});
 const asf=tex(1024,1024,(x,WW,HH)=>{x.fillStyle='#69676a';x.fillRect(0,0,WW,HH);const im=x.getImageData(0,0,WW,HH),d=im.data;for(let i=0;i<d.length;i+=4){const g=(rnd()-.5)*38;d[i]+=g;d[i+1]+=g;d[i+2]+=g;}x.putImageData(im,0,0);for(let i=0;i<40;i++){const X=rnd()*WW,Y=rnd()*HH,R=60+rnd()*160,g=x.createRadialGradient(X,Y,0,X,Y,R),c=rnd()<.5?'30,30,32':'140,136,130';g.addColorStop(0,`rgba(${c},${.09*rnd()})`);g.addColorStop(1,`rgba(${c},0)`);x.fillStyle=g;for(const ox of [0,-WW,WW])for(const oy of [0,-HH,HH])x.fillRect(X-R+ox,Y-R+oy,2*R,2*R);}});
 const kup=tex(256,256,(x,WW,HH)=>{x.fillStyle='#4f4d4a';x.fillRect(0,0,WW,HH);for(let r=0;r<10;r++)for(let c=0;c<10;c++){const k=112+rnd()*30;x.fillStyle=`rgb(${k|0},${(k-2)|0},${(k-6)|0})`;x.fillRect(((c+(r%2)*.5)%10)*25.6+1.5,r*25.6+1.5,22.6,22.6);}});
 const olukT=tex(64,256,(x,WW,HH)=>{x.fillStyle='#3b3b3c';x.fillRect(0,0,WW,HH);x.fillStyle='#1b1b1c';for(let i=0;i<32;i++)x.fillRect(10,i*8+2,44,4);});
 const cimT=tex(512,512,(x,WW,HH)=>{x.fillStyle='#4c5a2c';x.fillRect(0,0,WW,HH);for(let i=0;i<16000;i++){const k=rnd();x.fillStyle=k<.5?'rgba(96,112,52,.45)':k<.85?'rgba(48,60,26,.45)':'rgba(120,108,66,.4)';x.fillRect(rnd()*WW,rnd()*HH,1.6,4+rnd()*5);}});
 const mal={cim:new THREE.MeshLambertMaterial({map:cimT}),yol:RD&&RD.mat||new THREE.MeshLambertMaterial({map:asf}),asfalt:new THREE.MeshLambertMaterial({map:asf}),plaka:new THREE.MeshLambertMaterial({map:plaka}),kup:new THREE.MeshLambertMaterial({map:kup}),oluk:new THREE.MeshLambertMaterial({map:olukT}),bordur:new THREE.MeshLambertMaterial({vertexColors:true}),cizgi:new THREE.MeshLambertMaterial({color:0xd8d8d2})};
 for(const [k,f] of [['cim',-1],['yol',-1],['asfalt',-1],['plaka',-1],['kup',-3],['oluk',-3],['cizgi',-4]]){if(k==='yol'&&RD)continue;Object.assign(mal[k],{polygonOffset:true,polygonOffsetFactor:f,polygonOffsetUnits:f*2,side:THREE.FrontSide});}
 const B={};for(const k in mal)B[k]={P:[],U:[],C:[]};
 const A0=65.4*Math.PI/180,ca=Math.cos(A0),sa=Math.sin(A0),uv=(p,s)=>[(p[0]*ca+p[1]*sa)/s,(-p[0]*sa+p[1]*ca)/s];
 const q4=(b,a,c,d,e,s,col,u4)=>{const T=(p,q,r,i,j,k)=>{const yk=(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);const l=yk>=0?[[p,i],[q,j],[r,k]]:[[p,i],[r,k],[q,j]];for(const [v,z] of l){B[b].P.push(v[0],v[2],-v[1]);const w=u4?u4[z]:uv(v,s);B[b].U.push(w[0],w[1]);if(col)B[b].C.push(...col);}};T(a,c,d,0,1,2);T(a,d,e,0,2,3);};
 const nk=(i,d,ek)=>{const x=K[i][0]+N[i][0]*d,y=K[i][1]+N[i][1]*d;return[x,y,yolZ(i,d)+ek];};
 for(let i=3;i<SON;i++){const j=i+1;
  // kaldırım
  const w0=W[i]+.5,w1=W[j]+.5,m=Math.max(1,Math.ceil(Math.max(w0,w1)/4));for(let k=0;k<m;k++){const f=t=>.15+(w0-.15)*t,g=t=>.15+(w1-.15)*t;q4('plaka',nk(i,f(k/m),KB),nk(j,g(k/m),KB),nk(j,g((k+1)/m),KB),nk(i,f((k+1)/m),KB),4.8);}
  if(K[i][1]>-109.5){ // yol + bordür (güneyde Charlottenplatz çizer)
   const da=k=>{const q=Math.max(0,Math.min(1,(K[k][1]+6)/14));return Wy[k]*(1-q)+.7*q;},a=da(i),b=da(j);for(const [s,e] of [[0,.5],[.5,1]]){const v=[nk(i,-a*s,.045),nk(j,-b*s,.045),nk(j,-b*e,.045),nk(i,-a*e,.045)],O=RD?RD.olcek:5;const F=Math.max(0,Math.min(1,(K[i][1]+38)/40)),fs=F*F*(3-2*F),kr=[.97-.52*fs,.97-.505*fs,.98-.47*fs];q4('yol',...v,1,kr,v.map(p=>[p[0]/O,p[1]/O]));}
   const t=.62+.08*((i*7%5)/5),p0=nk(i,0,.0),p1=nk(j,0,.0),u0=nk(i,0,KB+.005),u1=nk(j,0,KB+.005),e0=nk(i,.16,KB+.005),e1=nk(j,.16,KB+.005);for(const v of [p0,u1,p1,p0,u0,u1])if(0)v;
   {const P=B.bordur.P,C=B.bordur.C,U=B.bordur.U;for(const v of [p0,u1,p1,p0,u0,u1]){P.push(v[0],v[2],-v[1]);const c=t*.72;C.push(c,c*.98,c*.94);U.push(0,0);}}q4('bordur',u0,u1,e1,e0,1,[t,t*.98,t*.94]);
   if(Math.floor(i/3)%3===0&&K[i][1]<-4)q4('cizgi',nk(i,-3.42,.06),nk(j,-3.42,.06),nk(j,-3.3,.06),nk(i,-3.3,.06),1);
  }}
 for(const q of B.bordur.P)if(q!==q)console.warn('zplan NaN');
 // oluk
 {const o=ornek(V.D,1);for(let i=1;i<o.length;i++){const a=o[i-1],b=o[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]),nx=-(b[1]-a[1])/l*.14,ny=(b[0]-a[0])/l*.14,z0=kald(...a)+.012,z1=kald(...b)+.012;if(!kaldIc(...a)||!kaldIc(...b))continue;q4('oluk',[a[0]-nx,a[1]-ny,z0],[b[0]-nx,b[1]-ny,z1],[b[0]+nx,b[1]+ny,z1],[a[0]+nx,a[1]+ny,z0],1,null,[[0,i-1],[0,i],[1,i],[1,i-1]]);}}
 // ağaç kareleri
 for(const [x,y] of V.kare.concat(V.bos)){const b=bul(x,y),q=N[b.k],t=[-q[1],q[0]],s=1.55,k=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,c])=>{const X=x+t[0]*a*s+q[0]*c*s,Y=y+t[1]*a*s+q[1]*c*s;return[X,Y,kald(X,Y)+.01];});q4('kup',...k,2.4);}
 // meydanlar
 const UST={m:'cim',p:[V.cimen[0],[190.2,-92.4],[206.5,-99.9],[204.2,-105.3],[204.6,-106.4],V.cimen[2],V.cimen[3]],z:(x,y)=>orta(x,y)+.15};
 for(const m of MY.concat([UST,{m:'cim',mt:'plaka',p:CAP,z:(x,y)=>kald(x,y)-.06}])){if(m.m==='cim'){const b=m.p,g=1.5,x0=Math.min(...b.map(q=>q[0])),x1=Math.max(...b.map(q=>q[0])),y0=Math.min(...b.map(q=>q[1])),y1=Math.max(...b.map(q=>q[1]));const kirp=(P,ax,sg,v)=>{const o=[];for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+1)%P.length],dp=sg*(p[ax]-v),dq=sg*(q[ax]-v);if(dp>=0)o.push(p);if(dp>=0!==dq>=0){const t=dp/(dp-dq);o.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]);}}return o;};
   for(let x=x0;x<x1;x+=g){const S=kirp(kirp(b,0,1,x),0,-1,x+g);if(S.length<3)continue;for(let y=y0;y<y1;y+=g){const c=kirp(kirp(S,1,1,y),1,-1,y+g);if(c.length<3)continue;let T;try{T=THREE.ShapeUtils.triangulateShape(c.map(p=>new THREE.Vector2(p[0],p[1])),[]);}catch(e){continue;}for(const t of T){const v=t.map(i=>[c[i][0],c[i][1],m.z(...c[i])+.06]);q4(m.mt||'cim',v[0],v[1],v[2],v[2],m.mt?4.8:3);}}}continue;}
  // kenar eteği: komşu araziyle arada boşluk kalmasın
  for(let i=0;i<m.p.length;i++){const a=m.p[i],b=m.p[(i+1)%m.p.length],P=B.bordur;const v=[[...a,m.z(...a)-.7],[...b,m.z(...b)-.7],[...b,m.z(...b)+.04],[...a,m.z(...a)+.04]];for(const k of [0,1,2,0,2,3,0,2,1,0,3,2]){P.P.push(v[k][0],v[k][2],-v[k][1]);P.C.push(.3,.3,.3);P.U.push(0,0);}}
  const T=THREE.ShapeUtils.triangulateShape(m.p.map(p=>new THREE.Vector2(...p)),[]);for(const t of T){const v=t.map(i=>[...m.p[i],m.z(...m.p[i])+.04]);q4(m.m,v[0],v[1],v[2],v[2],m.m==='asfalt'?5:4.8);}}
 const ad=(k,o)=>{const b=B[k];if(!b.P.length)return;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(b.P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(b.U,2));if(b.C.length)g.setAttribute('color',new THREE.Float32BufferAttribute(b.C,3));g.computeVertexNormals();if(k!=='bordur'){const a=g.attributes.normal.array;for(let i=0;i<a.length;i+=3){a[i]=0;a[i+1]=1;a[i+2]=0;}}g.computeBoundingSphere();const m=new THREE.Mesh(g,mal[k]);m.receiveShadow=true;m.name='zplan_'+k;m.renderOrder=o;m.userData.sabitGolge=true;grp.add(m);};
 ad('cim',0);ad('yol',0);ad('asfalt',0);ad('plaka',0);ad('bordur',0);ad('kup',1);ad('oluk',1);ad('cizgi',1);
 // merdiven: sürekli basamaklar
 {const P=[],C=[],T4=(a,b,c,d,k)=>{for(const v of [a,b,c,a,c,d]){P.push(v[0],v[2],-v[1]);C.push(k,k*.99,k*.95);}};for(const m of MR){const s=m.a.length;for(let i=1;i<s;i++)for(let k=0;k<m.n;k++){const L=(j,t,q)=>[m.a[j][0]+(m.u[j][0]-m.a[j][0])*t,m.a[j][1]+(m.u[j][1]-m.a[j][1])*t,m.za[j]+(m.zu[j]-m.za[j])*q/m.n+.015],t0=k/m.n,t1=(k+1)/m.n+.004,g=.60+.05*((k*3+(i>>2)*5)%4)/4;T4(L(i-1,t0,k+1),L(i,t0,k+1),L(i,t1,k+1),L(i-1,t1,k+1),g);T4(L(i-1,t0,k-.2),L(i,t0,k-.2),L(i,t0,k+1),L(i-1,t0,k+1),g*.72);}
   for(const j of [0,s-1])for(let k=0;k<m.n;k++){const L=(t,z)=>[m.a[j][0]+(m.u[j][0]-m.a[j][0])*t,m.a[j][1]+(m.u[j][1]-m.a[j][1])*t,z];const z=m.za[j]+(m.zu[j]-m.za[j])*(k+1)/m.n+.015;T4(L(k/m.n,m.za[j]-.6),L((k+1)/m.n,m.za[j]-.6),L((k+1)/m.n,z),L(k/m.n,z),.5);}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.computeVertexNormals();g.computeBoundingSphere();const m=new THREE.Mesh(g,new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}));m.receiveShadow=true;m.name='zplan_merdiven';m.userData.sabitGolge=true;grp.add(m);}
};
})();
