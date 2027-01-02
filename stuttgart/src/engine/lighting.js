// Stuttgart Open World — Gökyüzü kubbesi, kademeli güneş gölgesi (yakın + uzak), ayar uygulama
// Not: Dosyalar klasik <script> olarak sırayla yüklenir; üst seviye const/let'ler ortak (global) kapsamdadır.
// core.js'ten sonra yüklenir (renderer, scene, camera, sun, sunFar, SUN_DIR, SKY_* orada).

/* ---------- kademeli gölge: shader yaması (r128'e özgü chunk metinleri) ----------
 İki gölge haritası var: [0] yakın (sun, oyuncu çevresi, her kare), [1] uzak (sunFar, statik, nadiren).
 Yakın haritanın içinde yakın, kenarına doğru uzağa yumuşak geçiş; uzağın kenarında gölge söner. */
{const C=THREE.ShaderChunk;
 const csm=`
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS == 2
float csmShadow() {
	vec3 p0 = vDirectionalShadowCoord[ 0 ].xyz / vDirectionalShadowCoord[ 0 ].w;
	vec3 p1 = vDirectionalShadowCoord[ 1 ].xyz / vDirectionalShadowCoord[ 1 ].w;
	float e0 = min( min( p0.x, 1.0 - p0.x ), min( p0.y, 1.0 - p0.y ) );
	float e1 = min( min( p1.x, 1.0 - p1.x ), min( p1.y, 1.0 - p1.y ) );
	float wN = smoothstep( 0.0, 0.07, e0 );
	float sF = 1.0, sN = 1.0;
	if ( wN < 1.0 && e1 > 0.0 ) {
		sF = getShadow( directionalShadowMap[ 1 ], directionalLightShadows[ 1 ].shadowMapSize, directionalLightShadows[ 1 ].shadowBias, directionalLightShadows[ 1 ].shadowRadius, vDirectionalShadowCoord[ 1 ] );
		sF = mix( 1.0, sF, smoothstep( 0.0, 0.1, e1 ) );
	}
	if ( wN > 0.0 ) {
		sN = getShadow( directionalShadowMap[ 0 ], directionalLightShadows[ 0 ].shadowMapSize, directionalLightShadows[ 0 ].shadowBias, directionalLightShadows[ 0 ].shadowRadius, vDirectionalShadowCoord[ 0 ] );
	}
	return mix( sF, sN, wN );
}
#endif
`;
 C.shadowmap_pars_fragment+=csm;
 const stdLine='directLight.color *= all( bvec2( directLight.visible, receiveShadow ) ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;';
 const lamLine='shadow *= receiveShadow ? getShadow( directionalShadowMap[ i ], directionalLight.shadowMapSize, directionalLight.shadowBias, directionalLight.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;';
 if(C.lights_fragment_begin.includes(stdLine)&&C.shadowmask_pars_fragment.includes(lamLine)){
  C.lights_fragment_begin=C.lights_fragment_begin.replace(stdLine,
   '\n#if NUM_DIR_LIGHT_SHADOWS == 2\n#if UNROLLED_LOOP_INDEX == 0\ndirectLight.color *= all( bvec2( directLight.visible, receiveShadow ) ) ? csmShadow() : 1.0;\n#endif\n#else\n'+stdLine+'\n#endif\n');
  C.shadowmask_pars_fragment=C.shadowmask_pars_fragment.replace(lamLine,
   '\n#if NUM_DIR_LIGHT_SHADOWS == 2\n#if UNROLLED_LOOP_INDEX == 0\nshadow *= receiveShadow ? csmShadow() : 1.0;\n#endif\n#else\n'+lamLine+'\n#endif\n');
 // Gücü sıfır ışıklar (gündüz ay, uzak gölge ışığı, sönük lambalar; gece güneş) piksel başına BRDF hesabına girmez.
  {const re='RE_Direct( directLight, geometry, material, reflectedLight );';C.lights_fragment_begin=C.lights_fragment_begin.split(re).join('if ( any( greaterThan( directLight.color, vec3( 0.0 ) ) ) ) { '+re+' }');}
 }else{console.warn('Kademeli gölge yaması uygulanamadı (three.js sürümü?) — tek harita kullanılıyor.');__settings.shadows=Math.min(1,__settings.shadows);}
}

/* ---------- gökyüzü kubbesi ----------
 Ufukta açık puslu mavi, tepede doygun mavi, güneş çevresinde hafif parlama. Çıktı doğrudan ekran (sRGB) uzayında;
 sis rengi ufuk rengine yakın → uzak binalar gökyüzüne doğru mavimsi solar. */
// Gün saati (daynight.js) uniform'ları günceller: uGlow = güneş tarafı ufuk rengi (gün batımı turuncusu),
// uBelt = karşı taraf (Venüs kuşağı pembesi), uSunK = güneş diski/parlaması görünürlüğü, uStars, uCity = ufuk şehir halesi, uCloud = yağmur bulutu.
const skyMat=new THREE.ShaderMaterial({
 uniforms:{uZen:{value:SKY_ZENITH},uHor:{value:SKY_HORIZON},uSun:{value:SUN_DIR.clone()},uGlow:{value:new THREE.Color(0xe6e2d6)},uBelt:{value:new THREE.Color(0xc7d6e2)},
  uSunK:{value:1},uStars:{value:0},uCity:{value:new THREE.Color(0x000000)},uCloud:{value:0}},
 vertexShader:'varying vec3 vDir;void main(){vDir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
 fragmentShader:`uniform vec3 uZen,uHor,uSun,uGlow,uBelt,uCity;uniform float uSunK,uStars,uCloud;varying vec3 vDir;
float skH(vec3 p){p=fract(p*vec3(0.1031,0.1030,0.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float skN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(skH(vec3(i,1.)),skH(vec3(i+vec2(1,0),1.)),f.x),mix(skH(vec3(i+vec2(0,1),1.)),skH(vec3(i+vec2(1,1),1.)),f.x),f.y);}
void main(){vec3 d=normalize(vDir);float h=d.y;
 vec2 dh=normalize(d.xz+1e-5),sh=normalize(uSun.xz+1e-5);
 float az=dot(dh,sh)*0.5+0.5;                                  // 1 = güneş yönü, 0 = karşı
 float lowH=1.0-smoothstep(0.0,0.55,max(h,0.0));
 vec3 hor=mix(uBelt,uHor,smoothstep(0.0,0.5,az));
 hor=mix(hor,uGlow,pow(az,3.0)*pow(lowH,1.6));
 vec3 col=mix(hor,uZen,pow(clamp(h,0.0,1.0),0.5));
 col=mix(col,hor*0.93,clamp(-h*6.0,0.0,1.0));
 col+=uCity*exp(-max(h,0.0)*9.0)*(1.0-clamp(-h*4.0,0.0,1.0));  // şehir ışığı halesi
 float sd=max(dot(d,uSun),0.0);
 col+=uGlow*uSunK*(0.10*pow(sd,8.0)+0.22*pow(sd,90.0));
 col=mix(col,vec3(1.0,0.98,0.93),uSunK*(1.0-uCloud)*smoothstep(0.99955,0.99975,sd)*step(0.0,h));
 if(uStars>0.001&&h>0.04){vec3 c=floor(d*260.0);float r=skH(c);
  float s=smoothstep(0.9965,1.0,r)*smoothstep(0.04,0.3,h)*(0.6+0.4*sin(r*800.0));
  vec3 q=fract(d*260.0)-0.5;s*=smoothstep(0.35,0.0,length(q));col+=vec3(0.85,0.9,1.0)*s*uStars;}
 if(uCloud>0.001&&h>-0.02){vec2 p=d.xz/(h+0.12)*1.6;float n=skN(p)*0.6+skN(p*2.7+3.1)*0.3+skN(p*6.1)*0.1;
  col=mix(col,col*mix(0.72,1.12,n),uCloud*smoothstep(-0.02,0.12,h));}
 gl_FragColor=vec4(col,1.0);}`,
 side:THREE.BackSide,depthTest:false,depthWrite:false,fog:false});
const skyDome=new THREE.Mesh(new THREE.SphereGeometry(50,32,16),skyMat);
skyDome.frustumCulled=false;skyDome.renderOrder=-1000;skyDome.userData.noAO=true;scene.add(skyDome);

/* ---------- güneş/gölge kamerası takibi ---------- */
const _sR=new THREE.Vector3().crossVectors(new THREE.Vector3(0,1,0),SUN_DIR).normalize();   // ışık uzayı x
const _sU=new THREE.Vector3().crossVectors(SUN_DIR,_sR).normalize();                         // ışık uzayı y
const _c=new THREE.Vector3(),_f=new THREE.Vector3();
function _snap(v,step,out){const r=Math.round(v.dot(_sR)/step)*step,u=Math.round(v.dot(_sU)/step)*step,l=v.dot(SUN_DIR);
 return out.copy(_sR).multiplyScalar(r).addScaledVector(_sU,u).addScaledVector(SUN_DIR,l);}
let _farKey='',_nearH=0;
// Güneş yönü değişince (gün saati) ışık uzayı tabanını yenile; uzak harita bir sonraki karede yeniden çizilir.
// redrawFar=false: uzak (statik) harita eski yönle kalır (küçük açı farkı uzakta görünmez; her 2°'de bir yeniden çizilir).
function sunDirChanged(redrawFar){_sR.crossVectors(new THREE.Vector3(0,1,0),SUN_DIR).normalize();_sU.crossVectors(SUN_DIR,_sR).normalize();if(redrawFar!==false)_farKey='';}
// Gece (güneş ufkun altında): gölge geçişleri tamamen atlanır (daynight.js false yapar).
let sunShadowLive=true;
// Uzak statik haritada görünmemesi gereken hareketli objeler (oyuncu vb.). Diğer ajanlar buraya ekleyebilir.
const SHADOW_DYNAMIC=[];
function updateSun(target){
 const S=__settings;
 if(!sunShadowLive)return;
 // yakın kademe: kapsam kamera mesafesine göre (yakında net), bakış yönünde öne kaydırılmış, texel'e oturtulmuş (titreme yok)
 const dist=camera.position.distanceTo(target);
 const zug=!!(window.ZUG&&ZUG.ici),hizli=zug&&ZUG.T&&ZUG.T.v>5;   // trende: geniş kapsam, telefonda hareket hâlinde duran gölgeler yenilenmez (22 m/s'de saniyede 4 yenileme takılma yapıyordu)
 const H=Math.round(Math.max(zug?72:24,Math.min(S.shadows===1?140:95,12+dist*1.3))/8)*8;
 _f.subVectors(target,camera.position);_f.y=0;if(_f.lengthSq()>1e-6)_f.normalize();
 _c.copy(target).addScaledVector(_f,H*0.35);
 // saklanan statik gölge (NEAR_CACHE): merkez/yön ancak belirgin değişince yenilenir, arada harita sabit kalır
 if(NEAR_CACHE.on){const K=NEAR_CACHE;if(!K.valid||H!==_nearH||K.size!==sun.shadow.mapSize.x||K.want.distanceTo(_c)>(hizli&&typeof TEL!=='undefined'&&TEL.on?400:H*(hizli?.4:0.22))||K.dir.dot(SUN_DIR)<0.99985){K.want.copy(_c);K.dir.copy(SUN_DIR);K.size=sun.shadow.mapSize.x;K.valid=false;}else _c.copy(K.want);}
 _snap(_c,2*H/sun.shadow.mapSize.x,_c);
 if(H!==_nearH){_nearH=H;const SC=sun.shadow.camera;SC.left=SC.bottom=-H;SC.right=SC.top=H;SC.updateProjectionMatrix();}
 sun.target.position.copy(_c);sun.position.copy(_c).addScaledVector(NEAR_CACHE.on?NEAR_CACHE.dir:SUN_DIR,220);
 // uzak kademe: 40 m ızgaraya oturur; yalnızca ızgara değişince yeniden çizilir (statik sahne)
 if(sunFar.castShadow){
  const gx=Math.round(target.x/40)*40,gz=Math.round(target.z/40)*40,key=gx+','+gz;
  _c.set(gx,target.y,gz);_snap(_c,2*230/sunFar.shadow.mapSize.x,_c);
  sunFar.target.position.copy(_c);sunFar.position.copy(_c).addScaledVector(SUN_DIR,400);
  if(key!==_farKey){_farKey=key;renderFarShadow();}
 }
}
// Uzak haritayı ayrı bir render ile çizer: hiçbir şey görmeyen küçük bir kamera + 1x1 hedef → sahne çizilmez,
// yalnızca gölge geçişi çalışır (r128'de shadowMap.render render() dışında çağrılamıyor).
const _nullCam=new THREE.OrthographicCamera(-0.01,0.01,0.01,-0.01,0.1,0.2);_nullCam.position.set(0,-1e5,0);_nullCam.updateMatrixWorld();
const _nullRT=new THREE.WebGLRenderTarget(1,1,{depthBuffer:false,stencilBuffer:false});
// boş kamera hiçbir şey görmez, ama frustumCulled=false objeler yine de çizime gidiyordu (gölge başına ~450 bin üçgen boşa)
{const R=renderer.renderBufferDirect;renderer.renderBufferDirect=function(cam){if(cam!==_nullCam)return R.apply(renderer,arguments);};}
function renderFarShadow(){
 const hid=[];
 if(typeof hero!=='undefined'&&!SHADOW_DYNAMIC.includes(hero))SHADOW_DYNAMIC.push(hero);
 for(const o of SHADOW_DYNAMIC)if(o.visible){o.visible=false;hid.push(o);}
 const nearAU=sun.shadow.autoUpdate,rt=renderer.getRenderTarget(),bg=scene.background,sky=skyDome.visible,ar=renderer.info.autoReset;
 HIZ.fullInstances();sun.shadow.autoUpdate=false;sun.shadow.needsUpdate=false;sunFar.shadow.needsUpdate=true;renderer.shadowMap.needsUpdate=true;
 scene.background=null;skyDome.visible=false;renderer.info.autoReset=false;
 renderer.setRenderTarget(_nullRT);renderer.render(scene,_nullCam);renderer.setRenderTarget(rt);
 sun.shadow.autoUpdate=nearAU;scene.background=bg;skyDome.visible=sky;renderer.info.autoReset=ar;
 for(const o of hid)o.visible=true;
}

/* ---------- yakın gölge önbelleği ----------
 Eskiden yakın harita her güncellemede BÜTÜN şehri yeniden çiziyordu (~160 çizim çağrısı). Artık duran objeler bir kez çizilip saklanır;
 her karede saklanan harita kopyalanır (GPU blit) ve üstüne yalnız hareketliler (oyuncu, yayalar, araçlar) çizilir. */
const NEAR_CACHE=(function(){
 const K={on:renderer.capabilities.isWebGL2&&!/[?&]golgeonbellek=0/.test(location.search),valid:false,want:new THREE.Vector3(),dir:new THREE.Vector3(),size:0,redraws:0,statics:0};
 const moving=new WeakSet(),mark=new WeakMap();let stat=[],scanT=0,hash=0,rt=null;
 const rigid=o=>{if(o.isSkinnedMesh)return false;for(let p=o;p;p=p.parent)if(p.name==='character'||p.name==='yayalar'||p===window.hero)return false;return typeof SHADOW_DYNAMIC==='undefined'||!SHADOW_DYNAMIC.includes(o);};
 const sig=o=>{const e=o.matrixWorld.elements;return e[12]*7.13+e[13]*3.7+e[14]*1.91+e[0]*11.3+e[2]*5.1+(o.isInstancedMesh&&!o.userData.sabitGolge&&!HIZ.owns(o)?o.instanceMatrix.version*97.3:0);};
 function scan(){const L=[];scene.traverse(o=>{if(o.isMesh&&o.castShadow&&!moving.has(o)&&rigid(o)){L.push(o);if(!mark.has(o))mark.set(o,sig(o));}});stat=L;K.statics=L.length;}
 // yer değiştiren obje bir daha statik sayılmaz
 function check(now){if(now>scanT){scanT=now+2000;scan();}let h=stat.length,drop=false;
  for(let i=0;i<stat.length;i++){const o=stat[i];if(mark.get(o)!==sig(o)){moving.add(o);drop=true;continue;}if(o.castShadow&&o.visible&&o.layers.mask&&(!o.parent||o.parent.visible))h=(h*31+o.id)|0;}
  if(drop){stat=stat.filter(o=>!moving.has(o));h=0;}if(h!==hash){hash=h;K.valid=false;}}
 const fbOf=t=>renderer.properties.get(t).__webglFramebuffer;
 function blit(a,b){const gl=renderer.getContext(),n=K.size;gl.bindFramebuffer(gl.READ_FRAMEBUFFER,fbOf(a));gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,fbOf(b));
  gl.blitFramebuffer(0,0,n,n,0,0,n,n,gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT,gl.NEAREST);}
 function capture(){   // yalnız duranlar → gölge haritası → önbellek
  const st=new Set(stat),off=[];scene.traverse(o=>{if(o.isMesh&&o.castShadow&&!st.has(o)){o.castShadow=false;off.push(o);}});
  const bg=scene.background,sky=skyDome.visible,ar=renderer.info.autoReset,prev=renderer.getRenderTarget();scene.background=null;skyDome.visible=false;renderer.info.autoReset=false;renderer.shadowMap.needsUpdate=true;
  HIZ.fullInstances();renderer.setRenderTarget(_nullRT);renderer.render(scene,_nullCam);HIZ.cullInstances();
  for(const o of off)o.castShadow=true;scene.background=bg;skyDome.visible=sky;renderer.info.autoReset=ar;
  const m=sun.shadow.map;if(!m)return false;
  if(!rt||rt.width!==m.width){if(rt)rt.dispose();rt=new THREE.WebGLRenderTarget(m.width,m.height,{minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,format:THREE.RGBAFormat});}
  const gl=renderer.getContext();renderer.setRenderTarget(rt);const first=!K.tested;if(first)while(gl.getError()!==gl.NO_ERROR);
  blit(m,rt);gl.bindFramebuffer(gl.FRAMEBUFFER,fbOf(rt));renderer.setRenderTarget(prev);
  if(first){K.tested=true;if(gl.getError()!==gl.NO_ERROR){K.on=false;console.info('Gölge önbelleği desteklenmiyor, her kare tam çiziliyor.');return false;}}
  K.valid=true;K.redraws++;return true;}
 // ana çizimi sarar: draw() içinde gölge geçişi yalnız hareketlileri çizer
 K.render=function(draw){
  if(!K.on||!sunShadowLive||!sun.castShadow)return draw();
  check(performance.now());if(!K.valid&&!capture())return draw();
  const off=[];for(const o of stat)if(o.castShadow){o.castShadow=false;off.push(o);}
  const clear=renderer.clear;renderer.clear=function(){if(sun.shadow.map&&renderer.getRenderTarget()===sun.shadow.map){blit(rt,sun.shadow.map);const gl=renderer.getContext();gl.bindFramebuffer(gl.FRAMEBUFFER,fbOf(sun.shadow.map));}else clear.apply(renderer,arguments);};
  renderer.shadowMap.needsUpdate=true;
  try{draw();}finally{renderer.clear=clear;for(const o of off)o.castShadow=true;}};
 return K;})();

/* ---------- ayarları uygula ---------- */
const SCENE_FOG=scene.fog;
function applySettings(){
 const S=__settings;
 renderer.toneMappingExposure=S.exposure;
 sun.castShadow=S.shadows>0;sunFar.castShadow=S.shadows>1;_farKey='';_nearH=0;NEAR_CACHE.valid=false;
 scene.fog=S.fog?SCENE_FOG:null;
 if(typeof aoSetEnabled==='function')aoSetEnabled(!!S.ao);
 if(typeof NIGHT!=='undefined'&&NIGHT.apply)NIGHT.apply();
}
window.__applySettings=applySettings;
