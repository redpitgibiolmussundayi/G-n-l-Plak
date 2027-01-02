/* Tren modelleri: DT 8.12 (yarım birim) ve ET 430 (uç / orta vagon). x = uzunluk (+x = burun), y = yukarı (0 = ray üstü), z = genişlik.
   Ölçüler: DT 8.12 39,11 × 2,65 × 3,715 m, döşeme 1,0 m, tekerlek 0,74 m, vagon başına yanda 2 çift kapı; ET 430 68,3 × 3,02 × 4,273 m, döşeme 1,03 m, tekerlek 0,85 m,
   pivot 15,14 / 14,894 m, aks aralığı 2,2 / 2,7 m (Wikipedia: SSB DT 8, DB-Baureihe 430). ANNAHME: burun eğrisi, kapı yerleri/genişliği (1,3 m), ET 430 kapı sayısı (3), renk düzeni, DT 8 boji yeri. Logo yok. */
window.BAHN_MODELLE=(function(){'use strict';if(typeof THREE==='undefined')return null;
const lin=h=>{const c=new THREE.Color(h);c.convertSRGBToLinear();return [c.r,c.g,c.b];};
const K={yel:[.95,.70,.02],blk:lin(0x15171a),dk:lin(0x2a2c2f),gr:lin(0x7d8285),lg:lin(0xc9cccb),red:lin(0xc4121a),wh:lin(0xe9eae8),lamp:[1,.96,.85],tail:[.22,.01,.01],amb:[1,.5,.05],steel:lin(0x8d9092)};
function B(){this.g=[0,1,2].map(()=>({P:[],N:[],C:[]}));}   // 0 = gövde, 1 = cam, 2 = lamba
B.prototype.tri=function(m,p,n,c){const G=this.g[m];for(let i=0;i<3;i++){G.P.push(...p[i]);G.N.push(...n[i]);G.C.push(...c);}};
B.prototype.quad=function(m,p,n,c){const [a,b,d,e]=p,u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[e[0]-a[0],e[1]-a[1],e[2]-a[2]],w=[d[0]-a[0],d[1]-a[1],d[2]-a[2]];const N=n.length===4?n:[n,n,n,n],cr=(p,q)=>[p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]];let x=cr(u,w),y=cr(w,v),f=0;const M=[0,1,2].map(i=>N[0][i]+N[1][i]+N[2][i]+N[3][i]);f=(x[0]+y[0])*M[0]+(x[1]+y[1])*M[1]+(x[2]+y[2])*M[2];
 if(f>=0){this.tri(m,[a,b,d],[N[0],N[1],N[2]],c);this.tri(m,[a,d,e],[N[0],N[2],N[3]],c);}else{this.tri(m,[a,d,b],[N[0],N[2],N[1]],c);this.tri(m,[a,e,d],[N[0],N[3],N[2]],c);}};
B.prototype.box=function(x0,x1,y0,y1,z0,z1,c,m){m=m||(c===K.lamp||c===K.tail||c===K.amb?2:0);const q=(p,n)=>this.quad(m,p,n,c);q([[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[x1,y0,z1]],[1,0,0]);q([[x0,y0,z0],[x0,y1,z0],[x0,y1,z1],[x0,y0,z1]],[-1,0,0]);q([[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]],[0,1,0]);q([[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]],[0,-1,0]);q([[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],[0,0,1]);q([[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0]],[0,0,-1]);};
B.prototype.wheel=function(x,z,r,s){const n=14;for(let i=0;i<n;i++){const a=i/n*6.2832,b=(i+1)/n*6.2832,p=(t,k,zz)=>[x+Math.cos(t)*r*k,r+Math.sin(t)*r*k,zz],z1=z+s*.07;this.quad(0,[p(a,1,z-s*.07),p(b,1,z-s*.07),p(b,1,z1),p(a,1,z1)],[Math.cos((a+b)/2),Math.sin((a+b)/2),0],K.steel);this.tri(0,s>0?[p(a,1,z1),p(b,1,z1),[x,r,z1]]:[p(b,1,z1),p(a,1,z1),[x,r,z1]],[[0,0,s],[0,0,s],[0,0,s]],K.dk);}};
B.prototype.bar=function(a,b,w,c){const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=Math.hypot(...d),t=Math.abs(d[1])/l<.9?[0,1,0]:[1,0,0],u=[t[1]*d[2]-t[2]*d[1],t[2]*d[0]-t[0]*d[2],t[0]*d[1]-t[1]*d[0]],ul=Math.hypot(...u)/w,U=u.map(v=>v/ul),v0=[d[1]*U[2]-d[2]*U[1],d[2]*U[0]-d[0]*U[2],d[0]*U[1]-d[1]*U[0]].map(v=>v/l),ad=(p,s,r)=>p.map((q,i)=>q+U[i]*s+v0[i]*r);for(const [s0,r0,s1,r1] of [[1,1,1,-1],[1,-1,-1,-1],[-1,-1,-1,1],[-1,1,1,1]])this.quad(0,[ad(a,s0,r0),ad(b,s0,r0),ad(b,s1,r1),ad(a,s1,r1)],U.map((q,i)=>q*(s0+s1)+v0[i]*(r0+r1)),c);};
B.prototype.build=function(){const g=new THREE.BufferGeometry(),A=this.g,cat=k=>{return new Float32Array(A[0][k].concat(A[1][k],A[2][k]));};g.setAttribute('position',new THREE.BufferAttribute(cat('P'),3));g.setAttribute('normal',new THREE.BufferAttribute(cat('N'),3));g.setAttribute('color',new THREE.BufferAttribute(cat('C'),3));const n=A[0].P.length/3;g.addGroup(0,n,0);const n1=A[1].P.length/3;g.addGroup(n,n1,1);g.addGroup(n+n1,A[2].P.length/3,2);g.computeBoundingSphere();return g;};
/* gövde: yarım kesit prof [[z,y,renk]…] alttan üste; burun: süperelips, derinlik D(y) */
let HO=null;   // {d:[[x0,x1]…], a, b}: kapı boşlukları (yalnız yakındaki duran trenin modelinde); kanatlar ayrı: kanat()
function body(b,prof,xa,xb,D,frontCol){if(HO)for(const y of [HO.a,HO.b]){const i=prof.findIndex(p=>p[1]>y+1e-4),p=prof[i-1],q=prof[i],t=(y-p[1])/(q[1]-p[1]);if(t>1e-3)prof=prof.slice(0,i).concat([[p[0]+(q[0]-p[0])*t,y,p[2]]],prof.slice(i));}
 const n=prof.length,nr=prof.map((p,i)=>{const a=prof[Math.max(0,i-1)],c=prof[Math.min(n-1,i+1)],dz=c[0]-a[0],dy=c[1]-a[1],l=Math.hypot(dz,dy)||1;return [dy/l,-dz/l];});
 for(const s of [1,-1])for(let i=0;i<n-1;i++){const p=prof[i],q=prof[i+1],X=[];if(HO&&p[1]>=HO.a-1e-3&&q[1]<=HO.b+1e-3){let x=xa;for(const d of HO.d){X.push([x,d[0]]);x=d[1];}X.push([x,xb]);}else X.push([xa,xb]);for(const [u0,u1] of X)b.quad(0,[[u0,p[1],s*p[0]],[u1,p[1],s*p[0]],[u1,q[1],s*q[0]],[u0,q[1],s*q[0]]],[[0,nr[i][1],s*nr[i][0]],[0,nr[i][1],s*nr[i][0]],[0,nr[i+1][1],s*nr[i+1][0]],[0,nr[i+1][1],s*nr[i+1][0]]],p[2]);}
 b.quad(0,[[xa,prof[0][1],-prof[0][0]],[xb,prof[0][1],-prof[0][0]],[xb,prof[0][1],prof[0][0]],[xa,prof[0][1],prof[0][0]]],[0,-1,0],K.dk);
 const cap=x=>{for(let i=0;i<n-1;i++){const p=prof[i],q=prof[i+1];b.quad(0,[[x,p[1],-p[0]],[x,p[1],p[0]],[x,q[1],q[0]],[x,q[1],-q[0]]],[Math.sign(x)||1,0,0],K.blk);}};cap(xa);if(!D){cap(xb);return;}
 const F=18,pt=(p,j)=>{const f=(j/F-.5)*Math.PI,s=Math.sin(f),c=Math.max(0,Math.cos(f)),e=.62;return [xb+D(p[1])*Math.pow(c,e),p[1],p[0]*Math.sign(s)*Math.pow(Math.abs(s),e)];};
 // ince satırlar
 const rows=[];for(let i=0;i<n-1;i++){const p=prof[i],q=prof[i+1],m=Math.max(1,Math.round((q[1]-p[1])/.14));for(let k=0;k<m;k++)rows.push([p[0]+(q[0]-p[0])*k/m,p[1]+(q[1]-p[1])*k/m,p[2]]);}rows.push(prof[n-1]);
 const gr=rows.map(r=>{const a=[];for(let j=0;j<=F;j++)a.push(pt(r,j));return a;}),no=(i,j)=>{const a=gr[Math.max(0,i-1)][j],c=gr[Math.min(rows.length-1,i+1)][j],d=gr[i][Math.max(0,j-1)],e=gr[i][Math.min(F,j+1)],u=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],v=[e[0]-d[0],e[1]-d[1],e[2]-d[2]];let w=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];const l=Math.hypot(...w)||1;w=w.map(t=>t/l);return w[0]<-.001||(Math.abs(w[0])<.001&&w[2]*gr[i][j][2]<0)?w.map(t=>-t):w;};
 for(let i=0;i<rows.length-1;i++)for(let j=0;j<F;j++){const y=(rows[i][1]+rows[i+1][1])/2,z=(gr[i][j][2]+gr[i][j+1][2])/2,r=frontCol(y,z,rows[i][2]);b.quad(r.m||0,[gr[i][j],gr[i][j+1],gr[i+1][j+1],gr[i+1][j]],[no(i,j),no(i,j+1),no(i+1,j+1),no(i+1,j)],r.c||r);}
 return (y,z)=>{const p=prof.reduce((a,q)=>Math.abs(q[1]-y)<Math.abs(a[1]-y)?q:a),s=Math.min(1,Math.abs(z)/p[0]),t=Math.pow(s,1/.62);return xb+D(y)*Math.pow(Math.sqrt(Math.max(0,1-t*t)),.62);};}
const AMB=[.85,.62,.08];
// yan yüz: kapılar + pencereler
function side(b,o){const {W,xa,xb,doors,y0,yf,yt,col,dcol,pil}=o;for(const s of [1,-1]){const Q=(x0,x1,a,c,k,m,e)=>b.quad(m||0,[[x0,a,s*(W+e)],[x1,a,s*(W+e)],[x1,c,s*(W+e)],[x0,c,s*(W+e)]],[0,0,s],k);
  let x=xa;for(const d of doors.concat([[xb,xb]])){if(d[0]-x>.3){Q(x,d[0],y0-.06,yt+.06,K.blk,0,.004);const L=d[0]-x-.16,n=Math.max(1,Math.round(L/pil)),w=L/n;for(let i=0;i<n;i++){Q(x+.08+i*w+.035,x+.08+(i+1)*w-.035,y0,yt,K.dk,1,.008);if(w>1)Q(x+.08+i*w+.035,x+.08+(i+1)*w-.035,yt-.36,yt-.33,K.blk,0,.012);}}x=d[1];}
  for(const [a,c] of doors){const yd=o.yd||yt;if(HO){Q(a-.06,a,yf-.05,yd+.16,K.blk,0,.006);Q(c,c+.06,yf-.05,yd+.16,K.blk,0,.006);Q(a,c,yd+.1,yd+.16,K.blk,0,.006);Q(a,c,yf-.06,yf,AMB,0,.03);for(const x of [a,c])b.quad(0,[[x,yf,s*W],[x,yf,s*(W-.14)],[x,yd+.11,s*(W-.14)],[x,yd+.11,s*W]],[x===a?1:-1,0,0],K.dk);b.quad(0,[[a,yf,s*(W+.02)],[c,yf,s*(W+.02)],[c,yf,s*(W-.14)],[a,yf,s*(W-.14)]],[0,1,0],K.dk);Q(c+.1,c+.19,yf+.95,yf+1.1,K.amb,2,.02);continue;}Q(a-.05,c+.05,yf-.05,yd+.16,K.blk,0,.005);const m=(a+c)/2;for(const [p,q] of [[a,m-.012],[m+.012,c]]){Q(p,q,yf,yd+.11,dcol,0,.02);Q(p+.1,q-.1,Math.max(yf+.55,y0-.35),yd,K.dk,1,.026);}Q(a+.1,c-.1,yf-.12,yf-.05,K.steel,0,.03);Q(c+.1,c+.19,yf+.95,yf+1.1,K.amb,2,.02);}
 }}
function bogie(b,x,r,wb,half,gauge){const hw=.75,ax=half?[x+half*wb/2]:[x-wb/2,x+wb/2];for(const a of ax){for(const s of [1,-1])b.wheel(a,s*hw,r,s);b.box(a-.07,a+.07,r-.07,r+.07,-hw,hw,K.dk);}
 const e=wb/2+.45,x0=half>0?x:x-e,x1=half<0?x:x+e;for(const s of [1,-1]){b.box(x0,x1,r+.02,r+.26,s*.98-.09,s*.98+.09,K.blk);for(const a of ax)b.box(a-.17,a+.17,r-.15,r+.2,s*1.0-.13,s*1.0+.13,K.dk);}b.box(half>0?x:x-.5,half<0?x:x+.5,r+.05,r+.4,-.95,.95,K.blk);}
function panto(b,x,y,top){const g=K.dk;b.box(x-.9,x+.9,y,y+.12,-.6,.6,g);b.bar([x-.7,y+.12,0],[x+.75,(y+top)/2+.1,0],.045,g);b.bar([x+.75,(y+top)/2+.1,0],[x-.25,top-.06,0],.035,g);for(const d of [-.4,-.1])b.box(x+d-.03,x+d+.03,top-.06,top,-.8,.8,K.blk);}
/* DT 8.12, yarım birim: x −9,55 … +9,555 */
function dt8(){const b=new B(),W=1.325,E=9.555,xb=7.95,prof=[[1.16,.38,K.dk],[1.24,.62,K.yel],[1.325,.98,K.yel],[1.325,1.9,K.yel],[1.325,2.96,K.yel],[1.27,3.14,K.yel],[1.1,3.3,K.lg],[.75,3.4,K.gr],[0,3.44,K.gr]];
 const D=y=>y<1.05?1.6-.12*(1.05-y):y<1.9?1.6-.1*(y-1.05):Math.max(.12,1.515-Math.pow((y-1.9)/1.54,1.5)*1.2);
 const fx=body(b,prof,-9.4,xb,D,(y,z,c)=>y>1.86&&y<3.08?K.blk:y>=3.08&&y<3.3?K.yel:c);
 side(b,{W,xa:-9.1,xb:7.3,doors:[[-5.55,-4.25],[1.75,3.05]],y0:1.92,yf:1.02,yt:2.86,dcol:K.yel,pil:1.75});
 b.box(-9.4,7.9,.95,1.0,-W-.006,W+.006,K.dk);for(const x of [-6.6,5.6])bogie(b,x,.37,1.9);for(const [a,c] of [[-4.6,-1.6],[-1.2,3.6]])b.box(a,c,.3,.62,-1.05,1.05,K.dk);
 b.box(-6.5,-2.9,3.42,3.68,-.75,.75,K.gr);b.box(-1.6,1.2,3.42,3.62,-.8,.8,K.lg);panto(b,4.0,3.44,5.5);
 for(const s of [1,-1]){const z=s*.86,x=fx(1.45,.86);b.box(x-.16,x+.02,1.36,1.54,z-.17,z+.17,K.blk);b.box(x-.1,x+.035,1.4,1.5,z-.05,z+.12*(s>0?1:1),K.lamp);b.box(x-.1,x+.03,1.4,1.5,z-.14,z-.07,K.tail);b.box(7.55,7.62,2.35,2.75,s*1.36-.03,s*1.36+.18*s,K.blk);}
 {const x=fx(2.93,0);b.box(x-.2,x+.015,2.86,3.02,-.62,.62,K.blk);b.box(x-.1,x+.022,2.9,2.98,-.5,-.28,K.amb);b.box(x-.1,x+.022,2.9,2.98,-.16,.48,K.amb);}
 b.box(9.2,9.62,.5,.8,-.2,.2,K.blk);b.box(-E,-9.35,.55,3.2,-1.12,1.12,K.blk);return b.build();}
/* ET 430: uç vagon 19,256 m (x −9,628 … +9,628), orta 14,894 m; Jakobs bojisi vagon sınırında, her vagon kendi yarısını taşır */
function et(cab,o){o=o||{};const c1=o.c1||K.red,b=new B(),W=1.51,L=cab?(o.kopf||19.256):(o.mitte||14.894),H=L/2,xb=cab?H-2.15:H-.32,prof=[[1.3,.42,K.dk],[1.4,.6,K.lg],[1.5,.98,c1],[1.51,1.5,c1],[1.51,2.95,c1],[1.44,3.3,c1],[1.2,3.62,K.lg],[.8,3.8,K.gr],[0,3.88,K.gr]];
 const D=y=>y<1.0?2.13-.25*(1-y):y<1.7?2.13-.12*(y-1):Math.max(.25,2.046-Math.pow((y-1.7)/2.18,1.35)*1.75);
 const fx=body(b,prof,-H+.32,xb,cab?D:null,(y,z,c)=>y>1.78&&y<3.22?K.blk:o.front?o.front(y,z,c):y>.98&&y<1.3?c1:c);
 const doors=o.doors?o.doors[cab?0:1]:cab?[[-7.0,-5.7],[-1.55,-.25],[3.9,5.2]]:[[-5.6,-4.3],[-.65,.65],[4.3,5.6]];
 side(b,{W,xa:-H+.5,xb:cab?xb-.35:H-.5,doors,y0:1.85,yf:1.05,yt:2.86,dcol:o.dcol||K.wh,pil:1.6});
 if(o.band)for(const s of [1,-1])for(const [a,c] of [[-H+.4,xb-.2]])b.quad(0,[[a,1.0,s*(W+.012)],[c,1.0,s*(W+.012)],[c,1.22,s*(W+.012)],[a,1.22,s*(W+.012)]],[0,0,s],o.band);
 if(cab){bogie(b,H-4.116,.425,2.2);bogie(b,-H,.425,2.7,1);}else{bogie(b,-H,.425,2.7,1);bogie(b,H,.425,2.7,-1);}
 for(const [a,c] of cab?[[-5.6,-.4],[0,3.6]]:[[-4.4,-.3],[.2,4.4]])b.box(a,c,.32,.62,-1.2,1.2,K.dk);
 b.box(-H+1.2,-H+5.2,3.84,4.27,-1.0,1.0,K.lg);b.box(cab?-1.5:0,cab?2.8:4.6,3.84,4.2,-1.05,1.05,K.gr);if(cab)panto(b,4.6,3.86,5.5);
 b.box(-H,-H+.34,.75,3.55,-1.25,1.25,K.blk);if(!cab)b.box(H-.34,H,.75,3.55,-1.25,1.25,K.blk);
 if(cab){for(const s of [1,-1]){const z=s*.98,x=fx(1.5,.98);b.box(x-.2,x+.02,1.38,1.62,z-.22,z+.22,K.blk);b.box(x-.12,x+.04,1.44,1.56,z-.03*s-.07,z-.03*s+.07,K.lamp);b.box(x-.12,x+.035,1.44,1.56,z+.13*s-.05,z+.13*s+.05,K.tail);}
  const x=fx(3.04,0);b.box(x-.3,x+.02,2.94,3.16,-.8,.8,K.blk);b.box(x-.1,x+.03,3.0,3.1,-.65,-.4,K.amb);b.box(x-.1,x+.03,3.0,3.1,-.25,.6,K.amb);b.box(H-.5,H+.03,.55,.95,-.24,.24,K.blk);}
 return b.build();}
/* Regionalzug (özgün, sade: beyaz gövde, sarı kapı ve kuşak, siyah pencere bandı): uç 20,0 m, orta 17,8 m. ANNAHME: ölçüler ve boya düzeni; logo yok */
const REGIO={kopf:20,mitte:17.8,c1:K.wh,band:K.yel,dcol:K.yel,front:(y,z,c)=>y<1.75?K.yel:y<3.3?K.blk:c,doors:[[[-5.4,-4.1],[2.6,3.9]],[[-5.2,-3.9],[3.9,5.2]]]};
/* RX: özgün kırmızı bölge treni: koyu kiraz gövde, krem etek kuşağı, antrasit kapı ve burun maskesi. Ölçü ve kapılar REGIO ile aynı; logo yok */
const KI=[.64,.09,.15],KM=[.91,.87,.78],GA=[.23,.25,.28];   // sRGB
const REGIOX={kopf:20,mitte:17.8,c1:KI,band:KM,dcol:GA,front:(y,z,c)=>y<1.2?KM:y<3.3?(Math.abs(z)>1.12&&y<1.9?KI:K.blk):c,doors:REGIO.doors};
/* ---------- Kendi filomuz (özgün tasarım, logo yok; ölçüler tipik değerler, ANNAHME) ----------
   KX  Kessel-Express: uzun burunlu hızlı tren, inci beyazı + antrasit pencere bandı + bakır çizgi. Uç 26,4 m, orta 24,8 m
   RE  çift katlı: petrol yeşili alt, krem üst kat, bakır kapılar. Uç 26,8 m, orta 26,0 m, yükseklik 4,62 m */
const sr=h=>[(h>>16&255)/255,(h>>8&255)/255,(h&255)/255];   // core.js köşe rengini kendisi çözer: burada sRGB
const KU=sr(0xc07a45),PE=sr(0x1a6470),CR=sr(0xe6dfcd),AN=sr(0x34393f),PW=sr(0xe9eae8);
const kesit={kx:{W:1.46,p:[[1.2,.32,AN],[1.36,.55,AN],[1.45,.95,PW],[1.46,1.6,PW],[1.46,2.95,PW],[1.36,3.35,PW],[1.05,3.68,PW],[.6,3.84,K.lg],[0,3.9,K.lg]]},re:{W:1.41,p:[[1.22,.3,K.dk],[1.36,.45,AN],[1.41,.6,PE],[1.41,2.22,PE],[1.41,2.26,CR],[1.41,3.62,CR],[1.3,4.0,CR],[1.0,4.38,K.lg],[.55,4.58,K.gr],[0,4.62,K.gr]]}};
function serit(b,W,xa,xb,y0,y1,c,e){for(const s of [1,-1])b.quad(0,[[xa,y0,s*(W+e)],[xb,y0,s*(W+e)],[xb,y1,s*(W+e)],[xa,y1,s*(W+e)]],[0,0,s],c);}
const KAPI={kxU:[[-11.9,-10.9],[5.4,6.4]],kxM:[[-11.4,-10.4],[10.4,11.4]],reU:[[-7.4,-5.7],[4.6,6.3]],reM:[[-7.2,-5.5],[5.5,7.2]],rkU:REGIO.doors[0],rkM:REGIO.doors[1],rxU:REGIO.doors[0],rxM:REGIO.doors[1]};
function kx(cab){const b=new B(),L=cab?26.4:24.8,H=L/2,NL=5.6,xb=cab?H-NL:H-.22,{W,p}=kesit.kx;
 const D=y=>y<.75?NL-.75+.9*y:y<1.25?NL-.05*(y-.75):Math.max(.5,NL-.03-Math.pow((y-1.25)/2.65,.86)*(NL-.6));
 const fx=body(b,p,-H+.22,xb,cab?D:null,(y,z,c)=>y>2.12&&y<3.2&&Math.abs(z)<1.02?K.blk:y>1.12&&y<1.24?KU:y<.72?AN:c);
 side(b,{W,xa:-H+.35,xb:cab?xb-.3:H-.35,doors:cab?KAPI.kxU:KAPI.kxM,y0:1.95,yf:1.12,yt:2.78,dcol:PW,pil:1.85});
 serit(b,W,-H+.24,xb,1.12,1.24,KU,.014);serit(b,W,-H+.24,xb,1.27,1.3,AN,.014);
 for(const x of cab?[-9.2,6.2]:[-8.9,8.9])bogie(b,x,.46,2.5);for(const [a,c] of cab?[[-7,-1],[-.4,4]]:[[-6.6,-.3],[.3,6.6]]){b.box(a,c,.3,.72,-1.24,1.24,AN);}
 b.box(-H+1.5,-H+7,3.84,4.06,-.95,.95,K.lg);b.box(1,cab?4.5:7.5,3.84,4.04,-.95,.95,K.lg);if(cab)panto(b,-1.8,3.86,5.5);
 for(const e of cab?[-1]:[-1,1])b.box(e*(H-.24)-.24,e*(H-.24)+.24,.75,3.6,-1.24,1.24,K.blk);
 if(cab)for(const s of [1,-1]){const z=s*.82,x=fx(1.5,.82);b.quad(2,[[x+.05,1.42,z-.2],[x+.05,1.42,z+.2],[x-.02,1.56,z+.2],[x-.02,1.56,z-.2]],[1,.3,0],K.lamp);const u=fx(1.66,.82);b.quad(2,[[u+.05,1.62,z-.2],[u+.05,1.62,z+.2],[u,1.67,z+.2],[u,1.67,z-.2]],[1,.3,0],K.tail);}
 return b.build();}
function dosto(cab){const b=new B(),L=cab?26.8:26,H=L/2,xb=cab?H-1.75:H-.25,{W,p}=kesit.re;
 const D=y=>y<1.1?1.72-.2*(1.1-y):y<2.0?1.72-.12*(y-1.1):Math.max(.2,1.61-Math.pow((y-2)/2.62,1.25)*1.4);
 const fx=body(b,p,-H+.25,xb,cab?D:null,(y,z,c)=>y>2.0&&y<3.42?K.blk:y>=3.42&&y<3.95?CR:y>1.0&&y<1.12?KU:c);const dr=cab?KAPI.reU:KAPI.reM;
 side(b,{W,xa:-H+3.2,xb:cab?8.2:H-3.2,doors:dr,y0:1.0,yf:.62,yt:1.82,yd:2.5,dcol:KU,pil:1.7});
 side(b,{W,xa:-H+.5,xb:cab?xb-.5:H-.5,doors:[],y0:2.72,yf:0,yt:3.5,dcol:KU,pil:1.7});serit(b,W,-H+.27,xb,2.2,2.27,KU,.016);
 for(const x of [-(H-3.2),H-3.4])bogie(b,x,.44,2.3);b.box(-6.2,6.2,.24,.5,-1.2,1.2,K.dk);b.box(-H+1,-H+5,4.5,4.74,-.8,.8,K.lg);if(cab){b.box(3,8,4.5,4.72,-.8,.8,K.lg);panto(b,-3.5,4.55,5.5);}
 for(const e of cab?[-1]:[-1,1])b.box(e*(H-.26)-.26,e*(H-.26)+.26,.85,3.3,-.95,.95,K.blk);
 if(cab){for(const s of [1,-1]){const z=s*.98,x=fx(1.5,.98);b.box(x-.2,x+.02,1.36,1.6,z-.22,z+.22,K.blk);b.box(x-.12,x+.04,1.42,1.54,z-.1,z+.06,K.lamp);b.box(x-.12,x+.035,1.42,1.54,z+.09,z+.18,K.tail);}
  const x=fx(3.62,0);b.box(x-.25,x+.03,3.5,3.76,-.75,.75,K.blk);const u=fx(.8,0);b.box(u-.4,u+.02,.62,.98,-.22,.22,K.blk);}
 return b.build();}
/* ---------- iç mekân: x = vagon boyu, y = ray üstünden yükseklik; ışık renge pişirilmiş (MeshBasic). Pencereler açık boşluk, dışarısı görünür ----------
   Dönüş: {geo, kat(x,z,ust) → {y,oben}, H, gang(x,oben) → koridor yarı genişliği, sitz:[[x,y,z,yön]]} */
const FA={kx:{sitz:sr(0x1f4a55),kopf:KU,wand:sr(0xe6e2da),holz:sr(0xa98562),bod:sr(0x4a4e52)},re:{sitz:sr(0x1c6a6e),kopf:sr(0xe5b97a),wand:sr(0xe8e6df),holz:sr(0xc7b391),bod:sr(0x575b5e)},rx:{sitz:sr(0x274a78),kopf:sr(0xe8dfc8),wand:sr(0xecebe6),holz:sr(0xcdbfa2),bod:sr(0x54575b)},rk:{sitz:sr(0x3b4046),kopf:sr(0xe8bb2c),wand:sr(0xe9e9e6),holz:sr(0xd9d3c4),bod:sr(0x5d6063)}};
function innen(art,cab,offen){const b=new B(),f=FA[art],rot=art==='rx';if(rot)art='rk';const T={kx:{L:cab?26.4:24.8,W:1.36,yf:1.16,y0:1.95,yt:2.78,yc:3.4,d:KAPI[cab?'kxU':'kxM'],pil:1.85},re:{L:cab?26.8:26,W:1.32,yf:.66,y0:1.02,yt:1.82,yc:2.46,d:KAPI[cab?'reU':'reM'],pil:1.7},rk:{L:cab?20:17.8,W:1.42,yf:1.1,y0:1.86,yt:2.84,yc:3.28,d:KAPI[cab?'rkU':'rkM'],pil:1.6}}[art];
 const H=T.L/2,W=T.W,xa=-H+.02,xe=cab?{kx:H-7.2,re:H-3.4,rk:H-3.6}[art]:H-.02,re=art==='re',mul=(c,k)=>c.map(v=>v*k),LI=[1.25,1.22,1.12],sitz=[];
 const q=(p,n,c)=>b.quad(0,p,n,c),bx=(x0,x1,y0,y1,z0,z1,c)=>{q([[x0,y0,z0],[x0,y1,z0],[x0,y1,z1],[x0,y0,z1]],[-1,0,0],mul(c,.8));q([[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[x1,y0,z1]],[1,0,0],mul(c,.8));q([[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]],[0,1,0],c);q([[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]],[0,-1,0],mul(c,.5));q([[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],[0,0,1],mul(c,.88));q([[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0]],[0,0,-1],mul(c,.88));};
 const boden=(x0,x1,y,z0,z1,c)=>q([[x0,y,z0],[x1,y,z0],[x1,y,z1],[x0,y,z1]],[0,1,0],c),decke=(x0,x1,y,z0,z1,c)=>q([[x0,y,z0],[x1,y,z0],[x1,y,z1],[x0,y,z1]],[0,-1,0],c);
 // yan duvar: [y0,yt] pencere şeridi, aralarda dikme
 const wand=(x0,x1,yb,y0,yt,yc)=>{if(x1-x0<.05)return;for(const s of [1,-1]){const w=(a,c,u,v,k)=>q([[a,u,s*W],[c,u,s*W],[c,v,s*W],[a,v,s*W]],[0,0,-s],k);w(x0,x1,yb,y0,f.wand);w(x0,x1,yb,yb+.12,mul(f.bod,.8));w(x0,x1,yt,yc,mul(f.wand,.93));const n=Math.max(1,Math.round((x1-x0)/T.pil)),d=(x1-x0)/n;for(let i=0;i<=n;i++){const x=x0+i*d;w(Math.max(x0,x-.09),Math.min(x1,x+.09),y0,yt,mul(f.wand,.86));}bx(x0,x1,y0-.03,y0,s>0?W-.07:-W,s>0?W:-W+.07,f.holz);}};
 const tuer=(a,c,yb,yc)=>{const D=rot?sr(0x3a4047):art==='rk'?sr(0xe0b226):KU;for(const s of [1,-1]){const w=(x0,x1,u,v,k,e)=>q([[x0,u,s*(W-(e||0))],[x1,u,s*(W-(e||0))],[x1,v,s*(W-(e||0))],[x0,v,s*(W-(e||0))]],[0,0,-s],k),m=(a+c)/2,yo=Math.min(yc-.12,yb+1.95);
   w(a,c,yo,yc,mul(f.wand,.9));if(!offen){w(a,c,yb,yb+.62,D);for(const [u,v] of [[a,a+.12],[m-.1,m+.1],[c-.12,c]])w(u,v,yb+.62,yo,D);w(m-.012,m+.012,yb,yo,sr(0x15171a),.01);}bx(c+.02,c+.07,yb+.9,yb+1.2,s>0?W-.06:-W,s>0?W:-W+.06,[.2,1.1,.35]);bx(a-.06,a-.02,yb+.3,yc,s*(W-.55)-.02,s*(W-.55)+.02,D);bx(c+.02,c+.06,yb+.3,yc,s*(W-.55)-.02,s*(W-.55)+.02,D);}boden(a-.05,c+.05,yb+.006,-W,W,mul(D,.55));};
 const reihe=(x,y,r,g)=>{for(const s of [1,-1]){const za=g+.04,zb=W-.07,z0=s>0?za:-zb,z1=s>0?zb:-za,zm=(z0+z1)/2;bx(x-.24,x+.24,y+.34,y+.46,z0,z1,f.sitz);const xr=x-r*.27;bx(xr-.06,xr+.06,y+.42,y+1.06,z0,zm-.02,f.sitz);bx(xr-.06,xr+.06,y+.42,y+1.06,zm+.02,z1,f.sitz);for(const c of [(z0+zm)/2,(zm+z1)/2])bx(xr-.055,xr+.055,y+1.05,y+1.2,c-.12,c+.12,f.kopf);bx(x-.2,x+.2,y,y+.34,zm-.05,zm+.05,sr(0x2b2d30));bx(x-.22,x+.16,y+.6,y+.64,z0,z0+.05,f.holz);bx(x-.22,x+.16,y+.6,y+.64,z1-.05,z1,f.holz);sitz.push([x,y,s*(W-.38),r]);}};
 const saal=(x0,x1,y,g)=>{const n=Math.floor((x1-x0-.2)/.92);const d=(x1-x0)/Math.max(1,n);for(let i=0;i<n;i++)reihe(x0+d*(i+.5),y,(i>>1)%2?-1:1,g);};
 const licht=(x0,x1,y)=>{for(const z of [-.62,.62])q([[x0,y-.012,z-.07],[x1,y-.012,z-.07],[x1,y-.012,z+.07],[x0,y-.012,z+.07]],[0,-1,0],LI);};
 const ablage=(x0,x1,y)=>{for(const s of [1,-1])bx(x0,x1,y,y+.03,s>0?W-.36:-W,s>0?W:-W+.36,mul(f.wand,.8));};
 const stirn=(x,n,yb,yc,zu)=>{const w=(z0,z1,u,v,k)=>q([[x,u,z0],[x,u,z1],[x,v,z1],[x,v,z0]],[n,0,0],k),o=.46,yo=yb+1.98;w(-W,-o,yb,yc,mul(f.wand,.82));w(o,W,yb,yc,mul(f.wand,.82));w(-o,o,Math.min(yo,yc-.02),yc,mul(f.wand,.82));if(zu){w(-o,o,yb,yo,mul(f.holz,.8));w(-.2,.2,yb+1.0,yo-.2,sr(0x2b2d30));}else{for(const s of [1,-1])q([[x,yb,s*o],[x-n*.25,yb,s*o],[x-n*.25,yo,s*o],[x,yo,s*o]],[0,0,-s],sr(0x2b2d30));decke(Math.min(x,x-n*.25),Math.max(x,x-n*.25),yo,-o,o,sr(0x2b2d30));boden(Math.min(x,x-n*.25),Math.max(x,x-n*.25),yb+.004,-o,o,sr(0x2b2d30));}};
 if(!re){boden(xa,xe,T.yf,-W,W,f.bod);boden(xa,xe,T.yf+.004,-.3,.3,mul(f.bod,1.25));decke(xa,xe,T.yc,-W,W,mul(f.wand,.8));licht(xa+.4,xe-.3,T.yc);
  let x=xa;for(const [a,c] of T.d.concat([[xe,xe]])){wand(x,a,T.yf,T.y0,T.yt,T.yc);if(a-x>1.4){saal(x+(x===xa?.35:.25),a-.25,T.yf,.32);ablage(x+.3,a-.3,T.yt+.14);}if(c>a)tuer(a,c,T.yf,T.yc);x=c;}
  stirn(xa,1,T.yf,T.yc,false);stirn(xe,-1,T.yf,T.yc,cab);
  const fr=[];for(const [a,c] of T.d)fr.push([a-.35,c+.35]);return {geo:b.build(),H,xa,xe,sitz,yc:T.yc,anzeige:T.yc-.2,kat:()=>({y:T.yf,o:0}),gang:x=>x<xa+.3||x>xe-.3?.3:fr.some(r=>x>r[0]&&x<r[1])?W-.3:.2};}
 // çift katlı: alt kat |x|<X1, basamak X1…X2, uçlarda ara kat (1,28 m); üst kat |x|<X3
 const M=1.28,U=2.5,X1=7.75,X2=8.9,X3=7.0,XA=xa,XE=xe,yU=4.32;
 boden(-X1,X1,T.yf,-W,W,f.bod);boden(-X1,X1,T.yf+.004,-.3,.3,mul(f.bod,1.25));decke(-X3,X3,T.yc,-W,W,mul(f.wand,.8));licht(-X3+.2,X3-.2,T.yc);boden(-X3,X3,U,-W,W,f.bod);boden(-X3,X3,U+.004,-.3,.3,mul(f.bod,1.25));
 decke(XA,XE,yU,-.95,.95,mul(f.wand,.8));for(const s of [1,-1])q([[XA,3.62,s*W],[XE,3.62,s*W],[XE,yU,s*.95],[XA,yU,s*.95]],[0,-.5,-s],mul(f.wand,.86));licht(XA+.3,XE-.3,yU);
 {let x=-X1;for(const [a,c] of T.d.concat([[X1,X1]])){wand(x,Math.min(a,X1),T.yf,T.y0,T.yt,T.yc);if(a-x>1.4)saal(x+.25,a-.3,T.yf,.32);if(c>a&&a<X1)tuer(a,c,T.yf,T.yc);x=c;}}
 wand(-X3,X3,U,2.76,3.46,3.62);saal(-X3+.5,X3-.5,U,.32);
 for(const e of [-1,1]){const E=e<0?XA:XE,A=Math.min(e*X2,E),C=Math.max(e*X2,E);if(C-A>.6){boden(A,C,M,-W,W,f.bod);wand(A,C,M,2.7,3.46,3.62);if(C-A>2)saal(A+.4,C-.4,M,.32);}
  stirn(E,-e,M,yU-.02,cab&&e>0);
  const st=(xo,yo,xu,yu,z0,z1)=>{const n=7;for(let i=0;i<n;i++){const x0=xu+(xo-xu)*i/n,x1=xu+(xo-xu)*(i+1)/n,y1=yu+(yo-yu)*(i+1)/n,y0=yu+(yo-yu)*i/n;boden(Math.min(x0,x1),Math.max(x0,x1),y1,z0,z1,mul(f.bod,1.2));q([[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0]],[-Math.sign(xo-xu),0,0],KU);}};
  st(e*X2,M,e*X1,T.yf,-W,-.06);st(e*X3,U,e*X2,M,.06,W);   // z<0 aşağı, z>0 yukarı
  const a=Math.min(e*X3,e*X2),c=Math.max(e*X3,e*X2);wand(a,c,2.5,2.76,3.46,3.62);for(const s of [1,-1])q([[a,.6,s*W],[c,.6,s*W],[c,2.5,s*W],[a,2.5,s*W]],[0,0,-s],mul(f.wand,.9));bx(a,c,.66,2.5,-.05,.05,mul(f.wand,.75));bx(a,c,3.36,3.4,-.03,.03,KU);
  q([[e*X3,T.yc,-W],[e*X3,T.yc,W],[e*X3,U,W],[e*X3,U,-W]],[e,0,0],f.holz);bx(e*X3-.03,e*X3+.03,U,U+.95,-W,0,mul(f.wand,.8));
  q([[e*X1,T.yf,.05],[e*X1,T.yf,W],[e*X1,T.yc,W],[e*X1,T.yc,.05]],[-e,0,0],f.holz);}
 const t=(v,a,b)=>Math.max(0,Math.min(1,(v-a)/(b-a)));
 return {geo:b.build(),H,xa,xe,sitz,yc:yU,anzeige:null,kat:(x,z,o)=>{const r=Math.abs(x);if(r>=X2)return {y:M,o:z>0?1:0};if(o)return {y:U+(M-U)*t(r,X3,X2),o:1};return {y:T.yf+(M-T.yf)*t(r,X1,X2),o:0};},
  gang:(x,o)=>{const r=Math.abs(x);if(x<xa+.3||x>xe-.3)return .3;if(r>X3&&r<X2+.45)return W-.25;if(!o&&T.d.some(d=>x>d[0]-.35&&x<d[1]+.35))return W-.3;return .2;},seite:(x,o)=>{const r=Math.abs(x);return r>X3&&r<X2?(o?[.3,W-.25]:[-W+.25,-.3]):null;}};}
// yakındaki duran tren: kapı boşluklu gövde + ayrı kanatlar (aKay: kayma yönü; fernbahn.js gölgelendiricide açar)
const YK={kx:[1.12,2.78,1.46,PW],re:[.62,2.5,1.41,KU],rk:[1.05,2.86,1.51,K.yel],rx:[1.05,2.86,1.51,GA]};
function offen(k){const art=k.slice(0,2),cab=k[2]==='U',y=YK[art];HO={d:KAPI[k],a:y[0],b:y[1]+.11};try{return art==='kx'?kx(cab):art==='re'?dosto(cab):et(cab,art==='rx'?REGIOX:REGIO);}finally{HO=null;}}
function kanat(k){const b=new B(),[yf,yt,W,c]=YK[k.slice(0,2)],kay=[],n=()=>b.g[0].P.length/3+b.g[1].P.length/3;const Y=[[],[]];
 for(const s of [1,-1])for(const [a,e] of KAPI[k]){const m=(a+e)/2;for(const [p,q,d] of [[a,m-.01,-1],[m+.01,e,1]]){const v0=b.g[0].P.length/3,v1=b.g[1].P.length/3,Q=(x0,x1,y0,y1,col,mt,z,i)=>b.quad(mt,[[x0,y0,s*(W+z)],[x1,y0,s*(W+z)],[x1,y1,s*(W+z)],[x0,y1,s*(W+z)]],[0,0,i?-s:s],col);
   Q(p,q,yf,yt+.11,c,0,.03);Q(p+.1,q-.1,yf+.45,yt-.02,K.dk,1,.036);Q(p,q,yf,yt+.11,c,0,-.01,true);Q(p+.1,q-.1,yf+.45,yt-.02,K.dk,1,-.016,true);const xe=d<0?q:p;b.quad(0,[[xe,yf,s*(W-.01)],[xe,yf,s*(W+.03)],[xe,yt+.11,s*(W+.03)],[xe,yt+.11,s*(W-.01)]],[-d,0,0],K.blk);
   for(let i=v0;i<b.g[0].P.length/3;i++)Y[0].push(d*(e-a)/2);for(let i=v1;i<b.g[1].P.length/3;i++)Y[1].push(d*(e-a)/2);}}
 const g=b.build();g.setAttribute('aKay',new THREE.Float32BufferAttribute(Y[0].concat(Y[1]),1));return g;}
const body0=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.38,metalness:.12}),glas=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.08,metalness:.55,emissive:0x000000});
const lamp=new THREE.MeshBasicMaterial({vertexColors:true});   // far, stop, hat göstergesi: kendinden ışıklı
return{dt8,etKopf:()=>et(true),etMitte:()=>et(false),regioKopf:()=>et(true,REGIO),regioMitte:()=>et(false,REGIO),rxKopf:()=>et(true,REGIOX),rxMitte:()=>et(false,REGIOX),offen,kanat,kx,dosto,innen,KAPI,mats:[body0,glas,lamp],glas,ET:{kopf:19.256,mitte:14.894},gece(k){glas.emissive.setRGB(.035+.2*k,.042+.16*k,.05+.08*k);}};})();
