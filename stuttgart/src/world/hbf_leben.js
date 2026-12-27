/* Hbf önü yaşamı (oynanis ajanı): Arnulf-Klett-Platz yayaları + SSB otobüsleri + taksiler + genel araçlar.
 *
 * Genel API (window.HBF_LEBEN): .stats() ms/kare ve sayılar · .peds/.cars (debug) · .nodes (yaya düğümleri) · .road (yol orta hattı)
 * Ayar: __settings.life (0 kapalı · 1 az · 2 tam) strassenleben.js ile birlikte; ara sahnede ve yer altında gizlenir. Oyuncu Hbf'den >230 m uzaktaysa hiç çalışmaz.
 *
 * VERİ: yol orta hattı DOP20 ext karosundan (assets/aerial/ext/tile_3_2/4_2) elle sayısallaştırıldı (şerit sayısı/yönü fotoğraftan tahmin, EMİN DEĞİL:
 * 3+3 şerit; sağ el trafiği; City-Ring Schillerstraße/Arnulf-Klett-Platz'dan Dezember 2026'da hâlâ araç geçiyor, docs/hbf-recherche.md).
 * Taksi durağı (Bonatzbau önü) ve otobüs durağı konumları ANNAHME (Recherche: "Taxistand vor dem Bonatzbau"; Bus-Haltestelle genaue Yeri bilinmiyor).
 * Merdiven/giriş: HBF_UG.entrances (Klett-Passage inişleri) ve hbfToWorld çerçevesi (Schalterhalle kapıları: Annahme).
 * Araçlar: SSB otobüsü = nötr sarı-gri, logosuz. Taksi = açık krem. Gerçek logo/yazı yok.
 * Yaya figürü strassenleben.js'in (IIFE içinde, dışarı açık değil) "uzak yaya" figürüyle aynı oran/palet; kod kopya (o dosya değiştirilmedi). */
(function(){
'use strict';
if(typeof scene==='undefined'||typeof THREE==='undefined'||typeof HBF_ENTRANCES==='undefined'||typeof hbfToWorld==='undefined')return;
const SET=window.__settings;if(SET.life===undefined)SET.life=2;
const PI=Math.PI,TAU=PI*2,clamp=(x,a,b)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t;
let _seed=20261223;const rnd=()=>(_seed=(_seed*16807)%2147483647)/2147483647,R=(a,b)=>a+(b-a)*rnd(),pick=a=>a[Math.floor(rnd()*a.length)];
// Yaya/araç zemini oyuncunun katından BAĞIMSIZ olmalı (groundH oyuncunun yüksekliğine göre kat seçer): yalnız arazi + merdiven ağzı profili.
const gH=(x,y)=>{const g=typeof ubGroundH==='function'?ubGroundH(x,y):null;return g!=null?g:hAt(x,y);};
const nowH=()=>((SET.time%24)+24)%24,rain=()=>SET.rain||0;
const night=()=>(typeof NIGHT!=='undefined'&&NIGHT.U&&NIGHT.U.uNight)?NIGHT.U.uNight.value:0;
const HB={peds:[],cars:[],nodes:{},road:null,active:false,_ms:0,_n:0,_max:0};window.HBF_LEBEN=HB;
const CEN=hbfToWorld(25,10),ACT_R=230;
const tmpE=new THREE.Euler(),tmpV=new THREE.Vector3(),tmpS=new THREE.Vector3(1,1,1),tmpC=new THREE.Color(),tmpQ=new THREE.Quaternion();
const UP=new THREE.Vector3(0,1,0);
const M4=()=>new THREE.Matrix4();
const mB=M4(),mT=M4(),mR=M4(),mX=M4();

/* ---------- geometri yardımcıları (vertex color) ---------- */
function Geo(){this.P=[];this.N=[];this.C=[];}
Geo.prototype.add=function(g,x,y,z,col,rx){g=g.index?g.toNonIndexed():g;if(rx)g.rotateX(rx);g.translate(x,y,z);const p=g.attributes.position.array,n=g.attributes.normal.array;
 for(let i=0;i<p.length;i++){this.P.push(p[i]);this.N.push(n[i]);}for(let i=0;i<p.length/3;i++)this.C.push(col[0],col[1],col[2]);return this;};
Geo.prototype.box=function(w,h,d,x,y,z,col){return this.add(new THREE.BoxGeometry(w,h,d),x,y,z,col);};
Geo.prototype.wheel=function(r,x,y,z,col){return this.add(new THREE.CylinderGeometry(r,r,0.22,10),x,y,z,col,PI/2);};
Geo.prototype.build=function(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.N,3));g.setAttribute('color',new THREE.Float32BufferAttribute(this.C,3));g.computeBoundingSphere();return g;};
const WH=[1,1,1],GL=[0.07,0.085,0.1],DK=[0.12,0.12,0.13],TY=[0.05,0.05,0.055];

/* ---------- yaya figürü ---------- */
const PCAP=44;
const pedMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:0.85,metalness:0,side:THREE.DoubleSide});
function gTorso(){const g=new Geo();g.box(0.42,0.58,0.24,0,1.13,0,WH).box(0.1,0.58,0.13,0.27,1.1,0,WH).box(0.1,0.58,0.13,-0.27,1.1,0,WH);return g.build();}
function gLeg(sx){const g=new Geo();   // sx: kalça ofseti (yer altı figüründe 0, ofset matriste)
 g.box(0.17,0.78,0.2,sx*0.1,-0.4,0,WH).box(0.17,0.09,0.28,sx*0.1,-0.83,0.03,[0.09,0.08,0.08]);return g.build();}
function gHead(){const g=new THREE.SphereGeometry(0.115,7,5);g.translate(0,1.64,0);const n=g.toNonIndexed(),p=n.attributes.position,c=[];
 for(let i=0;i<p.count;i++){const hair=(p.getY(i)>1.665)||(p.getZ(i)<0&&p.getY(i)>1.6);c.push(hair?0.16:1,hair?0.12:1,hair?0.09:1);}n.setAttribute('color',new THREE.Float32BufferAttribute(c,3));return n;}
function gUmb(){const g=new Geo();g.add(new THREE.ConeGeometry(0.55,0.22,9,1,true),0,2.02,0,WH).box(0.02,0.75,0.02,0,1.7,0,[0.1,0.1,0.1]);return g.build();}
function gCase(){const g=new Geo();g.box(0.26,0.55,0.4,0,0.3,0,WH).box(0.05,0.3,0.05,0,0.7,-0.12,[0.15,0.15,0.16]).box(0.27,0.04,0.41,0,0.2,0,[0.12,0.12,0.12]);return g.build();}
const root=new THREE.Group();root.name='hbf-leben';scene.add(root);
const PM={};
for(const [k,g] of [['torso',gTorso()],['legL',gLeg(1)],['legR',gLeg(-1)],['head',gHead()],['umb',gUmb()],['case',gCase()]]){
 const m=new THREE.InstancedMesh(g,pedMat,PCAP);m.frustumCulled=false;m.count=0;m.castShadow=false;m.receiveShadow=false;m.userData.noAO=true;m.name='hbf-yaya-'+k;
 m.setColorAt(0,tmpC.setRGB(1,1,1));root.add(m);PM[k]=m;}
const SKINS=['#f3d2b4','#e8bf9c','#d9a982','#c09377','#a06f4e','#7a4e33','#5a3a2a'],SKINW=[.2,.25,.2,.14,.1,.07,.04];
const SHIRT=['#1c2335','#2a2d33','#3b3f46','#c0392b','#2e6f95','#3f7a4a','#e0a526','#6b4f9e','#8c8f94','#d9d4c7','#e45d3a','#2fa3c7','#f4d04b','#e8ecf2','#bcd0e6','#37445a','#6b2f2f','#355a45'];
const PANTS=['#23262c','#2d3140','#3a3c40','#2b3d5c','#1f1f1f','#4b4b4b','#6b5a45','#b8a98a','#2f3f5a','#51473b'];
const UMBC=['#111418','#1d2a4a','#7b1f24','#2c5f3f','#c9a227','#5b3a7a','#d86a2b','#3a3f46'];
const CASEC=['#1d2a4a','#2a2a2a','#7b1f24','#3a5a8a','#8c8f94','#c0392b','#2c5f3f'];
const hc=h=>new THREE.Color(parseInt(h.slice(1),16));
function wpick(a,w){let r=rnd()*w.reduce((x,y)=>x+y,0);for(let i=0;i<a.length;i++){r-=w[i];if(r<=0)return a[i];}return a[0];}

/* ---------- araç modelleri ---------- */
const CAP_BUS=4,CAP_TAXI=8,CAP_CAR=16,CAP_LIGHT=(CAP_BUS+CAP_TAXI+CAP_CAR)*4;
function carGeo(L,W,H,cab0,cab1,bh){const g=new Geo();g.box(L,bh-0.28,W,0,(bh+0.28)/2,0,WH).box(L*0.96,0.12,W*0.92,0,0.3,0,DK);
 const cl=L*(cab1-cab0),cx=-L/2+L*(cab0+cab1)/2;g.box(cl,H-bh,W*0.86,cx,(bh+H)/2,0,GL).box(cl*0.8,0.05,W*0.8,cx-0.05,H,0,WH);
 for(const x of [-L*0.3,L*0.3])for(const s of [-1,1])g.wheel(0.31,x,0.31,s*(W/2-0.1),TY);return g.build();}
function taxiGeo(){const g=new Geo(),L=4.95,W=1.86,cr=[0.95,0.91,0.78];g.box(L,0.64,W,0,0.6,0,cr).box(L*0.96,0.12,W*0.92,0,0.3,0,DK);
 g.box(L*0.5,0.5,W*0.86,-0.2,1.17,0,GL).box(L*0.42,0.05,W*0.8,-0.25,1.46,0,cr).box(0.5,0.12,0.2,-0.2,1.56,0,[1,0.95,0.7]);
 for(const x of [-1.5,1.5])for(const s of [-1,1])g.wheel(0.31,x,0.31,s*(W/2-0.1),TY);return g.build();}
function busGeo(){const g=new Geo(),L=12,W=2.55,Y=[0.84,0.78,0.5],Gy=[0.55,0.56,0.58];
 g.box(L,0.95,W,0,0.95,0,Y).box(L,0.3,W,0,0.35,0,DK).box(L*0.97,1.1,W*1.01,0,1.95,0,GL).box(L,0.2,W,0,2.58,0,Y).box(L*0.94,0.22,W*0.86,0,2.8,0,Gy);
 for(const x of [-2.6,-0.4,4.2])g.box(1.1,1.5,W*1.02,x,1.35,0,[0.3,0.32,0.34]);
 for(const x of [-4.2,1.5,4.6])for(const s of [-1,1])g.wheel(0.5,x,0.5,s*(W/2-0.1),TY);return g.build();}
const vMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:0.4,metalness:0.35});
const VM={};if(typeof ARABA!=='undefined')ARABA.parlat(vMat);
for(const [k,g,cap] of [['bus',busGeo(),CAP_BUS],['taxi',typeof ARABA!=='undefined'?ARABA.model('taxi',{L:4.95,W:1.86,H:1.47}):taxiGeo(),CAP_TAXI],['car',typeof ARABA!=='undefined'?ARABA.yap('kombi',4.6,1.82,1.45):carGeo(4.6,1.82,1.45,0.3,0.82,0.92),CAP_CAR]]){
 const m=new THREE.InstancedMesh(g,vMat,cap);m.frustumCulled=false;m.count=0;m.castShadow=true;m.receiveShadow=true;m.name='hbf-arac-'+k;m.setColorAt(0,tmpC.setRGB(1,1,1));root.add(m);VM[k]=m;}
const lightMat=new THREE.MeshBasicMaterial({color:0xffffff});if(typeof NIGHT!=='undefined'&&NIGHT.skip)NIGHT.skip(lightMat);
const lightMesh=new THREE.InstancedMesh(new THREE.BoxGeometry(0.04,0.045,0.22),lightMat,CAP_LIGHT);lightMesh.frustumCulled=false;lightMesh.count=0;lightMesh.setColorAt(0,tmpC.setRGB(1,1,1));root.add(lightMesh);
const CARCOL=[[0x16181b,.24],[0xc8ccd0,.22],[0xeeeeee,.18],[0x2b3a52,.1],[0x8d9296,.1],[0x7b1f24,.06],[0x5b6770,.1]];
const carCol=()=>{let r=rnd();for(const [c,w] of CARCOL){r-=w;if(r<=0)return new THREE.Color(c);}return new THREE.Color(0xc8ccd0);};
const VLEN={bus:12,taxi:4.95,car:4.6};

/* ---------- yol: orta hat + şeritler ---------- */
const CL=[[-90,652],[-56,631],[-14,604],[46,568],[75,553],[100,542],[128,530],[174,510],[227,482],[281,455]];   // refüj ekseni, data/hbf_strasse.json ile hizalı
function resample(pts,step){const X=[],Y=[];let acc=0,nx=0;for(let i=1;i<pts.length;i++){const ax=pts[i-1][0],ay=pts[i-1][1],bx=pts[i][0],by=pts[i][1],l=Math.hypot(bx-ax,by-ay);
  while(nx<=acc+l){const t=(nx-acc)/l;X.push(ax+(bx-ax)*t);Y.push(ay+(by-ay)*t);nx+=step;}acc+=l;}return {X,Y};}
function offs(pts,off){const o=[];for(let i=0;i<pts.length;i++){const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)];let tx=b[0]-a[0],ty=b[1]-a[1];const l=Math.hypot(tx,ty)||1;tx/=l;ty/=l;o.push([pts[i][0]+ty*off,pts[i][1]-tx*off]);}return o;}   // off>0 = yürüyüş yönünün SAĞI
const LOFF=[2.6,5.6,8.8];
const LANES=[];HB.lanes=LANES;
(function(){const rs=resample(CL,2),base=rs.X.map((x,i)=>[x,rs.Y[i]]);HB.road=base;
 for(const dir of [1,-1]){const pts=dir>0?base:base.slice().reverse();
  LOFF.forEach((off,li)=>{const op=offs(pts,off),X=op.map(p=>p[0]),Y=op.map(p=>p[1]),S=[0];for(let i=1;i<X.length;i++)S.push(S[i-1]+Math.hypot(X[i]-X[i-1],Y[i]-Y[i-1]));
   LANES.push({id:(dir>0?'SE':'NW')+li,dir,li,X,Y,S,L:S[S.length-1],cars:[],vmax:li===0?12:li===1?11:9.5});});}})();
const LNW2=LANES.find(l=>l.id==='NW2');
const lanePos=(l,s,o)=>{s=clamp(s,0,l.L);const n=l.S.length;let lo=0,hi=n-1;while(hi-lo>1){const m=(lo+hi)>>1;if(l.S[m]<=s)lo=m;else hi=m;}
 const t=(s-l.S[lo])/Math.max(1e-6,l.S[hi]-l.S[lo]);o.x=lerp(l.X[lo],l.X[hi],t);o.y=lerp(l.Y[lo],l.Y[hi],t);o.a=Math.atan2(l.Y[hi]-l.Y[lo],l.X[hi]-l.X[lo]);return o;};
const projS=(l,x,y)=>{let b=1e9,bs=0;for(let i=0;i<l.X.length;i++){const d=(l.X[i]-x)**2+(l.Y[i]-y)**2;if(d<b){b=d;bs=l.S[i];}}return bs;};
function distRoad(x,y){let b=1e9;const r=HB.road;for(let i=1;i<r.length;i++){const ax=r[i-1][0],ay=r[i-1][1],bx=r[i][0],by=r[i][1],dx=bx-ax,dy=by-ay,t=clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy),0,1);b=Math.min(b,Math.hypot(x-ax-dx*t,y-ay-dy*t));}return b;}
const ROAD_HW=12.4;
HB.inRoad=(x,y)=>x>-100&&x<290&&y>440&&y<670&&distRoad(x,y)<ROAD_HW;   // strassenleben.js yayaları da caddeden uzak tutar
const walkable=(x,y)=>distRoad(x,y)>ROAD_HW&&!blocked(x,y);
// durak konumları (ANNAHME): taksi kuyruğu Schalterhalle önünde (ön burun S_TAXI), otobüs durağı kuyruğun SE tarafında
const S_TAXI=projS(LNW2,...hbfToWorld(2,11));
const S_BUS=projS(LNW2,...hbfToWorld(62,11));
const GAP=2.2;

/* ---------- yaya düğümleri ---------- */
function snapWalk(x,y,maxR){if(walkable(x,y))return [x,y];for(let r=1.2;r<=(maxR||9);r+=1.2)for(let k=0;k<12;k++){const a=k*TAU/12,px=x+Math.cos(a)*r,py=y+Math.sin(a)*r;if(walkable(px,py))return [px,py];}return null;}
const NODES=HB.nodes;
const sideOf=(x,y)=>((x-CL[2][0])*(CL[3][1]-CL[2][1])-(y-CL[2][1])*(CL[3][0]-CL[2][0]))>0;
function buildNodes(){
 const ok=(id,x,y,extra)=>{const p=snapWalk(x,y);if(p)NODES[id]=Object.assign({x:p[0],y:p[1],id},extra||{});};
 const H=(u,w)=>hbfToWorld(u,w);
 ok('door1',...H(22,5),{door:true});ok('door2',...H(-48,5),{door:true});ok('door3',...H(-12,5),{door:true});
 ok('taxi',...H(1,7.5));ok('bus',...H(60,8));
 ok('wait1',...H(35,6.5));ok('wait2',...H(-25,6.5));ok('wait3',...H(8,6));ok('wait4',...H(48,7));
 ok('koenig',-14,520);   // Königstraße başı: ANNAHME
 NODES.stairs=[];
 const ents=(typeof HBF_UG!=='undefined'&&HBF_UG.entrances)||[];
 for(const e of ents){if(e.cx===undefined)continue;const cr=Math.cos(e.rot),sr=Math.sin(e.rot),L=e.l||8.8,D=e.depth||5;
  const top=[e.cx-cr*(L/2),e.cy-sr*(L/2)],bot=[top[0]+cr*8.4,top[1]+sr*8.4];
  const pre=snapWalk(top[0]-cr*2.5,top[1]-sr*2.5,5);if(!pre)continue;
  NODES.stairs.push({id:e.id,top,bot,pre,D,sw:!sideOf(top[0],top[1])});}
 NODES.ready=NODES.stairs.length>0;}

/* ---------- yayalar ---------- */
const PEDS=HB.peds;
function hbfDens(h){const k=[[0,.12],[4,.1],[5.5,.35],[7,.95],[8.5,1],[10,.65],[12,.6],[14,.6],[16,.85],[17.5,1],[19,.9],[21,.5],[23,.25],[24,.12]];
 for(let i=1;i<k.length;i++)if(h<=k[i][0]){const a=k[i-1],b=k[i];return lerp(a[1],b[1],(h-a[0])/(b[0]-a[0]));}return .12;}
function newPed(){return {x:0,y:0,z:0,a:0,v:0,vw:R(1.1,1.5),path:[],pi:0,state:'walk',wait:0,ph:R(0,TAU),umb:rnd()<0.68,run:false,hasCase:false,end:'wander',
 shirt:hc(pick(SHIRT)),pants:hc(pick(PANTS)),skin:hc(wpick(SKINS,SKINW)),umbC:hc(pick(UMBC)),caseC:hc(pick(CASEC)),sc:R(0.93,1.06),stuck:0,D:0,chk:Math.floor(R(0,4)),stair:null,stTop:null,stBot:null};}
const jit=(p,r)=>[p.x+R(-r,r),p.y+R(-r,r)];
function spawnFlow(){const N=NODES,st=N.stairs,r=rnd(),p=newPed();
 if(!st.length||!N.door1)return null;
 const stN=st.filter(s=>!s.sw),stS=st.filter(s=>s.sw);
 const door=()=>pick([N.door1,N.door1,N.door2,N.door3].filter(Boolean));
 const wander=()=>pick([N.wait1,N.wait2,N.wait3,N.wait4].filter(Boolean));
 const sN=stN.length?stN:st;
 if(r<0.30){const s=pick(sN);p.state='emerge';p.D=s.D;p.stTop=s.top;p.stBot=s.bot;p.x=s.bot[0];p.y=s.bot[1];p.hasCase=rnd()<0.5;p.run=rnd()<0.15;
  const tgt=pick([door(),door(),N.taxi,N.bus].filter(Boolean));p.end=tgt.door?'door':tgt===N.taxi?'taxi':'bus';p.path=[s.pre,jit(tgt,1.2)];return p;}
 if(r<0.45&&stS.length&&N.koenig){const s=pick(stS);p.state='emerge';p.D=s.D;p.stTop=s.top;p.stBot=s.bot;p.x=s.bot[0];p.y=s.bot[1];p.hasCase=rnd()<0.35;p.path=[s.pre,jit(N.koenig,2.5)];p.end='gone';return p;}
 if(r<0.62){const d=door();p.x=d.x+R(-1.5,1.5);p.y=d.y+R(-1.5,1.5);p.hasCase=rnd()<0.55;p.run=rnd()<0.18;
  if(rnd()<0.65){const s=pick(sN);p.path=[s.pre];p.end='down';p.stair=s;}else{const t=rnd()<0.5?N.taxi:N.bus;p.path=[jit(t,1.2)];p.end=t===N.taxi?'taxi':'bus';}return p;}
 if(r<0.74&&N.koenig&&stS.length){const s=pick(stS);p.x=N.koenig.x+R(-3,3);p.y=N.koenig.y+R(-3,3);p.hasCase=rnd()<0.3;p.path=[s.pre];p.end='down';p.stair=s;return p;}
 if(r<0.88){const w=wander(),d=door();p.x=w.x+R(-4,4);p.y=w.y+R(-4,4);p.hasCase=rnd()<0.6;p.run=rnd()<0.2;p.path=[jit(d,1.2),[d.x,d.y]];p.end='door';return p;}
 const w=rnd()<0.5?N.taxi:N.bus;p.x=w.x+R(-3,3);p.y=w.y+R(-3,3);p.state='wait';p.wait=R(4,30);p.hasCase=rnd()<0.6;p.path=[jit(w,1.5)];p.end=w===N.taxi?'taxi':'bus';return p;}
const maxPeds=()=>SET.life>=2?40:SET.life>=1?16:0;
function stepPeds(dt){const tgt=Math.round(maxPeds()*hbfDens(nowH())*(1-0.25*rain()));
 HB._spT=(HB._spT||0)-dt;
 if(HB._spT<=0&&PEDS.length<tgt&&PEDS.length<PCAP&&NODES.ready){HB._spT=0.18;for(let k=0;k<3;k++){const p=spawnFlow();if(!p)continue;
   if(p.state==='emerge')p.z=gH(p.x,p.y)-p.D;else{if(!walkable(p.x,p.y)){const s=snapWalk(p.x,p.y,6);if(!s)continue;p.x=s[0];p.y=s[1];}p.z=gH(p.x,p.y);}
   PEDS.push(p);break;}}
 for(let i=PEDS.length-1;i>=0;i--){const p=PEDS[i];
  if(Math.hypot(p.x-CEN[0],p.y-CEN[1])>ACT_R+40){PEDS.splice(i,1);continue;}
  if(p.state==='wait'){p.wait-=dt;p.v=0;if(p.wait<=0){p.state='walk';p.pi=0;if(p.end==='taxi'||p.end==='bus'){p.end='gone';p.path=[];}}continue;}
  if(p.state==='emerge'||p.state==='sinkdown'){
   const s=p.state==='emerge'?p.stTop:p.stBot,dx=s[0]-p.x,dy=s[1]-p.y,d=Math.hypot(dx,dy),sp=1.0;
   if(d<0.2){if(p.state==='emerge'){p.state='walk';p.pi=0;p.z=gH(p.x,p.y);p.D=0;}else{PEDS.splice(i,1);}continue;}
   const st=Math.min(d,sp*dt);p.x+=dx/d*st;p.y+=dy/d*st;p.a=Math.atan2(dy,dx);p.v=sp;p.ph+=p.v*dt*5.2;
   const tot=Math.hypot(p.stBot[0]-p.stTop[0],p.stBot[1]-p.stTop[1]),k=clamp(d/Math.max(0.1,tot),0,1);
   p.z=gH(p.x,p.y)-p.D*(p.state==='emerge'?k:1-k);continue;}
  const g=p.path[p.pi];
  if(!g){
   if(p.end==='door'||p.end==='gone'||p.end==='taxi2'||p.end==='bus2'){PEDS.splice(i,1);continue;}
   if(p.end==='taxi'||p.end==='bus'){p.state='wait';p.wait=R(5,25);p.end=p.end+'2';p.v=0;continue;}
   if(p.end==='down'){p.state='sinkdown';p.stTop=p.stair.top;p.stBot=p.stair.bot;p.D=p.stair.D;continue;}
   PEDS.splice(i,1);continue;}
  const dx=g[0]-p.x,dy=g[1]-p.y,d=Math.hypot(dx,dy),sp=p.run?2.6:p.vw*(p.hasCase?0.92:1);
  if(d<0.5){p.pi++;continue;}
  const ta=Math.atan2(dy,dx);let da=ta-p.a;while(da>PI)da-=TAU;while(da<-PI)da+=TAU;p.a+=da*Math.min(1,dt*6);
  p.v+=(sp-p.v)*Math.min(1,dt*4);const st=p.v*dt,nx=p.x+Math.cos(p.a)*st,ny=p.y+Math.sin(p.a)*st;
  let free=true;const last=p.pi>=p.path.length-1&&(p.end==='door'||p.end==='down');
  if(!last&&((HB._n+p.chk)&3)===0)free=walkable(nx,ny);
  if(free){p.x=nx;p.y=ny;p.stuck=0;}else{p.stuck+=dt;p.a+=(i%2?1:-1)*0.7;if(p.stuck>2.5){PEDS.splice(i,1);continue;}}
  p.z=gH(p.x,p.y);p.ph+=p.v*dt*5.2;}}
function drawPeds(){let n=0,u=0,c=0;const rn=rain();
 for(const p of PEDS){if(n>=PCAP)break;const sc=p.sc,bob=Math.abs(Math.sin(p.ph))*0.035*Math.min(1,p.v/1.2);
  tmpV.set(p.x,p.z+bob,-p.y);tmpQ.setFromAxisAngle(UP,p.a+PI/2);tmpS.set(sc,sc,sc);mB.compose(tmpV,tmpQ,tmpS);
  PM.torso.setMatrixAt(n,mB);PM.torso.setColorAt(n,p.shirt);PM.head.setMatrixAt(n,mB);PM.head.setColorAt(n,p.skin);
  const sw=Math.sin(p.ph)*0.55*Math.min(1,p.v/1.1);
  for(const [k,sg] of [['legL',1],['legR',-1]]){tmpE.set(sg*sw,0,0);mR.makeRotationFromEuler(tmpE);mT.makeTranslation(0,0.86,0);mX.copy(mB).multiply(mT).multiply(mR);PM[k].setMatrixAt(n,mX);PM[k].setColorAt(n,p.pants);}
  if(rn>0.15&&p.umb){mT.makeTranslation(-0.22,0,0.15);mX.copy(mB).multiply(mT);PM.umb.setMatrixAt(u,mX);PM.umb.setColorAt(u,p.umbC);u++;}
  if(p.hasCase){mT.makeTranslation(0.42,0,0.05);mX.copy(mB).multiply(mT);PM.case.setMatrixAt(c,mX);PM.case.setColorAt(c,p.caseC);c++;}
  n++;}
 PM.torso.count=PM.legL.count=PM.legR.count=PM.head.count=n;PM.umb.count=u;PM.case.count=c;
 for(const k in PM){PM[k].instanceMatrix.needsUpdate=true;if(PM[k].instanceColor)PM[k].instanceColor.needsUpdate=true;}}

/* ---------- araçlar ---------- */
const CARS=HB.cars;
function spawnVeh(lane,type,s,v){const len=VLEN[type];if(CARS.length>=26)return null;
 for(const o of lane.cars){if(Math.abs(o.s-s)<len+5)return null;}
 const c={lane,type,s,v:v||0,len,vmax:lane.vmax*R(0.92,1.06),col:type==='car'?carCol():new THREE.Color(1,1,1),state:'drive',timer:0,front:false,stopAt:undefined};
 lane.cars.push(c);lane.cars.sort((a,b)=>b.s-a.s);CARS.push(c);return c;}
function removeVeh(c){const a=c.lane.cars,i=a.indexOf(c);if(i>=0)a.splice(i,1);const j=CARS.indexOf(c);if(j>=0)CARS.splice(j,1);}
let tSpawn=0,tTaxi=0;
function stepCars(dt){const dens=(typeof STRASSENLEBEN!=='undefined'&&STRASSENLEBEN.trafficDensity)?STRASSENLEBEN.trafficDensity(nowH()):0.6;
 for(let i=CARS.length-1;i>=0;i--){const c=CARS[i],L=c.lane,a=L.cars,ix=a.indexOf(c),ld=ix>0?a[ix-1]:null;
  let tv=c.vmax*(rain()>0.3?0.88:1),gap=1e9;
  if(ld)gap=ld.s-ld.len/2-c.len/2-GAP;
  if(c.type==='taxi'&&L===LNW2){c.front=!ld||ld.type!=='taxi'||ld.s>S_TAXI+20;if(c.front&&c.state==='drive'&&c.s+c.len/2<=S_TAXI+0.5)gap=Math.min(gap,S_TAXI-c.s-c.len/2);}
  if(c.type==='bus'&&c.stopAt!==undefined&&c.state==='drive')gap=Math.min(gap,c.stopAt-c.s-c.len/2);
  if(gap<60)tv=Math.min(tv,Math.sqrt(Math.max(0,2*1.8*Math.max(0,gap-0.2))));
  if(gap<0.4)tv=0;
  c.v+=clamp(tv-c.v,-3.5*dt,1.6*dt);if(c.v<0.01&&tv<=0)c.v=0;c.s+=c.v*dt;
  if(c.state==='drive'&&c.v<0.05){
   if(c.type==='bus'&&c.stopAt!==undefined&&Math.abs(c.s+c.len/2-c.stopAt)<1.5){c.state='dwell';c.timer=R(14,26);}
   else if(c.type==='taxi'&&c.front&&Math.abs(c.s+c.len/2-S_TAXI)<1.5){c.state='dwell';c.timer=R(10,32);}}
  if(c.state==='dwell'){c.timer-=dt;if(c.timer<=0){c.state='go';c.stopAt=undefined;c.front=false;}}
  if(c.s>L.L+c.len){removeVeh(c);}}
 tSpawn-=dt;if(tSpawn<=0){tSpawn=R(1.6,3.2)/Math.max(0.25,dens);
  const lane=pick([LANES[0],LANES[1],LANES[3],LANES[4],LANES[4],LANES[1]]);spawnVeh(lane,rnd()<0.1?'bus':'car',0,lane.vmax*0.8);}
 tTaxi-=dt;let nT=0,nB=0;for(const c of CARS){if(c.type==='taxi')nT++;if(c.type==='bus'&&c.lane===LNW2)nB++;}
 if(tTaxi<=0&&nT<6){tTaxi=R(8,20);spawnVeh(LNW2,'taxi',0,LNW2.vmax*0.8);}
 if(HB._bt===undefined)HB._bt=R(6,18);HB._bt-=dt;if(HB._bt<=0&&nB<2){HB._bt=R(35,70)/Math.max(0.3,dens);const c=spawnVeh(LNW2,'bus',0,LNW2.vmax*0.7);if(c)c.stopAt=S_BUS;}}
const LP={x:0,y:0,a:0};
function drawCars(){const ct={bus:0,taxi:0,car:0},cap={bus:CAP_BUS,taxi:CAP_TAXI,car:CAP_CAR};let nl=0;const nt=night();
 for(const c of CARS){const k=c.type;if(ct[k]>=cap[k])continue;const i=ct[k]++;
  lanePos(c.lane,c.s,LP);
  const lat=(c.lane===LNW2&&(c.state==='dwell'||c.front)&&(k==='taxi'||k==='bus'))?0.9:0;
  const px=LP.x+Math.sin(LP.a)*lat,py=LP.y-Math.cos(LP.a)*lat;
  const ca=Math.cos(LP.a),sa=Math.sin(LP.a),zf=gH(px+ca*c.len*0.4,py+sa*c.len*0.4),zb=gH(px-ca*c.len*0.4,py-sa*c.len*0.4);
  tmpE.set(0,LP.a,Math.atan2(zf-zb,c.len*0.8),'YZX');tmpQ.setFromEuler(tmpE);tmpV.set(px,(zf+zb)/2,-py);tmpS.set(1,1,1);mB.compose(tmpV,tmpQ,tmpS);
  VM[k].setMatrixAt(i,mB);VM[k].setColorAt(i,c.col);
  const hx=c.len/2-0.05,hw=k==='bus'?1.0:0.55,hy=k==='bus'?0.7:0.62,ty=k==='bus'?1.0:0.82,brk=(c.v<0.6||c.state==='dwell')?1:0.35,hl=lerp(0.25,1.5,nt);
  for(const s of [-1,1]){if(nl+2>CAP_LIGHT)break;
   mT.makeTranslation(hx,hy,s*hw);mX.copy(mB).multiply(mT);lightMesh.setMatrixAt(nl,mX);lightMesh.setColorAt(nl,tmpC.setRGB(hl,hl*0.97,hl*0.85));nl++;
   mT.makeTranslation(-hx,ty,s*hw);mX.copy(mB).multiply(mT);lightMesh.setMatrixAt(nl,mX);lightMesh.setColorAt(nl,tmpC.setRGB(0.9*brk*lerp(0.35,1,nt)+0.05,0.06,0.05));nl++;}}
 for(const k of ['bus','taxi','car']){VM[k].count=ct[k];VM[k].instanceMatrix.needsUpdate=true;if(VM[k].instanceColor)VM[k].instanceColor.needsUpdate=true;}
 lightMesh.count=nl;lightMesh.instanceMatrix.needsUpdate=true;if(lightMesh.instanceColor)lightMesh.instanceColor.needsUpdate=true;}
function prefill(){
 for(const lane of LANES){const n=Math.round(lane.L/70*0.5*(lane.li===2?0.5:1));for(let k=0;k<n;k++)spawnVeh(lane,rnd()<0.08?'bus':'car',R(0,lane.L-10),lane.vmax*0.7);}
 for(let k=0;k<3;k++){const c=spawnVeh(LNW2,'taxi',0,0);if(c)c.s=S_TAXI-c.len/2-k*(c.len+1.6);}
 const b=spawnVeh(LNW2,'bus',0,0);if(b){b.s=S_BUS-b.len/2-0.5;b.stopAt=S_BUS;}}

/* ---------- yer altı yolcuları: Klett-Passage / Stadtbahn / S-Bahn (yalnız oyuncunun katında, ≤35 figür) ----------
 Aynı figür parçaları; oturanlar için bacak iki parçaya (uyluk + baldır) çizilir. Yol ve bekleme noktaları hbf_untergrund.js düzenine göre (Annahme). */
const UG_CAP=35,UGR=new THREE.Group();UGR.name='hbf-yeralti-yolcu';UGR.visible=false;scene.add(UGR);
const UM={};
for(const [k,g,cap] of [['torso',gTorso(),UG_CAP],['leg',gLeg(0),UG_CAP*4],['head',gHead(),UG_CAP],['case',gCase(),UG_CAP]]){
 const m=new THREE.InstancedMesh(g,pedMat,cap);m.frustumCulled=false;m.count=0;m.castShadow=false;m.userData.noAO=true;m.name='hbf-ug-'+k;m.setColorAt(0,tmpC.setRGB(1,1,1));UGR.add(m);UM[k]=m;}
const UG={list:[],level:null,drawn:0};HB.ug=UG;
function ugLevels(){const U=typeof HBF_UG!=='undefined'&&HBF_UG.ready?HBF_UG:null;if(!U)return null;const L=U.levels,{FS,FB}=U.frames;
 const sm=(u,v,dir)=>[u,v,dir];   // bank: konum + bakış yönü (çerçeve v ekseni)
 return {passage:{F:FS,z:L.zA,lanes:[[-58,56,11.3],[-58,56,-11.3],[-30,40,-0.2],[-56,55,5.7],[-56,55,-5.7]],
   wait:[[-22,-9.3],[-17.8,-8.2],[29.6,7.6],[-33,1.6],[12,8.2],[-9,-8.2],[43,2.4],[64,8],[72,4],[-46,9]],
   sit:[-26,0,36].flatMap(u=>[sm(u,-5.5,1),sm(u,5.5,-1)]).concat([sm(-50,5.5,-1),sm(50,-5.5,1)])},
  stadtbahn:{F:FS,z:L.zP2,lanes:[[-55,11,2.6],[-9,55,-3.0],[-55,55,14.4],[-55,55,-14.4]],
   wait:[[-48,3.8],[-30,3.9],[-4,3.8],[6,3.9],[30,-4.4],[40,-4.4],[50,3.8],[-8,-4.4],[-24,13.6],[20,-13.0],[2,13.6],[46,-13.0]],
   sit:[-22.7,-4.7,13.3].flatMap(u=>[sm(u,17.0,-1),sm(u,-17.0,1)])},
  sbahn:{F:FB,z:L.zP3,lanes:[[-98,-20,3.0],[-98,-20,-3.0],[1,98,3.0],[1,98,-3.0]],
   wait:[[-88,4.1],[-70,-4.1],[-52,4.0],[-40,-4.0],[-28,4.1],[2,-4.1],[14,4.1],[22,-4.0],[36,4.0],[56,-4.1],[76,4.1],[-24,0.2]],
   sit:[-60,8,28,48,-76].flatMap(u=>[sm(u-1,0.96,1),sm(u+1,-0.96,-1)])}};}
let UGL=null;const TUN=[];
// Zugänge Gleis 1–16 (hbf_halle.js): u = yol boyunca metre, w = yana kayma; kot ve yön yola göre değişir. i: 0 = Fernwanderweg, 1 = Nordzugang
function tunLevel(i){const G=typeof HBF_GLEISE!=='undefined'&&HBF_GLEISE.ready?HBF_GLEISE:null,T=G&&G.tunnels&&G.tunnels[i];if(!T)return null;const L=T.len,a=i?[-1.1,1.1]:[-3.1,-1.8,1.8,3.1];
 return {at:(s,n)=>G.at(s,n,i),z:0,max:i?10:99,lanes:a.map(n=>[3,L-2,n]),wait:i?[]:[[60,-3.9],[150,3.9],[245,-3.9]],sit:[]};}
function ugSpawn(Lv,used){const r=rnd(),p={ph:R(0,TAU),sc:R(0.93,1.06),case:rnd()<0.35,shirt:hc(pick(SHIRT)),pants:hc(pick(PANTS)),skin:hc(wpick(SKINS,SKINW)),caseC:hc(pick(CASEC)),v:0};
 const free=a=>{const f=a.filter(s=>!used.has(s));return f.length?pick(f):null;};
 if(r>=0.55){const sit=r>=0.8,s=free(sit?Lv.sit:Lv.wait);if(s){used.add(s);p.s=s;p.st=sit?'sit':'wait';p.u=s[0]+(sit?R(-0.3,0.3):R(-0.4,0.4));p.w=s[1];
   p.a=sit?(s[2]>0?PI/2:-PI/2):R(-PI,PI);if(sit)p.case=rnd()<0.2;return p;}}
 const l=pick(Lv.lanes);p.st='walk';p.u0=l[0];p.u1=l[1];p.u=R(l[0],l[1]);p.w=l[2]+R(-0.35,0.35);p.dir=rnd()<0.5?1:-1;p.a=p.dir>0?0:PI;p.v=R(1.0,1.45);return p;}
function stepUnder(dt){
 const hz=(typeof hero!=='undefined')?hero.position.y:0;let id=null;
 if(SET.life>0&&typeof UBAHN_STATION!=='undefined'&&UBAHN_STATION.underground){if(!UGL)UGL=ugLevels();if(UGL)for(const k in UGL)if(Math.abs(hz-UGL[k].z-0.2)<2.2){const c=UGL[k].F.W(0,0);if(Math.hypot(P.x-c[0],P.y-c[1])<190)id=k;}}
 if(!id&&SET.life>0&&typeof HBF_GLEISE!=='undefined'&&HBF_GLEISE.inTunnel){const k=HBF_GLEISE.inTunnel(P.x,P.y,hz);if(k){if(!TUN[k])TUN[k]=tunLevel(k-1);if(TUN[k])id='tunnel'+k;}}
 if(typeof CUTSCENE!=='undefined'&&CUTSCENE.active)id=null;
 UGR.visible=!!id;if(!id){UG.level=null;UG.list.length=0;return;}
 const Lv=id.startsWith('tunnel')?TUN[+id.slice(6)]:UGL[id],max=Math.min(Lv.max||99,SET.life>=2?UG_CAP:14),n=Math.max(4,Math.round(max*hbfDens(nowH())));
 if(UG.level!==id){UG.level=id;UG.list.length=0;UG.used=new Set();}
 while(UG.list.length<n)UG.list.push(ugSpawn(Lv,UG.used));
 while(UG.list.length>n){const p=UG.list.pop();if(p.s)UG.used.delete(p.s);}
 let t=0,h=0,lg=0,cs=0;const F=Lv.F;let base=F?F.deg*PI/180:0;
 const put=(m,i,mx,col)=>{m.setMatrixAt(i,mx);m.setColorAt(i,col);};
 for(const p of UG.list){
  if(p.st==='walk'){p.u+=p.dir*p.v*dt;if(p.u>p.u1){p.u=p.u1;p.dir=-1;}else if(p.u<p.u0){p.u=p.u0;p.dir=1;}p.a=p.dir>0?0:PI;p.ph+=p.v*dt*5.2;}
  let zl=Lv.z,w;if(Lv.at){const q=Lv.at(p.u,p.w);w=[q.x,q.y];zl=q.z;base=q.a;}else w=F.W(p.u,p.w);
  const sc=p.sc,sit=p.st==='sit',bob=p.st==='walk'?Math.abs(Math.sin(p.ph))*0.035:0;
  tmpV.set(w[0],zl+bob,-w[1]);tmpQ.setFromAxisAngle(UP,base+p.a+PI/2);tmpS.set(sc,sc,sc);mB.compose(tmpV,tmpQ,tmpS);
  mX.copy(mB);if(sit){mT.makeTranslation(0,-0.28,0);mX.multiply(mT);}
  put(UM.torso,t,mX,p.shirt);put(UM.head,h,mX,p.skin);t++;h++;
  const sw=p.st==='walk'?Math.sin(p.ph)*0.55:0;
  for(const sx of [-0.1,0.1]){
   if(sit){mT.makeTranslation(sx,0.6,-0.04);mR.makeRotationX(-PI/2);mX.copy(mB).multiply(mT).multiply(mR);tmpS.set(1,0.55,1);mX.scale(tmpS);put(UM.leg,lg++,mX,p.pants);
    mT.makeTranslation(sx,0.57,0.42);tmpS.set(1,0.66,1);mX.copy(mB).multiply(mT);mX.scale(tmpS);put(UM.leg,lg++,mX,p.pants);}
   else{mT.makeTranslation(sx,0.86,0);mR.makeRotationX(sx>0?sw:-sw);mX.copy(mB).multiply(mT).multiply(mR);put(UM.leg,lg++,mX,p.pants);}}
  if(p.case){mT.makeTranslation(0.45,0,sit?0.25:0.05);mX.copy(mB).multiply(mT);put(UM.case,cs++,mX,p.caseC);}}
 UM.torso.count=t;UM.head.count=h;UM.leg.count=lg;UM.case.count=cs;UG.drawn=t;
 for(const k in UM){UM[k].instanceMatrix.needsUpdate=true;if(UM[k].instanceColor)UM[k].instanceColor.needsUpdate=true;}}

/* ---------- sürücü ---------- */
let lastNow=performance.now(),tick=true,inited=false;
(function raf(){tick=true;requestAnimationFrame(raf);})();
const prevOBR=scene.onBeforeRender;
scene.onBeforeRender=function(r,s,cam){
 if(prevOBR)prevOBR.apply(this,arguments);
 if(!tick||!(cam&&cam.isPerspectiveCamera)||cam!==camera)return;tick=false;
 const now=performance.now(),dt=Math.min(0.1,(now-lastNow)/1000);lastNow=now;
 const off=SET.life<=0||(typeof CUTSCENE!=='undefined'&&CUTSCENE.active)||(typeof UBAHN_STATION!=='undefined'&&UBAHN_STATION.underground);
 const near=typeof P!=='undefined'&&Math.hypot(P.x-CEN[0],P.y-CEN[1])<ACT_R;
 const tu=performance.now();try{stepUnder(dt);}catch(e){if(!HB._eu){HB._eu=1;console.error('Hbf yer altı yolcu hatası',e);}}
 if(UG.level){const m=performance.now()-tu;UG.ms=(UG.ms||0)*0.95+m*0.05;}
 HB.active=!off&&near;if(root.visible!==HB.active)root.visible=HB.active;if(!HB.active)return;
 const t0=performance.now();
 try{
  HB._ret=(HB._ret||0)-dt;
  if(!inited){if(HB._ret<=0&&typeof HBF_UG!=='undefined'&&HBF_UG.entrances&&HBF_UG.entrances.length){HB._ret=1;buildNodes();}HB._wait=(HB._wait||0)+dt;if(NODES.ready||HB._wait>60){inited=true;prefill();}}
  else{if(!NODES.ready&&HB._ret<=0){HB._ret=3;buildNodes();}stepCars(dt);drawCars();if(SET.life>=1){stepPeds(dt);drawPeds();}else{for(const k in PM)PM[k].count=0;}}
 }catch(e){if(!HB._e){HB._e=1;console.error('Hbf-Leben Fehler',e);}}
 HB._n++;const ms=performance.now()-t0;HB._ms+=ms;HB._max=Math.max(HB._max,ms);};
HB.stats=()=>({frames:HB._n,avgMs:+(HB._ms/Math.max(1,HB._n)).toFixed(3),maxMs:+HB._max.toFixed(2),peds:PEDS.length,cars:CARS.length,active:HB.active,stairs:(NODES.stairs||[]).length,nodes:Object.keys(NODES).length});
HB.resetStats=()=>{HB._ms=0;HB._n=0;HB._max=0;};
console.info('Hbf-Leben bereit · Lane '+LANES[0].L.toFixed(0)+' m · S_TAXI '+S_TAXI.toFixed(0)+' S_BUS '+S_BUS.toFixed(0));
})();
