/* Sokak hayatı (oynanis ajanı): yayalar, trafik, Stadtbahn, sokak mobilyası.
 *
 * Genel API (window.STRASSENLEBEN):
 *   .stats()            kare başına ms (yaya/trafik/toplam), canlı sayılar
 *   .signal(grup)       'green'|'yellow'|'red'  (trafik ışığı grupları: 'A' = Planie/B14 kuzey-güney, 'B' = Charlottenstraße)
 *   .roads, .lanes      yol/şerit verisi (debug)
 * Ayar: __settings.life  0 kapalı · 1 az · 2 tam (varsayılan 2). Değişince bir sonraki karede uygulanır.
 * Ara sahne sırasında (CUTSCENE.active) ve oyuncu yeraltındayken sokak hayatı gizlenir/durur.
 *
 * Veri kaynakları: yol kenarları = CHARLOTTENPLATZ_DATA.road (DOP20'den sayısallaştırılmış), Planie rampası = PLANIE_TUNNEL çerçevesi,
 * Stadtbahn rampası = CHARLOTTENPLATZ.sb. Şerit sayısı/yönleri Planie için landmark çerçevesinden, diğerleri fotoğraftan tahmin (EMİN DEĞİL).
 */
(function(){
'use strict';
if(typeof scene==='undefined'||typeof THREE==='undefined')return;
const _t0=performance.now();
const SL=window.STRASSENLEBEN={};
const SET=window.__settings;if(SET.life===undefined)SET.life=2;
const PI=Math.PI,TAU=PI*2;
const clamp=(x,a,b)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t;
let _seed=20261219;const rnd=()=>(_seed=(_seed*16807)%2147483647)/2147483647,R=(a,b)=>a+(b-a)*rnd(),pick=a=>a[Math.floor(rnd()*a.length)];
const T3=(x,y,z)=>new THREE.Vector3(x,z,-y);
const tmpM=new THREE.Matrix4(),tmpQ=new THREE.Quaternion(),tmpE=new THREE.Euler(),tmpV=new THREE.Vector3(),tmpS=new THREE.Vector3(1,1,1),tmpC=new THREE.Color();
const nowH=()=>((SET.time%24)+24)%24;
const rain=()=>SET.rain||0;
const night=()=>(typeof NIGHT!=='undefined'&&NIGHT.U&&NIGHT.U.uNight)?NIGHT.U.uNight.value:0;
const gH=(x,y)=>groundH(x,y);
const HAS_CP=typeof CHARLOTTENPLATZ!=='undefined';
const inCP=(x,y)=>HAS_CP&&CHARLOTTENPLATZ.inRoad&&x>15&&x<270&&y>-345&&y<-60&&CHARLOTTENPLATZ.inRoad(x,y);
const inRampArea=(x,y)=>typeof PLANIE_TUNNEL!=='undefined'&&PLANIE_TUNNEL.surfaceH&&PLANIE_TUNNEL.surfaceH(x,y)!=null;
let camPos=new THREE.Vector3(),camFwd=new THREE.Vector3();
const hideAll=[];   // life=0 / sahne sırasında gizlenecek kök objeler
const modules=[];SL.modules=modules;   // {update(dt,t,life)} modülleri
function addRoot(o){scene.add(o);hideAll.push(o);return o;}
// yaya yoğunluğu (saat) — sabah/öğle/akşam yoğun, gece çok az
SL.hourDensity=function(h){const k=[[0,.05],[4,.03],[6,.25],[7.5,.85],[9,.7],[11,.8],[12.5,1],[14,.8],[16,.8],[18,1],[19.5,.8],[21,.4],[22.5,.15],[24,.05]];
 for(let i=1;i<k.length;i++)if(h<=k[i][0]){const a=k[i-1],b=k[i];return lerp(a[1],b[1],(h-a[0])/(b[0]-a[0]));}return .05;};
// trafik yoğunluğu
SL.trafficDensity=function(h){const k=[[0,.12],[5,.12],[7,.8],[8.5,1],[10,.6],[12,.7],[14,.65],[16,.9],[17.5,1],[19,.7],[21,.4],[23,.2],[24,.12]];
 for(let i=1;i<k.length;i++)if(h<=k[i][0]){const a=k[i-1],b=k[i];return lerp(a[1],b[1],(h-a[0])/(b[0]-a[0]));}return .12;};

/* =====================================================================================================
 1) TRAFİK — yollar (orta hat) + şeritler
 ===================================================================================================== */
const LANES=[];SL.lanes=LANES;SL.roads={};
function offsetPts(pts,off){const o=[];for(let i=0;i<pts.length;i++){const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)];let tx=b[0]-a[0],ty=b[1]-a[1];const l=Math.hypot(tx,ty)||1;tx/=l;ty/=l;o.push([pts[i][0]+ty*off,pts[i][1]-tx*off]);}return o;}   // off>0: yürüyüş yönünün SAĞI
function resamplePts(pts,step){const X=[],Y=[],S=[];let acc=0;X.push(pts[0][0]);Y.push(pts[0][1]);S.push(0);
 for(let i=1;i<pts.length;i++){const ax=pts[i-1][0],ay=pts[i-1][1],bx=pts[i][0],by=pts[i][1],l=Math.hypot(bx-ax,by-ay);if(l<1e-6)continue;
  let d=step-(acc%step||0);if(acc%step===0)d=step;let t=d;while(t<=l){X.push(ax+(bx-ax)*t/l);Y.push(ay+(by-ay)*t/l);S.push(acc+t);t+=step;}acc+=l;}
 const lx=pts[pts.length-1];if(Math.hypot(lx[0]-X[X.length-1],lx[1]-Y[Y.length-1])>0.3){X.push(lx[0]);Y.push(lx[1]);S.push(acc);}return {X,Y,S};}
function smoothPts(pts,n){let p=pts;for(let k=0;k<n;k++){p=p.map((q,i)=>i===0||i===p.length-1?q:[(p[i-1][0]+2*q[0]+p[i+1][0])/4,(p[i-1][1]+2*q[1]+p[i+1][1])/4]);}return p;}
// yol = orta hat (iki yönlü). Sağ yön trafiği: her yön, gittiği yönün SAĞINDA, orta hattan "lanes" kadar içeride.
function makeRoad(id,pts,o){o=o||{};const rp=resamplePts(pts,3),road={id,pts:smoothPts(rp.X.map((x,i)=>[x,rp.Y[i]]),o.smooth||2),lanes:o.lanes||[2.8,5.7],vmax:o.vmax||11,dirs:o.dirs||[1,-1],lns:[]};SL.roads[id]=road;
 for(const dir of road.dirs){const base=dir>0?road.pts:road.pts.slice().reverse();
  road.lanes.forEach((off,li)=>{const op=offsetPts(base,off),rs=resamplePts(op,1.5);const Z=rs.X.map((x,i)=>gH(x,rs.Y[i]));
   const lane={id:id+(dir>0?'+':'-')+li,road:id,dir,li,X:rs.X,Y:rs.Y,Z,S:rs.S,L:rs.S[rs.S.length-1],cars:[],stops:[],vmax:road.vmax*(li?1.08:1),acc:R(0,6),kind:'car',spawn:true};
   road.lns.push(lane);LANES.push(lane);});}
 return road;}
// dünya noktasını şeride izdüşür: en yakın s
function projS(lane,x,y){let b=1e9,bs=0;for(let i=0;i<lane.X.length;i++){const d=(lane.X[i]-x)**2+(lane.Y[i]-y)**2;if(d<b){b=d;bs=lane.S[i];}}return bs;}
function laneAt(lane,s,out){s=clamp(s,0,lane.L);const n=lane.S.length;let lo=0,hi=n-1;while(hi-lo>1){const m=(lo+hi)>>1;if(lane.S[m]<=s)lo=m;else hi=m;}
 const t=(s-lane.S[lo])/Math.max(1e-6,lane.S[hi]-lane.S[lo]);out.x=lerp(lane.X[lo],lane.X[hi],t);out.y=lerp(lane.Y[lo],lane.Y[hi],t);out.z=lerp(lane.Z[lo],lane.Z[hi],t);out.a=Math.atan2(lane.Y[hi]-lane.Y[lo],lane.X[hi]-lane.X[lo]);return out;}

// --- Planie: tünel rampası (PLANIE_TUNNEL çerçevesi, orta ayırıcı d≈−0.15) + DOP20 dış kenarından içeri kaydırılmış eğri, sonra B14/C1 güneye ---
{const PT=PLANIE_TUNNEL,tx=Math.cos(PT.ang),ty=Math.sin(PT.ang),nx=-ty,ny=tx,W=(u,d)=>[PT.ox+tx*u+nx*d,PT.oy+ty*u+ny*d];
 const up=[[34.8,-80],[64,-92],[80,-101],[92,-109],[102,-117],[110,-124],[118,-131],[127,-136],[136,-139]];   // yol çokgeninin kuzeydoğu kenarı (CHARLOTTENPLATZ_DATA.road ilk 9 nokta)
 const cur=offsetPts(up,7.9);
 const pts=[W(-52,-0.15),W(0,-0.15),W(60,-0.15),...cur.slice(1),[137,-151],[144,-160],[146.5,-172],[146.5,-186],[141,-203],[131,-220],[119,-238],[106,-256]];
 makeRoad('planie',pts,{lanes:[2.8,5.7],vmax:12,smooth:3});
 // kuzey kol (Konrad-Adenauer-Str. → Neckartor yönü), Y-kavşakla planie'ye bağlanır
 makeRoad('nord',[[178,-84],[173,-102],[166,-120],[158,-134],[151,-147],[146.5,-160]],{lanes:[2.6,5.4],vmax:11,smooth:2});
 // Charlottenstraße: Stadtbahn rampasının iki yanındaki şeritler (SB çerçevesi, ang −34.7°); yönler/şerit sayısı fotoğraftan tahmin
 {const a=CHARLOTTENPLATZ.sb.ang*PI/180,sx=Math.cos(a),sy=Math.sin(a),snx=-sy,sny=sx,ox=CHARLOTTENPLATZ.sb.ox,oy=CHARLOTTENPLATZ.sb.oy,F=(u,d)=>[ox+sx*u+snx*d,oy+sy*u+sny*d];
  makeRoad('chN',[F(-16,8.0),F(0,8.0),F(30,8.0),F(64,8.0)],{lanes:[1.7],vmax:8,smooth:0});
  makeRoad('chS',[F(-12,-8.7),F(0,-8.7),F(30,-8.7),F(58,-8.7)],{lanes:[2.1],vmax:8,smooth:0});}}
SL.dbgRoads=()=>Object.values(SL.roads).map(r=>({id:r.id,pts:r.pts,lanes:r.lns.map(l=>({id:l.id,x:l.X,y:l.Y}))}));

/* ---------- araç modelleri (düşük poligon; gövde = beyaz → örnek rengiyle boyanır, cam/tekerlek koyu) ---------- */
function GB(){this.P=[];this.N=[];this.C=[];}
GB.prototype.tri=function(a,b,c,col){const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;
 for(const p of [a,b,c]){this.P.push(p[0],p[1],p[2]);this.N.push(nx,ny,nz);this.C.push(col[0],col[1],col[2]);}};
GB.prototype.quad=function(a,b,c,d,col,cen){   // cen: gövde merkezi → dışa bakacak şekilde yönlendirilir
 const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
 const mx=(a[0]+b[0]+c[0]+d[0])/4-cen[0],my=(a[1]+b[1]+c[1]+d[1])/4-cen[1],mz=(a[2]+b[2]+c[2]+d[2])/4-cen[2];
 if(nx*mx+ny*my+nz*mz<0){this.tri(a,d,c,col);this.tri(a,c,b,col);}else{this.tri(a,b,c,col);this.tri(a,c,d,col);}};
// frustum: alt dikdörtgen (xb0..xb1, ±wb, y0) → üst (xt0..xt1, ±wt, y1). cols: {side,front,back,top}
GB.prototype.hull=function(xb0,xb1,y0,wb,xt0,xt1,y1,wt,cols){const cen=[(xb0+xb1+xt0+xt1)/4,(y0+y1)/2,0];
 const B=[[xb0,y0,-wb],[xb1,y0,-wb],[xb1,y0,wb],[xb0,y0,wb]],Tp=[[xt0,y1,-wt],[xt1,y1,-wt],[xt1,y1,wt],[xt0,y1,wt]];
 this.quad(B[1],B[2],Tp[2],Tp[1],cols.front,cen);this.quad(B[0],B[3],Tp[3],Tp[0],cols.back,cen);
 this.quad(B[0],B[1],Tp[1],Tp[0],cols.side,cen);this.quad(B[3],B[2],Tp[2],Tp[3],cols.side,cen);
 this.quad(Tp[0],Tp[1],Tp[2],Tp[3],cols.top,cen);this.quad(B[0],B[1],B[2],B[3],cols.side,cen);};
GB.prototype.geo=function(g,m,col){g=g.index?g.toNonIndexed():g;g.applyMatrix4(m);const p=g.attributes.position.array,n=g.attributes.normal.array;for(let i=0;i<p.length;i++){this.P.push(p[i]);this.N.push(n[i]);}for(let i=0;i<p.length/3;i++)this.C.push(col[0],col[1],col[2]);};
GB.prototype.build=function(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.N,3));g.setAttribute('color',new THREE.Float32BufferAttribute(this.C,3));g.computeBoundingSphere();return g;};
const WH=[1,1,1],GL=[0.07,0.085,0.1],TY=[0.05,0.05,0.055],DK=[0.12,0.12,0.13],CH=[0.62,0.64,0.66];
function wheels(b,xs,w,r){for(const x of xs)for(const s of [-1,1]){const g=new THREE.CylinderGeometry(r,r,0.22,10);g.rotateX(PI/2);b.geo(g,tmpM.makeTranslation(x,r,s*(w-0.12)),TY);}}
// sedan/kombi/coupé: L uzunluk, W genişlik, H yükseklik, wb dingil mesafesi, bh kemer çizgisi, cab=[x0,x1] kabin alt, roof tavan ön/arka daralması
function carModel(sp){const b=new GB(),L=sp.L,W=sp.W/2,H=sp.H,bh=sp.bh||0.92,x0=-L/2,x1=L/2;
 const body={side:WH,front:WH,back:WH,top:WH};
 b.hull(x0,x1,0.26,W*0.97,x0+0.12,x1-0.1,bh,W*0.95,body);                                    // alt gövde (hafif daralan)
 b.hull(x0+0.02,x1-0.02,0.2,W*0.9,x0,x1,0.3,W*0.97,{side:DK,front:DK,back:DK,top:DK});       // tampon/etek (koyu)
 const c0=x0+L*sp.cab[0],c1=x0+L*sp.cab[1],tf=sp.tf||0.6,tr=sp.tr||0.5;
 b.hull(c0,c1,bh,W*0.9,c0+tf,c1-tr,H-0.03,W*0.8,{side:GL,front:GL,back:GL,top:WH});          // cam bölümü
 b.hull(c0+tf-0.04,c1-tr+0.04,H-0.04,W*0.8,c0+tf,c1-tr,H,W*0.78,{side:WH,front:WH,back:WH,top:WH});   // tavan
 if(sp.extra)sp.extra(b,L,W,H);
 wheels(b,[x0+L*0.2,x1-L*0.19],W,0.31);return b.build();}
const CAR_TYPES={
 cklasse:{name:'Limousine',L:4.69,W:1.82,H:1.44,cab:[0.30,0.80],tf:0.7,tr:0.55,w:3},
 eklasse:{name:'Limousine groß',L:4.95,W:1.86,H:1.47,cab:[0.30,0.80],tf:0.75,tr:0.55,w:3},
 golf:{name:'Kompakt',L:4.28,W:1.79,H:1.46,cab:[0.28,0.93],tf:0.8,tr:0.25,bh:0.93,w:5},
 bmw3:{name:'SUV',L:4.55,W:1.88,H:1.66,cab:[0.30,0.80],tf:0.75,tr:0.5,w:4},
 audi:{name:'Kombi',L:4.76,W:1.84,H:1.45,cab:[0.28,0.94],tf:0.8,tr:0.3,w:4},
 porsche:{name:'Sportwagen',L:4.45,W:1.95,H:1.17,cab:[0.33,0.80],tf:0.8,tr:0.9,bh:0.82,w:1},
 taxi:{name:'Taxi',L:4.95,W:1.86,H:1.47,cab:[0.30,0.80],tf:0.75,tr:0.55,w:0,fixed:0xf1e8c8,
  extra:(b,L,W,H)=>{b.hull(-0.25,0.25,H,0.2,-0.22,0.22,H+0.13,0.19,{side:[1,0.95,0.7],front:[1,0.95,0.7],back:[1,0.95,0.7],top:[1,0.95,0.7]});}},
 van:{name:'Transporter',L:5.9,W:2.0,H:2.55,w:0,custom:true},
 bus:{name:'SSB Bus',L:12.0,W:2.55,H:3.05,w:0,custom:true}};
function vanModel(){const b=new GB(),L=5.9,W=1.0,H=2.55;
 b.hull(-L/2,L/2,0.28,W*0.98,-L/2+0.05,L/2-0.05,H-0.3,W*0.96,{side:WH,front:WH,back:WH,top:WH});
 b.hull(-L/2+0.05,L/2-0.05,H-0.31,W*0.96,-L/2+0.1,L/2-0.9,H,W*0.9,{side:WH,front:WH,back:WH,top:WH});
 b.hull(L/2-1.7,L/2-0.05,1.0,W*0.99,L/2-1.2,L/2-0.9,H-0.5,W*0.9,{side:GL,front:GL,back:GL,top:GL});   // kabin camı (eğimli)
 b.hull(L/2-0.05,L/2,0.3,W*0.9,L/2-0.05,L/2,0.9,W*0.9,{side:DK,front:DK,back:DK,top:DK});
 wheels(b,[-L/2+1.2,L/2-1.2],W,0.34);return b.build();}
function busModel(){const b=new GB(),L=12,W=1.275,H=3.05;
 b.hull(-L/2,L/2,0.38,W*0.99,-L/2+0.08,L/2-0.05,H-0.25,W*0.97,{side:WH,front:WH,back:WH,top:WH});
 b.hull(-L/2+0.2,L/2-0.15,1.0,W*1.0,-L/2+0.2,L/2-0.15,2.55,W*1.0,{side:GL,front:GL,back:GL,top:GL});   // cam bandı
 b.hull(L/2-0.04,L/2+0.01,0.9,W*0.93,L/2-0.04,L/2+0.01,2.6,W*0.93,{side:GL,front:GL,back:GL,top:GL});  // ön cam
 b.hull(-L/2+0.1,L/2-0.1,H-0.26,W*0.95,-L/2+0.4,L/2-0.4,H,W*0.8,{side:CH,front:CH,back:CH,top:CH});
 b.hull(-L/2,L/2,0.2,W*0.9,-L/2,L/2,0.4,W*0.99,{side:DK,front:DK,back:DK,top:DK});
 wheels(b,[L/2-1.5,-L/2+2.7,-L/2+1.3].slice(0,3),W,0.5);return b.build();}
const CAR_WEIGHTS=[['cklasse',.14],['eklasse',.1],['golf',.19],['bmw3',.09],['audi',.10],['porsche',.08],['taxi',.06],['van',.09],['bus',.05]];
function pickType(lane){if(lane.li===1&&rnd()<0.09)return 'bus';let r=rnd();for(const [t,w] of CAR_WEIGHTS){if(t==='bus')continue;r-=w;if(r<=0)return t;}return 'golf';}
const CAR_COLS=[[0x16181b,.22],[0xc8ccd0,.2],[0xeeeeee,.17],[0x2b3a52,.09],[0x8d9296,.1],[0x7b1f24,.05],[0x3a4a3d,.03],[0x1d2a4a,.04],[0xb8860b,.02],[0x5b6770,.08]];
function pickCol(){let r=rnd();for(const [c,w] of CAR_COLS){r-=w;if(r<=0)return c;}return 0xc8ccd0;}
const CAR_BODY={};   // tür → {geo,mesh,cap}
const roadMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:0.4,metalness:0.35});
if(typeof ARABA!=='undefined')ARABA.parlat(roadMat);
const carRoot=new THREE.Group();carRoot.name='trafik';addRoot(carRoot);
for(const k in CAR_TYPES){const sp=CAR_TYPES[k];const geo=k==='van'?vanModel():k==='bus'?busModel():(window.ARABA_VAR=typeof ARABA!=='undefined'&&ARABA.var(k))?ARABA.model(k,sp):carModel(sp);
 const cap=k==='bus'?4:k==='van'?5:14;const m=new THREE.InstancedMesh(geo,roadMat,cap);m.castShadow=true;m.receiveShadow=true;m.frustumCulled=false;m.count=0;m.userData.noAO=false;carRoot.add(m);
 CAR_BODY[k]={mesh:m,cap,n:0};if(k==='porsche'&&typeof ARABA!=='undefined')ARABA.spor(m);}
// far/stop lambaları: tek InstancedMesh (her araç 4 örnek)
const LIGHT_CAP=44*4;
const lightMat=new THREE.MeshBasicMaterial({color:0xffffff});if(typeof NIGHT!=='undefined'&&NIGHT.skip)NIGHT.skip(lightMat);
const lightMesh=new THREE.InstancedMesh(new THREE.BoxGeometry(0.04,0.045,0.22),lightMat,LIGHT_CAP);lightMesh.frustumCulled=false;lightMesh.count=0;carRoot.add(lightMesh);
const LIGHT_POS={porsche:{hx:1.86,hy:0.60,tx:-2.14,ty:0.80},bmw3:{hx:2.23,hy:0.72,tx:-2.27,ty:0.93},van:{hx:2.93,hy:0.78,tx:-2.95,ty:0.95},bus:{hx:5.98,hy:0.7,tx:-5.98,ty:0.9}};
function lightPos(type,sp){return LIGHT_POS[type]||{hx:sp.L/2-0.045,hy:0.615,tx:-sp.L/2+0.005,ty:0.82};}

/* ---------- trafik ışığı döngüsü ---------- */
const SIG_T0=performance.now();
SL.signal=function(g){const t=(performance.now()-SIG_T0)/1000;
 if(g==='A'){const p=t%60;return p<34?'green':p<37?'yellow':'red';}
 const q=(t+37)%60;return q<20?'green':q<23?'yellow':'red';};   // B: A kırmızıyken yeşil

// gece far/stop parlaması: kameraya dönük additive kareler (tek çizim çağrısı)
const glowTex=(()=>{const cv=document.createElement('canvas');cv.width=cv.height=64;const c=cv.getContext('2d'),g=c.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(0.25,'rgba(255,255,255,0.45)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,64,64);const t=new THREE.CanvasTexture(cv);return t;})();
const glowMat=new THREE.MeshBasicMaterial({map:glowTex,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false});if(typeof NIGHT!=='undefined'&&NIGHT.skip)NIGHT.skip(glowMat);
const glowMesh=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),glowMat,LIGHT_CAP+16);glowMesh.frustumCulled=false;glowMesh.count=0;glowMesh.renderOrder=5;carRoot.add(glowMesh);

/* ---------- trafik simülasyonu ---------- */
const CARS=[];let maxCars=34;
const tmpL={x:0,y:0,z:0,a:0},tmpL2={x:0,y:0,z:0,a:0};
function setLinks(){const L=id=>SL.roads[id]&&SL.roads[id].lns;
 const pl=SL.roads.planie.lns,no=SL.roads.nord.lns;
 const byDir=(arr,dir)=>arr.filter(l=>l.dir===dir);
 const P_s=byDir(pl,1),P_n=byDir(pl,-1),N_s=byDir(no,1),N_n=byDir(no,-1);
 // trafik ışığı durma çizgileri (konumlar DOP20 fotoğrafındaki kuyruktan; EMİN DEĞİL)
 for(const l of P_s)l.stops.push({s:projS(l,144.5,-181),g:'A'});
 for(const l of P_n)l.stops.push({s:projS(l,139,-207),g:'A'});
 for(const l of N_s)l.stops.push({s:projS(l,166,-120),g:'A'});
 for(const id of ['chN','chS']){const r=SL.roads[id];for(const l of r.lns)if(l.dir<0)l.stops.push({s:Math.max(0,l.L-4),g:'B'});}
 // bağlantılar: kuzey kol güneye akar; güneyden gelenlerin bir kısmı kuzeye dönər
 N_s.forEach((l,i)=>{const t=P_s[Math.min(i,P_s.length-1)];l.links=[{s:l.L-0.5,to:t,sTo:projS(t,l.X[l.X.length-1],l.Y[l.Y.length-1]),p:1}];});
 for(const l of N_n)l.spawn=false;
 P_n.forEach((l,i)=>{const t=N_n[Math.min(i,N_n.length-1)];l.links=[{s:projS(l,146.5,-162),to:t,sTo:0,p:0.4}];});}
setLinks();
function sortedInsert(lane,c){const a=lane.cars;let i=0;while(i<a.length&&a[i].s>c.s)i++;a.splice(i,0,c);}
function spawnCar(lane,s,v,type){type=type||pickType(lane);const sp=CAR_TYPES[type],B=CAR_BODY[type];if(CARS.length>=maxCars)return null;
 let n=0;for(const c of CARS)if(c.type===type)n++;if(n>=B.cap)return null;
 const a=lane.cars;const last=a.length?a[a.length-1]:null;if(last&&last.s-last.len/2<s+sp.L/2+6)return null;
 for(const c of a)if(Math.abs(c.s-s)<sp.L+5)return null;
 const c={lane,s,v,type,len:sp.L,w:sp.W,col:sp.fixed!==undefined?sp.fixed:type==='bus'?0xb3262d:type==='van'?(rnd()<0.3?0xf5c400:0xf2f2f2):pickCol(),lat:[0,0],lt:0,brake:0,linkIdx:0,vmax:lane.vmax*R(0.9,1.1),hold:0};
 c.col2=new THREE.Color(c.col);sortedInsert(lane,c);CARS.push(c);return c;}
function removeCar(c){const a=c.lane.cars,i=a.indexOf(c);if(i>=0)a.splice(i,1);const j=CARS.indexOf(c);if(j>=0)CARS.splice(j,1);}
function laneDensityRate(lane){return (lane.road==='chN'||lane.road==='chS'?3.5:lane.li===0?6:5)*SL.trafficDensity(nowH());}   // araç/dk/şerit
function stepTraffic(dt,t){
 const dens=SET.life>=2?1:0.5;const wet=rain()>0.3?0.85:1;
 maxCars=SET.life>=2?34:14;
 // üretim
 for(const lane of LANES){if(!lane.spawn)continue;lane.acc+=dt*laneDensityRate(lane)*dens/60;
  if(lane.acc>=1){const sx=lane.X[0],sy=lane.Y[0];const dx=sx-camPos.x,dy=-sy-camPos.z;
   if(dx*dx+dy*dy>55*55&&spawnCar(lane,2,lane.vmax*0.8))lane.acc=0;else if(lane.acc>3)lane.acc=1;}}
 // hareket
 const px=P.x,py=P.y;
 for(const lane of LANES){const a=lane.cars;
  for(let i=0;i<a.length;i++){const c=a[i],lead=i>0?a[i-1]:null,front=c.s+c.len/2;
   let gap=1e9,vl=0;
   if(lead){gap=lead.s-lead.len/2-front;vl=lead.v;}
   for(const st of lane.stops){const d=st.s-front;if(d<-0.3||d>60)continue;const sg=SL.signal(st.g);
    if(sg==='green')continue;const stopD=c.v*c.v/(2*5);if(sg==='yellow'&&d<stopD+1)continue;if(d<gap){gap=d+0.5;vl=0;}}
   // oyuncu önde mi?
   {laneAt(lane,front+3,tmpL);const dx=px-tmpL.x,dy=py-tmpL.y;if(dx*dx+dy*dy<36){const fx=Math.cos(tmpL.a),fy=Math.sin(tmpL.a),dl=dx*fx+dy*fy,lt=-dx*fy+dy*fx;if(dl>-3&&Math.abs(lt)<1.8){gap=Math.min(gap,Math.max(0,dl-4));vl=0;}}}
   const minGap=2.2,tau=0.9,b=5;
   let vt=c.vmax*wet;
   if(gap<1e8){const vs=vl+(gap-minGap-vl*tau)/((c.v+vl)/(2*b)+tau);vt=Math.min(vt,Math.max(0,vs));}
   const dv=vt-c.v;c.v+=clamp(dv,-7*dt,2.4*dt);if(c.v<0.02&&vt<0.05)c.v=0;
   c.brake=lerp(c.brake,dv<-0.3||c.v<0.3?1:0,Math.min(1,dt*10));
   let ns=c.s+c.v*dt;if(lead)ns=Math.min(ns,lead.s-lead.len/2-c.len/2-0.6);c.s=Math.max(c.s,ns);
   if(c.lt>0){c.lt=Math.max(0,c.lt-dt);}
   // bağlantılar
   if(lane.links){for(let k=c.linkIdx;k<lane.links.length;k++){const lk=lane.links[k];if(c.s>=lk.s){c.linkIdx=k+1;if(rnd()<lk.p){laneAt(lane,c.s,tmpL);const nl=lk.to,ns2=lk.sTo+(c.s-lk.s);laneAt(nl,ns2,tmpL2);
      c.lat=[tmpL.x-tmpL2.x,tmpL.y-tmpL2.y];c.lt=1.8;a.splice(i,1);i--;c.lane=nl;c.s=ns2;c.linkIdx=0;sortedInsert(nl,c);break;}}}}
   if(c.lane===lane&&c.s>=lane.L-0.2){removeCar(c);i--;}}}
}
// başlangıç: yollar boş görünmesin diye ilk yüklemede şeritleri doldur
function prefill(){let n=0;for(const lane of LANES){const rate=laneDensityRate(lane)*(SET.life>=2?1:.5);const cnt=Math.round(lane.L/60*Math.min(1.3,rate/6*2.4));
  for(let k=0;k<cnt;k++){const s=R(8,lane.L-8);if(spawnCar(lane,s,0)){const c=lane.cars.find(q=>Math.abs(q.s-s)<0.01);if(c)c.v=c.vmax*0.8;n++;}}}return n;}
const _pf=prefill();

const _base=new THREE.Matrix4(),_tr=new THREE.Matrix4(),_gm=new THREE.Matrix4();
function renderTraffic(){
 for(const k in CAR_BODY)CAR_BODY[k].n=0;let li=0,gi=0;const nt=night(),gOn=nt>0.12;
 const headK=lerp(0.35,1.5,nt),tailK=lerp(0.3,0.9,nt);
 for(const c of CARS){const B=CAR_BODY[c.type],sp=CAR_TYPES[c.type];if(B.n>=B.cap)continue;
  const wb=sp.L*0.62;laneAt(c.lane,c.s,tmpL);if(window.RAYLAR&&RAYLAR.auf(tmpL.x,tmpL.y,3.2,tmpL.z))continue;laneAt(c.lane,c.s+wb/2,tmpL2);const zf=tmpL2.z;laneAt(c.lane,c.s-wb/2,tmpL2);
  let lx=0,ly=0;if(c.lt>0){const k=Math.min(1,c.lt/1.8);lx=c.lat[0]*k*k;ly=c.lat[1]*k*k;}
  const yaw=tmpL.a,pitch=Math.atan2(zf-tmpL2.z,wb);
  tmpE.set(0,yaw,pitch,'YZX');tmpQ.setFromEuler(tmpE);tmpV.set(tmpL.x+lx,(zf+tmpL2.z)/2+0.02,-(tmpL.y+ly));
  tmpM.compose(tmpV,tmpQ,tmpS);B.mesh.setMatrixAt(B.n,tmpM);B.mesh.setColorAt(B.n,c.col2);B.n++;
  const lp=lightPos(c.type,sp);
  if(li+4<=LIGHT_CAP){const W=sp.W/2*0.60;
   for(let s2=-1;s2<=1;s2+=2){
    tmpM.compose(tmpV,tmpQ,tmpS);const base=_base.copy(tmpM);
    tmpM.copy(base).multiply(_tr.makeTranslation(lp.hx,lp.hy,s2*W));lightMesh.setMatrixAt(li,tmpM);tmpC.setRGB(headK,headK*0.96,headK*0.82);lightMesh.setColorAt(li,tmpC);if(gOn&&gi<glowMesh.instanceMatrix.count)glowAdd(gi++,tmpM,0.9*nt,1,0.95,0.8,1.1);li++;
    tmpM.copy(base).multiply(_tr.makeTranslation(lp.tx,lp.ty,s2*W));lightMesh.setMatrixAt(li,tmpM);const bk=c.brake>0.5?1.9:tailK;tmpC.setRGB(bk,bk*0.07,bk*0.05);lightMesh.setColorAt(li,tmpC);if(gOn&&gi<glowMesh.instanceMatrix.count)glowAdd(gi++,tmpM,(c.brake>0.5?0.9:0.35)*nt+(c.brake>0.5?0.25:0),1,0.12,0.08,c.brake>0.5?0.75:0.5);li++;}}}
 for(const k in CAR_BODY){const B=CAR_BODY[k];B.mesh.count=B.n;B.mesh.instanceMatrix.needsUpdate=true;if(B.mesh.instanceColor)B.mesh.instanceColor.needsUpdate=true;}
 lightMesh.count=li;lightMesh.instanceMatrix.needsUpdate=true;lightMesh.instanceColor.needsUpdate=true;
 glowMesh.count=gOn?gi:0;if(gOn){glowMesh.instanceMatrix.needsUpdate=true;glowMesh.instanceColor.needsUpdate=true;}}
function glowAdd(i,m,k,r,g,b,size){tmpV.setFromMatrixPosition(m);tmpS.set(size,size,size);const q=camera.quaternion;_gm.compose(tmpV,q,tmpS);tmpS.set(1,1,1);glowMesh.setMatrixAt(i,_gm);tmpC.setRGB(r*k,g*k,b*k);glowMesh.setColorAt(i,tmpC);}
SL.cikar=removeCar;SL.yer=c=>laneAt(c.lane,c.s,{});SL.cars=CARS;SL.kit={CAR_BODY,CAR_TYPES,roadMat,lightMat,pickCol,lightPos};   // ana_trafik.js kullanır

/* =====================================================================================================
 2) YAYALAR
 Yakın (≤42 m, en fazla 14) tam iskeletli createCharacter (havuzdan); uzaktakiler InstancedMesh basit gövde.
 Oturanlar: bank (SP_LAYOUT.benches), Königsbau kafe masaları (KB_FRONT çerçevesi), çimde oturanlar.
 ===================================================================================================== */
const hexN=h=>parseInt(h.replace('#',''),16);
const SKINS=['#f3d2b4','#e8bf9c','#d9a982','#c09377','#a06f4e','#7a4e33','#5a3a2a'],SKIN_W=[.2,.25,.2,.14,.1,.07,.04];
const HAIRS=['#16110e','#2a1d14','#4a3322','#7a5430','#b58a4c','#d9c28f','#8e8e8a','#c4c1ba'];
const PAL={
 biz:{jacket:['#1c2335','#2a2d33','#3b3f46','#2b2622','#1f2a3d'],shirt:['#e8ecf2','#bcd0e6','#f1e4d6','#d9dde3'],pants:['#23262c','#2d3140','#3a3c40'],shoes:'#171210',h:[1.72,1.88]},
 student:{jacket:['#c0392b','#2e6f95','#3f7a4a','#e0a526','#6b4f9e','#2a2a2a','#8c8f94','#d9d4c7'],shirt:['#f0f0f0','#2a2a2a','#808890','#5a7ba8'],pants:['#2b3d5c','#1f1f1f','#4b4b4b','#6b5a45','#39455c'],shoes:'#e8e8e8',h:[1.60,1.86]},
 tourist:{jacket:['#e45d3a','#2fa3c7','#f4d04b','#7bc47f','#f08ec0','#e8e2d4'],shirt:['#ffffff','#f0d8a8','#9bd0e8'],pants:['#b8a98a','#8a8f72','#3d4a63'],shoes:'#4a4038',h:[1.58,1.88]},
 elder:{jacket:['#a79c8a','#6d7a6b','#7a5a4f','#5d6672'],shirt:['#e8e2d6','#c9cfd6'],pants:['#4a4a4a','#5c5f66','#6b6254'],shoes:'#2a2420',h:[1.60,1.74]},
 casual:{jacket:['#37445a','#6b2f2f','#355a45','#4a4a4a','#b08a3c'],shirt:['#eaeaea','#1e1e1e','#7d93ab'],pants:['#2f3f5a','#202020','#51473b'],shoes:'#d6d2c8',h:[1.64,1.84]}};
const KINDS=['student','biz','tourist','casual','student','elder','biz','tourist','casual','student','elder','casual'];
function wpick(a,w){let r=rnd(),t=w.reduce((x,y)=>x+y,0);r*=t;for(let i=0;i<a.length;i++){r-=w[i];if(r<=0)return a[i];}return a[0];}
const VARS=[];
KINDS.forEach((k,i)=>{const P=PAL[k],skin=wpick(SKINS,SKIN_W),hair=pick(HAIRS);const ap={skin,hair,beard:rnd()<0.22?R(0.3,0.9):0,brow:hair,jacket:pick(P.jacket),shirt:pick(P.shirt),pants:pick(P.pants),shoes:P.shoes,sole:'#141210',lips:'#a2685d',eyes:pick(['#3a2619','#2a3b4a','#4a3a1c','#1c1c1c']),height:+R(P.h[0],P.h[1]).toFixed(2)};
 VARS.push({i,kind:k,ap,pool:[],made:0,shirtC:new THREE.Color(hexN(k==='biz'||rnd()<0.5?ap.jacket:ap.shirt)),pantsC:new THREE.Color(hexN(ap.pants)),skinC:new THREE.Color(hexN(skin)),ready:false});});
// texture ısıtma: kare başına en fazla bir (≈115 ms) yeni görünüm
const warm={next:0,t:1.2};
function makeChar(v){const ch=createCharacter(v.ap);ch.object3D.visible=false;ch.setGround((x,z)=>fastGround(x,-z));addRoot(ch.object3D);v.made++;return ch;}
function warmStep(dt){if(warm.next>=VARS.length)return;warm.t-=dt;if(warm.t>0)return;warm.t=1.2;const v=VARS[warm.next++];try{v.pool.push(makeChar(v));v.ready=true;}catch(e){console.error('Yaya görünümü hazırlanamadı',e);}}
function fastGround(x,y){if(typeof kbStepH==='function'&&x>-260&&x<-90&&y>40&&y<200)return kbStepH(x,y);return hAt(x,y);}

/* ---------- uzak yayalar: InstancedMesh (gövde, iki bacak, kafa, şemsiye) ---------- */
const FAR_CAP=72;
function boxG(w,h,d,x,y,z){const g=new THREE.BoxGeometry(w,h,d);g.translate(x,y,z);return g;}
function farTorso(){const b=new GB();const I=new THREE.Matrix4();b.geo(boxG(0.42,0.58,0.24,0,1.13,0),I,WH);b.geo(boxG(0.1,0.58,0.13,0.27,1.1,0),I,WH);b.geo(boxG(0.1,0.58,0.13,-0.27,1.1,0),I,WH);return b.build();}
function farLeg(sx){const b=new GB(),I=new THREE.Matrix4();b.geo(boxG(0.17,0.78,0.2,sx*0.1,-0.4,0),I,WH);b.geo(boxG(0.17,0.09,0.28,sx*0.1,-0.83,0.03),I,[0.09,0.08,0.08]);return b.build();}
function farHead(){const g=new THREE.SphereGeometry(0.115,7,5);g.translate(0,1.64,0);const n=g.toNonIndexed(),p=n.attributes.position,c=[];
 for(let i=0;i<p.count;i++){const hair=(p.getY(i)>1.665)||(p.getZ(i)<0.0&&p.getY(i)>1.6);c.push(hair?0.16:1,hair?0.12:1,hair?0.09:1);}n.setAttribute('color',new THREE.Float32BufferAttribute(c,3));return n;}
function farUmb(){const b=new GB(),I=new THREE.Matrix4();const g=new THREE.ConeGeometry(0.55,0.22,9,1,true);g.translate(0,2.02,0);b.geo(g,I,WH);b.geo(boxG(0.02,0.75,0.02,0.0,1.7,0),I,[0.1,0.1,0.1]);return b.build();}
const farMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:0.85,metalness:0,side:THREE.DoubleSide});
const FAR={};
const pedRoot=new THREE.Group();pedRoot.name='yayalar';addRoot(pedRoot);
for(const [k,g] of [['torso',farTorso()],['legL',farLeg(1)],['legR',farLeg(-1)],['head',farHead()],['umb',farUmb()]]){const m=new THREE.InstancedMesh(g,farMat,FAR_CAP);m.frustumCulled=false;m.count=0;m.castShadow=false;m.receiveShadow=false;pedRoot.add(m);FAR[k]=m;}

// ilk 3 görünüm yükleme sırasında hazırlanır (oyun içi takılma olmasın); gerisi oyun içinde aralıklı
warm.t=0;warmStep(0);warm.t=0;warmStep(0);warm.t=0;warmStep(0);warm.t=0;warmStep(0);warm.t=1.2;

/* ---------- yürünebilirlik ---------- */
const _blocked=blocked;   // orijinal (yaya-yaya engeli içermez)
const LAWNS=(typeof SP_LAYOUT!=='undefined'?SP_LAYOUT.curbs:[]).map(c=>{let a=1e9,b=1e9,d=-1e9,e=-1e9;for(let i=0;i<c.length;i+=2){a=Math.min(a,c[i]);d=Math.max(d,c[i]);b=Math.min(b,c[i+1]);e=Math.max(e,c[i+1]);}return {c,bb:[a-0.4,b-0.4,d+0.4,e+0.4]};});
function pipF(f,x,y){let c=false;for(let i=0,j=f.length-2;i<f.length;j=i,i+=2){const xi=f[i],yi=f[i+1],xj=f[j],yj=f[j+1];if(((yi>y)!==(yj>y))&&(x<(xj-xi)*(y-yi)/(yj-yi)+xi))c=!c;}return c;}
function inLawn(x,y){for(const L of LAWNS){const b=L.bb;if(x<b[0]||x>b[2]||y<b[1]||y>b[3])continue;if(pipF(L.c,x,y))return true;}return false;}
function nearUb(x,y){if(typeof UBAHN_OPENINGS==='undefined'||typeof ubState!=='function')return false;for(const O of UBAHN_OPENINGS)if(ubState(x,y,ubInfoG(O))!==0)return true;return false;}
function walkable(x,y){if(window.RAYLAR&&RAYLAR.alan(x,y))return false;if(window.YOLLAR&&YOLLAR.inRoad&&YOLLAR.inRoad(x,y))return false;if(_blocked(x,y))return false;if(inLawn(x,y))return false;if(inCP(x,y))return false;if(inRampArea(x,y))return false;if(nearUb(x,y))return false;if(window.HBF_LEBEN&&HBF_LEBEN.inRoad&&HBF_LEBEN.inRoad(x,y))return false;return true;}
SL.walkable=walkable;

/* ---------- oturma noktaları ---------- */
const SEATS=[];   // {x,y,a,kind:'chair'|'ground',h(seat yüksekliği),ped}
(function(){
 if(typeof SP_LAYOUT!=='undefined'){const PV=typeof PAVILION!=='undefined'?PAVILION:{x:-1e3,y:-1e3};
  for(const [x,y,a] of SP_LAYOUT.benches){if(Math.hypot(x-PV.x,y-PV.y)<7.2)continue;const px=-Math.sin(a),py=Math.cos(a);
   for(const o of [-0.45,0.45])SEATS.push({x:x+px*o-Math.cos(a)*0.06,y:y+py*o-Math.sin(a)*0.06,a,kind:'chair',h:0.45,g:'bench',ped:null});}}
 if(typeof KB_FRONT!=='undefined'){const K=KB_FRONT,c=Math.cos(K.ang),s=Math.sin(K.ang),UD=(u,d)=>[K.ox+u*c+d*s,K.oy+u*s-d*c],fa=Math.atan2(-c,s);   // +d yönü = (s,−c)
  const add=(u,d)=>{for(const sg of [-1,1]){const p=UD(u,d+sg*0.58);SEATS.push({x:p[0],y:p[1],a:sg<0?fa:fa+PI,kind:'chair',h:0.46,g:'cafe',ped:null});}};
  for(const u of [-28,-25.8,-23.7])for(const d of [8,9.6,11.2,12.8,14.2])add(u,d);
  for(const u of [17.8,19.8,21.6])for(const d of [8.6,10.4,12.2,14,15.8])add(u,d);
  for(const u of [23.6,26.4,29.8,32,35.6,39.4,41.2])add(u,7.9);
  for(const [a0,a1,b0,b1,nu,nd] of [[-20.73,-13.4,7.33,15.07,2,2],[-11.27,-2.93,7.17,15.4,2,2],[-1.17,7.4,7,15.4,2,2],[23.2,42.4,9,17,5,2]]){const su=(a1-a0)/nu,sd=(b1-b0)/nd;
   for(let i=0;i<nu;i++)for(let j=0;j<nd;j++){const u=a0+su*(i+0.5),d=b0+sd*(j+0.5);for(const sg of [-1,1]){const p=UD(u+sg*0.62,d);SEATS.push({x:p[0],y:p[1],a:0,kind:'chair',h:0.46,g:'cafe',ped:null,face:UD(u,d)});}}}
  for(const S of SEATS)if(S.face){S.a=Math.atan2(S.face[1]-S.y,S.face[0]-S.x);}}
 // çimde oturanlar: çim çokgenlerinin içinde, kenardan uzak rastgele noktalar
 let tries=0;while(SEATS.filter(q=>q.kind==='ground').length<46&&tries++<4000&&LAWNS.length){const L=pick(LAWNS),b=L.bb;const x=R(b[0],b[2]),y=R(b[1],b[3]);if(!pipF(L.c,x,y))continue;
  if(!pipF(L.c,x+1.8,y)||!pipF(L.c,x-1.8,y)||!pipF(L.c,x,y+1.8)||!pipF(L.c,x,y-1.8))continue;if(_blocked(x,y))continue;SEATS.push({x,y,a:R(0,TAU),kind:'ground',h:0.02,g:'lawn',ped:null});}
 SEATS.forEach((q,i)=>{q.id=i;q.r=((i*2654435761)>>>0)/4294967296;});
})();

/* ---------- U-Bahn / rampa geçitleri ---------- */
const PORTALS=[];
(function(){
 if(typeof UBAHN_OPENINGS!=='undefined')for(const O of UBAHN_OPENINGS){const cr=Math.cos(O.rot),sr=Math.sin(O.rot),Wp=(u,v)=>[O.cx+u*cr-v*sr,O.cy+u*sr+v*cr];
  PORTALS.push({id:O.id,top:(v)=>Wp(-O.l/2-1.2,v),bot:(v)=>Wp(O.l/2+2.6,v),v:1.55,pos:Wp(-O.l/2-4,0)});}
 if(HAS_CP&&CHARLOTTENPLATZ.ramp){const RP=CHARLOTTENPLATZ.ramp,a=RP.ang*PI/180,tx=Math.cos(a),ty=Math.sin(a),nx=-ty,ny=tx,Wp=(s,d)=>[RP.ox+tx*s+nx*d,RP.oy+ty*s+ny*d];
  PORTALS.push({id:'waisenhaus',top:(v)=>Wp(RP.s0-1.5,v),bot:(v)=>Wp(RP.s1-3,v),v:1.0,pos:Wp(RP.s0-4,0)});}
})();
SL.portals=PORTALS;

/* ---------- yaya durumu ---------- */
const PEDS=[];SL.peds=PEDS;
const pstat={near:0,far:0,sit:0};
const MAXNEAR=()=>Math.min(SET.life>=2?14:6,SET.npcNear||14);
function newPed(x,y,v){const p={x,y,z:0,a:R(0,TAU),v:0,vw:R(1.15,1.5),run:false,state:'walk',gx:x,gy:y,t:0,probe:R(0,0.3),stuck:0,bias:rnd()<0.5?1:-1,var:v,ch:null,ph:R(0,TAU),umbR:rnd(),seat:null,portal:null,idle:0,dist:0,lat:0,vis:true,spdTarget:0};
 if(rnd()<0.06){p.vw=R(2.4,3.3);p.run=true;}
 p.z=fastGround(x,y);return p;}
function readyVar(){const ok=VARS.filter(v=>v.ready);return ok.length?pick(ok):null;}
function pickGoal(p){for(let k=0;k<10;k++){const d=R(20,75),a=R(0,TAU);const gx=p.x+Math.cos(a)*d,gy=p.y+Math.sin(a)*d;if(walkable(gx,gy)){p.gx=gx;p.gy=gy;return true;}}
 // yakın bir noktayı dene
 for(let k=0;k<10;k++){const d=R(4,18),a=R(0,TAU);const gx=p.x+Math.cos(a)*d,gy=p.y+Math.sin(a)*d;if(walkable(gx,gy)){p.gx=gx;p.gy=gy;return true;}}return false;}
function goToPortal(p){let best=null,bd=1e9;for(const q of PORTALS){const d=Math.hypot(q.pos[0]-p.x,q.pos[1]-p.y);if(d<bd&&d<110){bd=d;best=q;}}if(!best)return false;
 p.portal=best;p.pv=rnd()<0.5?1:-1;const t=best.top(best.v*p.pv);p.gx=t[0];p.gy=t[1];p.state='toPortal';return true;}
const angd=(a,b)=>{let d=a-b;while(d>PI)d-=TAU;while(d<-PI)d+=TAU;return d;};
function steerWalk(p,dt){   // hedefe doğru, engelleri 5 yönlü sondajla aşarak
 const gx=p.gx-p.x,gy=p.gy-p.y,dg=Math.hypot(gx,gy),base=Math.atan2(gy,gx);
 let best=null;const offs=[0,0.35*p.bias,-0.35*p.bias,0.8*p.bias,-0.8*p.bias,1.4*p.bias,-1.4*p.bias,2.2*p.bias];
 for(const o of offs){const a=base+o,c=Math.cos(a),s=Math.sin(a);if(!walkable(p.x+c*1.3,p.y+s*1.3))continue;if(!walkable(p.x+c*2.8,p.y+s*2.8)&&Math.abs(o)<0.1&&dg>3)continue;best=a;if(Math.abs(o)>0.1)p.bias=o>0?1:-1;break;}
 if(best===null){p.stuck++;p.tgtA=p.a+R(-2.5,2.5);}else{p.tgtA=best;p.stuck=Math.max(0,p.stuck-1);}}
function updWalkers(dt,t,life){
 const nowFlag=t;
 for(let i=0;i<PEDS.length;i++){const p=PEDS[i];if(p.state==='sit')continue;
  const dx=p.x-camPos.x,dz=-p.y-camPos.z;p.dist=Math.sqrt(dx*dx+dz*dz);
  // sondaj (aralıklı)
  p.probe-=dt;
  if(p.state==='walk'||p.state==='toPortal'){
   const dg=Math.hypot(p.gx-p.x,p.gy-p.y);
   if(p.probe<=0){p.probe=0.22+rnd()*0.1;
    if(dg<(p.state==='toPortal'?0.9:1.6)){
     if(p.state==='toPortal'){p.state='descend';const b=p.portal.bot(p.portal.v*p.pv);p.gx=b[0];p.gy=b[1];}
     else if(rnd()<0.28){p.state='idle';p.idle=R(4,22);}
     else if(rnd()<0.14&&goToPortal(p)){}
     else pickGoal(p);}
    else if(p.state==='walk')steerWalk(p,dt);
    else p.tgtA=Math.atan2(p.gy-p.y,p.gx-p.x);
    if(p.stuck>14){p.stuck=0;pickGoal(p);}}
  }
  if(p.state==='descend'||p.state==='emerge'){p.tgtA=Math.atan2(p.gy-p.y,p.gx-p.x);
   const dg=Math.hypot(p.gx-p.x,p.gy-p.y);
   if(dg<0.7){if(p.state==='descend'){p.dead=1;const o=PORTALS.filter(q=>q!==p.portal);if(o.length)pendingEmerge.push({t:t+R(6,20),q:pick(o)});}
    else{p.state='walk';p.portal=null;pickGoal(p);}}}
  if(p.state==='idle'){p.idle-=dt;p.v=lerp(p.v,0,Math.min(1,dt*6));if(p.idle<=0){p.state='walk';pickGoal(p);}}
  else{ // yürüme
   const want=(p.state==='descend'||p.state==='emerge')?1.2:p.vw*(rain()>0.3?1.12:1);
   if(p.tgtA!==undefined){const da=angd(p.tgtA,p.a);p.a+=clamp(da,-3.2*dt,3.2*dt);}
   p.v=lerp(p.v,Math.abs(angd(p.tgtA!==undefined?p.tgtA:p.a,p.a))>1.0?want*0.4:want,Math.min(1,dt*4));
   const nx=p.x+Math.cos(p.a)*p.v*dt,ny=p.y+Math.sin(p.a)*p.v*dt;
   if(p.state==='descend'||p.state==='emerge'||p.state==='toPortalFinal'||walkableStep(nx,ny)){p.x=nx;p.y=ny;}else{p.v*=0.3;p.stuck+=2;p.tgtA=p.a+R(1.2,2.5)*p.bias;}
   // oyuncudan/yayalardan kaçınma
   const px=p.x-P.x,py=p.y-P.y,dd=px*px+py*py;if(dd<0.7&&dd>1e-4){const d=Math.sqrt(dd),k=(0.85-d)*dt*3;p.x+=px/d*k;p.y+=py/d*k;}
  }
  p.dist2=p.dist;}
 // yaya-yaya ittirme (ızgara)
 pedSep(dt);
}
function walkableStep(x,y){return !(window.RAYLAR&&RAYLAR.alan(x,y))&&!_blocked(x,y)&&!inLawn(x,y)&&!(x>15&&x<270&&y>-345&&y<-60&&CHARLOTTENPLATZ.inRoad(x,y))&&!inRampArea(x,y)&&!nearUb(x,y);}
const sepGrid=new Map();
function pedSep(dt){sepGrid.clear();for(const p of PEDS){if(p.dead)continue;const k=Math.floor(p.x/1.5)*4096+Math.floor(p.y/1.5);let a=sepGrid.get(k);if(!a)sepGrid.set(k,a=[]);a.push(p);}
 for(const p of PEDS){if(p.dead||p.state==='sit')continue;const cx=Math.floor(p.x/1.5),cy=Math.floor(p.y/1.5);
  for(let ox=-1;ox<=1;ox++)for(let oy=-1;oy<=1;oy++){const a=sepGrid.get((cx+ox)*4096+cy+oy);if(!a)continue;for(const q of a){if(q===p)continue;const dx=p.x-q.x,dy=p.y-q.y,d2=dx*dx+dy*dy;if(d2<0.5&&d2>1e-6){const d=Math.sqrt(d2),k=(0.7-d)*dt*1.6*(q.state==='sit'?2:1);const nx=p.x+dx/d*k,ny=p.y+dy/d*k;if(walkableStep(nx,ny)){p.x=nx;p.y=ny;}}}}}}
const pendingEmerge=[];

/* ---------- oturma pozu (kemik katmanı; oturanlar için update çağrılmaz) ---------- */
function poseSit(ch,kind,h){const B=ch.bones;
 if(kind==='ground'){B.Hips.position.set(0,0.1+0.065,-0.05);B.Hips.quaternion.setFromEuler(tmpE.set(0.1,0,0));
  for(const [S,sx] of [['Left',1],['Right',-1]]){B[S+'UpperLeg'].quaternion.setFromEuler(tmpE.set(-1.25,sx*-0.12,0));B[S+'LowerLeg'].quaternion.setFromEuler(tmpE.set(1.1,0,0));B[S+'Foot'].quaternion.setFromEuler(tmpE.set(0.25,0,0));
   B[S+'UpperArm'].quaternion.setFromEuler(tmpE.set(0.55,0,sx*0.1));B[S+'LowerArm'].quaternion.setFromEuler(tmpE.set(-0.2,0,0));}}
 else{B.Hips.position.set(0,h+0.09,-0.09);B.Hips.quaternion.setFromEuler(tmpE.set(0.02,0,0));
  for(const [S,sx] of [['Left',1],['Right',-1]]){B[S+'UpperLeg'].quaternion.setFromEuler(tmpE.set(-1.5,sx*-0.06,0));B[S+'LowerLeg'].quaternion.setFromEuler(tmpE.set(1.5,0,0));B[S+'Foot'].quaternion.setFromEuler(tmpE.set(0.0,0,0));
   B[S+'UpperArm'].quaternion.setFromEuler(tmpE.set(-0.5,0,sx*0.05));B[S+'LowerArm'].quaternion.setFromEuler(tmpE.set(-1.15,0,0));}}
 B.Spine.quaternion.setFromEuler(tmpE.set(0.04,0,0));B.Head.quaternion.setFromEuler(tmpE.set(0.0,0,0));}
let charCount=0;
let acqN=0;function acquire(p){if(acqN>=2)return false;const v=VARS[p.var];let ch=v.pool.find(c=>!c.use);
 if(!ch){if(charCount>=MAXNEAR()+4)return false;try{ch=makeChar(v);}catch(e){return false;}v.pool.push(ch);charCount++;}
 ch.use=true;acqN++;ch.gmode=null;p.ch=ch;ch.object3D.visible=true;
 ch.object3D.position.set(p.x,p.z,-p.y);ch.object3D.rotation.y=p.a+PI/2;ch.object3D.updateMatrixWorld(true);
 if(p.state==='sit'){const g=p.z;ch.setGround(()=>g);ch.gmode='sit';ch.update(0.05,0,false,null);poseSit(ch,p.seat.kind,p.seat.h);}
 else{ch.update(0.05,p.v,false,null);ch.update(0.05,p.v,false,null);}
 return true;}
function release(p){const ch=p.ch;if(!ch)return;ch.use=false;ch.object3D.visible=false;p.ch=null;}
for(const v of VARS)v.pool.forEach(c=>{});
const _I=new THREE.Matrix4(),_B=new THREE.Matrix4(),_T=new THREE.Matrix4(),_R=new THREE.Matrix4(),_Q=new THREE.Quaternion(),_E=new THREE.Euler(),_P=new THREE.Vector3(),_S=new THREE.Vector3(),UMBC=['#111418','#1d2a4a','#7b1f24','#2c5f3f','#c9a227','#5b3a7a','#d86a2b','#3a3f46'].map(h=>new THREE.Color(hexN(h)));
let umbN=0;
function addUmb(p,y,off){const rn=rain();if(rn<=0.15||p.umbR>=0.65||umbN>=FAR_CAP)return;_P.set(p.x,y,-p.y);_Q.setFromAxisAngle(THREE.Object3D.DefaultUp,p.a+PI/2);_S.set(1,1,1);_B.compose(_P,_Q,_S);if(off){_T.makeTranslation(-0.22,0,0.15);_B.multiply(_T);}
 FAR.umb.setMatrixAt(umbN,_B);FAR.umb.setColorAt(umbN,UMBC[Math.floor(p.umbR*97)%UMBC.length]);umbN++;}
function drawFar(){let n=0;const rn=rain();
 for(const p of PEDS){if(p.dead||p.ch)continue;if(p.dist>112)continue;const sit=p.state==='sit';if(sit&&p.dist>78)continue;const v=VARS[p.var];
  const sc=v.ap.height/1.8;let y=p.z,bob=0;if(!sit)bob=Math.abs(Math.sin(p.ph))*0.035*Math.min(1,p.v/1.2);
  _P.set(p.x,y+bob,-p.y);_Q.setFromAxisAngle(THREE.Object3D.DefaultUp,p.a+PI/2);_S.set(sc,sc,sc);
  let dy=0;if(sit){dy=-(0.86-(p.seat.kind==='ground'?0.1:0.5))*sc;}
  _P.y+=dy;_B.compose(_P,_Q,_S);
  FAR.torso.setMatrixAt(n,_B);FAR.torso.setColorAt(n,v.shirtC);FAR.head.setMatrixAt(n,_B);FAR.head.setColorAt(n,v.skinC);
  const sw=sit?-1.45:Math.sin(p.ph)*0.55*Math.min(1,p.v/1.1);
  for(const [k,sg] of [['legL',1],['legR',-1]]){_E.set(sg*sw,0,0);_R.makeRotationFromEuler(_E);_T.makeTranslation(0,0.86,0);_I.copy(_B).multiply(_T).multiply(_R);FAR[k].setMatrixAt(n,_I);FAR[k].setColorAt(n,v.pantsC);}
  n++;
  if(!sit)addUmb(p,y+bob,false);
  if(n>=FAR_CAP)break;}
 for(const k of ['torso','legL','legR','head']){FAR[k].count=n;FAR[k].instanceMatrix.needsUpdate=true;FAR[k].instanceColor.needsUpdate=true;}
 FAR.umb.count=umbN;FAR.umb.instanceMatrix.needsUpdate=true;FAR.umb.instanceColor.needsUpdate=true;pstat.far=n;}
function drawNear(dt){let nn=0;acqN=0;umbN=0;const rn=rain();
 // yakın kümeyi seç (histerezis)
 const cand=[];for(const p of PEDS){if(p.dead)continue;if(p.dist<(p.ch?52:42)&&(p.state!=='sit'||p.dist<(p.ch?62:52)))cand.push(p);}
 cand.sort((a,b)=>a.dist-b.dist);const keep=new Set(cand.slice(0,MAXNEAR()));
 for(const p of PEDS)if(p.ch&&(p.dead||!keep.has(p)))release(p);
 for(const p of keep){if(!p.ch&&!acquire(p))continue;const ch=p.ch,o=ch.object3D;
  if(p.state!=='sit'){const wantP=(p.state==='descend'||p.state==='emerge'||p.state==='toPortal');
   const gm=wantP?'p':'f';if(ch.gmode!==gm){ch.gmode=gm;ch.setGround(wantP?((x,z)=>gH(x,-z)):((x,z)=>fastGround(x,-z)));}
   o.position.set(p.x,p.z,-p.y);o.rotation.y=p.a+PI/2;
   ch.update(dt,p.v,p.run&&p.v>2.0,camPos);
   if(rn>0.15&&p.umbR<0.65){const B=ch.bones;B.RightUpperArm.quaternion.setFromEuler(tmpE.set(-1.2,0,-0.12));B.RightLowerArm.quaternion.setFromEuler(tmpE.set(-1.5,0,0));addUmb(p,p.z,true);}}
  else{o.position.set(p.x,p.z,-p.y);o.rotation.y=p.a+PI/2;}
  nn++;}
 pstat.near=nn;}
SL.drawFar=drawFar;

/* ---------- yönetici: üretim, silme, oturanlar ---------- */
let spawnT=0,seatT=0,portalT=0,lastLife=-1;
function removePed(p){release(p);if(p.seat){p.seat.ped=null;}const i=PEDS.indexOf(p);if(i>=0)PEDS.splice(i,1);}
function inView(x,y,d){if(d>=52)return false;const fx=camFwd.x,fy=-camFwd.z,fl=Math.hypot(fx,fy)||1,dx=x-camPos.x,dy=y+camPos.z;return (dx*fx+dy*fy)/(fl*Math.max(1,Math.hypot(dx,dy)))>0.35;}
function spawnWalker(){if(warm.next<4)return false;const v=readyVar();if(!v)return false;
 for(let k=0;k<10;k++){const a=R(0,TAU),d=R(22,92),x=P.x+Math.cos(a)*d,y=P.y+Math.sin(a)*d;
  if(inView(x,y,d)||!walkable(x,y))continue;const p=newPed(x,y,v.i);if(!pickGoal(p))continue;PEDS.push(p);return true;}
 return false;}
function spawnAtPortal(q,state){const v=readyVar();if(!v)return false;const p=newPed(0,0,v.i);const pv=rnd()<0.5?1:-1;
 if(state==='emerge'){const b=q.bot(q.v*pv),tp=q.top(q.v*pv);p.x=b[0];p.y=b[1];p.gx=tp[0];p.gy=tp[1];p.state='emerge';p.portal=q;p.pv=pv;p.vw=1.3;}
 else{p.x=q.pos[0]+R(-1.5,1.5);p.y=q.pos[1]+R(-1.5,1.5);if(!walkable(p.x,p.y))return false;p.portal=q;p.pv=pv;const t=q.top(q.v*pv);p.gx=t[0];p.gy=t[1];p.state='toPortal';}
 if(inView(p.x,p.y,Math.hypot(p.x-camPos.x,p.y+camPos.z)))return false;p.z=gH(p.x,p.y);PEDS.push(p);return true;}
function standUp(p){const s=p.seat;if(s){s.ped=null;p.seat=null;}p.state='walk';p.v=0;p.x+=Math.cos(s?s.a:p.a)*0.5;p.y+=Math.sin(s?s.a:p.a)*0.5;pickGoal(p);if(p.ch){p.ch.gmode=null;p.ch.update(0.05,0,false,null);}}
function seatOcc(q,bucket,dens){const w=rain()>0.2?(q.kind==='ground'?0:q.g==='cafe'?0.18:0.08):1;const kf=q.g==='cafe'?0.6:q.g==='bench'?0.5:0.3;
 if(q.kind==='ground'&&(night()>0.4||rain()>0.05))return false;
 const rb=((q.r*127.1+bucket*0.6180339)%1+1)%1;return rb<dens*kf*w;}
function manage(dt,t){const life=SET.life,dens=SL.hourDensity(nowH());
 const maxPed=life>=2?60:life>=1?24:0;let tgt=Math.round(maxPed*dens*(1-0.5*rain()));if(dens>0.02)tgt=Math.max(tgt,life>=2?3:1);
 let sitters=0,walkers=0;for(const p of PEDS){if(p.state==='sit')sitters++;else walkers++;}
 // 1) silme
 for(let i=PEDS.length-1;i>=0;i--){const p=PEDS[i];if(p.dead||p.dist>128||(p.state!=='sit'&&walkers>tgt+4&&p.dist>62&&!p.ch&&!inView(p.x,p.y,p.dist))){if(p.state!=='sit')walkers--;removePed(p);}}
 // 2) üretim (kare başına en fazla bir)
 spawnT-=dt;if(spawnT<=0&&walkers<tgt&&PEDS.length<maxPed){spawnT=0.12;if(spawnWalker())walkers++;}
 // 3) U-Bahn çıkışları ve girişleri
 for(let i=pendingEmerge.length-1;i>=0;i--){if(t>=pendingEmerge[i].t){if(PEDS.length<maxPed&&spawnAtPortal(pendingEmerge[i].q,'emerge'))pendingEmerge.splice(i,1);else if(t>pendingEmerge[i].t+30)pendingEmerge.splice(i,1);}}
 portalT-=dt;if(portalT<=0){portalT=R(5,11)/Math.max(0.15,dens);for(const q of PORTALS){const d=Math.hypot(q.pos[0]-P.x,q.pos[1]-P.y);if(d<100&&d>12&&walkers<tgt+3&&PEDS.length<maxPed){if(rnd()<0.5)spawnAtPortal(q,'emerge');else spawnAtPortal(q,'enter');}}}
 // 4) oturanlar
 seatT-=dt;if(seatT<=0){seatT=0.5;const bucket=Math.floor(SET.time*2),maxSit=Math.round(maxPed*0.45*Math.min(1,dens*1.3+0.1)),capG={cafe:Math.ceil(maxSit*0.5),bench:Math.ceil(maxSit*0.45),lawn:Math.ceil(maxSit*0.2)},cntG={cafe:0,bench:0,lawn:0};
  for(const q of SEATS)if(q.ped)cntG[q.g]++;
  const off0=Math.floor(rnd()*SEATS.length);
  for(let ii=0;ii<SEATS.length;ii++){const q=SEATS[(ii+off0)%SEATS.length];const dx=q.x-P.x,dy=q.y-P.y,d2=dx*dx+dy*dy;
   if(q.ped){if(d2>112*112){removePed(q.ped);continue;}if(!seatOcc(q,bucket,dens)){const p=q.ped;if(p.dist<56)standUp(p);else removePed(p);}continue;}
   if(d2>96*96||sitters>=maxSit||life<1||cntG[q.g]>=capG[q.g])continue;if(!seatOcc(q,bucket,dens))continue;const v=readyVar();if(!v)continue;
   const p=newPed(q.x,q.y,v.i);p.state='sit';p.a=q.a;p.seat=q;p.z=fastGround(q.x,q.y);q.ped=p;PEDS.push(p);sitters++;cntG[q.g]++;}}
}
const pedMod={update(dt,t,life){
 warmStep(dt);
 for(const p of PEDS){const dx=p.x-camPos.x,dz=-p.y-camPos.z;p.dist=Math.sqrt(dx*dx+dz*dz);}
 manage(dt,t);
 updWalkers(dt,t,life);
 for(const p of PEDS){if(p.state==='sit')continue;p.ph+=dt*p.v*3.3;const g=(p.state==='descend'||p.state==='emerge'||p.state==='toPortal')?gH(p.x,p.y):fastGround(p.x,p.y);p.z=p.dist<60?g:p.z+(g-p.z)*Math.min(1,dt*6);}
 drawNear(dt);drawFar();
 if(life!==lastLife){lastLife=life;if(life===0)for(const p of PEDS.slice())removePed(p);}
 }};
modules.push(pedMod);
SL.pedStats=()=>({peds:PEDS.length,near:pstat.near,far:pstat.far,seats:SEATS.length,vars:VARS.filter(v=>v.ready).length});

/* ---------- çarpışma kancası: oyuncu yayalara / araçlara çarpmasın (collision.js'e dokunmadan, blocked sarmalanır) ---------- */
blocked=(function(orig){return function(x,y){if(orig(x,y))return true;
 if(!shown)return false;
 if(typeof hero!=='undefined'&&hero.position.y>hAt(x,y)+2)return false;   // köprüdeyken alttaki yaya/araba engellemez
 for(let i=0;i<PEDS.length;i++){const p=PEDS[i];if(Math.abs(p.x-x)<0.62&&Math.abs(p.y-y)<0.62&&(p.x-x)*(p.x-x)+(p.y-y)*(p.y-y)<0.36)return true;}
 for(let i=0;i<CARS.length;i++){const c=CARS[i];laneAt(c.lane,c.s,tmpL);const dx=x-tmpL.x,dy=y-tmpL.y;if(Math.abs(dx)>c.len||Math.abs(dy)>c.len)continue;const ca=Math.cos(tmpL.a),sa=Math.sin(tmpL.a),u=dx*ca+dy*sa,v=-dx*sa+dy*ca;if(Math.abs(u)<c.len/2+0.3&&Math.abs(v)<c.w/2+0.3)return true;}
 return SL.tramBlocked?SL.tramBlocked(x,y):false;};})(blocked);

/* =====================================================================================================
 3) SOKAK MOBİLYASI (statik, birleştirilmiş mesh: 2 çizim çağrısı)
 Konumlar: Charlottenplatz'da yol çokgeni (inRoad) kenarındaki kaldırım noktalarından otomatik; Schlossplatz çevresi elle seçilmiş + yürünebilirliğe oturtulmuş.
 EMİN DEĞİL: gerçek mobilya envanteri yok (AWS/Tiefbauamt verisi yok) → yerler "makul tahmin"; tabela metinleri kamusal bilgiye dayanır (aşağıdaki nota bak).
 ===================================================================================================== */
const FUR={items:[],stats:{}};SL.furniture=FUR;
function snapW(x,y,r){if(walkable(x,y))return [x,y];for(let k=1;k<=12;k++){const rr=r*k/12;for(let a=0;a<TAU;a+=PI/6){const nx=x+Math.cos(a)*rr,ny=y+Math.sin(a)*rr;if(walkable(nx,ny))return [nx,ny];}}return null;}
{
 // ---- doku atlası: Straßenschilder, trafik işaretleri, SSB Fahrplan panosu, U tabelası ----
 const cv=document.createElement('canvas');cv.width=1024;cv.height=512;const c=cv.getContext('2d');c.fillStyle='#888';c.fillRect(0,0,1024,512);
 const UV={};const cell=(id,x,y,w,h)=>{UV[id]=[x/1024,1-(y+h)/512,(x+w)/1024,1-y/512];return [x,y,w,h];};
 // sokak adı levhaları (256x64) — Stuttgart'ta mavi zemin/beyaz yazı olduğu EMİN DEĞİL (benim bilgim: koyu mavi); landmark sahibi/Eren fotoğraftan düzeltsin
 ['Schlossplatz','Königstraße','Planie','Charlottenplatz','Konrad-Adenauer-Str.','Charlottenstraße'].forEach((n,i)=>{const [x,y,w,h]=cell('n'+i,(i%3)*256,Math.floor(i/3)*64,256,64);
  c.fillStyle='#10408a';c.fillRect(x,y,w,h);c.strokeStyle='#fff';c.lineWidth=3;c.strokeRect(x+3,y+3,w-6,h-6);c.fillStyle='#fff';c.font='bold '+(n.length>14?24:30)+'px Arial, Helvetica, sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(n,x+w/2,y+h/2+2);});
 // trafik işaretleri (128x128)
 const sx=(id,i)=>cell(id,(i%8)*128,128+Math.floor(i/8)*128,128,128);
 {const [x,y]=sx('z274',0);c.fillStyle='#fff';c.beginPath();c.arc(x+64,y+64,58,0,TAU);c.fill();c.strokeStyle='#d0101a';c.lineWidth=14;c.stroke();c.fillStyle='#111';c.font='bold 52px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText('50',x+64,y+68);}
 {const [x,y]=sx('z306',1);c.save();c.translate(x+64,y+64);c.rotate(PI/4);c.fillStyle='#fff';c.fillRect(-46,-46,92,92);c.fillStyle='#f4c20d';c.fillRect(-38,-38,76,76);c.strokeStyle='#111';c.lineWidth=3;c.strokeRect(-46,-46,92,92);c.restore();}
 {const [x,y]=sx('z205',2);c.fillStyle='#fff';c.beginPath();c.moveTo(x+64,y+118);c.lineTo(x+8,y+16);c.lineTo(x+120,y+16);c.closePath();c.fill();c.strokeStyle='#d0101a';c.lineWidth=12;c.lineJoin='round';c.stroke();}
 {const [x,y]=sx('zP',3);c.fillStyle='#0a56a8';c.fillRect(x+6,y+6,116,116);c.strokeStyle='#fff';c.lineWidth=3;c.strokeRect(x+10,y+10,108,108);c.fillStyle='#fff';c.font='bold 88px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText('P',x+64,y+68);}
 {const [x,y]=sx('z237',4);c.fillStyle='#0a56a8';c.beginPath();c.arc(x+64,y+64,58,0,TAU);c.fill();c.strokeStyle='#fff';c.lineWidth=5;c.stroke();c.fillStyle='#fff';c.fillRect(x+30,y+78,68,6);c.beginPath();c.arc(x+42,y+80,12,0,TAU);c.arc(x+88,y+80,12,0,TAU);c.lineWidth=5;c.stroke();}
 {const [x,y]=sx('z350',5);c.fillStyle='#0a56a8';c.fillRect(x+6,y+6,116,116);c.fillStyle='#fff';for(let i=0;i<5;i++)c.fillRect(x+20,y+24+i*18,88,9);}
 // U tabelası (landmark dokusu)
 {const [x,y,w,h]=cell('u',896,128,128,128);try{c.drawImage(ubahnSignTex().image,x,y,w,h);}catch(e){c.fillStyle='#0b5ea8';c.fillRect(x,y,w,h);}}
 // SSB Fahrplan panosu (128x256): sarı başlık, gri tablo
 {const [x,y,w,h]=cell('fp',768,128,128,256);c.fillStyle='#f2f2ee';c.fillRect(x,y,w,h);c.fillStyle='#f4c20d';c.fillRect(x,y,w,36);c.fillStyle='#111';c.font='bold 22px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText('SSB',x+w/2,y+19);
  c.fillStyle='#333';c.font='11px Arial';c.fillText('Fahrplan · Tarife',x+w/2,y+50);c.strokeStyle='#999';c.lineWidth=1;for(let r=0;r<14;r++){c.beginPath();c.moveTo(x+8,y+66+r*13);c.lineTo(x+w-8,y+66+r*13);c.stroke();c.fillStyle='#555';c.fillRect(x+10,y+70+r*13,18+((r*37)%40),4);}
  c.beginPath();c.moveTo(x+44,y+60);c.lineTo(x+44,y+h-8);c.stroke();}
 const tex=new THREE.CanvasTexture(cv);tex.encoding=THREE.sRGBEncoding;tex.anisotropy=4;
 const solid=new GB(),tx={P:[],N:[],U:[]};   // solid: vertex-colored; tx: dokulu levhalar
 const plateQ=(cx,cy,cz,yaw,w,h,id)=>{const uv=UV[id],ca=Math.cos(yaw),sa=Math.sin(yaw);   // yaw: levhanın baktığı yön (dünya xy)
  for(const side of [1,-1]){const nxw=ca*side,nyw=sa*side,rx=-nyw,ry=nxw;   // sağ vektör
   const off=0.012*side,P0=[cx+rx*-w/2+nxw*off,cz-h/2,-(cy+ry*-w/2+nyw*off)],P1=[cx+rx*w/2+nxw*off,cz-h/2,-(cy+ry*w/2+nyw*off)],P2=[cx+rx*w/2+nxw*off,cz+h/2,-(cy+ry*w/2+nyw*off)],P3=[cx+rx*-w/2+nxw*off,cz+h/2,-(cy+ry*-w/2+nyw*off)];
   const n=[nxw,0,-nyw],u0=side>0?uv[0]:uv[2],u1=side>0?uv[2]:uv[0];
   tx.P.push(...P0,...P1,...P2,...P0,...P2,...P3);for(let i=0;i<6;i++)tx.N.push(...n);tx.U.push(u0,uv[1],u1,uv[1],u1,uv[3],u0,uv[1],u1,uv[3],u0,uv[3]);}};
 const bx=(x,y,z,sx,sy,sz,col,yaw)=>{const g=new THREE.BoxGeometry(sx,sy,sz);tmpE.set(0,yaw||0,0);tmpM.compose(new THREE.Vector3(x,z+sy/2,-y),new THREE.Quaternion().setFromEuler(tmpE),tmpS);solid.geo(g,tmpM,col);};
 const cyl=(x,y,z,r,h,col,seg)=>{const g=new THREE.CylinderGeometry(r,r,h,seg||8);tmpM.makeTranslation(x,z+h/2,-y);solid.geo(g,tmpM,col);};
 const bikeG=(x,y,z,yaw,col)=>{   // yaw: bisikletin baktığı dünya yönü; basit: iki tekerlek + gidon + çerçeve
  const ca=Math.cos(yaw),sa=Math.sin(yaw);const W=(u,v,h)=>[x+ca*u-sa*v,y+sa*u+ca*v,h];
  for(const u of [-0.55,0.55]){const w=W(u,0,z+0.33);const g=new THREE.CylinderGeometry(0.33,0.33,0.04,10);g.rotateX(PI/2);tmpE.set(0,yaw,0);tmpM.compose(new THREE.Vector3(w[0],w[2],-w[1]),new THREE.Quaternion().setFromEuler(tmpE),tmpS);solid.geo(g,tmpM,[0.07,0.07,0.07]);}
  const fr=(a,b,h0,h1)=>{const A=W(a,0,z+h0),B=W(b,0,z+h1),L=Math.hypot(B[0]-A[0],B[1]-A[1],B[2]-A[2]);const g=new THREE.BoxGeometry(L,0.035,0.035);
   const m=new THREE.Matrix4();const dir=new THREE.Vector3(B[0]-A[0],B[2]-A[2],-(B[1]-A[1])).normalize();const q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1,0,0),dir);m.compose(new THREE.Vector3((A[0]+B[0])/2,(A[2]+B[2])/2,-(A[1]+B[1])/2),q,tmpS);solid.geo(g,m,col);};
  fr(-0.55,-0.1,0.33,0.62);fr(-0.1,0.5,0.62,0.7);fr(0.5,0.55,0.7,0.33);fr(-0.1,-0.55,0.62,0.33);fr(-0.1,0.1,0.62,0.33);
  const gb=W(0.52,0,z+0.98);{const g=new THREE.BoxGeometry(0.03,0.03,0.5);tmpE.set(0,yaw,0);tmpM.compose(new THREE.Vector3(gb[0],gb[2],-gb[1]),new THREE.Quaternion().setFromEuler(tmpE),tmpS);solid.geo(g,tmpM,[0.1,0.1,0.1]);}
  const st=W(-0.12,0,z+0.78);{const g=new THREE.BoxGeometry(0.22,0.05,0.12);tmpE.set(0,yaw,0);tmpM.compose(new THREE.Vector3(st[0],st[2],-st[1]),new THREE.Quaternion().setFromEuler(tmpE),tmpS);solid.geo(g,tmpM,[0.08,0.08,0.08]);}};
 const scooter=(x,y,z,yaw,col)=>{const ca=Math.cos(yaw),sa=Math.sin(yaw),W=(u,h)=>[x+ca*u,z+h,-(y+sa*u)];
  for(const u of [-0.45,0.45]){const w=W(u,0.1);const g=new THREE.CylinderGeometry(0.1,0.1,0.05,8);g.rotateX(PI/2);tmpE.set(0,yaw,0);tmpM.compose(new THREE.Vector3(w[0],w[1],w[2]),new THREE.Quaternion().setFromEuler(tmpE),tmpS);solid.geo(g,tmpM,[0.06,0.06,0.06]);}
  {const w=W(0,0.14);const g=new THREE.BoxGeometry(1.0,0.05,0.18);tmpE.set(0,yaw,0);tmpM.compose(new THREE.Vector3(w[0],w[1],w[2]),new THREE.Quaternion().setFromEuler(tmpE),tmpS);solid.geo(g,tmpM,col);}
  {const w=W(0.45,0.58);const g=new THREE.BoxGeometry(0.035,1.0,0.035);tmpE.set(0,yaw,0);tmpM.compose(new THREE.Vector3(w[0],w[1],w[2]),new THREE.Quaternion().setFromEuler(tmpE),tmpS);solid.geo(g,tmpM,col);}
  {const w=W(0.45,1.08);const g=new THREE.BoxGeometry(0.04,0.04,0.5);tmpE.set(0,yaw,0);tmpM.compose(new THREE.Vector3(w[0],w[1],w[2]),new THREE.Quaternion().setFromEuler(tmpE),tmpS);solid.geo(g,tmpM,[0.08,0.08,0.08]);}};
 const GREY=[0.23,0.24,0.25],ANTH=[0.16,0.17,0.18],STEEL=[0.62,0.64,0.66];
 const place={
  bin(x,y,a){const z=gH(x,y);cyl(x,y,z,0.22,0.95,[0.2,0.21,0.22],8);cyl(x,y,z+0.93,0.24,0.06,[0.1,0.1,0.1],8);bx(x,y,z+0.55,0.02,0.08,0.3,[0.5,0.5,0.5],a);},
  rack(x,y,a){const z=gH(x,y),ca=Math.cos(a),sa=Math.sin(a);   // a: sıranın uzandığı yön
   const nb=3+Math.floor(rnd()*3);for(let i=0;i<nb;i++){const u=(i-(nb-1)/2)*0.9,px=x+ca*u,py=y+sa*u,zz=gH(px,py);
        // ters U: iki dikme + üst çubuk, bisiklet yönüne dik
    const nx=-sa,ny=ca;bx(px+nx*0.3,py+ny*0.3,zz,0.04,0.8,0.04,STEEL);bx(px-nx*0.3,py-ny*0.3,zz,0.04,0.8,0.04,STEEL);
    bx(px,py,zz+0.78,0.04,0.04,0.64,STEEL,-(a+PI/2));
    if(rnd()<0.65)bikeG(px,py,zz,a+PI/2+(rnd()<0.5?0:PI),pick([[0.7,0.1,0.1],[0.1,0.25,0.6],[0.15,0.15,0.16],[0.75,0.75,0.78],[0.1,0.5,0.25],[0.85,0.6,0.1]]));}},
  parkomat(x,y,a){const z=gH(x,y);bx(x,y,z,0.34,1.35,0.26,[0.26,0.34,0.42],a);bx(x+Math.cos(a)*0.14,y+Math.sin(a)*0.14,z+1.0,0.04,0.2,0.2,[0.1,0.1,0.12],a);bx(x,y,z+1.35,0.36,0.06,0.28,[0.9,0.78,0.1],a);},
  sign(x,y,a,id){const z=gH(x,y);cyl(x,y,z,0.035,2.4,STEEL,6);plateQ(x+Math.cos(a)*0.05,y+Math.sin(a)*0.05,z+2.1,a,0.6,0.6,id);},
  name(x,y,a,i){const z=gH(x,y);cyl(x,y,z,0.04,2.7,ANTH,6);plateQ(x+Math.cos(a)*0.05,y+Math.sin(a)*0.05,z+2.55,a,0.9,0.225,'n'+i);},
  usign(x,y,a){const z=gH(x,y);cyl(x,y,z,0.04,3.0,STEEL,6);plateQ(x+Math.cos(a)*0.05,y+Math.sin(a)*0.05,z+2.7,a,0.6,0.6,'u');},
  fahrplan(x,y,a){const z=gH(x,y),ca=Math.cos(a),sa=Math.sin(a);bx(x,y,z,0.06,2.2,0.06,ANTH,a);bx(x-sa*0.4,y+ca*0.4,z,0.06,2.2,0.06,ANTH,a);bx(x-sa*0.2,y+ca*0.2,z+2.2,0.06,0.04,0.86,ANTH,a);plateQ(x-sa*0.2+ca*0.04,y+ca*0.2+sa*0.04,z+1.45,a,0.62,1.24,'fp');},
  scooter(x,y,a,col){scooter(x,y,gH(x,y),a,col);}};
 const R3=(h)=>{const n=parseInt(h.slice(1),16);return [(n>>16)/255,((n>>8)&255)/255,(n&255)/255];};
 const SCO=['#19c34a','#f26d6d','#2fbfae','#1fa2ff'];   // Lime/Voi/Tier benzeri; markaların gerçek renkleri EMİN DEĞİL
 // ---- Schlossplatz çevresi (elle; snap ile yürünebilir yere oturtulur) ----
 const S0=[
  ['rack',-204,98,PI/2],['rack',-171,152,0.4],['rack',-60,131,-0.3],
  ['bin',-131,150],['bin',-196,76],['bin',-158,48],
  ['name',-203,72,0.3,1],['name',-183,50,-0.4,0],['name',-122,18,PI/2,2],
  ['scooter',-146,139,0.5],['scooter',-145.2,139.8,0.9],['scooter',-168,58,1.1],['scooter',-60,134,2.2]];
 for(const [k,x,y,a,e] of S0){const p=snapW(x,y,4);if(!p){FUR.stats['skip_'+k]=(FUR.stats['skip_'+k]||0)+1;continue;}
  if(k==='name')place.name(p[0],p[1],a,e);else if(k==='sign')place.sign(p[0],p[1],a,e);else if(k==='scooter')place.scooter(p[0],p[1],a,R3(pick(SCO)));else place[k](p[0],p[1],a);FUR.items.push([k,p[0],p[1]]);}
 // giriş yanları: SSB Fahrplan panosu + e-scooter park + U tabelası (yalnız Waisenhaus rampası; Schlossplatz girişlerinde landmark'ın tabelası var)
 for(const q of PORTALS){const dx=q.top(0)[0]-q.pos[0],dy=q.top(0)[1]-q.pos[1],fa=Math.atan2(dy,dx),nx=-Math.sin(fa),ny=Math.cos(fa);
  const f=snapW(q.pos[0]+nx*4.8,q.pos[1]+ny*4.8,2.5);if(f){place.fahrplan(f[0],f[1],fa+PI);FUR.items.push(['fahrplan',f[0],f[1]]);}
  const s=snapW(q.pos[0]-nx*5.2,q.pos[1]-ny*5.2,2.5);if(s){const col=R3(pick(SCO));place.scooter(s[0],s[1],fa+PI/2,col);place.scooter(s[0]+nx*0.5,s[1]+ny*0.5,fa+PI/2+0.2,R3(pick(SCO)));FUR.items.push(['scooter',s[0],s[1]]);}
  if(q.id==='waisenhaus'){const u=snapW(q.pos[0]+nx*3.5,q.pos[1]+ny*3.5,2.5);if(u){place.usign(u[0],u[1],fa+PI);FUR.items.push(['usign',u[0],u[1]]);}}}
 // ---- Charlottenplatz: yol kenarı kaldırım noktaları ----
 if(HAS_CP){const cand=[];const GH=(typeof CHARLOTTENPLATZ_DATA!=='undefined'&&CHARLOTTENPLATZ_DATA.holes?CHARLOTTENPLATZ_DATA.holes:[]).filter(h=>h.k==='grass');const inGrass=(x,y)=>GH.some(h=>pipF(h.p,x,y));
  for(let x=20;x<260;x+=4)for(let y=-340;y<-62;y+=4){if(inCP(x,y)||_blocked(x,y)||inLawn(x,y)||inRampArea(x,y)||nearUb(x,y)||inGrass(x,y))continue;
   let best=-1;for(let k=0;k<8;k++){const a=k*PI/4;if(inCP(x+Math.cos(a)*2.6,y+Math.sin(a)*2.6)){best=a;break;}}if(best<0)continue;
   // arkada (yoldan uzak) engel/duvar var mı: kaldırım yeterince geniş olsun
   const bk=best+PI;if(_blocked(x+Math.cos(bk)*0.9,y+Math.sin(bk)*0.9)||_blocked(x+Math.cos(best+PI/2)*0.9,y+Math.sin(best+PI/2)*0.9))continue;
   cand.push({x,y,a:best,r:rnd()});}
  cand.sort((p,q)=>p.r-q.r);
  const cnt={},cap={bin:12,rack:4,parkomat:5,sign:0,scooter:4,name:0},gap={bin:30,rack:60,parkomat:42,sign:55,scooter:70,name:120},placed={};
  const order=['name','rack','scooter','parkomat','sign','bin'];
  const SIGN=['z274','z306','z205','z237','z350','zP'];
  for(const kind of order){placed[kind]=[];for(const c of cand){if((cnt[kind]||0)>=cap[kind])break;if(placed[kind].some(p=>Math.hypot(p.x-c.x,p.y-c.y)<gap[kind]))continue;
    // diğer türlerle çakışma: 3 m
    let clash=false;for(const k2 of order)for(const p of (placed[k2]||[]))if(Math.hypot(p.x-c.x,p.y-c.y)<3){clash=true;break;}if(clash)continue;
    // oyunun başlangıç noktasından uzak olsun ve yoldan çıkan yöne bak
        if(kind==='bin')place.bin(c.x,c.y,c.a);
    else if(kind==='rack')place.rack(c.x,c.y,c.a+PI/2);
    else if(kind==='parkomat')place.parkomat(c.x,c.y,c.a);
    else if(kind==='sign')place.sign(c.x,c.y,c.a,SIGN[(cnt[kind]||0)%SIGN.length]);
    else if(kind==='scooter'){const col=R3(pick(SCO));place.scooter(c.x,c.y,c.a+PI/2,col);place.scooter(c.x+Math.cos(c.a+PI/2)*0.4,c.y+Math.sin(c.a+PI/2)*0.4,c.a+PI/2+0.15,R3(pick(SCO)));}
    else if(kind==='name')place.name(c.x,c.y,c.a,(c.x>180&&c.y<-250)?5:(c.y>-150&&c.x>130)?4:3);
    placed[kind].push(c);cnt[kind]=(cnt[kind]||0)+1;FUR.items.push([kind,c.x,c.y]);}}
  FUR.stats.cp=cnt;}
 // ---- mesh'ler ----
 const gS=solid.build(),mS=new THREE.Mesh(gS,new THREE.MeshStandardMaterial({vertexColors:true,roughness:0.6,metalness:0.2}));mS.castShadow=true;mS.receiveShadow=true;mS.name='sokak-mobilyasi';scene.add(mS);
 const gT=new THREE.BufferGeometry();gT.setAttribute('position',new THREE.Float32BufferAttribute(tx.P,3));gT.setAttribute('normal',new THREE.Float32BufferAttribute(tx.N,3));gT.setAttribute('uv',new THREE.Float32BufferAttribute(tx.U,2));gT.computeBoundingSphere();
 const mT=new THREE.Mesh(gT,new THREE.MeshStandardMaterial({map:tex,roughness:0.5,metalness:0.1}));mT.castShadow=true;mT.name='sokak-levhalari';scene.add(mT);
 FUR.stats.tris=(gS.attributes.position.count+gT.attributes.position.count)/3;
}

/* =====================================================================================================
 4) STADTBAHN (SSB DT8) — Charlottenstraße rampasındaki iki hat (CHARLOTTENPLATZ.sb çerçevesi), yavaş geçiş
 Model: iki parçalı, ~38,8 m, sarı (ubahn_stations.js'teki duran DT8 ile aynı oranlar; ayrıntılar VARSAYIM). Yön: sağ el trafiği (doğuya = yüzeye giden: güney hat).
 ===================================================================================================== */
const TRAMS=[];SL.trams=TRAMS;
const TLANES=[];
function tramModel(){const b=new GB(),W=1.325,YEL=[0.93,0.74,0.04],GRY=[0.33,0.34,0.36],WHT=[0.9,0.9,0.88],BLK=[0.06,0.06,0.07],GLS=[0.07,0.09,0.11];
 const car=(x0,x1,front,back)=>{const f=front?0.55:0,k=back?0.55:0;
  b.hull(x0+k*0,x1,0.62,W*0.96,x0,x1,1.02,W,{side:GRY,front:GRY,back:GRY,top:GRY});   // etek
  b.hull(x0,x1,1.02,W,x0+k,x1-f,2.0,W,{side:YEL,front:YEL,back:YEL,top:YEL});       // alt gövde
  b.hull(x0+0.3+k*0.5,x1-0.3-f*0.5,2.0,W+0.004,x0+0.35+k,x1-0.35-f,3.0,W-0.01,{side:GLS,front:GLS,back:GLS,top:GLS});   // cam bandı
  b.hull(x0+k,x1-f,2.97,W-0.02,x0+k+0.2,x1-f-0.2,3.42,W-0.18,{side:YEL,front:YEL,back:YEL,top:WHT});   // tavan
  b.hull(x0+0.6,x1-0.6,3.42,0.6,x0+0.8,x1-0.8,3.55,0.5,{side:GRY,front:GRY,back:GRY,top:GRY});};
 car(-19.4,-0.25,true,false);car(0.25,19.4,false,true);
 b.hull(-0.3,0.3,0.9,W*0.9,-0.3,0.3,3.2,W*0.9,{side:BLK,front:BLK,back:BLK,top:BLK});   // körük
 for(const x of [-14.5,-5,5,14.5])for(const s of [-1,1]){const g=new THREE.CylinderGeometry(0.45,0.45,0.2,10);g.rotateX(PI/2);tmpM.makeTranslation(x,0.5,s*0.72);b.geo(g,tmpM,[0.1,0.1,0.1]);}
 return b.build();}
const tramMesh=new THREE.InstancedMesh(tramModel(),new THREE.MeshStandardMaterial({vertexColors:true,roughness:0.45,metalness:0.3}),4);tramMesh.castShadow=true;tramMesh.receiveShadow=true;tramMesh.frustumCulled=false;tramMesh.count=0;carRoot.add(tramMesh);
const tramLights=new THREE.InstancedMesh(new THREE.BoxGeometry(0.08,0.14,0.3),lightMat,16);tramLights.frustumCulled=false;tramLights.count=0;carRoot.add(tramLights);
if(HAS_CP&&CHARLOTTENPLATZ.sb){const SB=CHARLOTTENPLATZ.sb,a=SB.ang*PI/180,sx=Math.cos(a),sy=Math.sin(a),nx=-sy,ny=sx,F=(u,d)=>[SB.ox+sx*u+nx*d,SB.oy+sy*u+ny*d];
 for(const [d,dir] of [[-1.6,1],[2.0,-1]]){const uu=[];for(let u=-27;u<=150;u+=2)uu.push(u);if(dir<0)uu.reverse();
  const X=[],Y=[],Z=[],S=[];let acc=0;uu.forEach((u,i)=>{const p=F(u,d);if(i>0)acc+=Math.hypot(p[0]-X[X.length-1],p[1]-Y[Y.length-1]);X.push(p[0]);Y.push(p[1]);Z.push(gH(p[0],p[1])+0.01);S.push(acc);});
  TLANES.push({X,Y,Z,S,L:acc,dir,tr:[]});}}
function spawnTram(l,s,v){if(TRAMS.length>=3||l.tr.length)return false;const t={lane:l,s,v:v,len:38.8,vmax:R(5.5,7.5)};l.tr.push(t);TRAMS.push(t);return true;}
let tramTimer=R(10,40);
function stepTram(dt){for(const l of TLANES){const t=l.tr[0];if(t){const tgt=t.vmax*(rain()>0.3?0.85:1),ac=t.s<t.len?1.2:0.8;t.v+=clamp(tgt-t.v,-1.5*dt,ac*dt);t.s+=t.v*dt;if(t.s-t.len>l.L+2){l.tr.length=0;TRAMS.splice(TRAMS.indexOf(t),1);}}}
 tramTimer-=dt;if(tramTimer<=0){tramTimer=R(45,95)*(1.2-0.4*SL.trafficDensity(nowH()));const l=pick(TLANES);if(l){const dx=l.X[0]-camPos.x,dy=-l.Y[0]-camPos.z;if(dx*dx+dy*dy>70*70)spawnTram(l,0,3);}}}
function renderTram(){const nt=night();let n=0,nl=0;
 for(const t of TRAMS){const l=t.lane;if(n>=4)break;const sc=t.s-t.len/2;if(sc<-t.len||sc>l.L+t.len)continue;
  laneAt(l,clamp(sc,0,l.L),tmpL);laneAt(l,clamp(sc+14,0,l.L),tmpL2);const zf=tmpL2.z;laneAt(l,clamp(sc-14,0,l.L),tmpL2);
  const pitch=Math.atan2(zf-tmpL2.z,28);tmpE.set(0,tmpL.a,pitch,'YZX');tmpQ.setFromEuler(tmpE);
  tmpV.set(tmpL.x,(zf+tmpL2.z)/2,-tmpL.y);   // yükseklik: gövde ortası = iki ucun ortalaması
  tmpM.compose(tmpV,tmpQ,tmpS);tramMesh.setMatrixAt(n,tmpM);n++;
  const base=_base.copy(tmpM);for(const [x,hy,col] of [[19.42,0.95,[1.5*lerp(0.5,1.2,nt),1.45*lerp(0.5,1.2,nt),1.3*lerp(0.5,1.2,nt)]],[-19.42,0.95,[0.9,0.08,0.06]]])for(const s of [-1,1]){
   tmpM.copy(base).multiply(_tr.makeTranslation(x,hy,s*0.95));tramLights.setMatrixAt(nl,tmpM);tmpC.setRGB(col[0],col[1],col[2]);tramLights.setColorAt(nl,tmpC);nl++;}}
 tramMesh.count=n;tramMesh.instanceMatrix.needsUpdate=true;tramLights.count=nl;tramLights.instanceMatrix.needsUpdate=true;tramLights.instanceColor.needsUpdate=true;}
SL.tramBlocked=function(x,y){for(const t of TRAMS){const l=t.lane,sc=t.s-t.len/2;if(sc<-t.len||sc>l.L+t.len)continue;laneAt(l,clamp(sc,0,l.L),tmpL);const dx=x-tmpL.x,dy=y-tmpL.y;if(Math.abs(dx)>22||Math.abs(dy)>22)continue;const ca=Math.cos(tmpL.a),sa=Math.sin(tmpL.a),u=dx*ca+dy*sa,v=-dx*sa+dy*ca;if(Math.abs(u)<t.len/2+0.3&&Math.abs(v)<1.6)return true;}return false;};
if(TLANES.length){for(const l of TLANES)if(rnd()<0.8)spawnTram(l,R(20,l.L-40),R(4,6));modules.push({update(dt){stepTram(dt);renderTram();}});}

/* =====================================================================================================
 SÜRÜCÜ: kare başına bir kez (scene.onBeforeRender zinciri, character.js autoUpdate gibi)
 ===================================================================================================== */
const ST={traf:0,ped:0,tot:0,n:0,sum:0,max:0};
let lastNow=performance.now(),tick=true,simTime=0,shown=true,life0=-1;
(function raf(){tick=true;requestAnimationFrame(raf);})();

function setShown(v){if(v===shown)return;shown=v;for(const o of hideAll)o.visible=v;}
const prevOBR=scene.onBeforeRender;
scene.onBeforeRender=function(r,s,cam){
 if(prevOBR)prevOBR.apply(this,arguments);
 if(!tick||!(cam&&cam.isPerspectiveCamera)||cam!==camera)return;tick=false;
 const now=performance.now(),dt=Math.min(0.1,(now-lastNow)/1000);lastNow=now;
 const off=SET.life<=0||(typeof CUTSCENE!=='undefined'&&CUTSCENE.active)||(typeof UBAHN_STATION!=='undefined'&&UBAHN_STATION.underground);
 setShown(!off);if(off)return;
 camPos.copy(cam.position);cam.getWorldDirection(camFwd);simTime+=dt;
 const t0=performance.now();
 try{stepTraffic(dt,simTime);renderTraffic();}catch(e){if(!SL._e1){SL._e1=1;console.error('Trafik hatası',e);}}
 const t1=performance.now();
 for(const m of modules){try{m.update(dt,simTime,SET.life);}catch(e){if(!m._e){m._e=1;console.error('Sokak hayatı modül hatası',e);}}}
 const t2=performance.now();
 ST.traf=t1-t0;ST.ped=t2-t1;ST.tot=t2-t0;ST.n++;ST.sum+=ST.tot;ST.max=Math.max(ST.max,ST.tot);};
SL.stats=function(){return {frames:ST.n,avgMs:+(ST.sum/Math.max(1,ST.n)).toFixed(3),maxMs:+ST.max.toFixed(2),lastTrafMs:+ST.traf.toFixed(3),lastModMs:+ST.ped.toFixed(3),cars:CARS.length,life:SET.life};};
SL.resetStats=function(){ST.n=0;ST.sum=0;ST.max=0;};

console.info('Sokak hayatı: '+Math.round(performance.now()-_t0)+' ms yükleme · '+LANES.length+' şerit · '+SEATS.length+' oturma noktası · mobilya '+(FUR.stats.tris|0)+' üçgen');

})();
