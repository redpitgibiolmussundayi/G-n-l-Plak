/* Baden-Württemberg akışı — arka plan işçisi (Web Worker). İstenen 409,6 m'lik karoyu o anda internetten kurar.
   Kaynaklar (hepsi açık, tarayıcıdan doğrudan): basemap.de Web Vektor (bina tabanı+yükseklik+tür, yol, orman, su; © basemap.de / BKG | © GeoBasis-DE, CC BY 4.0),
   LGL DOP20 WMS (hava fotoğrafı; dl-de/by-2-0), Mapterhorn (DGM1 yükseklik karoları; © Mapterhorn, LGL). Çıktı biçimi ext_world'ün "dis" karolarıyla aynı.
   GERÇEK: taban, yükseklik, tür, yol, arazi, çatı/ağaç rengi. ANNAHME: çatı biçimi (beşik/kırma/düz; türe ve tabana göre), kaldırım 2 m, etiketsiz yol genişliği. */
'use strict';
const OX=513300,OY=5402775,H0=245.6,CS=409.6,PI=Math.PI;
/* ---------- UTM 32 ↔ enlem/boylam ---------- */
const a_=6378137,f_=1/298.257222101,k0=.9996,e2=f_*(2-f_),ep=e2/(1-e2);
function utm(lon,lat){const p=lat*PI/180,l=(lon-9)*PI/180,s=Math.sin(p),c=Math.cos(p),t=s/c,N=a_/Math.sqrt(1-e2*s*s),T=t*t,C=ep*c*c,A=l*c,M=a_*((1-e2/4-3*e2*e2/64-5*e2**3/256)*p-(3*e2/8+3*e2*e2/32+45*e2**3/1024)*Math.sin(2*p)+(15*e2*e2/256+45*e2**3/1024)*Math.sin(4*p)-(35*e2**3/3072)*Math.sin(6*p));
 return [k0*N*(A+(1-T+C)*A**3/6+(5-18*T+T*T+72*C-58*ep)*A**5/120)+500000-OX,k0*(M+N*t*(A*A/2+(5-T+9*C+4*C*C)*A**4/24+(61-58*T+T*T+600*C-330*ep)*A**6/720))-OY];}
function geo(x,y){let lon=9+(x+OX-500000)/73000,lat=(y+OY)/111200;for(let i=0;i<6;i++){const q=utm(lon,lat),m=Math.cos(lat*PI/180);lat+=(y-q[1])/111200;lon+=(x-q[0])/(111320*m);}return [lon,lat];}
const merc=(lon,lat,z)=>{const k=2**z;return [(lon+180)/360*k,(1-Math.asinh(Math.tan(lat*PI/180))/PI)/2*k];},merci=(x,y,z)=>{const k=2**z;return [x/k*360-180,Math.atan(Math.sinh(PI*(1-2*y/k)))*180/PI];};
/* ---------- ağ + önbellek ---------- */
const LRU=(n)=>{const m=new Map();return (k,f)=>{let v=m.get(k);if(v){m.delete(k);m.set(k,v);return v;}v=f();m.set(k,v);v.catch(()=>m.delete(k));while(m.size>n)m.delete(m.keys().next().value);return v;};};
async function hol(u){let e;for(let i=0;i<4;i++){try{const r=await fetch(u);if(r.ok)return r;if(r.status===404||r.status===204)return null;e=r.status;}catch(x){e=x;}await new Promise(r=>setTimeout(r,400*(i+1)*(i+1)));}throw e;}
/* ---------- MVT ---------- */
const WILL=new Set(['Gebaeudeflaeche','Verkehrslinie','Verkehrsflaeche','Vegetationsflaeche','Siedlungsflaeche','Gewaesserflaeche']),TD=new TextDecoder();
function mvt(u8){let p=0;const V=()=>{let r=0,s=1,b;do{b=u8[p++];r+=(b&127)*s;s*=128;}while(b>127);return r;},dv=new DataView(u8.buffer,u8.byteOffset),out={};let ort='';
 const lay=end=>{const L={n:'',F:[],K:[],W:[],e:4096},fe=[];while(p<end){const t=V(),f=t>>3;if((t&7)===2){const l=V(),q=p+l;if(f===1)L.n=TD.decode(u8.subarray(p,q));else if(f===2)fe.push([p,q]);else if(f===3)L.K.push(TD.decode(u8.subarray(p,q)));else if(f===4){let w=null;const s=p;while(p<q){const u=V(),g=u>>3,y=u&7;if(g===1){const n=V();w=TD.decode(u8.subarray(p,p+n));p+=n;}else if(y===1){w=dv.getFloat64(p,true);p+=8;}else if(y===5){w=dv.getFloat32(p,true);p+=4;}else{const n=V();w=g===6?(n%2?-(n+1)/2:n/2):n;}}L.W.push(w);}p=q;}else{const v=V();if(f===5)L.e=v;}}
  if(WILL.has(L.n))for(const [s,q] of fe){p=s;const o={t:0,p:{},g:[]};let G=null;while(p<q){const t=V(),f=t>>3;if((t&7)===2){const l=V(),r=p+l;if(f===2){while(p<r){const k=V(),w=V();o.p[L.K[k]]=L.W[w];}}else if(f===4)G=[p,r];p=r;}else{const v=V();if(f===3)o.t=v;}}
   if(G){p=G[0];let x=0,y=0,cur=null;while(p<G[1]){const c=V(),id=c&7,n=c>>3;if(id===7)continue;for(let i=0;i<n;i++){let dx=V(),dy=V();x+=dx&1?-(dx+1)/2:dx/2;y+=dy&1?-(dy+1)/2:dy/2;if(id===1)o.g.push(cur=[]);cur.push(x,y);}}}L.F.push(o);}
  if(L.n==='Adresse'){const z=new Map(),ok=L.K.indexOf('ort');for(let i=0;i<fe.length;i+=7){p=fe[i][0];while(p<fe[i][1]){const t=V();if((t&7)===2){const l=V(),q=p+l;if(t>>3===2)while(p<q){const k=V(),w=V();if(k===ok)z.set(w,(z.get(w)||0)+1);}p=q;}else V();}}let b=0;for(const [k,n] of z)if(n>b){b=n;ort=L.W[k];}}
  p=end;if(WILL.has(L.n))out[L.n]=L;};
 while(p<u8.length){const t=V();if(t>>3===3&&(t&7)===2){const l=V();lay(p+l);}else if((t&7)===2)p+=V();else V();}Object.defineProperty(out,'ort',{value:ort});return out;}
const TK=LRU(26),HK=LRU(14),HG=LRU(9);
const kachel=(x,y)=>TK(x+'/'+y,async()=>{const r=await hol('https://sgx.geodatenzentrum.de/gdz_basemapde_vektor/tiles/v2/bm_web_de_3857/15/'+x+'/'+y+'.pbf');if(!r)return {};const d=mvt(new Uint8Array(await r.arrayBuffer()));
 // karo içi konum → yerel metre (köşelerden çift doğrusal; 800 m'de hata < 1 cm)
 const Q=[[0,0],[1,0],[0,1],[1,1]].map(([a,b])=>utm(...merci(x+a,y+b,15)));for(const n in d){const E=d[n].e;for(const f of d[n].F)for(const g of f.g)for(let i=0;i<g.length;i+=2){const u=g[i]/E,v=g[i+1]/E;if(n==='Gebaeudeflaeche'&&i===0)f.in=(u>=0&&u<1&&v>=0&&v<1);g[i]=(Q[0][0]*(1-u)+Q[1][0]*u)*(1-v)+(Q[2][0]*(1-u)+Q[3][0]*u)*v;g[i+1]=(Q[0][1]*(1-u)+Q[1][1]*u)*(1-v)+(Q[2][1]*(1-u)+Q[3][1]*u)*v;}}
 d.Q=Q;d.xy=[x,y];return d;});
const hoeh=(z,x,y,K)=>K(z+'/'+x+'/'+y,async()=>{const r=await hol('https://tiles.mapterhorn.com/'+z+'/'+x+'/'+y+'.webp');if(!r)return null;const b=await createImageBitmap(await r.blob(),{colorSpaceConversion:'none',premultiplyAlpha:'none'}),c=new OffscreenCanvas(b.width,b.height),g=c.getContext('2d',{willReadFrequently:true});g.drawImage(b,0,0);const d=g.getImageData(0,0,b.width,b.height).data,n=b.width,h=new Float32Array(n*n);for(let i=0;i<n*n;i++)h[i]=d[i*4]*256+d[i*4+1]+d[i*4+2]/256-32768;return {h,n};});
// yerel dikdörtgen üstünde n×n yükseklik (satır 0 = kuzey)
async function raster(x0,x1,y0,y1,n,z,K){const q=[[x0,y1],[x1,y1],[x0,y0],[x1,y0]].map(p=>merc(...geo(...p),z)),T=new Map();for(let a=Math.floor(Math.min(q[0][0],q[2][0]));a<=Math.max(q[1][0],q[3][0]);a++)for(let b=Math.floor(Math.min(q[0][1],q[1][1]));b<=Math.max(q[2][1],q[3][1]);b++)T.set(a+'/'+b,null);
 await Promise.all([...T.keys()].map(async k=>{const [a,b]=k.split('/');T.set(k,await hoeh(z,a,b,K));}));const H=new Float32Array(n*n);
 const px=(gx,gy,N)=>{const tx=Math.floor(gx/N),ty=Math.floor(gy/N),t=T.get(tx+'/'+ty);return t?t.h[(gy-ty*N)*N+gx-tx*N]:NaN;};let N=512;for(const t of T.values())if(t)N=t.n;let son=H0;
 for(let r=0;r<n;r++)for(let c=0;c<n;c++){const u=c/(n-1),v=r/(n-1),X=((q[0][0]*(1-u)+q[1][0]*u)*(1-v)+(q[2][0]*(1-u)+q[3][0]*u)*v)*N-.5,Y=((q[0][1]*(1-u)+q[1][1]*u)*(1-v)+(q[2][1]*(1-u)+q[3][1]*u)*v)*N-.5,i=Math.floor(X),j=Math.floor(Y),a=X-i,b=Y-j;let h=(px(i,j,N)*(1-a)+px(i+1,j,N)*a)*(1-b)+(px(i,j+1,N)*(1-a)+px(i+1,j+1,N)*a)*b;if(!(h===h)){h=px(Math.round(X),Math.round(Y),N);if(!(h===h))h=son;}son=h;H[r*n+c]=h-H0;}return H;}
/* ---------- bina türü ---------- */
const KL=new Map();function tur(k){let t=KL.get(k);if(t!==undefined)return t;const w=r=>r.test(k);t=w(/Tiefgarage|Bunker|Keller/)?-1:w(/Überdach/)?9:w(/Kirche|Kapelle|Synagoge|Moschee|Gotteshaus/)?6:w(/Garage|Schuppen|Garten|Toilette|Umformer|Kiosk|Wochenend/)?7:w(/Scheune|Stall|Treibhaus|Landwirt|Forstwirt|Gewächs/)?8:w(/^Wohnhaus|Wohnheim|Senioren|^Wohn- und Wirtsch/)?1:w(/Wohn-|Geschäft|Hotel|Gast|Handel|Laden|Kaufhaus|Messe|Vergnüg/)?2:w(/Büro|Verwaltung|Rathaus|Gericht|Post|Polizei|Bank|Botschaft/)?3:w(/Betrieb|Werkstatt|Vorrat|Fabrik|Industrie|Produktion|Lager|Energie|Klär|Kraft|Wasser|Park|Tank|Umspann|Wirtschaftsgeb|Empfang|Spedition/)?4:w(/Schule|Kinder|Hochschul|Kranken|Museum|Theater|Bibliothek|Sport|Halle|hallen|bad|Gemeinde|Forschung|Veranstalt|Feuerwehr|Schloss|Kultur/)?5:0;KL.set(k,t);return t;}
const hash=(x,y)=>{const s=Math.sin(x*12.9898+y*78.233)*43758.5453;return s-Math.floor(s);};
const fl=p=>{let a=0;for(let i=0,n=p.length;i<n;i++){const q=p[(i+1)%n];a+=p[i][0]*q[1]-q[0]*p[i][1];}return a/2;};
function glatt(g){let p=[];for(let i=0;i<g.length;i+=2)p.push([g[i],g[i+1]]);if(p.length>1&&Math.hypot(p[0][0]-p[p.length-1][0],p[0][1]-p[p.length-1][1])<.05)p.pop();
 for(let ch=true;ch&&p.length>3;){ch=false;for(let i=0;i<p.length;i++){const a=p[(i+p.length-1)%p.length],b=p[i],c=p[(i+1)%p.length],l=Math.hypot(c[0]-a[0],c[1]-a[1]),d=l<.01?0:Math.abs((c[0]-a[0])*(a[1]-b[1])-(a[0]-b[0])*(c[1]-a[1]))/l;if(d<.32||Math.hypot(b[0]-a[0],b[1]-a[1])<.25){p.splice(i,1);ch=true;break;}}}
 if(fl(p)<0)p.reverse();return p;}
// dik açılı taban → dikdörtgenler (içbükey köşeden kesilir)
function teile(p,t){if(p.length===4||t>5||p.length>14)return p.length===4?[p]:null;const n=p.length;let be=null;
 for(let i=0;i<n;i++){const a=p[(i+n-1)%n],b=p[i],c=p[(i+1)%n],cr=(b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]);if(cr>=-.2)continue;
  for(const [dx,dy,yon] of [[b[0]-a[0],b[1]-a[1],1],[b[0]-c[0],b[1]-c[1],-1]]){const l=Math.hypot(dx,dy),ux=dx/l,uy=dy/l;let bt=1e9,bk=-1,bp=null;for(let k=0;k<n;k++){const k2=(k+1)%n;if(k===i||k2===i)continue;const q=p[k],r=p[k2],ex=r[0]-q[0],ey=r[1]-q[1],D=ux*ey-uy*ex;if(Math.abs(D)<1e-6)continue;const s=((q[0]-b[0])*ey-(q[1]-b[1])*ex)/D,w=((q[0]-b[0])*uy-(q[1]-b[1])*ux)/D;if(s>.05&&w>=-.01&&w<=1.01&&s<bt){bt=s;bk=k;bp=[b[0]+ux*s,b[1]+uy*s];}}
   if(bk>=0&&(!be||bt<be.t))be={t:bt,i,k:bk,q:bp};}}
 if(!be)return null;const A=[],B=[];for(let m=be.i;;m=(m+1)%n){A.push(p[m]);if(m===be.k)break;}A.push(be.q);for(let m=(be.k+1)%n;;m=(m+1)%n){B.push(p[m]);if(m===be.i)break;}B.unshift(be.q);
 const out=[];for(const q of [A,B]){const g=glatt(q.flat());if(g.length<3||Math.abs(fl(g))<2)continue;const r=teile(g,t+1);if(!r)return null;out.push(...r);}return out;}
const rechtw=p=>{const n=p.length;let L=0,w=0;for(let i=0;i<n;i++){const a=p[i],b=p[(i+1)%n],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l>L){L=l;w=Math.atan2(b[1]-a[1],b[0]-a[0]);}}for(let i=0;i<n;i++){const a=p[i],b=p[(i+1)%n],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<.8)continue;let d=Math.atan2(b[1]-a[1],b[0]-a[0])-w;d=Math.abs(((d%(PI/2))+PI/2)%(PI/2));if(Math.min(d,PI/2-d)>.16)return false;}return true;};
// bir parçanın çatısı → {V,F} (metre, z tabandan)
function dach(p,h,art){const V=[],F=[],v=(x,y,z)=>{V.push(x,y,z);return V.length/3-1;};if(!art||p.length!==4){F.push(p.map(q=>v(q[0],q[1],h)));return {V,F};}
 const L=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),s=L(p[0],p[1])+L(p[2],p[3])>=L(p[1],p[2])+L(p[3],p[0])?0:1,P=i=>p[(i+s)%4],br=(L(P(1),P(2))+L(P(3),P(0)))/2,la=(L(P(0),P(1))+L(P(2),P(3)))/2,st=Math.min(br/2*art.t,h*.52,art.hoch||7.5),e=h-st,m=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
 const m0=m(P(3),P(0),.5),m1=m(P(1),P(2),.5),w=art.walm?Math.min(.5,br*.48/la):0,r0=m(m0,m1,w),r1=m(m0,m1,1-w),a=[0,1,2,3].map(i=>v(P(i)[0],P(i)[1],e)),g0=v(r0[0],r0[1],h),g1=w>.49?g0:v(r1[0],r1[1],h);
 if(g0===g1)F.push([a[0],a[1],g0],[a[1],a[2],g0],[a[2],a[3],g0],[a[3],a[0],g0]);else{F.push([a[0],a[1],g1,g0],[a[2],a[3],g0,g1]);if(w)F.push([a[1],a[2],g1],[a[3],a[0],g0]);}return {V,F};}
/* ---------- uzaklık alanı (Felzenszwalb) ---------- */
function edt(m,W,H){const I=1e9,f=new Float32Array(Math.max(W,H)),d=new Float32Array(Math.max(W,H)),v=new Int32Array(Math.max(W,H)),z=new Float32Array(Math.max(W,H)+1),G=new Float32Array(W*H);for(let i=0;i<W*H;i++)G[i]=m[i];
 const E=n=>{let k=0;v[0]=0;z[0]=-I;z[1]=I;for(let q=1;q<n;q++){let s;do{const r=v[k];s=(f[q]+q*q-f[r]-r*r)/(2*q-2*r);}while(s<=z[k]&&--k>-1);k++;v[k]=q;z[k]=s;z[k+1]=I;}k=0;for(let q=0;q<n;q++){while(z[k+1]<q)k++;const r=v[k];d[q]=(q-r)*(q-r)+f[r];}};
 for(let x=0;x<W;x++){for(let y=0;y<H;y++)f[y]=G[y*W+x];E(H);for(let y=0;y<H;y++)G[y*W+x]=d[y];}for(let y=0;y<H;y++){for(let x=0;x<W;x++)f[x]=G[y*W+x];E(W);for(let x=0;x<W;x++)G[y*W+x]=d[x];}return G;}
const BREIT={Bundesautobahn:11.5,Bundesstraße:7.6,'Landesstraße, Staatsstraße':7,Kreisstraße:6.5};
const ymt=k=>/autobahn|straße/i.test(k);
const WM=/holz|Gehölz|Wald/;
/* ---------- köprüler: ebene ≥ 1 yol ve raylar; uçlardaki gerçek arazi yüksekliği arasında düz tabla (ara kot ANNAHME) ---------- */
async function zAn(x,y){const q=merc(...geo(x,y),14),t=await hoeh(14,Math.floor(q[0]),Math.floor(q[1]),HK);if(!t)return null;const N=t.n,c=Math.min(N-1,(q[0]%1)*N|0),r=Math.min(N-1,(q[1]%1)*N|0);return t.h[r*N+c]-H0;}
function parca(t){if(t.br)return t.br;const o=[];if(t.Verkehrslinie)for(const f of t.Verkehrslinie.F){const e=f.p.ebene||0,k=f.p.klasse||'';if(e<1||k==='Gleis'||/fähr|Seilbahn/i.test(k))continue;const ray=/bahn$|^Eisen|Güter|S-Bahn/.test(k)&&!/auto/i.test(k),str=ymt(k);let b=+f.p.breite||0;const n=+f.p.anzahl||2;b=ray?(n>=2000?9:5):str?(b>=3&&b<=16?b:BREIT[k]||(n===1?3.8:5.6)):2.6;
  for(const g of f.g){// karo payını kes
   let cur=[];const ic=(x,y)=>{const q=merc(...geo(x,y),15);return Math.floor(q[0])===t.xy[0]&&Math.floor(q[1])===t.xy[1];};const bit=()=>{if(cur.length>1)o.push({f,p:cur,b,e,tip:ray?2:str?0:1,k});cur=[];};
   for(let i=0;i<g.length;i+=2){const a=[g[i],g[i+1]],in_=ic(...a);if(i){const q=[g[i-2],g[i-1]],qi=ic(...q);if(qi!==in_){let u=q,v=a;for(let s=0;s<14;s++){const m=[(u[0]+v[0])/2,(u[1]+v[1])/2];if(ic(...m)===qi)u=m;else v=m;}if(in_)cur=[u];else{cur.push(u);bit();}}}if(in_)cur.push(a);}bit();}}
 return t.br=o;}
async function bruecken(T,x0,x1,y0,y1){const out={top:[[],[],[]],edge:[],rails:[]},near=(a,b)=>Math.abs(a[0]-b[0])<1&&Math.abs(a[1]-b[1])<1,S=new Set(T),done=new Set();let al=T.flatMap(parca);
 const komsu=async q=>{const m=merc(...geo(q[0],q[1]),15),fx=m[0]%1,fy=m[1]%1;let ek=false;for(const [c,dx,dy] of [[fx<.003,-1,0],[fx>.997,1,0],[fy<.003,0,-1],[fy>.997,0,1]])if(c){const t=await kachel(Math.floor(m[0]+dx*.01),Math.floor(m[1]+dy*.01));if(!S.has(t)&&t.xy){S.add(t);al=al.concat(parca(t));ek=true;}}return ek;};
 for(const s0 of al.slice()){if(done.has(s0))continue;done.add(s0);const FS=[s0.f];let p=s0.p.slice();for(const yon of [0,1])for(let g=0;g<60;g++){const e=yon?p[0]:p[p.length-1];let n=null;const ara=()=>al.find(s=>!done.has(s)&&s.tip===s0.tip&&Math.abs(s.b-s0.b)<3&&(near(s.p[0],e)||near(s.p[s.p.length-1],e)));n=ara();if(!n&&await komsu(e))n=ara();if(!n)break;done.add(n);FS.push(n.f);const q=near(n.p[0],e)?n.p:n.p.slice().reverse();p=yon?q.slice(1).reverse().concat(p):p.concat(q.slice(1));}
  let L=0;const C=[0];for(let i=1;i<p.length;i++)C.push(L+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));if(L<5){for(const f of FS)f.duz=1;continue;}const at=s=>{let i=1;while(i<p.length-1&&C[i]<s)i++;const t=(s-C[i-1])/Math.max(.01,C[i]-C[i-1]);return [p[i-1][0]+(p[i][0]-p[i-1][0])*t,p[i-1][1]+(p[i][1]-p[i-1][1])*t];},mi=at(L/2);
  const A=at(-4),Z=at(L+4),za=Math.max(...await Promise.all([zAn(...A),zAn(...p[0])])),zb=Math.max(...await Promise.all([zAn(...Z),zAn(...p[p.length-1])])),n=Math.max(1,Math.ceil(L/8)),K=[];let boy=0;for(let i=0;i<=n;i++){const s=L*i/n,q=at(s),z=za+(zb-za)*i/n,g=await zAn(...q);boy=Math.max(boy,z-g);K.push([q[0],q[1],Math.max(z,Math.min(g,z+2.5))+.06]);}
  if(boy<1.8){for(const f of FS)f.duz=1;continue;}for(const f of FS)f.duz=0;   // altı boş değil: köprü değil (ör. tünel üstündeki tramvay), yere çizilir
  if(mi[0]<x0||mi[0]>=x1||mi[1]<y0||mi[1]>=y1)continue;
  const yan=s0.tip===0&&s0.b<11&&!/autobahn/i.test(s0.k)?1.7:s0.tip===0?.8:0,off=(i,d)=>{const a=K[Math.max(0,i-1)],b=K[Math.min(n,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return [K[i][0]+(b[1]-a[1])/l*d,K[i][1]-(b[0]-a[0])/l*d,K[i][2]];},rr=v=>Math.round(v*100)/100;
  const serit=(t,d0,d1)=>{const O=out.top[t];for(let i=0;i<n;i++){const a=off(i,d0),b=off(i,d1),c=off(i+1,d1),d=off(i+1,d0);for(const q of [a,b,c,a,c,d])O.push(rr(q[0]),rr(q[1]),rr(q[2]));}},h=s0.b/2;serit(s0.tip,-h,h);if(yan){serit(1,-h-yan,-h);serit(1,h,h+yan);}
  for(const d of [-h-yan,h+yan]){const R=[];for(let i=0;i<=n;i++)R.push(...off(d<0?n-i:i,d).map(rr));out.edge.push(R);out.rails.push(R);}}
 return out.edge.length?out:null;}
/* ---------- karo ---------- */
async function karo(i,j,px,tel){const x0=-1528.8+i*CS,x1=x0+CS,y1=1603.8-j*CS,y0=y1-CS,R=16,c0=[merc(...geo(x0-R,y1+R),15),merc(...geo(x1+R,y1+R),15),merc(...geo(x0-R,y0-R),15),merc(...geo(x1+R,y0-R),15)],ks=[];
 for(let a=Math.floor(Math.min(c0[0][0],c0[2][0]));a<=Math.max(c0[1][0],c0[3][0]);a++)for(let b=Math.floor(Math.min(c0[0][1],c0[1][1]));b<=Math.max(c0[2][1],c0[3][1]);b++)ks.push([a,b]);
 const wms='https://owsproxy.lgl-bw.de/owsproxy/ows/WMS_LGL-BW_ATKIS_DOP_20_C?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=IMAGES_DOP_20_RGB&STYLES=&CRS=EPSG:25832&BBOX='+[x0+OX,y0+OY,x1+OX,y1+OY].map(v=>v.toFixed(1)).join()+'&WIDTH='+px+'&HEIGHT='+px+'&FORMAT=image/jpeg';
 const [T,H,ph]=await Promise.all([Promise.all(ks.map(k=>kachel(...k))),raster(x0,x1,y0,y1,101,14,HK),hol(wms).then(r=>r.blob()).catch(()=>null)]);
 const a=new Int16Array(101*101);let hmin=1e9,hmax=-1e9;for(let k=0;k<a.length;k++){a[k]=Math.max(-32000,Math.min(32000,Math.round(H[k]*20)));hmin=Math.min(hmin,H[k]);hmax=Math.max(hmax,H[k]);}
 const hh=(x,y)=>{const u=Math.max(0,Math.min(99.999,(x-x0)/CS*100)),v=Math.max(0,Math.min(99.999,(y1-y)/CS*100)),c=u|0,r=v|0,p=u-c,q=v-r,k=r*101+c;return (H[k]*(1-p)+H[k+1]*p)*(1-q)+(H[k+101]*(1-p)+H[k+102]*p)*q;};
 // fotoğraf
 let fo=null;const fn=tel?384:512;if(ph){const b=await createImageBitmap(ph,{resizeWidth:fn,resizeHeight:fn,resizeQuality:'medium'}),c=new OffscreenCanvas(fn,fn),g=c.getContext('2d',{willReadFrequently:true});g.drawImage(b,0,0);fo=g.getImageData(0,0,fn,fn).data;b.close();}
 const farbe=(x,y)=>{if(!fo)return [110,100,92];const c=Math.max(1,Math.min(fn-2,(x-x0)/CS*fn|0)),r=Math.max(1,Math.min(fn-2,(y1-y)/CS*fn|0));let s=[0,0,0];for(let u=-1;u<2;u++)for(let v=-1;v<2;v++){const k=((r+u)*fn+c+v)*4;s[0]+=fo[k];s[1]+=fo[k+1];s[2]+=fo[k+2];}s=s.map(v=>v/9);if(s[0]>247&&s[1]>247&&s[2]>247){const q=hash(Math.round(x/9),Math.round(y/9));return q<.6?[150+q*40,92+q*30,70]:[104,100,98];}return s;};   // BW dışı (fotoğraf beyaz): uydurma çatı rengi
 const kopru=await bruecken(T,x0,x1,y0,y1);
 // ---- yüzey: yol / kaldırım / sınıf (kenar payı 8 m)
 const Q=tel?640:1024,M=20,S=Q+2*M,sc=Q/CS,cv=()=>{const c=new OffscreenCanvas(S,S),g=c.getContext('2d',{willReadFrequently:true});g.setTransform(sc,0,0,-sc,M-x0*sc,M+y1*sc);g.lineJoin=g.lineCap='round';return g;},gs=cv(),gw=cv(),gk=cv();
 const pfad=(g,f)=>{g.beginPath();for(const r of f.g){g.moveTo(r[0],r[1]);for(let k=2;k<r.length;k+=2)g.lineTo(r[k],r[k+1]);}};const grau=v=>'rgb('+v+','+v+','+v+')';
 gk.fillStyle=grau(250);gk.fillRect(x0-20,y0-20,CS+40,CS+40);const alle=(n,f)=>{for(const t of T)if(t[n])for(const o of t[n].F)f(o,o.p.klasse||'',o.p.ebene||0);};
 alle('Siedlungsflaeche',(o,k)=>{const v=/Industrie|Handel|Kraftwerk|Gewerbe/.test(k)?85:0;pfad(gs,o);gs.fillStyle='#0f0';if(/Wohn|gemischt|Regierung|Kultur|Bildung|Handel|Industrie/.test(k))gs.fill('evenodd');if(v){pfad(gk,o);gk.fillStyle=grau(v);gk.fill('evenodd');}});
 alle('Verkehrsflaeche',(o,k)=>{const v=/Park/.test(k)?85:/Fußg|Platz|Markt/.test(k)?170:/Bahn/.test(k)?1:0;if(v){pfad(gk,o);gk.fillStyle=grau(v);gk.fill('evenodd');}});
 const wald=cv();wald.fillStyle='#fff';alle('Vegetationsflaeche',(o,k)=>{if(WM.test(k)){pfad(wald,o);wald.fill('evenodd');}});
 const Wa=[];const wm=cv();wm.fillStyle='#fff';alle('Gewaesserflaeche',o=>{pfad(wm,o);wm.fill('evenodd');});
 const STR=[];alle('Verkehrslinie',(o,k,e)=>{if(e!==0&&!(e>0&&o.duz))return;if(/bahn$|^Eisen|Güter|Gleis|S-Bahn/.test(k)&&!/auto/i.test(k)){pfad(gk,o);gk.strokeStyle=grau(1);gk.lineWidth=(+o.p.anzahl>=2000?8:4.5);gk.stroke();return;}
  if(/fähr/i.test(k))return;if(ymt(k)){let b=+o.p.breite||0,n=+o.p.anzahl||2;b=b>=3&&b<=16&&b!==17?b:BREIT[k]||(n===1?3.8:5.6);STR.push([o,b,k]);return;}
  if(k==='Gleis')return;pfad(gk,o);gk.strokeStyle=grau(/Wirtschaft/.test(k)?85:170);gk.lineWidth=/Wirtschaft/.test(k)?3:1.9;gk.stroke();});
 // kaldırım yalnız yerleşimde: geniş çizgi ∩ yerleşim
 gw.strokeStyle='#fff';for(const [o,b,k] of STR){if(/autobahn/i.test(k))continue;pfad(gw,o);gw.lineWidth=b+4.4;gw.stroke();}gw.save();gw.setTransform(1,0,0,1,0,0);gw.globalCompositeOperation='destination-in';gw.drawImage(gs.canvas,0,0);gw.restore();
 const gr=cv();gr.strokeStyle='#fff';for(const [o,b] of STR){pfad(gr,o);gr.lineWidth=b;gr.stroke();}gw.save();gw.setTransform(1,0,0,1,0,0);gw.drawImage(gr.canvas,0,0);gw.restore();
 const sdf=g=>{const d=g.getImageData(0,0,S,S).data,N=S*S,o=new Float32Array(N),A=new Float32Array(N),I=new Float32Array(N);let n=0;for(let k=0;k<N;k++){const v=d[k*4+3]/255;if(v>.5)n++;if(v<=0){A[k]=1e9;I[k]=0;}else if(v>=1){A[k]=0;I[k]=1e9;}else{const q=.5-v;A[k]=q>0?q*q:0;I[k]=q<0?q*q:0;}}if(!n)return o.fill(-8);const X=edt(A,S,S),Y=edt(I,S,S);for(let k=0;k<N;k++)o[k]=(Math.sqrt(Y[k])-Math.sqrt(X[k]))/sc;return o;};
 const dr=sdf(gr),dw=sdf(gw),kd=gk.getImageData(0,0,S,S).data,sd=new Uint8Array(512*512*4),lerp=(D,X,Y)=>{const c=X|0,r=Y|0,u=X-c,v=Y-r,k=r*S+c;return (D[k]*(1-u)+D[k+1]*u)*(1-v)+(D[k+S]*(1-u)+D[k+S+1]*u)*v;};
 const wd=wm.getImageData(0,0,S,S).data,wl=wald.getImageData(0,0,S,S).data;
 for(let r=0;r<512;r++)for(let c=0;c<512;c++){const X=M+c*Q/511-.5,Y=M+r*Q/511-.5,k=(r*512+c)*4,q=((Y|0)*S+(X|0))*4;sd[k]=Math.max(0,Math.min(255,128+lerp(dr,X,Y)*31.75));sd[k+1]=Math.max(0,Math.min(255,128+lerp(dw,X,Y)*31.75));sd[k+2]=kd[q];sd[k+3]=255;}
 const an=(D,x,y)=>{const c=Math.round(M+(x-x0)*sc),r=Math.round(M+(y1-y)*sc);return c<0||r<0||c>=S||r>=S?0:D[(r*S+c)*4+3]>100;},wegR=(x,y)=>{const c=Math.round(M+(x-x0)*sc),r=Math.round(M+(y1-y)*sc);return c<0||r<0||c>=S||r>=S?-9:dr[r*S+c];};
 // ---- binalar
 const B=[],RC=[],bm=cv();bm.fillStyle='#fff';const roh=[],kir=[];for(const t of T)if(t.Gebaeudeflaeche)for(const o of t.Gebaeudeflaeche.F){const k=o.p.klasse||'',cl=/Unter/.test(o.p.lage||'')?-1:tur(k);if(cl<0||!o.g.length)continue;pfad(bm,o);bm.fill('evenodd');const g=o.g[0];let cx=0,cy=0;for(let q=0;q<g.length;q+=2){cx+=g[q];cy+=g[q+1];}cx/=g.length/2;cy/=g.length/2;if(cl===6)kir.push([cx,cy]);if(cx<x0||cx>=x1||cy<y0||cy>=y1)continue;
   const [lx,ly]=merc(...geo(cx,cy),15);if(Math.floor(lx)!==t.xy[0]||Math.floor(ly)!==t.xy[1])continue;roh.push([g,cl,+o.p.hoehe||0,cx,cy]);}
 const hx=v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0');
 for(const [g,cl,h0,cx,cy] of roh){const p=glatt(g);if(p.length<3)continue;const A=fl(p);if(cl===6&&A>=110)continue;if(A<9)continue;const r=hash(Math.round(cx),Math.round(cy)),r2=hash(Math.round(cy)+7,Math.round(cx));let h=h0>1?h0:cl===7?2.8:cl===1?8.5:cl===4?7:9;h+=(r2-.5)*.6;
  let z=1e9;for(const q of p)z=Math.min(z,hh(q[0],q[1]));const schraeg=cl===9?0:cl===7?r<.35:cl===8||cl===6?1:cl<=2?(A<420&&h<17?r<.92:A<900&&h<15?r<.55:r<.15):cl===5||cl===3?(A<500&&h<14&&r<.45):(cl===4?A<700&&r<.45:r<.7);
  const art=schraeg?{t:cl===6?1.5:cl===4||cl===7?.42:.7+.35*r2,walm:r2<.2&&cl!==6}:null,alt=(cl===1||cl===2)&&kir.some(q=>Math.hypot(q[0]-cx,q[1]-cy)<170)&&h<15?1:0;let te=[p];if(art&&p.length!==4)te=rechtw(p)&&teile(p,0)||[p];te=te.filter(q=>fl(q)>3);
  let c=farbe(cx,cy);{const m=(c[0]+c[1]+c[2])/3,s=c[0]>c[2]+8?1.3:1;if(c[0]<=c[1]+4||c[0]<=c[2]){const g=Math.max(58,m*.92),w=c[1]>c[0]+22&&c[1]>c[2]-6?.5:.12;c=c.map(v=>g+(v-m)*w);}else c=c.map(v=>(m+(v-m)*s)*.9);}const big=te.reduce((m,q)=>Math.max(m,fl(q)),0);
  for(const q of te){const kl=fl(q)/big,hq=te.length>1&&kl<.45?h*.94:h,D=dach(q,hq,art),zb=Math.round(z*10),V=D.V.map((v,k)=>Math.round((k%3===0?v-x0:k%3===1?v-y0:v)*10));B.push(['',cl,zb,V,D.F,alt]);RC.push(hx(c[0])+hx(c[1])+hx(c[2]));}}
 // kiliseler: gerçek taban alçak (yan nef), üstüne dik orta nef + batı ucunda kule. Ünlü kulelerin yüksekliği gerçek; diğerleri ve biçim ANNAHME
 {const TU=[];for(const [lo,la,h] of [[9.99255,48.39858,161],[7.85296,47.99556,116],[9.17655,47.66335,78],[8.70962,49.41204,82]])TU.push([...utm(lo,la),h]);
 for(const [g,cl,h0,cx,cy] of roh){if(cl!==6)continue;const p=glatt(g);if(p.length<3)continue;const A=fl(p);if(A<110)continue;let L=0,w=0,bo=null;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],t=Math.atan2(b[1]-a[1],b[0]-a[0]),c=Math.cos(t),s=Math.sin(t);let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;for(const q of p){const u=q[0]*c+q[1]*s,v=-q[0]*s+q[1]*c;u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v);}const F=(u1-u0)*(v1-v0);if(!bo||F<bo.F)bo={F,c,s,u0,u1,v0,v1};}
  let {c,s:sn,u0,u1,v0,v1}=bo;if(v1-v0>u1-u0){[c,sn,u0,u1,v0,v1]=[-sn,c,v0,v1,-u1,-u0];}if(c<0){c=-c;sn=-sn;[u0,u1]=[-u1,-u0];[v0,v1]=[-v1,-v0];}   // u = doğuya doğru
  const W=(u,v)=>[u*c-v*sn,u*sn+v*c],lu=u1-u0,lv=v1-v0,vm=(v0+v1)/2,nb=Math.min(lv*.46,16)/2,H=Math.max(h0||0,9,Math.min(26,nb*2.1)),un=TU.find(q=>Math.hypot(q[0]-cx,q[1]-cy)<70),ht=un?un[2]:Math.max(H*1.7,Math.min(58,24+A*.018)),ta=Math.max(2.4,Math.min(un?9:5,lv*.17));let z=1e9;for(const q of p)z=Math.min(z,hh(q[0],q[1]));const zb=Math.round(z*10),f=farbe(cx,cy),m=(f[0]+f[1]+f[2])/3,rc=f[0]>f[2]+12?f.map(v=>m+(v-m)*1.2):[m*.9+6,m*.9+4,m*.9+2],cs=rc.map(hx).join('');
  const put=(V,F)=>{B.push(['',6,zb,V.map((v,k)=>Math.round((k%3===0?v-x0:k%3===1?v-y0:v)*10)),F,0]);RC.push(cs);};
  const D0=dach(p,H*.5,null);put(D0.V,D0.F);const na=[W(u0+lu*.04,vm-nb),W(u1-lu*.05,vm-nb),W(u1-lu*.05,vm+nb),W(u0+lu*.04,vm+nb)],D1=dach(na,H*1.18,{t:1.5,walm:0,hoch:13});put(D1.V,D1.F);
  const um=u0+ta*.8,T=[W(um-ta,vm-ta),W(um+ta,vm-ta),W(um+ta,vm+ta),W(um-ta,vm+ta)],ke=ht*(un?.56:.66),M=W(um,vm);put([...T.flatMap(q=>[q[0],q[1],ke]),M[0],M[1],ht],[[0,1,4],[1,2,4],[2,3,4],[3,0,4]]);}}
 // ---- ağaçlar
 const bd=bm.getImageData(0,0,S,S).data,trees=[];let tc='';const baum=(x,y,r,c)=>{const g=c[1],v=(c[0]/Math.max(g,1)-.95)*.3;trees.push([x,y,r]);tc+=hx(g*(.62+v)+4)+hx(g*.68+5)+hx(g*.43+3);};
 for(let u=5;u<CS;u+=10)for(let v=5;v<CS;v+=10){const s=u*7.3+i*31,t=v*3.1+j*17,x=x0+u+(hash(s,t)-.5)*7,y=y0+v+(hash(t,s)-.5)*7;if(!an(wl,x,y)||an(bd,x,y)||an(wd,x,y)||wegR(x,y)>-2.2)continue;const c=farbe(x,y);if(c[0]+c[1]+c[2]>400)continue;baum(x,y,4.5+2.1*hash(s+1,t+2),c[1]>40?c:[60,72,48]);}
 if(fo)for(let u=3.5;u<CS;u+=7)for(let v=3.5;v<CS;v+=7){const s=u*5.3+i*13,t=v*9.1+j*29,x=x0+u+(hash(s,t)-.5)*5,y=y0+v+(hash(t,s)-.5)*5;if(an(wl,x,y)||an(bd,x,y)||an(wd,x,y)||wegR(x,y)>-.6)continue;const c=farbe(x,y),b=(c[0]+c[1]+c[2])/3;if(2*c[1]-c[0]-c[2]<7||c[1]<c[0]-2||b>98)continue;const cc=Math.max(3,Math.min(fn-4,(x-x0)/CS*fn|0)),rr=Math.max(3,Math.min(fn-4,(y1-y)/CS*fn|0));let m=0,q=0;for(let e=-3;e<4;e++)for(let w=-3;w<4;w++){const k=((rr+e)*fn+cc+w)*4,l=(fo[k]+fo[k+1]+fo[k+2])/3;m+=l;q+=l*l;}const sg=Math.sqrt(Math.max(0,q/49-m*m/2401));if(sg<9&&b>72||sg<5)continue;baum(x,y,2.4+1.9*hash(s+3,t+1),c);}
 // ---- su
 alle('Gewaesserflaeche',o=>{const r=o.g.map(g=>{const q=[];for(let k=0;k<g.length;k+=2)q.push([g[k],g[k+1]]);return kirp(q,x0,y0,x1,y1);}).filter(q=>q.length>2);if(r.length)Wa.push(r);});
 let wz=null;if(Wa.length){const L=[];for(const w of Wa)for(const q of w[0])L.push(hh(q[0],q[1]));L.sort((p,q)=>p-q);wz=L[L.length*.15|0];}
 const om=merc(...geo((x0+x1)/2,(y0+y1)/2),15),ot=T.find(t=>t.xy&&t.xy[0]===Math.floor(om[0])&&t.xy[1]===Math.floor(om[1]));
 return {d:{bw:1,ort:ot&&ot.ort||(T.find(t=>t.ort)||{}).ort||'',B,rc:RC.join(''),trees,tc,terrain:{nx:101,a5:a},sdf:sd,wasser:Wa.length?{z:wz,p:Wa}:null,kopru},hmin,hmax,ph};}
function kirp(p,x0,y0,x1,y1){for(const [e,v,s] of [[0,x0,1],[0,x1,-1],[1,y0,1],[1,y1,-1]]){const o=[];for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],da=(a[e]-v)*s,db=(b[e]-v)*s;if(da>=0)o.push(a);if(da*db<0){const t=da/(da-db);o.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}}p=o;if(p.length<3)return [];}return p;}
/* ---------- ufuk: 40 km ---------- */
async function ufuk(cx,cy,W,n,px){const x0=cx-W/2,x1=cx+W/2,y0=cy-W/2,y1=cy+W/2,[H,b]=await Promise.all([raster(x0,x1,y0,y1,n,10,HG),hol('https://owsproxy.lgl-bw.de/owsproxy/ows/WMS_LGL-BW_ATKIS_DOP_20_C?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=IMAGES_DOP_20_RGB&STYLES=&CRS=EPSG:25832&BBOX='+[x0+OX,y0+OY,x1+OX,y1+OY].map(Math.round).join()+'&WIDTH='+px+'&HEIGHT='+px+'&FORMAT=image/jpeg').then(r=>r.blob()).catch(()=>null)]);return {H,b};}
onmessage=async m=>{const q=m.data;try{if(q.t==='karo'){const r=await karo(q.i,q.j,q.px,q.tel),tr=[r.d.sdf.buffer,r.d.terrain.a5.buffer];postMessage({id:q.id,r},tr);}else if(q.t==='ufuk')postMessage({id:q.id,r:await ufuk(q.cx,q.cy,q.W,q.n,q.px)});else if(q.t==='geo')postMessage({id:q.id,r:q.p.map(p=>utm(...p))});}catch(e){postMessage({id:q.id,hata:String(e&&e.stack||e)});}};
