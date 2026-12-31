// Stuttgart Open World — Sahne, renderer, ışıklar, arazi yüksekliği (hAt)
// Not: Dosyalar klasik <script> olarak sırayla yüklenir; üst seviye const/let'ler ortak (global) kapsamdadır.
// r128 hatası: instanceColor'ı olan ve olmayan InstancedMesh'ler aynı (gölge/derinlik) programı paylaşınca
// "isInterleavedBufferAttribute of null" ile render döngüsü çöküyor. Çözüm: her InstancedMesh'e beyaz instanceColor.
(function(){const _IM=THREE.InstancedMesh;
 class IM extends _IM{constructor(g,m,c){super(g,m,c);if(!this.instanceColor)this.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1,c)*3).fill(1),3);}}
 THREE.InstancedMesh=IM;})();
const M=window.MAP, [X0,X1,Y0,Y1]=M.bounds;
const stage=document.getElementById('stage');
const $=id=>document.getElementById(id);
const lbar=$('lbar');
function fail(msg){const e=$('err');e.style.display='block';e.textContent=msg;}
if(!window.THREE){fail('3D motoru yüklenemedi.');}
const W2T=(x,y,z)=>new THREE.Vector3(x,z||0,-y);
const TN=M.terrain,TX=TN.nx,TY=TN.ny;const TH=(()=>{const bin=atob(TN.cm),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);const a=new Int16Array(u.buffer),f=new Float32Array(a.length);for(let i=0;i<a.length;i++)f[i]=a[i]/100;return f;})();
// Çekirdek dışında (ext harita, src/engine/ext_world.js) yükseklik chunk arazisinden gelir; hiçbir zaman NaN dönmez.
function hAt(x,y){if(!(x>=X0&&x<=X1&&y>=Y0&&y<=Y1)&&typeof extH==='function')return extH(x,y);return hAtCore(x,y);}
function hAtCore(x,y){const fx=(x-X0)/(X1-X0)*(TX-1),fy=(Y1-y)/(Y1-Y0)*(TY-1);const i=Math.max(0,Math.min(TX-2,Math.floor(fx))),j=Math.max(0,Math.min(TY-2,Math.floor(fy)));const u=Math.max(0,Math.min(1,fx-i)),v=Math.max(0,Math.min(1,fy-j));
 const a=TH[j*TX+i],b=TH[j*TX+i+1],c=TH[(j+1)*TX+i],d=TH[(j+1)*TX+i+1];return a*(1-u)*(1-v)+b*u*(1-v)+c*(1-u)*v+d*u*v;}

/* ---------- ayarlar (arayüz ajanı menüye bağlar; değiştirince __applySettings() çağır) ----------
 ao:       ekran-uzayı ortam kapatma (yarım çözünürlük). aoAuto: ilk saniyelerde FPS düşükse kendiliğinden kapanır.
 shadows:  0 kapalı, 1 tek harita (yakın), 2 kademeli (yakın 2048 + uzak statik harita)
 ext:       genişletilmiş harita (src/engine/ext_world.js) 0 kapalı / 1 açık.  drawDist: ext görüş mesafesi (m, varsayılan 800).
 exposure: ton eşleme pozlaması.  fog: hava perspektifi (mesafe pusu). */
window.__settings=Object.assign({ao:true,aoAuto:true,shadows:2,exposure:1.0,fog:true,ext:1,drawDist:800},window.__settings||{});

const renderer=new THREE.WebGLRenderer({antialias:true});
renderer.setPixelRatio(Math.min(1.5,devicePixelRatio||1));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
renderer.outputEncoding=THREE.sRGBEncoding;
// Ton eşleme: ACES Filmic + hafif renk düzeltme (tek geçiş, malzeme shader'ının içinde; ek render hedefi yok)
renderer.toneMapping=THREE.CustomToneMapping;renderer.toneMappingExposure=__settings.exposure;
stage.prepend(renderer.domElement);

/* ---------- renk yönetimi ----------
 Projedeki tüm renkler (hex malzeme rengi, vertex/instance rengi) sRGB olarak yazılıyor ama r128 bunları
 lineer sayıyor → her şey soluk/yıkanmış görünüyordu. Burada shader'da sRGB→lineer çeviriyoruz.
 Dokular (encoding=sRGBEncoding) zaten doğru çevriliyor; beyaz (1,1,1) renk değişmez. */
{const C=THREE.ShaderChunk;
 const dec='diffuseColor.rgb=pow(max(diffuseColor.rgb,vec3(0.0)),vec3(2.2));\n';
 C.map_fragment=dec+C.map_fragment;C.map_particle_fragment=dec+C.map_particle_fragment;
 C.color_vertex=C.color_vertex+'\n#if defined( USE_COLOR_ALPHA )\n\tvColor.rgb=pow(max(vColor.rgb,vec3(0.0)),vec3(2.2));\n#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR )\n\tvColor=pow(max(vColor,vec3(0.0)),vec3(2.2));\n#endif\n';
 // ACES (r128 ile aynı eğri) + hafif kontrast/doygunluk. Kumtaşı/granit doğal kalsın diye küçük değerler.
 C.tonemapping_pars_fragment=C.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }',
 `vec3 CustomToneMapping( vec3 color ) {
	vec3 c = ACESFilmicToneMapping( color );
	float l = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) );
	c = max( mix( vec3( l ), c, 1.10 ), 0.0 );          // doygunluk +%10 (ACES parlakta biraz soldurur)
	c = c + 0.10 * ( c - c * c ) * ( 2.0 * c - 1.0 );   // yumuşak S eğrisi (lineerde hafif kontrast)
	return saturate( c );
}`);
}
const scene=new THREE.Scene();
// Gökyüzü kubbesi lighting.js'te; arka plan rengi yedek (ufuk rengi)
const SKY_HORIZON=new THREE.Color(0xc7d6e2),SKY_ZENITH=new THREE.Color(0x4a7fbd);
scene.background=SKY_HORIZON.clone();
scene.fog=new THREE.FogExp2(0xbccddb,0.0009);   // ~300 m'de %7, ~700 m'de %33 pus; renk ufukla uyumlu (çıktı uzayında karışır)
const camera=new THREE.PerspectiveCamera(50,16/9,0.5,2000);

/* ---------- ışıklar ----------
 Güneş yönü havadan fotoğrafın gölgeleriyle uyumlu (doğu-güneydoğu, ~31° yükseklik).
 Zemin fotoğrafı artık gölge taşımadığı için 3D gölgeler tek gölge kaynağı.
 Gölgedeki yüzeyler yalnızca gökyüzü dolgusunu alır → gölgeler doğal olarak mavimsi (saf siyah değil). */
const SUN_DIR=new THREE.Vector3(0.84,0.52,0.24).normalize();
const hemi=new THREE.HemisphereLight(0xa8c4e2,0x8f7d66,0.34);   // gök: soğuk mavi; zemin sekmesi: sıcak kumtaşı/taş
scene.add(hemi);
const sun=new THREE.DirectionalLight(0xffe7cc,1.25);            // güçlü, sıcak öğleden sonra güneşi
sun.castShadow=true;sun.shadow.mapSize.set(TEL.on?1024:2048,TEL.on?1024:2048);
{const SC=sun.shadow.camera;SC.left=-40;SC.right=40;SC.top=40;SC.bottom=-40;SC.near=1;SC.far=420;}
sun.shadow.bias=-0.00012;sun.shadow.normalBias=0.035;
scene.add(sun);scene.add(sun.target);
// Uzak kademe: yoğunluğu 0, yalnızca gölge haritası için (lighting.js shader'da yakın/uzak seçer). Statik, nadiren güncellenir.
const sunFar=new THREE.DirectionalLight(0x000000,0);
sunFar.castShadow=true;sunFar.shadow.mapSize.set(TEL.on?1024:2048,TEL.on?1024:2048);sunFar.shadow.autoUpdate=false;
{const SC=sunFar.shadow.camera;SC.left=-230;SC.right=230;SC.top=230;SC.bottom=-230;SC.near=1;SC.far=900;}
sunFar.shadow.bias=-0.0002;sunFar.shadow.normalBias=0.15;
scene.add(sunFar);scene.add(sunFar.target);
