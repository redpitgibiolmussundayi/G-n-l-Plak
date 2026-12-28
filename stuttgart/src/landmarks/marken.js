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
fetch('data/marken.json').then(r=>r.json()).then(J=>{window.MARKEN=J;const s=setInterval(()=>{if(typeof HBF==='undefined'||!HBF.ready||typeof scene==='undefined')return;clearInterval(s);try{bau(J.karides);}catch(e){console.error('Marka',e);}},400);}).catch(e=>console.error('marken.json',e));
const prev=scene.onBeforeRender;scene.onBeforeRender=function(r,s,cam){if(prev)prev.apply(this,arguments);if(!G||cam!==camera)return;
 const d=Math.hypot(camera.position.x-G.position.x,camera.position.z-G.position.z);G.visible=d<2600;if(!G.visible)return;
 G.rotation.y=performance.now()/14000*Math.PI*2;G.updateMatrixWorld(true);
 const n=(typeof NIGHT!=='undefined'&&NIGHT.U&&NIGHT.U.uNight)?NIGHT.U.uNight.value:0;M[0].emissiveIntensity=.08+1.25*n;M[1].emissiveIntensity=.04+.14*n;};
})();
