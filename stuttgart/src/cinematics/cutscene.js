// Stuttgart Open World — Ara sahne oynatıcısı (oyun içi, gerçek zamanlı; sinematik ajanı)
// Not: Dosyalar klasik <script> olarak sırayla yüklenir; üst seviye const/let'ler ortak (global) kapsamdadır.
// Yükleme sırası: post.js'ten SONRA, main.js'ten ÖNCE (hero, heroChar, camera, UBAHN_OPENINGS, updateSun gerekir).
//
// Genel oynatıcı: sahneye özel kod YOK. Her şey data/story/cutscenes/<id>.json'da (format: o klasördeki README.md).
//  - Kamera: anahtar kareler (konum, hedef, FOV, easing), aynı çekim içinde Catmull-Rom yolu; "cut" ile kesme.
//  - Aktörler: yürü (yol + hız profili), yerleş, dön; pozlar (kemik rotasyonu katmanı), bakış (baş/boyun).
//  - Altyazı, siyah bant (2.35:1), kararma, flashback tonu, başlık, ses efekti (Web Audio ile sentez).
//  - Kalabalık: rota üzerinde yürüyen NPC'ler (sağdan gitme + yol verme), sahne bitince dolaşmaya devam eder.
// Oyun döngüsü kancası (main.js): if(CUTSCENE.frame(dt,t)){...render...;return;}  → true dönerse oyuncu kontrolü/kamera takibi durur.
// URL: ?nocut → atla · ?cut=<id> → o sahneyi oynat · ?t=<sn> → o saniyeden başla. Konsol: __cut.seek(t), __cut.pause(), __cut.play()
// Tuşlar: Space / Esc → atla.

const CUTSCENE=(function(){
 const Q=new URLSearchParams(location.search);
 const DIR='data/story/cutscenes/';
 const DEFAULT_ID='kapidan_cikis';
 const D2R=Math.PI/180;
 const clamp=(x,a,b)=>x<a?a:x>b?b:x,lerp=(a,b,k)=>a+(b-a)*k;
 const EASE={linear:k=>k,in:k=>k*k*k,out:k=>1-Math.pow(1-k,3),inOut:k=>k<0.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2,
  sine:k=>0.5-0.5*Math.cos(Math.PI*k)};
 // deterministik rastgele (kalabalık her yüklemede aynı)
 function rng(seed){let s=seed>>>0||1;return ()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}

 /* ======================= zemin: U-Bahn merdiveni dahil ======================= */
 // Merdiven profili landmark kodundaki (schlossplatz.js, U-Bahn bloğu) ölçülerle aynı: 28 basamak × 0.30 m, alt zemin −depth.
 const UB={};
 function ubInfo(id){if(UB[id])return UB[id];const O=(typeof UBAHN_OPENINGS!=='undefined'?UBAHN_OPENINGS:[]).find(o=>o.id===id);if(!O)return null;
  const cr=Math.cos(O.rot),sr=Math.sin(O.rot),L=O.l,W=O.w,toW=(u,v)=>[O.cx+u*cr-v*sr,O.cy+u*sr+v*cr];
  const h0=hAt(O.cx,O.cy);let he=0;for(let v=-W/2;v<=W/2+1e-6;v+=W/4){const p=toW(-L/2,v);he+=hAt(p[0],p[1])-h0;}he/=5;
  return UB[id]={O,cr,sr,L,W,D:O.depth,h0,he,toW,n:28,tr:0.30,rise:(he+O.depth)/28};}
 function ubGround(x,y){if(typeof UBAHN_OPENINGS==='undefined')return null;
  for(const O of UBAHN_OPENINGS){const I=ubInfo(O.id),dx=x-O.cx,dy=y-O.cy,u=dx*I.cr+dy*I.sr,v=-dx*I.sr+dy*I.cr;
   if(Math.abs(v)>I.W/2||u<-I.L/2||u>I.L/2+6)continue;
   const k=Math.floor((u+I.L/2)/I.tr);return k<I.n?I.h0+I.he-k*I.rise:I.h0-I.D;}
  return null;}
 const groundH=(x,y)=>{const g=ubGround(x,y);return g!=null?g:hAt(x,y);};
 const heroGround=(x,z)=>groundH(x,-z);

 /* ======================= sahne verisi çözümleme ======================= */
 let S=null;           // geçerli sahne (JSON)
 // Nokta: [x,y] | [x,y,dz] (dz: zeminden yükseklik) | {ubahn,u,v,z} (z: girişin merkez zeminine göre) | "anchorAdı"
 function P3(sp,out){out=out||new THREE.Vector3();
  if(typeof sp==='string'){sp=S.anchors[sp];}
  if(Array.isArray(sp)){const x=sp[0],y=sp[1];return out.set(x,groundH(x,y)+(sp[2]||0),-y);}
  if(sp.ubahn){const I=ubInfo(sp.ubahn),p=I.toW(sp.u||0,sp.v||0);return out.set(p[0],sp.dz!=null?groundH(p[0],p[1])+sp.dz:I.h0+(sp.z||0),-p[1]);}
  if(sp.x!=null)return out.set(sp.x,groundH(sp.x,sp.y)+(sp.dz||0),-sp.y);
  return out.set(0,0,0);}
 const XY=sp=>{const v=P3(sp);return [v.x,-v.z];};

 /* ---------- yürüme yolu: Catmull-Rom (merkezcil) → yoğun örnek → hız profili → zaman tablosu ---------- */
 function buildWalk(start,ev){
  const p0=ev.path[0],pts=[{p:start,v:(p0&&!Array.isArray(p0)&&p0.speed)||ev.speed||1.3}];
  for(const q of ev.path){const sp=Array.isArray(q)?q:(q.at||q);pts.push({p:XY(sp),v:(!Array.isArray(q)&&q.speed)||ev.speed||1.3});}   // dikkat: Array.prototype.at var
  // yoğun örnekleme
  const P=pts.map(o=>o.p),dense=[],spd=[];
  for(let i=0;i<P.length-1;i++){const p0=P[Math.max(0,i-1)],p1=P[i],p2=P[i+1],p3=P[Math.min(P.length-1,i+2)];
   const seg=Math.hypot(p2[0]-p1[0],p2[1]-p1[1]),n=Math.max(2,Math.ceil(seg/0.05));
   for(let j=0;j<n;j++){const k=j/n;dense.push(cr2(p0,p1,p2,p3,k));spd.push(lerp(pts[i].v,pts[i+1].v,k));}}
  dense.push(P[P.length-1].slice());spd.push(pts[pts.length-1].v);
  const s=[0];for(let i=1;i<dense.length;i++)s.push(s[i-1]+Math.hypot(dense[i][0]-dense[i-1][0],dense[i][1]-dense[i-1][1]));
  const len=s[s.length-1],A=ev.accel||1.0;
  const tt=[0];for(let i=1;i<dense.length;i++){const sm=(s[i]+s[i-1])/2;const v=Math.max(0.06,Math.min(spd[i],Math.sqrt(2*A*sm)+0.08,Math.sqrt(2*A*Math.max(0,len-sm))+0.08));tt.push(tt[i-1]+(s[i]-s[i-1])/v);}
  return {dense,s,tt,len,T:tt[tt.length-1]};}
 function cr2(p0,p1,p2,p3,t){const o=[];for(let k=0;k<2;k++){const a=p0[k],b=p1[k],c=p2[k],d=p3[k];o.push(0.5*(2*b+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t));}return o;}
 function walkAt(W,tau){ // → {x,y,a,spd}
  const tt=W.tt;if(tau<=0)tau=0;if(tau>=W.T){const n=W.dense.length;return {x:W.dense[n-1][0],y:W.dense[n-1][1],a:headingAt(W,n-1),spd:0};}
  let lo=0,hi=tt.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(tt[m]<=tau)lo=m;else hi=m;}
  const k=(tau-tt[lo])/Math.max(1e-6,tt[hi]-tt[lo]),a=W.dense[lo],b=W.dense[hi];
  return {x:lerp(a[0],b[0],k),y:lerp(a[1],b[1],k),a:headingAt(W,lo),spd:(W.s[hi]-W.s[lo])/Math.max(1e-6,tt[hi]-tt[lo])};}
 function headingAt(W,i){const d=W.dense,n=d.length;const a=d[Math.max(0,Math.min(n-2,i-4))],b=d[Math.min(n-1,Math.max(1,i+5))];return Math.atan2(b[1]-a[1],b[0]-a[0]);}
 const angLerp=(a,b,k)=>{let d=b-a;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;return a+d*k;};

 /* ---------- aktör durumu t anında (saf fonksiyon: seek için) ---------- */
 function prepActors(){
  S._acts={};
  for(const id in S.actors){const evs=S.tracks.filter(e=>e.actor===id&&e.do).sort((a,b)=>a.t-b.t);
   let st={x:0,y:0,a:0,spd:0};
   for(const e of evs){
    if(e.do==='place'){const p=XY(e.at);st={x:p[0],y:p[1],a:e.heading!=null?e.heading*D2R:faceAng(p,e.face,st.a),spd:0};e._end={...st};e._T=0;}
    else if(e.do==='walk'){e._W=buildWalk([st.x,st.y],e);e._T=e._W.T;const f=walkAt(e._W,1e9);st={x:f.x,y:f.y,a:f.a,spd:0};e._end={...st};}
    else if(e.do==='turn'){e._a0=st.a;const a1=e.heading!=null?e.heading*D2R:faceAng([st.x,st.y],e.face,st.a);e._a1=a1;e._T=e.dur||1;st={...st,a:a1};e._end={...st};}
    e._start=e._start||null;}
   S._acts[id]=evs;}
 }
 function faceAng(p,face,def){if(face==null)return def;const q=XY(face);return Math.atan2(q[1]-p[1],q[0]-p[0]);}
 function actorAt(id,t){const evs=S._acts[id];let st=null;
  for(const e of evs){if(e.t>t)break;
   if(e.do==='place')st={...e._end};
   else if(e.do==='walk'){const tau=t-e.t;if(tau>=e._T)st={...e._end};else st=walkAt(e._W,tau);}
   else if(e.do==='turn'){const k=clamp((t-e.t)/e._T,0,1);st={...st,a:angLerp(e._a0,e._a1,EASE.inOut(k)),spd:0};}}
  return st||{x:P.x,y:P.y,a:P.a,spd:0};}

 /* ---------- zaman çizelgesi değerleri (fade, bant, ton...) ---------- */
 function chan(name,t,init){let v=init;for(const e of S.effects){if(e.type!==name||e.t>t)continue;const from=v,dur=e.dur||0;
   v=dur>0&&t<e.t+dur?lerp(from,e.to,EASE[e.ease||'inOut'](clamp((t-e.t)/dur,0,1))):e.to;}return v;}
 function envW(e,t){const a=e.in||0.4,h=e.hold||0,o=e.out||0.4,u=t-e.t;if(u<0||u>a+h+o)return 0;
  if(u<a)return EASE.inOut(u/a);if(u<a+h)return 1;return 1-EASE.inOut((u-a-h)/o);}

 /* ======================= kamera ======================= */
 const _p=new THREE.Vector3(),_q=new THREE.Vector3(),_a=new THREE.Vector3(),_b=new THREE.Vector3(),_c=new THREE.Vector3(),_d=new THREE.Vector3();
 // Göreli nokta: {rel:"kenan", p:[sağ, ileri, yukarı], at?:t}  (at verilirse aktörün o anki konumuna sabitlenir)
 function camPoint(sp,t,out){
  if(sp&&sp.rel){const st=actorAt(sp.rel,sp.at!=null?sp.at:t),ca=Math.cos(st.a),sa=Math.sin(st.a),p=sp.p||[0,0,0];
   const x=st.x+ca*p[1]+sa*p[0],y=st.y+sa*p[1]-ca*p[0];return out.set(x,groundH(st.x,st.y)+p[2],-y);}
  return P3(sp,out);}
 function gameplayCam(t,outP,outT){const st=actorAt(S.camera_end_actor||'kenan',t),E=S.end&&S.end.camera||{};
  const yaw=(E.yawBehind!==false)?st.a+Math.PI:(E.yaw||0),pitch=E.pitch!=null?E.pitch:camPitch,dist=E.dist!=null?E.dist:camDist;
  const gh=hAt(st.x,st.y);outT.set(st.x,gh+1.5,-st.y);
  outP.set(st.x+Math.cos(yaw)*Math.cos(pitch)*dist,gh+1.5+Math.sin(pitch)*dist,-(st.y+Math.sin(yaw)*Math.cos(pitch)*dist));}
 function keyPT(k,t,outP,outT){if(k.gameplay){gameplayCam(t,outP,outT);return;}camPoint(k.pos,t,outP);camPoint(k.target,t,outT);}
 function cam3(p0,p1,p2,p3,k,out){out.set(0,0,0);
  for(const ax of ['x','y','z']){const a=p0[ax],b=p1[ax],c=p2[ax],d=p3[ax];out[ax]=0.5*(2*b+(-a+c)*k+(2*a-5*b+4*c-d)*k*k+(-a+3*b-3*c+d)*k*k*k);}return out;}
 const _K=[0,1,2,3].map(()=>({p:new THREE.Vector3(),t:new THREE.Vector3()}));
 function cameraAt(t,outP,outT){const K=S.camera;let i=0;while(i<K.length-1&&K[i+1].t<=t)i++;
  const k1=K[i],k2=K[i+1];
  if(!k2||k2.cut||t<k1.t){keyPT(k1,t,outP,outT);return k1.fov||50;}
  const u=EASE[k2.ease||'inOut'](clamp((t-k1.t)/(k2.t-k1.t),0,1));
  const k0=(i>0&&!k1.cut)?K[i-1]:k1,k3=(K[i+2]&&!K[i+2].cut)?K[i+2]:k2;
  keyPT(k0,t,_K[0].p,_K[0].t);keyPT(k1,t,_K[1].p,_K[1].t);keyPT(k2,t,_K[2].p,_K[2].t);keyPT(k3,t,_K[3].p,_K[3].t);
  if(k2.linear){outP.lerpVectors(_K[1].p,_K[2].p,u);outT.lerpVectors(_K[1].t,_K[2].t,u);}
  else{cam3(_K[0].p,_K[1].p,_K[2].p,_K[3].p,u,outP);cam3(_K[0].t,_K[1].t,_K[2].t,_K[3].t,u,outT);}
  return lerp(k1.fov||50,k2.fov||50,u);}

 /* ======================= aktörler: model, poz katmanı, bakış ======================= */
 let A={};   // id → {char, obj, base:{}, post:{}}
 const _qa=new THREE.Quaternion(),_qb=new THREE.Quaternion(),_e=new THREE.Euler(),_m4=new THREE.Matrix4(),_v=new THREE.Vector3(),_w=new THREE.Vector3();
 const POSE_BONES=['Hips','Spine','Chest','Neck','Head','LeftShoulder','LeftUpperArm','LeftLowerArm','LeftHand','RightShoulder','RightUpperArm','RightLowerArm','RightHand'];
 function setupActors(){A={};
  for(const id in S.actors){const d=S.actors[id];
   if(d.ref==='player'){A[id]={char:heroChar,obj:hero,player:true};}
   else{const c=createCharacter(Object.assign({},d.look||{}));scene.add(c.object3D);c.object3D.visible=false;A[id]={char:c,obj:c.object3D};}
   A[id].base={};A[id].post={};for(const b of POSE_BONES){A[id].base[b]=new THREE.Quaternion();A[id].post[b]=new THREE.Quaternion();}}}
 // Poz katmanı: animasyonun hesapladığı kemik dönüşlerinin üstüne, ağırlıkla karışan mutlak pozlar (+ baş/boyun bakış eklemesi).
 // Uzak LOD'da animasyon her karede çalışmayabilir → bir önceki katmanı tekrar üst üste eklememek için "post" karşılaştırması.
 function applyLayers(id,t){const a=A[id],B=a.char.bones;
  for(const b of POSE_BONES){const q=B[b].quaternion;if(q.equals(a.post[b]))q.copy(a.base[b]);else a.base[b].copy(q);}
  for(const e of S.tracks){if(e.actor!==id||!e.pose)continue;const w=envW(e,t);if(w<=0)continue;const P0=S.poses[e.pose];
   for(const b in P0){if(!B[b])continue;const r=P0[b];_e.set(r[0]*D2R,r[1]*D2R,r[2]*D2R,'XYZ');_qa.setFromEuler(_e);B[b].quaternion.slerp(_qa,w);}}
  // bakış: hedefe göre gövdeye göreli yaw/pitch → Chest %20, Neck %35, Head %45
  let yaw=0,pit=0;
  for(const e of S.tracks){if(e.actor!==id||!e.look)continue;const w=envW(e,t);if(w<=0)continue;
   const st=actorAt(id,t);P3(e.look,_v);const hx=st.x,hy=st.y,hz=groundH(st.x,st.y)+1.62;
   const dx=_v.x-hx,dy=-_v.z-hy,dz=_v.y-hz,hd=Math.hypot(dx,dy);
   let ry=Math.atan2(dy,dx)-st.a;while(ry>Math.PI)ry-=2*Math.PI;while(ry<-Math.PI)ry+=2*Math.PI;
   const lim=(e.maxYaw||75)*D2R,plim=(e.maxPitch||70)*D2R;
   yaw+=w*clamp(ry,-lim,lim);pit+=w*clamp(Math.atan2(dz,hd),-plim,plim);}
  if(yaw||pit){for(const [b,f] of [['Chest',0.2],['Neck',0.35],['Head',0.45]]){
   // karakter +z'ye bakar, +x = sol: yukarı bakış = −X dönüşü, sola dönüş = +Y
   _e.set(-pit*f,yaw*f,0,'YXZ');_qa.setFromEuler(_e);B[b].quaternion.multiply(_qa);}}
  for(const b of POSE_BONES)a.post[b].copy(B[b].quaternion);
 }

 /* ======================= sahne objeleri (props) ======================= */
 let PROPS={};
 function makeBag(){ // naylon poşet: buruşuk gövde (içinde katlanmış ceket), iki sap elde toplanmış
  const g=new THREE.Group();const R=rng(91);
  const geo=new THREE.BoxGeometry(0.34,0.40,0.13,10,12,4);const pa=geo.attributes.position;
  for(let i=0;i<pa.count;i++){let x=pa.getX(i),y=pa.getY(i),z=pa.getZ(i);const k=clamp((y+0.20)/0.40,0,1);   // 0 alt … 1 üst
   const pinch=1-0.80*Math.pow(k,2.2),bul=1+0.35*Math.sin(Math.PI*clamp(k*1.1,0,1));z*=pinch*bul;x*=1-0.16*Math.pow(k,1.6);
   const n=(R()-0.5)*0.012+0.008*Math.sin(x*60+y*35)+0.006*Math.sin(y*80-x*25);x+=n*0.6;z+=n*(z>0?1:-1);y+=(R()-0.5)*0.006;
   if(k<0.05)z*=0.85;pa.setXYZ(i,x,y,z);}
  geo.computeVertexNormals();geo.translate(0,-0.20-0.13,0);
  const mat=new THREE.MeshStandardMaterial({color:0xe9e7e0,roughness:0.42,metalness:0,side:THREE.DoubleSide});
  const body=new THREE.Mesh(geo,mat);body.castShadow=true;body.receiveShadow=true;g.add(body);
  // saplar: üst kenarın iki ucundan tutma noktasına (0,0,0) giden ince şeritler
  for(const s of [-1,1]){const c=new THREE.CatmullRomCurve3([new THREE.Vector3(s*0.12,-0.135,0.012),new THREE.Vector3(s*0.07,-0.06,0.01),new THREE.Vector3(s*0.01,-0.005,0),new THREE.Vector3(-s*0.02,0.012,0)]);
   const h=new THREE.Mesh(new THREE.TubeGeometry(c,10,0.009,5,false),mat);h.castShadow=true;g.add(h);
   const c2=new THREE.CatmullRomCurve3([new THREE.Vector3(s*0.12,-0.135,-0.012),new THREE.Vector3(s*0.07,-0.06,-0.01),new THREE.Vector3(s*0.01,-0.005,0),new THREE.Vector3(-s*0.02,0.012,0)]);
   g.add(new THREE.Mesh(new THREE.TubeGeometry(c2,10,0.009,5,false),mat));}
  return g;}
 function noteTex(){ // 20'lik banknot: gerçek tasarım KOPYALANMADI — mavi tonlu, "20" ve "EURO", soyut kemer deseni
  const cv=document.createElement('canvas');cv.width=256;cv.height=140;const x=cv.getContext('2d');
  const gr=x.createLinearGradient(0,0,256,140);gr.addColorStop(0,'#5b86c4');gr.addColorStop(0.5,'#9fbfe0');gr.addColorStop(1,'#4d76b3');x.fillStyle=gr;x.fillRect(0,0,256,140);
  x.globalAlpha=0.35;x.strokeStyle='#e8f0fa';x.lineWidth=1;for(let i=0;i<40;i++){x.beginPath();x.moveTo(0,i*4);x.bezierCurveTo(80,i*4-20,170,i*4+20,256,i*4);x.stroke();}
  x.globalAlpha=0.55;x.fillStyle='#2f5596';for(let i=0;i<3;i++){x.beginPath();x.moveTo(120+i*30,120);x.lineTo(120+i*30,62);x.arc(132+i*30,62,12,Math.PI,0);x.lineTo(144+i*30,120);x.fill();}
  x.globalAlpha=1;x.fillStyle='#eef3f8';x.fillRect(14,16,64,108);x.fillStyle='#c9d6e6';x.beginPath();x.ellipse(46,70,22,30,0,0,7);x.fill();
  x.fillStyle='#1f3f78';x.font='bold 44px Arial,Helvetica,sans-serif';x.fillText('20',86,52);x.font='bold 26px Arial,Helvetica,sans-serif';x.fillText('20',206,128);
  x.font='bold 15px Arial,Helvetica,sans-serif';x.fillText('EURO',90,128);x.fillStyle='#d8b23a';x.fillRect(200,16,40,8);
  x.strokeStyle='#ffffff55';x.lineWidth=3;x.strokeRect(2,2,252,136);
  const t=new THREE.CanvasTexture(cv);t.encoding=THREE.sRGBEncoding;t.anisotropy=4;return t;}
 function makeNotes(n){const g=new THREE.Group(),tex=noteTex(),mat=new THREE.MeshStandardMaterial({map:tex,roughness:0.7,side:THREE.DoubleSide});
  for(let i=0;i<n;i++){const geo=new THREE.PlaneGeometry(0.133,0.072,8,1);const pa=geo.attributes.position;
   for(let j=0;j<pa.count;j++){const x=pa.getX(j);pa.setZ(j,0.010*Math.cos(x/0.133*Math.PI)+0.002*i);}geo.computeVertexNormals();
   const m=new THREE.Mesh(geo,mat);m.rotation.z=(i-0.5*(n-1))*0.18;m.position.set(i*0.012,i*0.006,i*0.002);m.castShadow=true;g.add(m);}
  return g;}
 function setupProps(){PROPS={};
  for(const id in (S.props||{})){const d=S.props[id];let o=null;
   if(d.type==='plastic_bag')o=makeBag();else if(d.type==='banknotes')o=makeNotes(d.count||2);if(!o)continue;
   o.visible=false;scene.add(o);PROPS[id]={d,o,th:0,om:0,ph:0,pom:0,last:null};}}
 function propVisible(id,t){const d=PROPS[id].d;let v=d.visible!==false;for(const e of S.tracks)if(e.prop===id&&e.t<=t)v=!!e.visible;return v;}
 function updateProps(t,dt){
  for(const id in PROPS){const P0=PROPS[id],d=P0.d,a=A[d.actor];if(!a){P0.o.visible=false;continue;}
   const vis=propVisible(id,t)&&a.obj.visible;P0.o.visible=vis;if(!vis)continue;
   const bone=a.char.bones[d.bone];bone.updateWorldMatrix(true,false);
   if(d.hang){ // elden sarkar: yer çekimi yönünde, karakterin yönüne göre, hafif sarkaç
    bone.getWorldPosition(_v);_w.set(0,0,0);
    const off=d.offset||[0,-0.1,0];const ry=a.obj.rotation.y;const cs=Math.cos(ry),sn=Math.sin(ry);
    _v.x+=off[0]*cs+off[2]*sn;_v.y+=off[1];_v.z+=-off[0]*sn+off[2]*cs;
    if(P0.last&&dt>0){const vx=(_v.x-P0.last.x)/dt,vz=(_v.z-P0.last.z)/dt;const fwd=vx*sn+vz*cs,side=vx*cs-vz*sn;
     const pv=P0.pv||[0,0];const ax=(fwd-pv[0])/dt,az=(side-pv[1])/dt;P0.pv=[fwd,side];
     P0.om+=(-9.0*P0.th-2.2*P0.om+clamp(ax,-30,30)*0.5)*dt;P0.th+=P0.om*dt;
     P0.pom+=(-9.0*P0.ph-2.2*P0.pom-clamp(az,-30,30)*0.5)*dt;P0.ph+=P0.pom*dt;
     P0.th=clamp(P0.th,-0.5,0.5);P0.ph=clamp(P0.ph,-0.4,0.4);}
    P0.last=P0.last||new THREE.Vector3();P0.last.copy(_v);
    P0.o.position.copy(_v);_e.set(P0.th,ry,P0.ph,'YXZ');P0.o.quaternion.setFromEuler(_e);}
   else{ // kemiğe sabit (yerel ofset + dönüş, derece)
    const off=d.offset||[0,0,0],r=d.rot||[0,0,0];_m4.copy(bone.matrixWorld);
    // iskelet karakter ölçeğiyle çarpılmış olabilir → ölçeği çıkar
    _m4.decompose(_v,_qa,_w);_e.set(r[0]*D2R,r[1]*D2R,r[2]*D2R,'XYZ');_qb.setFromEuler(_e);
    P0.o.position.set(off[0],off[1],off[2]).applyQuaternion(_qa).add(_v);P0.o.quaternion.copy(_qa).multiply(_qb);}}}

 /* ======================= kalabalık ======================= */
 const crowd={npcs:[],idle:[],routes:{},ready:false,simT:0,pending:[]};
 function routeFrom(r){let pts;
  if(r.circle){const [cx,cy,rad]=r.circle,n=24;pts=[];for(let i=0;i<=n;i++){const a=i/n*Math.PI*2;pts.push([cx+rad*Math.cos(a),cy+rad*Math.sin(a)]);}}
  else pts=r.pts.map(XY);
  const s=[0];for(let i=1;i<pts.length;i++)s.push(s[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
  return {pts,s,len:s[s.length-1],loop:!!r.circle||!!r.loop};}
 function routePos(R,s,out){ // merkez çizgisi + yumuşatılmış teğet
  if(R.loop){s=((s%R.len)+R.len)%R.len;}else s=clamp(s,0,R.len);
  let i=0;while(i<R.s.length-2&&R.s[i+1]<s)i++;const k=(s-R.s[i])/Math.max(1e-6,R.s[i+1]-R.s[i]);const a=R.pts[i],b=R.pts[i+1];
  out[0]=lerp(a[0],b[0],k);out[1]=lerp(a[1],b[1],k);
  // teğet: ±1.5 m ortalaması (köşelerde yan ofset sıçramasın)
  const t0=tangent(R,s-1.5),t1=tangent(R,s+1.5);let tx=t0[0]+t1[0],ty=t0[1]+t1[1];const l=Math.hypot(tx,ty)||1;out[2]=tx/l;out[3]=ty/l;return out;}
 function tangent(R,s){if(R.loop)s=((s%R.len)+R.len)%R.len;else s=clamp(s,0,R.len-1e-3);let i=0;while(i<R.s.length-2&&R.s[i+1]<s)i++;
  const a=R.pts[i],b=R.pts[i+1],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return [(b[0]-a[0])/l,(b[1]-a[1])/l];}
 function setupCrowd(){const C=S.crowd;if(!C)return;crowd.npcs=[];crowd.idle=[];crowd.routes={};crowd.simT=0;
  const R=rng(C.seed||1),looks=C.looks;let li=0;
  for(const r of C.routes){crowd.routes[r.id]=routeFrom(r);
   for(let i=0;i<(r.n||0);i++){const Rt=crowd.routes[r.id];
    const dir=R()<0.5?1:-1,side=lerp(0.35,r.half||1.6,R());
    crowd.npcs.push({route:r.id,s:R()*Rt.len,dir,off:side,lat:0,spd:lerp(C.speed[0],C.speed[1],R()),
     look:looks[(li++)%looks.length],h:lerp(C.height[0],C.height[1],R()),x:0,y:0,a:0,v:0,slow:1,dodge:0,turnT:0});}}
  for(const n of crowd.npcs){n.lat=-n.dir*n.off;const p=routePos(crowd.routes[n.route],n.s,[0,0,0,0]);n.x=p[0]-p[3]*n.lat;n.y=p[1]+p[2]*n.lat;n.a=Math.atan2(p[3]*n.dir,p[2]*n.dir);}
  for(const g of (C.idle||[])){const p=XY(g.at);crowd.idle.push({x:p[0],y:p[1],a:(g.heading||0)*D2R,look:looks[(li++)%looks.length],h:lerp(C.height[0],C.height[1],R()),v:0,idle:true});}
  crowd.pending=crowd.npcs.concat(crowd.idle);}
 function crowdBuildSome(k){ // model oluşturma kare başına birkaç tane (yükleme takılmasın)
  while(k-->0&&crowd.pending.length){const n=crowd.pending.shift();
   const c=createCharacter(Object.assign({},n.look,{height:n.h}));n.c=c;scene.add(c.object3D);
   if(typeof SHADOW_DYNAMIC!=='undefined')SHADOW_DYNAMIC.push(c.object3D);placeNpc(n);}
  crowd.ready=!crowd.pending.length;}
 function placeNpc(n){if(!n.c)return;n.c.object3D.position.set(n.x,hAt(n.x,n.y),-n.y);n.c.object3D.rotation.y=n.a+Math.PI/2;}
 const _rp=[0,0,0,0];
 function crowdStep(dt,obst){ // sabit adım simülasyonu (seek ile aynı sonuç)
  const all=crowd.npcs;
  for(const n of all){const Rt=crowd.routes[n.route];
   // önündeki engeller: diğer yayalar + aktörler. Sağa kaç, çok yakınsa yavaşla.
   const hx=Math.cos(n.a),hy=Math.sin(n.a);let dodge=0,slow=1,best=1e9;
   // dodge>0: sağa kaç, <0: sola kaç (engelden uzağa; tam karşıdaysa sağa)
   const test=(ox,oy,ov)=>{const rx=ox-n.x,ry=oy-n.y,ah=rx*hx+ry*hy;if(ah<=0||ah>3.2)return;const lat=-rx*hy+ry*hx;   // lat>0: engel solda
    if(Math.abs(lat)>1.0)return;if(ah<best){best=ah;dodge=(lat>-0.15?1:-1)*(1.15-Math.abs(lat)*0.5);}if(ah<1.1)slow=Math.min(slow,ov?0.25:0.35);};
   for(const m of all)if(m!==n)test(m.x,m.y,false);
   for(const m of crowd.idle)test(m.x,m.y,true);
   for(const o of obst)test(o[0],o[1],true);
   n.dodge+=(dodge-n.dodge)*Math.min(1,dt*2.5);n.slow+=(slow-n.slow)*Math.min(1,dt*4);
   const v=n.spd*n.slow;n.s+=n.dir*v*dt;
   if(!Rt.loop&&(n.s<0.5||n.s>Rt.len-0.5)){n.dir=n.s<0.5?1:-1;n.s=clamp(n.s,0.5,Rt.len-0.5);}
   // yan ofset (rotaya göre sol normal yönünde); yön değişince yumuşakça diğer şeride geçer (U dönüşü)
   const want=-n.dir*(n.off+n.dodge);n.lat+=(want-n.lat)*Math.min(1,dt*1.2);
   routePos(Rt,n.s,_rp);const nx=_rp[0]-_rp[3]*n.lat,ny=_rp[1]+_rp[2]*n.lat;
   const mx=nx-n.x,my=ny-n.y,ml=Math.hypot(mx,my);
   if(ml>1e-4){n.a=angLerp(n.a,Math.atan2(my,mx),Math.min(1,dt*5));}
   n.v=ml/dt;n.x=nx;n.y=ny;}
  crowd.simT+=dt;}
 function crowdObstacles(t){const o=[];if(S&&S._acts&&active){for(const id in A){const st=actorAt(id,t);o.push([st.x,st.y]);}}else o.push([P.x,P.y]);return o;}
 function crowdAdvance(dt,t){if(!crowd.npcs.length&&!crowd.idle.length)return;const h=1/30;crowd.acc=(crowd.acc||0)+dt;let n=0;
  while(crowd.acc>=h&&n<10){crowdStep(h,crowdObstacles(t));crowd.acc-=h;n++;}if(n===10)crowd.acc=0;}
 function crowdSeek(t){setupCrowdState();const h=1/30;for(let tt=0;tt<t;tt+=h)crowdStep(h,crowdObstacles(tt));}
 function setupCrowdState(){ // modelleri koruyarak durumu başa sar
  const keep=crowd.npcs.concat(crowd.idle).map(n=>n.c);const pend=crowd.pending.slice();
  setupCrowd();const L=crowd.npcs.concat(crowd.idle);L.forEach((n,i)=>{n.c=keep[i];});crowd.pending=L.filter(n=>!n.c);void pend;}
 function crowdRender(dt){const cp=camera.position;
  for(const n of crowd.npcs){if(!n.c)continue;placeNpc(n);n.c.update(dt,n.v,false,cp);}
  for(const n of crowd.idle){if(!n.c)continue;placeNpc(n);n.c.update(dt,0,false,cp);}}

 /* ======================= DOM: bantlar, altyazı, başlık, kararma ======================= */
 let ui=null;
 function buildUI(){if(ui)return ui;
  const root=document.createElement('div');root.id='cs';
  root.style.cssText='position:absolute;inset:0;pointer-events:none;overflow:hidden;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#f1f0e6;display:none';
  const mk=(css,txt)=>{const d=document.createElement('div');d.style.cssText=css;if(txt)d.textContent=txt;root.appendChild(d);return d;};
  ui={root,
   tint:mk('position:absolute;inset:0;background:#7a5a33;mix-blend-mode:color;opacity:0'),
   dark:mk('position:absolute;inset:0;background:radial-gradient(ellipse at 50% 45%,rgba(40,26,12,.25) 0%,rgba(18,11,5,.92) 75%);opacity:0'),
   barT:mk('position:absolute;left:0;right:0;top:0;height:0;background:#000'),
   barB:mk('position:absolute;left:0;right:0;bottom:0;height:0;background:#000'),
   fade:mk('position:absolute;inset:0;background:#000;opacity:1'),
   sub:mk('position:absolute;left:21%;right:21%;bottom:2.6%;text-align:center;font-size:2.5em;line-height:1.35;text-shadow:0 1px 3px #000;opacity:0;transition:opacity .25s'),
   title:mk('position:absolute;left:0;right:0;top:36%;text-align:center;opacity:0'),
   skip:mk('position:absolute;right:2.2%;top:2.6%;font-size:1.25em;letter-spacing:.18em;color:#b9bcae;opacity:0;transition:opacity .6s'),
   hint:mk('position:absolute;left:50%;bottom:26px;transform:translateX(-50%);background:#1d221bea;border:1px solid #3a4234;border-radius:10px;padding:8px 14px;font-size:13px;color:#b9bcae;white-space:nowrap;opacity:0;transition:opacity .8s')};
  ui.title.style.cssText+=';padding:3.2em 0 3.6em;background:radial-gradient(ellipse 46% 50% at 50% 50%,rgba(10,12,9,.55) 0%,rgba(10,12,9,.28) 55%,rgba(10,12,9,0) 100%)';
  ui.title.innerHTML='<div class="h" style="font-size:7.4em;font-weight:800;letter-spacing:.42em;margin-right:-.42em;text-shadow:0 2px 18px rgba(0,0,0,.55)"></div>'+
   '<div style="width:5.5em;height:3px;background:#d9ef8c;margin:1.1em auto 1.2em;border-radius:2px"></div>'+
   '<div class="s" style="font-size:3.0em;font-weight:500;font-style:italic;letter-spacing:.03em;color:#f1f0e6;text-shadow:0 1px 3px rgba(0,0,0,.9),0 0 14px rgba(0,0,0,.6)"></div>';
  ui.skip.innerHTML='<b style="color:#d9ef8c;font-weight:600">SPACE</b> / <b style="color:#d9ef8c;font-weight:600">ESC</b> &nbsp;ATLA';
  const cv=stage.querySelector('canvas');if(cv&&cv.nextSibling)stage.insertBefore(root,cv.nextSibling);else stage.appendChild(root);
  const fit=()=>{root.style.fontSize=(stage.clientHeight/100)+'px';};addEventListener('resize',fit);fit();ui.fit=fit;
  return ui;}
 const HUD_IDS=['top','zone','mode','mini','hint','toast'];
 function hud(show){for(const id of HUD_IDS){const e=$(id);if(!e)continue;
   if(!show){if(e.dataset.csVis==null)e.dataset.csVis=e.style.visibility;e.style.visibility='hidden';}
   else if(e.dataset.csVis!=null){e.style.visibility=e.dataset.csVis;delete e.dataset.csVis;}}
  if(typeof markers!=='undefined')for(const m of markers)m.g.visible=show&&!found.includes(m.s.id);
  if(typeof ring!=='undefined')ring.visible=show;}
 function drawUI(t){const u=ui;
  u.fade.style.opacity=chan('fade',t,1);
  const lb=chan('letterbox',t,0);   // 2.35:1 → 16:9 ekranda her bant yüksekliğin %12.2'si
  u.barT.style.height=u.barB.style.height=(lb*(1-16/9/2.35)/2*100)+'%';
  u.tint.style.opacity=chan('flashback',t,0)*0.92;u.dark.style.opacity=chan('vignette',t,0);
  // altyazı
  let sb=null;for(const s of S.subtitles)if(t>=s.t&&t<s.t+s.dur)sb=s;
  if(sb!==u._sb){u._sb=sb;if(sb){u.sub.innerHTML='';if(sb.who){const w=document.createElement('span');w.style.cssText='color:#d9ef8c;font-weight:600;margin-right:.5em';w.textContent=sb.who+':';u.sub.appendChild(w);}
    const tx=document.createElement('span');tx.textContent=sb.text;if(sb.style==='sfx'){tx.style.fontStyle='italic';tx.style.color='#b9bcae';u.sub.style.fontSize='2.0em';}else u.sub.style.fontSize='2.5em';u.sub.appendChild(tx);}
   u.sub.style.opacity=sb?1:0;}
  // başlık
  let tw=0,te=null;for(const e of S.effects)if(e.type==='title'){const w=envW(e,t);if(w>0){tw=w;te=e;}}
  if(te&&u._te!==te){u._te=te;u.title.querySelector('.h').textContent=te.text||'';u.title.querySelector('.s').textContent='';}
  if(te){const sw=te.subAt!=null?clamp((t-te.t-te.subAt)/1.0,0,1):1;const s=u.title.querySelector('.s');if(s.textContent!==(te.sub||''))s.textContent=te.sub||'';s.style.opacity=sw;
   u.title.style.opacity=tw;u.title.style.transform='scale('+(1.04-0.04*clamp((t-te.t)/(te.in||1),0,1))+')';}else u.title.style.opacity=0;
  u.skip.style.opacity=(t>0.8&&t<S.duration-2.5)?0.85:0;}

 /* ======================= ses (opsiyonel, Web Audio sentezi; dosya yok) ======================= */
 let AC=null,master=null;const playing=[];
 function audio(){if(AC)return AC;try{AC=new (window.AudioContext||window.webkitAudioContext)();master=AC.createGain();master.gain.value=0.7;master.connect(AC.destination);}catch(e){AC=null;}return AC;}
 function noiseBuf(sec,brown){const ac=AC,n=ac.sampleRate*sec,b=ac.createBuffer(1,n,ac.sampleRate),d=b.getChannelData(0);let l=0;
  for(let i=0;i<n;i++){const w=Math.random()*2-1;if(brown){l=(l+0.02*w)/1.02;d[i]=l*3.5;}else d[i]=w;}return b;}
 function sfx(e){if(!audio()||AC.state!=='running')return;const now=AC.currentTime,dur=e.dur||5,vol=e.vol||0.5;
  const g=AC.createGain();g.gain.setValueAtTime(0,now);g.connect(master);
  if(e.sfx==='ubahn_rumble'){ // uzaklaşan tren: kahverengi gürültü + alçak geçiren + 48 Hz uğultu
   const src=AC.createBufferSource();src.buffer=noiseBuf(3,true);src.loop=true;const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.setValueAtTime(420,now);lp.frequency.linearRampToValueAtTime(140,now+dur);
   const o=AC.createOscillator();o.type='sawtooth';o.frequency.setValueAtTime(52,now);o.frequency.linearRampToValueAtTime(38,now+dur);const og=AC.createGain();og.gain.value=0.12;
   src.connect(lp);o.connect(og);og.connect(lp);lp.connect(g);g.gain.linearRampToValueAtTime(vol,now+0.8);g.gain.linearRampToValueAtTime(vol*0.6,now+dur*0.5);g.gain.linearRampToValueAtTime(0,now+dur);
   src.start(now);o.start(now);src.stop(now+dur+0.1);o.stop(now+dur+0.1);playing.push(src,o);}
  else if(e.sfx==='city'){ // şehir uğultusu: pembe-ish gürültü, bant geçiren
   const src=AC.createBufferSource();src.buffer=noiseBuf(4,false);src.loop=true;const bp=AC.createBiquadFilter();bp.type='bandpass';bp.frequency.value=600;bp.Q.value=0.4;
   const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=1800;src.connect(bp);bp.connect(lp);lp.connect(g);
   g.gain.linearRampToValueAtTime(vol*0.25,now+2.5);g.gain.setValueAtTime(vol*0.25,now+dur-3);g.gain.linearRampToValueAtTime(0,now+dur);src.start(now);src.stop(now+dur+0.1);playing.push(src);}
  else if(e.sfx==='heartbeat_low'){ // flashback: boğuk alçak ton
   const o=AC.createOscillator();o.type='sine';o.frequency.value=55;o.connect(g);g.gain.linearRampToValueAtTime(vol*0.35,now+1.5);g.gain.linearRampToValueAtTime(0,now+dur);o.start(now);o.stop(now+dur+0.1);playing.push(o);}}
 function stopAudio(){for(const s of playing){try{s.stop();}catch(e){}}playing.length=0;}

 /* ======================= oynatma ======================= */
 let iptal=false,stepReq=0,skipReq=false,active=false,paused=false,T=0,lastT=0,pendingAuto=!Q.has('nocut'),loading=false,cur=null,ended=false;
 const _cp=new THREE.Vector3(),_ct=new THREE.Vector3();
 function load(id,cb){loading=true;
  fetch(DIR+id+'.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw new Error(r.status);return r.json();})
   .then(j=>{loading=false;cb(j);}).catch(err=>{loading=false;console.warn('Ara sahne yüklenemedi: '+id,err);pendingAuto=false;release();});}
 function init(j){if(j._init){S=j;return;}S=j;S._init=true;S.anchors=S.anchors||{};S.effects=S.effects||[];S.subtitles=S.subtitles||[];S.tracks=S.tracks||[];
  S.tracks.sort((a,b)=>a.t-b.t);S.effects.sort((a,b)=>a.t-b.t);
  prepActors();setupActors();setupProps();
  if(!crowd.npcs.length&&!crowd.idle.length)setupCrowd();}
 function start(j,t0){init(j);buildUI();active=true;ended=false;paused=false;cur=S.id;
  ui.root.style.display='block';hud(false);
  // oyuncu karakteri sahnenin aktörü: merdiven-farkında zemin
  for(const id in A)if(A[id].player&&heroChar.setGround)heroChar.setGround(heroGround);
  // U-Bahn boşluğu stencil maskesiyle çiziliyor (renderOrder 1–3): boşluğun içindeki aktör/obje maskeden SONRA çizilmeli
  for(const id in A){A[id]._ro=A[id].char.mesh.renderOrder;A[id].char.mesh.renderOrder=4;}
  for(const id in PROPS)PROPS[id].o.traverse(o=>{o.renderOrder=4;});
  T=Math.max(0,t0||0);lastT=T;S._fired={};for(const e of (S.audio||[]))if(e.t<T)S._fired[S.audio.indexOf(e)]=1;
  if(T>0)crowdSeek(T);
  audio();if(AC&&AC.state==='suspended'){AC.resume().catch(()=>{});}
  window.__cut.time=T;if(skipReq){skipReq=false;finish(true);}}
 function finish(skipped){if(!active)return;active=false;ended=true;stopAudio();
  const st=actorAt('kenan',S.duration+100);
  P.x=st.x;P.y=st.y;P.a=st.a;P.spd=0;
  const E=S.end&&S.end.camera||{};camYaw=st.a+Math.PI;if(E.pitch!=null)camPitch=E.pitch;if(E.dist!=null)camDist=E.dist;
  gameplayCam(S.duration+100,_cp,_ct);camCur=_cp.clone();
  camera.fov=50;camera.updateProjectionMatrix();
  for(const id in A){const a=A[id];a.char.mesh.renderOrder=a._ro||0;if(a.player){if(heroChar.setGround)heroChar.setGround((x,z)=>window.groundH(x,-z));}else a.obj.visible=false;}
  for(const id in PROPS){const p=PROPS[id];if(p.d.keep&&p.d.actor==='kenan'){}else p.o.visible=false;}
  hud(true);
  ui.title.style.opacity=0;ui.sub.style.opacity=0;ui.tint.style.opacity=0;ui.dark.style.opacity=0;ui.barT.style.height=ui.barB.style.height='0';ui.skip.style.opacity=0;
  // atlanınca kısa siyahtan açılış
  ui.fade.style.transition='opacity .6s';ui.fade.style.opacity=skipped?1:0;requestAnimationFrame(()=>requestAnimationFrame(()=>{ui.fade.style.opacity=0;}));
  setTimeout(()=>{ui.fade.style.transition='';},700);
  const H=S.end&&S.end.hint;if(H){ui.hint.innerHTML=H;ui.hint.style.opacity=1;const hb=$('hint');if(hb)hb.style.visibility='hidden';
   setTimeout(()=>{ui.hint.style.opacity=0;if(hb)hb.style.visibility='';},S.end.hintSec?S.end.hintSec*1000:6000);}
  window.__cut.time=S.duration;}
 function release(){if(ui){ui.fade.style.opacity=0;}hud(true);}

 // Karakter animasyonu render öncesinde poz hesaplar (character.js autoUpdate → scene.onBeforeRender). Poz katmanını ondan SONRA uygula.
 let needLayer=false;
 {const prev=scene.onBeforeRender;scene.onBeforeRender=function(r,s,cam){if(prev)prev.apply(this,arguments);
   if(!needLayer||cam!==camera)return;needLayer=false;
   for(const id in A){applyLayers(id,T);A[id].char.mesh.updateMatrixWorld(true);}
   updateProps(T,layerDt);};}
 let layerDt=0;

 // main.js her kare çağırır. true → bu karede oyun mantığı/kamera takibi yapılmasın (ara sahne kontrolde).
 function frame(dt,now){
  if(pendingAuto&&!(document.readyState==='loading'||document.getElementById('mpGiris'))){pendingAuto=false;   // ana menü açıkken bekler
   buildUI();ui.root.style.display='block';ui.fade.style.opacity=1;hud(false);
   const id=Q.get('cut')||DEFAULT_ID;load(id,j=>start(j,parseFloat(Q.get('t')||'0')));}
  if(loading){crowdBuildSome(2);return true;}
  if(!active){if(!S&&!loading&&!crowd.npcs.length&&(iptal||Q.has('nocut'))){load(Q.get('cut')||DEFAULT_ID,j=>{S=j;S.anchors=S.anchors||{};setupCrowd();});}
   crowdBuildSome(2);crowdAdvance(dt,T);crowdRender(dt);return false;}
  crowdBuildSome(2);
  let pz=paused;if(stepReq>0){dt=stepReq;stepReq=0;pz=false;}
  if(!pz){T+=dt;}
  // ses olayları
  for(let i=0;i<(S.audio||[]).length;i++){const e=S.audio[i];if(!S._fired[i]&&T>=e.t){S._fired[i]=1;if(T<e.t+1)sfx(e);}}
  // aktörler
  for(const id in A){const a=A[id],st=actorAt(id,T);
   const vis=S.actors[id].visibleFrom==null||T>=S.actors[id].visibleFrom;a.obj.visible=vis;
   a.obj.position.set(st.x,groundH(st.x,st.y),-st.y);a.obj.rotation.y=st.a+Math.PI/2;
   if(a.player){P.x=st.x;P.y=st.y;P.a=st.a;P.spd=pz?0:st.spd;}
   else a.char.update(dt,pz?0:st.spd,false,camera.position);}
  // kalabalık
  if(!pz)crowdAdvance(dt,T);crowdRender(pz?0:dt);
  // kamera
  const fov=cameraAt(T,_cp,_ct);camera.position.copy(_cp);camera.lookAt(_ct);
  if(Math.abs(camera.fov-fov)>1e-3){camera.fov=fov;camera.updateProjectionMatrix();}
  updateSun(_ct);
  needLayer=true;layerDt=pz?0:dt;
  drawUI(T);window.__cut.time=T;window.__cut.frames++;
  if(T>=S.duration)finish(false);
  return true;}

 addEventListener('keydown',e=>{if(!active&&!loading)return;
  if(e.code==='Space'||e.code==='Escape'){e.preventDefault();e.stopImmediatePropagation();if(active)finish(true);else skipReq=true;return;}
  if(AC&&AC.state==='suspended')AC.resume().catch(()=>{});
  e.stopImmediatePropagation();},true);
 addEventListener('pointerdown',()=>{if(active&&AC&&AC.state==='suspended')AC.resume().catch(()=>{});},true);

 // hata ayıklama / test
 window.__cut={time:0,
  seek(t){if(!S)return;if(!active){start(S,t);return;}T=t;crowdSeek(t);for(const e of (S.audio||[]))S._fired[S.audio.indexOf(e)]=e.t<t?1:0;},
  pause(){paused=true;},play(){paused=false;},frames:0,
  step(dt){stepReq=dt||1/30;},   // duraklatılmışken tek kare ilerlet (önizleme videosu için)
  start(id,t){load(id||DEFAULT_ID,j=>start(j,t||0));},
  skip(){finish(true);},
  get active(){return active;},get duration(){return S?S.duration:0;},get data(){return S;},
  groundH,actorAt:(id,t)=>actorAt(id,t)};
 return {frame,iptal(){if(pendingAuto){pendingAuto=false;iptal=true;}},get active(){return active;},groundH,npcPositions(){const o=[];for(const n of crowd.npcs)if(n.x!==undefined)o.push([n.x,n.y]);for(const n of crowd.idle)o.push([n.x,n.y]);return o;}};
})();
