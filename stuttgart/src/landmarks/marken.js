/* Oyunun kendi markaları (data/marken.json). Karides – Güler AG: Eren'in seçtiği amblem, Hbf kulesinin tepesinde döner.
   Amblem resmin dış çizgisinden 3D'ye çekildi (tools gerekmez, konturlar JSON'da). ANNAHME: çap 10 m, tur 14 s. */
(function(){
'use strict';
const D2=10,Z=[47.2,-51,52.4];   // kule ortası (hbf u,w) ve üst kot
let G=null,M=[];
function bau(K){
 const t=new THREE.TextureLoader().load(K.bild);t.encoding=THREE.sRGBEncoding;t.anisotropy=8;
 const nt=new THREE.TextureLoader().load(K.bild.replace('.jpg','_nacht.jpg'));nt.encoding=THREE.sRGBEncoding;nt.anisotropy=8;
 const R=D2/2,shapes=K.form.map(f=>{const s=new THREE.Shape(f.p.map(p=>new THREE.Vector2(p[0]*R,p[1]*R)));s.holes=f.h.map(h=>new THREE.Path(h.map(p=>new THREE.Vector2(p[0]*R,p[1]*R))));return s;});
 const g=new THREE.ExtrudeBufferGeometry(shapes,{depth:.42,bevelEnabled:true,bevelThickness:.09,bevelSize:.05,bevelSegments:1,curveSegments:1});g.translate(0,0,-.21);
 const p=g.attributes.position,u=g.attributes.uv,[a,b,c,d]=K.uv;for(let i=0;i<p.count;i++)u.setXY(i,a+p.getX(i)/R*c,b+p.getY(i)/R*d);
 const face=new THREE.MeshPhongMaterial({color:0xa4a9af,map:t,emissiveMap:nt,emissive:0xffffff,emissiveIntensity:.08,specular:0xaab2ba,shininess:60}),side=new THREE.MeshPhongMaterial({color:0x7e868d,emissive:0x8d969e,emissiveIntensity:.05,specular:0xd5dce2,shininess:80});
 M=[face,side];G=new THREE.Group();G.name='marke-karides';const m=new THREE.Mesh(g,[face,side]);G.add(m);
 const q=hbfToWorld(Z[0],Z[1]),z=Z[2];G.position.set(q[0],z+2.3+R,-q[1]);
 const pole=new THREE.Mesh(new THREE.CylinderBufferGeometry(.16,.26,2.6,10),new THREE.MeshPhongMaterial({color:0x6d757c,specular:0x99a1a8,shininess:50}));pole.position.set(q[0],z+1.3,-q[1]);
 const P=new THREE.Group();P.name='marke-karides-mast';P.add(pole);scene.add(P);scene.add(G);window.MARKE_KARIDES=G;
}
// Torsche – Allah Korusun: Pragsattel'deki 90 m'lik kulenin (Siemensstraße 6; LoD2 89,6 m, çatı +146,0) tepesinde iki yüzlü ışıklı yazı. ANNAHME: genişlik, yön
let TM=null,TG=null;
function torsche(K){
 const lad=u=>{const t=new THREE.TextureLoader().load(u);t.encoding=THREE.sRGBEncoding;t.anisotropy=8;return t;},R=8.5,q=[-61.3,3688.5],z=146+11.4,[a,b,c,d]=K.uv;
 const g=new THREE.ExtrudeBufferGeometry(K.form.map(f=>{const s=new THREE.Shape(f.p.map(p=>new THREE.Vector2(p[0]*R,p[1]*R)));s.holes=f.h.map(h=>new THREE.Path(h.map(p=>new THREE.Vector2(p[0]*R,p[1]*R))));return s;}),{depth:.35,bevelEnabled:false,curveSegments:1});
 const p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,a+p.getX(i)/R*c,b+p.getY(i)/R*d);
 TM=[new THREE.MeshPhongMaterial({color:0xd0d0d0,map:lad(K.bild),emissiveMap:lad(K.bild.replace('.jpg','_nacht.jpg')),emissive:0xffffff,emissiveIntensity:.1,specular:0x8a7a6c,shininess:50}),new THREE.MeshPhongMaterial({color:0x4a3526,emissive:0xffa050,emissiveIntensity:0,specular:0x777777})];
 TG=new THREE.Group();TG.name='marke-torsche';const m=new THREE.Mesh(g,TM);TG.add(m);const m2=new THREE.Mesh(g,TM);m2.rotation.y=Math.PI;m2.position.z=-.5;TG.add(m2);TG.userData.v=m;TG.userData.r=m2;
 // taşıyıcı: yatay raylar, dikmeler, arka payandalar (tek mesh)
 const S=[],stab=(A,B,r)=>{const v=new THREE.Vector3().subVectors(B,A),k=new THREE.BoxBufferGeometry(r,v.length(),r);k.applyMatrix4(new THREE.Matrix4().compose(A.clone().add(B).multiplyScalar(.5),new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),v.clone().normalize()),new THREE.Vector3(1,1,1)));S.push(k);},V=(x,y,w)=>new THREE.Vector3(x,y,w);
 for(const y of [-5.9,-4.6,-2.4,0,2.4])stab(V(y>0?-5:-8,y,-.12),V(8,y,-.12),.1);for(let x=-7.5;x<8;x+=3){stab(V(x,-7.8,-.25),V(x,x<-5?.6:2.6,-.25),.14);stab(V(x,-7.8,-3),V(x,-.5,-.3),.1);}
 const P=[],N=[];for(const k of S){const n=k.toNonIndexed();P.push(...n.attributes.position.array);N.push(...n.attributes.normal.array);}const f=new THREE.BufferGeometry();f.setAttribute('position',new THREE.Float32BufferAttribute(P,3));f.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));TG.add(new THREE.Mesh(f,new THREE.MeshLambertMaterial({color:0x5a6066})));
 TG.position.set(q[0],z,-q[1]);TG.rotation.y=Math.PI/2;TG.scale.setScalar(1.65);TG.updateMatrixWorld(true);scene.add(TG);window.MARKE_TORSCHE=TG;}   // çatı sırtı boyunca: doğu yüzü Heilbronner Straße, batı yüzü Feuerbach
fetch('data/marken.json').then(r=>r.json()).then(J=>{window.MARKEN=J;const s=setInterval(()=>{if(typeof hbfToWorld==='undefined'||typeof scene==='undefined')return;clearInterval(s);try{bau(J.karides);torsche(J.torsche);}catch(e){console.error('Marka',e);}},400);}).catch(e=>console.error('marken.json',e));
const prev=scene.onBeforeRender;scene.onBeforeRender=function(r,s,cam){if(prev)prev.apply(this,arguments);if(cam!==camera)return;
 const n=(typeof NIGHT!=='undefined'&&NIGHT.U&&NIGHT.U.uNight)?NIGHT.U.uNight.value:0;
 if(TG){const o=camera.position.x>TG.position.x;TG.userData.v.visible=o;TG.userData.r.visible=!o;TM[0].emissiveIntensity=.3+.85*n;TM[1].emissiveIntensity=.35*n;}   // yalnız bakılan yüz çizilir, arkadaki yazıyı bozmaz
 if(!G)return;const d=Math.hypot(camera.position.x-G.position.x,camera.position.z-G.position.z);G.visible=d<2600;if(!G.visible)return;
 G.rotation.y=performance.now()/14000*Math.PI*2;G.updateMatrixWorld(true);M[0].emissiveIntensity=.08+1.25*n;M[1].emissiveIntensity=.04+.14*n;};
})();
