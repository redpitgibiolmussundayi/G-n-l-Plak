// Stuttgart Open World — Karakter modeli
// Not: Dosyalar klasik <script> olarak sırayla yüklenir; üst seviye const/let'ler ortak (global) kapsamdadır.
/* ---------- player ---------- */
const P={x:-128,y:90,a:-Math.PI/2.2,ph:0,spd:0};
// Görsel model: iskeletli prosedürel karakter (src/animation/character.js, bu dosyadan ÖNCE yüklenir)
const heroChar=createCharacter(CHARACTER_PRESETS.kenan);
const hero=heroChar.object3D;
heroChar.autoUpdate(scene,()=>({speed:P.spd,running:typeof keys!=='undefined'&&!!(keys.ShiftLeft||keys.ShiftRight)}));
// Uyumluluk: main.js eski kutu-adam uzuvlarını döndürüyor; artık görünmez boş objeler (motor main.js'ten kaldırınca silinebilir)
const legL=new THREE.Object3D(),legR=new THREE.Object3D(),armL=new THREE.Object3D(),armR=new THREE.Object3D(),torso=new THREE.Object3D();
const ring=new THREE.Mesh(new THREE.RingGeometry(0.55,0.68,32),new THREE.MeshBasicMaterial({color:0xd9ef8c,transparent:true,opacity:.75}));ring.rotation.x=-Math.PI/2;ring.position.y=0.04;hero.add(ring);
scene.add(hero);
