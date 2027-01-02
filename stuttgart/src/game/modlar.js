// Zıplama, birinci şahıs (V) ve kamera modu (C). main.js kare başına çağırır: MOD.zemin, MOD.goz, MOD.kare.
// Kamera modu: oyuncu gizlenir, kamera serbest uçar (yer altı dahil); çıkınca oyuncu kameranın olduğu yerde belirir ve aşağı düşer.
// Çatının üstünde çıkılırsa çatıya konar. Klavye: Boşluk zıpla · V göz · C kamera (kamerada E/Boşluk yukarı, Q aşağı, Shift hızlı, tekerlek hız).
window.MOD=(function(){
const mk=(id,txt,fn)=>{const b=document.createElement('button');b.id=id;b.className='tb modB';b.type='button';b.textContent=txt;if(fn)b.addEventListener('click',e=>{e.stopPropagation();fn();b.blur();});document.body.appendChild(b);return b;};
const M={kam:false,fps:false,don:false,z:null,vz:0,yer:true,cati:false},dok=()=>typeof TOUCH!=='undefined'&&TOUCH.on,film=()=>typeof CUTSCENE!=='undefined'&&CUTSCENE.active,yaziyor=()=>/^(INPUT|TEXTAREA)$/.test((document.activeElement||{}).tagName||'');
let bak=0,hiz=22,eskiPitch=null,eskiFov=camera.fov,eskiNear=camera.near,yuk=0;const K=new THREE.Vector3(),yon=new THREE.Vector3(),G9=12.5,GOZ=1.66,B=window.BW&&BW.on?BW.B:MAP_EXT.bounds;
const cekirdek=(x,y)=>x>X0&&x<X1&&y>Y0&&y<Y1,karo=(x,y)=>{const g=MAP_EXT.grid;return EXT_WORLD.chunks&&EXT_WORLD.chunks.get((Math.floor((x-g.x0)/g.cell)+(g.i0||0))+'_'+(Math.floor((g.y1-y)/g.cell)+(g.j0||0)));};
const hazir=(x,y)=>{if(cekirdek(x,y))return true;const C=karo(x,y);return !!(C&&C.h&&C.tm&&C.has.bld);};
/* ---------- çatı yüksekliği ---------- */
const rc=new THREE.Raycaster(),asagi=new THREE.Vector3(0,-1,0);
function tavan(x,y,z){rc.set(new THREE.Vector3(x,z,-y),asagi);rc.far=700;const L=[roofs];for(const C of EXT_WORLD.chunks?EXT_WORLD.chunks.values():[]){const b=C.e.bounds;if(C.rm&&x>=b[0]-30&&x<=b[1]+30&&y>=b[2]-30&&y<=b[3]+30)L.push(C.rm);}const h=rc.intersectObjects(L,false)[0];return h?h.point.y:null;}
/* ---------- düşey hareket ---------- */
M.zemin=function(g,dt){dt=Math.min(dt,.05);let f=g;if(M.yer)M.taban=g;else if(M.taban!=null&&g>M.z+2.5)f=M.taban;   // istasyonda zıplarken yüzeye fırlamasın
 if(M.z===null||Math.abs(hero.position.y-M.son)>3&&M.yer){M.z=g;M.vz=0;M.yer=true;M.cati=false;}   // ışınlanma, asansör, ara sahne
 if(!hazir(P.x,P.y)&&!M.yer){M.son=M.z;return M.z;}                                                 // bölge yüklenene kadar havada bekle
 if((!M.yer||M.cati)&&M.z>hAt(P.x,P.y)+2.2&&inBld(P.x,P.y)){const t=tavan(P.x,P.y,M.z+1.4);if(t!==null&&t>g+1.5){f=t;}}
 if(M.yer){if(f<M.z-1.6&&M.cati){M.yer=false;M.vz=0;}else M.z=f;}
 if(!M.yer){M.vz=Math.max(-55,M.vz-G9*dt);M.z+=M.vz*dt;if(M.z<=f&&M.vz<=0){M.z=f;M.vz=0;M.yer=true;M.cati=f>g+1.5;if(!M.cati&&kapali0(P.x,P.y))bosYer(P.x,P.y);}}
 M.son=M.z;return M.z;};
const zipla=()=>{if(window.ZUG&&ZUG.ici){if(performance.now()>yuk){yuk=performance.now()+300;ZUG.otur();}return;}if(M.kam||window.SUR&&SUR.ici||M.don||film()||M.z===null||!M.yer||performance.now()<yuk)return;M.yer=false;M.vz=5.2;yuk=performance.now()+250;};M.zipla=zipla;
/* ---------- engeller: çatı üstünde ve havadayken bina duvarı yerine yükseklik karşılaştırılır ---------- */
const kapali0=blocked;blocked=function(x,y){
 if(M.don)return true;
 if((M.cati||!M.yer)&&M.z>hAt(x,y)+2.2){if(!cekirdek(x,y)&&(typeof extBlockedOut!=='function'||extBlockedOut(x,y)))return true;if(!inBld(x,y))return false;const t=tavan(x,y,M.z+30);return t===null||t>M.z+.7;}
 return kapali0(x,y);};
function bosYer(x,y){for(let r=.5;r<=70;r+=r<6?.6:2.5)for(let k=0;k<18;k++){const a=k/18*6.2832,p=x+Math.cos(a)*r,q=y+Math.sin(a)*r;if(!kapali0(p,q)&&!kapali0(p+.02,q)&&!inBld(p,q)){P.x=p;P.y=q;return true;}}return false;}
/* ---------- bakış ---------- */
const ozel=()=>M.kam||M.fps,cv=renderer.domElement;let sr=null;
cv.addEventListener('pointerdown',e=>{if(!ozel())return;sr=[e.pointerId,e.clientX,e.clientY];if(e.pointerType==='mouse'&&cv.requestPointerLock&&document.pointerLockElement!==cv){try{const q=cv.requestPointerLock();if(q&&q.catch)q.catch(()=>{});}catch(_){}}});
cv.addEventListener('pointermove',e=>{if(!ozel())return;if(document.pointerLockElement===cv){drag=null;camYaw-=e.movementX*.0024;bak-=e.movementY*.0024;}else if(sr&&sr[0]===e.pointerId){bak-=(e.clientY-sr[2])*.004;sr=[e.pointerId,e.clientX,e.clientY];}bak=Math.max(-1.5,Math.min(1.5,bak));});
addEventListener('pointerup',e=>{if(sr&&sr[0]===e.pointerId)sr=null;});
cv.addEventListener('wheel',e=>{if(M.kam)hiz=Math.max(3,Math.min(260,hiz*(e.deltaY>0?.85:1.18)));},{passive:true});
const cikKilit=()=>{if(document.pointerLockElement===cv)document.exitPointerLock();};
function gir(){if(eskiPitch===null){eskiPitch=camPitch;eskiFov=camera.fov;eskiNear=camera.near;}}
function birak(){if(ozel())return;if(eskiPitch!==null){camPitch=eskiPitch;camera.fov=eskiFov;camera.near=eskiNear;camera.updateProjectionMatrix();eskiPitch=null;}window.MOD_FOV=0;hero.visible=true;camCur=null;cikKilit();}
const mercek=(f,n)=>{window.MOD_FOV=f;if(Math.abs(camera.fov-f)>.01||camera.near!==n){camera.fov=f;camera.near=n;camera.updateProjectionMatrix();}};
const dikey=()=>camera.aspect<1?16:0;
const bakis=()=>{const a=camYaw+Math.PI,c=Math.cos(bak);return yon.set(Math.cos(a)*c,Math.sin(bak),-Math.sin(a)*c);};
/* ---------- birinci şahıs ---------- */
M.gozModu=function(v){if(film())return;if(M.kam)M.kamera(false);v=v===undefined?!M.fps:v;if(v===M.fps)return;if(v){gir();bak=0;M.fps=true;}else{M.fps=false;birak();if(window.SUR&&SUR.ici){hero.visible=false;camPitch=.24;}}duyur();};
M.goz=function(z){if(!M.fps)return false;hero.visible=false;mercek(70+dikey(),.2);const s=Math.sin(P.ph)*.025*Math.min(1,P.spd/3);camera.position.set(P.x,z+GOZ+s,-P.y);camCur=null;camera.lookAt(K.copy(camera.position).add(bakis()));if(P.spd<.3)P.a=camYaw+Math.PI;return true;};
/* ---------- kamera modu ---------- */
M.kamera=function(v){if(film()||M.don&&!M.kam)return;v=v===undefined?!M.kam:v;if(v===M.kam)return;
 if(v){if(window.ZUG&&ZUG.ici)ZUG.son();if(window.SUR&&SUR.ici)SUR.cik(true);gir();const o=M.fps;M.kam=true;M.kp=camera.position.clone();if(!o){camera.getWorldDirection(yon);bak=Math.asin(Math.max(-1,Math.min(1,yon.y)));}P.spd=0;hiz=22;}
 else{M.kam=false;const x=M.kp.x,y=-M.kp.z,z=M.kp.y-GOZ;P.x=x;P.y=y;P.a=camYaw+Math.PI;P.spd=0;hero.position.set(x,z,-y);
  const g=groundH(x,y);let u=z;                                         // yerin altındaysa yüzeye (ya da oradaki istasyon/tünel zeminine)
  if(hazir(x,y)&&inBld(x,y)&&g>hAt(x,y)-2){const t=tavan(x,y,600);if(t===null||z<t-1){bosYer(x,y);u=groundH(P.x,P.y);}}
  else if(z<g)u=g;
  if(u<=g+.3&&hazir(P.x,P.y)&&!inBld(P.x,P.y)&&kapali0(P.x,P.y)){bosYer(P.x,P.y);u=groundH(P.x,P.y);}
  hero.position.set(P.x,u,-P.y);M.taban=null;M.z=M.son=u;M.vz=0;M.yer=false;M.cati=false;if(!M.fps)birak();else hero.visible=false;}
 duyur();};
M.egim=v=>{bak=v;};
M.isinla=function(x,y,z,dx,dy){M.z=null;M.cati=false;M.yer=true;if(!M.kam)return false;const h=z!=null?z:hAt(x,y);M.kp.set(x,h+(z!=null?2:26),-y);if(dx||dy)camYaw=Math.atan2(dy,dx)+Math.PI;bak=z!=null?0:-.35;return true;};
M.bakis=bakis;M.bosYer=bosYer;M.sifir=()=>{M.z=null;M.cati=false;M.yer=true;};
M.don3=(a,dt,v)=>{if(Math.abs(v)<.5)return;let d=(a-camYaw)%(2*Math.PI);if(d>Math.PI)d-=2*Math.PI;if(d<-Math.PI)d+=2*Math.PI;camYaw+=d*Math.min(1,dt*6);bak+=(-.06-bak)*Math.min(1,dt*3);};   // arabada bakış yola döner
let yk=0;
M.kare=function(dt){hero.visible=false;mercek(62+dikey(),.2);let ix=0,iy=0,iz=yk;
 if(!yaziyor()){if(keys.KeyW||keys.ArrowUp)iy++;if(keys.KeyS||keys.ArrowDown)iy--;if(keys.KeyA||keys.ArrowLeft)ix--;if(keys.KeyD||keys.ArrowRight)ix++;if(keys.KeyE||keys.Space)iz++;if(keys.KeyQ)iz--;}
 if(dok()&&(TOUCH.ix||TOUCH.iy)){ix=TOUCH.ix;iy=TOUCH.iy;}
 const v=hiz*(keys.ShiftLeft||keys.ShiftRight||(dok()&&TOUCH.run)?3.2:1)*dt,d=bakis(),a=camYaw+Math.PI/2;
 M.kp.x+=(d.x*iy+Math.cos(a)*ix)*v;M.kp.z+=(d.z*iy-Math.sin(a)*ix)*v;M.kp.y+=(d.y*iy+iz*.8)*v;
 M.kp.x=Math.max(B[0]+14,Math.min(B[1]-14,M.kp.x));M.kp.z=Math.max(-(B[3]-14),Math.min(-(B[2]+14),M.kp.z));M.kp.y=Math.max(-160,Math.min(1200,M.kp.y));
 P.x=M.kp.x;P.y=-M.kp.z;P.a=camYaw+Math.PI;P.spd=0;hero.position.set(P.x,M.kp.y-GOZ,-P.y);   // harita kamerayı izleyip yüklenir
 camera.position.copy(M.kp);camera.lookAt(K.copy(M.kp).add(d));camTarget.copy(M.kp);};
/* ---------- düğmeler ve tuşlar ---------- */
const st=document.createElement('style');st.textContent=`.modB{display:none}body.touch .modB,body.kam .modKal{display:block}
#mZip{right:calc(18px + env(safe-area-inset-right));bottom:calc(84px + env(safe-area-inset-bottom));width:74px;height:74px;border-radius:50%;padding:0}
#mKam,#mGoz{right:calc(10px + env(safe-area-inset-right));width:122px;padding:0 6px;font-size:14px;min-height:40px}#mKam{top:calc(120px + env(safe-area-inset-top))}#mGoz{top:calc(166px + env(safe-area-inset-top))}
#mYuk,#mAsa{right:calc(18px + env(safe-area-inset-right));width:66px;height:58px;padding:0;font-size:22px;touch-action:none}#mYuk{bottom:calc(92px + env(safe-area-inset-bottom))}#mAsa{bottom:calc(26px + env(safe-area-inset-bottom))}
body.touch #mYuk,body.touch #mAsa{display:none}body.touch.kam #mYuk,body.touch.kam #mAsa{display:block}body.kam #mZip,body.kam #mGoz,body.kam #tfs{display:none!important}
body.kam #mKam{background:#ffd02e;color:#0d1220;border:0}body.fps #mGoz{background:#ffd02e;color:#0d1220;border:0}body.cut .modB,body.adm .modB{display:none!important}
#mNis{position:fixed;left:50%;top:50%;width:5px;height:5px;margin:-2.5px;border-radius:50%;background:#fffc;box-shadow:0 0 2px #000;z-index:20;pointer-events:none;display:none}body.fps #mNis{display:block}
#mBil{position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:42;background:rgba(13,18,32,.88);color:#f3f4f8;border-radius:9px;padding:6px 12px;font:14px Barlow,system-ui,sans-serif;display:none;pointer-events:none;max-width:44vw;text-align:center}#mBil.ac{display:block}
@media(orientation:portrait){#mBil{top:auto;bottom:210px;max-width:80vw}}`;document.head.appendChild(st);
mk('mZip','Zıpla').addEventListener('pointerdown',e=>{e.preventDefault();zipla();});
const bK=mk('mKam','Kamera',()=>M.kamera());bK.classList.add('modKal');const bG=mk('mGoz','1. şahıs',()=>M.gozModu());
for(const [id,t,s,ad] of [['mYuk','▲',1,'Yüksel'],['mAsa','▼',-1,'Alçal']]){const b=mk(id,t);b.setAttribute('aria-label',ad);b.addEventListener('pointerdown',e=>{e.preventDefault();yk=s;try{b.setPointerCapture(e.pointerId);}catch(_){}});for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,()=>{yk=0;});}
const nis=document.createElement('div');nis.id='mNis';document.body.appendChild(nis);const bil=document.createElement('div');bil.id='mBil';bil.setAttribute('role','status');document.body.appendChild(bil);
function duyur(){document.body.classList.toggle('kam',M.kam);document.body.classList.toggle('fps',M.fps&&!M.kam);bK.textContent=M.kam?'Oyuna dön':'Kamera';bG.textContent=M.fps?'3. şahıs':'1. şahıs';yk=0;
 for(const [id,on] of [['admKam',M.kam],['admGoz',M.fps]]){const b=document.getElementById(id);if(b)b.classList.toggle('on',on);}
 const m=M.don?'Admin seni dondurdu':M.kam&&!dok()?'Kamera modu · WASD uç · E yukarı · Q aşağı · Shift hızlı · C çık':'';bil.textContent=m;bil.classList.toggle('ac',!!m);}
M.dondur=v=>{if(M.don===v)return;M.don=v;duyur();};
addEventListener('keydown',e=>{if(e.repeat||yaziyor()||film()||e.ctrlKey||e.metaKey||e.altKey)return;if(document.getElementById('mpGiris'))return;if(e.code==='Space')zipla();else if(e.code==='KeyV')M.gozModu();else if(e.code==='KeyC')M.kamera();});
{const r=document.querySelector('#admFast');if(r){for(const [id,t,f] of [['admKam','Kamera modu (C)',()=>M.kamera()],['admGoz','1. şahıs (V)',()=>M.gozModu()]]){const b=document.createElement('button');b.id=id;b.textContent=t;b.addEventListener('click',()=>{f();if(dok())__adm.show(false);});r.parentNode.appendChild(b);}}}
M.kapat=()=>{if(M.kam||M.fps){M.kam=M.fps=false;birak();duyur();}};
return M;})();
