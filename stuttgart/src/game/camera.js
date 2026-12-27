// Stuttgart Open World — Klavye/fare girişi, 3. şahıs kamera
// Not: Dosyalar klasik <script> olarak sırayla yüklenir; üst seviye const/let'ler ortak (global) kapsamdadır.
/* ---------- input & camera ---------- */
const keys={};let camYaw=Math.PI-0.15,camPitch=0.78,camDist=24,drag=null;
const toggleHelp=()=>$('help').classList.toggle('show');
addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='KeyH')toggleHelp();if(e.code==='Equal'||e.code==='NumpadAdd')camDist=Math.max(5,camDist-2);if(e.code==='Minus'||e.code==='NumpadSubtract')camDist=Math.min(70,camDist+2);if(e.code.startsWith('Arrow')||e.code==='Space')e.preventDefault();});
addEventListener('keyup',e=>{keys[e.code]=false;});addEventListener('blur',()=>{for(const k in keys)keys[k]=false;});
$('helpBtn').onclick=toggleHelp;$('help').onclick=toggleHelp;
renderer.domElement.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY};renderer.domElement.setPointerCapture(e.pointerId);});
renderer.domElement.addEventListener('pointermove',e=>{if(!drag)return;camYaw-=(e.clientX-drag.x)*0.006;camPitch=Math.max(0.12,Math.min(1.35,camPitch+(e.clientY-drag.y)*0.004));drag={x:e.clientX,y:e.clientY};});
renderer.domElement.addEventListener('pointerup',()=>{drag=null;});
renderer.domElement.addEventListener('wheel',e=>{camDist=Math.max(5,Math.min(70,camDist*(e.deltaY>0?1.12:0.89)));e.preventDefault();},{passive:false});
const ray=new THREE.Raycaster();const camTarget=new THREE.Vector3();let camCur=null;
