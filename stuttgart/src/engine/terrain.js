// Stuttgart Open World — DGM1 arazisi + DOP20 zemin
// Not: Dosyalar klasik <script> olarak sırayla yüklenir; üst seviye const/let'ler ortak (global) kapsamdadır.
/* ---------- ground ---------- */
const groundMat=new THREE.MeshLambertMaterial({color:0xffffff});applyGroundDetail(groundMat);if(window.YOLLAR&&YOLLAR.on)YOLLAR.patchCore(groundMat);
const tg=new THREE.PlaneGeometry(GW,GH,TX-1,TY-1);{const pa=tg.attributes.position;for(let i=0;i<pa.count;i++)pa.setZ(i,TH[i]);tg.computeVertexNormals();}
const ground=new THREE.Mesh(tg,groundMat);ground.rotation.x=-Math.PI/2;ground.position.set((X0+X1)/2,0,-(Y0+Y1)/2);ground.receiveShadow=true;ground.renderOrder=0.5;scene.add(ground);
// tünel ağzı ve rampalar: bu hücreler 1 m ızgarayla ayrı örülür, ağız açılır (src/engine/yol_zemin.js)
if(window.YOL_ZEMIN&&window.TUNEL_EK){const y=YOL_ZEMIN.yama([X0,X1,Y0,Y1],1,(X1-X0)/(TX-1),TH,TX);if(y){ground.userData.delik=y.at;const ix=tg.index.array,o=[];for(let q=0;q<ix.length;q+=6)if(!y.at.has(q/6))for(let k=0;k<6;k++)o.push(ix[q+k]);tg.setIndex(new THREE.BufferAttribute(new Uint32Array(o),1));
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(y.P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(y.N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(y.U,2));g.setIndex(y.I);const m=new THREE.Mesh(g,groundMat);m.receiveShadow=true;m.renderOrder=.5;m.name='zeminyama';scene.add(m);}}
   // 0.5: diğer opak objelerden sonra (örtülen pikseller pahalı zemin shader'ını çalıştırmaz), stencil maskelerinden (1–3) önce
const outer=new THREE.Mesh(new THREE.PlaneGeometry(4000,4000),new THREE.MeshStandardMaterial({color:0x8e8b7f,roughness:1}));outer.rotation.x=-Math.PI/2;outer.position.y=-7.5;outer.renderOrder=0.6;scene.add(outer);
