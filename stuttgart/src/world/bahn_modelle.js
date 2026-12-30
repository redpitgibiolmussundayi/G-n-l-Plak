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
function body(b,prof,xa,xb,D,frontCol){const n=prof.length,nr=prof.map((p,i)=>{const a=prof[Math.max(0,i-1)],c=prof[Math.min(n-1,i+1)],dz=c[0]-a[0],dy=c[1]-a[1],l=Math.hypot(dz,dy)||1;return [dy/l,-dz/l];});
 for(const s of [1,-1])for(let i=0;i<n-1;i++){const p=prof[i],q=prof[i+1];b.quad(0,[[xa,p[1],s*p[0]],[xb,p[1],s*p[0]],[xb,q[1],s*q[0]],[xa,q[1],s*q[0]]],[[0,nr[i][1],s*nr[i][0]],[0,nr[i][1],s*nr[i][0]],[0,nr[i+1][1],s*nr[i+1][0]],[0,nr[i+1][1],s*nr[i+1][0]]],p[2]);}
 b.quad(0,[[xa,prof[0][1],-prof[0][0]],[xb,prof[0][1],-prof[0][0]],[xb,prof[0][1],prof[0][0]],[xa,prof[0][1],prof[0][0]]],[0,-1,0],K.dk);
 const cap=x=>{for(let i=0;i<n-1;i++){const p=prof[i],q=prof[i+1];b.quad(0,[[x,p[1],-p[0]],[x,p[1],p[0]],[x,q[1],q[0]],[x,q[1],-q[0]]],[Math.sign(x)||1,0,0],K.blk);}};cap(xa);if(!D){cap(xb);return;}
 const F=18,pt=(p,j)=>{const f=(j/F-.5)*Math.PI,s=Math.sin(f),c=Math.max(0,Math.cos(f)),e=.62;return [xb+D(p[1])*Math.pow(c,e),p[1],p[0]*Math.sign(s)*Math.pow(Math.abs(s),e)];};
 // ince satırlar
 const rows=[];for(let i=0;i<n-1;i++){const p=prof[i],q=prof[i+1],m=Math.max(1,Math.round((q[1]-p[1])/.14));for(let k=0;k<m;k++)rows.push([p[0]+(q[0]-p[0])*k/m,p[1]+(q[1]-p[1])*k/m,p[2]]);}rows.push(prof[n-1]);
 const gr=rows.map(r=>{const a=[];for(let j=0;j<=F;j++)a.push(pt(r,j));return a;}),no=(i,j)=>{const a=gr[Math.max(0,i-1)][j],c=gr[Math.min(rows.length-1,i+1)][j],d=gr[i][Math.max(0,j-1)],e=gr[i][Math.min(F,j+1)],u=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],v=[e[0]-d[0],e[1]-d[1],e[2]-d[2]];let w=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];const l=Math.hypot(...w)||1;w=w.map(t=>t/l);return w[0]<-.001||(Math.abs(w[0])<.001&&w[2]*gr[i][j][2]<0)?w.map(t=>-t):w;};
 for(let i=0;i<rows.length-1;i++)for(let j=0;j<F;j++){const y=(rows[i][1]+rows[i+1][1])/2,z=(gr[i][j][2]+gr[i][j+1][2])/2,r=frontCol(y,z,rows[i][2]);b.quad(r.m||0,[gr[i][j],gr[i][j+1],gr[i+1][j+1],gr[i+1][j]],[no(i,j),no(i,j+1),no(i+1,j+1),no(i+1,j)],r.c||r);}
 return (y,z)=>{const p=prof.reduce((a,q)=>Math.abs(q[1]-y)<Math.abs(a[1]-y)?q:a),s=Math.min(1,Math.abs(z)/p[0]),t=Math.pow(s,1/.62);return xb+D(y)*Math.pow(Math.sqrt(Math.max(0,1-t*t)),.62);};}
// yan yüz: kapılar + pencereler
function side(b,o){const {W,xa,xb,doors,y0,yf,yt,col,dcol,pil}=o;for(const s of [1,-1]){const Q=(x0,x1,a,c,k,m,e)=>b.quad(m||0,[[x0,a,s*(W+e)],[x1,a,s*(W+e)],[x1,c,s*(W+e)],[x0,c,s*(W+e)]],[0,0,s],k);
  let x=xa;for(const d of doors.concat([[xb,xb]])){if(d[0]-x>.3){Q(x,d[0],y0-.06,yt+.06,K.blk,0,.004);const L=d[0]-x-.16,n=Math.max(1,Math.round(L/pil)),w=L/n;for(let i=0;i<n;i++){Q(x+.08+i*w+.035,x+.08+(i+1)*w-.035,y0,yt,K.dk,1,.008);if(w>1)Q(x+.08+i*w+.035,x+.08+(i+1)*w-.035,yt-.36,yt-.33,K.blk,0,.012);}}x=d[1];}
  for(const [a,c] of doors){Q(a-.05,c+.05,yf-.05,yt+.16,K.blk,0,.005);const m=(a+c)/2;for(const [p,q] of [[a,m-.012],[m+.012,c]]){Q(p,q,yf,yt+.11,dcol,0,.02);Q(p+.1,q-.1,y0-.35,yt,K.dk,1,.026);}Q(a+.1,c-.1,yf-.12,yf-.05,K.steel,0,.03);Q(c+.1,c+.19,yf+.95,yf+1.1,K.amb,2,.02);}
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
/* yolcu vagonu 26,4 m ve lokomotif 18,9 m (beyaz + kırmızı kuşak / kırmızı). ANNAHME: biçim sade; logo yok */
function wagen(){const b=new B(),W=1.41,H=13.2,p=[[1.2,.5,K.dk],[1.34,.72,K.lg],[1.41,1.0,K.wh],[1.41,1.55,K.wh],[1.41,3.05,K.wh],[1.3,3.45,K.lg],[1.0,3.75,K.gr],[.6,3.95,K.gr],[0,4.05,K.gr]];body(b,p,-H+.2,H-.2,null);
 side(b,{W,xa:-H+.4,xb:H-.4,doors:[[-H+.9,-H+1.8],[H-1.8,H-.9]],y0:1.9,yf:1.15,yt:2.8,dcol:K.wh,pil:1.75});for(const s of [1,-1])b.quad(0,[[-H+.25,1.2,s*(W+.013)],[H-.25,1.2,s*(W+.013)],[H-.25,1.46,s*(W+.013)],[-H+.25,1.46,s*(W+.013)]],[0,0,s],K.red);
 for(const x of [-9.5,9.5])bogie(b,x,.46,2.5);b.box(-5.5,5.5,.35,.72,-1.1,1.1,K.dk);for(const s of [1,-1]){b.box(s*(H-.2)-.2,s*(H-.2)+.2,.9,3.3,-.75,.75,K.blk);}b.box(-8,-5,4.0,4.2,-.8,.8,K.lg);b.box(5,8,4.0,4.2,-.8,.8,K.lg);return b.build();}
function lok(){const b=new B(),W=1.48,H=9.45,p=[[1.25,.5,K.dk],[1.42,.75,K.lg],[1.48,1.0,K.red],[1.48,2.0,K.red],[1.48,3.0,K.red],[1.36,3.4,K.red],[1.0,3.72,K.gr],[0,3.85,K.gr]];const D=y=>y<1.9?.85:Math.max(.15,.85-(y-1.9)*.36),fx=body(b,p,-H+.35,H-1.05,D,(y,z,c)=>y>2.05&&y<3.05&&Math.abs(z)<1.3?K.blk:c);
 for(const s of [1,-1]){for(let i=0;i<4;i++)b.box(-6.2+i*2.6,-4.2+i*2.6,2.35,2.95,s*W-.015,s*W+.015,K.dk);b.box(6.3,7.2,1.05,2.95,s*W-.02,s*W+.02,K.lg);const z=s*1.0,x=fx(1.45,.95);b.box(x-.15,x+.03,1.34,1.6,z-.2,z+.2,K.blk);b.box(x-.1,x+.05,1.4,1.54,z-.08,z+.08,K.lamp);}
 for(const x of [-5.2,5.2])bogie(b,x,.6,2.6);b.box(-2.2,2.2,.4,.75,-1.15,1.15,K.dk);panto(b,-4.6,3.85,5.5);b.box(-1.5,4.6,3.8,4.0,-.7,.7,K.gr);b.box(-H+.3,-H+.5,.95,2.9,-1.1,1.1,K.blk);return b.build();}
const body0=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.38,metalness:.12}),glas=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.08,metalness:.55,emissive:0x000000});
const lamp=new THREE.MeshBasicMaterial({vertexColors:true});   // far, stop, hat göstergesi: kendinden ışıklı
return{dt8,etKopf:()=>et(true),etMitte:()=>et(false),regioKopf:()=>et(true,REGIO),regioMitte:()=>et(false,REGIO),wagen,lok,mats:[body0,glas,lamp],glas,ET:{kopf:19.256,mitte:14.894},gece(k){glas.emissive.setRGB(.035+.2*k,.042+.16*k,.05+.08*k);}};})();
