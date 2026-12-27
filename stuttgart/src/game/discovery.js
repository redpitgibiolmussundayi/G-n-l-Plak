// Stuttgart Open World — Keşif noktaları ve bölgeler
// Not: Dosyalar klasik <script> olarak sırayla yüklenir; üst seviye const/let'ler ortak (global) kapsamdadır.
/* ---------- discovery ---------- */
const SPOTS=[
 {id:'saule',p:[M.landmarks.column[0]+7.5,M.landmarks.column[1]-3],name:'Jubiläumssäule',txt:'1841–1846, Kral Wilhelm I.\'in 25. hükümdarlık yılı için dikildi. Tepesinde Concordia heykeli var.'},
 {id:'koenigsbau',p:[-156,128],name:'Königsbau',txt:'1856–1860 arasında yapıldı. Sütunlu cephesiyle Schlossplatz\'ın batı duvarı.'},
 {id:'schloss',p:[14,42],name:'Neues Schloss',txt:'1746\'da başlandı, 1807\'de bitti. Württemberg krallarının barok sarayı; önündeki avlu Ehrenhof.'}];
for(const s of SPOTS){let k=0;while(inBld(s.p[0],s.p[1])&&k<40){s.p[0]+=1.5;k++;}}
const ZONES=[{p:[30,40],r:72,n:'Neues Schloss',s:'Barok saray ve Ehrenhof.'},{p:[-72,-100],r:48,n:'Altes Schloss',s:'Şehrin en eski kalesi.'},{p:[-5,-140],r:42,n:'Karlsplatz',s:'Ağaçlı meydan, hafta sonları bit pazarı.'},{p:[-255,55],r:35,n:'Kleiner Schlossplatz',s:'Kunstmuseum\'un cam küpü.'},{p:[-215,150],r:40,n:'Königstraße',s:'Stuttgart\'ın alışveriş caddesi.'},{p:[-95,85],r:105,n:'Schlossplatz',s:'Stuttgart\'ın tam kalbi.'},{p:[190,80],r:140,n:'Oberer Schlossgarten',s:'Landtag ve Staatstheater\'ın parkı.'}];
const markers=SPOTS.map(s=>{const g=new THREE.Group();const d=new THREE.Mesh(new THREE.OctahedronGeometry(0.7),new THREE.MeshStandardMaterial({color:0xe9a35a,emissive:0x7a4a10,roughness:.4}));d.position.y=2.6;g.add(d);
 const beam=new THREE.Mesh(new THREE.CylinderGeometry(0.06,0.06,2,6),new THREE.MeshBasicMaterial({color:0xe9a35a,transparent:true,opacity:.6}));beam.position.y=1;g.add(beam);g.position.set(s.p[0],hAt(s.p[0],s.p[1]),-s.p[1]);scene.add(g);return {g,d,s};});
let found=[];try{found=JSON.parse(localStorage.getItem('sow3d_found')||'[]');}catch(e){}
function updBars(){$('bars').innerHTML=SPOTS.map(s=>`<span class="${found.includes(s.id)?'on':''}"></span>`).join('');$('cnt').textContent=found.length+' / '+SPOTS.length;for(const m of markers)m.g.visible=!found.includes(m.s.id);}
let tt=0;function toast(a,b){$('tt').textContent=a;$('ts').textContent=b;$('toast').classList.add('show');clearTimeout(tt);tt=setTimeout(()=>$('toast').classList.remove('show'),4500);}
