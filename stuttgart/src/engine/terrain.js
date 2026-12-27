// Stuttgart Open World — DGM1 arazisi + DOP20 zemin
// Not: Dosyalar klasik <script> olarak sırayla yüklenir; üst seviye const/let'ler ortak (global) kapsamdadır.
/* ---------- ground ---------- */
const groundMat=new THREE.MeshLambertMaterial({color:0xffffff});applyGroundDetail(groundMat);if(window.YOLLAR&&YOLLAR.on)YOLLAR.patchCore(groundMat);
const tg=new THREE.PlaneGeometry(GW,GH,TX-1,TY-1);{const pa=tg.attributes.position;for(let i=0;i<pa.count;i++)pa.setZ(i,TH[i]);tg.computeVertexNormals();}
const ground=new THREE.Mesh(tg,groundMat);ground.rotation.x=-Math.PI/2;ground.position.set((X0+X1)/2,0,-(Y0+Y1)/2);ground.receiveShadow=true;ground.renderOrder=0.5;scene.add(ground);   // 0.5: diğer opak objelerden sonra (örtülen pikseller pahalı zemin shader'ını çalıştırmaz), stencil maskelerinden (1–3) önce
const outer=new THREE.Mesh(new THREE.PlaneGeometry(4000,4000),new THREE.MeshStandardMaterial({color:0x8e8b7f,roughness:1}));outer.rotation.x=-Math.PI/2;outer.position.y=-7.5;outer.renderOrder=0.6;scene.add(outer);
