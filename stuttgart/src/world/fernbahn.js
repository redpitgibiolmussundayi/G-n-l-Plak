/* Hbf (oben) trenleri: Gleis 1–16'ya gelen, bekleyen ve kalkan Regionalzug / IC + çıkış sinyalleri. bahnverkehr.js'ten SONRA yüklenir.
   Yollar: data/bahn/gleise_netz.json (ölçülen raylar + makaslar, tools/bahn/weichen.py). Kalkışlar: data/bahn/hbf_abfahrt.json (Eren'in videosu), kalkış tablosuyla aynı veri.
   Hareket gerçek hızda; oyun saati hızlıysa makas alanı boşalınca kalkar (rötar). ANNAHME: tren tipi ve boyu, hızlar (40/80 km/h), bekleme, tabloda olmayan peronlardaki trenler, sinyal yeri. Logo yok.
   API: FERNBAHN.zuege, .blocked(x,y,z), .info(). Kapatmak için __settings.trains=0 */
(function(){
'use strict';
if(typeof scene==='undefined'||!window.BAHN_MODELLE)return;
const F=window.FERNBAHN={ready:false,zuege:[],wege:{},blocked(){return false;},info(){return null;}},SET=window.__settings;
const TYP={RE:{autos:[['rk',20],['rm',17.8],['rm',17.8],['rm',17.8],['rk',20]],fern:[.9,.9,.88]},RE2:{autos:[['rk',20],['rm',17.8],['rm',17.8],['rk',20],['rk',20],['rm',17.8],['rm',17.8],['rk',20]],fern:[.9,.9,.88]},IC:{autos:[['wg',26.4],['wg',26.4],['wg',26.4],['wg',26.4],['wg',26.4],['lk',18.9]],fern:[.88,.88,.88]}};
for(const t of Object.values(TYP)){let a=0;t.k=t.autos.map(([m,l],i)=>{const c={m,l,s:a+l/2,um:m==='rk'&&(i===0||(i>0&&t.autos[i-1][0]==='rk'))};a+=l;return c;});t.L=a;}   // um: burun tampona bakar
const P0=9,MUND=430,V1=11,V2=22;
const pos=(W,s,o)=>{const S=W.S,n=S.length;s=Math.max(0,Math.min(W.L,s));let i=Math.min(n-2,Math.floor(s/W.d));while(i>0&&S[i]>s)i--;while(i<n-2&&S[i+1]<s)i++;const t=(s-S[i])/((S[i+1]-S[i])||1);o.x=W.X[i]+(W.X[i+1]-W.X[i])*t;o.y=W.Y[i]+(W.Y[i+1]-W.Y[i])*t;o.z=W.Z[i]+(W.Z[i+1]-W.Z[i])*t;return o;};
function weg(p){const Q=[];for(let i=0;i<p.length;i+=3)Q.push([p[i],p[i+1],p[i+2]]);
 // ölçüm titremesi yumuşatılır (ray ekseninden sapma birkaç cm)
 for(let k=0;k<3;k++)for(let i=1;i<Q.length-1;i++)for(let j=0;j<3;j++)Q[i][j]=Q[i][j]*.5+(Q[i-1][j]+Q[i+1][j])*.25;
 const W={X:[],Y:[],Z:[],S:[]};let s=0;Q.forEach((q,i)=>{if(i)s+=Math.hypot(q[0]-Q[i-1][0],q[1]-Q[i-1][1]);W.X.push(q[0]);W.Y.push(q[1]);W.Z.push(q[2]);W.S.push(s);});W.L=s;W.d=s/(Q.length-1);return W;}
function start(NETZ,PLAN){
 const WG=F.wege;for(const g in NETZ.fahrwege)WG[g]=weg(NETZ.fahrwege[g]);const GL=Object.keys(WG).map(Number);
 // makas alanında aynı raya düşen yollar birbirini kilitler
 const KON={},raster={};for(const g of GL){KON[g]=new Set();const W=WG[g],o={};for(let s=MUND-40;s<W.L;s+=5){pos(W,s,o);const i=Math.round(o.x/4),j=Math.round(o.y/4);for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){const k=(i+a)+'_'+(j+b),h=raster[k];if(h)for(const q of h)if(q[0]!==g&&Math.hypot(q[1]-o.x,q[2]-o.y)<3.4){KON[g].add(q[0]);KON[q[0]].add(g);}}(raster[i+'_'+j]=raster[i+'_'+j]||[]).push([g,o.x,o.y]);}}
 // ---- trenler
 const plan={};for(const z of PLAN.zuege)(plan[z.gleis]=plan[z.gleis]||[]).push(z);
 const typ=g=>{const z=(plan[g]||[])[0];return z?(z.zug.startsWith('IC')?'IC':z.zug.startsWith('RE ')?'RE2':'RE'):g===7||g===4?'IC':'RE';};
 const neu=(g,a,st)=>{const T={g,W:WG[g],t:TYP[typ(g)],a,v:0,st,warte:20+Math.random()*50,wunsch:false};F.zuege.push(T);return T;};
 const leer={};for(const g of GL){if(plan[g]||[4,7,11].includes(g))neu(g,P0,'steht');else leer[g]=60+Math.random()*200;}
 const frei=(g,aus)=>{for(const T of F.zuege){if(T.st==='steht'||(T.g!==g&&!KON[g].has(T.g)))continue;if(T.st==='aus'&&aus&&T.a>MUND+320&&T.g!==g)continue;return false;}return true;};
 let alt=null,tik=0;
 function fahrplan(){const m=((SET.time%24+24)%24)*60,h=Math.floor(m);if(alt===null)alt=h;let n=(h-alt+1440)%1440;if(n>240){alt=h;return;}while(n-->0){alt=(alt+1)%1440;for(const g in plan)for(const z of plan[g])if(z.min===alt%60){const T=F.zuege.find(t=>t.g===+g&&t.st==='steht');if(T)T.wunsch=true;}}}
 function schritt(dt){
  if((tik-=dt)<0){tik=.5;fahrplan();for(const T of F.zuege){if(T.st!=='steht')continue;T.warte-=.5;if(!plan[T.g]&&T.warte<-150)T.wunsch=true;if(T.wunsch&&T.warte<0&&frei(T.g,true)){T.st='aus';T.wunsch=false;}}
   for(const g in leer)leer[g]-=.5;
   for(const g of Object.keys(leer).sort((a,b)=>leer[a]-leer[b])){if(leer[g]<0&&frei(+g,false)){delete leer[g];const t=TYP[typ(+g)];const T=neu(+g,WG[g].L-t.L-.5,'ein');T.v=14;}}}
  for(let i=F.zuege.length-1;i>=0;i--){const T=F.zuege[i];if(T.st==='steht')continue;
   if(T.st==='aus'){const lim=T.a<MUND+120?V1:V2;T.v=Math.min(lim,T.v+.55*dt);T.a+=T.v*dt;if(T.a+T.t.L>=T.W.L){F.zuege.splice(i,1);leer[T.g]=plan[T.g]?15+Math.random()*25:120+Math.random()*200;}}
   else{const r=T.a-P0,lim=Math.min(T.a<MUND+260?V1:V2,Math.sqrt(Math.max(0,2*.5*r))+.25);T.v+=Math.max(-1.1*dt,Math.min(.5*dt,lim-T.v));T.a-=T.v*dt;if(T.a<=P0+.05){T.a=P0;T.v=0;T.st='steht';T.warte=25+Math.random()*20;}}}}
 // ---- çizim
 const BM=BAHN_MODELLE,MX=44,mk=(g,n,m)=>{const o=new THREE.InstancedMesh(g,m,n);o.frustumCulled=false;o.count=0;o.receiveShadow=false;scene.add(o);return o;};
 const M={rk:mk(BM.regioKopf(),MX,BM.mats),rm:mk(BM.regioMitte(),MX,BM.mats),wg:mk(BM.wagen(),20,BM.mats),lk:mk(BM.lok(),6,BM.mats)},fern=mk(new THREE.BoxGeometry(1,1,1),120,new THREE.MeshStandardMaterial({roughness:.6,metalness:.1}));
 for(const m of Object.values(M))m.castShadow=true;
 const A={},B={},m4=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),v=new THREE.Vector3(),one=new THREE.Vector3(1,1,1),sc=new THREE.Vector3(),col=new THREE.Color();
 const DREH={rk:6.4,rm:8.4,wg:9.5,lk:5.2};
 function zeichne(){const cx=camera.position.x,cy=-camera.position.z,n={rk:0,rm:0,wg:0,lk:0},L=[];let nf=0;F.kasten=[];
  for(const T of F.zuege)for(const c of T.t.k){const s=T.a+c.s,d=DREH[c.m];pos(T.W,s+d,A);pos(T.W,s-d,B);const x=(A.x+B.x)/2,y=(A.y+B.y)/2,z=(A.z+B.z)/2,w=Math.atan2(A.y-B.y,A.x-B.x),D=Math.hypot(x-cx,y-cy);if(D>1300)continue;L.push([D,c,x,y,z,w,Math.atan2(A.z-B.z,2*d),T]);if(D<40)F.kasten.push([x,y,z,Math.cos(w),Math.sin(w),c.l/2]);}
  L.sort((a,b)=>a[0]-b[0]);
  for(const [D,c,x,y,z,w,p,T] of L){e.set(0,c.um?w+Math.PI:w,c.um?-p:p,'YZX');q.setFromEuler(e);v.set(x,z,-y);const m=M[c.m];
   if(D<300&&n[c.m]<m.instanceMatrix.count){m4.compose(v,q,one);m.setMatrixAt(n[c.m]++,m4);}
   else if(nf<120){v.y+=2.25;sc.set(c.l-.4,3.3,2.9);m4.compose(v,q,sc);fern.setMatrixAt(nf,m4);const f=c.m==='lk'?[.6,.05,.06]:T.t.fern;fern.setColorAt(nf++,col.setRGB(f[0],f[1],f[2]));}}
  for(const k in M){M[k].count=n[k];M[k].instanceMatrix.needsUpdate=true;}fern.count=nf;fern.instanceMatrix.needsUpdate=true;if(fern.instanceColor)fern.instanceColor.needsUpdate=true;}
 F.kasten=[];F.blocked=(x,y,z)=>{if(z==null||!SET.trains)return false;for(const k of F.kasten){if(z<k[2]-1.8||z>k[2]+3.6)continue;const dx=x-k[0],dy=y-k[1];if(Math.abs(dx*k[3]+dy*k[4])<k[5]&&Math.abs(-dx*k[4]+dy*k[3])<1.72)return true;}return false;};
 // ---- çıkış sinyalleri (Gleis başına bir, peron ucunun 5 m ötesinde sağda)
 const SI=[],ko=[];{const bx=(x0,x1,y0,y1,z0,z1)=>{const g=new THREE.BoxBufferGeometry(x1-x0,y1-y0,z1-z0).toNonIndexed();g.translate((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);ko.push(g);};bx(-.07,.07,-.6,4.9,-.07,.07);bx(-.12,.0,3.7,5.1,-.34,.34);bx(-.2,.2,-.7,-.1,-.2,.2);bx(-.1,.02,2.9,3.4,-.22,.22);bx(.07,.5,3.55,3.6,-.3,.3);}
 const gg=new THREE.BufferGeometry();{const p=[],nn=[];for(const g of ko){p.push(...g.attributes.position.array);nn.push(...g.attributes.normal.array);}gg.setAttribute('position',new THREE.Float32BufferAttribute(p,3));gg.setAttribute('normal',new THREE.Float32BufferAttribute(nn,3));}
 const sm=mk(gg,GL.length,new THREE.MeshStandardMaterial({color:0x2b2e31,roughness:.7})),lg=new THREE.CircleGeometry(.115,14);lg.rotateY(-Math.PI/2);const sl=mk(lg,GL.length,new THREE.MeshBasicMaterial({toneMapped:false}));
 for(const g of GL){const W=WG[g],E=HBF_OBEN.D?HBF_OBEN.kenar&&HBF_OBEN.D.perone[(g-1)>>1].p.reduce((a,b)=>Math.max(a,b[0]),0):430;let s=0;while(s<W.L-6){pos(W,s,A);if(HBF_OBEN.uv(A.x,A.y)[0]>E+5)break;s+=2;}pos(W,s,A);pos(W,s+4,B);const l=Math.hypot(B.x-A.x,B.y-A.y),hx=(B.x-A.x)/l,hy=(B.y-A.y)/l,x=A.x+hy*2.2,y=A.y-hx*2.2,i=SI.length;q.setFromAxisAngle(new THREE.Vector3(0,1,0),Math.atan2(hy,hx));m4.compose(v.set(x,A.z,-y),q,one);sm.setMatrixAt(i,m4);SI.push([g,x-hx*.13,y-hy*.13,A.z,q.clone()]);}
 sm.count=sl.count=SI.length;let sig='';const signale=()=>{const t=SI.map(([g])=>F.zuege.some(T=>T.g===g&&T.st==='aus'&&T.a<MUND+40)?1:0).join('');if(t===sig)return;sig=t;SI.forEach(([g,x,y,z,r],i)=>{const an=t[i]==='1';m4.compose(v.set(x,z+(an?4.35:4.75),-y),r,one);sl.setMatrixAt(i,m4);sl.setColorAt(i,col.setRGB(an?.1:1.6,an?1.5:.08,an?.35:.05));});sl.instanceMatrix.needsUpdate=true;sl.instanceColor.needsUpdate=true;};
 const alle=[...Object.values(M),fern,sm,sl];let last=performance.now(),tick=false,ts=0,fehler=false;(function raf(){tick=true;requestAnimationFrame(raf);})();
 const prev=scene.onBeforeRender;scene.onBeforeRender=function(r,s,cam){if(prev)prev.apply(this,arguments);if(!tick||cam!==camera)return;tick=false;const now=performance.now(),dt=Math.min(.12,(now-last)/1000);last=now;
  const an=!!SET.trains&&!(typeof UBAHN_STATION!=='undefined'&&UBAHN_STATION.underground);for(const m of alle)m.visible=an;if(!SET.trains){F.kasten=[];return;}try{schritt(dt);if(an){zeichne();if((ts-=dt)<0){ts=.3;signale();}}}catch(x){if(!fehler){fehler=true;console.error('Fernbahn',x);}}};
 F.schritt=schritt;F.info=()=>({zuege:F.zuege.map(T=>T.g+':'+T.st+'@'+Math.round(T.a)),konflikt:GL.map(g=>g+':'+KON[g].size).join(' '),dreiecke:Object.fromEntries(Object.entries(M).map(([k,m])=>[k,m.geometry.attributes.position.count/3]))});
 F.ready=true;console.info('Fernbahn: '+GL.length+' Gleis, '+F.zuege.length+' tren');}
const say=setInterval(()=>{if(!window.RAYLAR||!RAYLAR.ready||typeof HBF_OBEN==='undefined'||!HBF_OBEN.ready||!HBF_OBEN.uv)return;clearInterval(say);fetch('data/bahn/hbf_abfahrt.json').then(r=>r.json()).then(p=>start(RAYLAR.netz,p)).catch(x=>console.error('Fernbahn',x));},300);
})();
