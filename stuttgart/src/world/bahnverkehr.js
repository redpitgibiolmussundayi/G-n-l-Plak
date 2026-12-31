/* Schienenverkehr (U-Bahn/Stadtbahn DT8 + S-Bahn ET 430) nach echtem VVS-Fahrplan.
 * Datenquelle: data/transit/transit.js -> window.TRANSIT (VVS GTFS, CC BY, "Fahrplandaten: VVS GmbH"):
 *   lines[].dep_first_wd (Werktag-Abfahrten, Sekunden ab 0:00 am ersten Halt), shape_xy (Linienweg), stops.
 * API: window.BAHNVERKEHR  .stats() .paths .trains .spawn(route,dir,sHead) .at(route,dir,s) .info() .rebuild()
 * Einstellung: __settings.trains  1 = an (Standard), 0 = aus (unabhaengig von __settings.life).
 *
 * ZEIT: Fahrplanuhr = Spielzeit (__settings.time). Ein Zug "erscheint" am Fensterrand (Spielfeld +/- ~1,5 km), wenn
 *   Abfahrt am Linienanfang + Strecke/Mittelgeschwindigkeit (ANNAHME: GTFS stop_times nicht extrahiert) erreicht ist.
 *   Bewegung selbst laeuft in ECHTZEIT (Sek.). Bei timeScale>6 (Standard 60) wird der Fahrplan ausgeduennt (Kapazitaet der
 *   Bahnsteige), die Verhaeltnisse zwischen Linien/Tageszeiten bleiben erhalten. Sa/So: nicht unterschieden (nur Werktag).
 * TUNNEL/OBERFLAECHE (ANNAHME, ausser wo benannt): Tunnel zwischen den Haltestellen Hauptbahnhof, Schlossplatz, Charlottenplatz,
 *   Rotebuehlplatz, Berliner Platz, Boersenplatz, Staatsgalerie (+ Rathaus, Neckartor = ANNAHME) bzw. S-Bahn Hbf tief,
 *   Stadtmitte, Feuersee, Schwabstrasse, plus Rampen-Auslauf (U 140 m, S 1500 m = ANNAHME). Charlottenstrasse-Rampe: Daten aus
 *   CHARLOTTENPLATZ.sb (DGM1). Tiefen: Schlossplatz/Charlottenplatz aus UBAHN_STATION (selbst ANNAHME), Hbf Stadtbahn -12 m,
 *   Hbf tief -17 m, Stadtmitte -15 m, Feuersee -16 m unter Gelaende (ANNAHME), sonst U -11 m, S -15 m.
 * BAHNHOEFE (Untergrund-Agent): erwartet window.BAHNHOEFE.{schlossplatz,hbfStadtbahn,hbfSbahn,charlottenplatz} =
 *   {tracks:[{pts:[[x,y],...] (Gleisachse in Fahrtrichtung oder beidseitig), z: Schienenoberkante (lokal, 0=245,6 m NN)}], stop:[x,y] (Bahnsteigmitte)
 *   oder platformEnds:[[x,y],[x,y]]}. Fehlt es, werden Schlossplatz/Charlottenplatz aus UBAHN_STATION abgeleitet, Hbf aus TRANSIT.
 * Modelle: DT8.12 39,11 x 2,65 x 3,715 m (Dottergelb, dunkles Band, schwarze Fensterrahmen); ET 430 4-teilig 68,3 m (verkehrsrot = ANNAHME).
 * Keine Logos. Kein Ton, kein Licht. */
(function(){
'use strict';
if(typeof scene==='undefined'||typeof THREE==='undefined'||typeof TRANSIT==='undefined'||typeof camera==='undefined')return;
const _t0=performance.now();
const SET=window.__settings;if(SET.trains===undefined)SET.trains=1;
const PI=Math.PI,D2R=PI/180,clamp=(x,a,b)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t;
const BV=window.BAHNVERKEHR={paths:[],trains:[],dropped:0,spawned:0};
const STEP=3,WIN={x0:-1500,x1:1800,y0:-1700,y1:2455},MAXACT=48,MAXVIS=12,FAR=800,DETAIL=220;
const tmpM=new THREE.Matrix4(),tmpQ=new THREE.Quaternion(),tmpE=new THREE.Euler(),tmpV=new THREE.Vector3(),tmpS=new THREE.Vector3(),ONE=new THREE.Vector3(1,1,1),tmpC=new THREE.Color();

/* ================= Modelle: src/world/bahn_modelle.js ================= */
const BM=window.BAHN_MODELLE,matTrain=BM.mats;
function mkIM(g,n,mat){const m=new THREE.InstancedMesh(g,mat,n);m.frustumCulled=false;m.count=0;m.castShadow=false;m.receiveShadow=false;scene.add(m);return m;}
const MESH={dt:mkIM(BM.dt8(),32,matTrain),etE:mkIM(BM.etKopf(),32,matTrain),etM:mkIM(BM.etMitte(),32,matTrain),
 far:mkIM(new THREE.BoxGeometry(1,1,1),160,new THREE.MeshStandardMaterial({roughness:0.6,metalness:0.1,emissive:0x151515}))};
// cars: [Laenge, Drehpunkt vorn/hinten relativ zur Wagenmitte (in Fahrtrichtung)]
const carsOf=(L,pv)=>{let a=0;return L.map((l,i)=>{const c={L:l,m:a+l/2,f:pv[i][0],b:pv[i][1]};a+=l;return c;});};
const TYPES={U:{name:'DT8',n:2,Lc:19.555,len:39.11,W:2.65,H:3.715,far:[0.93,0.70,0.05],cars:carsOf([19.555,19.555],[[5.6,-6.6],[6.6,-5.6]])},S:{name:'ET430',n:4,Lc:17.075,len:68.3,W:3.02,H:3.9,far:[0.62,0.07,0.09],cars:carsOf([19.256,14.894,14.894,19.256],[[5.512,-9.628],[7.447,-7.447],[7.447,-7.447],[9.628,-5.512]])}};
for(const k of ['dt','etE','etM'])MESH[k].castShadow=true;

/* ================= Bahnhoefe (Gleisachsen) ================= */
const STATIONS=[];BV.stations=STATIONS;
function densify(p,step){const o=[];for(let i=0;i<p.length;i++){o.push(p[i]);if(i<p.length-1){const a=p[i],b=p[i+1],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(l/step);for(let k=1;k<n;k++)o.push([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n]);}}return o;}
function arcLoc(u0,v0,deg0,len,turn,n){const p=[[u0,v0]];let a=deg0*D2R,u=u0,v=v0;const st=len/n,da=turn*D2R/n;for(let i=0;i<n;i++){a+=da/2;u+=Math.cos(a)*st;v+=Math.sin(a)*st;a+=da/2;p.push([u,v]);}return p;}
// Rahmen F (W(u,v)->Welt): Mittelachse = Stummel(-u) rueckwaerts + Halle + Stummel(+u); Gleis +u = rechts (v-1,75), Gleis -u = links (v+1,75)
function framedStation(F,name,u0,u1,arcP,arcM,z){const TCv=1.75;let cl=arcM.slice().reverse().concat([[u0,0],[u1,0]],arcP);
 const off=sg=>cl.map((p,i)=>{const a=cl[Math.max(0,i-1)],b=cl[Math.min(cl.length-1,i+1)],tx=b[0]-a[0],ty=b[1]-a[1],l=Math.hypot(tx,ty)||1;return F.W(p[0]+(-ty/l)*sg*TCv,p[1]+(tx/l)*sg*TCv);});
 const tp=densify(off(-1),STEP),tm=densify(off(1).reverse(),STEP);
 STATIONS.push({name,tracks:[{pts:tp,z},{pts:tm,z}],stop:F.W((u0+u1)/2,0),src:'UBAHN_STATION'});}
function normTrackPts(p){if(!Array.isArray(p))return null;const o=[];for(const e of p){if(Array.isArray(e))o.push([+e[0],+e[1]]);else if(e&&isFinite(e.x)&&isFinite(e.y))o.push([+e.x,+e.y]);}return o.length>=2&&o.every(q=>isFinite(q[0])&&isFinite(q[1]))?o:null;}
const isNum=x=>typeof x==='number'&&isFinite(x);
// Echtes Format (ubahn_stations.js / hbf_untergrund.js): rails[{pts:[[x,y,z]..] in Fahrtrichtung, stop:[x,y,z], dir, stopS}], zRail.
// z: t.z, sonst 3. Koordinate der Punkte, sonst zRail der Station. Je Gleis eigener Haltepunkt; Gleise mit dir/stopS sind Einrichtungsgleise.
function fromBahnhoefe(name,v){const out=[];const arr=v&&(v.tracks||v.gleise||v.rails);
 if(arr&&arr.length){const tr=[];for(const t of arr){const raw=t.pts||t.path||t.axis||t.points||t;let p=normTrackPts(raw);if(!p&&t.a&&t.b)p=normTrackPts([t.a,t.b]);if(!p)continue;p=densify(p,STEP);
   let z=[t.z,t.zR,t.rayZ].find(isNum);if(z===undefined&&Array.isArray(raw)){const q=raw.find(e=>Array.isArray(e)&&isNum(e[2]));if(q)z=q[2];}
   if(z===undefined)z=[v.z,v.zR,v.rayZ,v.zRail].find(isNum);const zz=z===undefined?NaN:z;
   const stp=t.stop?normTrackPts([t.stop,t.stop]):null,one=!!t.oneWay||!!t.dir||t.stopS!==undefined;
   tr.push({pts:p,z:zz,stop:stp?stp[0]:null});
   if(!one)tr.push({pts:p.slice().reverse(),z:zz,stop:stp?stp[0]:null});}
  if(tr.length){let stop=normTrackPts(v.stop?[v.stop,v.stop]:v.platformEnds||v.peron);let sp;
   if(stop)sp=v.stop?stop[0]:[(stop[0][0]+stop[1][0])/2,(stop[0][1]+stop[1][1])/2];else{const m=tr[0].pts[tr[0].pts.length>>1];sp=m;}
   out.push({name,tracks:tr,stop:sp,src:'BAHNHOEFE'});}}
 else if(v&&typeof v==='object')for(const k of Object.keys(v))if(v[k]&&typeof v[k]==='object'&&!Array.isArray(v[k]))out.push(...fromBahnhoefe(name+'/'+k,v[k]));
 return out;}
let bhSig='';
function bhSigNow(){try{if(typeof BAHNHOEFE==='undefined'||!BAHNHOEFE)return '';return Object.keys(BAHNHOEFE).filter(k=>BAHNHOEFE[k]&&typeof BAHNHOEFE[k]==='object').sort().join(',')+(window.RAYLAR&&RAYLAR.ready?'+raylar':'');}catch(e){return '';}}
function buildStations(){STATIONS.length=0;let usedB=false;bhSig=bhSigNow();
 if(typeof BAHNHOEFE!=='undefined'&&BAHNHOEFE){for(const k of ['schlossplatz','hbfStadtbahn','hbfSbahn','charlottenplatz']){try{const l=fromBahnhoefe(k,BAHNHOEFE[k]);for(const s of l)STATIONS.push(s);if(l.length)usedB=true;}catch(e){console.warn('BAHNHOEFE.'+k+' nicht lesbar',e);}}}
 BV.usedBahnhoefe=usedB;
 if(typeof UBAHN_STATION!=='undefined'&&UBAHN_STATION.stations){try{
  const st=UBAHN_STATION.stations,have=n=>STATIONS.some(s=>s.name.indexOf(n)===0);
  const sp=st.find(s=>s.name==='Schlossplatz'),cp=st.find(s=>s.name==='Charlottenplatz');
  if(sp&&!have('schlossplatz'))framedStation(sp.F,'schlossplatz',-40,40,arcLoc(40,0,0,36,-8,6),arcLoc(-40,0,180,42,28,7),sp.lv.zP-0.9);
  if(cp&&!have('charlottenplatz')){framedStation(cp.F,'charlottenplatz/U5-U15',-76,4,arcLoc(4,0,0,24,6,4),arcLoc(-76,0,180,30,-6,5),cp.lv.zPA-0.9);
   framedStation(cp.lv.FB,'charlottenplatz/Talquerlinie',-40,40,arcLoc(40,0,0,26,-4,4),arcLoc(-40,0,180,26,4,4),cp.lv.zPB-0.9);}
 }catch(e){console.warn('UBAHN_STATION Gleise nicht ableitbar',e);}}}

/* ================= Wege (Polylinien, Splice, Tunnel/Oberflaeche, Hoehenprofil) ================= */
const inWin=(x,y)=>x>=WIN.x0&&x<=WIN.x1&&y>=WIN.y0&&y<=WIN.y1;
function runPoints(sh){let acc=0,cur=null;const runs=[];const mk=(x,y)=>({x,y,z:NaN,k:-1,f:false});
 for(let i=1;i<sh.length;i++){const a=sh[i-1],b=sh[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);let hit=false;
  if(l>0&&Math.max(a[0],b[0])>=WIN.x0&&Math.min(a[0],b[0])<=WIN.x1&&Math.max(a[1],b[1])>=WIN.y0&&Math.min(a[1],b[1])<=WIN.y1){const n=Math.max(1,Math.ceil(l/STEP));
   for(let k=0;k<=n;k++){const x=lerp(a[0],b[0],k/n),y=lerp(a[1],b[1],k/n);if(k===n&&i<sh.length-1)continue;
    if(inWin(x,y)){hit=true;if(!cur){cur={pts:[],d0:acc+l*k/n};runs.push(cur);}cur.pts.push(mk(x,y));}else if(cur){cur=null;}}}
  if(!hit)cur=null;acc+=l;}
 let best=null;for(const r of runs)if(!best||r.pts.length>best.pts.length)best=r;return best;}
function nearIdx(pts,x,y){let b=1e18,bi=0;for(let i=0;i<pts.length;i++){const d=(pts[i].x-x)**2+(pts[i].y-y)**2;if(d<b){b=d;bi=i;}}return bi;}
function dirAt(pts,i,span){const a=pts[Math.max(0,i-span)],b=pts[Math.min(pts.length-1,i+span)];const l=Math.hypot(b.x-a.x,b.y-a.y)||1;return [(b.x-a.x)/l,(b.y-a.y)/l];}
function spliceStation(pts,D){let best=null;
 for(const tr of D.tracks){const A=tr.pts,m=A.length>>1,mi=nearIdx(pts,A[m][0],A[m][1]);const dd=Math.hypot(pts[mi].x-A[m][0],pts[mi].y-A[m][1]);if(dd>30)continue;
  const pd=dirAt(pts,mi,4),a0=A[Math.max(0,m-3)],a1=A[Math.min(A.length-1,m+3)],al=Math.hypot(a1[0]-a0[0],a1[1]-a0[1])||1,cs=pd[0]*(a1[0]-a0[0])/al+pd[1]*(a1[1]-a0[1])/al;
  if(cs<0.85)continue;const ia=nearIdx(pts,A[0][0],A[0][1]),ib=nearIdx(pts,A[A.length-1][0],A[A.length-1][1]);
  if(ib-ia<4||Math.hypot(pts[ia].x-A[0][0],pts[ia].y-A[0][1])>50||Math.hypot(pts[ib].x-A[A.length-1][0],pts[ib].y-A[A.length-1][1])>50)continue;
  if(!best||dd<best.dd)best={tr,ia,ib,dd};}
 if(!best)return null;const ins=best.tr.pts.map(p=>({x:p[0],y:p[1],z:best.tr.z,k:1,f:true}));
 return {pts:pts.slice(0,best.ia).concat(ins,pts.slice(best.ib+1)),tr:best.tr};}
function sbFloor(u){const F=CHARLOTTENPLATZ.sb.floor;if(u<5)return F[0]+0.069*(u-5);const f=(u-5)/5,i=Math.min(F.length-2,Math.floor(f)),k=Math.min(1,f-i);return F[i]*(1-k)+F[i+1]*k;}
function spliceRamp(pts){if(typeof CHARLOTTENPLATZ==='undefined'||!CHARLOTTENPLATZ.sb)return pts;const SB=CHARLOTTENPLATZ.sb,a=SB.ang*D2R,c=Math.cos(a),s=Math.sin(a);
 const L=(x,y)=>{const rx=x-SB.ox,ry=y-SB.oy;return [rx*c+ry*s,-rx*s+ry*c];},W=(u,d)=>[SB.ox+c*u-s*d,SB.oy+s*u+c*d];
 let first=-1,last=-1,cnt=0,uF=0,uL=0;for(let i=0;i<pts.length;i++){const q=L(pts[i].x,pts[i].y);if(q[0]>=-30&&q[0]<=140&&Math.abs(q[1])<9){if(first<0){first=i;uF=q[0];}last=i;uL=q[0];cnt++;}}
 if(cnt<20||last-first+1>cnt*1.5)return pts;const fwd=uL>uF,dTr=fwd?-1.6:2.0,ins=[];
 for(let k=0;k<=57;k++){const u=fwd?-30+k*(170/57):140-k*(170/57),w=W(u,dTr);let z=NaN,kk=1;
  if(u>=3){kk=u<=138?2:0;const fl=sbFloor(u),t=clamp((u-120)/20,0,1);z=fl+(hAt(w[0],w[1])+0.02-fl)*t*t*(3-2*t);}
  ins.push({x:w[0],y:w[1],z,k:kk,f:true});}
 return pts.slice(0,first).concat(ins,pts.slice(last+1));}
function densPts(pts){const o=[];for(let i=0;i<pts.length;i++){o.push(pts[i]);if(i<pts.length-1){const a=pts[i],b=pts[i+1],l=Math.hypot(b.x-a.x,b.y-a.y),n=Math.ceil(l/(STEP+0.3));for(let k=1;k<n;k++)o.push({x:lerp(a.x,b.x,k/n),y:lerp(a.y,b.y,k/n),z:NaN,k:-1,f:false});}}return o;}
function smoothPts(pts,n){if(pts.some(p=>p.g))n=8;const m=pts.length,ax=new Float64Array(m),ay=new Float64Array(m);for(let i=0;i<m;i++){ax[i]=pts[i].x;ay[i]=pts[i].y;}
 let bx=ax.slice(),by=ay.slice(),px=ax,py=ay;for(let p=0;p<n;p++){for(let i=1;i<m-1;i++){if(pts[i].f){bx[i]=px[i];by[i]=py[i];}else{bx[i]=(px[i-1]+2*px[i]+px[i+1])/4;by[i]=(py[i-1]+2*py[i]+py[i+1])/4;}}bx[0]=px[0];by[0]=py[0];bx[m-1]=px[m-1];by[m-1]=py[m-1];const tx=px,ty=py;px=bx;py=by;bx=tx;by=ty;}
 for(let i=0;i<m;i++){pts[i].x=px[i];pts[i].y=py[i];}}
const TUN_U=/Hauptbahnhof|Schlossplatz|Charlottenplatz|Rotebühlplatz|Berliner Platz|Börsenplatz|Staatsgalerie|Rathaus|Neckartor/,TUN_S=/Hauptbahnhof|Stadtmitte|Feuersee|Schwabstra/;
function depthFor(name,mode){if(mode==='U')return /Hauptbahnhof/.test(name)?12:11;if(/Hauptbahnhof/.test(name))return 17;if(/Stadtmitte/.test(name))return 15;if(/Feuersee/.test(name))return 16;return 15;}
// S-Bahn auf gemessene Gleise legen (RAYLAR, DOP20): Viterbi, Rechtsverkehr (Ziel 2,2 m rechts der GTFS-Linie); Tunnelmund laut Luftbild bei (270,1121)
const MUND=1123;
function aufGleise(pts,u){if(!window.RAYLAR||!RAYLAR.ready)return pts;const n=pts.length,C=[];let any=false;
 for(let i=0;i<n;i++){const p=pts[i],c=[{x:p.x,y:p.y,z:NaN,d:0,r:0,q:2.2}];if(u?p.y>1395&&p.x>206&&p.x<680:p.y>MUND-2&&p.x>200&&p.x<1240){const a=pts[Math.max(0,i-2)],b=pts[Math.min(n-1,i+2)],l=Math.hypot(b.x-a.x,b.y-a.y)||1,hx=(b.x-a.x)/l,hy=(b.y-a.y)/l,best=new Map();
   for(const g of RAYLAR.near(p.x,p.y,u?9:18,u)){const dx=g[0]-p.x,dy=g[1]-p.y,al=dx*hx+dy*hy;if(Math.abs(al)>1.6||Math.abs(g[3]*hx+g[4]*hy)<.95)continue;const d=dx*hy-dy*hx;const k=Math.round(d*3);if(!best.has(k)||Math.abs(al)<Math.abs(best.get(k).al))best.set(k,{x:g[0]-hx*0,y:g[1],z:g[2],d,al,r:1,gx:g[3],gy:g[4],q:.012*(d-(u?1.6:2.2))**2});}
   for(const o of best.values()){o.x-=o.gx*0;c.push(o);}if(best.size)any=true;}C.push(c);}
 if(!any)return pts;const F=[C[0].map(c=>c.q)],B=[[]];
 for(let i=1;i<n;i++){const f=[],b=[];for(const c of C[i]){let m=1e18,mi=0;for(let j=0;j<C[i-1].length;j++){const o=C[i-1][j];let t;if(c.r&&o.r){const dx=c.x-o.x,dy=c.y-o.y;t=Math.abs(dx*c.gy-dy*c.gx);t=t*t*60;}else t=c.r!==o.r?6:0;const v=F[i-1][j]+t;if(v<m){m=v;mi=j;}}f.push(m+c.q);b.push(mi);}F.push(f);B.push(b);}
 let j=F[n-1].indexOf(Math.min(...F[n-1]));const out=new Array(n);for(let i=n-1;i>=0;i--){const c=C[i][j];out[i]={x:c.x,y:c.y,z:c.r?c.z:pts[i].z,k:c.r?0:pts[i].k,f:pts[i].f,g:!!c.r};j=B[i][j]||0;}return out;}
// S1–S3: Hbf → Rosenstein tüneli kendi iki rayında (data/bahn/gleise_netz.json "sbahn": 0 gidiş, 1 dönüş)
function cannstattHat(pts){const S=window.RAYLAR&&RAYLAR.ready&&RAYLAR.netz&&RAYLAR.netz.sbahn;if(!S)return pts;const e=pts[pts.length-1],aus=e.x>1700;if(!aus&&!(pts[0].x>1700))return pts;
 const q=S[aus?0:1],A=[];for(let i=0;i<q.length;i+=3)A.push({x:q[i],y:q[i+1],z:q[i+2],k:0,f:false,g:true});if(!aus)A.reverse();const B=densPts3(A),a=aus?A[0]:A[A.length-1],i=nearIdx(pts,a.x,a.y);return aus?pts.slice(0,i-1).concat(B):B.concat(pts.slice(i+2));}
function densPts3(A){const o=[];A.forEach((b,i)=>{if(i){const a=A[i-1],n=Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/3);for(let k=1;k<n;k++)o.push({...b,x:lerp(a.x,b.x,k/n),y:lerp(a.y,b.y,k/n),z:lerp(a.z,b.z,k/n)});}o.push(b);});return o;}
function buildPath(line,idx){const mode=line.type==='S'?'S':'U';if(!line.dep_first_wd||!line.dep_first_wd.length)return null;
 const run=runPoints(line.shape_xy);if(!run||run.pts.length<30)return null;let pts=run.pts;const spl=[];
 for(const D of STATIONS){const r=spliceStation(pts,D);if(r){pts=r.pts;spl.push({D,tr:r.tr});}}
 if(mode==='U')pts=spliceRamp(pts);
 pts=densPts(pts);pts=aufGleise(pts,mode==='U');if(mode==='S')pts=cannstattHat(pts);smoothPts(pts,40);const n=pts.length,X=new Float64Array(n),Y=new Float64Array(n),S=new Float64Array(n),Z=new Float64Array(n),K=new Int8Array(n);
 for(let i=0;i<n;i++){X[i]=pts[i].x;Y[i]=pts[i].y;S[i]=i?S[i-1]+Math.hypot(X[i]-X[i-1],Y[i]-Y[i-1]):0;K[i]=pts[i].k;Z[i]=pts[i].z;}
 if(pts.some(p=>p.g)){const q=Z.slice();for(let r=0;r<20;r++){for(let i=1;i<n-1;i++)if(pts[i].g&&isFinite(Z[i-1])&&isFinite(Z[i+1]))q[i]=(Z[i-1]+2*Z[i]+Z[i+1])/4;Z.set(q);}for(let i=0;i<n;i++)if(mode==='S'&&!pts[i].g&&Y[i]>MUND&&X[i]>200&&K[i]<0)K[i]=0;}
 const L=S[n-1],stops=[];let prevS=-999;const T=TRANSIT;
 for(const id of line.stops){const st=T.stops[id];if(!st)continue;let x=st.x,y=st.y;
  for(const d of spl){const sp=d.tr.stop||d.D.stop;if(Math.hypot(sp[0]-x,sp[1]-y)<90){x=sp[0];y=sp[1];break;}}
  let bi=0,b=1e18;for(let i=0;i<n;i++){const d=(X[i]-x)**2+(Y[i]-y)**2;if(d<b){b=d;bi=i;}}
  if(Math.sqrt(b)>70||bi<=0||bi>=n-1)continue;if(S[bi]<prevS+60)continue;prevS=S[bi];stops.push({i:bi,s:S[bi],name:st.name,tun:(mode==='U'?TUN_U:TUN_S).test(st.name)});}
 const tail=mode==='U'?140:1500,mark=(a,b)=>{for(let i=0;i<n;i++)if(S[i]>=a&&S[i]<=b&&K[i]<0)K[i]=1;};
 for(let j=0;j<stops.length;j++){if(!stops[j].tun)continue;const pv=stops[j-1],nx=stops[j+1];
  if(pv&&pv.tun)mark(pv.s,stops[j].s);if(!pv||!pv.tun)mark(stops[j].s-tail,stops[j].s);if(!nx||!nx.tun)mark(stops[j].s,stops[j].s+tail);}
 for(let i=0;i<n;i++)if(K[i]<0)K[i]=0;
 for(let i=0;i<n;i++)if(!isFinite(Z[i])&&K[i]!==1)Z[i]=hAt(X[i],Y[i])+0.02;
 for(const s of stops)if(s.tun&&K[s.i]===1&&!isFinite(Z[s.i]))Z[s.i]=hAt(X[s.i],Y[s.i])-depthFor(s.name,mode);   // ANNAHME-Tiefe
 const anc=[];for(let i=0;i<n;i++)if(isFinite(Z[i]))anc.push(i);
 if(!anc.length)return null;
 let ai=0;for(let i=0;i<n;i++)if(!isFinite(Z[i])){while(ai<anc.length&&anc[ai]<i)ai++;const hi=ai<anc.length?anc[ai]:-1,lo=ai>0?anc[ai-1]:-1;
  if(lo>=0&&hi>=0)Z[i]=lerp(Z[lo],Z[hi],(S[i]-S[lo])/(S[hi]-S[lo]||1));else Z[i]=Z[lo>=0?lo:hi];}
 // S-Bahn oberirdisch: Steigung hoechstens 4 % (ANNAHME), DGM-Stufen an Bruecken/Stuetzmauern werden ausgeglichen
 if(mode==='S'){const hi=Z.slice(),lo=Z.slice(),g=.04,o=i=>K[i]===0;for(let i=1;i<n;i++)if(o(i)&&o(i-1)){const d=g*(S[i]-S[i-1]);hi[i]=Math.max(hi[i],hi[i-1]-d);lo[i]=Math.min(lo[i],lo[i-1]+d);}for(let i=n-2;i>=0;i--)if(o(i)&&o(i+1)){const d=g*(S[i+1]-S[i]);hi[i]=Math.max(hi[i],hi[i+1]-d);lo[i]=Math.min(lo[i],lo[i+1]+d);}for(let i=0;i<n;i++)if(o(i))Z[i]=(hi[i]+lo[i])/2;}
 // Ankunftsmoment am Fensterrand: Abfahrt + Strecke/Mittelgeschwindigkeit (ANNAHME U 8, S 11 m/s)
 const vAvg=mode==='U'?8:11,ev=[];for(const d of line.dep_first_wd)ev.push(((d+run.d0/vAvg)%86400+86400)%86400);ev.sort((a,b)=>a-b);
 const E=[];for(const e of ev)if(!E.length||e-E[E.length-1]>40)E.push(e);
 const term=line.stops.length&&stops.length&&stops[stops.length-1].s+TYPES[mode].len>L-8&&T.stops[line.stops[line.stops.length-1]]&&stops[stops.length-1].name===T.stops[line.stops[line.stops.length-1]].name;
 return {G:pts.map(p=>p.g?1:0),i:idx,line,route:line.route,dir:line.dir,mode,X,Y,Z,S,K,L,n,stops,E,ptr:0,len:TYPES[mode].len,Lc:TYPES[mode].Lc,term:!!term,vAvg,spliced:spl.map(d=>d.D.name)};}
function buildAll(){const t=performance.now();BV.paths.length=0;BV.trains.length=0;buildStations();let i=0;
 for(const line of TRANSIT.lines){if(line.type!=='U'&&line.type!=='S')continue;try{const p=buildPath(line,i++);if(p)BV.paths.push(p);}catch(e){console.warn('Bahnverkehr Pfad',line.route,line.dir,e);}}
 for(const P of BV.paths)for(const s of P.stops)s.hs=Math.min(s.s+P.len/2,P.L-1);
 BV.buildMs=Math.round(performance.now()-t);}

/* ================= Simulation ================= */
function pos(P,s,o){if(s<0)s=0;else if(s>P.L)s=P.L;const S=P.S;let lo=0,hi=P.n-1;while(hi-lo>1){const m=(lo+hi)>>1;if(S[m]<=s)lo=m;else hi=m;}
 const d=S[hi]-S[lo],t=d>1e-6?(s-S[lo])/d:0;o.x=lerp(P.X[lo],P.X[hi],t);o.y=lerp(P.Y[lo],P.Y[hi],t);o.z=lerp(P.Z[lo],P.Z[hi],t);o.k=P.K[lo];return o;}
const tA={x:0,y:0,z:0,k:0},tB={x:0,y:0,z:0,k:0},tC={x:0,y:0,z:0,k:0};
function vLim(P,k){if(P.mode==='U')return k===1?15:k===2?10:11;return k===1?20:24;}
function dwellT(rate){return rate<=6?30:Math.max(12,30*Math.sqrt(6/rate));}   // ~30 s Halt (Echtzeit); bei hoher Zeitraffer-Rate kuerzer
let pvt=null,lastSet=null,wasOff=false,vt=0,rate=1;
function clock(dt){const now=(((SET.time%24)+24)%24)*3600;if(lastSet===null){lastSet=now;vt=now;pvt=now;rate=Math.max(1,SET.timeScale||1);return {adv:0,jump:true};}
 let d=now-lastSet;if(d<-43200)d+=86400;if(d>43200)d-=86400;lastSet=now;pvt=vt;
 if(d===0){rate=1;vt=(vt+dt)%86400;return {adv:dt,jump:false};}
 if(d<0||d>900){vt=now;rate=Math.max(1,SET.timeScale||1);return {adv:0,jump:true};}
 vt=now;rate=Math.max(1,d/Math.max(dt,1e-3));return {adv:d,jump:false};}
function hash(a,b){let h=(a*2654435761+b*40503+12345)>>>0;h^=h>>>13;h=Math.imul(h,0x5bd1e995)>>>0;return (h>>>0)/4294967296;}
// Position + Fahrtrichtung bei Kopfposition s (am Wegbeginn s<5: Richtung vorwaerts statt rueckwaerts, sonst Richtung 0/0)
function pose(P,s,T){pos(P,s,tA);T.x=tA.x;T.y=tA.y;T.z=tA.z;T.k=tA.k;const fw=s<5;pos(P,fw?s+5:s-5,tB);
 const hx=fw?tB.x-tA.x:tA.x-tB.x,hy=fw?tB.y-tA.y:tA.y-tB.y,l=Math.hypot(hx,hy)||1;T.hx=hx/l;T.hy=hy/l;return T;}
const tmpT={x:0,y:0,z:0,k:0,hx:1,hy:0};
function clear(P,s){pose(P,s,tmpT);
 for(const T of BV.trains){if(Math.hypot(T.x-tmpT.x,T.y-tmpT.y)<T.len+25&&T.hx*tmpT.hx+T.hy*tmpT.hy>0.5)return false;}return true;}
function startClear(P){return clear(P,0);}
function mkTrain(P,s,v,age){const T={P,s,v,ns:0,dwell:0,x:0,y:0,hx:1,hy:0,len:P.len,id:BV.spawned++,k:0,vis:0,d2:0};
 pose(P,s,T);
 while(T.ns<P.stops.length&&P.stops[T.ns].hs<s+3)T.ns++;BV.trains.push(T);return T;}
function spawnEvent(P,k,age){if(BV.trains.length>=MAXACT)return;const keep=rate<=6?1:clamp(6/rate,0.06,1);   // Ausduennung: Bahnsteigkapazitaet (1 Zug/~20 s Echtzeit je Richtung)
 if(hash(P.i+1,k)>keep)return;
 if(age>0){const s=age*(P.mode==='U'?8.2:11.5);if(s>P.L+P.len)return;if(!clear(P,s))return;mkTrain(P,s,vLim(P,0)*0.8,age);}
 else{if(!startClear(P)){BV.dropped++;return;}mkTrain(P,0,vLim(P,0)*0.7,0);}}
function reseed(){BV.trains.length=0;const cand=[];
 for(const P of BV.paths){const n=P.E.length;let p=0;while(p<n&&P.E[p]<=vt)p++;P.ptr=n?p%n:0;const maxAge=P.L/(P.mode==='U'?8.2:11.5)+60;
  for(let k=0;k<n;k++){const e=P.E[k],dlt=((vt-e)%86400+86400)%86400,age=dlt/rate;if(age>0&&age<maxAge)cand.push({P,k,age,h:hash(P.i+101,k)});}}
 cand.sort((a,b)=>a.h-b.h);   // gleichmaessig ueber alle Linien verteilen, damit MAXACT nicht von den ersten Linien belegt wird
 for(const q of cand){if(BV.trains.length>=MAXACT)break;spawnEvent(q.P,q.k,q.age);}}
function fire(adv){for(const P of BV.paths){const n=P.E.length;let g=0;while(g++<n){let d=P.E[P.ptr]-pvt;d=((d%86400)+86400)%86400;if(d===0)d=86400;if(d<=adv){spawnEvent(P,P.ptr,(adv-d)/rate);P.ptr=(P.ptr+1)%n;}else break;}}}
function stepAll(dt){const A=BV.trains;
 for(const T of A)pose(T.P,T.s,T);
 const brk=1.0,acc=0.9,wet=(SET.rain||0)>0.3?0.9:1;
 for(let a=A.length-1;a>=0;a--){const T=A[a],P=T.P;
  if(T.dwell>0){T.dwell-=dt;T.v=0;if(T.dwell<=0){T.ns++;if(P.term&&T.ns>=P.stops.length){A.splice(a,1);continue;}}continue;}
  let vt2=vLim(P,T.k)*wet;const st=P.stops[T.ns];
  if(st){const dS=st.hs-T.s;if(dS<-1.5)T.ns++;else{if(dS<=0.4&&T.v<1.0){T.s=Math.max(T.s,st.hs-0.2);T.v=0;T.dwell=dwellT(rate);continue;}
    vt2=Math.min(vt2,Math.max(0.6,Math.sqrt(2*brk*0.85*Math.max(0,dS-0.3))));}}
  for(const U of A){if(U===T)continue;const dx=U.x-T.x,dy=U.y-T.y;if(dx>400||dx<-400||dy>400||dy<-400)continue;if(U.hx*T.hx+U.hy*T.hy<0.7)continue;
   const al=dx*T.hx+dy*T.hy,lat=Math.abs(-dx*T.hy+dy*T.hx);if(lat>2.4||al<=0||al>350)continue;const gap=al-U.len;
   vt2=Math.min(vt2,U.v+Math.sqrt(2*brk*0.7*Math.max(0,gap-10)));}
  T.v+=clamp(vt2-T.v,-brk*1.6*dt,acc*dt);if(T.v<0)T.v=0;T.s+=T.v*dt;
  if(T.s-T.len>P.L+2)A.splice(a,1);}}

/* ================= Darstellung ================= */
let under=false;
const playerUnder=()=>(typeof UBAHN_STATION!=='undefined'&&UBAHN_STATION.underground)||(typeof BAHNHOEFE!=='undefined'&&BAHNHOEFE&&BAHNHOEFE.underground===true)||window.__underground===true||(typeof HBF_UG!=='undefined'&&typeof hero!=='undefined'&&typeof P!=='undefined'&&!!HBF_UG.isInside&&!!HBF_UG.isInside(P.x,P.y,hero.position.y));
function carMatrix(P,sc,flip,out,C){pos(P,sc+C.f,tB);pos(P,sc+C.b,tC);const w=C.f/(C.f-C.b);tA.x=tB.x+(tC.x-tB.x)*w;tA.y=tB.y+(tC.y-tB.y)*w;tA.z=tB.z+(tC.z-tB.z)*w;tA.k=tB.k===1&&tC.k===1?1:tB.k===1?tC.k:tB.k;const dx=tB.x-tC.x,dy=tB.y-tC.y,a=Math.atan2(dy,dx),pit=Math.atan2(tB.z-tC.z,Math.hypot(dx,dy)||1);
 tmpE.set(0,flip?a+PI:a,flip?-pit:pit,'YZX');tmpQ.setFromEuler(tmpE);tmpV.set(tA.x,tA.z,-tA.y);out.k=tA.k;return tmpQ;}
function render(){const cx=camera.position.x,cy=-camera.position.z;under=playerUnder();let nd=0,ne=0,nm=0,nf=0,nah=false;const cand=[];
 for(const T of BV.trains){const dx=T.x-T.hx*T.len/2-cx,dy=T.y-T.hy*T.len/2-cy;T.d2=dx*dx+dy*dy;if(T.d2<FAR*FAR)cand.push(T);}
 cand.sort((a,b)=>a.d2-b.d2);const o={k:0};
 for(let t=0;t<cand.length&&t<MAXVIS;t++){const T=cand[t],P=T.P,Ty=TYPES[P.mode],near=T.d2<DETAIL*DETAIL;
  for(let c=0;c<Ty.n;c++){const Cr=Ty.cars[c],sc=T.s-Cr.m;if(sc<0||sc>P.L)continue;
   carMatrix(P,sc,c===Ty.n-1,o,Cr);if(o.k===1&&!under)continue;if(o.k!==1&&under)continue;nah=nah||near;
   if(near){const mesh=P.mode==='U'?MESH.dt:(c===0||c===Ty.n-1?MESH.etE:MESH.etM),cnt=mesh===MESH.dt?nd:(mesh===MESH.etE?ne:nm);if(cnt>=32)continue;
    tmpM.compose(tmpV,tmpQ,ONE);mesh.setMatrixAt(cnt,tmpM);if(mesh===MESH.dt)nd++;else if(mesh===MESH.etE)ne++;else nm++;}
   else if(nf<160){tmpV.y+=Ty.H*0.5;tmpS.set(Cr.L-0.3,Ty.H-0.4,Ty.W);tmpM.compose(tmpV,tmpQ,tmpS);MESH.far.setMatrixAt(nf,tmpM);tmpC.setRGB(Ty.far[0],Ty.far[1],Ty.far[2]);MESH.far.setColorAt(nf,tmpC);nf++;}}}
 MESH.dt.count=nd;MESH.etE.count=ne;MESH.etM.count=nm;MESH.far.count=nf;
 for(const m of [MESH.dt,MESH.etE,MESH.etM,MESH.far]){m.instanceMatrix.needsUpdate=true;}if(nf&&MESH.far.instanceColor)MESH.far.instanceColor.needsUpdate=true;BV.vis=nd+ne+nm+nf;for(const k of ['dt','etE','etM'])MESH[k].visible=MESH[k].count>0;MESH.far.visible=nf>0;const h=((SET.time%24)+24)%24,g=under?1:h<6||h>20.5?1:h<7.5?(7.5-h)/1.5:h>18.5?(h-18.5)/2:0;BM.gece(g);}

// Pfadhoehen entstehen vor dem Laden der Kacheln (grobes Gelaende): Oberflaechenpunkte der Stadtbahn nahe der Kamera nachfuehren
let hPoll=0;function hoehen(){const cx=camera.position.x,cy=-camera.position.z;for(const P of BV.paths){if(P.mode!=='U')continue;for(let i=0;i<P.n;i++)if(P.K[i]===0&&!P.G[i]&&Math.abs(P.X[i]-cx)<420&&Math.abs(P.Y[i]-cy)<420)P.Z[i]=hAt(P.X[i],P.Y[i])+0.02;}}

/* ================= Treiber (scene.onBeforeRender-Kette, wie strassenleben.js) ================= */
const ST={n:0,sum:0,max:0};let tick=true,lastNow=performance.now(),errOnce=false,bhPoll=0;
(function raf(){tick=true;requestAnimationFrame(raf);})();
function setVis(v){for(const m of Object.values(MESH))m.visible=v;}
const prevOBR=scene.onBeforeRender;
scene.onBeforeRender=function(r,s,cam){if(prevOBR)prevOBR.apply(this,arguments);
 if(!tick||!(cam&&cam.isPerspectiveCamera)||cam!==camera)return;tick=false;
 const now=performance.now(),dt=Math.min(0.1,(now-lastNow)/1000);lastNow=now;
 if(!SET.trains){wasOff=true;setVis(false);return;}
 try{const t0=performance.now();setVis(true);if(!oldTramsOff)killOldTrams();
  if(wasOff){wasOff=false;lastSet=null;BV.trains.length=0;}
  if((bhPoll-=dt)<=0){bhPoll=2;if(bhSigNow()!==bhSig){buildAll();reseedLater();}}   // BAHNHOEFE nachtraeglich erweitert (z. B. Hbf spaeter geladen) -> Wege neu bauen
  if((hPoll-=dt)<=0){hPoll=1.5;hoehen();}
  const c=clock(dt);if(c.jump)reseed();else if(c.adv>0)fire(c.adv);
  stepAll(dt);render();
  const ms=performance.now()-t0;ST.n++;ST.sum+=ms;ST.max=Math.max(ST.max,ms);
 }catch(e){if(!errOnce){errOnce=true;console.error('Bahnverkehr Fehler',e);}}};
function reseedLater(){lastSet=null;}

/* ================= API / Debug ================= */
BV.stats=()=>({frames:ST.n,avgMs:+(ST.sum/Math.max(1,ST.n)).toFixed(3),maxMs:+ST.max.toFixed(2),active:BV.trains.length,drawnCars:BV.vis|0,dropped:BV.dropped,paths:BV.paths.length,buildMs:BV.buildMs,usedBahnhoefe:!!BV.usedBahnhoefe,stations:STATIONS.map(s=>s.name+':'+s.src),vt:Math.round(vt),rate:+rate.toFixed(1)});
BV.resetStats=()=>{ST.n=0;ST.sum=0;ST.max=0;};
BV.find=(route,dir)=>BV.paths.find(p=>p.route===route&&String(p.dir)===String(dir));
BV.at=(route,dir,s)=>{const P=BV.find(route,dir);return P?Object.assign({},pos(P,s,{x:0,y:0,z:0,k:0})):null;};
BV.spawn=(route,dir,sHead,v)=>{const P=BV.find(route,dir);if(!P)return null;const T=mkTrain(P,sHead||0,v===undefined?0:v);return T;};
BV.info=()=>BV.paths.map(P=>({route:P.route,dir:P.dir,mode:P.mode,L:Math.round(P.L),trips:P.E.length,tunnelM:Math.round(P.K.reduce((a,k,i)=>a+(k===1&&i?P.S[i]-P.S[i-1]:0),0)),spliced:P.spliced,stops:P.stops.map(s=>s.name+'@'+Math.round(s.s)+(s.tun?'T':''))}));
BV.rebuild=()=>{buildAll();lastSet=null;};
BV.TYPES=TYPES;BV.pos=pos;

buildAll();
// Alte Zufalls-Stadtbahn (strassenleben.js, Charlottenstrasse-Rampe) abschalten: Attrappen blockieren spawnTram (TRAMS.length>=3), werden nie gezeichnet.
// Beim Start schon erzeugte Zufallsbahnen werden entfernt (lane.tr leeren), dann 3 Attrappen eingesetzt.
let oldTramsOff=false;
function killOldTrams(){if(oldTramsOff)return;try{const TR=window.STRASSENLEBEN&&STRASSENLEBEN.trams;if(!TR)return;for(const t of TR)if(t.lane&&t.lane.tr)t.lane.tr.length=0;TR.length=0;
 for(let i=0;i<3;i++)TR.push({lane:{L:0,X:[0],Y:[0],Z:[0],S:[0],tr:[]},s:-1e6,v:0,len:1,vmax:0});oldTramsOff=true;}catch(e){}}
if(SET.trains)killOldTrams();
console.info('Bahnverkehr: '+BV.paths.length+' Wege, '+STATIONS.length+' Bahnhofsachsen ('+(BV.usedBahnhoefe?'BAHNHOEFE':'UBAHN_STATION/TRANSIT')+'), '+Math.round(performance.now()-_t0)+' ms');
})();
