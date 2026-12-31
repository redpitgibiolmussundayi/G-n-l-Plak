// Stuttgart Open World — Düzgün yol yüzeyi: arazi ızgarası yol boyunca data/yol_profil.js kotlarına oturtulur (core.js'ten hemen sonra yüklenir).
// Yolun kendisi enine düz (gerçek enine eğim korunur), kenardan sonra 5 m'de doğal araziye geçer; istinat duvarları bozulmaz.
// Tünel ağızlarında ext arazi mesh'i 1 m ızgarayla yeniden örülür ve ağız açılır. Kapatmak: ?noyolzemin
(function(){
'use strict';
const PR=window.YOL_PROFIL;if(!PR||/[?&](noyolzemin|noyol)\b/.test(location.search))return;
const YZ=window.YOL_ZEMIN={},CS=32,G=new Map(),EK=window.TUNEL_EK||null;
// elle düzeltilmiş tüneller (data/tunel_ek.js) otomatik profilin yerine geçer
if(EK){const TI=window.YOL_TUNEL,no=new Map(PR.map((o,i)=>[o[3],i]));for(const e of EK.yol){const o=[e.f,Math.round(e.hw*20),Math.round(e.s*100),e.ri];let x=0,y=0,z=0;for(let i=0;i<e.p.length;i+=3){const X=Math.round(e.p[i]*10),Y=Math.round(e.p[i+1]*10),Z=Math.round(e.p[i+2]*100);o.push(X-x,Y-y,Z-z,0);x=X;y=Y;z=Z;}
  if(no.has(e.ri))PR[no.get(e.ri)]=o;else PR.push(o);if(e.f===1)TI.yol[e.ri]={i:-e.ri,n:e.ad,l:e.l,b:0,o:1,lw:e.lw,c:-e.ri,a:0,z:0};}
 TI.agiz.push(...EK.agiz);}
// elle modellenmiş alanlar kendi kotlarını kullanır: Planie/Charlottenplatz, Hbf önü, Cannstatt merkezi
const SERBEST=[[176,290,-112,-25]];   // Charlottenplatz kuzey rampaları: koruma dışında
const KORU=[[-75,285,-444,-30],[-215,265,435,725],[2280,2800,2620,3180]];
const koru=(x,y)=>{if(EK)for(const b of SERBEST)if(x>b[0]&&x<b[1]&&y>b[2]&&y<b[3])return 1;let k=1;for(const b of KORU){const d=Math.max(b[0]-x,x-b[1],b[2]-y,y-b[3]);if(d<20)k=Math.min(k,Math.max(0,d/20));}return k;};
YZ.yollar=PR.map(o=>{const n=(o.length-4)/4,r={f:o[0],hw:o[1]/20,s:o[2]/100,ri:o[3],n,X:new Float32Array(n),Y:new Float32Array(n),Z:new Float32Array(n),K:new Float32Array(n),S:new Float32Array(n)};let x=0,y=0,z=0,k=0;
 for(let i=0;i<n;i++){const q=4+i*4;x+=o[q];y+=o[q+1];z+=o[q+2];k+=o[q+3];r.X[i]=x/10;r.Y[i]=y/10;r.Z[i]=z/100;r.K[i]=k/1000;if(i)r.S[i]=r.S[i-1]+Math.hypot(r.X[i]-r.X[i-1],r.Y[i]-r.Y[i-1]);}return r;});
if(EK)for(const e of EK.kot){const r=YZ.yollar.find(q=>q.ri===e.ri),T=e.z;for(let i=0;i<r.n;i++){const s=r.S[i];if(s>T[T.length-1][0]+.5)break;let k=1;while(k<T.length-1&&T[k][0]<s)k++;const a=T[k-1],b=T[k],t=Math.min(1,(s-a[0])/(b[0]-a[0]));r.Z[i]=a[1]+(b[1]-a[1])*t;}}
YZ.yollar.forEach((r,w)=>{if(r.f===3)return;const m=r.hw+Math.abs(r.s)+7;for(let i=1;i<r.n;i++){for(let gx=Math.floor((Math.min(r.X[i],r.X[i-1])-m)/CS);gx<=Math.floor((Math.max(r.X[i],r.X[i-1])+m)/CS);gx++)for(let gy=Math.floor((Math.min(r.Y[i],r.Y[i-1])-m)/CS);gy<=Math.floor((Math.max(r.Y[i],r.Y[i-1])+m)/CS);gy++){const k=gx+','+gy;let l=G.get(k);if(!l)G.set(k,l=[]);l.push(w,i);}}});
// tünel rampaları: ağızdan geriye 110 m'ye kadar yüzey yolu istasyonları, bağlı yollara da geçer (istinat duvarı tuneller.js'te)
YZ.rampa=[];{const RM=110,ES=.6;for(const a of (window.YOL_TUNEL||{}).agiz||[]){const Q=[[a[0],a[1],0]],gor=new Map();
 while(Q.length){const [x,y,d0]=Q.shift();for(const r of YZ.yollar){if(r.f!==0)continue;const n=r.n-1,b=Math.hypot(r.X[0]-x,r.Y[0]-y)<ES,e=Math.hypot(r.X[n]-x,r.Y[n]-y)<ES;if(!b&&!e||(gor.get(r)??1e9)<=d0)continue;gor.set(r,d0);r.R=r.R||new Uint8Array(r.n);
  for(let i=0;i<r.n;i++)if(d0+(b?r.S[i]:r.S[n]-r.S[i])<RM)r.R[i]=1;if(!YZ.rampa.some(q=>q.r===r))YZ.rampa.push({r,x:a[0],y:a[1],ri:a[6]});const d=d0+r.S[n];if(d<RM)Q.push(b?[r.X[n],r.Y[n],d]:[r.X[0],r.Y[0],d]);}}}}
if(EK)for(const r of YZ.yollar)if(EK.rampa.includes(r.ri)){r.R=new Uint8Array(r.n).fill(1);if(!YZ.rampa.some(q=>q.r===r)){const m=r.n>>1;YZ.rampa.push({r,x:r.X[m],y:r.Y[m],ri:r.ri});}}
// eski çukurların dolgusu
const DOL=(EK?EK.dolgu:[]).map(d=>({...d,b:[Math.min(...d.p.map(p=>p[0])),Math.max(...d.p.map(p=>p[0])),Math.min(...d.p.map(p=>p[1])),Math.max(...d.p.map(p=>p[1]))]}));
const ici=(p,x,y)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++)if((p[i][1]>y)!==(p[j][1]>y)&&x<(p[j][0]-p[i][0])*(y-p[i][1])/(p[j][1]-p[i][1])+p[i][0])c=!c;return c;};
const sm=(a,b,x)=>{x=(x-a)/(b-a);x=x<0?0:x>1?1:x;return x*x*(3-2*x);};
// h: Float32Array nx*ny, sol üst (x0,y1), hücre dx,dy
YZ.oy=function(h,nx,ny,x0,y1,dx,dy){const A=new Float32Array(nx*ny),B=new Float32Array(nx*ny),C=new Float32Array(nx*ny),done=new Set();
 for(const d of DOL){if(d.b[1]<x0||d.b[0]>x0+dx*nx||d.b[2]>y1||d.b[3]<y1-dy*ny)continue;for(let R=Math.max(0,Math.floor((y1-d.b[3])/dy));R<=Math.min(ny-1,(y1-d.b[2])/dy);R++)for(let c=Math.max(0,Math.floor((d.b[0]-x0)/dx));c<=Math.min(nx-1,(d.b[1]-x0)/dx);c++){const x=x0+c*dx,y=y1-R*dy,o=R*nx+c;if(ici(d.p,x,y))h[o]=Math.max(h[o],d.z[0]+d.z[1]*(y-d.z[2]));}}
 for(let gx=Math.floor(x0/CS);gx<=Math.floor((x0+dx*nx)/CS);gx++)for(let gy=Math.floor((y1-dy*ny)/CS);gy<=Math.floor(y1/CS);gy++){const l=G.get(gx+','+gy);if(!l)continue;
  for(let q=0;q<l.length;q+=2){const id=l[q]*4096+l[q+1];if(done.has(id))continue;done.add(id);const r=YZ.yollar[l[q]],i=l[q+1],ax=r.X[i-1],ay=r.Y[i-1],ex=r.X[i]-ax,ey=r.Y[i]-ay,L=Math.hypot(ex,ey);if(L<.05)continue;const ux=ex/L,uy=ey/L,m=r.hw+Math.abs(r.s)+6;
   const c0=Math.max(0,Math.ceil((Math.min(ax,ax+ex)-m-x0)/dx)),c1=Math.min(nx-1,Math.floor((Math.max(ax,ax+ex)+m-x0)/dx)),r0=Math.max(0,Math.ceil((y1-Math.max(ay,ay+ey)-m)/dy)),r1=Math.min(ny-1,Math.floor((y1-Math.min(ay,ay+ey)+m)/dy));
   for(let R=r0;R<=r1;R++)for(let c=c0;c<=c1;c++){const px=x0+c*dx-ax,py=y1-R*dy-ay,t=px*ux+py*uy;if(t<-.6||t>L+.6)continue;const v=px*uy-py*ux-r.s,d=Math.abs(v)-r.hw;if(d>5)continue;
    const f=t<0?0:t>L?1:t/L,vv=Math.max(-r.hw-1,Math.min(r.hw+1,v)),z=r.Z[i-1]+(r.Z[i]-r.Z[i-1])*f+(r.K[i-1]+(r.K[i]-r.K[i-1])*f)*vv,o=R*nx+c,df=Math.abs(z-h[o]);
    const ram=r.R&&r.R[i]&&h[o]>z+1&&d<2.3;let a=ram?1:1-sm(1.5,5,d);if(ram);else if(r.f===1)a*=1-sm(.8,1.2,df);else if(d>0)a*=1-sm(.7,1.3,df);else if(z>h[o]+3)a=0;   // arazi yoldan yüksekse istinat duvarı/şev yola taşmış demektir: her zaman yol kotu
if(a<=0)continue;
    const w=a*(1+6*Math.max(0,Math.min(3,-d+.5)));A[o]+=w*z;B[o]+=w;if(a>C[o])C[o]=a;}}}
 let n=0;for(let o=0;o<h.length;o++)if(C[o]>0){const c=o%nx,R=(o/nx)|0,k=koru(x0+c*dx,y1-R*dy);if(k<=0)continue;h[o]+=(A[o]/B[o]-h[o])*C[o]*k;n++;}
 // duvar arkası
 {const S=3+1.5*dx,HH=(x,y)=>{const fx=Math.max(0,Math.min(nx-1.001,(x-x0)/dx)),fy=Math.max(0,Math.min(ny-1.001,(y1-y)/dy)),i=fx|0,j=fy|0,u=fx-i,v=fy-j,k=j*nx+i;return(h[k]*(1-u)+h[k+1]*u)*(1-v)+(h[k+nx]*(1-u)+h[k+nx+1]*u)*v;},Y=new Map();
  for(const q of YZ.rampa){const r=q.r,m=r.hw+Math.abs(r.s)+S;for(let i=0;i<r.n;i++){if(!r.R[i]||r.X[i]<x0-m||r.X[i]>x0+dx*nx+m||r.Y[i]>y1+m||r.Y[i]<y1-dy*ny-m)continue;for(let R=Math.max(0,Math.ceil((y1-r.Y[i]-m)/dy));R<=Math.min(ny-1,(y1-r.Y[i]+m)/dy);R++)for(let c=Math.max(0,Math.ceil((r.X[i]-m-x0)/dx));c<=Math.min(nx-1,(r.X[i]+m-x0)/dx);c++){const o=R*nx+c;if(Y.has(o))continue;const t=YZ.sirt(x0+c*dx,y1-R*dy,HH,S);Y.set(o,t!==null&&h[o]<t-.12?t:null);}}}
  for(const [o,t] of Y)if(t!==null)h[o]=t;}
 return n;};

/* istinat duvarının arkası: DGM ızgarası duvarı eğime çeviriyor (duvarla zemin arasında sivri çukur). Rampa kenarından S m'ye kadar zemin, S m dışarıdaki kota kaldırılır.
   Dönüş: hedef kot ya da null. H: yükseklik okuyucu */
YZ.sirt=function(x,y,H,S){let B=null;for(const q of YZ.rampa){if(Math.abs(x-q.x)>140||Math.abs(y-q.y)>140)continue;const r=q.r;for(let i=1;i<r.n;i++){if(!r.R[i]&&!r.R[i-1])continue;const ex=r.X[i]-r.X[i-1],ey=r.Y[i]-r.Y[i-1],L2=ex*ex+ey*ey;if(L2<1e-4)continue;const tt=((x-r.X[i-1])*ex+(y-r.Y[i-1])*ey)/L2;if(tt<-.12||tt>1.12)continue;const l=Math.sqrt(L2),v=((x-r.X[i-1])*ey-(y-r.Y[i-1])*ex)/l-r.s,d=Math.abs(v)-r.hw;if(d<1.95)return null;if(d>S||B&&d>=B.d)continue;B={d,ri:r.ri,sg:Math.sign(v),nx:ey/l,ny:-ex/l,z:r.Z[i-1]+(r.Z[i]-r.Z[i-1])*Math.max(0,Math.min(1,tt))};}}
 if(!B||B.ri===9003&&B.sg>0)return null;const o=(S-B.d+.3)*B.sg,X=x+B.nx*o,Y=y+B.ny*o;if(YZ.rampaH(X,Y,1.5)!==null)return null;const t=H(X,Y);return t>B.z+.45&&t<B.z+14?t:null;};

/* ---------- tünel ağızları ---------- */
// gerçek kesit (data/tunel_stil.js): {hw: iç yarı genişlik, yh: araç yolu yarısı, h: yükseklik, …}
const STL=new Map();for(const s of window.TUNEL_STIL||[])for(const i of s.yol)STL.set(i,s);
YZ.kesit=function(ri,hw){const m=((window.YOL_TUNEL||{}).yol||{})[ri],s=m&&STL.get(m.i);if(!s)return{hw:hw+1,yh:hw,h:4.7,s:null};const ic=s.ic[m.l]||m.l*s.sg+2,yh=Math.min((m.l*s.sg+(s.orta||0))/2,ic/2-.6);return{hw:ic/2,yh,h:s.h,s};};
const AG=YZ.agiz=((window.YOL_TUNEL||{}).agiz||[]).map(a=>{const r=YZ.yollar.find(q=>q.ri===a[6]);return{x:a[0]+a[3]*r.s*(a[7]?1:-1),y:a[1]-a[2]*r.s*(a[7]?1:-1),dx:a[2],dy:a[3],z:a[4],g:a[5],ri:a[6],bas:a[7],hw:YZ.kesit(a[6],r.hw).hw,lid:YZ.kesit(a[6],r.hw).h+.65};});
// rampadaki yol kotu (şerit çizgileri için; kaba arazi ızgarası ağızda yukarı sıçrar). Rampada değilse null
YZ.rampaH=function(x,y,ek=.3){for(const q of YZ.rampa){if(Math.abs(x-q.x)>120||Math.abs(y-q.y)>120)continue;const r=q.r;for(let i=1;i<r.n;i++){if(!r.R[i]&&!r.R[i-1])continue;const ex=r.X[i]-r.X[i-1],ey=r.Y[i]-r.Y[i-1],L2=ex*ex+ey*ey;if(L2<1e-4)continue;const t=((x-r.X[i-1])*ex+(y-r.Y[i-1])*ey)/L2;if(t<-.05||t>1.05)continue;const v=((x-r.X[i-1])*ey-(y-r.Y[i-1])*ex)/Math.sqrt(L2)-r.s;if(Math.abs(v)>r.hw+ek)continue;return r.Z[i-1]+(r.Z[i]-r.Z[i-1])*t+r.K[i]*v;}}return null;};
YZ.oy(TH,TX,TY,X0,Y1,(X1-X0)/(TX-1),(Y1-Y0)/(TY-1));
YZ.agizda=(x,y)=>AG.some(a=>{const X=x-a.x,Y=y-a.y,s=X*a.dx+Y*a.dy,v=X*a.dy-Y*a.dx;return s>-5&&s<16&&Math.abs(v)<a.hw+1.5;});
// geom dizilerine ağız yamasını ekler: buildTerrain içinden çağrılır. Dönüş: {atla:Set(hücre), P,N,U,I}
YZ.yama=function(b,step,ds,h,TXN){if(step>4)return null;const x0=b[0],y1=b[3],cs=step*ds,NC=Math.round((b[1]-x0)/cs),L=AG.filter(a=>a.x>x0-25&&a.x<b[1]+25&&a.y>b[2]-25&&a.y<y1+25);
 const at=new Set(),loc=(a,x,y)=>{const X=x-a.x,Y=y-a.y;return[X*a.dx+Y*a.dy,X*a.dy-Y*a.dx];},on=(c,r)=>c>=0&&r>=0&&c<NC&&r<NC;
 for(const a of L){const R=a.hw+16,c0=Math.floor((a.x-R-x0)/cs),c1=Math.floor((a.x+R-x0)/cs),r0=Math.floor((y1-a.y-R)/cs),r1=Math.floor((y1-a.y+R)/cs);
  for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++){if(!on(c,r))continue;const [s,v]=loc(a,x0+(c+.5)*cs,y1-(r+.5)*cs),m=cs*.71;if(s>-4-m&&s<8+m&&Math.abs(v)<a.hw+2+m)at.add(r*NC+c);}}
 // rampa boyunca da 1 m ızgara (yol kenarı şev yerine keskin)
 for(const q of YZ.rampa){const r=q.r;for(let i=0;i<r.n;i++){if(!r.R[i]||r.X[i]<x0-20||r.X[i]>b[1]+20||r.Y[i]<b[2]-20||r.Y[i]>y1+20)continue;const R=r.hw+Math.abs(r.s)+5.5;for(let y=-R;y<=R;y+=cs/2)for(let x=-R;x<=R;x+=cs/2){if(x*x+y*y>R*R)continue;const c=Math.floor((r.X[i]+x-x0)/cs),w=Math.floor((y1-r.Y[i]-y)/cs);if(on(c,w))at.add(w*NC+c);}}}
 if(!at.size)return null;const K=Math.max(2,Math.round(cs/1.02)),P=[],N=[],U=[],I=[],w=b[1]-x0;
 const H=(x,y)=>{const fx=Math.max(0,Math.min(TXN-1.001,(x-x0)/ds)),fy=Math.max(0,Math.min(TXN-1.001,(y1-y)/ds)),i=fx|0,j=fy|0,u=fx-i,v=fy-j,k=j*TXN+i;return(h[k]*(1-u)+h[k+1]*u)*(1-v)+(h[k+TXN]*(1-u)+h[k+TXN+1]*u)*v;};
 for(const q of at){const c=q%NC,r=(q/NC)|0,b0=P.length/3,cl=[],cz=(i,j)=>H(x0+(c+i)*cs,y1-(r+j)*cs),z00=cz(0,0),z10=cz(1,0),z01=cz(0,1),z11=cz(1,1);
  for(let j=0;j<=K;j++)for(let i=0;i<=K;i++){const u=i/K,v=j/K,x=x0+(c+u)*cs,y=y1-(r+v)*cs;let z=H(x,y),k=0;
   if(i===0&&!at.has(q-1)||i===K&&!at.has(q+1)||j===0&&!at.has(q-NC)||j===K&&!at.has(q+NC))z=j===0||j===K?(j?z01+(z11-z01)*u:z00+(z10-z00)*u):(i?z10+(z11-z10)*v:z00+(z01-z00)*v);
   {const rz=YZ.rampaH(x,y,1.95);if(rz!==null&&z>rz+.3)z=rz-.03;else if(rz===null&&k===0){const t=YZ.sirt(x,y,H,3+1.5*ds);if(t!==null&&z<t-.05)z=t;}}   // istinat duvarının önünde arazi sivrilmesin
   for(const a of L){const [s,o]=loc(a,x,y);if(Math.abs(o)>a.hw+.5||s<-5||s>14)continue;if(s<0){z=Math.min(z,a.z+a.g*s-.05);k=1;}else{const zz=a.z+a.g*s+a.lid;if(z<zz)z=zz;k=2;}}
   P.push(x,z,-y);N.push(0,1,0);U.push((x-x0)/w,1-(y1-y)/w);cl.push(k);}
  const e=K+1;for(let j=0;j<K;j++)for(let i=0;i<K;i++){const a=j*e+i,t=[[a,a+e,a+1],[a+1,a+e,a+e+1]];for(const m of t){const k=m.map(o=>cl[o]);if(k.includes(1)&&k.includes(2))continue;I.push(b0+m[0],b0+m[1],b0+m[2]);}}}
 // normaller
 for(let i=0;i<N.length;i++)N[i]=0;for(let i=0;i<I.length;i+=3){const a=I[i]*3,b=I[i+1]*3,c=I[i+2]*3,ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],vx=P[c]-P[a],vy=P[c+1]-P[a+1],vz=P[c+2]-P[a+2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;for(const o of [a,b,c]){N[o]+=nx;N[o+1]+=ny;N[o+2]+=nz;}}
 for(let i=0;i<N.length;i+=3){const l=Math.hypot(N[i],N[i+1],N[i+2]);if(l<1e-9)N[i+1]=1;else{N[i]/=l;N[i+1]/=l;N[i+2]/=l;}}
 return{at,NC,P,N,U,I};};
})();
