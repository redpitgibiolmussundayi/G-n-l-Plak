// Stuttgart Open World — Ana yol trafiği: arabalar gerçek yol ağında (data/roads.json) oyuncunun çevresinde akar.
// Charlottenplatz/Planie (strassenleben.js) ve Hbf önü (hbf_leben.js) kendi trafiğini korur; o kutularda araç çıkmaz. Ayar: __settings.life. Kapatmak: ?notrafik
(function(){
'use strict';
const SL=window.STRASSENLEBEN;if(!SL||!SL.kit||!window.YOLLAR||!YOLLAR.on||/[?&]notrafik/.test(location.search))return;
const {CAR_BODY,CAR_TYPES,roadMat,lightMat,pickCol,lightPos}=SL.kit,SET=window.__settings;
const ZONES=[[-60,280,-360,-40],[-210,260,440,720]],inZone=(x,y)=>ZONES.some(z=>x>z[0]&&x<z[1]&&y>z[2]&&y<z[3]);
const T={cars:[]};window.ANA_TRAFIK=T;const W=[],NODE=new Map(),touch=()=>typeof TOUCH!=='undefined'&&TOUCH.on;
const RK={motorway:6,trunk:6,primary:5,secondary:4,tertiary:2.5,unclassified:1};
fetch('data/roads.json').then(r=>r.json()).then(j=>{for(let ri=0;ri<j.ways.length;ri++){const w=j.ways[ri];const es=window.TUNEL_EK&&TUNEL_EK.es&&TUNEL_EK.es[ri];if(w.f===1&&!(window.TUNEL&&TUNEL.var(es||ri))||window.TUNEL_EK&&TUNEL_EK.trafiksiz.includes(ri))continue;const p=w.p,X=[],Yy=[],S=[0];let L=0;for(let i=0;i<p.length;i+=2){X.push(p[i]);Yy.push(p[i+1]);if(i){L+=Math.hypot(p[i]-p[i-2],p[i+1]-p[i-1]);S.push(L);}}
  if(L<1)continue;const k=w.k.split('_')[0];const e={X,Y:Yy,S,L,l:w.l,b:w.b,ow:w.o,lw:w.lw,sh:w.s,v:Math.min(w.v,60)/3.6*.92,f:w.f,ri,a:w.a,z:w.z,rk:RK[k]||1,bb:[Math.min(...X),Math.max(...X),Math.min(...Yy),Math.max(...Yy)]};W.push(e);
  const add=(n,d)=>{let l=NODE.get(n);if(!l)NODE.set(n,l=[]);l.push([e,d]);};add(w.a,1);if(w.b>0)add(w.z,-1);}T.ready=true;}).catch(e=>console.warn('roads.json',e));
const MES={},root=new THREE.Group();root.name='ana-trafik';scene.add(root);
for(const k of ['cklasse','eklasse','golf','bmw3','audi','porsche','taxi','van','bus']){const m=new THREE.InstancedMesh(CAR_BODY[k].mesh.geometry,roadMat,k==='bus'?4:12);m.count=0;m.frustumCulled=false;m.castShadow=true;m.receiveShadow=true;root.add(m);MES[k]=m;if(k==='porsche'&&typeof ARABA!=='undefined')ARABA.spor(m);}
const TY=['golf','golf','cklasse','cklasse','bmw3','audi','eklasse','van','taxi','golf','audi','bus','porsche','porsche'];
const LM=new THREE.InstancedMesh(new THREE.BoxGeometry(.04,.045,.22),lightMat,160);LM.count=0;LM.frustumCulled=false;root.add(LM);
// d = ±1 gidiş yönü, s = gidiş yönünde yol
function pt(e,d,s,lane,o){const q=d>0?s:e.L-s,S=e.S;let lo=0,hi=S.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(S[m]<=q)lo=m;else hi=m;}const t=Math.max(0,Math.min(1,(q-S[lo])/(S[hi]-S[lo]||1))),dx=(e.X[hi]-e.X[lo])*d,dy=(e.Y[hi]-e.Y[lo])*d,l=Math.hypot(dx,dy)||1;
 const sep=(-e.l/2+e.b)*e.lw+e.sh,of=d>0?sep+(lane+.5)*e.lw:-sep+(lane+.5)*e.lw;o.x=e.X[lo]+(e.X[hi]-e.X[lo])*t+dy/l*of;o.y=e.Y[lo]+(e.Y[hi]-e.Y[lo])*t-dx/l*of;o.a=Math.atan2(dy,dx);return o;}
const nl=(e,d)=>d>0?e.l-e.b:e.b,A={},B={};
// arazi yüklü mü (yoksa hAt ortalama döner, araç havada görünür)
const G_=MAP_EXT.grid,ok=(x,y)=>{if(x>X0&&x<X1&&y>Y0&&y<Y1)return true;const C=EXT_WORLD.chunks&&EXT_WORLD.chunks.get((Math.floor((x-G_.x0)/G_.cell)+(G_.i0||0))+'_'+(Math.floor((G_.y1-y)/G_.cell)+(G_.j0||0)));return !!(C&&C.h&&C.tm);};
const hz=(e,x,y)=>{if(e.f===1){const z=TUNEL.zYol(window.TUNEL_EK&&TUNEL_EK.es&&TUNEL_EK.es[e.ri]||e.ri,x,y);if(z!==null)return z+.02;}if(e.f===2){const z=YOLLAR.deckH(x,y,null);if(z!==null)return z+.02;}return hAt(x,y);};
function spawn(px,py,R,near){for(let k=0;k<14;k++){const e=T.act[Math.floor(Math.random()*T.act.length)];if(!e||Math.random()*5>e.rk+e.L/60)continue;const d=e.b>0&&Math.random()<.5?-1:1,n=nl(e,d);if(n<1)continue;const s=Math.random()*e.L,lane=Math.floor(Math.random()*n);pt(e,d,s,lane,A);const r=Math.hypot(A.x-px,A.y-py);
  if(r>R||r<near||inZone(A.x,A.y)||!ok(A.x,A.y)||T.cars.some(c=>Math.hypot(c.x-A.x,c.y-A.y)<14))continue;let type=TY[Math.floor(Math.random()*TY.length)];if(type==='bus'&&(e.rk<2||Math.random()<.4))type='golf';if(T.cars.filter(c=>c.type===type).length>=(type==='bus'?4:12))continue;const sp=CAR_TYPES[type];
  T.cars.push({e,d,s,lane,x:A.x,y:A.y,a:A.a,z:hz(e,A.x,A.y),ox:0,oy:0,v:e.v*.8,k:.85+Math.random()*.25,type,len:sp.L,sp,br:0,id:Math.random(),w:0,col:new THREE.Color(type==='taxi'?0xf1e8c8:type==='bus'?0xf2c200:type==='van'?0xf2f2f2:pickCol())});return true;}return false;}
function next(c){const e=c.e,n=c.d>0?e.z:e.a,l=(NODE.get(n)||[]).filter(q=>q[0]!==e);if(!l.length)return false;pt(e,c.d,e.L,c.lane,A);let tot=0;const w=l.map(([f,d])=>{pt(f,d,0,0,B);let t=Math.abs(B.a-A.a)%(2*Math.PI);if(t>Math.PI)t=2*Math.PI-t;const v=t>2.3?0:(t<.5?6:1)*f.rk;tot+=v;return v;});
 if(tot<=0)return false;let r=Math.random()*tot,i=0;while(i<w.length-1&&(r-=w[i])>0)i++;const [f,d]=l[i],m=nl(f,d);if(m<1)return false;c.e=f;c.d=d;c.s=Math.max(0,c.s-e.L);c.lane=Math.min(c.lane,m-1);pt(f,d,c.s,c.lane,B);c.ox=c.x-B.x;c.oy=c.y-B.y;return true;}
const M4=new THREE.Matrix4(),Bm=new THREE.Matrix4(),Tm=new THREE.Matrix4(),Q=new THREE.Quaternion(),E=new THREE.Euler(),V=new THREE.Vector3(),S1=new THREE.Vector3(1,1,1),Cc=new THREE.Color();
let tA=-1e9,first=true;
function step(dt,now){
 const off=!T.ready||SET.life<=0||!SET.ext||(typeof CUTSCENE!=='undefined'&&CUTSCENE.active)||(typeof UBAHN_STATION!=='undefined'&&UBAHN_STATION.underground);root.visible=!off;if(off)return;
 const px=P.x,py=P.y,R=touch()?190:330;
 if(now-tA>1200||Math.hypot(px-T.px,py-T.py)>60){const jump=Math.hypot(px-T.px,py-T.py)>150;tA=now;T.px=px;T.py=py;if(jump)first=true;T.act=W.filter(e=>e.bb[0]<px+R&&e.bb[1]>px-R&&e.bb[2]<py+R&&e.bb[3]>py-R);}
 const len=Math.min(1,T.act.reduce((a,e)=>a+Math.min(e.L,300)*(e.rk>=4?1:.4),0)/2200),h=((SET.time%24)+24)%24,max=Math.round((touch()?14:SET.life>=2?40:18)*(.25+.75*SL.trafficDensity(h))*len);
 if(T.cars.length<max){const n=first?max:1;for(let i=0;i<n;i++)spawn(px,py,R,first?25:110);if(T.act.length)first=false;}
 for(let i=T.cars.length-1;i>=0;i--){const c=T.cars[i],D=Math.hypot(c.x-px,c.y-py);
  if(D>R+70||!ok(c.x,c.y)||(inZone(c.x,c.y)&&D>35)){T.cars.splice(i,1);continue;}
  const ca=Math.cos(c.a),sa=Math.sin(c.a);let gap=1e9,vl=0;
  for(const o of T.cars){if(o===c)continue;const dx=o.x-c.x,dy=o.y-c.y;if(dx*dx+dy*dy>1600)continue;const f=dx*ca+dy*sa,la=Math.abs(-dx*sa+dy*ca);if(f<=0)continue;const same=Math.cos(o.a-c.a);
   if(la<1.7&&same>.3){const g=f-(o.len+c.len)/2;if(g<gap){gap=g;vl=o.v;}}else if(same<=.3&&same>-.85&&f<15&&la<9&&o.id>c.id&&c.w<6){const g=f-6;if(g<gap){gap=g;vl=0;}}}
  {const dx=px-c.x,dy=py-c.y,f=dx*ca+dy*sa,la=Math.abs(-dx*sa+dy*ca);if(f>0&&f<22&&la<1.9&&Math.abs(hero.position.y-c.z)<2.5){const g=f-c.len/2-1.5;if(g<gap){gap=g;vl=0;}}}
  const rem=c.e.L-c.s;let vt=c.e.v*c.k;                      // dönüşte yavaşla
  pt(c.e,c.d,Math.min(c.e.L,c.s+7),c.lane,A);let tu=Math.abs(A.a-c.a)%(2*Math.PI);if(tu>Math.PI)tu=2*Math.PI-tu;vt=Math.min(vt,tu>.35?5:tu>.15?9:99);
  if(gap<1e8)vt=Math.min(vt,Math.max(0,vl+(gap-2.4-vl*.9)/((c.v+vl)/10+.9)));
  const dv=vt-c.v;c.v=Math.max(0,c.v+Math.max(-7*dt,Math.min(2.4*dt,dv)));if(vt<.05&&c.v<.1)c.v=0;c.w=c.v<.3?c.w+dt:0;c.br+=((dv<-.4||c.v<.2?1:0)-c.br)*Math.min(1,dt*8);
  c.s+=c.v*dt;if(c.s>=c.e.L&&!next(c)){T.cars.splice(i,1);continue;}if(c.w>25&&D>60){T.cars.splice(i,1);continue;}
  const de=Math.exp(-c.v*dt/5);c.ox*=de;c.oy*=de;pt(c.e,c.d,c.s,c.lane,A);const nx=A.x+c.ox,ny=A.y+c.oy;let ta=A.a;const mx=nx-c.x,my=ny-c.y;if(Math.hypot(mx,my)>.02)ta=Math.atan2(my,mx);let da=ta-c.a;while(da>Math.PI)da-=2*Math.PI;while(da<-Math.PI)da+=2*Math.PI;c.a+=da*Math.min(1,dt*7);c.x=nx;c.y=ny;}
 for(const k in MES)MES[k].n=0;let li=0;const nt=(typeof NIGHT!=='undefined'&&NIGHT.U&&NIGHT.U.uNight)?NIGHT.U.uNight.value:0,hk=.35+1.15*nt,tk=.3+.6*nt;
 for(const c of T.cars){const m=MES[c.type];if(m.n>=m.instanceMatrix.count)continue;const u=Math.cos(c.a),v=Math.sin(c.a),wb=c.len*.31,zf=hz(c.e,c.x+u*wb,c.y+v*wb),zb=hz(c.e,c.x-u*wb,c.y-v*wb);c.z=(zf+zb)/2;
  if(window.RAYLAR&&RAYLAR.auf(c.x,c.y,3.2,c.z))continue;   // rayların altından geçiyor (Wolframstraße): üstte çizme
  E.set(0,c.a,Math.max(-.35,Math.min(.35,Math.atan2(zf-zb,wb*2))),'YZX');Q.setFromEuler(E);V.set(c.x,c.z+.02,-c.y);M4.compose(V,Q,S1);m.setMatrixAt(m.n,M4);m.setColorAt(m.n,c.col);m.n++;
  if(li+4<=160){const lp=lightPos(c.type,c.sp),w=c.sp.W/2*.60;Bm.copy(M4);for(const s of [-1,1]){M4.copy(Bm).multiply(Tm.makeTranslation(lp.hx,lp.hy,s*w));LM.setMatrixAt(li,M4);LM.setColorAt(li++,Cc.setRGB(hk,hk*.96,hk*.82));const b=c.br>.5?1.9:tk;M4.copy(Bm).multiply(Tm.makeTranslation(lp.tx,lp.ty,s*w));LM.setMatrixAt(li,M4);LM.setColorAt(li++,Cc.setRGB(b,b*.07,b*.05));}}}
 for(const k in MES){const m=MES[k];m.count=m.n;m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;}LM.count=li;LM.instanceMatrix.needsUpdate=true;LM.instanceColor.needsUpdate=true;}
T.act=[];T.px=1e9;T.py=1e9;T.step=step;let last=performance.now();
(function loop(){const n=performance.now(),dt=Math.min(.08,(n-last)/1000);last=n;try{step(dt,n);}catch(e){if(!T.err){T.err=1;console.error('ana trafik',e);}}requestAnimationFrame(loop);})();
})();
