// Araba sürme. F (telefonda "Bin"/"İn"): trafikteki yakın arabaya bin / in. Yakında araba yoksa "Araba çağır" yanına spor araba getirir.
// W/S gaz-fren/geri, A/D direksiyon, Boşluk el freni, V sürücü gözü. main.js kare başına SUR.kare çağırır (SUR.ici iken).
window.SUR=(function(){
const SL=window.STRASSENLEBEN,S={ici:false,araba:null,hiz:0};if(!SL||!SL.kit||typeof MOD==='undefined')return S;
const {CAR_BODY,CAR_TYPES,roadMat}=SL.kit,TUR=['golf','cklasse','eklasse','bmw3','audi','porsche','taxi','van','bus'],dok=()=>typeof TOUCH!=='undefined'&&TOUCH.on,film=()=>typeof CUTSCENE!=='undefined'&&CUTSCENE.active,yaziyor=()=>/^(INPUT|TEXTAREA)$/.test((document.activeElement||{}).tagName||'');
S.TUR=TUR;const OZ={porsche:[60,9.5],golf:[46,5.2],cklasse:[50,5.8],eklasse:[52,6],bmw3:[48,5.4],audi:[50,5.6],taxi:[48,5.4],van:[38,3.6],bus:[25,2]};   // azami hız m/s, ivme m/s²
// tek arabalık gövde (kendi rengi, ana trafikle aynı malzeme)
S.govde=function(tur,renk){const m=new THREE.InstancedMesh(CAR_BODY[tur].mesh.geometry,roadMat,1);m.setMatrixAt(0,new THREE.Matrix4());m.setColorAt(0,new THREE.Color(renk));m.castShadow=m.receiveShadow=true;m.frustumCulled=false;m.name='yayalar';if(tur==='porsche'&&typeof ARABA!=='undefined')ARABA.spor(m);   // ad: hizlandirma.js hareketli kümeleri bu adla atlar
 const g=new THREE.Group();g.add(m);const sp=CAR_TYPES[tur],lp=SL.kit.lightPos(tur,sp),fr=new THREE.MeshBasicMaterial({color:0x3a0503}),bx=new THREE.BoxGeometry(.05,.07,.3);for(const s of [-1,1]){const q=new THREE.Mesh(bx,fr);q.position.set(lp.tx,lp.ty,s*sp.W*.30);g.add(q);}
 const ft=new THREE.Mesh(FAR_G,FAR_M);ft.position.set(sp.L/2+9.5,.07,0);ft.rotation.x=-Math.PI/2;ft.renderOrder=3;g.add(ft);g.userData={m,fr,ft,tur,renk:new THREE.Color(renk).getHex(),noAO:true};g.rotation.order='YZX';return g;};
S.sil=g=>{scene.remove(g);g.userData.fr.dispose();if(g.userData.m.dispose)g.userData.m.dispose();};
const FAR_G=new THREE.PlaneGeometry(19,9),FAR_M=(()=>{const c=document.createElement('canvas');c.width=128;c.height=64;const x=c.getContext('2d'),d=x.createImageData(128,64);for(let j=0;j<64;j++)for(let i=0;i<128;i++){const u=i/127,w=.18+.8*u,v=Math.abs(j/63-.5)*2/w,k=Math.max(0,1-v*v)*Math.min(1,u*9)*Math.pow(1-u,1.3);d.data.set([255,240,205,Math.round(255*k)],(j*128+i)*4);}x.putImageData(d,0,0);return new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-12});})();
S.isik=(g,fren)=>{const n=(typeof NIGHT!=='undefined'&&NIGHT.U&&NIGHT.U.uNight)?NIGHT.U.uNight.value:0;FAR_M.opacity=.5*n;g.userData.ft.visible=n>.1;g.userData.fr.color.setHex(fren?0xff2a18:n>.2?0x8a1008:0x3a0503);};
/* ---------- bulma / binme ---------- */
function enYakin(r){let b=null,bd=r;const bak=(c,x,y,a,liste)=>{const L=(CAR_TYPES[c.type]||{}).L||4.5,ca=Math.cos(a),sa=Math.sin(a),dx=P.x-x,dy=P.y-y,u=Math.max(-L/2,Math.min(L/2,dx*ca+dy*sa)),d=Math.hypot(dx-ca*u,dy-sa*u);if(d<bd&&TUR.includes(c.type)){bd=d;b={c,x,y,a,liste};}};
 if(S.araba&&!S.ici){const q=S.araba;bak({type:q.tur},q.x,q.y,q.a,'ben');}
 if(window.ANA_TRAFIK)for(const c of ANA_TRAFIK.cars)bak(c,c.x,c.y,c.a,'ana');for(const c of SL.cars){const q=SL.yer(c);bak(c,q.x,q.y,q.a,'sl');}
 return b&&Math.abs(hero.position.y-hAt(b.x,b.y))<4.5?b:null;}
function al(tur,renk,x,y,a){if(S.araba)S.sil(S.araba.g);const g=S.govde(tur,renk);scene.add(g);S.araba={g,tur,x,y,a,z:hero.position.y,v:0,st:0,sp:CAR_TYPES[tur],eg:0,yt:0,vz:0};yerlestir(S.araba,1);return S.araba;}
S.bin=function(){if(S.ici||film()||MOD.kam||MOD.don)return false;const b=enYakin(3.2);if(!b)return false;
 if(b.liste!=='ben'){const renk=(b.c.col2||b.c.col);const v=0;if(b.liste==='ana'){const i=ANA_TRAFIK.cars.indexOf(b.c);if(i>=0)ANA_TRAFIK.cars.splice(i,1);}else SL.cikar(b.c);al(b.c.type,renk,b.x,b.y,b.a);}
 gec();return true;};
function gec(){const q=S.araba;S.ici=true;q.v=0;P.spd=0;P.x=q.x;P.y=q.y;q.sx=q.x;q.sy=q.y;hero.visible=false;camYaw=q.a+Math.PI;S.pitch=camPitch;S.dist=camDist;camPitch=.24;camDist=q.tur==='bus'?15:8;camCur=null;S.surT=0;duyur();ses(true);}
S.cagir=function(){if(S.ici||film()||MOD.kam||MOD.don)return;const yz=hero.position.y;if(Math.abs(yz-hAt(P.x,P.y))>2.5&&!(YOLLAR.deckH&&YOLLAR.deckH(P.x,P.y,null)!==null))return haber('Buraya araba gelemez, yüzeye çık.');
 // en geniş boş yer: çevrede arabanın tamamının sığdığı ilk nokta
 for(let r=3;r<26;r+=1.5)for(let k=0;k<14;k++){const w=P.a-1.2+k/14*6.2832,x=P.x+Math.cos(w)*r,y=P.y+Math.sin(w)*r;for(const a of [P.a,P.a+Math.PI/2]){if(sigar(x,y,a,CAR_TYPES.porsche)){al('porsche',[0xb01218,0x1b3f8a,0xd8dade,0x15171a,0xe0a010][Math.floor(Math.random()*5)],x,y,a);S.araba.z=groundH(x,y);yerlestir(S.araba,1);haber('Araban geldi. Yanına git ve bin.');return;}}}
 haber('Burada araba sığacak yer yok.');};
const kose=(x,y,a,sp)=>{const c=Math.cos(a),s=Math.sin(a),L=sp.L/2-.35,W=sp.W/2-.3;return [[L,W],[L,-W],[L,0],[0,W],[0,-W],[-L,W],[-L,-W],[-L,0]].map(([u,v])=>[x+c*u-s*v,y+s*u+c*v]);};
const sigar=(x,y,a,sp)=>{const h=groundH(x,y);return kose(x,y,a,sp).every(k=>!blocked(k[0],k[1])&&Math.abs(groundH(k[0],k[1])-h)<.7);};
S.cik=function(zorla){if(!S.ici)return;const q=S.araba;if(!zorla&&Math.abs(q.v)>9)return haber('Önce yavaşla.');q.v=0;S.ici=false;P.spd=0;let ok=false;const W=q.sp.W/2+.75;
 for(const [u,v] of [[.3,W],[.3,-W],[-q.sp.L/2-.9,0],[q.sp.L/2+.9,0]]){const x=q.x+Math.cos(q.a)*u-Math.sin(q.a)*v,y=q.y+Math.sin(q.a)*u+Math.cos(q.a)*v;P.x=x;P.y=y;hero.position.set(x,q.z,-y);if(!blocked(x+.02,y)&&!blocked(x-.02,y)){ok=true;break;}}
 if(!ok){P.x=q.x;P.y=q.y;MOD.bosYer(q.x,q.y);}hero.position.set(P.x,q.z,-P.y);P.a=q.a;MOD.sifir();hero.visible=!MOD.fps;camPitch=S.pitch;camDist=S.dist;camCur=null;q.g.userData.m.visible=true;S.isik(q.g,false);duyur();ses(false);};
/* ---------- sürüş ---------- */
function yerlestir(q,k){const c=Math.cos(q.a),s=Math.sin(q.a),b=q.sp.L*.31,w=q.sp.W*.4,y0=hero.position.y;hero.position.y=q.z;const zf=groundH(q.x+c*b,q.y+s*b),zb=groundH(q.x-c*b,q.y-s*b),zl=groundH(q.x-s*w,q.y+c*w),zr=groundH(q.x+s*w,q.y-c*w);hero.position.y=y0;
 const h=(zf+zb)/2,e=Math.max(-.45,Math.min(.45,Math.atan2(zf-zb,2*b))),t=Math.max(-.3,Math.min(.3,Math.atan2(zl-zr,2*w)));q.eg+=(e-q.eg)*k;q.yt+=(t-q.yt)*k;
 q.g.position.set(q.x,q.z,-q.y);q.g.rotation.set(-q.yt,q.a,q.eg+(q.dal||0),'YZX');return h;}
let gaz=0,fren=0,surTs=0;
S.kare=function(dt){const q=S.araba,sp=q.sp,[VM,AC]=OZ[q.tur];
 if(Math.hypot(P.x-q.sx,P.y-q.sy)>6){q.x=P.x;q.y=P.y;q.a=P.a;q.z=hero.position.y;q.v=0;camCur=null;}   // ışınlandı: araba da gelsin
 let g=0,d=0,el=false;if(!yaziyor()&&!MOD.don){if(keys.KeyW||keys.ArrowUp)g++;if(keys.KeyS||keys.ArrowDown)g--;if(keys.KeyA||keys.ArrowLeft)d++;if(keys.KeyD||keys.ArrowRight)d--;el=!!keys.Space;if(dok()){if(TOUCH.ix||TOUCH.iy){d=-TOUCH.ix;if(!gaz&&!fren&&Math.abs(TOUCH.iy)>.45)g=Math.sign(TOUCH.iy);}g+=gaz-fren;}}
 if(MOD.don)q.v=0;const v0=q.v;
 if(g>0)q.v+=(q.v<0?11:AC*(1-Math.pow(Math.max(0,q.v)/VM,1.6)))*dt;else if(g<0)q.v-=(q.v>.4?11.5:q.v>-7?3.6:0)*dt;else q.v-=Math.sign(q.v)*Math.min(Math.abs(q.v),(.7+.0035*q.v*q.v)*dt);
 if(el)q.v-=Math.sign(q.v)*Math.min(Math.abs(q.v),9*dt);
 const wb=sp.L*.58,mx=Math.min(.62,Math.atan((el?10:7.6)*wb/Math.max(1,q.v*q.v)));q.st+=(d*mx-q.st)*Math.min(1,dt*(d?5.5:8));
 const na=q.a+q.v/wb*Math.tan(q.st)*dt,n=Math.max(1,Math.ceil(Math.abs(q.v)*dt/.4));let carp=false;hero.position.y=q.z;
 for(let i=0;i<n;i++){const ax=q.a+(na-q.a)*(i+1)/n,x=q.x+Math.cos(ax)*q.v*dt/n,y=q.y+Math.sin(ax)*q.v*dt/n,on=q.v>=0;P.x=x;P.y=y;
  const K=kose(x,y,ax,sp).filter((k,j)=>on?j<5:j>2);let en=false;for(const k of K){const h=groundH(k[0],k[1]);if(h-q.z>1.05||blocked(k[0],k[1])){en=true;break;}}
  if(!en)for(const c of komsu){const L=(sp.L+(c.len||4.5))/2*.92,dx=c.x-x,dy=c.y-y,u=dx*Math.cos(ax)+dy*Math.sin(ax),w=-dx*Math.sin(ax)+dy*Math.cos(ax);if(Math.abs(u)<L&&Math.abs(w)<1.75&&(on?u>0:u<0)){en=true;break;}}
  if(en){carp=true;break;}q.x=x;q.y=y;if(i===n-1)q.a=na;}
 if(carp){const s=Math.abs(q.v);const [bx,by]=[q.x,q.y];q.v=s>2?-Math.sign(q.v)*Math.min(3,s*.18):0;if(s>6)vur(s);if(s<2&&d)q.a+=Math.sign(v0||1)*q.st*.4*dt;}
 // düşey: zemin takip, kenardan düşünce serbest düşüş
 const h=yerlestir(q,Math.min(1,dt*9));if(h>=q.z-.25&&q.vz<=0){q.z+=(h-q.z)*Math.min(1,dt*16);if(h-q.z>.6)q.z=h-.6;q.vz=0;}else{q.vz-=12*dt;q.z+=q.vz*dt;if(q.z<=h){q.z=h;q.vz=0;}}
 q.dal=(q.dal||0)+((Math.max(-1,Math.min(1,(q.v-v0)/Math.max(dt,.001)/12))*.022)-(q.dal||0))*Math.min(1,dt*7);q.g.position.y=q.z;
 q.g.userData.m.visible=!MOD.fps;S.hiz=q.v;q.sx=P.x=q.x;q.sy=P.y=q.y;P.a=q.a;P.spd=0;hero.visible=false;hero.position.set(q.x,q.z,-q.y);S.isik(q.g,g<0&&q.v>.2||el);
 // kamera
 if(drag)surTs=performance.now();
 if(MOD.fps){window.MOD_FOV=68;if(camera.near!==.2||Math.abs(camera.fov-68)>.01){camera.near=.2;camera.fov=68;camera.updateProjectionMatrix();}const c=Math.cos(q.a),s=Math.sin(q.a),e=sp.H-.30;if(performance.now()-surTs>1200)MOD.don3(q.a+Math.PI,dt,q.v);camera.position.set(q.x+c*.35,q.z+e,-(q.y+s*.35));camera.lookAt(_k.copy(camera.position).add(MOD.bakis()));camCur=null;camTarget.copy(camera.position);}
 else{if(performance.now()-surTs>1300&&Math.abs(q.v)>1.5){let da=(q.a+(q.v<-1?0:Math.PI)-camYaw)%(2*Math.PI);if(da>Math.PI)da-=2*Math.PI;if(da<-Math.PI)da+=2*Math.PI;camYaw+=da*Math.min(1,dt*2.6);}
  const D=camDist+Math.abs(q.v)*.06;camTarget.set(q.x,q.z+1.25,-q.y);const w=new THREE.Vector3(q.x+Math.cos(camYaw)*Math.cos(camPitch)*D,q.z+1.25+Math.sin(camPitch)*D,-(q.y+Math.sin(camYaw)*Math.cos(camPitch)*D)),r=w.clone().sub(camTarget),l=r.length();r.normalize();ray.set(camTarget,r);ray.far=l;
  const hit=ray.intersectObjects([walls,roofs,ground].concat(EXT_WORLD.rayMeshes(P.x,P.y,60)),false)[0];if(hit)w.copy(camTarget).addScaledVector(r,Math.max(2,hit.distance-.6));if(!camCur)camCur=w.clone();else camCur.lerp(w,Math.min(1,dt*(10+Math.abs(q.v)*.5)));camera.position.copy(camCur);camera.lookAt(camTarget);}
 gos.firstChild.nodeValue=Math.round(Math.abs(q.v)*3.6)+' ';sesAyar(q.v/VM,g>0);};
const _k=new THREE.Vector3();let komsu=[];
/* ---------- ses (tarayıcıda üretilir) ---------- */
let AC=null,osc=null,vol=null,suz=null;function ses(v){try{if(v){if(!AC)AC=new (window.AudioContext||window.webkitAudioContext)();AC.resume();osc=[AC.createOscillator(),AC.createOscillator()];vol=AC.createGain();suz=AC.createBiquadFilter();suz.type='lowpass';suz.frequency.value=260;vol.gain.value=0;osc[0].type='sawtooth';osc[1].type='square';for(const o of osc){o.connect(suz);o.start();}suz.connect(vol);vol.connect(AC.destination);}else if(osc){const o=osc;vol.gain.setTargetAtTime(0,AC.currentTime,.12);osc=null;setTimeout(()=>o.forEach(q=>q.stop()),700);}}catch(e){osc=null;}}
function sesAyar(k,g){if(!osc)return;k=Math.abs(k);const vit=(k*5)%1,f=38+34*vit+k*55,t=AC.currentTime;osc[0].frequency.setTargetAtTime(f,t,.06);osc[1].frequency.setTargetAtTime(f*.5,t,.06);suz.frequency.setTargetAtTime(170+500*k+(g?160:0),t,.08);vol.gain.setTargetAtTime(document.hidden?0:.035+.03*(g?1:0),t,.1);}
function vur(s){if(!AC)return;try{const n=AC.createBufferSource(),b=AC.createBuffer(1,AC.sampleRate*.25,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,3);n.buffer=b;const g=AC.createGain(),f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=700;g.gain.value=Math.min(.35,s*.015);n.connect(f);f.connect(g);g.connect(AC.destination);n.start();}catch(e){}}
/* ---------- arayüz ---------- */
const st=document.createElement('style');st.textContent=`#sBin{display:none;right:calc(104px + env(safe-area-inset-right));bottom:calc(84px + env(safe-area-inset-bottom));min-height:52px}body.touch #sBin{display:block}
#sIpu{position:fixed;left:50%;bottom:110px;transform:translateX(-50%);z-index:42;background:rgba(13,18,32,.88);color:#f3f4f8;border-radius:9px;padding:7px 13px;font:15px Barlow,system-ui,sans-serif;display:none;pointer-events:none}#sIpu.ac{display:block}
#sGos{position:fixed;left:50%;bottom:calc(26px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:42;color:#fff;font:700 34px Barlow,system-ui,sans-serif;text-shadow:0 1px 5px #000a;display:none;pointer-events:none;font-variant-numeric:tabular-nums}#sGos small{font-size:14px;font-weight:600}
.sPed{display:none;touch-action:none;width:78px;height:74px;padding:0}#sGaz{right:calc(18px + env(safe-area-inset-right));bottom:calc(84px + env(safe-area-inset-bottom));background:#ffd02e;color:#0d1220}#sFren{right:calc(104px + env(safe-area-inset-right));bottom:calc(84px + env(safe-area-inset-bottom))}
body.sur #sGos{display:block}body.touch.sur .sPed{display:block}body.sur #mZip{display:none!important}body.touch.sur #sBin{right:calc(190px + env(safe-area-inset-right))}
body.cut #sBin,body.adm #sBin,body.kam #sBin,body.adm .sPed,body.kam .sPed{display:none!important}`;document.head.appendChild(st);
const el=(t,id,c,x)=>{const e=document.createElement(t);e.id=id;e.className=c;e.textContent=x;document.body.appendChild(e);return e;};
const bB=el('button','sBin','tb','Araba çağır'),bG=el('button','sGaz','tb sPed','Gaz'),bF=el('button','sFren','tb sPed','Fren'),ipu=el('div','sIpu','',''),gos=el('div','sGos','','0 ');gos.appendChild(Object.assign(document.createElement('small'),{textContent:'km/h'}));ipu.setAttribute('role','status');
S.haber=haber;const eylem=()=>{if(window.ZUG&&!S.ici&&ZUG.tus())return;if(S.ici)S.cik();else if(!S.bin())S.cagir();};bB.addEventListener('click',()=>{eylem();bB.blur();});
for(const [b,f] of [[bG,v=>{gaz=v;}],[bF,v=>{fren=v;}]]){b.addEventListener('pointerdown',e=>{e.preventDefault();f(1);try{b.setPointerCapture(e.pointerId);}catch(_){}});for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,()=>f(0));}
let hT=0;function haber(m){ipu.textContent=m;ipu.classList.add('ac');hT=performance.now()+3200;}
function duyur(){document.body.classList.toggle('sur',S.ici);bB.textContent=S.ici?'İn':'Araba çağır';gaz=fren=0;if(S.ici&&!dok())haber('W gaz · S fren/geri · A D direksiyon · Boşluk el freni · F in');}
const asansor=()=>typeof HBF_UG!=='undefined'&&HBF_UG.get&&HBF_UG.get();
addEventListener('keydown',e=>{if(e.code!=='KeyF'||e.repeat||yaziyor()||film()||e.ctrlKey||e.metaKey||asansor()||document.getElementById('mpGiris'))return;if(window.ZUG&&!S.ici&&ZUG.tus())return;if(S.ici)S.cik();else S.bin();});
{const r=document.querySelector('#admFast');if(r){const b=document.createElement('button');b.textContent='Araba çağır';b.addEventListener('click',()=>{if(S.ici)S.cik(true);S.cagir();__adm.show(false);});r.parentNode.appendChild(b);}}
setInterval(()=>{const n=performance.now();if(S.ici){komsu=[...(window.ANA_TRAFIK?ANA_TRAFIK.cars:[]),...SL.cars.map(c=>Object.assign(SL.yer(c),{len:c.len}))].filter(c=>Math.hypot(c.x-P.x,c.y-P.y)<45);if(typeof MP!=='undefined')for(const p of MP.peers.values())if(p.o&&p.arac)komsu.push({x:p.x,y:p.y,len:4.6});}
 if(n>hT){let m='';const zy=window.ZUG&&!S.ici?ZUG.yazi():null;if(zy){if(dok())bB.textContent=zy;else if(!ZUG.ici)m='F: trene bin';}else if(!S.ici&&!MOD.kam&&!film()&&!document.getElementById('mpGiris')){const b=enYakin(3.2);if(dok())bB.textContent=b?'Bin':'Araba çağır';else if(b)m='F: arabaya bin';}ipu.textContent=m;ipu.classList.toggle('ac',!!m);}
 if(S.araba&&!S.ici)S.isik(S.araba.g,false);},200);
return S;})();
