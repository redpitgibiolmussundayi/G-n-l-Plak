// Stuttgart Open World — Harita menüsü, mini harita, rota (GPS), saat ve bölge yazısı
// Veri: assets/map (tools/harita/harita_ciz.py, OSM + LoD2), data/harita/yerler.json, data/harita/yol_agi.json. Dosya klasik <script>, üst seviye adlar ortak kapsamda.
const mm=$('mm'),mc=mm.getContext('2d');let mmImg=null;   // mmImg: main.js yükleme sayacı için kalır
const HARITA=window.HARITA=(function(){
'use strict';
const G=MAP_EXT.grid,X0m=G.x0,Y1m=G.y1,BW=G.cols*G.cell,BH=G.rows*G.cell,KA=819.2,F=(n,w)=>`${w||600} ${n}px BarlowC,"Arial Narrow",system-ui`;
const R={acik:false,hedef:null,rota:null,kalan:0,pins:[]};
const RENK={rota:'#ff4f7b',sari:'#ffd02e',yol:'#a9b3cb'};
/* ---------- türler ---------- */
const TUR={
 kesif:{ad:'Keşif noktaları',r:'#ffd02e',y:'M12 2l8 10-8 10L4 12z'},
 gezi:{ad:'Gezilecek yerler',r:'#f0a04b',y:'M9 5l1.5-2h3L15 5h4a2 2 0 012 2v11a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2zM12 8.2a4.3 4.3 0 100 8.6 4.3 4.3 0 000-8.6zm0 2a2.3 2.3 0 110 4.6 2.3 2.3 0 010-4.6z'},
 bahn:{ad:'Bahn duraklar',r:'#4aa3ff',y:'M7 3h10a3 3 0 013 3v9a3 3 0 01-3 3l2 3h-2.4l-2-3H9.4l-2 3H5l2-3a3 3 0 01-3-3V6a3 3 0 013-3zm0 3v5h10V6zm1.5 7.2a1.4 1.4 0 100 2.8 1.4 1.4 0 000-2.8zm7 0a1.4 1.4 0 100 2.8 1.4 1.4 0 000-2.8z'},
 kultur:{ad:'Müze, tiyatro, sinema',r:'#b78cff',y:'M12 2l10 5v2H2V7zM4 11h3v7H4zm6.5 0h3v7h-3zM17 11h3v7h-3zM2 19.500h20V22H2z'},
 alisveris:{ad:'Alışveriş',r:'#ff8fb1',y:'M8 8V6.500a4 4 0 018 0V8h3.500l1 13h-17l1-13zm2 0h4V6.500a2 2 0 00-4 0z'},
 park:{ad:'Parklar',r:'#5fd08a',y:'M12 2l6 8h-3l4 6h-5.500v6h-3v-6H5l4-6H6z'},
 spor:{ad:'Spor',r:'#5ce0d2',y:'M12 2a10 10 0 100 20 10 10 0 000-20zm0 5l4.500 3.300-1.700 5.300H9.200L7.500 10.300z'},
 benzin:{ad:'Benzinlik',r:'#ff9d5c',y:'M4 3h10v8h1.500a2 2 0 012 2v4a1 1 0 002 0V9l-3-3 1.400-1.400L22 8.700V17a3 3 0 01-6 0v-4h-2v8H4zm2 2v5h6V5z'},
 hastane:{ad:'Hastane',r:'#ff6464',y:'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z'},
 polizei:{ad:'Polis',r:'#7f9dff',y:'M12 2l9 3.500V12c0 5-3.800 8.700-9 10-5.200-1.300-9-5-9-10V5.500z'},
 isaret:{ad:'İşaretlerim',r:'#f3f4f8',y:'M12 2a7 7 0 017 7c0 5-7 13-7 13S5 14 5 9a7 7 0 017-7zm0 4.500a2.500 2.500 0 100 5 2.500 2.500 0 000-5z'}};
for(const k in TUR)TUR[k].p=new Path2D(TUR[k].y);
const kapali=new Set(oku('sow_kapali',['benzin','spor','hastane','park']));
function oku(k,d){try{return JSON.parse(localStorage.getItem(k))||d;}catch(e){return d;}}function yaz(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}
R.pins=oku('sow_pin',[]).filter(p=>Array.isArray(p)&&isFinite(p[0])&&isFinite(p[1])).slice(0,30);
let ayar=Object.assign({don:true,hud:'tam'},oku('sow_hud',{}));
/* ---------- veri ---------- */
let YER=[],STR=[],ORT=[],AG=null;
const kesif=()=>SPOTS.map(s=>({t:'kesif',n:s.name,x:s.p[0],y:s.p[1],a:s.txt,ok:found.includes(s.id)}));
const pinler=()=>R.pins.map((p,i)=>({t:'isaret',n:p[2]||'İşaret '+(i+1),x:p[0],y:p[1],pin:i}));
fetch('data/harita/yerler.json').then(r=>r.json()).then(d=>{YER=d.yer.map(p=>({t:p[0],n:p[1],x:p[2],y:p[3],a:p[0]==='bahn'?(p[4]==='S'?'S-Bahn / tren':'Stadtbahn / tarihî hat'):/^\d/.test(p[4])?'':p[4],s:p[4]}));STR=d.str;ORT=d.orte;if(R.acik)ciz();}).catch(e=>console.warn('harita yerleri',e));
let agI=0;const agYukle=()=>{if(agI)return;agI=1;fetch('data/harita/yol_agi.json').then(r=>r.json()).then(ag).catch(e=>{agI=0;console.warn('yol ağı',e);});};   // harita ilk açılınca
/* bulunduğun semt/meydan */
R.semt=(x,y)=>{if(AK&&AK.dis(x,y))return {n:AK.ort(x,y)||'Baden-Württemberg',s:'Baden-Württemberg'};let b=null,bd=1e9,s=null,sd=1e9;for(const o of ORT){const d=Math.hypot(o[2]-x,o[3]-y);if(o[0]===2){if(d<75&&d<bd){bd=d;b=o;}}else if(o[0]<2&&d<sd){sd=d;s=o;}}const m=s?s[1]:'Stuttgart';return b?{n:b[1],s:m}:{n:m,s:'Stuttgart'};};
/* ---------- karolar ---------- */
const genel=new Image();genel.onload=()=>{if(R.acik)ciz();};genel.src=TEL.on?'assets/map/genel_k.webp':'assets/map/genel.webp';
const NI=Math.ceil(BW/KA-.01),NJ=Math.ceil(BH/KA-.01);const satir=new Map(),karo=new Map();const MAXK=TEL.on?5:14;
function al(i,j){const id=i+'_'+j;let k=karo.get(id);if(k){karo.delete(id);karo.set(id,k);return k.b;}if(i<0||j<0||i>=NI||j>=NJ)return null;k={b:null};karo.set(id,k);
 let s=satir.get(j);if(!s){s=fetch('assets/map/r'+j+'.json').then(r=>{if(!r.ok)throw r.status;return r.json();});s.catch(()=>satir.delete(j));satir.set(j,s);}
 s.then(d=>{const im=new Image();im.onload=()=>{k.b=im;while(karo.size>MAXK)karo.delete(karo.keys().next().value);if(R.acik)iste();};im.src='data:image/webp;base64,'+d[id];}).catch(()=>karo.delete(id));return null;}
// c: bağlam, (cx,cy) merkez, s px/m, w/h; bağlam merkez=0,0'a taşınmış olmalı
const AK=window.BW&&window.BW.on?window.BW:null,SB=AK?AK.B:[X0m,X0m+BW,Y1m-BH,Y1m];
function zemin(c,cx,cy,s,w,h){if(AK)AK.harita(c,cx,cy,s,w,h,()=>{if(R.acik)iste();});if(genel.naturalWidth)c.drawImage(genel,(X0m-cx)*s,(cy-Y1m)*s,BW*s,BH*s);if(s<.42)return;const i0=Math.floor((cx-w/2/s-X0m)/KA),i1=Math.floor((cx+w/2/s-X0m)/KA),j0=Math.floor((Y1m-cy-h/2/s)/KA),j1=Math.floor((Y1m-cy+h/2/s)/KA);
 for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const b=al(i,j);if(b){const x=(X0m+i*KA-cx)*s,y=(cy-Y1m+j*KA)*s;c.drawImage(b,0,0,1024,1024,x,y,KA*s+.6,(j===NJ-1?KA*s:KA*s+.6));}}}
/* ---------- rota ---------- */
function ag(d){const N=d.n,E=[],A=Array.from({length:N.length/2},()=>[]);d.e.forEach((e,k)=>{const p=[N[e[0]*2],N[e[0]*2+1],...e.slice(3),N[e[1]*2],N[e[1]*2+1]];let l=0;for(let i=2;i<p.length;i+=2)l+=Math.hypot(p[i]-p[i-2],p[i+1]-p[i-1]);const o={a:e[0],b:e[1],t:e[2]&3,v:e[2]>>2,p,l};E.push(o);A[e[0]].push([k,1]);A[e[1]].push([k,-1]);});
 // kopuk parçalar (ör. çevrili avlu) rotaya katılmaz: en büyük bağlı parça
 const enB=f=>{const c=new Int32Array(A.length).fill(-1);let b=-1,bn=0,m=0;for(let i=0;i<A.length;i++){if(c[i]>=0)continue;const q=[i];c[i]=m;let n=0;while(q.length){const u=q.pop();n++;for(const [k,y] of A[u]){if(f&&E[k].t===2)continue;const v=y>0?E[k].b:E[k].a;if(c[v]<0){c[v]=m;q.push(v);}}}if(n>bn){bn=n;b=m;}m++;}return i=>c[i]===b;},ay=enB(false),aa=enB(true);for(const e of E){e.ya=ay(e.a);e.ar=e.t!==2&&aa(e.a);}
 AG={N,E,A};if(R.hedef)yenile();}
function izd(x,y,araba){let B=null,bd=1e9;for(let k=0;k<AG.E.length;k++){const e=AG.E[k];if(!(araba?e.ar:e.ya))continue;const p=e.p;let s=0;for(let i=2;i<p.length;i+=2){const ax=p[i-2],ay=p[i-1],dx=p[i]-ax,dy=p[i+1]-ay,L=Math.hypot(dx,dy)||1e-6;const t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(L*L))),qx=ax+dx*t,qy=ay+dy*t,d=Math.hypot(x-qx,y-qy);if(d<bd){bd=d;B={k,e,s:s+L*t,x:qx,y:qy,i};}s+=L;}}return B;}
const parca=(e,z,yon)=>{const p=e.p,o=[];if(yon>0){o.push([z.x,z.y]);for(let i=z.i;i<p.length;i+=2)o.push([p[i],p[i+1]]);}else{o.push([z.x,z.y]);for(let i=z.i-2;i>=0;i-=2)o.push([p[i],p[i+1]]);}return o;};
function yol(x0,y0,x1,y1,araba){const S=izd(x0,y0,araba),T=izd(x1,y1,araba);if(!S||!T)return null;const hiz=e=>araba?[.55,.75,1.15][e.v]:1,son=p=>[[x0,y0],...p,[x1,y1]];
 if(S.k===T.k&&(!araba||S.e.t!==1||T.s>=S.s)){const f=T.s>=S.s,q=f?S:T,z=f?T:S,o=[[q.x,q.y]];for(let i=q.i;i<z.i;i+=2)o.push([S.e.p[i],S.e.p[i+1]]);o.push([z.x,z.y]);return son(f?o:o.reverse());}
 const n=AG.N.length/2,D=new Float64Array(n).fill(1e18),V=new Int32Array(n).fill(-1),VD=new Int8Array(n),H=[];const it=(d,u)=>{let i=H.push([d,u])-1;while(i){const p=(i-1)>>1;if(H[p][0]<=d)break;H[i]=H[p];i=p;}H[i]=[d,u];};
 const cek=()=>{const t=H[0],l=H.pop();if(H.length){let i=0;for(;;){let c=2*i+1;if(c>=H.length)break;if(c+1<H.length&&H[c+1][0]<H[c][0])c++;if(H[c][0]>=l[0])break;H[i]=H[c];i=c;}H[i]=l;}return t;};
 D[S.e.b]=(S.e.l-S.s)*hiz(S.e);V[S.e.b]=-2;it(D[S.e.b],S.e.b);if(!araba||S.e.t!==1){const d=S.s*hiz(S.e);if(d<D[S.e.a]){D[S.e.a]=d;V[S.e.a]=-3;it(d,S.e.a);}}
 let en=1e18,uc=-1,uy=0;while(H.length){const [d,u]=cek();if(d>D[u])continue;if(d>=en)break;if(u===T.e.a){const f=d+T.s*hiz(T.e);if(f<en){en=f;uc=u;uy=1;}}if(u===T.e.b&&(!araba||T.e.t!==1)){const f=d+(T.e.l-T.s)*hiz(T.e);if(f<en){en=f;uc=u;uy=-1;}}
  for(const [k,y] of AG.A[u]){const e=AG.E[k];if(araba&&(e.t===2||e.t===1&&y<0))continue;const v=y>0?e.b:e.a,f=d+e.l*hiz(e);if(f<D[v]){D[v]=f;V[v]=k;VD[v]=y;it(f,v);}}}
 if(uc<0)return null;const L=[];let u=uc;while(V[u]>=0){const e=AG.E[V[u]];L.push([e,VD[u]]);u=VD[u]>0?e.a:e.b;}const o=parca(S.e,S,V[u]===-2?1:-1);for(const [e,y] of L.reverse()){const p=e.p;if(y>0)for(let i=2;i<p.length;i+=2)o.push([p[i],p[i+1]]);else for(let i=p.length-4;i>=0;i-=2)o.push([p[i],p[i+1]]);}
 const z=parca(T.e,T,uy>0?-1:1).reverse();z.shift();return son(o.concat(z));}
const araba=()=>!!(window.SUR&&SUR.ici);let modA=false,rot=0,direk=null;
function yenile(){if(!R.hedef)return;modA=araba();let p=AG&&yol(P.x,P.y,R.hedef.x,R.hedef.y,modA);if(!p)p=[[P.x,P.y],[R.hedef.x,R.hedef.y]];const s=[0];for(let i=1;i<p.length;i++)s.push(s[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));const dz=Math.hypot(P.x-R.hedef.x,P.y-R.hedef.y);if(!modA&&dz<300&&s[s.length-1]>dz*2.2){p=[[P.x,P.y],[R.hedef.x,R.hedef.y]];s.length=0;s.push(0,dz);}   /* meydan içinde: düz yürü */R.rota={p,s,i:1};R.kalan=s[s.length-1];}
R.git=(x,y,n)=>{agYukle();R.hedef={x,y,n:n||'Hedef'};yenile();if(!direk){direk=new THREE.Mesh(new THREE.CylinderGeometry(1.1,1.1,90,10,1,true),new THREE.MeshBasicMaterial({color:0xff4f7b,transparent:true,opacity:.34,depthWrite:false,side:THREE.DoubleSide,fog:false}));direk.name='hedef-isik';direk.frustumCulled=false;scene.add(direk);}direk.position.set(x,hAt(x,y)+45,-y);direk.visible=true;goster();ciz();};
R.birak=()=>{R.hedef=R.rota=null;if(direk)direk.visible=false;goster();ciz();};
function takip(){const r=R.rota;if(!r)return;if(Math.hypot(P.x-R.hedef.x,P.y-R.hedef.y)<(araba()?16:9)){const n=R.hedef.n;R.birak();toast('Vardın',n);return;}
 let bd=1e9,bi=1,bs=0;for(let i=Math.max(1,r.i-3);i<r.p.length;i++){const a=r.p[i-1],b=r.p[i],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy)||1e-6,t=Math.max(0,Math.min(1,((P.x-a[0])*dx+(P.y-a[1])*dy)/(L*L))),d=Math.hypot(P.x-a[0]-dx*t,P.y-a[1]-dy*t);if(d<bd-.5){bd=d;bi=i;bs=r.s[i-1]+L*t;}if(r.s[i]-r.s[r.i]>400&&bd<40)break;}
 r.i=bi;r.o=bs;R.kalan=r.s[r.s.length-1]-bs;if(direk)direk.position.y=hAt(R.hedef.x,R.hedef.y)+45;if(performance.now()-rot>2500&&(bd>45||modA!==araba())){rot=performance.now();yenile();}}
const mesafe=m=>m<1000?Math.round(m/10)*10+' m':(m/1000).toFixed(1).replace('.',',')+' km';
/* ---------- ortak çizim ---------- */
function rotaCiz(c,f,b){const r=R.rota;if(!r)return;c.beginPath();const a=f(P.x,P.y);c.moveTo(a[0],a[1]);for(let i=r.i;i<r.p.length;i++){const q=f(r.p[i][0],r.p[i][1]);c.lineTo(q[0],q[1]);}c.lineJoin=c.lineCap='round';c.strokeStyle='rgba(10,13,24,.75)';c.lineWidth=b+4;c.stroke();c.strokeStyle=RENK.rota;c.lineWidth=b;c.stroke();}
function ok(c,x,y,w,b){c.save();c.translate(x,y);c.rotate(w);c.beginPath();c.moveTo(0,-b);c.lineTo(b*.74,b*.82);c.lineTo(0,b*.42);c.lineTo(-b*.74,b*.82);c.closePath();c.fillStyle='#fff';c.strokeStyle='#0b0f1c';c.lineWidth=b*.32;c.lineJoin='round';c.stroke();c.fill();c.restore();}
function simge(c,t,x,y,b,o){const T=TUR[t.t];c.save();c.translate(x,y);if(o)c.scale(1.35,1.35);c.beginPath();c.arc(0,0,b,0,7);c.fillStyle='#0d1322';c.fill();c.lineWidth=b*.17;c.strokeStyle=o?'#fff':T.r;c.stroke();c.fillStyle=t.ok?'#8b94ad':T.r;if(t.t==='bahn'){c.font=F(b*1.35,700);c.textAlign='center';c.textBaseline='middle';c.fillText(t.s==='S'?'S':'U',0,b*.09);}else{const s=b*1.18/24;c.scale(s,s);c.translate(-12,-12);c.fill(T.p,'evenodd');}c.restore();}
function hedefCiz(c,x,y,b){c.beginPath();c.arc(x,y,b,0,7);c.fillStyle='#0d1322';c.fill();c.lineWidth=b*.36;c.strokeStyle=RENK.rota;c.stroke();c.beginPath();c.arc(x,y,b*.36,0,7);c.fillStyle=RENK.rota;c.fill();}
const PR=['#ffd02e','#e9a35a','#6cc4f5','#f58ab8','#b79cf7','#7be0b0'],digerleri=()=>typeof MP!=='undefined'?[...MP.peers.values()].filter(p=>p.o):[];
/* ---------- mini harita ---------- */
let mt=0,mw=0,mh=0;
R.mini=function(){const now=performance.now();if(now-mt<48)return;mt=now;const w=mm.clientWidth,h=mm.clientHeight;if(!w)return;const dp=Math.min(2,Math.max(1,devicePixelRatio||1));if(mw!==w||mh!==h||mm.width!==Math.round(w*dp)){mw=w;mh=h;mm.width=Math.round(w*dp);mm.height=Math.round(h*dp);}
 const hv=araba()&&Math.abs(SUR.hiz||0)>14||window.ZUG&&ZUG.ici,s=(hv?.5:.95)*(w<150?.62:1),w0=ayar.don?camYaw+Math.PI/2:0,oy=ayar.don?h*.16:0;   // bakılan yön yukarı
 mc.setTransform(dp,0,0,dp,0,0);mc.fillStyle='#1b2130';mc.fillRect(0,0,w,h);mc.save();mc.translate(w/2,h/2+oy);mc.rotate(w0);const q=Math.hypot(w,h+2*oy);zemin(mc,P.x,P.y,s,q,q);const f=(x,y)=>[(x-P.x)*s,(P.y-y)*s];rotaCiz(mc,f,w<150?4:5);mc.restore();
 const co=Math.cos(w0),si=Math.sin(w0),g=(x,y)=>{const a=(x-P.x)*s,b=(P.y-y)*s;return [w/2+a*co-b*si,h/2+oy+a*si+b*co];},ic=(p,m)=>p[0]>m&&p[1]>m&&p[0]<w-m&&p[1]<h-m,b=w<150?7:10;
 const L=kesif().filter(k=>!k.ok).concat(pinler(),w<150?[]:YER.filter(y=>(y.t==='bahn'||y.t==='polizei')&&!kapali.has(y.t)));for(const t of L){if(Math.abs(t.x-P.x)*s>w||Math.abs(t.y-P.y)*s>w)continue;const p=g(t.x,t.y);if(ic(p,b))simge(mc,t,p[0],p[1],b);}
 for(const o of digerleri()){const p=g(o.x,o.y);if(!ic(p,5))continue;mc.beginPath();mc.arc(p[0],p[1],5,0,7);mc.fillStyle=PR[o.c]||'#fff';mc.fill();mc.lineWidth=2;mc.strokeStyle='#0b0f1c';mc.stroke();}
 const kenar=(x,y,m)=>{const p=g(x,y);if(ic(p,m))return p;const cx=w/2,cy=h/2+oy,dx=p[0]-cx,dy=p[1]-cy,k=Math.min(dx?(dx>0?w-m-cx:m-cx)/dx:9,dy?(dy>0?h-m-cy:m-cy)/dy:9);return [cx+dx*k,cy+dy*k];};
 if(R.hedef)hedefCiz(mc,...kenar(R.hedef.x,R.hedef.y,b+3),b*.72);
 const n=kenar(P.x,P.y+9e3,11);mc.beginPath();mc.arc(n[0],n[1],8.5,0,7);mc.fillStyle='rgba(11,15,28,.85)';mc.fill();mc.fillStyle='#fff';mc.font=F(12,700);mc.textAlign='center';mc.textBaseline='middle';mc.fillText('N',n[0],n[1]+.8);
 ok(mc,w/2,h/2+oy,-P.a+Math.PI/2+w0,w<150?9:12);};
/* ---------- HUD yazıları ---------- */
const saat=$('saat'),gps=$('gps'),bol=$('zone');let sT=0,zn='',zT=0;
function goster(){document.body.classList.toggle('sade',ayar.hud==='sade'&&!R.hedef);gps.classList.toggle('ac',!!R.hedef);}
const saatY=()=>{const t=((__settings.time%24)+24)%24,d=Math.floor(t*60);return String(Math.floor(d/60)).padStart(2,'0')+':'+String(d%60).padStart(2,'0');};
setInterval(()=>{if(R.dur())return;const s=saatY();if(saat.textContent!==s)saat.textContent=s;if(R.rota){takip();if(R.hedef)gps.innerHTML='<b></b><span></span>',gps.firstChild.textContent=mesafe(R.kalan),gps.lastChild.textContent=R.hedef.n;}
 const z=$('zname').textContent;if(z!==zn){zn=z;bol.classList.add('ac');clearTimeout(zT);zT=setTimeout(()=>bol.classList.remove('ac'),5200);}},250);
/* ---------- menü ---------- */
const el=document.createElement('div');el.id='hm';el.setAttribute('role','dialog');el.setAttribute('aria-label','Harita menüsü');
el.innerHTML=`<div class="ust"><nav>${[['harita','Harita'],['ilerleme','İlerleme'],['ayar','Ayarlar'],['kontrol','Kontroller']].map(([k,a])=>`<button data-s="${k}">${a}</button>`).join('')}</nav><div class="bil"><span id="hmYer"></span><b id="hmSaat"></b><button id="hmX" aria-label="Kapat">✕</button></div></div>
<section data-p="harita"><canvas id="hmC"></canvas><div id="hmTur" role="toolbar" aria-label="Yer türleri"></div><div id="hmListe" hidden><header><h2></h2><button class="goz"></button></header><input type="search" id="hmAra" placeholder="Sokak, durak, yer ara" aria-label="Haritada ara" autocomplete="off"><ul></ul></div>
<div id="hmKart" hidden><small></small><h2></h2><p></p><div class="bt"></div></div><div id="hmZum"><button data-z="1.5" aria-label="Yakınlaştır">+</button><button data-z=".667" aria-label="Uzaklaştır">−</button><button data-z="0" aria-label="Bana dön">◎</button></div></section>
<section data-p="ilerleme"><div class="ic"><h2>Keşif noktaları</h2><div id="hmKes"></div></div></section>
<section data-p="ayar"><div class="ic"><h2>Ayarlar</h2><div class="sat"><span>Grafik</span><div data-a="quality"><button data-v="low">Düşük</button><button data-v="medium">Orta</button><button data-v="high">Yüksek</button></div></div><div class="sat"><span>Mini harita</span><div data-a="don"><button data-v="1">Bakışa göre döner</button><button data-v="0">Kuzey hep yukarı</button></div></div><div class="sat"><span>Ekran</span><div data-a="hud"><button data-v="tam">Hepsi açık</button><button data-v="sade">Sade, yalnız rota varken harita</button></div></div></div></section>
<section data-p="kontrol"><div class="ic" id="hmKon"></div></section>
<div class="alt"><div class="atif">Harita: © OpenStreetMap contributors (ODbL) · © basemap.de / BKG, © GeoBasis-DE (CC BY 4.0) · Binalar: LGL, www.lgl-bw.de · dl-de/by-2-0</div><div id="hmTus"><span><kbd>Tık</kbd> yer seç</span><span><kbd>Çift tık</kbd> rota çiz</span><span><kbd>Tekerlek</kbd> yakınlaştır</span><span><kbd>M</kbd> kapat</span></div></div>`;
document.body.appendChild(el);const q=s=>el.querySelector(s),cv=q('#hmC'),cx=cv.getContext('2d');
{const k=$('help').querySelector('.card');q('#hmKon').append(...k.childNodes);}
let W=0,H=0,dp=1,V={x:0,y:0,s:.8},secim=null,tur=null,sekme='harita',bek=0,ustu=[];
const px=(x,y)=>[(x-V.x)*V.s+W/2,(V.y-y)*V.s+H/2],dn=(a,b)=>[V.x+(a-W/2)/V.s,V.y-(b-H/2)/V.s],iste=()=>{if(!bek)bek=requestAnimationFrame(()=>{bek=0;ciz();});};
function sinir(){const X0m=SB[0],Y1m=SB[3],BW=SB[1]-SB[0],BH=SB[3]-SB[2];V.s=Math.max(Math.min(W/BW,H/BH)*.96,Math.min(4.5,V.s));const a=Math.max(0,W/2/V.s-170/V.s),b=Math.max(0,H/2/V.s-90/V.s);V.x=2*a>BW?X0m+BW/2:Math.max(X0m+a,Math.min(X0m+BW-a,V.x));V.y=2*b>BH?Y1m-BH/2:Math.max(Y1m-BH+b,Math.min(Y1m-b,V.y));}
const hepsi=()=>kesif().concat(pinler(),YER);
const ON={kesif:0,isaret:0,polizei:.5,hastane:.55,park:.32,alisveris:.6,gezi:.55,kultur:.8,spor:.6,benzin:.6};
function ciz(){if(!R.acik||sekme!=='harita')return;const r=cv.getBoundingClientRect();if(!r.width)return;W=r.width;H=r.height;dp=Math.min(2,devicePixelRatio||1);const a=Math.round(W*dp),b=Math.round(H*dp);if(cv.width!==a||cv.height!==b){cv.width=a;cv.height=b;}sinir();
 cx.setTransform(dp,0,0,dp,0,0);cx.fillStyle='#10141f';cx.fillRect(0,0,W,H);cx.save();cx.translate(W/2,H/2);zemin(cx,V.x,V.y,V.s,W,H);cx.restore();rotaCiz(cx,px,Math.max(4,Math.min(9,V.s*7)));
 const kut=[],bos=(x,y,w,h)=>{for(const k of kut)if(x<k[2]&&x+w>k[0]&&y<k[3]&&y+h>k[1])return false;kut.push([x,y,x+w,y+h]);return true;};ustu=[];
 const L=[];for(const t of hepsi()){const s=secim&&secim.x===t.x&&secim.y===t.y&&secim.n===t.n;if(!s&&(tur?t.t!==tur:kapali.has(t.t)))continue;const e=t.t==='bahn'?(t.s==='S'?.12:.38):ON[t.t]||0;if(!s&&!tur&&V.s<e)continue;const p=px(t.x,t.y);if(p[0]<-20||p[1]<-20||p[0]>W+20||p[1]>H+20)continue;L.push([t,p,s,e]);}
 L.sort((m,n)=>n[2]-m[2]||m[3]-n[3]);const bo=V.s<.4?9:11;for(const [t,p,s] of L)if(bos(p[0]-bo,p[1]-bo,bo*2,bo*2)||s)ustu.push([t,p,s]);
 if(V.s>.5){cx.textAlign='center';cx.textBaseline='middle';for(const [n,x,y,w,k,l] of STR){if(V.s<[.5,.5,.6,.95,1.1,1.6,1.7,1.7][k]||l*V.s<n.length*6)continue;const p=px(x,y);if(p[0]<0||p[1]<0||p[0]>W||p[1]>H)continue;const b=n.length*6.4,h=Math.abs(Math.sin(w))*b+13,g=Math.abs(Math.cos(w))*b+8;if(!bos(p[0]-g/2,p[1]-h/2,g,h))continue;cx.save();cx.translate(p[0],p[1]);cx.rotate(-w);cx.font=F(k<3?14:13,600);cx.lineWidth=3.5;cx.lineJoin='round';cx.strokeStyle='rgba(13,18,32,.9)';cx.fillStyle=k<3?'#f3f4f8':'#c6cde0';cx.strokeText(n,0,0);cx.fillText(n,0,0);cx.restore();}}
 for(const [t,p,s] of ustu.slice().reverse())simge(cx,t,p[0],p[1],bo,s);
 cx.textAlign='center';cx.textBaseline='middle';for(const [k,n,x,y] of ORT){const bz=k===0;if(bz?V.s>1.5:V.s<.75)continue;if(k===3&&V.s<1)continue;const p=px(x,y),y1=bz?p[1]:p[1]-2;if(p[0]<0||p[1]<0||p[0]>W||p[1]>H)continue;const f=bz?(W<700?16:21):14;cx.font=F(f,700);const g=cx.measureText(bz?n.toLocaleUpperCase('de'):n).width+10;if(!bz&&!bos(p[0]-g/2,y1-9,g,18))continue;cx.lineWidth=4;cx.strokeStyle='rgba(13,18,32,.85)';cx.fillStyle=bz?'#fff':RENK.sari;const m=bz?n.toLocaleUpperCase('de'):n;cx.strokeText(m,p[0],y1);cx.fillText(m,p[0],y1);}
 if(V.s>1.15||tur){cx.font=F(13,600);for(const [t,p] of ustu){const g=cx.measureText(t.n).width;if(!bos(p[0]-g/2,p[1]+bo+2,g,15))continue;cx.lineWidth=3.5;cx.strokeStyle='rgba(13,18,32,.9)';cx.fillStyle='#e6e9f3';cx.strokeText(t.n,p[0],p[1]+bo+10);cx.fillText(t.n,p[0],p[1]+bo+10);}}
 for(const o of digerleri()){const p=px(o.x,o.y);cx.beginPath();cx.arc(p[0],p[1],7,0,7);cx.fillStyle=PR[o.c]||'#fff';cx.fill();cx.lineWidth=2.5;cx.strokeStyle='#0b0f1c';cx.stroke();cx.font=F(14,700);cx.lineWidth=4;cx.strokeText(o.n,p[0],p[1]-16);cx.fillStyle='#fff';cx.fillText(o.n,p[0],p[1]-16);}
 if(R.hedef)hedefCiz(cx,...px(R.hedef.x,R.hedef.y),10);if(secim&&!secim.t){const p=px(secim.x,secim.y);cx.beginPath();cx.arc(p[0],p[1],8,0,7);cx.lineWidth=5;cx.strokeStyle='#0b0f1c';cx.stroke();cx.lineWidth=2.5;cx.strokeStyle='#fff';cx.stroke();}
 {const p=px(P.x,P.y);cx.beginPath();cx.arc(p[0],p[1],24,0,7);cx.fillStyle='rgba(255,255,255,.13)';cx.fill();ok(cx,p[0],p[1],-P.a+Math.PI/2,14);}}
const sokak=(x,y)=>{let b=null,bd=160;for(const s of STR){const d=Math.hypot(s[1]-x,s[2]-y);if(d<bd){bd=d;b=s[0];}}return b;};
function sec(t,odak){secim=t;const k=q('#hmKart');k.hidden=!t;if(t){const T=t.t&&TUR[t.t],m=R.semt(t.x,t.y);k.style.setProperty('--r',T?T.r:'#fff');k.children[0].textContent=(T?T.ad:'Seçilen nokta')+' · '+mesafe(Math.hypot(t.x-P.x,t.y-P.y));k.children[1].textContent=t.n||sokak(t.x,t.y)||m.n;k.children[2].textContent=t.a||(t.t?m.n:m.n+', '+m.s);
  const b=k.children[3];b.textContent='';const bt=(a,f,c)=>{const e=document.createElement('button');e.textContent=a;e.className=c||'';e.onclick=f;b.append(e);},he=R.hedef&&Math.hypot(R.hedef.x-t.x,R.hedef.y-t.y)<2,ad=k.children[1].textContent;
  he?bt('Rotayı bırak',()=>{R.birak();sec(t);},'ana'):bt('Rota çiz',()=>{R.git(t.x,t.y,ad);sec(t);},'ana');
  t.pin!=null?bt('İşareti sil',()=>{R.pins.splice(t.pin,1);yaz('sow_pin',R.pins);sec(null);doldur();}):bt('İşaretle',()=>{R.pins.push([Math.round(t.x),Math.round(t.y),ad]);if(R.pins.length>30)R.pins.shift();yaz('sow_pin',R.pins);kapali.delete('isaret');sec(pinler().pop());doldur();});
  bt('Işınlan',()=>{R.ac(false);__adm.tp(t.x,t.y,null);},'soluk');
  if(odak){V.x=t.x;V.y=t.y;if(V.s<1.3)V.s=1.3;}}ciz();}
/* türler ve liste */
const tb=q('#hmTur'),lis=q('#hmListe'),ul=q('#hmListe ul'),ara=q('#hmAra');
const svg=k=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="${TUR[k].y}"/></svg>`;
tb.innerHTML=`<button data-t="ara" title="Ara" aria-label="Ara"><svg viewBox="0 0 24 24"><path fill-rule="evenodd" d="M10 2a8 8 0 016.300 12.900l5.400 5.400-1.900 1.900-5.400-5.400A8 8 0 1110 2zm0 2.700a5.300 5.300 0 100 10.600 5.300 5.300 0 000-10.600z"/></svg></button>`+Object.keys(TUR).map(k=>`<button data-t="${k}" style="--r:${TUR[k].r}" title="${TUR[k].ad}" aria-label="${TUR[k].ad}">${svg(k)}</button>`).join('');
let acikT=null;
function doldur(){for(const b of tb.children){b.classList.toggle('sec',b.dataset.t===acikT);b.classList.toggle('kap',kapali.has(b.dataset.t));}lis.hidden=!acikT;tur=acikT&&acikT!=='ara'?acikT:null;if(!acikT){ciz();return;}
 const A=acikT==='ara',g=q('#hmListe .goz');q('#hmListe h2').textContent=A?'Ara':TUR[acikT].ad;ara.hidden=!A;g.hidden=A;g.textContent=kapali.has(acikT)?'Haritada gizli':'Haritada açık';
 let L;if(A){const s=ara.value.trim().toLocaleLowerCase('de');L=s.length<2?[]:hepsi().filter(t=>t.n.toLocaleLowerCase('de').includes(s)).concat([...new Map(STR.filter(t=>t[0].toLocaleLowerCase('de').includes(s)).map(t=>[t[0],{n:t[0],x:t[1],y:t[2],a:'Sokak'}])).values()]);}else L=hepsi().filter(t=>t.t===acikT);
 const u=t=>Math.hypot(t.x-P.x,t.y-P.y);L.sort((a,b)=>u(a)-u(b));ul.textContent='';for(const t of L.slice(0,60)){const li=document.createElement('li'),b=document.createElement('button'),n=document.createElement('b'),m=document.createElement('span');n.textContent=t.n+(t.ok?' ✓':'');m.textContent=mesafe(u(t));b.append(n,m);b.onclick=()=>sec(t,true);li.append(b);ul.append(li);}
 if(!L.length){const li=document.createElement('li');li.className='bos';li.textContent=A?'En az iki harf yaz, mesela „König“.':acikT==='isaret'?'Henüz işaretin yok. Haritada bir yere tıkla, „İşaretle“ de.':'Bu türde yer yok.';ul.append(li);}ciz();}
tb.onclick=e=>{const b=e.target.closest('button');if(!b)return;acikT=acikT===b.dataset.t?null:b.dataset.t;doldur();if(acikT==='ara')ara.focus();};
q('#hmListe .goz').onclick=()=>{kapali.has(acikT)?kapali.delete(acikT):kapali.add(acikT);yaz('sow_kapali',[...kapali]);doldur();};ara.oninput=()=>doldur();
/* sürükle, yakınlaştır, seç */
const zum=(f,a,b)=>{const w=dn(a,b);V.s*=f;sinir();const n=dn(a,b);V.x+=w[0]-n[0];V.y+=w[1]-n[1];iste();};
{const pt=new Map();let mv=0,pd=0,sonT=0,sx=0,sy=0;const yer=e=>{const r=cv.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top];};
 cv.addEventListener('pointerdown',e=>{if(!pt.size)mv=0;pt.set(e.pointerId,yer(e));pd=0;try{cv.setPointerCapture(e.pointerId);}catch(_){}});
 cv.addEventListener('pointermove',e=>{const o=pt.get(e.pointerId),n=yer(e);if(!o){const u=ustu.some(([,p])=>Math.hypot(p[0]-n[0],p[1]-n[1])<13);cv.style.cursor=u?'pointer':'crosshair';return;}if(pt.size===1){V.x-=(n[0]-o[0])/V.s;V.y+=(n[1]-o[1])/V.s;mv+=Math.hypot(n[0]-o[0],n[1]-o[1]);iste();}pt.set(e.pointerId,n);
  if(pt.size===2){mv=99;const [a,b]=[...pt.values()],l=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pd)zum(l/pd,(a[0]+b[0])/2,(a[1]+b[1])/2);pd=l;}});
 const up=e=>{const v=pt.delete(e.pointerId);pd=0;if(!v||pt.size||mv>8||e.type!=='pointerup')return;const n=yer(e),t=performance.now();if(t-sonT<350&&Math.hypot(n[0]-sx,n[1]-sy)<20&&secim){sonT=0;R.git(secim.x,secim.y,q('#hmKart h2').textContent);sec(secim);return;}sonT=t;sx=n[0];sy=n[1];
  let b=null,bd=e.pointerType==='touch'?26:16;for(const [o,p] of ustu){const d=Math.hypot(p[0]-n[0],p[1]-n[1]);if(d<bd){bd=d;b=o;}}if(!b){const w=dn(...n),B=SB;if(w[0]<B[0]||w[0]>B[1]||w[1]<B[2]||w[1]>B[3]){sec(null);return;}b={x:w[0],y:w[1]};}sec(b);};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
 cv.addEventListener('wheel',e=>{e.preventDefault();zum(Math.exp(-e.deltaY*.0014),...yer(e));},{passive:false});}
q('#hmZum').onclick=e=>{const z=e.target.dataset.z;if(z===undefined)return;if(+z)zum(+z,W/2,H/2);else{V.x=P.x;V.y=P.y;V.s=Math.max(V.s,1.1);ciz();}};
/* diğer sekmeler */
function ilerleme(){const k=q('#hmKes');k.textContent='';for(const t of kesif()){const d=document.createElement('button'),n=document.createElement('b'),p=document.createElement('span');n.textContent=t.ok?t.n:'Keşfedilmedi';p.textContent=t.ok?t.a:'Haritada göster, git ve bul.';d.className=t.ok?'ok':'';d.append(n,p);d.onclick=()=>{git('harita');sec(t,true);};k.append(d);}q('[data-p=ilerleme] h2').textContent='Keşif noktaları  '+found.length+' / '+SPOTS.length;}
function ayarla(){for(const g of el.querySelectorAll('[data-a]')){const a=g.dataset.a,v=a==='quality'?__settings.quality:a==='don'?(ayar.don?'1':'0'):ayar.hud;for(const b of g.children){b.classList.toggle('sec',b.dataset.v===v);b.setAttribute('aria-pressed',b.dataset.v===v);}}}
q('[data-p=ayar]').onclick=e=>{const b=e.target.closest('[data-v]');if(!b)return;const a=b.parentNode.dataset.a;if(a==='quality'){__settings.quality=b.dataset.v;if(window.__applySettings)__applySettings();}else{if(a==='don')ayar.don=b.dataset.v==='1';else ayar.hud=b.dataset.v;yaz('sow_hud',ayar);goster();}ayarla();};
function git(s){sekme=s;for(const b of el.querySelectorAll('nav button')){b.classList.toggle('sec',b.dataset.s===s);b.setAttribute('aria-current',b.dataset.s===s?'page':'false');}for(const p of el.querySelectorAll('section'))p.hidden=p.dataset.p!==s;if(s==='harita')ciz();if(s==='ilerleme')ilerleme();if(s==='ayar')ayarla();}
el.querySelector('nav').onclick=e=>{if(e.target.dataset.s)git(e.target.dataset.s);};q('#hmX').onclick=()=>R.ac(false);
const hazir=()=>!document.getElementById('mpGiris')&&getComputedStyle($('load')).display==='none'&&!(typeof CUTSCENE!=='undefined'&&CUTSCENE.active);
R.ac=function(s){if(s===false){if(!R.acik)return;R.acik=false;el.classList.remove('ac');document.body.classList.remove('hrt');return;}if(!hazir())return;agYukle();for(const k in keys)keys[k]=false;R.acik=true;el.classList.add('ac');document.body.classList.add('hrt');q('#hmSaat').textContent=saatY();q('#hmYer').textContent=R.semt(P.x,P.y).n;V.x=P.x;V.y=P.y;V.s=innerWidth<900?.75:1.05;if(R.rota){const p=R.rota.p,x=p.map(q=>q[0]),y=p.map(q=>q[1]),a=Math.min(...x),b=Math.max(...x),c=Math.min(...y),d=Math.max(...y);V.x=(a+b)/2;V.y=(c+d)/2;V.s=Math.min(1.3,innerWidth*.6/(b-a+60),innerHeight*.6/(d-c+60));}acikT=null;sec(null);doldur();git(typeof s==='string'?s:'harita');};
R.dur=()=>R.acik&&!digerleri().length;   // tek başınayken menü oyunu durdurur
// menü açıkken 3D çizilmez (GPU dinlenir)
R.bagla=()=>{const f=window.renderFrame;window.renderFrame=function(){if(!R.acik)f();};};
/* tuşlar: menü açıkken oyun tuşları çalışmaz */
addEventListener('keydown',e=>{const yz=/INPUT|TEXTAREA/.test((e.target||{}).tagName);if(!R.acik){if(yz||e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;if(e.code==='KeyM'||e.code==='Escape'&&hazir()&&!document.body.classList.contains('adm')){e.preventDefault();R.ac('harita');}return;}
 if(yz){if(e.code==='Escape')e.target.blur();e.stopImmediatePropagation();return;}
 e.stopImmediatePropagation();if(e.repeat&&!/Arrow|Key[WASD]/.test(e.code))return;if(e.code==='Escape'&&(secim||acikT)){acikT=null;doldur();sec(null);}else if(e.code==='KeyM'||e.code==='Escape'||e.code==='KeyH')R.ac(false);
 else if(sekme==='harita'){const d=70/V.s,m={ArrowUp:[0,d],KeyW:[0,d],ArrowDown:[0,-d],KeyS:[0,-d],ArrowLeft:[-d,0],KeyA:[-d,0],ArrowRight:[d,0],KeyD:[d,0]}[e.code];if(m){V.x+=m[0];V.y+=m[1];iste();e.preventDefault();}else if(e.key==='+')zum(1.3,W/2,H/2);else if(e.key==='-')zum(.77,W/2,H/2);else if(e.code==='Enter'&&secim)R.git(secim.x,secim.y,q('#hmKart h2').textContent),sec(secim);}},true);
addEventListener('resize',iste);$('helpBtn').onclick=()=>R.ac('harita');
mm.parentNode.addEventListener('click',()=>R.ac('harita'));goster();
if(document.fonts&&document.fonts.load)Promise.all(['600 14px BarlowC','700 14px BarlowC']).then(l=>Promise.all(l.map(f=>document.fonts.load(f,'Aşğ')))).then(()=>iste()).catch(()=>{});
return R;})();
function drawMini(){HARITA.mini();}
