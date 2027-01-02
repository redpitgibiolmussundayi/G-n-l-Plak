// Stuttgart Open World — Ekran boyutu, oyun döngüsü, yükleme
// Not: Dosyalar klasik <script> olarak sırayla yüklenir; üst seviye const/let'ler ortak (global) kapsamdadır.
/* ---------- resize ---------- */
function resize(){const ww=innerWidth,wh=innerHeight;let w=ww,h=ww*9/16;if(h>wh){h=wh;w=wh*16/9;}if(window.__fullView){w=ww;h=wh;}   // telefon: ekranı doldur (src/ui/touch.js)
 stage.style.width=w+'px';stage.style.height=h+'px';renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
addEventListener('resize',resize);resize();

/* ---------- loop ---------- */
let zoneName='',last=performance.now(),moved=0;
const fwd=new THREE.Vector2();
window.__g={hAt,P,get camPitch(){return camPitch},set camPitch(v){camPitch=v},perf:()=>({...perfStat,time:+__settings.time.toFixed(2),rain:__settings.rain,calls:renderer.info.render.calls,tris:renderer.info.render.triangles,pr:renderer.getPixelRatio()}),ext:EXT_WORLD,get camYaw(){return camYaw},set camYaw(v){camYaw=v},get camDist(){return camDist},set camDist(v){camDist=v},renderer};
function bolge(){let z=ZONES.find(z=>Math.hypot(P.x-z.p[0],P.y-z.p[1])<z.r)||HARITA.semt(P.x,P.y); if(z.n!==zoneName){zoneName=z.n;$('zname').textContent=z.n;$('zsub').textContent=z.s;}}
let menuKare=0;
function frame(now){if(menuKare>=0){if(!document.getElementById('mpGiris'))menuKare=document.readyState==='complete'?-1:0;else if(++menuKare>240&&now-last<450){perfStat.last=0;requestAnimationFrame(frame);return;}}   // ana menü her yeri kaplıyor: 4 sn ısındıktan sonra oyun seyrek çizilir, menü akıcı kalır
 const dt=Math.min(0.05,(now-last)/1000);last=now;const t=now/1000;TEL.tik();
 if(HARITA.dur()){requestAnimationFrame(frame);return;}   // harita menüsü açık, tek oyuncu: oyun durur
 if(typeof CUTSCENE!=='undefined'&&CUTSCENE.frame(dt,t)){updJets(t);NIGHT.update(dt,true);renderFrame();requestAnimationFrame(frame);return;}   // ara sahne: kontrol ve kamera sinematikte; saat durur (sahne __settings.time'ı kendisi ayarlayabilir)
 {const OZ=window.MOD&&MOD.kam?MOD:window.ZUG&&ZUG.ici?ZUG:window.SUR&&SUR.ici?SUR:null;if(OZ){OZ.kare(dt);bolge();EXT_WORLD.update(dt);NIGHT.update(dt,false);updateSun(camTarget);updJets(t);renderFrame();drawMini();requestAnimationFrame(frame);return;}}   // kamera modu (modlar.js) ya da araba (surus.js)
 if(keys.KeyQ)camYaw+=dt*1.8;if(keys.KeyE)camYaw-=dt*1.8;
 let ix=0,iy=0;if(keys.KeyW||keys.ArrowUp)iy+=1;if(keys.KeyS||keys.ArrowDown)iy-=1;if(keys.KeyA||keys.ArrowLeft)ix-=1;if(keys.KeyD||keys.ArrowRight)ix+=1;
 if(typeof TOUCH!=='undefined'&&TOUCH.on&&(TOUCH.ix||TOUCH.iy)){ix=TOUCH.ix;iy=TOUCH.iy;}
 const run=keys.ShiftLeft||keys.ShiftRight||(typeof TOUCH!=='undefined'&&TOUCH.run),target=(ix||iy)?(run?5.5:1.8):0;
 P.spd+=(target-P.spd)*Math.min(1,dt*10);
 if(ix||iy){const l=Math.hypot(ix,iy);ix/=l;iy/=l;
  const fx=Math.cos(camYaw+Math.PI),fy=Math.sin(camYaw+Math.PI);const rx=Math.cos(camYaw+Math.PI/2),ry=Math.sin(camYaw+Math.PI/2);
  const dx=fx*iy+rx*ix,dy=fy*iy+ry*ix;const ta=Math.atan2(dy,dx);let da=ta-P.a;while(da>Math.PI)da-=2*Math.PI;while(da<-Math.PI)da+=2*Math.PI;P.a+=da*Math.min(1,dt*14);
  const nx=P.x+dx*P.spd*dt,ny=P.y+dy*P.spd*dt;
  if(!blocked(nx,ny)){P.x=nx;P.y=ny;}else if(!blocked(nx,P.y))P.x=nx;else if(!blocked(P.x,ny))P.y=ny;
  moved+=P.spd*dt;if(moved>40)$('hint').style.opacity=0;}
 P.ph+=dt*P.spd*1.9;const sw=Math.sin(P.ph)*Math.min(1,P.spd/4)*(run?0.95:0.7);
 legL.rotation.x=sw;legR.rotation.x=-sw;armL.rotation.x=-sw*0.85;armR.rotation.x=sw*0.85;
 const gh=window.MOD?MOD.zemin(groundH(P.x,P.y),dt):groundH(P.x,P.y);hero.position.set(P.x,gh+Math.abs(Math.cos(P.ph))*0.06*Math.min(1,P.spd/4),-P.y);hero.rotation.y=P.a+Math.PI/2;torso.rotation.x=run&&P.spd>6?0.15:0.04;
 for(const s of SPOTS)if(!found.includes(s.id)&&Math.hypot(P.x-s.p[0],P.y-s.p[1])<6){found.push(s.id);try{localStorage.setItem('sow3d_found',JSON.stringify(found));}catch(e){}updBars();toast('Keşfedildi: '+s.name,s.txt);}
 for(const m of markers){m.d.rotation.y=t*1.6;m.d.position.y=2.6+Math.sin(t*2.4)*0.25;}
 bolge();
 camTarget.set(P.x,gh+1.5,-P.y);
 if(!(window.MOD&&MOD.goz(gh))){const want=new THREE.Vector3(P.x+Math.cos(camYaw)*Math.cos(camPitch)*camDist,gh+1.5+Math.sin(camPitch)*camDist,-(P.y+Math.sin(camYaw)*Math.cos(camPitch)*camDist));
 const dir=want.clone().sub(camTarget);const len=dir.length();dir.normalize();ray.set(camTarget,dir);ray.far=len;
 const hit=ray.intersectObjects([walls,roofs,ground].concat(EXT_WORLD.rayMeshes(P.x,P.y,90)),false)[0];if(hit)want.copy(camTarget).addScaledVector(dir,Math.max(2,hit.distance-0.6));
 if(!camCur)camCur=want.clone();else camCur.lerp(want,Math.min(1,dt*10));
 camera.position.copy(camCur);camera.lookAt(camTarget);}
 EXT_WORLD.update(dt);   // genişletilmiş harita: chunk yükle/boşalt (src/engine/ext_world.js)
 NIGHT.update(dt,false);
 updateSun(camTarget);
 updJets(t);
 renderFrame();drawMini();
 requestAnimationFrame(frame);}

/* ---------- gün saati / lambalar / yağmur (src/engine/daynight.js) ---------- */
try{NIGHT.init();}catch(e){console.error('Gün saati sistemi kurulamadı:',e);}

HARITA.bagla();
/* ---------- loading ---------- */
let pending=2;
function done(){if(--pending>0)return;updBars();try{HIZ.prepare();}catch(e){console.error('Köşe birleştirme atlandı:',e);}$('load').style.display='none';requestAnimationFrame(frame);}
lbar.style.width='30%';
loader.load('assets/aerial/ground.jpg',tex=>{tex.encoding=THREE.sRGBEncoding;tex.anisotropy=maxAniso;groundMat.map=tex;groundMat.needsUpdate=true;roofMat.map=tex;roofMat.needsUpdate=true;lbar.style.width='85%';done();},
 xhr=>{if(xhr.total)lbar.style.width=(30+55*xhr.loaded/xhr.total)+'%';},()=>{$('lmsg').textContent='Zemin fotoğrafı yüklenemedi, düz zeminle devam.';done();});
const im=new Image();im.onload=()=>{mmImg=im;done();};im.onerror=()=>done();im.src='assets/aerial/ground_small.jpg';
