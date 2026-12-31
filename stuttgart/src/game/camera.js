// Stuttgart Open World — Klavye/fare girişi, 3. şahıs kamera
// Not: Dosyalar klasik <script> olarak sırayla yüklenir; üst seviye const/let'ler ortak (global) kapsamdadır.
/* ---------- input & camera ---------- */
const keys={};let camYaw=Math.PI-0.15,camPitch=0.78,camDist=24,camUp=0,drag=null;
const toggleHelp=()=>$('help').classList.toggle('show');
addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='KeyH')toggleHelp();if(e.code==='Equal'||e.code==='NumpadAdd')camDist=Math.max(5,camDist-2);if(e.code==='Minus'||e.code==='NumpadSubtract')camDist=Math.min(70,camDist+2);if(e.code.startsWith('Arrow')||e.code==='Space')e.preventDefault();});
addEventListener('keyup',e=>{keys[e.code]=false;});addEventListener('blur',()=>{for(const k in keys)keys[k]=false;});
$('helpBtn').onclick=toggleHelp;$('help').onclick=toggleHelp;
renderer.domElement.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY};renderer.domElement.setPointerCapture(e.pointerId);});
renderer.domElement.addEventListener('pointermove',e=>{if(!drag)return;camYaw-=(e.clientX-drag.x)*0.006;egim((e.clientY-drag.y)*0.004);drag={x:e.clientX,y:e.clientY};});
renderer.domElement.addEventListener('pointerup',()=>{drag=null;});
renderer.domElement.addEventListener('wheel',e=>{camDist=Math.max(5,Math.min(70,camDist*(e.deltaY>0?1.12:0.89)));e.preventDefault();},{passive:false});
const ray=new THREE.Raycaster();const camTarget=new THREE.Vector3();let camCur=null;
/* yukarı bakış: camPitch 0,12'de kalır (main.js, araba, tren aynen çalışır), fazlası camUp olur. Toplam eğim en az −0,9.
   Araba, tren, 1. şahıs, serbest kamera ve ara sahnede kapalı. */
const yukariYok=()=>(window.SUR&&SUR.ici)||(window.ZUG&&ZUG.ici)||(window.MOD&&(MOD.fps||MOD.kam))||(typeof CUTSCENE!=='undefined'&&CUTSCENE.active);
function egim(d){if(camPitch>0.1201||yukariYok())camUp=0;const v=Math.max(yukariYok()?0.12:-0.9,Math.min(1.35,camPitch-camUp+d));camPitch=Math.max(0.12,v);camUp=Math.max(0,0.12-v);}
// 'load'da eklenir: tünel/saçak sınırlamalarından (hbf_halle.js vb.) SONRA çalışsın. Kamera figürün arkasında baş hizasının altına inip yaklaşır, bakış yukarı döner.
addEventListener('load',()=>{const prev=scene.onBeforeRender,bas=new THREE.Vector3(),geri=new THREE.Vector3(),bak=new THREE.Vector3();
 scene.onBeforeRender=function(r,s,cam){if(prev)prev.apply(this,arguments);if(cam!==camera||camUp<=0)return;if(camPitch>0.1201||yukariYok()){camUp=0;return;}
  const y0=hero.position.y,p=cam.position;geri.set(p.x-P.x,0,p.z+P.y);const dh=geri.length();if(dh<0.05)return;geri.divideScalar(dh);
  const ilk=Math.atan2(camTarget.y-p.y,dh),k=Math.min(1,camUp/0.5),m=k*k*(3-2*k);let d=dh+(Math.min(dh,2.8)-dh)*m,y=p.y+(y0+1.25-p.y)*m;
  bas.set(P.x,y0+1.25,-P.y);ray.set(bas,geri);ray.far=d+0.3;const h=ray.intersectObjects([walls,roofs].concat(EXT_WORLD.rayMeshes(P.x,P.y,30)),false)[0];if(h)d=Math.max(0.4,h.distance-0.3);
  const x=P.x+geri.x*d,z=-P.y+geri.z*d;if(y0>hAt(P.x,P.y)-1.5)y=Math.max(y,Math.min(y0+2.2,hAt(x,-z)+0.35));
  const a=Math.min(1.0,ilk+camUp);p.set(x,y,z);bak.set(x-geri.x*Math.cos(a)*10,y+Math.sin(a)*10,z-geri.z*Math.cos(a)*10);cam.lookAt(bak);cam.updateMatrixWorld();if(typeof HIZ!=='undefined'&&HIZ.cullInstances)HIZ.cullInstances();};});
