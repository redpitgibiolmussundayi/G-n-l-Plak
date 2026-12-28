// Dokunmatik kontroller (telefon/tablet). Sadece dokunmatik cihazlarda açılır (?touch=1 ile bilgisayarda da denenir).
// Sol altta joystick (sona kadar itince koşu), boş alanda parmakla kamera, iki parmakla zoom,
// intro sırasında "Atla", üstte Kurucu + Harita düğmeleri (src/game/admin.js), asansörde "Kat değiştir".
const TOUCH={on:false,ix:0,iy:0,run:false};
(function(){
const coarse=matchMedia('(pointer:coarse)').matches||('ontouchstart' in window&&navigator.maxTouchPoints>0);
if(!coarse&&!/[?&]touch=1/.test(location.search))return;
TOUCH.on=true;document.body.classList.add('touch');
const css=`html,body{overscroll-behavior:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}
#tjoy{position:fixed;left:calc(22px + env(safe-area-inset-left));bottom:calc(26px + env(safe-area-inset-bottom));width:136px;height:136px;border-radius:50%;z-index:40;
background:rgba(20,22,18,.32);border:2px solid rgba(230,240,200,.4);touch-action:none}
#tknob{position:absolute;left:50%;top:50%;width:60px;height:60px;margin:-30px 0 0 -30px;border-radius:50%;background:rgba(217,239,140,.8);box-shadow:0 2px 10px rgba(0,0,0,.4)}
#tknob.run{background:rgba(255,190,90,.95)}
.tb{position:fixed;z-index:41;background:rgba(20,24,19,.82);color:#f1f0e6;border:1px solid #d9ef8c88;border-radius:12px;min-height:44px;padding:0 16px;font:600 15px system-ui,sans-serif;touch-action:manipulation}
#tskip{right:calc(18px + env(safe-area-inset-right));bottom:calc(24px + env(safe-area-inset-bottom));min-height:52px;padding:0 24px;font-size:17px;background:#d9ef8c;color:#1d221b;border:0;z-index:70}
#tlift{left:50%;bottom:calc(36px + env(safe-area-inset-bottom));transform:translateX(-50%);background:#d9ef8c;color:#1d221b;border:0}
#tfs{right:calc(16px + env(safe-area-inset-right));bottom:calc(20px + env(safe-area-inset-bottom))}
canvas{touch-action:none}
body.touch #hint,body.touch #mode,body.touch #helpBtn,body.touch #zone,body.touch #top,body.touch #mini .lg,body.touch #mini .h{display:none!important}
body.touch #mini{top:calc(10px + env(safe-area-inset-top));right:calc(10px + env(safe-area-inset-right));bottom:auto;width:122px;padding:5px;border-radius:12px;pointer-events:auto}
body.touch #mini canvas{width:110px;height:88px}
body.touch #attr{left:50%;bottom:calc(3px + env(safe-area-inset-bottom));transform:translateX(-50%);font-size:8.5px;line-height:1.25;white-space:normal;text-align:center;width:max-content;max-width:min(540px,60vw);padding:2px 6px}
body.touch #toast{max-width:78vw;top:118px}
body.cut #tjoy,body.cut #tfs,body.cut .admBtn,body.cut #mini,body.adm #tjoy,body.adm #tfs,body.adm #tlift{display:none!important}`;
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
document.addEventListener('gesturestart',e=>e.preventDefault());
document.addEventListener('contextmenu',e=>e.preventDefault());
const mkB=(id,txt,fn)=>{const b=document.createElement('button');b.id=id;b.className='tb';b.textContent=txt;b.addEventListener('click',e=>{e.stopPropagation();fn(b);b.blur();});document.body.appendChild(b);return b;};
const key=c=>dispatchEvent(new KeyboardEvent('keydown',{code:c,bubbles:true,cancelable:true}));
// Joystick
const joy=document.createElement('div');joy.id='tjoy';joy.innerHTML='<div id="tknob"></div>';document.body.appendChild(joy);
const knob=joy.querySelector('#tknob');
let jid=null,cx=0,cy=0;const R=54;
function setKnob(dx,dy){knob.style.transform=`translate(${dx}px,${dy}px)`;}
joy.addEventListener('pointerdown',e=>{jid=e.pointerId;try{joy.setPointerCapture(jid);}catch(_){}const r=joy.getBoundingClientRect();cx=r.left+r.width/2;cy=r.top+r.height/2;move(e);e.preventDefault();});
function move(e){if(e.pointerId!==jid)return;let dx=e.clientX-cx,dy=e.clientY-cy;const d=Math.hypot(dx,dy);
  if(d>R){dx*=R/d;dy*=R/d;}setKnob(dx,dy);
  const m=Math.min(1,d/R);TOUCH.ix=m<0.15?0:dx/R;TOUCH.iy=m<0.15?0:-dy/R;TOUCH.run=m>0.92;knob.classList.toggle('run',TOUCH.run);}
joy.addEventListener('pointermove',e=>{move(e);e.preventDefault();});
function end(e){if(e.pointerId!==jid)return;jid=null;TOUCH.ix=TOUCH.iy=0;TOUCH.run=false;setKnob(0,0);knob.classList.remove('run');}
joy.addEventListener('pointerup',end);joy.addEventListener('pointercancel',end);
// İki parmakla zoom (kanvas üzerinde)
const cv=renderer.domElement;const pts=new Map();let pd=0;
cv.addEventListener('pointerdown',e=>{pts.set(e.pointerId,[e.clientX,e.clientY]);});
cv.addEventListener('pointermove',e=>{if(!pts.has(e.pointerId))return;pts.set(e.pointerId,[e.clientX,e.clientY]);
  if(pts.size===2){const [a,b]=[...pts.values()];const d=Math.hypot(a[0]-b[0],a[1]-b[1]);
    if(pd){camDist=Math.max(5,Math.min(70,camDist*pd/d));}pd=d;drag=null;}});
const up=e=>{pts.delete(e.pointerId);if(pts.size<2)pd=0;};
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',e=>{up(e);drag=null;});
// Intro: Atla (sahne yüklenirken de çalışır) · Asansör: kat değiştir
const skip=mkB('tskip','Atla  ▸▸',()=>key('Space')),lift=mkB('tlift','Kat değiştir',()=>key('KeyF'));skip.style.display=lift.style.display='none';
// Tam ekran (iPhone Safari desteklemiyor, orada düğme çıkmaz)
if(document.documentElement.requestFullscreen)mkB('tfs','⛶ Tam ekran',b=>{document.documentElement.requestFullscreen().then(()=>{try{screen.orientation.lock('landscape').catch(()=>{});}catch(_){}}).catch(()=>{});b.remove();});
// Ekranı tamamen doldur (16:9 şerit yok); dik tutunca görüş açısı genişler
window.__fullView=true;resize();
let cut=null;
(function loop(){const a=typeof CUTSCENE!=='undefined'&&CUTSCENE.active,loading=getComputedStyle($('load')).display!=='none',c=!!a&&!loading;
  if(c!==cut){cut=c;document.body.classList.toggle('cut',c);skip.style.display=c?'':'none';}
  if(!a){const f=window.MOD_FOV||(camera.aspect<1?68:50);if(Math.abs(camera.fov-f)>.01){camera.fov=f;camera.updateProjectionMatrix();}}
  const l=!a&&typeof HBF_UG!=='undefined'&&HBF_UG.get&&HBF_UG.get();lift.style.display=l?'':'none';
  requestAnimationFrame(loop);})();
renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();const x=$('err');x.style.display='block';x.textContent='Telefonun grafik belleği doldu. Sayfayı yenile.';});
// Telefon için hafif grafik
addEventListener('load',()=>{const s=window.__settings;if(!s)return;s.ao=false;s.aoAuto=false;s.shadows=1;s.lampLights=0;s.glow=0;
  if(window.__applySettings)__applySettings();});
})();
