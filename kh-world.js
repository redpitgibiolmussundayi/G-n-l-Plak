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
  lmSt: { value: 0 },                             // sokak ışığı ölçeği
  kSt: { value: new THREE.Vector3(0, 0, 0) },     // sokak lambaları + dükkân ışıkları
  specK: { value: 2.5 }                           // yansıma örtmesi (karanlıkta yansıma azalır)
};

const FRAG_DECL = `
uniform sampler2D lmB; uniform vec3 lmS; uniform vec3 kA; uniform vec3 kSky; uniform vec3 kSun; uniform float specK; uniform float lmSt; uniform vec3 kSt;
`;
const FRAG_LM = `
vec3 lmIrr = vec3( 0.0 );
#if defined( RE_IndirectDiffuse )
  {
    vec3 la = texture2D( lightMap, vLightMapUv ).rgb; la = la * la * la * lmS.x;
    vec3 lb = texture2D( lmB, vLightMapUv ).rgb; lb = lb * lb * lb;
    lmIrr = la * kA + lb.r * lmS.y * kSky + lb.g * lmS.z * kSun + lb.b * lmSt * kSt;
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
  m.customProgramCacheKey = () => 'khlm2';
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
  U.lmSt.value = W.lm.B && W.lm.B.street ? W.lm.B.street : 0;

  const mats = {}, night = [];
  for (const [name, s] of Object.entries(W.mats)) {
    let m;
    if (s.emit) {
      m = new THREE.MeshBasicMaterial({ color: new THREE.Color(s.emit).multiplyScalar(Math.min(4, (s.emitI || 1) / 6)) });
      if (s.map) { m.map = tex(s.map, true); m.color.setScalar(Math.min(2.2, 0.8 + (s.emitI || 1))); }
      m.userData.emit = 1;
    } else if (s.glass) {
      m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.12, depthWrite: false, envMapIntensity: 1.4 });
    } else {
      m = new THREE.MeshStandardMaterial({ roughness: s.rough ?? 0.6, metalness: s.metal ?? 0 });
      if (s.color) m.color.set(s.color);
      if (s.map) m.map = tex(s.map, true);
      if (s.nrm) { m.normalMap = tex(s.nrm, false); const k = s.nrmS ?? 1; m.normalScale.set(k, -k); }
      if (s.orm && name !== 'floor') m.roughnessMap = tex(s.orm, false);
      if (name === 'floor') m.roughness = 0.5;
      m.envMapIntensity = s.metal > 0.5 ? 1.0 : name === 'floor' ? 0.4 : 0.6;
      if (s.alphaTest) { m.alphaTest = s.alphaTest; m.side = THREE.DoubleSide; }
      if (s.alpha != null && s.alpha < 1) { m.transparent = true; m.opacity = s.alpha; m.depthWrite = false; }
      if (s.emap) { m.emissiveMap = tex(s.emap, true); m.emissive.set(0xffffff); m.emissiveIntensity = 0; m.userData.emapI = s.emapI || 1; }
      if (s.lm) { m.lightMap = lmA; patchLM(m); }
    }
    if (s.night) { m.userData.base = m.color ? m.color.clone() : null; night.push(m); }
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
  return { root, W, mats, night, lmA, lmB: lmBt, tex };
}

// Cycles'ta pişirilmiş 360° ortam görüntüsü (küp kök kodlu JPEG) → PMREM
export async function loadEnv(renderer, e, base = './') {
  const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = base + e.file; });
  const w = img.naturalWidth, h = img.naturalHeight, c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d'); x.drawImage(img, 0, 0);
  const d = x.getImageData(0, 0, w, h).data, out = new Uint16Array(w * h * 4), S = e.scale, H1 = THREE.DataUtils.toHalfFloat(1);
  for (let yy = 0; yy < h; yy++) {
    const sr = (h - 1 - yy) * w * 4, dr = yy * w * 4;
    for (let i = 0; i < w * 4; i += 4) {
      for (let k = 0; k < 3; k++) { const v = d[sr + i + k] / 255; out[dr + i + k] = THREE.DataUtils.toHalfFloat(Math.min(1.2, v * v * v * S)); }
      out[dr + i + 3] = H1;
    }
  }
  const t = new THREE.DataTexture(out, w, h, THREE.RGBAFormat, THREE.HalfFloatType);
  t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.LinearSRGBColorSpace; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  const pm = new THREE.PMREMGenerator(renderer), rt = pm.fromEquirectangular(t); pm.dispose(); t.dispose();
  return rt.texture;
}
