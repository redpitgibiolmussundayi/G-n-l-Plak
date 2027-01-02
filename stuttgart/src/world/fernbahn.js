/* Hbf (oben) trenleri: Gleis 1–16'ya gelen, bekleyen, kalkan ve BİNİLEBİLEN trenler + çıkış sinyalleri. bahnverkehr.js'ten SONRA yüklenir. Binme/inme: src/game/zug_fahrt.js
   Yollar: data/bahn/gleise_netz.json (ölçülen raylar + makaslar, tools/bahn/weichen.py). Gleis 12–16 trenleri Bad Cannstatt Gleis 4'e gider, Gleis 5'ten döner (videodaki güzergâhlarla aynı);
   öteki peronlar kuzeye (Feuerbach) çıkar ve harita sınırında kaybolur. Kalkışlar: data/bahn/hbf_abfahrt.json (Eren'in videosu), kalkış tablosuyla aynı veri.
   Filo kendi tasarımımız (bahn_modelle.js): KX hızlı tren, çift katlı RE, sarı-beyaz RB. Logo yok.
   ANNAHME: tren tipi ve boyu, hızlar (40/80/110 km/h), bekleme, Cannstatt peron numarası, tabloda olmayan peronlardaki trenler, sinyal yeri. Kapatmak için __settings.trains=0 */
(function(){
'use strict';
if(typeof scene==='undefined'||!window.BAHN_MODELLE)return;
const F=window.FERNBAHN={ready:false,zuege:[],wege:{},blocked(){return false;},info(){return null;},gizle:null},SET=window.__settings;
const U=(m,l)=>[m,l],TYP={KX:{ad:'KX',art:'kx',autos:[U('kxU',26.4),U('kxM',24.8),U('kxM',24.8),U('kxM',24.8),U('kxU',26.4)],fern:[.9,.9,.89]},RE:{ad:'RE',art:'re',autos:[U('reU',26.8),U('reM',26),U('reM',26),U('reU',26.8)],fern:[.3,.45,.44]},RB:{ad:'RB',art:'rk',autos:[U('rkU',20),U('rkM',17.8),U('rkM',17.8),U('rkU',20)],fern:[.9,.9,.88]},RX:{ad:'RB',art:'rx',autos:[U('rxU',20),U('rxM',17.8),U('rxM',17.8),U('rxU',20)],fern:[.42,.05,.08]}};
for(const t of Object.values(TYP)){let a=0;t.k=t.autos.map(([m,l],i)=>{const c={m,l,s:a+l/2,um:i===0,art:t.art,cab:m.endsWith('U')};a+=l;return c;});t.L=a;}   // um: burun tampona bakar
F.TYP=TYP;
const P0=9,MUND=430,Z1=1720,HOLD=1750,V1=11,VN=22,VC=31;
const pos=F.pos=(W,s,o)=>{const S=W.S,n=S.length;s=Math.max(0,Math.min(W.L,s));let i=Math.min(n-2,Math.floor(s/W.d));while(i>0&&S[i]>s)i--;while(i<n-2&&S[i+1]<s)i++;const t=(s-S[i])/((S[i+1]-S[i])||1);o.x=W.X[i]+(W.X[i+1]-W.X[i])*t;o.y=W.Y[i]+(W.Y[i+1]-W.Y[i])*t;o.z=W.Z[i]+(W.Z[i+1]-W.Z[i])*t;return o;};
function weg(p,ek){const Q=[];for(let i=0;i<p.length;i+=3)Q.push([p[i],p[i+1],p[i+2]]);
 if(ek){const a=Q[Q.length-9],b=Q[Q.length-1],l=Math.hypot(b[0]-a[0],b[1]-a[1]);for(let d=5;d<=ek;d+=5)Q.push([b[0]+(b[0]-a[0])/l*d,b[1]+(b[1]-a[1])/l*d,b[2]]);}
 for(let k=0;k<3;k++)for(let i=1;i<Q.length-1;i++)for(let j=0;j<3;j++)Q[i][j]=Q[i][j]*.5+(Q[i-1][j]+Q[i+1][j])*.25;   // ölçüm titremesi (birkaç cm)
 const W={X:[],Y:[],Z:[],S:[]};let s=0;Q.forEach((q,i)=>{if(i)s+=Math.hypot(q[0]-Q[i-1][0],q[1]-Q[i-1][1]);W.X.push(q[0]);W.Y.push(q[1]);W.Z.push(q[2]);W.S.push(s);});W.L=s;W.d=s/(Q.length-1);
 W.bei=x=>{let i=W.X.length-1;while(i>0&&W.X[i]>x)i--;return W.S[i];};return W;}
function start(NETZ,PLAN){
 const WG=F.wege,CA={},CE={},cn=NETZ.cannstatt||{aus:{},ein:{}};for(const g in NETZ.fahrwege)WG[g]=weg(NETZ.fahrwege[g]);
 for(const g in cn.aus){CA[g]=weg(cn.aus[g]);CE[g]=weg(cn.ein[g]);}
 const GL=Object.keys(WG).map(Number),istC=g=>!!CA[g];F.nachCannstatt=istC;
 // makas alanında (tampondan 1700 m'ye kadar) aynı raya düşen yollar birbirini kilitler
 const KON={},raster={};for(const g of GL)KON[g]=new Set();for(const g of GL)for(const [W,bis] of istC(g)?[[CA[g],Z1],[CE[g],Z1]]:[[WG[g],1e9]]){const o={};for(let s=MUND-40;s<Math.min(bis,W.L);s+=5){pos(W,s,o);const i=Math.round(o.x/4),j=Math.round(o.y/4);for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){const h=raster[(i+a)+'_'+(j+b)];if(h)for(const q of h)if(q[0]!==g&&Math.hypot(q[1]-o.x,q[2]-o.y)<3.4){KON[g].add(q[0]);KON[q[0]].add(g);}}(raster[i+'_'+j]=raster[i+'_'+j]||[]).push([g,o.x,o.y]);}}
 for(const g of GL)for(const h of GL)if(g!==h&&istC(g)&&istC(h))KON[g].add(h);   // Cannstatt hattında birleşirler: makas alanına aynı anda tek tren
 // ---- trenler
 const plan={};for(const z of PLAN.zuege)(plan[z.gleis]=plan[z.gleis]||[]).push(z);
 const SONST={1:['RB 11','Feuerbach'],3:['RB 17','Pforzheim Hbf'],4:['KX 7','Mannheim Hbf'],5:['RB 18','Osterburken'],6:['RB 17','Bruchsal'],7:['KX 2','Karlsruhe Hbf'],10:['RE 4','Würzburg Hbf'],11:['RE 6','Heilbronn Hbf']};   // tabloda olmayanlar (ANNAHME)
 const typ=z=>z.startsWith('KX')||z.startsWith('IC')?'KX':z.startsWith('RE ')?'RE':'RB';
 const uhr=()=>((SET.time%24+24)%24)*60;
 const naechste=g=>{const L=plan[g];if(!L)return SONST[g]||['RB','Stuttgart'];const m=uhr()%60;let b=L[0],d=99;for(const z of L){const q=(z.min-m+60)%60;if(q<d){d=q;b=z;}}return [b.zug.replace('IC','KX'),b.ziel];};
 const benenn=T=>{const n=naechste(T.g);T.linie=n[0];T.ziel=n[1];};
 const neu=(g,st)=>{const T={g,C:istC(g),W:istC(g)?(st==='ein'?CE[g]:CA[g]):WG[g],a:P0,v:0,st,warte:20+Math.random()*50,wunsch:false,zone:false,halt:null,dwell:0};benenn(T);T.t=TYP[typ(T.linie)];if(T.t===TYP.RB&&g%2===0)T.t=TYP.RX;   // çift Gleis'lerde kırmızı bölge treni (ANNAHME)
  if(st==='ein'){T.linie=T.t.ad;T.ziel='Stuttgart Hbf';T.a=T.W.L-(T.C?0:T.t.L*.2);T.v=T.C?10:14;}if(T.C)stopps(T);F.zuege.push(T);return T;};
 const stopps=T=>{T.hc=T.st==='ein'?T.W.bei(2556):T.W.bei(2752)-T.t.L;};
 const leer={};for(const g of GL){if(plan[g]||[4,7,11].includes(g))neu(g,'steht');else leer[g]=60+Math.random()*200;}
 const frei=(g,aus,ich)=>{const G=F.zuege.find(t=>t.gast&&!t.zone&&(t.st==='steht'?t.wunsch:t.st==='ein'&&t.C&&t.a<HOLD+700));   // oyuncunun treni önce gider
  if(G&&G!==ich&&(G.g===g||KON[g].has(G.g)))return false;for(const T of F.zuege){if(T===ich||!T.zone||(T.g!==g&&!KON[g].has(T.g)))continue;if(aus&&T.st==='aus'&&T.a>MUND+320&&T.g!==g)continue;return false;}return true;};
 let alt=null,tik=0;
 function fahrplan(){const h=Math.floor(uhr());if(alt===null)alt=h;let n=(h-alt+1440)%1440;if(n>240){alt=h;return;}while(n-->0){alt=(alt+1)%1440;for(const g in plan)for(const z of plan[g])if(z.min===alt%60){const T=F.zuege.find(t=>t.g===+g&&t.st==='steht');if(T)T.wunsch=true;}}}
 // Cannstatt hattında öndeki trene mesafe
 const abstand=T=>{let m=1e9;if(T.st==='ein'&&T.a<Z1-40)return m;for(const Q of F.zuege){if(Q===T||!Q.C||Q.st!==T.st)continue;const d=T.st==='aus'?(T.W.L-T.a-T.t.L)-(Q.W.L-Q.a):(Q.W.L-Q.a-Q.t.L)-(T.W.L-T.a);if(d>-20&&d<m)m=d;}return m;};
 const br=(r,b)=>Math.sqrt(Math.max(0,2*b*r));
 function takt(){fahrplan();const nahC=Math.hypot(P.x-2660,P.y-2610)<500;
  for(const T of F.zuege){if(T.st==='ein'&&T.C&&!T.zone&&T.a<HOLD+500&&!F.zuege.some(Q=>Q!==T&&Q.C&&Q.st==='ein'&&!Q.zone&&Q.W.L-Q.a>T.W.L-T.a)&&frei(T.g,false,T))T.zone=true; /* yeşil öndeki trene */}
  for(const T of F.zuege.slice().sort((a,b)=>(b.gast?1:0)-(a.gast?1:0))){if(T.st!=='steht')continue;T.warte-=.5;if(!plan[T.g]&&T.warte<-150)T.wunsch=true;if(T.wunsch&&T.warte<0&&frei(T.g,true,T)){T.st='aus';T.wunsch=false;T.zone=true;}}
  for(const g in leer)leer[g]-=.5;
  const ec=F.zuege.filter(t=>t.st==='ein'&&t.C);
  for(const g of Object.keys(leer).sort((a,b)=>leer[a]-leer[b])){const c=istC(g);if(c){if((leer[g]<0||(nahC&&!ec.length))&&ec.length<2&&ec.every(t=>t.a<t.W.L-650)){delete leer[g];ec.push(neu(+g,'ein'));}}else if(leer[g]<0&&frei(+g,false)){delete leer[g];neu(+g,'ein').zone=true;}}}
 function schritt(dt){if((tik-=dt)<0){tik=.5;takt();}
  for(const T of F.zuege){const auf=T.v<.05&&(T.st==='steht'?!(T.wunsch&&T.warte<1.6):T.dwell>1.6);T.tur=Math.max(0,Math.min(1,(T.tur||0)+(auf?.8:-.9)*dt));}
  for(let i=F.zuege.length-1;i>=0;i--){const T=F.zuege[i];if(T.st==='steht')continue;
   if(T.dwell>0){T.dwell-=dt;T.v=0;if(T.dwell<=0){if(T.gast&&T.st==='aus'&&F.letzter)F.letzter(T);T.halt=1;}continue;}
   const aus=T.st==='aus';let lim=(aus?T.a:T.a)<MUND+(aus?120:260)?V1:T.C?(T.a<Z1?VN:VC):VN;
   if(T.C){lim=Math.min(lim,br(abstand(T)-45,.7));const r=aus?T.hc-T.a:T.a-T.hc;if(!T.halt&&r>-1)lim=Math.min(lim,br(r,.6)+.22);if(!T.halt&&Math.abs(r)<.12||!T.halt&&r<0){T.dwell=T.gast?30:22;T.v=0;continue;}}
   if(aus){T.v+=Math.max(-1.1*dt,Math.min(.6*dt,lim-T.v));T.a+=T.v*dt;if(T.C&&T.a>Z1)T.zone=false;if(T.a>=T.W.L||(!T.C&&T.a+T.t.L*.8>=T.W.L)){if(T.gast&&F.ende)F.ende(T);F.zuege.splice(i,1);leer[T.g]=plan[T.g]?12+Math.random()*25:120+Math.random()*200;}}
   else{lim=Math.min(lim,br(T.a-P0,.5)+.25);if(T.C&&!T.zone)lim=Math.min(lim,br(T.a-HOLD,.7));T.v+=Math.max(-1.2*dt,Math.min(.6*dt,lim-T.v));T.a-=T.v*dt;
    if(T.a<=P0+.05){T.a=P0;T.v=0;T.st='steht';T.zone=false;T.halt=null;T.warte=25+Math.random()*20;benenn(T);if(T.C){T.W=CA[T.g];stopps(T);}}}}}
 // ---- çizim
 const BM=BAHN_MODELLE,mk=(g,n,m)=>{const o=new THREE.InstancedMesh(g,m,n);o.name='yayalar';o.frustumCulled=false;o.count=0;o.receiveShadow=false;   /* ad: hizlandirma.js + lighting.js bunları hareketli sayar */scene.add(o);return o;};
 const M={kxU:mk(BM.kx(true),8,BM.mats),kxM:mk(BM.kx(false),14,BM.mats),reU:mk(BM.dosto(true),12,BM.mats),reM:mk(BM.dosto(false),12,BM.mats),rkU:mk(BM.regioKopf(),20,BM.mats),rkM:mk(BM.regioMitte(),20,BM.mats),rxU:mk(BM.rxKopf(),12,BM.mats),rxM:mk(BM.rxMitte(),12,BM.mats)},fern=mk(new THREE.BoxGeometry(1,1,1),120,new THREE.MeshStandardMaterial({roughness:.6,metalness:.1}));
 for(const m of Object.values(M))m.castShadow=true;
 const A={},B={},m4=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),v=new THREE.Vector3(),one=new THREE.Vector3(1,1,1),sc=new THREE.Vector3(),col=new THREE.Color();
 const DREH={rkU:6.4,rkM:8.4,rxU:6.4,rxM:8.4,kxU:7.7,kxM:8.9,reU:9.8,reM:9.7},HOCH={kx:3.5,re:4.2,rk:3.4,rx:3.4};
 // vagon duruşu: x,y,z (ray üstü), w (yerel +x'in plan açısı), p (eğim)
 F.auto=function(T,c,o){const s=T.a+c.s,d=DREH[c.m];pos(T.W,s+d,A);pos(T.W,s-d,B);o.x=(A.x+B.x)/2;o.y=(A.y+B.y)/2;o.z=(A.z+B.z)/2;o.w=Math.atan2(A.y-B.y,A.x-B.x);o.p=Math.atan2(A.z-B.z,2*d);if(c.um){o.w+=Math.PI;o.p=-o.p;}return o;};
 // yan yön levhaları
 const TX=new Map(),lev=[],pg=new THREE.PlaneGeometry(1.5,.24);const text=t=>{let m=TX.get(t);if(!m){const c=document.createElement('canvas');c.width=384;c.height=62;const g=c.getContext('2d');g.fillStyle='#0b0d0c';g.fillRect(0,0,384,62);g.fillStyle='#ffb43a';g.font='600 34px HbfText, Arial';g.textBaseline='middle';g.fillText(t,10,33,364);const x=new THREE.CanvasTexture(c);x.encoding=THREE.sRGBEncoding;m=new THREE.MeshBasicMaterial({map:x,toneMapped:false});if(TX.size>60){for(const o of TX.values()){o.map.dispose();o.dispose();}TX.clear();for(const l of lev)l.visible=false;}TX.set(t,m);}return m;};
 for(let i=0;i<30;i++){const m=new THREE.Mesh(pg);m.visible=false;m.matrixAutoUpdate=false;scene.add(m);lev.push(m);}
 const LV={kx:[2.98,1.475,-13.1],re:[2.03,1.43,-3.6],rk:[3.03,1.53,-2.2]},ly=new THREE.Matrix4(),lr=new THREE.Quaternion(),UPV=new THREE.Vector3(0,1,0);LV.kx[2]=-9.6;LV.rx=LV.rk;const VORN={re:[12.54,3.63],rk:[9.035,3.05]};VORN.rx=VORN.rk;   // öndeki gösterge (sürücü camının üstü): yerel x, y
 // ---- yakın tren: kapılar kayarak açılır, içi görünür. Parçalar ilk gerektiğinde kurulur
 const OF={},OMAX=8,mIn=new THREE.MeshBasicMaterial({vertexColors:true}),kanatMat=m=>{const c=m.clone();c.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float aKay;attribute float aAc;').replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.x+=aKay*aAc*.94;transformed.z+=sign(position.z)*.035*min(1.0,aAc*6.0);');};c.customProgramCacheKey=()=>'kanat1';return c;},mKan=[kanatMat(BM.mats[0]),kanatMat(BM.mats[1]),BM.mats[2]];
 const of=k=>{if(OF[k])return OF[k];const g=BM.kanat(k),ac=new THREE.InstancedBufferAttribute(new Float32Array(OMAX),1);ac.setUsage(THREE.DynamicDrawUsage);g.setAttribute('aAc',ac);const o=OF[k]={g:mk(BM.offen(k),OMAX,BM.mats),i:mk(BM.innen(k.slice(0,2),k[2]==='U',true).geo,OMAX,mIn),k:mk(g,OMAX,mKan),ac,n:0};o.i.userData.noAO=true;alle.push(o.g,o.i,o.k);return o;};
 const YAK=typeof TEL!=='undefined'&&TEL.on?34:75;
 function zeichne(){for(const k in OF)OF[k].n=0;const cx=camera.position.x,cy=-camera.position.z,n={},L=[];for(const k in M)n[k]=0;let nf=0,nl=0;F.kasten=[];
  for(const T of F.zuege){const G=F.gizle&&F.gizle.T===T?F.gizle.i:-9;T.t.k.forEach((c,i)=>{const s=T.a+c.s;if(s+c.l*.5>T.W.L)return;const o=F.auto(T,c,{}),D=Math.hypot(o.x-cx,o.y-cy);if(D<40)F.kasten.push([o.x,o.y,o.z,Math.cos(o.w),Math.sin(o.w),c.l/2]);if(D>1300||Math.abs(i-G)<=1)return;L.push([D,c,o,T]);});}
  L.sort((a,b)=>a[0]-b[0]);
  for(const [D,c,o,T] of L){e.set(0,o.w,o.p,'YZX');q.setFromEuler(e);v.set(o.x,o.z,-o.y);let m=M[c.m];
   if(D<YAK&&T.tur>.001){const q0=of(c.m);if(q0.n<OMAX){m4.compose(v,q,one);for(const x of [q0.g,q0.i,q0.k])x.setMatrixAt(q0.n,m4);q0.ac.setX(q0.n++,T.tur*T.tur*(3-2*T.tur));m=null;}}
   if(!m||D<320&&n[c.m]<m.instanceMatrix.count){m4.compose(v,q,one);if(m)m.setMatrixAt(n[c.m]++,m4);
    if(D<75&&nl<lev.length-3){const l=LV[c.art],mt=text(T.linie+'  '+T.ziel);for(const s of [1,-1]){const h=lev[nl++];h.material=mt;ly.makeRotationY(s>0?0:Math.PI);ly.setPosition(l[2],l[0],s*l[1]);h.matrix.multiplyMatrices(m4,ly);h.visible=true;}
     const f=c.cab&&VORN[c.art];if(f){const h=lev[nl++];h.material=mt;ly.makeRotationY(Math.PI/2);ly.setPosition(f[0],f[1],0);h.matrix.multiplyMatrices(m4,ly);h.visible=true;}}}
   else if(nf<120){v.y+=HOCH[c.art]/2+.5;sc.set(c.l-.4,HOCH[c.art],2.85);m4.compose(v,q,sc);fern.setMatrixAt(nf,m4);const f=T.t.fern;fern.setColorAt(nf++,col.setRGB(f[0],f[1],f[2]));}}
  for(const k in OF){const o=OF[k];for(const x of [o.g,o.i,o.k]){x.count=o.n;x.instanceMatrix.needsUpdate=true;}o.ac.needsUpdate=true;}
  while(nl<lev.length)lev[nl++].visible=false;
  for(const k in M){M[k].count=n[k];M[k].instanceMatrix.needsUpdate=true;}fern.count=nf;fern.instanceMatrix.needsUpdate=true;if(fern.instanceColor)fern.instanceColor.needsUpdate=true;}
 F.kasten=[];F.blocked=(x,y,z)=>{if(z==null||!SET.trains)return false;for(const k of F.kasten){if(z<k[2]-1.8||z>k[2]+4)continue;const dx=x-k[0],dy=y-k[1];if(Math.abs(dx*k[3]+dy*k[4])<k[5]&&Math.abs(-dx*k[4]+dy*k[3])<1.72)return true;}return false;};
 // ---- çıkış sinyalleri (Gleis başına bir, peron ucunun 5 m ötesinde sağda)
 const SI=[],ko=[];{const bx=(x0,x1,y0,y1,z0,z1)=>{const g=new THREE.BoxBufferGeometry(x1-x0,y1-y0,z1-z0).toNonIndexed();g.translate((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);ko.push(g);};bx(-.07,.07,-.6,4.9,-.07,.07);bx(-.12,.0,3.7,5.1,-.34,.34);bx(-.2,.2,-.7,-.1,-.2,.2);bx(-.1,.02,2.9,3.4,-.22,.22);bx(.07,.5,3.55,3.6,-.3,.3);}
 const gg=new THREE.BufferGeometry();{const p=[],nn=[];for(const g of ko){p.push(...g.attributes.position.array);nn.push(...g.attributes.normal.array);}gg.setAttribute('position',new THREE.Float32BufferAttribute(p,3));gg.setAttribute('normal',new THREE.Float32BufferAttribute(nn,3));}
 const sm=mk(gg,GL.length,new THREE.MeshStandardMaterial({color:0x2b2e31,roughness:.7})),lg=new THREE.CircleGeometry(.115,14);lg.rotateY(-Math.PI/2);const sl=mk(lg,GL.length,new THREE.MeshBasicMaterial({toneMapped:false}));
 for(const g of GL){const W=WG[g],E=HBF_OBEN.D?HBF_OBEN.D.perone[(g-1)>>1].p.reduce((a,b)=>Math.max(a,b[0]),0):430;let s=0;while(s<W.L-6){pos(W,s,A);if(HBF_OBEN.uv(A.x,A.y)[0]>E+5)break;s+=2;}pos(W,s,A);pos(W,s+4,B);const l=Math.hypot(B.x-A.x,B.y-A.y),hx=(B.x-A.x)/l,hy=(B.y-A.y)/l,x=A.x+hy*2.2,y=A.y-hx*2.2,i=SI.length;q.setFromAxisAngle(UPV,Math.atan2(hy,hx));m4.compose(v.set(x,A.z,-y),q,one);sm.setMatrixAt(i,m4);SI.push([g,x-hx*.13,y-hy*.13,A.z,q.clone()]);}
 sm.count=sl.count=SI.length;let sig='';const signale=()=>{const t=SI.map(([g])=>F.zuege.some(T=>T.g===g&&T.st==='aus'&&T.a<MUND+40)?1:0).join('');if(t===sig)return;sig=t;SI.forEach(([g,x,y,z,r],i)=>{const an=t[i]==='1';m4.compose(v.set(x,z+(an?4.35:4.75),-y),r,one);sl.setMatrixAt(i,m4);sl.setColorAt(i,col.setRGB(an?.1:1.6,an?1.5:.08,an?.35:.05));});sl.instanceMatrix.needsUpdate=true;sl.instanceColor.needsUpdate=true;};
 const alle=[...Object.values(M),fern,sm,sl];let last=performance.now(),tick=false,ts=0,fehler=false;(function raf(){tick=true;requestAnimationFrame(raf);})();
 F.zeichne=zeichne;
 // hareket: trendeyken zug_fahrt.js çağırır (kamera aynı karede vagona otursun), değilse çizimden önce burada
 F.bewege=dt=>{if(SET.trains)schritt(dt);F.bewegt=true;};
 const prev=scene.onBeforeRender;scene.onBeforeRender=function(r,s,cam){if(prev)prev.apply(this,arguments);if(!tick||cam!==camera)return;tick=false;const now=performance.now(),dt=Math.min(.12,(now-last)/1000);last=now;
  const an=!!SET.trains&&!(typeof UBAHN_STATION!=='undefined'&&UBAHN_STATION.underground);for(const m of alle)m.visible=an;if(!an)for(const l of lev)l.visible=false;if(!SET.trains){F.kasten=[];return;}try{if(!F.bewegt)schritt(dt);F.bewegt=false;if(an){zeichne();if((ts-=dt)<0){ts=.3;signale();}}}catch(x){if(!fehler){fehler=true;console.error('Fernbahn',x);}}};
 F.schritt=schritt;F.info=()=>({zuege:F.zuege.map(T=>T.g+':'+T.linie+':'+T.st+'@'+Math.round(T.a)),konflikt:GL.map(g=>g+':'+KON[g].size).join(' '),dreiecke:Object.fromEntries(Object.entries(M).map(([k,m])=>[k,m.geometry.attributes.position.count/3]))});
 F.ready=true;console.info('Fernbahn: '+GL.length+' Gleis, '+F.zuege.length+' tren, Cannstatt hattı '+Object.keys(CA).length);}
const say=setInterval(()=>{if(!window.RAYLAR||!RAYLAR.ready||typeof HBF_OBEN==='undefined'||!HBF_OBEN.ready||!HBF_OBEN.uv)return;clearInterval(say);fetch('data/bahn/hbf_abfahrt.json').then(r=>r.json()).then(p=>start(RAYLAR.netz,p)).catch(x=>console.error('Fernbahn',x));},300);
})();
