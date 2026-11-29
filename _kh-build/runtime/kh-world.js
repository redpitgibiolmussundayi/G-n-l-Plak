/* Gönül Plak · Kıraathane dünyası: Blender'da kurulup Cycles ile pişirilmiş ışık (ışık haritası).
   Sahnede gerçek zamanlı ışık yok: duvarlar, masalar, sandalyeler önceden hesaplanmış ışığı taşır (gece lambaları + gündüz göğü + güneş).
   Saat değiştikçe üç ışık seti karıştırılır; parlak yüzeyler ortam haritasından yansıma alır. */
import * as THREE from './kh-three.js';
import { GLTFLoader } from './kh-x-GLTFLoader.js';
import { MeshoptDecoder } from './kh-x-meshopt.js';

// tüm dünya malzemelerinin paylaştığı ışık karışımı
export const U = {
  lmB: { value: null },
  lmS: { value: new THREE.Vector3(1, 1, 1) },     // A ölçeği, gök ölçeği, güneş ölçeği
  kA: { value: new THREE.Vector3(1, 1, 1) },      // lamba ışığı rengi × şiddet
  kSky: { value: new THREE.Vector3(0, 0, 0) },    // gök ışığı rengi × şiddet
  kSun: { value: new THREE.Vector3(0, 0, 0) },    // güneş rengi × şiddet
  specK: { value: 2.5 }                           // yansıma örtmesi (karanlıkta yansıma azalır)
};

const FRAG_DECL = `
uniform sampler2D lmB; uniform vec3 lmS; uniform vec3 kA; uniform vec3 kSky; uniform vec3 kSun; uniform float specK;
`;
const FRAG_LM = `
vec3 lmIrr = vec3( 0.0 );
#if defined( RE_IndirectDiffuse )
  {
    vec3 la = texture2D( lightMap, vLightMapUv ).rgb; la = la * la * la * lmS.x;
    vec3 lb = texture2D( lmB, vLightMapUv ).rgb; lb = lb * lb * lb;
    lmIrr = la * kA + lb.r * lmS.y * kSky + lb.g * lmS.z * kSun;
    iblIrradiance += lmIrr * PI;
  }
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
  {
    float so = clamp( dot( lmIrr, vec3( 0.3, 0.59, 0.11 ) ) * specK, 0.0, 1.0 );
    radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness ) * so;
  }
#endif
`;
export function patchLM(m) {
  m.onBeforeCompile = sh => {
    for (const k in U) sh.uniforms[k] = U[k];
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\n' + FRAG_DECL)
      .replace('#include <lights_fragment_maps>', FRAG_LM);
  };
  m.customProgramCacheKey = () => 'khlm1';
  return m;
}

export async function loadWorld(renderer, onProg = () => {}, base = './') {
  const W = await (await fetch(base + 'kh-world.json', { cache: 'no-cache' })).json();
  const maxA = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const tl = new THREE.TextureLoader();
  const cache = new Map();
  let want = 0, got = 0;
  const tick = () => onProg(got / Math.max(1, want));
  const tex = (f, srgb = true, rep = true) => {
    const k = f + (srgb ? 's' : 'l');
    if (cache.has(k)) return cache.get(k);
    want++;
    const t = tl.load(base + f, () => { got++; tick(); }, undefined, () => { got++; tick(); });
    t.flipY = false; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = maxA;
    cache.set(k, t); return t;
  };
  // ışık haritaları
  const lmA = tex(W.lm.A.file, false, false); lmA.channel = 1; lmA.anisotropy = 1;
  let lmBt;
  if (W.lm.B) { lmBt = tex(W.lm.B.file, false, false); lmBt.channel = 1; lmBt.anisotropy = 1; }
  else { lmBt = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); lmBt.needsUpdate = true; }
  U.lmB.value = lmBt;
  U.lmS.value.set(W.lm.A.scale, W.lm.B ? W.lm.B.sky : 0, W.lm.B ? W.lm.B.sun : 0);

  const mats = {};
  for (const [name, s] of Object.entries(W.mats)) {
    let m;
    if (s.emit) {
      m = new THREE.MeshBasicMaterial({ color: new THREE.Color(s.emit).multiplyScalar(Math.min(4, (s.emitI || 1) / 6)) });
      m.userData.emit = 1;
    } else if (s.glass) {
      m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.12, depthWrite: false, envMapIntensity: 1.4 });
    } else {
      m = new THREE.MeshStandardMaterial({ roughness: s.rough ?? 0.6, metalness: s.metal ?? 0 });
      if (s.color) m.color.set(s.color);
      if (s.map) m.map = tex(s.map, true);
      if (s.nrm) { m.normalMap = tex(s.nrm, false); const k = s.nrmS ?? 1; m.normalScale.set(k, -k); }
      if (s.orm) m.roughnessMap = tex(s.orm, false);
      m.envMapIntensity = s.metal > 0.5 ? 1.0 : 0.7;
      if (s.lm) { m.lightMap = lmA; patchLM(m); }
    }
    m.name = name;
    mats[name] = m;
  }
  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(base + 'kh-world.glb');
  const root = gltf.scene;
  root.traverse(o => {
    if (!o.isMesh) return;
    const nm = o.material && o.material.name;
    if (mats[nm]) o.material = mats[nm];
    o.matrixAutoUpdate = false; o.updateMatrix();
    if (o.material.transparent) o.renderOrder = 2;
  });
  root.updateMatrixWorld(true);
  return { root, W, mats, lmA, lmB: lmBt, tex };
}
