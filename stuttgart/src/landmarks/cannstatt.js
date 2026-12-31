/* Bad Cannstatt merkezi: Marktstraße, Marktplatz, Stadtkirche, Altes Rathaus, Klösterle, Wilhelmsplatz, Bahnhofstraße, Bahnhof.
   Kaynak: data/cannstatt.json (OSM: mağaza, ağaç, yüzey, çeşme; LGL LoD2/DGM1: cephe hattı, saçak, kalkan, zemin). Kat düzeni ve kepenk/çıkma: Bestandsanalyse Werbesatzung Altstadt Bad Cannstatt (Stadt Stuttgart).
   Annahme: ev renkleri, hangi evde Fachwerk göründüğü, pencere sayısı, kule başlığının ayrıntısı, U-Bahn çatısı yüksekliği. Tabelalar düz yazı, logo yok. Kapatmak: ?nocann */
(function(){
'use strict';
const K=window.KOENIG;if(!K||!K.kit||typeof THREE==='undefined'||/[?&]nocann/.test(location.search))return;
const T=K.kit(),{Acc,facade,shopRow,sgUV,SC,merge,Tm,inst,ctex,rnd,hex,mul}=T,PI=Math.PI,UP=[0,0,1];
const C=window.CANN={ready:false,c:[2520,2900]};
const root=new THREE.Group();root.name='cannstatt';root.visible=false;scene.add(root);C.root=root;
const LIFT=.05,WOOD0=[.27,.17,.11],NMS=['wall','sand','quad','win','shop','sign','metal','glow','taf','inn'];
const col=(x,y,r)=>{if(typeof SP_COLLIDERS!=='undefined')SP_COLLIDERS.push([x,y,r]);};
let D=null;C.mods=[];
// zemin kotu: veri ızgarasından (arazi parçası henüz yüklenmemişken de doğru)
const f0=(x,y)=>{const [x0,y0,s,nx,ny,V]=D.hg,fx=Math.max(0,Math.min(nx-1.001,(x-x0)/s)),fy=Math.max(0,Math.min(ny-1.001,(y-y0)/s)),i=fx|0,j=fy|0,u=fx-i,v=fy-j,k=j*nx+i;return(V[k]*(1-u)+V[k+1]*u)*(1-v)+(V[k+nx]*(1-u)+V[k+nx+1]*u)*v;};
const CELL=140,ACCS=new Map();
const acc=(x,y)=>{const k=Math.floor(x/CELL)+','+Math.floor(y/CELL);let a=ACCS.get(k);if(!a){a=Object.fromEntries(NMS.map(n=>[n,new Acc()]));a.k=[(Math.floor(x/CELL)+.5)*CELL,(Math.floor(y/CELL)+.5)*CELL];ACCS.set(k,a);}return a;};

/* ---------- ev tablosu ---------- */
// putz renkleri (Annahme: Altstadt'ta sık görülen açık sıva tonları)
const PUTZ=['#e9dfc6','#e6d2a6','#efe9dc','#d9c3a0','#e3cfc0','#cfd3c0','#dfc99a','#ece2cd','#d6cfc2','#e0b98f'];
// Fachwerk açık: OSM'de 1700 öncesi tarihli ve kalkanlı evler (17: 1658, 19: 1585, 56: 1587, 61: 1548) + Klösterle. Diğerleri sıvalı.
const FW={'Marktstraße 17':1,'Marktstraße 19':1,'Marktstraße 56':1,'Marktstraße 61':1};
const MOD={'Marktstraße 55':1,'Marktstraße 59':1,'Marktstraße 27':1,'Badstraße 9':1,'Marktstraße 45':1};   // 1957 / 1976-77 / geniş yeni yapı
const MST=['grid','band','putz','putz'],MCOL=['#dcd6c8','#e6e2d8','#d3cab6','#cfd0cc','#e4d9c2'];
// fotoğraftan bilinen evler: Klösterle (PDF s. 25: kırmızı ahşap, beyaz dolgu, moloz kaide), Marktplatz'taki iki mavi ev (s. 25)
const EVE={'9_-4:30':{fw:1,wd:[.36,.185,.16],w:'#f3f0e8',laden:false,ov:.1,vc:[.2,.14,.11],sockel:1.1},'9_-4:54':{fw:0,w:'#a9b9dc',fr:'#f2f2ee',sh:null,laden:false},'9_-4:57':{fw:0,w:'#a9b9dc',fr:'#f2f2ee',sh:null}};
const area=f=>f.c==='10_-3'||f.c==='10_-4'&&f.a[0]>2600;

function mkFrame(f){const L=Math.hypot(f.b[0]-f.a[0],f.b[1]-f.a[1]),t=[(f.b[0]-f.a[0])/L,(f.b[1]-f.a[1])/L],o=[t[1],-t[0]];return{L,F:{P:(u,d,z)=>[f.a[0]+t[0]*u+o[0]*d,f.a[1]+t[1]*u+o[1]*d,z],t,out:[o[0],o[1],0]},G:u=>f.g[0]+(f.g[1]-f.g[0])*Math.max(0,Math.min(1,u/L))};}
// eğik kiriş/şerit (cephe düzleminde)
function beam(A,F,u0,z0,u1,z1,w,d,c){const l=Math.hypot(u1-u0,z1-z0)||1,nx=-(z1-z0)/l*w/2,nz=(u1-u0)/l*w/2;A.quad(F.P(u0-nx,d,z0-nz),F.P(u1-nx,d,z1-nz),F.P(u1+nx,d,z1+nz),F.P(u0+nx,d,z0+nz),c,F.out);}
function fenster(A,F,u,z,w,h,d,seed,fr,sh,fw){const i=Math.floor(rnd(seed)*4),j=Math.floor(rnd(seed+3)*4);
 A.win.quad(F.P(u-w/2,d+.012,z),F.P(u+w/2,d+.012,z),F.P(u+w/2,d+.012,z+h),F.P(u-w/2,d+.012,z+h),[1,1,1],F.out,[[i/4+.004,j/4+.004],[(i+1)/4-.004,j/4+.004],[(i+1)/4-.004,(j+1)/4-.004],[i/4+.004,(j+1)/4-.004]]);
 const b=fw?.07:.11;A.wall.box(F,u-w/2-b,u-w/2,d,d+.06,z,z+h,fr,{fr:0});A.wall.box(F,u+w/2,u+w/2+b,d,d+.06,z,z+h,fr);A.wall.box(F,u-w/2-b,u+w/2+b,d,d+.07,z+h,z+h+b,fr);A.wall.box(F,u-w/2-b-.04,u+w/2+b+.04,d,d+.13,z-.09,z,mul(fr,.94));
 A.metal.box(F,u-.025,u+.025,d,d+.03,z,z+h,[.93,.92,.88],{fr:1});A.metal.box(F,u-w/2,u+w/2,d,d+.03,z+h*.66,z+h*.66+.045,[.93,.92,.88],{fr:1});
 if(sh)for(const s of [-1,1]){const a=u+s*(w/2+b+.02),e=a+s*w*.48,lo=Math.min(a,e),hi=Math.max(a,e);A.metal.box(F,lo,hi,d,d+.05,z-.02,z+h+.02,sh);for(let k=1;k<4;k++)A.metal.box(F,lo+.05,hi-.05,d+.05,d+.062,z+h*k/4-.03,z+h*k/4+.03,mul(sh,.72),{fr:1});}}

/* Altstadt evi: zemin (dükkân ya da taş kaide + kapı), hafif çıkmalı katlar, pencere sıraları, kalkan duvarı */
function haus(f,o){o=Object.assign({},EVE[f.c+':'+f.i],o);const WOOD=o.wd||WOOD0,vc=o.vc||[.36,.24,.17];const {L,F,G}=mkFrame(f),A=acc((f.a[0]+f.b[0])/2,(f.a[1]+f.b[1])/2),sd=f.i*7+Math.round(f.a[0]);
 const fw=o.fw!=null?o.fw:FW[f.n],W=hex(o.w||(fw?'#efe8d8':PUTZ[Math.floor(rnd(f.i*2.3)*PUTZ.length)])),fr=fw?WOOD:hex(o.fr||(rnd(f.i*5.1)<.5?'#cdbb9c':'#f1ece0'));
 const sh=o.sh!==undefined?o.sh:(!fw&&rnd(f.i*3.9)<.42?hex(['#4d6350','#5b4636','#6d7a78','#7a3d33'][Math.floor(rnd(f.i*8.1)*4)]):null);
 const g0=Math.min(G(0),G(L)),gm=(G(0)+G(L))/2,sho=(f.sh||[]).map(s=>[s[0],1,s[1]]).sort((a,b)=>a[0]-b[0]),laden=o.laden!=null?o.laden:(sho.length>0||(/Marktstraße/.test(f.n)&&L>5.5&&f.vis));
 const top=f.z+f.ev,H=top-gm;if(H<2)return;let gh=o.sockel?o.sockel:laden?Math.min(3.45,H):Math.min(3,H),nF=Math.max(0,Math.round((top-gm-gh)/2.75)),zt=gm+gh;if(top-zt<1.6){nF=0;zt=Math.min(top,zt);}const fh=nF?(top-zt)/nF:0,ov=(o.ov!=null?o.ov:(f.old&&nF>1?.13:.02));
 const base=.2,dep=j=>base+ov*(j+1);
 // zemin kat
 if(laden){shopRow(A,F,{s0:0,s1:L,i:f.i,G,SG:C.SG,bd:.72,sg:1},0,zt,sho,mul(W,.96));A.wall.quad(F.P(0,.04,zt-.4),F.P(L,.04,zt-.4),F.P(L,.04,zt+.1),F.P(0,.04,zt+.1),W,F.out);}
 else{const st=hex('#b7a386');A.wall.quad(F.P(0,base,g0-.6),F.P(L,base,g0-.6),F.P(L,base,zt),F.P(0,base,zt),W,F.out);if(o.sockel)A.sand.box(F,-.05,L+.05,base-.02,base+.16,g0-.6,gm+o.sockel,[.6,.57,.5]);else A.wall.box(F,0,L,base-.02,base+.07,g0-.6,gm+.55,mul(st,.92));
  if(!o.sockel){const n=Math.max(1,Math.round(L/2.5)),bw=L/n,di=L>4.4?Math.floor(rnd(sd)*n):-1;for(let i=0;i<n;i++){const u=(i+.5)*bw;if(i===di){const w=.62;A.metal.box(F,u-w,u+w,base-.1,base+.03,G(u)-.1,G(u)+2.2,hex(['#4b3423','#2f4a3a','#5a2a22','#39434c'][Math.floor(rnd(sd+2)*4)]));A.wall.box(F,u-w-.16,u-w,base,base+.1,G(u)-.1,G(u)+2.3,st);A.wall.box(F,u+w,u+w+.16,base,base+.1,G(u)-.1,G(u)+2.3,st);A.wall.box(F,u-w-.16,u+w+.16,base,base+.12,G(u)+2.2,G(u)+2.42,st);A.wall.box(F,u-w-.1,u+w+.1,base,base+.4,G(u)-.3,G(u)+.17,mul(st,.9));}
   else if(bw>1.5&&H>2.6)fenster(A,F,u,gm+.95,Math.min(.95,bw*.45),1.25,base,sd+i,fr===WOOD?st:fr,sh);}}}
 const nB=Math.max(1,Math.round(L/(fw?1.75:2.05))),bw=L/nB,ww=Math.min(fw?.92:1,bw*(sh?.44:.52));
 const wand=(z0,z1,d)=>{A.wall.quad(F.P(0,d,z0),F.P(L,d,z0),F.P(L,d,z1),F.P(0,d,z1),W,F.out);A.wall.quad(F.P(0,0,z0),F.P(0,d,z0),F.P(0,d,z1),F.P(0,0,z1),mul(W,.92),[-F.t[0],-F.t[1],0]);A.wall.quad(F.P(L,0,z0),F.P(L,d,z0),F.P(L,d,z1),F.P(L,0,z1),mul(W,.92),[F.t[0],F.t[1],0]);A.wall.quad(F.P(0,0,z0),F.P(L,0,z0),F.P(L,d,z0),F.P(0,d,z0),mul(W,.6),[0,0,-1]);};
 for(let j=0;j<nF;j++){const z=zt+j*fh,d=dep(j);wand(z,z+fh,d);
  if(fw){for(const zz of [z+.09,z+.86,z+fh-.1])beam(A.metal,F,0,zz,L,zz,.17,d+.025,WOOD);for(let i=0;i<=nB;i++){const u=Math.max(.1,Math.min(L-.1,i*bw));beam(A.metal,F,u,z,u,z+fh,.18,d+.027,WOOD);}
   for(const [a,b] of [[.1,1],[L-.1,L-1]])beam(A.metal,F,a,z+fh-.15,b>L?L:b,z+.12,.15,d+.03,WOOD);for(let i=0;i<nB;i++){const u=(i+.5)*bw;if(j%2===f.i%2){beam(A.metal,F,u-bw*.4,z+.15,u+bw*.4,z+.8,.11,d+.022,WOOD);beam(A.metal,F,u-bw*.4,z+.8,u+bw*.4,z+.15,.11,d+.022,WOOD);}}
   for(let u=.3;u<L;u+=.8)A.metal.box(F,u,u+.17,d-ov,d+.03,z-.17,z,WOOD);}
  else if(ov>.05||j===0)A.wall.box(F,0,L,d,d+.06,z-.02,z+.14,mul(fr,.98));
  for(let i=0;i<nB;i++)fenster(A,F,(i+.5)*bw,z+.92,ww,Math.min(1.42,fh-1.3),d,sd+j*11+i*3,fr,sh,fw);}
 const d=nF?dep(nF-1):base,P=f.pts;
 if(!P){A.wall.box(F,-.05,L+.05,0,d+.32,top-.22,top-.02,mul(fr===WOOD?WOOD:W,.9));A.metal.box(F,-.05,L+.05,d+.3,d+.44,top-.12,top+.02,[.42,.33,.27]);}
 else{ // kalkan: pts = (u,z) çatı çizgisi, z bina tabanına göre
  const Q=P.map(p=>[p[0],p[1]+f.z]),zAt=u=>{for(let k=1;k<Q.length;k++)if(u<=Q[k][0]){const a=Q[k-1],b=Q[k];return a[1]+(b[1]-a[1])*(u-a[0])/((b[0]-a[0])||1);}return Q[Q.length-1][1];};
  for(let k=1;k<Q.length;k++){const a=Q[k-1],b=Q[k];if(b[0]-a[0]<.05)continue;A.wall.quad(F.P(a[0],d,top-.01),F.P(b[0],d,top-.01),F.P(b[0],d,Math.max(top,b[1])),F.P(a[0],d,Math.max(top,a[1])),W,F.out);
   const e=d+.3,c=vc;A.metal.quad(F.P(a[0],e,a[1]-.16),F.P(b[0],e,b[1]-.16),F.P(b[0],e,b[1]+.08),F.P(a[0],e,a[1]+.08),c,F.out);A.metal.quad(F.P(a[0],0,a[1]+.08),F.P(b[0],0,b[1]+.08),F.P(b[0],e,b[1]+.08),F.P(a[0],e,a[1]+.08),[.42,.25,.17],UP);A.metal.quad(F.P(a[0],d,a[1]-.16),F.P(b[0],d,b[1]-.16),F.P(b[0],e,b[1]-.16),F.P(a[0],e,a[1]-.16),mul(c,.6),[0,0,-1]);}
  A.wall.box(F,0,L,d,d+(fw?.03:.09),top-.05,top+.12,fw?WOOD:mul(fr,.98));
  const mx=Math.max(...Q.map(q=>q[1])),mu=Q.find(q=>q[1]===mx)[0];
  for(let z=top+.35,r=0;z+1.7<mx;z+=2.55,r++){let a=0,b=L;while(a<b&&zAt(a)<z+1.75)a+=.1;while(b>a&&zAt(b)<z+1.75)b-=.1;const w=b-a,n=w<1.2?0:Math.max(1,Math.floor(w/2.05));if(!n)break;for(let i=0;i<n;i++)fenster(A,F,a+w*(i+.5)/n,z+.4,.78,1.05,d,sd+r*17+i*5+90,fr,n<3&&w>2.4?sh:null,fw);
   if(fw){let a2=0,b2=L;while(a2<b2&&zAt(a2)<z+2.35)a2+=.1;while(b2>a2&&zAt(b2)<z+2.35)b2-=.1;if(b2-a2>.6)beam(A.metal,F,a2-.1,z+2.35,b2+.1,z+2.35,.17,d+.025,WOOD);let c0=0,c1=L;while(c0<c1&&zAt(c0)<z+.4)c0+=.1;while(c1>c0&&zAt(c1)<z+.4)c1-=.1;beam(A.metal,F,c0,z+.32,c1,z+.32,.13,d+.024,WOOD);for(let i=0;i<=n;i++){const u=a+w*i/n;beam(A.metal,F,u,z-.2,u,Math.min(zAt(u)-.1,z+2.35),.16,d+.027,WOOD);}}}
  if(fw){for(let k=1;k<Q.length;k++)beam(A.metal,F,Q[k-1][0],Q[k-1][1]-.24,Q[k][0],Q[k][1]-.24,.18,d+.028,WOOD);}
  if(mx-top>7.5){const z=mx-1.35;A.metal.box(F,mu-.22,mu+.22,d,d+.03,z,z+.5,[.12,.1,.09]);}}}

function modern(f){const {L,F,G}=mkFrame(f),A=acc((f.a[0]+f.b[0])/2,(f.a[1]+f.b[1])/2),top=f.z+f.ev,r=rnd(f.i*3.1);const sho=(f.sh||[]).map(s=>[s[0],1,s[1]]).sort((a,b)=>a[0]-b[0]);
 facade({s0:0,s1:L,i:f.i,c:f.c,n:f.n,top,G,F,A,SG:C.SG,bd:.85,sg:1,q:0,st:{t:MST[Math.floor(r*4)],w:MCOL[Math.floor(rnd(f.i*1.7)*5)],b:r<.75?'#8d8d88':'#c9b48f',gh:4.1,fh:3.1,bay:2.5,pw:.6,sh:.9}},sho);
 if(f.pts){haus(Object.assign({},f,{z:f.z,ev:f.ev,g:[top-.02-3,top-.02-3]}),{laden:false});}}

/* ---------- zemin ---------- */
const TX_SETT=()=>ctex(1024,1024,(g,W)=>{g.fillStyle='#4f4c49';g.fillRect(0,0,W,W);const n=4,cw=W/n,st=32;let k=0;for(let c=-1;c<=n;c++)for(let r=-6;r<40;r++){const N=9;for(let i=0;i<N;i++){const t=(i+.5)/N*2-1,x=(c+.5)*cw+t*cw/2,y=r*st+(1-t*t)*cw*.42+((c&1)?0:st*.5),a=Math.atan2(-2*t*cw*.42,cw/2);k++;const R=rnd(((c+n)%n)*97+((r+320)%32)*13+i),v=118+R*46;for(const yy of [y,y-W,y+W]){if(yy<-40||yy>W+40||x<-40||x>W+40)continue;g.save();g.translate(x,yy);g.rotate(a);g.fillStyle=`rgb(${v|0},${v-2|0},${v-5|0})`;const w=cw/N*1.08-3.5;g.beginPath();g.moveTo(-w/2+2,-st/2+2);g.lineTo(w/2-1,-st/2+3);g.lineTo(w/2-2,st/2-2);g.lineTo(-w/2,st/2-3);g.fill();g.fillStyle='rgba(255,255,255,.07)';g.fillRect(-w/2+3,-st/2+4,w-6,3);g.restore();}}}for(let i=0;i<9000;i++){g.fillStyle=`rgba(0,0,0,${rnd(i)*.12})`;g.fillRect(rnd(i*3.1)*W,rnd(i*7.3)*W,2,2);}},true);
const TX_ASPH=()=>ctex(512,512,(g,W)=>{g.fillStyle='#77756f';g.fillRect(0,0,W,W);for(let i=0;i<30000;i++){const v=70+rnd(i*1.3)*110|0;g.fillStyle=`rgba(${v},${v},${v-4},.35)`;g.fillRect(rnd(i*3.3)*W,rnd(i*7.7)*W,1+rnd(i)*2,1+rnd(i+2)*2);}for(let i=0;i<7;i++){g.strokeStyle='rgba(45,42,38,.35)';g.lineWidth=1.5;g.beginPath();let x=rnd(i)*W,y=rnd(i*5)*W;g.moveTo(x,y);for(let k=0;k<8;k++){x+=(rnd(i*9+k)-.5)*70;y+=(rnd(i*4+k)-.3)*50;g.lineTo(x,y);}g.stroke();}},true);
// kırmızı klinker (PDF [22]): dar uzun tuğla, düz sıra
const TX_KLIN=()=>ctex(512,512,(g,W)=>{g.fillStyle='#4a3a34';g.fillRect(0,0,W,W);const r=24,h=W/r;for(let j=0;j<r;j++)for(let i=0;i<8;i++){const k=j*13+i*7,w=W/8,x=(i+(j%2)*.5)*w,v=rnd(k);for(const xx of [x,x-W]){g.fillStyle=`rgb(${126+v*30|0},${82+v*20|0},${70+v*16|0})`;g.fillRect(xx+1.2,j*h+1.4,w-2.4,h-2.8);}}for(let i=0;i<8000;i++){g.fillStyle=`rgba(0,0,0,${rnd(i)*.13})`;g.fillRect(rnd(i*3.1)*W,rnd(i*7.3)*W,2,2);}},true);
const TX_GRAS=()=>ctex(512,512,(g,W)=>{g.fillStyle='#4d5a30';g.fillRect(0,0,W,W);for(let i=0;i<26000;i++){const r=rnd(i*1.7);g.fillStyle=`rgba(${70+r*60|0},${84+r*44|0},${42+r*26|0},.5)`;g.fillRect(rnd(i*3.3)*W,rnd(i*7.7)*W,1.5,2+rnd(i)*5);}},true);
const CEL=new Set();
// Stadtbahn rayları (OSM hat ekseni, 1,435 m) + istasyon önü yaya geçidi
function schienen(){const A=new Acc(),st=[.5,.5,.5],dk=[.17,.17,.18];for(const L of D.rail||[])for(let i=1;i<L.length;i++){const a=L[i-1],b=L[i],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,n=[-(b[1]-a[1])/l,(b[0]-a[0])/l];for(const s of [-.7175,.7175])for(const [w,c,h,o] of [[.11,dk,.055,Math.sign(s)*-.05],[.035,st,.062,0]]){const q=(p,e)=>[p[0]+n[0]*(s+o+e),p[1]+n[1]*(s+o+e),f0(p[0],p[1])+h];A.quad(q(a,-w),q(b,-w),q(b,w),q(a,w),c,UP);}}
 for(let k=0;k<9;k++){const v=(k-4)*1.0,q=(a,b)=>{const x=2666+a*.985-(v+b)*.17,y=2703.4+a*.17+(v+b)*.985;return[x,y,f0(x,y)+.075];};A.quad(q(-2.6,-.25),q(2.6,-.25),q(2.6,.25),q(-2.6,.25),[.86,.86,.84],UP);}
 const me=new THREE.Mesh(A.geo(),new THREE.MeshLambertMaterial({vertexColors:true,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-12}));me.receiveShadow=true;root.add(me);}
function ground(){for(const [k,tx,sc,oc] of [['asphalt',TX_ASPH(),4,[1,1,1]],['sett',TX_SETT(),4.4,[1,.99,.96]],['paving',T.TX_PAVE(),7.2,[1.03,1.0,.96]],['klinker',TX_KLIN(),2.4,[1,1,1]],['road',TX_ASPH(),4,[.62,.62,.64]],['grass',TX_GRAS(),6,[1,1,1]]]){const V=D.ground[k]||[],n=V.length/3,P=new Float32Array(n*3),N=new Float32Array(n*3),U=new Float32Array(n*2);for(let i=0;i<n;i++){const x=V[i*3],y=V[i*3+1];P[i*3]=x;P[i*3+1]=V[i*3+2]+LIFT;P[i*3+2]=-y;N[i*3+1]=1;U[i*2]=x/sc;U[i*2+1]=y/sc;if(i%3===0)CEL.add(Math.floor((x+V[i*3+3]+V[i*3+6])/3/1.25)+','+Math.floor((y+V[i*3+4]+V[i*3+7])/3/1.25));}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setAttribute('uv',new THREE.BufferAttribute(U,2));const m=new THREE.MeshLambertMaterial({map:tx,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6});m.color.setRGB(...oc);const me=new THREE.Mesh(g,m);me.receiveShadow=true;me.matrixAutoUpdate=false;root.add(me);}
 // Wilhelmsplatz: su sütununun çevresindeki boyalı çiçek (havadan fotoğraftan ölçüldü)
 {const cx=2632.3,cy=2854.6,P=[],Cc=[],z=(x,y)=>f0(x,y)+LIFT+.02,tri=(a,b,c,k)=>{if((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])<0)[b,c]=[c,b];for(const p of [a,b,c]){P.push(p[0],z(p[0],p[1])+(p[2]||0),-p[1]);Cc.push(...k);}},Q=[[2627,2865.5],[2624.4,2850.5],[2640.8,2846],[2637.5,2861.5]],gr=[.32,.55,.47],ye=[.93,.72,.2],or=[.8,.4,.14];
  const gi=(s,t)=>{const a=[Q[0][0]+(Q[3][0]-Q[0][0])*s,Q[0][1]+(Q[3][1]-Q[0][1])*s],b=[Q[1][0]+(Q[2][0]-Q[1][0])*s,Q[1][1]+(Q[2][1]-Q[1][1])*s];return[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];};for(let i=0;i<8;i++)for(let j=0;j<8;j++){const a=gi(i/8,j/8),b=gi((i+1)/8,j/8),c=gi((i+1)/8,(j+1)/8),d=gi(i/8,(j+1)/8);tri(a,b,c,gr);tri(a,c,d,gr);}
  for(let k=0;k<14;k++){const a=k/14*2*PI,r=k%2?4.2:6.2,w=k%2?.2:.24;tri([cx+Math.cos(a)*r,cy+Math.sin(a)*r,.006],[cx+Math.cos(a-w)*2.2,cy+Math.sin(a-w)*2.2,.006],[cx+Math.cos(a+w)*2.2,cy+Math.sin(a+w)*2.2,.006],ye);}for(let k=0;k<20;k++){const a=k/20*2*PI,b=(k+1)/20*2*PI;tri([cx,cy,.012],[cx+Math.cos(a)*2.4,cy+Math.sin(a)*2.4,.012],[cx+Math.cos(b)*2.4,cy+Math.sin(b)*2.4,.012],k%2?or:ye);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(Cc,3));g.computeVertexNormals();const me=new THREE.Mesh(g,new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-12}));me.receiveShadow=true;root.add(me);}}
// yürünebilir ek yüzeyler: {b:[x0,x1,y0,y1], z(x,y)->kot|null}; oyuncunun bulunduğu kata göre seçilir
C.surf=[];const topZ=(x,y,hz)=>{let best=null,over=null;for(const s of C.surf){if(x<s.b[0]||x>s.b[1]||y<s.b[2]||y>s.b[3])continue;const z=s.z(x,y);if(z===null)continue;if(z<=hz+.62){if(best===null||z>best)best=z;}else if(over===null||z<over)over=z;}return[best,over];};
const inSt=(x,y)=>{if(!D||x<2510||x>2585||y<2750||y>2825)return false;const Z=D.st.poly;let c=false;for(let i=0,j=Z.length-1;i<Z.length;j=i++)if((Z[i][1]>y)!==(Z[j][1]>y)&&x<(Z[j][0]-Z[i][0])*(y-Z[i][1])/(Z[j][1]-Z[i][1])+Z[i][0])c=!c;return c;};
C.stZ=(x,y)=>{const {a,b,z}=D.st,dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy)));return z[0]+(z[1]-z[0])*t;};
C.floorH=(x,y,hz)=>{if(!C.ready&&!(C.neckar&&C.neckar.ready))return null;const g=inSt(x,y)?C.stZ(x,y)+LIFT:CEL.has(Math.floor(x/1.25)+','+Math.floor(y/1.25))?hAt(x,y)+LIFT:null,b=topZ(x,y,hz==null?(g==null?hAt(x,y):g):hz)[0];return b!==null&&(g===null||b>g-.3)?b:g;};
// önünde bel hizasından yüksek kenar varsa geçilmez (perron yan duvarı, köprü ayağı altı serbest)
C.blocked=(x,y,z)=>{if(!C.ready&&!(C.neckar&&C.neckar.ready)||z==null)return null;const [b,o]=topZ(x,y,z);if(o!==null&&o<z+1.9&&(b===null||o-b>.62))return true;return C.wand?C.wand(x,y,z):null;};

/* ---------- ağaç, mobilya, çeşme, sur, şantiye çiti, U-Bahn çatısı ---------- */
function trees(){const TT=window.__trees;if(!TT||!TT.S)return;const by={};D.trees.forEach((t,i)=>{const si=t[3]>11?0:2,v=i%3,s=Math.max(2.1,t[3]/3.3)*(.92+rnd(i)*.16);(by[si+','+v]=by[si+','+v]||[]).push([t[0],t[1],t[2]-.06,rnd(i*5)*6.28,s,s*1.12]);col(t[0],t[1],.35);});const nm={0:'cinar',2:'hlamur'};
 for(const k in by){const [si,v]=k.split(',').map(Number),S=TT.S[si]&&TT.S[si][v]&&TT.S[si][v][typeof TOUCH!=='undefined'&&TOUCH.on?'lo':'hi'];if(!S)continue;const m=TT.mats[nm[si]];let lm=C['lm'+si];if(!lm){lm=C['lm'+si]=m.leaf.clone();TT.windPatch(lm);lm.customProgramCacheKey=()=>'koenigleaf';lm.emissive.setHex(0x2f3d1c);lm.emissiveIntensity=.04;}inst(S.trunk,m.bark,by[k],true,root);inst(S.leaf,lm,by[k],true,root);}}
function mob(){const m=C.mM=new THREE.MeshLambertMaterial({vertexColors:true}),dk=[.18,.19,.2],wd=[.52,.36,.23],by={};for(const o of D.mob)(by[o[0]]=by[o[0]]||[]).push([o[1],o[2],o[3]+.04,rnd(o[1])*3.14,1]);const cy=(a,b,h,n)=>new THREE.CylinderGeometry(a,b,h,n||12);
 const ln=D.line;const yawAt=(x,y)=>{let b=[1e9,0];for(const l of ln)for(let i=1;i<l.length;i++){const a=l[i-1],c=l[i],mx=(a[0]+c[0])/2-x,my=(a[1]+c[1])/2-y,d=mx*mx+my*my;if(d<b[0])b=[d,Math.atan2(c[1]-a[1],c[0]-a[0])];}return b[1];};
 if(by.bench){const L=[];for(let k=0;k<4;k++)L.push([new THREE.BoxGeometry(1.9,.045,.1),Tm(0,.46,-.18+k*.12),wd]);for(let k=0;k<3;k++)L.push([new THREE.BoxGeometry(1.9,.1,.04),Tm(0,.62+k*.14,-.27),wd]);for(const s of [-.8,.8])L.push([new THREE.BoxGeometry(.06,.46,.44),Tm(s,.23,0),dk],[new THREE.BoxGeometry(.06,.5,.05),Tm(s,.7,-.3),dk]);for(const b of by.bench){b[3]=yawAt(b[0],b[1]);col(b[0],b[1],.6);}inst(merge(L),m,by.bench,true,root);}
 if(by.bin)inst(merge([[cy(.22,.2,.8),Tm(0,.48,0),dk],[cy(.25,.25,.06),Tm(0,.9,0),[.3,.31,.32]]]),m,by.bin,true,root);
 if(by.column){const bl=[.07,.13,.4];inst(merge([[cy(.68,.68,2.7,20),Tm(0,1.75,0),[.88,.87,.84]],[cy(.95,1,.42,20),Tm(0,.21,0),bl],[cy(.84,.84,.55,20),Tm(0,3.35,0),bl],[new THREE.SphereGeometry(.82,20,8,0,7,0,PI/2),Tm(0,3.6,0,0,0,0,1,.55,1),bl],[cy(.69,.69,.9,20),Tm(0,1.35,0),[.5,.2,.16]],[cy(.692,.692,.55,20),Tm(0,2.35,0),[.16,.16,.17]]]),m,by.column,true,root);for(const b of by.column)col(b[0],b[1],.7);}
 // Altstadt feneri: ince direk + camlı başlık (biçim Annahme)
 const LL=D.lamp.map(l=>[l[0],l[1],l[2]+.03,rnd(l[0])*.5,1]);inst(merge([[cy(.1,.14,.7,10),Tm(0,.35,0),dk],[cy(.045,.06,3.5,8),Tm(0,2.3,0),dk],[cy(.2,.05,.12,8),Tm(0,4.06,0),dk],[cy(.05,.3,.22,8),Tm(0,4.68,0),dk]]),m,LL,true,root);C.lampM=new THREE.MeshLambertMaterial({color:0xf4ecd8,emissive:0xffcf94,emissiveIntensity:0});inst(cy(.22,.15,.46,8).applyMatrix4(Tm(0,4.34,0)),C.lampM,LL,false,root);for(const l of LL)col(l[0],l[1],.2);
 for(const l of D.lamp){const A=acc(l[0],l[1]).glow,P=(u,v)=>[l[0]+u,l[1]+v,f0(l[0]+u,l[1]+v)+LIFT+.04];A.quad(P(-4.5,-4.5),P(4.5,-4.5),P(4.5,4.5),P(-4.5,4.5),[1,1,1],UP,[[.51,.02],[.99,.02],[.99,.98],[.51,.98]]);}
 const at=(x,y,L,r,s)=>{const me=new THREE.Mesh(merge(L),m);me.position.set(x,f0(x,y)+LIFT,-y);me.castShadow=me.receiveShadow=true;if(s)me.rotation.y=s;root.add(me);col(x,y,r);return me;};
 const wat=C.wat=new THREE.MeshLambertMaterial({color:0x5f7f86,transparent:true,opacity:.85}),pool=(x,y,r,h)=>{const w=new THREE.Mesh(new THREE.CircleGeometry(r,28),wat);w.rotation.x=-PI/2;w.position.set(x,f0(x,y)+LIFT+h,-y);root.add(w);},sd=[.72,.6,.46],lath=(p,n)=>new THREE.LatheGeometry(p.map(v=>new THREE.Vector2(v[0],v[1])),n||32),br=[.3,.27,.2];
 // Alte Stadtmauer (~1490): moloz taş, 5 m (OSM)
 for(const [hh,L] of D.wall){if(hh<1)continue;for(let i=1;i<L.length;i++){const a=L[i-1],b=L[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<.4)continue;const {F}=mkFrame({a,b,g:[0,0]}),z=Math.min(a[2],b[2]);acc(a[0],a[1]).sand.box(F,-.3,l+.3,-.45,.45,z-.6,z+hh,[.72,.66,.58]);acc(a[0],a[1]).sand.box({P:(u,d,zz)=>F.P(u,-d,zz),t:F.t,out:[-F.out[0],-F.out[1],0]},-.3,l+.3,.45,.46,z-.6,z+hh,[.72,.66,.58]);for(let u=0;u<=l;u+=.8)col(a[0]+F.t[0]*u,a[1]+F.t[1]*u,.5);}}
 // Wilhelmsplatz/Badstraße şantiyesi: çit (OSM landuse=construction, havadan fotoğrafta boş arsa)
 for(let i=1;i<D.fence.length;i++){const a=D.fence[i-1],b=D.fence[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l>4||l<.5)continue;const {F}=mkFrame({a,b,g:[0,0]}),z=Math.min(a[2],b[2]),A=acc(a[0],a[1]).metal,c=i%9===4?[.78,.45,.12]:[.8,.81,.79];A.box(F,.02,l-.02,-.04,.04,z-.3,z+2.1,c);A.box({P:(u,d,zz)=>F.P(u,-d,zz),t:F.t,out:[-F.out[0],-F.out[1],0]},.02,l-.02,.04,.05,z-.3,z+2.1,mul(c,.9));A.box(F,-.05,.05,-.08,.08,z-.3,z+2.25,[.35,.36,.37]);col((a[0]+b[0])/2,(a[1]+b[1])/2,1);col(a[0],a[1],.8);}
}

/* ---------- özel tabela: yazı, zemin, renk (logo yok). bg=null: harfler tek başına ---------- */
const TAF=[],TRW=16;C.tafel=(A,F,u,z,w,d,t,bg,fg,font)=>{const key=[t,bg,fg,font].join('|');let k=TAF.findIndex(q=>q.key===key);if(k<0){k=TAF.length;TAF.push({key,t,bg,fg,font});}const c=k%2,r=Math.floor(k/2),h=w/8,U=[c/2+.001,1-(r+1)/TRW+.002,(c+1)/2-.001,1-r/TRW-.002];A.taf.quad(F.P(u-w/2,d,z-h/2),F.P(u+w/2,d,z-h/2),F.P(u+w/2,d,z+h/2),F.P(u-w/2,d,z+h/2),[1,1,1],F.out,[[U[0],U[1]],[U[2],U[1]],[U[2],U[3]],[U[0],U[3]]]);};
function mkTafel(){const t=ctex(2048,2048,(g,W,H)=>{TAF.forEach((q,k)=>{const x=(k%2)*1024,y=Math.floor(k/2)*128;if(q.bg){g.fillStyle=q.bg;g.fillRect(x,y,1024,128);}g.fillStyle=q.fg;g.textAlign='center';g.textBaseline='middle';let fs=104;do{g.font=(q.font||'bold {}px Arial,Helvetica,sans-serif').replace('{}',fs);fs-=3;}while(g.measureText(q.t).width>980&&fs>20);g.fillText(q.t,x+512,y+68);});});return t;}
// kırmızı-sarı kumtaşı bloklar (Stadtkirche köşe ve pencere taşları, PDF s. 24)
const TX_QUAD=()=>ctex(512,512,(g,W)=>{g.fillStyle='#8a7a66';g.fillRect(0,0,W,W);const P=['#9a7061','#b59d78','#a68a68','#bfae8e','#87635a','#b09672','#a99474'];let k=0;for(let r=0;r<9;r++){let x=-(r%2)*40;while(x<W){const w=55+rnd(k*3)*70;g.fillStyle=P[Math.floor(rnd(k*1.7+r)*7)];for(const xx of [x,x-W])g.fillRect(xx+1.5,r*W/9+1.5,w-3,W/9-3);x+=w;k++;}}for(let i=0;i<9000;i++){g.fillStyle=`rgba(0,0,0,${rnd(i)*.1})`;g.fillRect(rnd(i*3.1)*W,rnd(i*7.3)*W,2,2);}},true);
const API=C.api={acc,mkFrame,beam,fenster,haus,Acc,shopRow,merge,Tm,inst,ctex,rnd,hex,mul,UP,PI,LIFT,root,col,f0,sgUV,facade,get D(){return D;},tafel:C.tafel};

/* ---------- kurulum: oyuncu yaklaşınca ---------- */
function build(j){D=j;const t0=performance.now();C.SG={};const nm=[['Bahnhof Bad Cannstatt','#24303c']];const bg=n=>SC[n]||['#26282c','#2f3b46','#3d2f2a','#4a1f22','#21392f','#e6e2d8'][Math.floor(rnd(n.length*7.3+n.charCodeAt(0))*6)];
 for(const n of ["McDonald's",'Rossmann Express','Glora Kaffeehaus','Kamps'])nm.push([n,bg(n)]);for(const f of j.front)for(const s of f.sh||[])nm.push([s[1],bg(s[1])]);const sgT=T.buildSigns(nm,C.SG);
 // Marktstraße'ye bakan cephe mi (dükkân zemini)
 const near=(x,y)=>{let b=1e9;for(const l of j.line)for(let i=1;i<l.length;i++){const a=l[i-1],c=l[i],dx=c[0]-a[0],dy=c[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1)));b=Math.min(b,Math.hypot(a[0]+dx*t-x,a[1]+dy*t-y));}return b;};
 for(const f of j.front){if(f.c==='9_-4'&&f.i===30&&f.pts){f.ev=5.7;f.pts=[[0,5.7],[5.6,12.7],[9.2,12.7],[12,8.8]];}   // Klösterle: Halbwalm kalkanı (LoD2 çatı köşeleri)
  if(f.c==='9_-4'&&(f.i===109||f.i===220)||f.c==='10_-3'&&(f.i===72||f.i===56))continue;f.vis=near((f.a[0]+f.b[0])/2,(f.a[1]+f.b[1])/2)<9;f.old=!!f.pts&&!area(f);try{if(f.c==='9_-4'&&f.i===205){C.treppe&&C.treppe(f);continue;}if(f.c==='10_-3'&&f.i===83||f.c==='9_-3'&&f.i===109)continue;if(f.c==='9_-4'&&f.i===81)haus(f,{fw:0,laden:false,w:'#e9e2d2'});else if(area(f)||MOD[f.n]||f.ev>14.5&&!f.pts)modern(f);else haus(f);}catch(e){console.error('Cannstatt cephe',f.n,e);}}
 for(const fn of [ground,schienen,trees,mob].concat(C.mods))try{fn(API);}catch(e){console.error('Cannstatt',fn.name,e);}
 const mt={},L=(o)=>new THREE.MeshLambertMaterial(o),shT=T.TX_SHOP();mt.wall=L({vertexColors:true,map:T.TX_WALL()});mt.sand=L({vertexColors:true,map:T.TX_SAND()});mt.quad=L({vertexColors:true,map:TX_QUAD()});mt.taf=L({map:C.tafT||(C.tafT=mkTafel()),emissive:0xffffff,emissiveMap:C.tafT,emissiveIntensity:.15,alphaTest:.5});mt.inn=new THREE.MeshBasicMaterial({vertexColors:true});if(typeof NIGHT!=='undefined'&&NIGHT.skip)NIGHT.skip(mt.inn);mt.win=L({vertexColors:true,map:T.TX_WIN()});if(typeof NIGHT!=='undefined'&&NIGHT.windowGlow)NIGHT.windowGlow(mt.win,{cell:[2.05,2.75],frac:.2});mt.shop=L({map:shT,emissive:0xffffff,emissiveMap:shT,emissiveIntensity:.25});mt.sign=L({map:sgT,emissive:0xffffff,emissiveMap:sgT,emissiveIntensity:.2});mt.metal=L({vertexColors:true});
 mt.glow=new THREE.MeshBasicMaterial({map:T.TX_GLOW(),color:0xffc98a,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-12});if(typeof NIGHT!=='undefined'&&NIGHT.skip)NIGHT.skip(mt.glow);
 const ML=[];let tr=0;for(const a of ACCS.values())for(const n of NMS){if(!a[n].p.length)continue;const me=new THREE.Mesh(a[n].geo(),mt[n]);tr+=a[n].p.length/9;me.castShadow=(n==='wall'||n==='sand'||n==='quad')&&!(typeof TOUCH!=='undefined'&&TOUCH.on&&n==='quad');me.receiveShadow=n!=='shop'&&n!=='sign'&&n!=='glow'&&n!=='inn';me.matrixAutoUpdate=false;me.userData.k=a.k;me.userData.n=n;root.add(me);ML.push(me);a[n]=null;}
 ACCS.clear();
 root.traverse(o=>{const m=o.material;if(m&&!m.userData.kk&&m.onBeforeCompile.toString().length<40&&!Object.prototype.hasOwnProperty.call(m,'customProgramCacheKey')){m.userData.kk=1;m.customProgramCacheKey=()=>'koenig1';}});
 try{root.traverse(o=>{if(o.material&&NIGHT.patchMat)NIGHT.patchMat(o.material);});}catch(e){}
 C.tick=()=>{const n=(typeof NIGHT!=='undefined'&&NIGHT.U&&NIGHT.U.uNight)?NIGHT.U.uNight.value:0;mt.shop.emissiveIntensity=.22+.75*n;mt.sign.emissiveIntensity=.18+.9*n;mt.taf.emissiveIntensity=.12+.6*n;mt.glow.opacity=.95*n;if(C.lampM)C.lampM.emissiveIntensity=2.2*n;const cx=camera.position.x,cy=-camera.position.z,far=typeof TOUCH!=='undefined'&&TOUCH.on?210:520;for(const m of ML){const d=Math.hypot(m.userData.k[0]-cx,m.userData.k[1]-cy);m.visible=d<far+100;}if(C.far)for(const f of C.far)f[0].visible=Math.hypot(f[1]-cx,f[2]-cy)<(far>300?190:100);};
 C.tris=tr;C.ms=Math.round(performance.now()-t0);C.ready=true;C.tick();}
let loading=false;
setInterval(()=>{const d=Math.hypot(camera.position.x-C.c[0],-camera.position.z-C.c[1]);if(!C.ready){if(!loading&&d<(TEL.on?450:900)&&TEL.izin('Cannstatt',5e3)){loading=true;fetch('data/cannstatt.json').then(r=>{if(!r.ok)throw r.status;return r.json();}).then(build).catch(e=>{console.error('Cannstatt verisi yüklenemedi',e);setTimeout(()=>loading=false,8000);});}return;}root.visible=d<1000;if(root.visible)C.tick();},400);
})();