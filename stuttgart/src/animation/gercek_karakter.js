// Stuttgart Open World — gerçek dokulu, iskeletli karakterler (Microsoft Rocketbox, MIT; bkz. assets/characters/)
// Yükleme sırası: lib/GLTFLoader.js ve cutscene.js'ten SONRA, main.js'ten ÖNCE.
// Kenan: oyunda hazır hareket kayıtları (idle/walk/run) oynar; ara sahnede eski prosedürel iskeletin pozu buna aktarılır.
// Model yüklenemezse eski karakter görünür kalır (?eskikarakter=1 ile de açılır).
const GERCEK=(function(){
 const api={hero:null,efe:null,ready:false};
 if(!THREE.GLTFLoader||/[?&]eskikarakter/.test(location.search))return api;
 const ld=new THREE.GLTFLoader(),V=()=>new THREE.Vector3(),Q=()=>new THREE.Quaternion();
 const MAP=[['Hips','Pelvis'],['Spine','Spine'],['Chest','Spine2'],['Neck','Neck'],['Head','Head']];
 for(const [S,k] of [['Left','L'],['Right','R']])MAP.push([S+'Shoulder',k+' Clavicle'],[S+'UpperArm',k+' UpperArm','LowerArm'],[S+'LowerArm',k+' Forearm','Hand'],[S+'Hand',k+' Hand'],
  [S+'UpperLeg',k+' Thigh','LowerLeg'],[S+'LowerLeg',k+' Calf','Foot'],[S+'Foot',k+' Foot']);
 function load(url){return new Promise((ok,no)=>ld.load(url,ok,undefined,no));}
 function prep(g){const model=g.scene,B={},meshes=[];
  model.traverse(o=>{if(o.isBone||/^Bip01/.test(o.name))B[o.name.replace(/^Bip01_?/,'').replace(/_/g,' ')]=o;
   if(o.isMesh){meshes.push(o);o.frustumCulled=false;o.castShadow=o.receiveShadow=true;o.userData.noAO=true;const m=o.material;if(TEL.on&&m.map)TEL.kucult(m.map,512);if(/head/.test(m.name))m.color.setRGB(1.06,1.17,1.23);else if(/body/.test(m.name))m.color.setRGB(1.4,1.48,1.55);   // oyunun tonlaması dokuları koyu/kızıl gösteriyor: telafi
     if(m.transparent){m.transparent=false;m.alphaTest=0.4;m.depthWrite=true;}}});
  const mix=new THREE.AnimationMixer(model),act={};for(const c of g.animations){const a=mix.clipAction(c);a.play();a.setEffectiveWeight(c.name==='idle'?1:0);act[c.name]=a;}
  const spd={walk:1.402,run:3.075};   // kayıtların gerçek yer hızı (m/s, rocketbox_glb.py HIZ çıktısı): ayak kayması olmasın
  mix.setTime(0);for(const k in act)act[k].setEffectiveWeight(k==='idle'?1:0);
  return {model,B,meshes,mix,act,spd};}
 // oyun hızına göre idle/walk/run karışımı
 function locomotion(M,dt,v){M.v=(M.v||0)+(v-(M.v||0))*Math.min(1,dt*7);const s=M.v,mv=Math.min(1,s/0.5),r=M.act.run?Math.min(1,Math.max(0,(s-2.2)/1.4)):0;
  M.act.idle.setEffectiveWeight(1-mv);M.act.walk.setEffectiveWeight(mv*(1-r));if(M.act.run)M.act.run.setEffectiveWeight(mv*r);
  // adımlar aynı fazda kalsın diye iki kayıt da ortak döngü hızıyla akar
  const dw=M.act.walk.getClip().duration,dr=M.act.run?M.act.run.getClip().duration:1,cw=s/(M.spd.walk*dw),cr=s/((M.spd.run||3)*dr),c=cw*(1-r)+cr*r;
  M.act.walk.setEffectiveTimeScale(Math.min(3,c*dw));if(M.act.run)M.act.run.setEffectiveTimeScale(Math.min(3,c*dr));M.mix.update(dt);}

 api.yukle=url=>load(url).then(prep);api.yuru=locomotion;   // çok oyunculu: src/game/multiplayer.js

 /* ---------- Kenan ---------- */
 load('assets/characters/kenan.glb').then(g=>{
  const M=prep(g),old=heroChar,inner=old.mesh.parent;M.model.name='kenan_gercek';
  // aktarma kalibrasyonu: iki iskeletin bind pozu, uzuv yönleri eşitlenerek
  const NP={},NQ={};for(const m of M.meshes)if(m.skeleton)m.skeleton.bones.forEach((b,i)=>{const w=m.skeleton.boneInverses[i].clone().invert(),p=V(),q=Q(),sc=V();w.decompose(p,q,sc);const k=Object.keys(M.B).find(k=>M.B[k]===b);if(k){NP[k]=p;NQ[k]=q;}});
  const BP={};{const seen={};old.mesh.skeleton.bones.forEach((b,i)=>{const m=old.mesh.skeleton.boneInverses[i].clone().invert();BP[b.name]=V().setFromMatrixPosition(m);});}
  const CH={'L UpperArm':'L Forearm','L Forearm':'L Hand','R UpperArm':'R Forearm','R Forearm':'R Hand','L Thigh':'L Calf','L Calf':'L Foot','R Thigh':'R Calf','R Calf':'R Foot'};
  const cal=[];for(const [a,b,c] of MAP){const nb=M.B[b],ob=old.bones[a];if(!nb||!ob||!NQ[b])continue;const q=NQ[b],S=a.startsWith('Left')?'Left':'Right';let al=Q();
   const od=c?BP[S+c].clone().sub(BP[a]).normalize():null;
   if(od){const nd=NP[CH[b]].clone().sub(NP[b]).normalize();al.setFromUnitVectors(nd,od);}
   else if(/Hand$/.test(a)){al=cal[cal.length-1].al.clone();}
   cal.push({ob,nb,al,rest:al.clone().multiply(q)});}
  const pelRest=NP.Pelvis.clone(),hipRest=BP.Hips.clone();
  inner.add(M.model);old.mesh.material.visible=false;   // eski gövde gizli; kemikler ve eldeki eşyalar çalışmaya devam eder
  const rq=Q(),oq=Q(),pq=Q(),v=V(),w=V();let was=false;
  function retarget(){M.model.updateWorldMatrix(true,true);inner.getWorldQuaternion(rq).invert();
   // kalça konumu
   old.bones.Hips.getWorldPosition(v);inner.worldToLocal(v);v.sub(hipRest).add(pelRest);inner.localToWorld(v);const pp=M.B.Pelvis.parent;pp.worldToLocal(v);M.B.Pelvis.position.copy(v);M.B.Pelvis.updateWorldMatrix(false,false);
   for(const c of cal){c.ob.getWorldQuaternion(oq).premultiply(rq);   // eski kemiğin kök uzayındaki dönüşü (bind = birim)
    oq.multiply(c.rest);inner.getWorldQuaternion(pq);oq.premultiply(pq);c.nb.parent.updateWorldMatrix(true,false);c.nb.parent.getWorldQuaternion(pq).invert();c.nb.quaternion.copy(oq.premultiply(pq));c.nb.updateWorldMatrix(false,false);}
   M.model.updateMatrixWorld(true);}
  let lt=performance.now(),fr=-1;const prev=scene.onBeforeRender;
  scene.onBeforeRender=function(r,s,cam){if(prev)prev.apply(this,arguments);if(!(cam&&cam.isPerspectiveCamera))return;const n=performance.now(),dt=Math.min(0.1,(n-lt)/1000);if(dt<0.002)return;lt=n;
   const cs=typeof CUTSCENE!=='undefined'&&CUTSCENE.active;
   if(cs)retarget();else{if(was){M.mix.stopAllAction();for(const k in M.act){M.act[k].reset().play();M.act[k].setEffectiveWeight(k==='idle'?1:0);}}locomotion(M,dt,Math.abs(P.spd||0));M.model.updateMatrixWorld(true);}
   was=cs;const ro=old.mesh.renderOrder;for(const m of M.meshes)m.renderOrder=ro;};
  api.hero=M;api.ready=true;
 }).catch(e=>console.warn('Kenan modeli yüklenemedi, eski karakter kullanılıyor:',e&&e.message||e));

 /* ---------- Efe Dayı (GEÇİCİ: tanıtım için Jubiläumssäule'nin yanında; hikâyedeki yeri senaryoya göre) ---------- */
 load('assets/characters/efe.glb').then(g=>{const M=prep(g),x=-92,y=91,root=new THREE.Group();root.name='efe_dayi';root.add(M.model);
  root.position.set(x,(typeof groundH==='function'?groundH(x,y):hAt(x,y)),-y);root.rotation.y=Math.atan2(-104-x,-(92-y));
  const wood=new THREE.MeshStandardMaterial({color:0x4a2415,roughness:.35}),brass=new THREE.MeshStandardMaterial({color:0xa8844a,roughness:.35,metalness:.5}),amber=new THREE.MeshStandardMaterial({color:0xb4541a,roughness:.25});
  const cane=new THREE.Group(),sh=new THREE.Mesh(new THREE.CylinderGeometry(.011,.008,1,8),wood),hd=new THREE.Mesh(new THREE.CylinderGeometry(.013,.015,.12,10),wood),cl=new THREE.Mesh(new THREE.CylinderGeometry(.0135,.0135,.03,10),brass);
  hd.rotation.x=Math.PI/2;cane.add(sh,hd,cl);root.add(cane);
  const tes=new THREE.Group(),bg=new THREE.SphereGeometry(.0075,7,5);for(let i=0;i<21;i++){const a=i/21*Math.PI*2,b=new THREE.Mesh(bg,amber);b.position.set(0,-.075-.075*Math.cos(a),.03*Math.sin(a)*(1+.25*Math.cos(a)));tes.add(b);}
  const ts=new THREE.Mesh(new THREE.CylinderGeometry(.002,.006,.05,6),brass);ts.position.y=-.18;tes.add(ts);root.add(tes);
  root.traverse(o=>{if(o.isMesh)o.castShadow=true;});scene.add(root);
  const h=V(),f=V();let lt=performance.now();const prev=scene.onBeforeRender;
  scene.onBeforeRender=function(r,s,cam){if(prev)prev.apply(this,arguments);if(!(cam&&cam.isPerspectiveCamera))return;const n=performance.now(),dt=Math.min(.1,(n-lt)/1000);if(dt<.002)return;lt=n;
   const cs=typeof CUTSCENE!=='undefined'&&CUTSCENE.active,d=Math.hypot(cam.position.x-root.position.x,cam.position.z-root.position.z);root.visible=!cs&&d<120;if(!root.visible)return;M.mix.update(dt);
   root.updateMatrixWorld(true);const F=k=>root.worldToLocal((M.B[k]||M.B['R Hand']).getWorldPosition(V()));
   h.copy(F('R Finger2'));const H=h.y+.015;cane.position.set(h.x,0,h.z);sh.scale.y=H;sh.position.y=H/2;hd.position.set(0,H,.0);cl.position.y=H-.03;
   f.copy(F('L Finger2'));tes.position.set(f.x,f.y-.02,f.z);cane.updateMatrixWorld(true);tes.updateMatrixWorld(true);};
  api.efe=Object.assign(M,{root});}).catch(e=>console.warn('Efe modeli yüklenemedi:',e&&e.message||e));
 return api;
})();
