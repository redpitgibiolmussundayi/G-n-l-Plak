/* Gönül Plak — uygulama */
(() => {
'use strict';

/* ================= Yardımcılar ================= */
const C = window.GP_CONFIG || {};
const VERSION = 102;
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').normalize('NFC').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt = t => { if (!isFinite(t) || t < 0) t = 0; const m = Math.floor(t / 60), s = Math.floor(t % 60); return m + ':' + String(s).padStart(2, '0'); };
const num = (v, d = 2) => v.toFixed(d).replace('.', ',').replace('-', '−');
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const normRaw = s => String(s || '').toLocaleLowerCase('tr-TR').replace(/ı/g, 'i').normalize('NFD')
  .replace(/[̀-ͯ]/g, '').replace(/\(.*?\)|\[.*?\]/g, ' ').replace(/\b(feat|ft)\b.*$/, '')
  .replace(/\b(remaster(ed)?|live|canli|official|video|audio|klip)\b/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim();
const normMemo = new Map();   // aynı adlar binlerce kez soruluyor (liste eşleştirme): sonucu sakla
const norm = s => { s = String(s || ''); let v = normMemo.get(s); if (v === undefined) { if (normMemo.size > 20000) normMemo.clear(); normMemo.set(s, v = normRaw(s)); } return v; };
const LS = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
  del(k) { try { localStorage.removeItem(k); } catch (e) {} }
};
// iPhone uygulaması (IPA) içindeyiz: yerel titreşim + iOS animasyonları
const IOSAPP = document.documentElement.classList.contains('ios-app');
const NATIVE_UI = IOSAPP && !!(window.gpNative && gpNative.audio >= 3);   // IPA 3+: arşiv, listeler ve çalma ekranı Swift
const nui = (k, v) => { try { window.webkit.messageHandlers.gp.postMessage({ t: 'ui', k, v }); } catch (e) {} };
if (NATIVE_UI) document.documentElement.classList.add('native-ui');
let natTouch = Date.now(); if (NATIVE_UI) ['pointerdown', 'scroll'].forEach(e => addEventListener(e, () => { const was = Date.now() - natTouch > 20000; natTouch = Date.now(); if (was) Scene.wake(); }, { passive: true, capture: true }));
let hapT = 0;
function hap(k) { if (!IOSAPP) return; const now = Date.now(); if (k === 'select' && now - hapT < 35) return; hapT = now; try { window.webkit.messageHandlers.gp.postMessage({ t: 'hap', k: k || 'light' }); } catch (e) {} }
function toast(msg, ms) { if (NATIVE_UI) return nui('toast', String(msg)); const t = $('toast'); t.textContent = msg; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => t.hidden = true, ms || 2800); }
function loadScript(src) {
  return new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = src; s.async = true;
    s.onload = res; s.onerror = () => rej(new Error('yüklenemedi: ' + src));
    document.head.appendChild(s);
  });
}
const stretchLib = () => window.SignalsmithStretch ? Promise.resolve() : (stretchLib.p = stretchLib.p || loadScript('stretch.js').catch(e => { stretchLib.p = null; throw e; }));
const raf = fn => { let q = false; return (...a) => { if (q) return; q = true; requestAnimationFrame(() => { q = false; fn(...a); }); }; };

/* ================= Yerel depo (IndexedDB) ================= */
const DB = (() => {
  let db = null;
  const open = () => new Promise(res => {
    try {
      const r = indexedDB.open('gonulplak', 3);
      r.onupgradeneeded = () => {
        const d = r.result;
        if (!d.objectStoreNames.contains('files')) d.createObjectStore('files', { keyPath: 'k' });
        if (!d.objectStoreNames.contains('songs')) d.createObjectStore('songs', { keyPath: 'id' });
        if (!d.objectStoreNames.contains('lists')) d.createObjectStore('lists', { keyPath: 'id' });
      };
      r.onsuccess = () => { db = r.result; res(true); };
      r.onerror = r.onblocked = () => res(false);
    } catch (e) { res(false); }
  });
  const run = (store, mode, fn) => new Promise(res => {
    if (!db) return res(null);
    try {
      const t = db.transaction(store, mode); const r = fn(t.objectStore(store));
      t.oncomplete = () => res(r ? r.result : true); t.onerror = t.onabort = () => res(null);
    } catch (e) { res(null); }
  });
  /* Ses ve kapak dosyaları ayrı depoda. iOS Safari, IndexedDB'den okunmuş bir dosyayı aynı kayda geri yazınca
     eski kaydı silerken dosyayı da silebiliyor; etiket düzenleyince şarkının açılmaması bundan oluyordu.
     Artık etiket kaydı sadece yazıları yazar, ses dosyasına hiç dokunmaz. */
  const saved = new WeakMap(); // şarkı -> { a: kaydedilen ses, c: kaydedilen kapak }
  const meta = s => { const m = {}; for (const k in s) if (k !== 'blob' && k !== 'cover' && k !== 'jcard' && k[0] !== '_') m[k] = s[k]; return m; };
  async function song(s) {
    const sv = saved.get(s) || {};
    if (s.blob && sv.a !== s.blob) { if (await run('files', 'readwrite', o => o.put({ k: s.id + ':a', b: s.blob })) === null) return null; sv.a = s.blob; }
    if (sv.c !== (s.cover || null)) { await run('files', 'readwrite', o => s.cover ? o.put({ k: s.id + ':c', b: s.cover }) : o.delete(s.id + ':c')); sv.c = s.cover || null; }
    if ((sv.j || null) !== (s.jcard || null)) { await run('files', 'readwrite', o => s.jcard ? o.put({ k: s.id + ':j', b: s.jcard }) : o.delete(s.id + ':j')); sv.j = s.jcard || null; }
    saved.set(s, sv);
    return run('songs', 'readwrite', o => o.put(meta(s)));
  }
  const fresh = async b => new Blob([await b.arrayBuffer()], { type: b.type || '' });
  async function loadSongs() {
    const [rows, files] = await Promise.all([run('songs', 'readonly', o => o.getAll()), run('files', 'readonly', o => o.getAll())]);
    const fm = new Map((files || []).map(f => [f.k, f.b]));
    const out = [], legacy = [];
    for (const r of rows || []) {
      if (r.blob || r.cover) { legacy.push(r); out.push(r); continue; }
      r.blob = fm.get(r.id + ':a') || null; r.cover = fm.get(r.id + ':c') || null; r.jcard = fm.get(r.id + ':j') || null;
      saved.set(r, { a: r.blob, c: r.cover, j: r.jcard }); out.push(r);
    }
    return { songs: out, legacy };
  }
  // Eski sürümden kalan kayıtlar: dosyayı baytlarıyla kopyalayıp yeni depoya taşı
  async function migrate(list, onBroken) {
    for (const s of list) {
      const sv = { a: null, c: null };
      try { if (s.blob) { s.blob = await fresh(s.blob); } } catch (e) { s.blob = null; onBroken && onBroken(s); }
      try { if (s.cover) s.cover = await fresh(s.cover); } catch (e) { s.cover = null; }
      saved.set(s, sv);
      await song(s);
    }
  }
  return {
    open, song, loadSongs, migrate,
    getFile: k => run('files', 'readonly', o => o.get(k)).then(r => r ? r.b : null),
    putFile: (k, b) => run('files', 'readwrite', o => b ? o.put({ k, b }) : o.delete(k)),
    delSong: id => Promise.all([run('songs', 'readwrite', o => o.delete(id)), run('files', 'readwrite', o => { o.delete(id + ':a'); o.delete(id + ':j'); return o.delete(id + ':c'); })]),
    all: s => run(s, 'readonly', o => o.getAll()).then(r => r || []),
    put: (s, v) => run(s, 'readwrite', o => o.put(v)),
    del: (s, id) => run(s, 'readwrite', o => o.delete(id))
  };
})();

/* ================= Etiket okuma (ID3 v1/v2, M4A) ================= */
const Tags = (() => {
  const syncsafe = (b, i) => ((b[i] & 0x7f) << 21) | ((b[i+1] & 0x7f) << 14) | ((b[i+2] & 0x7f) << 7) | (b[i+3] & 0x7f);
  const be32 = (b, i) => ((b[i] << 24) >>> 0) + (b[i+1] << 16) + (b[i+2] << 8) + b[i+3];
  function text(enc, bytes) {
    try {
      let s;
      if (enc === 1) {
        if (bytes[0] === 0xFE && bytes[1] === 0xFF) s = new TextDecoder('utf-16be').decode(bytes.subarray(2));
        else if (bytes[0] === 0xFF && bytes[1] === 0xFE) s = new TextDecoder('utf-16le').decode(bytes.subarray(2));
        else s = new TextDecoder('utf-16le').decode(bytes);
      } else if (enc === 2) s = new TextDecoder('utf-16be').decode(bytes);
      else if (enc === 3) s = new TextDecoder('utf-8').decode(bytes);
      else s = new TextDecoder('windows-1254').decode(bytes); // Türkçe eski MP3'ler genelde bu kodlamada
      return s.split('\u0000')[0].trim();
    } catch (e) { return ''; }
  }
  function apic(d) {
    const enc = d[0]; let i = 1;
    while (i < d.length && d[i] !== 0) i++;
    let mime = new TextDecoder('latin1').decode(d.subarray(1, i)).toLowerCase() || 'image/jpeg';
    if (!mime.includes('/')) mime = 'image/' + (mime === 'jpg' ? 'jpeg' : mime);
    i += 2; // null + resim tipi
    if (enc === 1 || enc === 2) { while (i + 1 < d.length && !(d[i] === 0 && d[i+1] === 0)) i += 2; i += 2; }
    else { while (i < d.length && d[i] !== 0) i++; i++; }
    if (i >= d.length) return null;
    return new Blob([d.slice(i)], { type: mime });
  }
  async function id3(file, out) {
    const head = new Uint8Array(await file.slice(0, 10).arrayBuffer());
    if (!(head[0] === 0x49 && head[1] === 0x44 && head[2] === 0x33)) return;
    const ver = head[3], flags = head[5], size = syncsafe(head, 6);
    if (ver < 3) return;
    let buf = new Uint8Array(await file.slice(10, 10 + size).arrayBuffer());
    if (flags & 0x80 && ver === 3) { // unsynchronisation
      const o = []; for (let i = 0; i < buf.length; i++) { o.push(buf[i]); if (buf[i] === 0xFF && buf[i+1] === 0x00) i++; }
      buf = Uint8Array.from(o);
    }
    let p = 0;
    if (flags & 0x40) p += ver === 4 ? syncsafe(buf, 0) : be32(buf, 0) + 4;
    while (p + 10 <= buf.length) {
      const id = String.fromCharCode(buf[p], buf[p+1], buf[p+2], buf[p+3]);
      if (!/^[A-Z0-9]{4}$/.test(id)) break;
      const fs = ver === 4 ? syncsafe(buf, p + 4) : be32(buf, p + 4);
      let data = buf.subarray(p + 10, p + 10 + fs);
      if (ver === 4 && (buf[p + 9] & 0x01)) data = data.subarray(4);
      p += 10 + fs;
      if (fs <= 0) continue;
      if (id === 'TIT2') out.title ||= text(data[0], data.subarray(1));
      else if (id === 'TPE1') out.artist ||= text(data[0], data.subarray(1));
      else if (id === 'TALB') out.album ||= text(data[0], data.subarray(1));
      else if (id === 'TYER' || id === 'TDRC') out.year ||= text(data[0], data.subarray(1)).slice(0, 4);
      else if (id === 'APIC' && !out.cover) out.cover = apic(data);
    }
  }
  async function id3v1(file, out) {
    if (file.size < 128) return;
    const t = new Uint8Array(await file.slice(file.size - 128).arrayBuffer());
    if (!(t[0] === 84 && t[1] === 65 && t[2] === 71)) return;
    const d = new TextDecoder('windows-1254');
    const f = (a, b) => d.decode(t.subarray(a, b)).split('\u0000')[0].trim();
    out.title ||= f(3, 33); out.artist ||= f(33, 63); out.album ||= f(63, 93); out.year ||= f(93, 97);
  }
  async function viaLib(file, out) {
    if (!window.jsmediatags) await loadScript('https://cdnjs.cloudflare.com/ajax/libs/jsmediatags/3.9.5/jsmediatags.min.js');
    const tags = await new Promise((res, rej) => window.jsmediatags.read(file, { onSuccess: r => res(r.tags), onError: rej }));
    out.title ||= tags.title; out.artist ||= tags.artist; out.album ||= tags.album; out.year ||= String(tags.year || '').slice(0, 4);
    if (!out.cover && tags.picture) out.cover = new Blob([new Uint8Array(tags.picture.data)], { type: tags.picture.format || 'image/jpeg' });
  }
  function fromName(name) {
    const n = name.replace(/\.[^.]+$/, '').replace(/_/g, ' ').replace(/^\d{1,3}[\s.\-]+/, '').replace(/\s+/g, ' ').trim();
    const p = n.split(/\s+-\s+/);
    if (p.length > 1) return { artist: p[0].trim(), title: p.slice(1).join(' - ').trim() };
    return { title: n };
  }
  async function read(file) {
    const out = {};
    try { await id3(file, out); } catch (e) {}
    try { await id3v1(file, out); } catch (e) {}
    if ((!out.title || !out.artist) && /\.(m4a|mp4|aac|alac)$/i.test(file.name || '')) { try { await viaLib(file, out); } catch (e) {} }
    const fb = fromName(file.name || '');
    const nf = v => String(v || '').normalize('NFC').trim();
    out.title = nf(out.title || fb.title || 'İsimsiz şarkı');
    out.artist = nf(out.artist || fb.artist);
    out.album = nf(out.album); out.year = nf(out.year);
    if (out.cover) out.cover = await Img.square(out.cover);
    return out;
  }
  return { read };
})();

/* ================= Görsel ================= */
const Img = {
  async square(blob, size = 600) {
    try {
      const bmp = await createImageBitmap(blob);
      const s = Math.min(bmp.width, bmp.height), o = Math.min(size, s);
      const c = document.createElement('canvas'); c.width = c.height = o;
      c.getContext('2d').drawImage(bmp, (bmp.width - s) / 2, (bmp.height - s) / 2, s, s, 0, 0, o, o);
      bmp.close && bmp.close();
      return await new Promise(r => c.toBlob(b => r(b || blob), 'image/jpeg', 0.86));
    } catch (e) { return blob; }
  },
  async fromUrl(url) {
    try { const r = await fetch(url, { mode: 'cors' }); if (!r.ok) return null; return await Img.square(await r.blob()); } catch (e) { return null; }
  },
  cache: new Map(),
  url(s) {
    if (!s) return null;
    if (s.cover instanceof Blob) {
      const c = Img.cache.get(s.id);
      if (c && c.blob === s.cover) return c.url;
      if (c) URL.revokeObjectURL(c.url);
      const url = URL.createObjectURL(s.cover); Img.cache.set(s.id, { blob: s.cover, url }); return url;
    }
    return s.coverUrl || null;
  },
  drop(id) { const c = Img.cache.get(id); if (c) { URL.revokeObjectURL(c.url); Img.cache.delete(id); } }
};

/* ================= Efekt zinciri (canlı ve hazırlamalı motorda aynı) ================= */
const FREQS = [31, 62, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];
const FX_DEFAULT = {
  rate: 1, semi: 0, formant: true, autoPitch: false,
  preOn: false, pre: 0, eqOn: true, eq: FREQS.map(() => 0), eqPreset: 'flat',
  rvbOn: false, rvbType: 'gazino', rvbMix: 0.3,
  echoOn: false, echoTime: 0.32, echoFb: 0.3, echoMix: 0.25,
  tapeOn: false, tapeWow: 0.5, tapeHiss: 0.3,
  vinylOn: false, vinyl: 0.4,
  radioOn: false,
  d8On: false, d8Speed: 0.12,
  karaokeOn: false, karaoke: 0.9,
  weatherOn: false, weatherAmt: 0.5,
  normOn: true, xfade: 4, nightOn: true,
  preset: 'orijinal'
};
const RVB_TYPES = { oda: 'Oda', gazino: 'Gazino', hamam: 'Hamam', konser: 'Konser' };
const IR_CACHE = new Map();
function makeIR(ctx, type) {
  const sr = ctx.sampleRate, key = type + sr;
  if (IR_CACHE.has(key)) return IR_CACHE.get(key);
  const P = { oda: [0.8, 3.2, 0.006, 6500, 0], gazino: [2.3, 2.6, 0.022, 5200, 0], hamam: [3.0, 1.9, 0.010, 9500, 1], konser: [3.8, 2.4, 0.030, 4300, 0] }[type] || [2, 2.5, 0.02, 5000, 0];
  const [sec, decay, pre, tone, taps] = P, len = Math.round(sr * sec), buf = ctx.createBuffer(2, len, sr);
  let rnd = 12345 + type.length * 777; const rand = () => (rnd = (rnd * 16807) % 2147483647) / 2147483647 * 2 - 1;
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c), a = Math.exp(-2 * Math.PI * tone / sr), p0 = Math.round(pre * sr);
    let lp = 0, e = 0;
    for (let i = 0; i < len; i++) {
      const n = i < p0 ? 0 : rand() * Math.pow(1 - i / len, decay);
      lp = lp * a + n * (1 - a); d[i] = lp; e += lp * lp;
    }
    if (taps) [0.031, 0.047, 0.069, 0.093, 0.121].forEach((t, k) => { const i = Math.round((t + c * 0.004) * sr); if (i < len) d[i] += (0.5 - k * 0.07) * (k % 2 ? -1 : 1) * Math.sqrt(e / len) * 30; });
    const g = 1 / Math.sqrt(e / len * sr * 0.5 + 1e-9);
    for (let i = 0; i < len; i++) d[i] *= g;
  }
  IR_CACHE.set(key, buf); return buf;
}
function noiseBuf(ctx, kind) {
  const sr = ctx.sampleRate, len = sr * (kind === 'crackle' ? 5 : kind === 'rain' ? 6 : 3), b = ctx.createBuffer(2, len, sr);
  let rnd = kind === 'crackle' ? 99 : kind === 'rain' ? 4242 : 7; const rand = () => (rnd = (rnd * 16807) % 2147483647) / 2147483647;
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c);
    if (kind === 'hiss') { for (let i = 0; i < len; i++) d[i] = rand() * 2 - 1; continue; }
    if (kind === 'rain') {
      let a = 0, b = 0;
      for (let i = 0; i < len; i++) { const w = rand() * 2 - 1; a = a * 0.86 + w * 0.14; b = b * 0.995 + w * 0.005; d[i] = a * 0.5 + b * 1.2; }
      const drops = Math.round(len / sr * 140);
      for (let k = 0; k < drops; k++) { const at = Math.floor(rand() * (len - 600)), amp = 0.05 + rand() * 0.25, w = 30 + Math.floor(rand() * 220), f = 0.2 + rand() * 0.5;
        for (let j = 0; j < w; j++) d[at + j] += amp * Math.exp(-j / (w * 0.22)) * Math.sin(j * f); }
      continue;
    }
    let rum = 0;
    for (let i = 0; i < len; i++) { rum = rum * 0.995 + (rand() * 2 - 1) * 0.005; d[i] = rum * 0.6; }
    const pops = Math.round(len / sr * 26);
    for (let k = 0; k < pops; k++) {
      const at = Math.floor(rand() * (len - 400)), amp = (rand() < 0.12 ? 0.9 : 0.25) * (rand() < 0.5 ? -1 : 1), w = 8 + Math.floor(rand() * 60);
      for (let j = 0; j < w; j++) d[at + j] += amp * Math.exp(-j / (w * 0.25)) * (rand() * 2 - 1 > -0.2 ? 1 : -0.5);
    }
  }
  return b;
}
function buildGraph(ctx) {
  const n = {}, G = () => ctx.createGain(), nyq = ctx.sampleRate / 2 - 200;
  n.input = G(); n.pre = G(); n.fade = G();
  // karaoke: L - a·R ve R - a·L ortadaki vokali azaltır; basları geri eklemek için alçak geçiren mono yol
  n.ksp = ctx.createChannelSplitter(2); n.kmg = ctx.createChannelMerger(2);
  n.kLL = G(); n.kRR = G(); n.kLR = G(); n.kRL = G(); n.kLR.gain.value = 0; n.kRL.gain.value = 0;
  n.kBassLp = ctx.createBiquadFilter(); n.kBassLp.type = 'lowpass'; n.kBassLp.frequency.value = 160;
  n.kBass = G(); n.kBass.gain.value = 0; n.kBass.channelCount = 1; n.kBass.channelCountMode = 'explicit'; n.kBass.channelInterpretation = 'speakers';
  n.kHi = ctx.createBiquadFilter(); n.kHi.type = 'highpass'; n.kHi.frequency.value = 7000;
  n.kHiG = G(); n.kHiG.gain.value = 0;
  n.rainSrc = ctx.createBufferSource(); n.rainSrc.buffer = noiseBuf(ctx, 'rain'); n.rainSrc.loop = true;
  n.rainLp = ctx.createBiquadFilter(); n.rainLp.type = 'lowpass'; n.rainLp.frequency.value = 5200; n.rain = G(); n.rain.gain.value = 0;
  n.eq = FREQS.map((f, i) => { const b = ctx.createBiquadFilter(); b.type = i === 0 ? 'lowshelf' : i === FREQS.length - 1 ? 'highshelf' : 'peaking'; b.frequency.value = Math.min(f, nyq); b.Q.value = 1.1; return b; });
  n.hp = ctx.createBiquadFilter(); n.hp.type = 'highpass'; n.hp.Q.value = 0.7; n.hp.frequency.value = 10;
  n.lp = ctx.createBiquadFilter(); n.lp.type = 'lowpass'; n.lp.Q.value = 0.7; n.lp.frequency.value = nyq;
  n.wow = ctx.createDelay(0.1); n.wow.delayTime.value = 0.008;
  n.wowLfo = ctx.createOscillator(); n.wowLfo.frequency.value = 0.55; n.wowDepth = G(); n.wowDepth.gain.value = 0;
  n.flLfo = ctx.createOscillator(); n.flLfo.frequency.value = 6.3; n.flDepth = G(); n.flDepth.gain.value = 0;
  n.wowLfo.connect(n.wowDepth).connect(n.wow.delayTime); n.flLfo.connect(n.flDepth).connect(n.wow.delayTime);
  n.dry = G(); n.conv = ctx.createConvolver(); n.rvb = G(); n.rvb.gain.value = 0;
  n.echo = ctx.createDelay(2); n.echoFb = G(); n.echoFb.gain.value = 0; n.echoLp = ctx.createBiquadFilter(); n.echoLp.type = 'lowpass'; n.echoLp.frequency.value = 3600;
  n.echoWet = G(); n.echoWet.gain.value = 0;
  n.mix = G(); n.master = G(); n.output = G();
  n.pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
  n.panLfo = ctx.createOscillator(); n.panLfo.frequency.value = 0.12; n.panDepth = G(); n.panDepth.gain.value = 0;
  n.lim = ctx.createDynamicsCompressor(); n.lim.threshold.value = -1; n.lim.knee.value = 0; n.lim.ratio.value = 20; n.lim.attack.value = 0.002; n.lim.release.value = 0.12;
  n.hissSrc = ctx.createBufferSource(); n.hissSrc.buffer = noiseBuf(ctx, 'hiss'); n.hissSrc.loop = true;
  n.hissHp = ctx.createBiquadFilter(); n.hissHp.type = 'highpass'; n.hissHp.frequency.value = 2500; n.hiss = G(); n.hiss.gain.value = 0;
  n.crackSrc = ctx.createBufferSource(); n.crackSrc.buffer = noiseBuf(ctx, 'crackle'); n.crackSrc.loop = true; n.crack = G(); n.crack.gain.value = 0;

  n.input.connect(n.ksp);
  n.ksp.connect(n.kLL, 0); n.ksp.connect(n.kRR, 1); n.ksp.connect(n.kLR, 0); n.ksp.connect(n.kRL, 1);
  n.kLL.connect(n.kmg, 0, 0); n.kRL.connect(n.kmg, 0, 0); n.kRR.connect(n.kmg, 0, 1); n.kLR.connect(n.kmg, 0, 1);
  n.input.connect(n.kBassLp); n.kBassLp.connect(n.kBass); n.kBass.connect(n.kmg, 0, 0); n.kBass.connect(n.kmg, 0, 1);
  n.input.connect(n.kHi); n.kHi.connect(n.kHiG); n.kHiG.connect(n.pre);
  let x = n.kmg; x.connect(n.pre); x = n.pre;
  n.eq.forEach(b => { x.connect(b); x = b; });
  x.connect(n.hp); n.hp.connect(n.lp); n.lp.connect(n.wow);
  n.wow.connect(n.dry); n.dry.connect(n.mix);
  n.wow.connect(n.conv); n.conv.connect(n.rvb); n.rvb.connect(n.mix);
  n.wow.connect(n.echo); n.echo.connect(n.echoLp); n.echoLp.connect(n.echoFb); n.echoFb.connect(n.echo); n.echo.connect(n.echoWet); n.echoWet.connect(n.mix);
  if (n.pan) { n.mix.connect(n.pan); n.pan.connect(n.master); n.panLfo.connect(n.panDepth).connect(n.pan.pan); } else n.mix.connect(n.master);
  n.hissSrc.connect(n.hissHp).connect(n.hiss).connect(n.master);
  n.crackSrc.connect(n.crack).connect(n.master);
  n.rainSrc.connect(n.rainLp).connect(n.rain).connect(n.master);
  n.master.connect(n.lim); n.lim.connect(n.fade); n.fade.connect(n.output);

  let irType = null;
  n.apply = (fx, smooth) => {
    const t = ctx.currentTime, set = (p, v) => smooth ? p.setTargetAtTime(v, t, 0.04) : (p.value = v);
    const g = fx.eqOn ? fx.eq : FREQS.map(() => 0);
    g.forEach((v, i) => set(n.eq[i].gain, v));
    const boost = Math.max(0, ...g);
    set(n.pre.gain, fx.preOn ? Math.pow(10, fx.pre / 20) : Math.pow(10, -boost * 0.6 / 20));
    let hp = 10, lp = nyq;
    if (fx.tapeOn) { hp = 70; lp = 7800; }
    if (fx.vinylOn) { hp = Math.max(hp, 40); lp = Math.min(lp, 12500); }
    if (fx.radioOn) { hp = 420; lp = 3300; }
    set(n.hp.frequency, hp); set(n.lp.frequency, Math.min(lp, nyq));
    set(n.wowDepth.gain, fx.tapeOn ? 0.0024 * fx.tapeWow : 0); set(n.flDepth.gain, fx.tapeOn ? 0.00035 * fx.tapeWow : 0);
    set(n.hiss.gain, fx.tapeOn ? 0.018 * fx.tapeHiss : 0);
    set(n.crack.gain, fx.vinylOn ? 0.32 * fx.vinyl : 0);
    if (fx.rvbOn && irType !== fx.rvbType) { irType = fx.rvbType; n.conv.buffer = makeIR(ctx, fx.rvbType); }
    set(n.rvb.gain, fx.rvbOn ? fx.rvbMix * 1.25 : 0);
    set(n.dry.gain, fx.rvbOn ? 1 - fx.rvbMix * 0.35 : 1);
    set(n.echo.delayTime, fx.echoTime); set(n.echoFb.gain, fx.echoOn ? fx.echoFb : 0); set(n.echoWet.gain, fx.echoOn ? fx.echoMix : 0);
    set(n.panDepth.gain, fx.d8On && n.pan ? 0.85 : 0); set(n.panLfo.frequency, fx.d8Speed);
    // karaoke
    const k = fx.karaokeOn ? fx.karaoke : 0;
    set(n.kLR.gain, -k); set(n.kRL.gain, -k); set(n.kBass.gain, k); set(n.kHiG.gain, k * 0.5);
    // ses dengeleme (şarkıya göre hesaplanır) + gece yumuşatma
    const norm = fx.normOn && fx._norm ? Math.pow(10, fx._norm / 20) : 1;
    set(n.input.gain, norm * (k ? 1 + k * 0.35 : 1));
    if (fx._night) { set(n.lp.frequency, Math.min(lp, 8500, nyq)); }
    set(n.rain.gain, fx.weatherOn && fx._rain ? 0.09 * fx.weatherAmt * fx._rain : 0);
    set(n.master.gain, (fx.radioOn ? 1.6 : 1) * (fx._night ? 0.82 : 1));
  };
  n.setFade = v => { try { n.fade.gain.setTargetAtTime(Math.max(0, Math.min(1, v)), ctx.currentTime, 0.06); } catch (e) {} };
  n.start = (when = 0) => { n.started = true; [n.wowLfo, n.flLfo, n.panLfo, n.hissSrc, n.crackSrc, n.rainSrc].forEach(s => { try { s && s.start(when); } catch (e) {} }); };
  n.stop = () => { [n.wowLfo, n.flLfo, n.panLfo, n.hissSrc, n.crackSrc, n.rainSrc].forEach(s => { try { s.stop(); } catch (e) {} }); };
  return n;
}
const fxNeedsStretch = fx => Math.abs(fx.rate - 1) > 0.001 || Math.abs(fx.semi) > 0.001;
const fxNeutral = fx => !fxNeedsStretch(fx) && !(fx.eqOn && fx.eq.some(Boolean)) && !(fx.preOn && fx.pre) && !fx.rvbOn && !fx.echoOn && !fx.tapeOn && !fx.vinylOn && !fx.radioOn && !fx.d8On && !fx.karaokeOn && !(fx.weatherOn && fx._rain) && !fx._night;
const fxTail = fx => (fx.rvbOn ? 4 : 0) + (fx.echoOn ? Math.min(6, fx.echoTime * 8) : 0);

function wavBlob(buf) {
  const n = buf.length, ch = [buf.getChannelData(0), buf.numberOfChannels > 1 ? buf.getChannelData(1) : buf.getChannelData(0)];
  const b = new ArrayBuffer(44 + n * 4), v = new DataView(b), sr = buf.sampleRate;
  const w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  w(0, 'RIFF'); v.setUint32(4, 36 + n * 4, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true);
  v.setUint16(22, 2, true); v.setUint32(24, sr, true); v.setUint32(28, sr * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true);
  w(36, 'data'); v.setUint32(40, n * 4, true);
  const o = new Int16Array(b, 44, n * 2), L = ch[0], R = ch[1];
  for (let i = 0, j = 0; i < n; i++, j += 2) {
    let a = L[i]; a = a > 1 ? 1 : a < -1 ? -1 : a; o[j] = a < 0 ? a * 32768 : a * 32767;
    let c = R[i]; c = c > 1 ? 1 : c < -1 ? -1 : c; o[j + 1] = c < 0 ? c * 32768 : c * 32767;
  }
  return new Blob([b], { type: 'audio/wav' });
}
const OAC = () => window.OfflineAudioContext || window.webkitOfflineAudioContext;
function decodeAt(ab, sr = 44100) { return new Promise((res, rej) => { const oc = new (OAC())(2, 1, sr); const p = oc.decodeAudioData(ab, res, rej); if (p && p.catch) p.catch(rej); }); }
function renderOffline(oc) { return new Promise((res, rej) => { oc.oncomplete = e => res(e.renderedBuffer); const p = oc.startRendering(); if (p && p.then) p.then(res, rej); }); }

/* İşçi yardımcısı */
function DSP() {
  const w = new Worker('dsp-worker.js'); let id = 0; const wait = new Map();
  w.onmessage = e => { const d = e.data, h = wait.get(d.job); if (!h) return; if (d.type === 'progress') return h.prog && h.prog(d.p); wait.delete(d.job); d.type === 'error' ? h.rej(new Error(d.message)) : h.res(d); };
  w.onerror = e => { wait.forEach(h => h.rej(new Error(e.message || 'işçi hatası'))); wait.clear(); };
  return {
    call(msg, transfer, prog) { const job = ++id; return new Promise((res, rej) => { wait.set(job, { res, rej, prog }); w.postMessage(Object.assign({ job }, msg), transfer || []); }); },
    cancel() { w.postMessage({ type: 'cancel' }); wait.forEach((h, job) => h.res({ type: 'cancelled', job })); wait.clear(); },
    end() { w.terminate(); }
  };
}

/* İşlenmiş ses üret: [from,to] aralığı (giriş saniyesi) → AudioBuffer */
async function processRange(dsp, src, fx, from, to, opts = {}) {
  const sr = src.sampleRate;
  let L, R;
  if (fxNeedsStretch(fx)) {
    const r = await dsp.call({ type: 'stretch', from, to, rate: fx.rate, semi: fx.semi, formant: fx.formant && !fx.autoPitch }, [], opts.prog);
    if (r.type !== 'stretched') return null;
    L = r.L; R = r.R;
  } else {
    const a = Math.floor(from * sr), b = Math.min(src.length, Math.ceil(to * sr));
    L = src.getChannelData(0).slice(a, b); R = (src.numberOfChannels > 1 ? src.getChannelData(1) : src.getChannelData(0)).slice(a, b);
  }
  if (opts.cancelled && opts.cancelled()) return null;
  const tail = opts.tail ? Math.round(fxTail(fx) * sr) : 0;
  const oc = new (OAC())(2, L.length + tail, sr);
  const b = oc.createBuffer(2, L.length, sr); b.copyToChannel(L, 0); b.copyToChannel(R, 1);
  const s = oc.createBufferSource(); s.buffer = b;
  const g = buildGraph(oc); g.apply(fx, false); s.connect(g.input); g.output.connect(oc.destination); g.start(0); s.start(0);
  return renderOffline(oc);
}

/* ================= Ses motoru ================= */
const WebEngine = (() => {
  const fx = Object.assign({}, FX_DEFAULT, LS.get('gp-fx2', {}));
  fx.eq = (fx.eq && fx.eq.length === 10) ? fx.eq : FREQS.map(() => 0);
  // Sadece canlı motor: hazırlamalı motora artık hiç geçilmez (Eren'in isteği)
  let mode = 'live'; LS.set('gp-engine2', 'live');
  let duration = 0, pos = 0, playing = false, loadedId = null, curBlob = null;
  const L = { time() {}, end() {}, mode() {}, state() {}, busy() {}, decoded() {}, fxset() {}, hint() {} };
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  let autoBackT = 0, interrupted = null, wantPlay = false, reviving = false, tapArmed = false, interruptedOnce = false;
  const diag = [];
  function log(m) { diag.push(new Date().toTimeString().slice(0, 8) + ' ' + m); if (diag.length > 90) diag.shift(); }
  window.addEventListener('error', e => log('JS hata: ' + (e.message || '')));
  window.addEventListener('unhandledrejection', e => log('Hata: ' + ((e.reason && e.reason.message) || e.reason)));
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}

  /* ---- ortak: HTML ses elemanı (hazırlamalı motor ve iOS kilitleri için) ---- */
  let el = null, silent = null, primed = false, elQuiet = 0, heals = [];
  function silentUrl() {
    const sr = 8000, n = 800, b = new ArrayBuffer(44 + n * 2), v = new DataView(b);
    const w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
    return URL.createObjectURL(new Blob([b], { type: 'audio/wav' }));
  }
  function makeEl() {
    if (el) return;
    el = new Audio(); el.setAttribute('playsinline', ''); el.preload = 'auto';
    el.addEventListener('timeupdate', () => { if (mode !== 'render' || !seg) return; pos = seg.inStart + el.currentTime * seg.rate; L.time(pos); });
    el.addEventListener('ended', () => {
      if (mode !== 'render' || !seg) return;
      if (seg.full) { playing = false; L.end(); }
      else { waitFull = true; L.busy('Devamı hazırlanıyor…'); }
    });
    el.addEventListener('pause', () => { if (mode === 'render' && playing && !swapping && !waitFull && el.currentTime < el.duration - 0.2) { playing = false; L.state(); } });
    el.addEventListener('play', () => { if (mode === 'render' && !playing) { playing = true; L.state(); } });
    // iOS köprü öğesini bazen sebepsiz durdurur (bildirim sesi, kulaklık, kısa kesinti): ekran açıksa hemen tekrar başlat, durma
    el.addEventListener('pause', () => {
      if (mode !== 'live' || !bridge || !el.srcObject || !playing || Date.now() - elQuiet < 1500) return;
      if (document.hidden) return markInterrupted('ses öğesi durdu (arka plan)');
      const now = Date.now(); heals = heals.filter(t => now - t < 15000); if (heals.length >= 3) return markInterrupted('ses öğesi durmaya devam ediyor');
      heals.push(now); log('Ses öğesi kendiliğinden durdu, tekrar başlatılıyor');
      setTimeout(() => { if (!playing) return; if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {}); el.play().catch(e => markInterrupted('ses öğesi durdu: ' + e.message)); }, 120);
    });
  }

  /* ---- canlı motor ---- */
  let ctx = null, stretch = null, graph = null, initP = null, watchdog = 0;
  // iOS kilit ekranı sadece gerçekten çalan bir <audio> öğesini "oynatıcı" sayar. Web Audio sesini o öğeden geçiriyoruz;
  // böylece ileri/geri ve saniye kaydırma kilit ekranında çalışır. Sorun çıkarsa doğrudan hoparlöre döner.
  let bridge = null, bridgeOn = LS.get('gp-bridge', true);
  function bridgeOut() { return bridge && bridgeOn ? bridge : ctx.destination; }
  function bridgeFail(why) {
    if (!bridge) return; log('Kilit ekranı köprüsü kapandı: ' + why);
    try { graph.output.disconnect(bridge); } catch (e) {} try { graph.output.connect(ctx.destination); } catch (e) {}
    bridge = null; elQuiet = Date.now(); if (el && el.srcObject) { el.srcObject = null; }
  }
  function bridgePlay(force) {
    if (!bridge || mode !== 'live') return;
    makeEl();
    // başka uygulama sesi aldıktan sonra iOS'ta akış "donuk" kalır (öğe çalıyor görünür ama ses yok): akışı yeniden tak
    if (el.srcObject === bridge.stream && (el.paused || force)) { elQuiet = Date.now(); el.srcObject = null; }
    if (el.srcObject !== bridge.stream) { el.removeAttribute('src'); el.srcObject = bridge.stream; }
    el.play().catch(e => { if (e && e.name === 'AbortError') return; bridgeFail(e.message); }); // kendi pause'umuzun kestiği play hata sayılmaz
  }
  const newCtx = () => new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'playback' });
  function kick(c) { try { c.resume().catch(() => {}); const b = c.createBuffer(1, 1, c.sampleRate), s = c.createBufferSource(); s.buffer = b; s.connect(c.destination); s.start(0); } catch (e) {} } // klasik iOS kilidi
  function setupCtx(c) {
    ctx = c; log('AudioContext ' + ctx.sampleRate + ' Hz, ' + ctx.state);
    bridge = null; try { if (bridgeOn && ctx.createMediaStreamDestination && window.MediaStream) bridge = ctx.createMediaStreamDestination(); } catch (e) { bridge = null; }
    const me = ctx;
    ctx.onstatechange = () => { if (me !== ctx) return; log('AudioContext: ' + ctx.state);
      if (ctx.state === 'running' && !playing && interrupted && !document.hidden && Date.now() - interrupted.t < 5 * 60 * 1000) { setTimeout(comeBack, 200); return; } // kesinti bitti: kendiliğinden devam
      if (!playing || mode !== 'live') return;
      if (ctx.state === 'interrupted' || (ctx.state === 'suspended' && document.hidden)) markInterrupted('ses oturumu ' + ctx.state);
      else if (ctx.state === 'suspended') ctx.resume().catch(() => {}); };
  }
  // Yedek motor: iOS eski ses oturumunu geri vermezse, dokunuş anında açılmış yeni bir AudioContext hazır bekler.
  // Dokunuştan sonra (await içinde) açılan AudioContext iOS'ta sessiz kalır; asıl "devam tuşuna basınca çalmıyor" sebebi buydu.
  let spare = null;
  function unlockCtx() {
    if (ctx && ctx.state === 'closed') { stretch = null; graph = null; initP = null; vuA = null; ctx = null; }
    if (!ctx) { try { setupCtx(newCtx()); } catch (e) { log('AudioContext açılamadı'); return; } }
    if (ctx.state !== 'running') {
      ctx.resume().catch(e => log('resume: ' + e.message));
      if (!spare && ctx.state !== 'closed') {
        try { const sp = spare = newCtx(); kick(sp); setTimeout(() => { if (spare === sp) { spare = null; try { sp.close().catch(() => {}); } catch (e) {} } }, 10000); } catch (e) { spare = null; }
      }
    }
    kick(ctx);
  }
  let gestureT = 0;
  function unlock(auto) {
    if (!auto) gestureT = Date.now();
    try { if (navigator.audioSession && navigator.audioSession.type !== 'playback') navigator.audioSession.type = 'playback'; } catch (e) {}
    makeEl();
    if (!primed) { primed = true; silent = silent || silentUrl(); if (!el.src) { el.src = silent; el.play().then(() => { if (el.src === silent) el.pause(); }).catch(() => { primed = false; }); } }
    if (mode === 'live') {
      // Instagram/X sesi aldıktan sonra iOS ses oturumunu ancak dokunuş anında çalan gerçek bir <audio> ile geri verir
      try { if (!wk) { wk = new Audio(silent || (silent = silentUrl())); wk.setAttribute('playsinline', ''); } wk.currentTime = 0; wk.play().catch(() => {}); } catch (e) {}
      unlockCtx();
      if (bridge && el && (el.paused || el.srcObject !== bridge.stream)) { elQuiet = Date.now(); el.srcObject = null; el.removeAttribute('src'); el.srcObject = bridge.stream; el.play().then(() => { if (!playing) { elQuiet = Date.now(); el.pause(); } }).catch(() => {}); }
    }
  }
  let wk = null;
  function initLive() {
    if (initP) return initP;
    initP = (async () => {
      if (!ctx) unlockCtx();
      if (!ctx || !ctx.audioWorklet) throw new Error('AudioWorklet yok');
      await stretchLib();
      stretch = await Promise.race([window.SignalsmithStretch(ctx), new Promise((_, r) => setTimeout(() => r(new Error('motor 6 sn içinde açılmadı')), 6000))]);
      stretch.onprocessorerror = () => { log('canlı motor çöktü, yeniden başlatılıyor'); recover(); };
      if (!graph) { graph = buildGraph(ctx); graph.apply(fx, false); graph.start(0); graph.output.connect(bridgeOut());
        const sp = ctx.createChannelSplitter(2); graph.output.connect(sp); vuA = [ctx.createAnalyser(), ctx.createAnalyser()]; vuA.forEach((a, i) => { a.fftSize = 1024; sp.connect(a, i); }); }
      stretch.connect(graph.input);
      stretch.setUpdateInterval(0.08, t => {
        if (mode !== 'live') return;
        if (S) { if (S.seeking) return; streamTick(t); t += S.base; }
        pos = t; L.time(t); fadeTick();
        if (playing && duration && t >= duration - 0.04) { playing = false; stretch.schedule({ active: false }); L.end(); }
      });
      log('Canlı motor hazır');
    })();
    initP.catch(e => { log('Canlı motor: ' + e.message); initP = null; });
    return initP;
  }
  // ses dengeleme: şarkının ortalama gücünü ölç, herkes aynı seviyede çalsın (-16 dBFS RMS hedef)
  function loudness(a, b) {
    let e = 0, n = 0; const st = 3;
    for (let i = 0; i < a.length; i += st) { const v = (a[i] + b[i]) * 0.5; e += v * v; n++; }
    const db = 10 * Math.log10(e / Math.max(1, n) + 1e-12);
    return Math.max(-8, Math.min(7, -16 - db));
  }
  let duck = 1, vuA = null; const vuBuf = new Float32Array(1024);
  // sol/sağ kanal: [rms, tepe]
  function levels() {
    if (!vuA || !playing) return null;
    return vuA.map(a => { a.getFloatTimeDomainData(vuBuf); let e = 0, pk = 0; for (let i = 0; i < vuBuf.length; i++) { const v = vuBuf[i]; e += v * v; const q = v < 0 ? -v : v; if (q > pk) pk = q; } return [Math.sqrt(e / vuBuf.length), pk]; });
  }
  function fadeTick() {
    if (!graph || mode !== 'live') return;
    let f = duck;
    if (fx.xfade > 0 && duration && playing) { const rem = (duration - pos) / (fx.rate || 1); if (rem < fx.xfade) f *= Math.max(0, rem / fx.xfade); const st = pos / (fx.rate || 1); if (st < 0.8) f *= 0.3 + st / 0.8 * 0.7; }
    graph.setFade(f);
  }
  const params = () => ({ rate: fx.rate, semitones: fx.semi, formantCompensation: fx.formant && !fx.autoPitch, formantBaseHz: 0 });  // Auto Pitch: plak gibi bütün ses (vokal rengi dahil) kayar
  /* ---- hazırlamalı motor ---- */
  let dsp = null, src = null, seg = null, job = 0, waitFull = false, swapping = false, origUrl = null, dirtyT = 0, applyBusy = false;
  const urls = new Set();
  function setSeg(s, at, autoplay) {
    const old = seg; seg = s; swapping = true;
    if (el.srcObject) el.srcObject = null;
    el.src = s.url;
    const go = () => {
      try { el.currentTime = Math.max(0, (at - s.inStart) / s.rate); } catch (e) {}
      swapping = false;
      if (autoplay) el.play().catch(e => { log('oynatma reddedildi: ' + e.message); playing = false; L.state(); L.busy(null); });
      if (old && old.url !== origUrl && old.url !== s.url) { URL.revokeObjectURL(old.url); urls.delete(old.url); }
    };
    el.addEventListener('loadedmetadata', go, { once: true });
    el.load();
  }
  async function prepare(at, autoplay) {
    const my = ++job; waitFull = false;
    if (dsp) dsp.cancel();
    if (fxNeutral(fx)) { setSeg({ url: origUrl, inStart: 0, rate: 1, full: true }, at, autoplay); L.busy(null); return; }
    L.busy(seg ? 'Uygulanıyor…' : 'Ses hazırlanıyor…');
    const stale = () => my !== job;
    try {
      const qTo = Math.min(duration, at + 18 * fx.rate);
      const q = await processRange(dsp, src, fx, at, qTo, { cancelled: stale, tail: qTo >= duration - 0.01 });
      if (!q || stale()) return;
      const qUrl = URL.createObjectURL(wavBlob(q)); urls.add(qUrl);
      const full = qTo >= duration - 0.01;
      const p = seg && playing ? curPos() : at;
      setSeg({ url: qUrl, inStart: at, rate: fx.rate, full, end: qTo }, Math.max(at, Math.min(p, qTo - 0.5)), autoplay || playing);
      L.busy(null);
      if (full) return;
      const f = await processRange(dsp, src, fx, 0, duration, { cancelled: stale, tail: true });
      if (!f || stale()) return;
      const fUrl = URL.createObjectURL(wavBlob(f)); urls.add(fUrl);
      const wasWaiting = waitFull; waitFull = false;
      setSeg({ url: fUrl, inStart: 0, rate: fx.rate, full: true }, curPos(), playing || wasWaiting);
      L.busy(null);
    } catch (e) { if (!stale()) { log('Hazırlama hatası: ' + e.message); L.busy(null); } }
  }
  const curPos = () => plain ? (pl.currentTime || 0) : seg ? seg.inStart + (el.currentTime || 0) * seg.rate : pos;

  async function loadRender(id, blob, cancelled) {
    makeEl();
    if (!dsp) dsp = DSP();
    dsp.cancel(); job++;
    const ab = await blob.arrayBuffer(); if (cancelled()) return false;
    src = await decodeAt(ab); if (cancelled()) return false;
    duration = src.duration; pos = 0;
    const L0 = src.getChannelData(0).slice(), R0 = (src.numberOfChannels > 1 ? src.getChannelData(1) : src.getChannelData(0)).slice();
    fx._norm = loudness(L0, R0);
    try { L.decoded(id, L0, R0, src.sampleRate); } catch (e) { log('dalga: ' + e.message); }
    await dsp.call({ type: 'load', L: L0, R: R0, sr: src.sampleRate }, [L0.buffer, R0.buffer]);
    if (cancelled()) return false;
    if (origUrl) URL.revokeObjectURL(origUrl);
    origUrl = URL.createObjectURL(blob);
    urls.forEach(u => URL.revokeObjectURL(u)); urls.clear(); seg = null;
    loadedId = id;
    log('Şarkı hazır (' + Math.round(duration) + ' sn, hazırlamalı)');
    return true;
  }

  /* ---- canlıdan hazırlamalıya geçiş ---- */
  async function toRender() {
    if (mode === 'render') return;
    const at = pos, id = loadedId, wasPlaying = playing;
    mode = 'render'; LS.set('gp-engine2', 'render'); log('Hazırlamalı motora geçildi');
    try { stretch && stretch.schedule({ active: false }); } catch (e) {}
    playing = false; L.mode();
    if (!curBlob || !id) return;
    const ok = await loadRender(id, curBlob, () => false);
    if (ok) { playing = wasPlaying; prepare(at, wasPlaying); }
  }

  /* ---- genel API ---- */

  /* ---- akışlı çözme: uzun MP3/WAV şarkılar parça parça çözülür, efektler (hız, ton, yankı…) aynen çalışır,
     hafızada sadece ~1 dakikalık ses tutulur (50 dk'lık şarkı iPhone'u çökertmesin) ---- */
  const STREAM_MIN = 24 * 1024 * 1024, LONG_SEC = 18 * 60, IDX = new WeakMap();
  // dosyanın süresi (her biçim): ses öğesinin üst bilgisi
  function probeDur(blob) {
    return new Promise(res => {
      const a = new Audio(), u = URL.createObjectURL(blob); let done = false;
      const fin = d => { if (done) return; done = true; try { a.removeAttribute('src'); a.load(); } catch (e) {} URL.revokeObjectURL(u); res(d); };
      a.preload = 'metadata'; a.onloadedmetadata = () => fin(isFinite(a.duration) ? a.duration : 0); a.onerror = () => fin(0);
      setTimeout(() => fin(0), 5000); a.src = u;
    });
  }
  let S = null;
  async function mp3Index(blob) {
    let p = 0;
    const h = new Uint8Array(await blob.slice(0, 10).arrayBuffer());
    if (h[0] === 0x49 && h[1] === 0x44 && h[2] === 0x33) p = 10 + ((h[6] & 127) << 21 | (h[7] & 127) << 14 | (h[8] & 127) << 7 | (h[9] & 127)) + (h[5] & 0x10 ? 10 : 0);
    const BR1 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], BR2 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160];
    const SRT = [[11025, 12000, 8000], null, [22050, 24000, 16000], [44100, 48000, 32000]];
    const CH = 1 << 20; let buf = null, b0 = 0, fsr = 0, spf = 0, n = 0, offs = new Uint32Array(1 << 16), miss = 0;
    while (p + 4 <= blob.size) {
      if (!buf || p + 4 > b0 + buf.length) { b0 = p; buf = new Uint8Array(await blob.slice(p, Math.min(blob.size, p + CH)).arrayBuffer()); if (buf.length < 4) break; }
      const i = p - b0, x1 = buf[i + 1], x2 = buf[i + 2]; let len = 0;
      if (buf[i] === 0xFF && (x1 & 0xE0) === 0xE0) {
        const ver = (x1 >> 3) & 3, lay = (x1 >> 1) & 3, bri = x2 >> 4, sri = (x2 >> 2) & 3;
        if (ver !== 1 && lay === 1 && bri > 0 && bri < 15 && sri < 3) {
          const sr = SRT[ver][sri];
          if (!fsr || sr === fsr) { len = ((ver === 3 ? 144 : 72) * (ver === 3 ? BR1 : BR2)[bri] * 1000 / sr | 0) + ((x2 >> 1) & 1); if (!fsr) { fsr = sr; spf = ver === 3 ? 1152 : 576; } }
        }
      }
      if (len > 4) { if (n + 1 >= offs.length) { const o2 = new Uint32Array(offs.length * 2); o2.set(offs); offs = o2; } offs[n++] = p; p += len; miss = 0; }
      else { p++; if (n && ++miss > 1e6) break; }
    }
    if (n < 200) return null;
    offs[n] = Math.min(p, blob.size);
    return { kind: 'mp3', blob, offs, n, spu: spf / fsr, cu: Math.ceil(15 * fsr / spf),
      slice: (a, b) => blob.slice(offs[a], offs[b]).arrayBuffer() };
  }
  async function wavIndex(blob) {
    const v = new DataView(await blob.slice(0, Math.min(blob.size, 1 << 16)).arrayBuffer());
    if (v.byteLength < 44 || v.getUint32(0) !== 0x52494646 || v.getUint32(8) !== 0x57415645) return null;
    let o = 12, ch = 0, sr = 0, bits = 0, fmt = 0, dataOff = 0, dataLen = 0;
    while (o + 8 <= v.byteLength) {
      const id = v.getUint32(o), len = v.getUint32(o + 4, true);
      if (id === 0x666d7420) { fmt = v.getUint16(o + 8, true); ch = v.getUint16(o + 10, true); sr = v.getUint32(o + 12, true); bits = v.getUint16(o + 22, true); }
      if (id === 0x64617461) { dataOff = o + 8; dataLen = Math.min(len, blob.size - dataOff); break; }
      o += 8 + len + (len & 1);
    }
    if (!dataOff || !sr || !ch) return null;
    const ba = ch * bits / 8, n = Math.floor(dataLen / ba);
    const head = new Uint8Array(blob.size >= dataOff ? dataOff : 44); head.set(new Uint8Array(v.buffer, 0, dataOff));
    return { kind: 'wav', blob, n, spu: 1 / sr, cu: 15 * sr,
      slice: async (a, b) => {
        const body = new Uint8Array(await blob.slice(dataOff + a * ba, dataOff + b * ba).arrayBuffer());
        const out = new Uint8Array(dataOff + body.length); out.set(head); out.set(body, dataOff);
        const dv = new DataView(out.buffer); dv.setUint32(4, out.length - 8, true); dv.setUint32(dataOff - 4, body.length, true);
        return out.buffer;
      } };
  }
  async function streamOpen(blob) {
    if (IDX.has(blob)) return Object.assign({}, IDX.get(blob));
    L.busy('Uzun şarkı hazırlanıyor…');
    let st = null;
    try { st = (await wavIndex(blob)) || (await mp3Index(blob)); } catch (e) { log('akış dizini: ' + e.message); }
    L.busy(null);
    if (st) IDX.set(blob, st);
    return st ? Object.assign({}, st) : null;
  }
  function alignAt(tail, Lc, Rc, exp) {
    const T = tail.length; let te = 0; for (let i = 0; i < T; i++) te += tail[i] * tail[i];
    if (te < 1e-4) return Math.max(0, Math.min(Lc.length, exp));
    const lo = Math.max(T, exp - 3000), hi = Math.min(Lc.length - 1, exp + 3000); if (lo > hi) return Math.max(0, Math.min(Lc.length, exp));
    const sc = o => { let a = 0, e = 0; for (let i = 0; i < T; i += 2) { const k = o - T + i, m = (Lc[k] + Rc[k]) * 0.5; a += m * tail[i]; e += m * m; } return a / Math.sqrt(e + 1e-9); };
    let best = exp, bv = -Infinity;
    for (let o = lo; o <= hi; o += 3) { const q = sc(o); if (q > bv) { bv = q; best = o; } }
    for (let o = Math.max(lo, best - 3); o <= Math.min(hi, best + 3); o++) { const q = sc(o); if (q > bv) { bv = q; best = o; } }
    return best;
  }
  async function streamChunk() {
    const s = S; if (!s || s.busy || s.next >= s.n) return; s.busy = true;
    const gen = s.gen, a = s.next, b = Math.min(s.n, a + s.cu), a0 = s.kind === 'mp3' ? Math.max(0, a - 12) : a;
    try {
      const ab = await s.slice(a0, b);
      const buf = await new Promise((res, rej) => { const p = ctx.decodeAudioData(ab, res, rej); if (p && p.catch) p.catch(rej); });
      if (s !== S || gen !== s.gen) return;
      const Lc = buf.getChannelData(0), Rc = buf.numberOfChannels > 1 ? buf.getChannelData(1) : Lc;
      const exp = Math.round((a - a0) * s.spu * buf.sampleRate);
      const o = s.tail && a0 < a ? alignAt(s.tail, Lc, Rc, exp) : Math.min(exp, Lc.length);
      const l2 = Lc.slice(o), r2 = Rc === Lc ? l2.slice() : Rc.slice(o);
      if (l2.length) {
        const T = 2048, tl = new Float32Array(T);
        for (let i = 0; i < T; i++) { const k = l2.length - T + i; tl[i] = k >= 0 ? (l2[k] + r2[k]) * 0.5 : 0; }
        s.tail = tl;
        if (!s.norm) { s.norm = true; fx._norm = loudness(l2, r2); try { graph.apply(fx, true); } catch (e) {} }
        waveFeed(s, l2, r2, buf.sampleRate, (s.base + (s.endT || 0)));
        const end = await stretch.addBuffers([l2, r2], [l2.buffer, r2.buffer]);
        if (s === S && gen === s.gen) s.endT = end;
      }
      s.next = b;
    } catch (e) { log('akış parçası: ' + e.message); if (gen === s.gen) { s.next = b; s.tail = null; } }
    finally { s.busy = false; }
  }
  // uzun şarkıda ses dalgası: her parçadan 400 Hz'lik tepe zarfı, çaldıkça dolar
  function waveFeed(s, l, r, sr, t0) {
    try {
      const W = 400; if (!s.wA) { const n = Math.ceil(s.n * s.spu * W) + W; s.wA = new Float32Array(n); s.wB = new Float32Array(n); }
      const st = sr / W, i0 = Math.round(t0 * W), m = Math.floor(l.length / st);
      for (let i = 0; i < m && i0 + i < s.wA.length; i++) {
        const j0 = Math.floor(i * st), j1 = Math.floor((i + 1) * st); let pa = 0, pb = 0, sa = 0;
        for (let j = j0; j < j1; j += 2) { const x = l[j], y = r[j]; if (Math.abs(x) > Math.abs(pa)) pa = x; if (Math.abs(y) > Math.abs(pb)) pb = y; sa += x; }
        s.wA[i0 + i] = (i & 1) ? -Math.abs(pa) : Math.abs(pa); s.wB[i0 + i] = (i & 1) ? -Math.abs(pb) : Math.abs(pb);
      }
      const now = Date.now(); if (!s.wT || now - s.wT > 4000) { s.wT = now; L.decoded(loadedId || s.id, s.wA, s.wB, W); }
    } catch (e) {}
  }
  async function streamStart(t) {
    const s = S; if (!s) return;
    s.gen = (s.gen || 0) + 1;
    while (s.busy) await sleep(15);
    const u = Math.max(0, Math.min(s.n - 1, Math.floor(t / s.spu)));
    s.next = u; s.tail = null; s.base = u * s.spu; s.startT = 0; s.endT = 0; s.dropT = 0;
    await stretch.dropBuffers();
    await streamChunk(); await streamChunk();
  }
  function streamTick(t) {
    const s = S; if (!s || s.seeking) return;
    if (!s.busy && s.next < s.n && s.endT - t < 40 * Math.max(1, fx.rate || 1)) streamChunk();
    if (t - s.dropT > 25) { s.dropT = t; Promise.resolve(stretch.dropBuffers(Math.max(0, t - 12))).then(r => { if (r && s === S) s.startT = r.start || 0; }).catch(() => {}); }
  }
  /* ---- uzun şarkılar (≈20 dk+): tamamını çözmek iPhone hafızasını patlatır → düz oynatıcı ---- */
  let pl = null, plain = false, plUrl = null;
  async function loadPlain(id, blob) {
    if (!pl) {
      pl = new Audio(); pl.setAttribute('playsinline', ''); pl.preload = 'metadata';
      pl.addEventListener('timeupdate', () => { if (!plain) return; pos = pl.currentTime || 0; L.time(pos); });
      pl.addEventListener('ended', () => { if (!plain) return; playing = false; L.end(); });
    }
    try { if (el && !el.paused) el.pause(); } catch (e) {}
    try { if (stretch && ctx) stretch.schedule({ active: false, output: ctx.currentTime }); } catch (e) {}
    if (plUrl) URL.revokeObjectURL(plUrl); plUrl = URL.createObjectURL(blob); pl.src = plUrl;
    await new Promise(r => { const d = () => r(); pl.addEventListener('loadedmetadata', d, { once: true }); pl.addEventListener('error', d, { once: true }); setTimeout(d, 6000); });
    duration = isFinite(pl.duration) ? pl.duration : 0; pos = 0; plain = true; loadedId = id;
    log('Şarkı hazır (' + Math.round(duration) + ' sn, uzun şarkı: düz oynatıcı, efektsiz)');
    return true;
  }
  async function load(id, blob, cancelled) {
    if (plain) { try { pl.pause(); } catch (e) {} plain = false; }
    S = null;
    let big = false;
    if (blob && blob.size > STREAM_MIN) { const d = await probeDur(blob); big = d > 0 ? d > LONG_SEC : blob.size > 120 * 1024 * 1024; if (cancelled()) return false; }
    if (big && mode === 'render') { mode = 'live'; try { L.mode(); } catch (e) {} }
    curBlob = blob; playing = false; loadedId = null; duration = 0; pos = 0; clearTimeout(watchdog);
    if (mode === 'render') {
      if (el && !el.paused) { swapping = true; el.pause(); swapping = false; }
      return loadRender(id, blob, cancelled);
    }
    if (ctx && !(await ctxRunning(700))) freshCtx();
    try { await initLive(); }
    catch (e) { freshCtx(); try { await initLive(); } catch (e2) { log('Canlı motor açılamadı: ' + e2.message); throw new Error('motor'); } }
    stretch.schedule({ active: false }); await stretch.dropBuffers();
    if (big) {
      const st = await streamOpen(blob); if (cancelled()) return false;
      if (!st) return loadPlain(id, blob);
      S = st; S.id = id; duration = S.n * S.spu; pos = 0;
      await streamStart(0); if (cancelled() || !S) return false;
      stretch.schedule({ input: 0, output: ctx.currentTime, active: false });
      loadedId = id; log('Şarkı hazır (' + Math.round(duration) + ' sn, canlı, parça parça)');
      return true;
    }
    let ab = await blob.arrayBuffer(); if (cancelled()) return false;
    let buf;
    try { buf = await new Promise((res, rej) => { const p = ctx.decodeAudioData(ab, res, rej); if (p && p.catch) p.catch(rej); }); }
    catch (e) { log('çözümleme hatası'); throw e; }
    if (cancelled()) return false;
    // Tek parça halinde ver: kütüphane parça sınırlarında taşma hatası veriyor
    const a = buf.getChannelData(0).slice(), b = buf.numberOfChannels > 1 ? buf.getChannelData(1).slice() : a.slice(), sr0 = buf.sampleRate;
    duration = buf.duration; buf = null;   // çözülmüş sesi hemen bırak: iPhone hafızası (uygulama arka planda kapanmasın)
    fx._norm = loudness(a, b); graph.apply(fx, true);
    try { L.decoded(id, a, b, sr0); } catch (e) { log('dalga: ' + e.message); }
    await stretch.addBuffers([a, b], [a.buffer, b.buffer]);
    if (cancelled()) return false;
    stretch.schedule({ input: 0, output: ctx.currentTime, active: false });
    loadedId = id; log('Şarkı hazır (' + Math.round(duration) + ' sn, canlı)');
    return true;
  }
  function play() {
    if (!loadedId) return;
    log('Oynat: ses ' + (ctx ? ctx.state : 'yok') + ', köprü ' + (bridge ? (el && el.srcObject === bridge.stream ? (el.paused ? 'durmuş' : 'çalıyor') : 'takılı değil') : 'kapalı') + (reviving ? ', ses açılıyor' : '') + (S ? ', parça parça' : ''));
    if (plain) { playing = true; pl.play().then(() => L.state()).catch(e => { log('oynatma: ' + e.message); playing = false; L.state(); }); return; }
    if (mode === 'render') {
      playing = true;
      if (!seg) { prepare(pos >= duration - 0.2 ? 0 : pos, true); return; }
      if (seg.full && curPos() >= duration - 0.2) { prepare(0, true); return; }
      el.play().catch(e => { log('oynatma: ' + e.message); playing = false; L.state(); });
      return;
    }
    if (interruptedOnce && ctx && !reviving && Date.now() - gestureT < 1500) {
      log('Kesinti sonrası dokunuş: yepyeni ses motoru kuruluyor'); interruptedOnce = false; freshCtx();
    }
    if (!stretch || !ctx || ctx.state !== 'running') {
      if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {});
      wantPlay = true; if (reviving) { L.busy('Ses açılıyor…'); return; } reviving = true; L.busy('Ses açılıyor…');
      revive().then(ok => { reviving = false; L.busy(null); if (ok && wantPlay) startLive(); else if (!ok) { playing = false; L.state(); needTap(); } });
      return;
    }
    startLive();
  }
  function startLive() {
    wantPlay = false; interrupted = null;
    if (pos >= duration - 0.1) seek(0);
    stretch.schedule(Object.assign({ active: true, output: ctx.currentTime + 0.03 }, params()));
    playing = true; bridgePlay(!!interruptedOnce); interruptedOnce = false; L.state();
    arm();
  }
  /* ---- kesinti (Instagram, arama, başka uygulama sesi) ve geri dönüş ---- */
  function markInterrupted(why) {
    if (!playing || mode !== 'live') return;
    log('Kesinti: ' + why);
    interrupted = { at: pos, t: Date.now() }; interruptedOnce = true;
    clearTimeout(watchdog); playing = false;
    try { if (stretch) stretch.schedule({ active: false, output: ctx.currentTime }); } catch (e) {}
    L.state();
  }
  async function ctxRunning(ms) {
    if (!ctx) return false; if (ctx.state === 'running') return true;
    try { await Promise.race([ctx.resume(), sleep(ms || 700)]); } catch (e) {}
    return ctx.state === 'running';
  }
  // takılı kalan ses oturumunu at, yepyeni bir AudioContext kur
  function freshCtx() {
    log('Ses motoru sıfırdan kuruluyor' + (spare ? ' (yedek motorla)' : ''));
    try { if (stretch) stretch.disconnect(); } catch (e) {}
    if (ctx) { const old = ctx; ctx = null; old.onstatechange = null; try { if (old.state !== 'closed') old.close().catch(() => {}); } catch (e) {} }
    stretch = null; graph = null; initP = null; bridge = null; vuA = null;
    elQuiet = Date.now(); if (el && el.srcObject) { try { el.pause(); } catch (e) {} el.srcObject = null; }
    if (spare && spare.state !== 'closed') { const c = spare; spare = null; setupCtx(c); kick(c); } else unlockCtx();
  }
  async function revive() {
    const id = loadedId, blob = curBlob, at = pos;
    // kendiliğinden dönüşte eski oturuma daha uzun şans ver: dokunuşsuz kurulan yeni motor iOS'ta sessiz kalabilir
    if (!(await ctxRunning(Date.now() - autoBackT < 8000 ? 2200 : spare ? 450 : 700))) { freshCtx(); if (!(await ctxRunning(900))) return false; }
    if (!stretch && id && blob) {
      try { const ok = await load(id, blob, () => false); if (!ok) return false; } catch (e) { return false; }
      seek(at);
    }
    return !!stretch;
  }
  // iPhone sesi ancak bir dokunuşla açmaya izin veriyorsa: bir sonraki dokunuşta devam et
  function needTap() {
    L.hint('Müziğe devam etmek için ekrana dokun');
    if (tapArmed) return; tapArmed = true;
    const go = () => {
      ['touchend', 'pointerup', 'click'].forEach(e => document.removeEventListener(e, go, true)); tapArmed = false;
      unlock();
      setTimeout(() => { if (wantPlay && !playing && !reviving) play(); }, 350);
    };
    ['touchend', 'pointerup', 'click'].forEach(e => document.addEventListener(e, go, true));
  }
  function comeBack(force) {
    if ((document.hidden && !force) || mode !== 'live') return;
    if (playing) {
      if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {}); if (el && bridge && el.srcObject === bridge.stream && el.paused) bridgePlay(true); arm();
      const p0 = pos, e0 = el && el.srcObject ? el.currentTime : -1;
      setTimeout(() => {
        if (!playing || document.hidden) return;
        const deadPos = Math.abs(pos - p0) < 0.4, deadEl = e0 >= 0 && el && el.srcObject && Math.abs(el.currentTime - e0) < 0.4 && !noStall;
        if (!deadPos && !deadEl) return;
        log('Geri dönünce ses akmıyor (' + (deadPos ? 'motor' : 'köprü') + ' duruk), yeniden başlatılıyor');
        clearTimeout(watchdog); tries = 0; recover();
      }, 1300);
      return;
    }
    if (!interrupted || !loadedId) return;
    const it = interrupted; interrupted = null;
    if (Date.now() - it.t > 30 * 60 * 1000) return;
    log('Geri dönüldü, şarkı kaldığı yerden kendiliğinden devam ediyor');
    pos = it.at; try { if (stretch) seek(it.at); } catch (e) {}
    // dokunuş beklemeden ses oturumunu geri iste: daha önce dokunuşla çalmış <audio> öğeleri iOS'ta tekrar çalabilir
    autoBackT = Date.now(); unlock(true); wantPlay = true; play();
    // iPhone sesi hemen vermezse birkaç kez daha dene (Instagram sesi bırakması bir an sürebilir)
    let n = 0; const again = () => { if (playing || !wantPlay || (document.hidden && !force) || ++n > 4) return; log('Kendiliğinden devam: tekrar deneniyor (' + n + ')'); unlock(true); if (!reviving) play(); setTimeout(again, 1500); };
    setTimeout(again, 1500);
  }
  // Bekçi: ses ilerlemiyorsa önce sesi uyandır, olmazsa canlı motoru yeniden kur (hazırlamalıya ASLA geçme)
  let tries = 0, stalls = [], noStall = false;
  function arm() {
    const p0 = pos, e0 = el && el.srcObject ? el.currentTime : -1; clearTimeout(watchdog);
    watchdog = setTimeout(async () => {
      if (playing && !document.hidden && !noStall && Math.abs(pos - p0) >= 0.3 && e0 >= 0 && el && bridge && el.srcObject === bridge.stream && Math.abs(el.currentTime - e0) < 0.3) {
        const now = Date.now(); stalls = stalls.filter(t => now - t < 30000); stalls.push(now);
        if (stalls.length > 2) { noStall = true; log('Köprü saati ilerlemiyor gibi görünüyor, bu kontrol kapatıldı'); }
        else { log('Ses köprüsü donmuş (motor çalışıyor, ses çıkmıyor), yeniden takılıyor'); bridgePlay(true); arm(); return; } }
      if (!playing || Math.abs(pos - p0) >= 0.3) { tries = 0; if (playing) arm(); return; } // çaldığı sürece nöbet tutar (şarkı ortasında takılmayı da yakalar)
      if (document.hidden || (S && S.seeking) || recovering) { arm(); return; } // arka planda/sararken motoru yıkma
      log('Canlı motor ilerlemiyor (ses ' + (ctx && ctx.state) + '), deneme ' + (tries + 1));
      tries++;
      if (tries <= 2 && (await ctxRunning(600))) { if (stretch) stretch.schedule(Object.assign({ input: pos - (S ? S.base : 0), output: ctx.currentTime + 0.05, active: true }, params())); bridgePlay(); arm(); }
      else { tries = 0; recover(); }
    }, 2400);
  }
  let recovering = false;
  async function recover() {
    if (recovering || !curBlob || !loadedId) return; recovering = true;
    const at = pos, id = loadedId, was = playing, blob = curBlob;
    L.busy('Motor tazeleniyor');
    try {
      // iOS kesintiden sonra AudioContext'i "running" gösterip sessiz bırakabiliyor: her zaman yepyeni motor kur
      freshCtx();
      if (!(await ctxRunning(900))) { playing = false; wantPlay = was; L.busy(null); recovering = false; L.state(); if (was) needTap(); return; }
      const ok = await load(id, blob, () => false);
      if (ok) { seek(at); if (was) play(); }
    } catch (e) { log('Yeniden kurulamadı: ' + e.message); }
    L.busy(null); recovering = false; L.state();
  }
  function pause() {
    clearTimeout(watchdog); playing = false; waitFull = false; wantPlay = false; interrupted = null;
    if (plain) { pl.pause(); return; }
    if (mode === 'render') { if (el) el.pause(); L.busy(null); return; }
    if (stretch) stretch.schedule({ active: false, output: ctx.currentTime });
    if (bridge && el && el.srcObject) el.pause();
  }
  function seek(t) {
    t = Math.max(0, Math.min(duration, t)); pos = t;
    if (plain) { try { pl.currentTime = t; } catch (e) {} return; }
    if (mode === 'render') {
      if (seg && (seg.full || (t >= seg.inStart && t < seg.end - 0.5))) { try { el.currentTime = (t - seg.inStart) / seg.rate; } catch (e) {} }
      else if (loadedId) prepare(t, playing);
      return;
    }
    if (S && stretch) {
      const tau = t - S.base;
      if (tau >= (S.startT || 0) && tau < S.endT - 1.5) { stretch.schedule(Object.assign({ input: tau, output: ctx.currentTime, active: playing }, params())); return; }
      const s0 = S; s0.seeking = true; stretch.schedule({ active: false, output: ctx.currentTime });
      streamStart(t).then(() => { if (S !== s0) return; s0.seeking = false; stretch.schedule(Object.assign({ input: t - s0.base, output: ctx.currentTime + 0.03, active: playing }, params())); })
        .catch(e => { s0.seeking = false; log('sarma: ' + e.message); });
      return;
    }
    if (stretch) stretch.schedule(Object.assign({ input: t, output: ctx.currentTime, active: playing }, params()));
  }
  document.addEventListener('visibilitychange', () => { log('Uygulama ' + (document.hidden ? 'arka planda' : 'önde') + ': ses ' + (ctx ? ctx.state : 'yok') + ', ' + (playing ? 'çalıyor' : 'durmuş') + (interrupted ? ', kesinti var' : '') + (el && el.srcObject ? (el.paused ? ', köprü durmuş' : ', köprü çalıyor') : '')); if (document.hidden) { if (playing && ctx && ctx.state !== 'running') markInterrupted('arka plan'); } else setTimeout(comeBack, 250); });
  window.addEventListener('pageshow', () => setTimeout(comeBack, 250));
  window.addEventListener('focus', () => setTimeout(comeBack, 250));

  // Auto Pitch: açıkken ton hıza bağlı (plak gibi). Elle ton ayarlanırsa kendiliğinden kapanır.
  function pitchLink(p) {
    const was = !!fx.autoPitch, on = 'autoPitch' in p ? !!p.autoPitch : was;
    if (on) {
      if ('semi' in p && !('rate' in p) && !('autoPitch' in p)) { p.autoPitch = false; try { toast('Auto Pitch kapandı, ton artık elle'); } catch (e) {} }
      else if ('rate' in p || 'semi' in p || !was) p.semi = Math.round(1200 * Math.log2(Math.max(0.25, 'rate' in p ? p.rate : fx.rate))) / 100;
    } else if (was && !('semi' in p)) p.semi = 0;
    return p;
  }
  function setFx(patch, quiet) {
    patch = pitchLink(Object.assign({}, patch));
    Object.assign(fx, patch); LS.set('gp-fx2', fx);
    if (!quiet) try { L.fxset(); } catch (e) {}
    if (mode === 'live') {
      if (graph) graph.apply(fx, true);
      if (stretch && playing) stretch.schedule(Object.assign({ output: ctx.currentTime + 0.02 }, params()));
    } else if (loadedId) {
      clearTimeout(dirtyT);
      L.busy(playing ? 'Uygulanıyor…' : null);
      dirtyT = setTimeout(() => { if (playing || seg) prepare(curPos(), playing); }, 380);
    }
  }
  // radyo sesleri (jingle, parazit, saat sinyali) için ayrı çıkış
  let auxN = null;
  // kilit ekranında da duyulsun: köprü (kilit ekranı oynatıcısı) çalıyorsa ondan, değilse doğrudan hoparlöre
  let auxTo = null;
  function aux() {
    unlockCtx(); if (!ctx) return null;
    if (!auxN || auxN.context !== ctx) { auxN = ctx.createGain(); auxTo = null; }
    const to = bridge && bridgeOn && el && el.srcObject === bridge.stream && !el.paused ? bridge : ctx.destination;
    if (to !== auxTo) { try { auxN.disconnect(); } catch (e) {} auxN.connect(to); auxTo = to; }
    return auxN;
  }
  function setDuck(v) { duck = v; fadeTick(); if (mode === 'render' && el) { try { el.volume = Math.max(0, Math.min(1, v)); } catch (e) {} } }
  function refresh() { if (graph) graph.apply(fx, true); if (mode === 'render' && loadedId && (playing || seg)) { clearTimeout(dirtyT); dirtyT = setTimeout(() => prepare(curPos(), playing), 380); } }
  function setMode() {}
  function info() {
    return { mode, ctx: ctx ? ctx.state + ' · ' + ctx.sampleRate + ' Hz' : 'kullanılmıyor', motor: !!stretch,
      session: navigator.audioSession ? navigator.audioSession.type : 'yok', ua: navigator.userAgent.replace(/^Mozilla\/5\.0 /, ''), events: diag.slice() };
  }
  return {
    // iPhone uygulaması (yerel kabuk) "ses geri geldi" dediğinde: kesintiden önce çalıyorsa kaldığı yerden devam
    nativeBack(force) { log('iPhone uygulaması: geri dönüş' + (force ? ' (kesinti bitti)' : '')); comeBack(!!force); },
    fx, unlock, load, play, pause, seek, setFx, setMode, info, log, setDuck, aux, get ctx() { return ctx; }, get duck() { return duck; }, refresh, levels, get bridge() { return !!bridge; }, get bridgeActive() { return !!(bridge && mode === 'live' && el && el.srcObject); }, setBridge(v) { LS.set('gp-bridge', v); location.reload(); },
    on(ev, fn) { L[ev] = fn; },
    get mode() { return mode; }, get duration() { return duration; }, get pos() { return mode === 'render' && seg ? curPos() : pos; },
    get playing() { return playing; }, get loadedId() { return loadedId; }
  };
})();

/* ================= iPhone uygulaması: yerel ses motoru =================
   IPA içinde çalma işini iPhone'un kendi motoru (AVAudioEngine) yapar: kilit ekranı, ileri/geri,
   Instagram'dan dönüş, arka planda sıradaki şarkı. Şarkı dosyası bir kez telefona kopyalanır. */
const NATIVE_AUDIO = IOSAPP && !!(window.gpNative && gpNative.audio >= 2);
function makeNativeEngine(W) {
  const fx = W.fx, L = { time() {}, end() {}, mode() {}, state() {}, busy() {}, decoded() {}, fxset() {}, hint() {} };
  const post = m => { try { window.webkit.messageHandlers.gp.postMessage(m); } catch (e) {} };
  const have = new Set(); let helloed = null, cur = null;
  let loadedId = null, duration = 0, pos = 0, playing = false, duck = 1, lv = null, rq = 0, nearT = 0;
  const waits = new Map(), puts = new Map();
  const log = m => W.log(m);
  const ext = b => (b && b.type && b.type.split('/')[1] || 'mp3').replace('mpeg', 'mp3').replace('x-m4a', 'm4a').replace('x-wav', 'wav').replace('wave', 'wav').replace(/[^a-z0-9]/g, '').slice(0, 5) || 'mp3';
  const keyOf = (id, blob) => String(id).replace(/[^\w-]/g, '_') + '-' + (blob ? blob.size : 0);
  const b64 = b => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => { const s = String(r.result); res(s.slice(s.indexOf(',') + 1)); }; r.onerror = () => rej(r.error); r.readAsDataURL(b); });
  const fxOut = () => { const o = {}; for (const k in fx) { const v = fx[k]; if (typeof v !== 'function') o[k] = v; } return o; };
  const sendFx = () => post({ t: 'fx', fx: fxOut() });

  function ev(t, d) {
    if (t === 'hello') { (d.keys || []).forEach(k => have.add(k)); cur = d.cur; if (helloed) helloed(); }
    else if (t === 'put') { const w = puts.get(d.key); if (w) { puts.delete(d.key); if (d.ok) have.add(d.key); w(!!d.ok); } }
    else if (t === 'res') { const w = waits.get(d.rq); if (w) { waits.delete(d.rq); w(d); } }
    else if (t === 'tick') { pos = d.p; const was = playing; playing = !!d.on; lv = d.lv && d.lv.length === 4 ? [[d.lv[0], d.lv[1]], [d.lv[2], d.lv[3]]] : null; L.time(pos); if (was !== playing) L.state(); }
    else if (t === 'state') { pos = d.pos; duration = d.dur || duration; if (playing !== !!d.playing) { playing = !!d.playing; L.state(); } else L.time(pos); }
    else if (t === 'ended') { playing = false; L.state(); L.end(); }
    else if (t === 'advanced') { loadedId = d.id; duration = d.dur || 0; pos = 0; playing = true; try { onAdvanced(d.id); } catch (e) { log('ilerleme: ' + e.message); } L.state(); }
    else if (t === 'wave') {
      const f = s => { const bin = atob(s), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new Float32Array(u.buffer); };
      try { L.decoded(d.id, f(d.a), f(d.b), d.sr); } catch (e) { log('dalga: ' + e.message); }
    }
    else if (t === 'cmd') { try { window.gpNative.cmd(d.a, {}); } catch (e) {} }
    else if (t === 'log') log(d.m);
  }
  const q0 = (window.gpN && gpN.q) || [];
  window.gpN = { ev };
  const ready = new Promise(r => { helloed = r; setTimeout(r, 1500); });
  post({ t: 'hello' });
  q0.forEach(([t, d]) => ev(t, d));

  // aktarımlar sırayla: iki şarkının parçaları karışmasın
  let putChain = Promise.resolve();
  function put(key, blob, cancelled, show) {
    const run = putChain.then(() => putNow(key, blob, cancelled, show), () => putNow(key, blob, cancelled, show));
    putChain = run.catch(() => false); return run;
  }
  async function putNow(key, blob, cancelled, show) {
    if (have.has(key)) return true;
    const CH = 768 * 1024, n = Math.max(1, Math.ceil(blob.size / CH));
    const done = new Promise(r => puts.set(key, r));
    for (let i = 0; i < n; i++) {
      if (cancelled && cancelled()) { puts.delete(key); return false; }
      post({ t: 'put', key, i, n, ext: ext(blob), d: await b64(blob.slice(i * CH, (i + 1) * CH)) });
      if (show && n > 3 && i % 2 === 0) L.busy('Kaset takılıyor %' + Math.round((i + 1) / n * 100));
    }
    const ok = await Promise.race([done, new Promise(r => setTimeout(() => r(false), 30000))]);
    return ok;
  }
  const call = m => new Promise(r => { const id = ++rq; waits.set(id, r); post(Object.assign({ rq: id }, m)); setTimeout(() => { if (waits.has(id)) { waits.delete(id); r({}); } }, 15000); });
  const songMeta = s => ({ id: s.id, title: s.title || '', artist: s.artist || '', album: s.album || '' });

  async function load(id, blob, cancelled) {
    await ready;
    const key = keyOf(id, blob), s = App.byId(id) || { id };
    // sayfa yeniden açıldıysa ve aynı şarkı zaten çalıyorsa kesme
    const keep = cur && cur.key === key && cur.playing;
    if (!keep) { L.busy('Kaset takılıyor'); if (!(await put(key, blob, cancelled, true))) { L.busy(null); if (cancelled && cancelled()) return false; throw new Error('aktarım'); } }
    if (cancelled && cancelled()) return false;
    const r = await call(Object.assign({ t: 'load', key, keep }, songMeta(s)));
    L.busy(null);
    if (!r.dur) { log('yerel motor şarkıyı açamadı: ' + key); return false; }
    loadedId = id; duration = r.dur; pos = keep ? cur.pos : 0; playing = keep; cur = null;
    sendFx();
    log('Şarkı hazır (' + Math.round(duration) + ' sn, iPhone motoru)');
    return true;
  }
  function play() { if (!loadedId) return; post({ t: 'play' }); playing = true; L.state(); clearTimeout(nearT); nearT = setTimeout(prepNear, 1200); }
  function pause() { post({ t: 'pause' }); playing = false; L.state(); }
  function seek(t) { pos = Math.max(0, Math.min(duration || 0, t)); post({ t: 'seek', v: pos }); L.time(pos); }
  function setFx(p, q) { W.setFx(p, q); sendFx(); }

  // arka planda bile kesintisiz geçiş için sıradaki ve önceki şarkıyı önceden telefona hazırla
  async function prepNear() {
    if (!loadedId || App.curId !== loadedId) return;
    const pick = id => { const s = id && App.byId(id); return s && s.blob ? s : null; };
    let nx = null;
    if (!(typeof Radio !== 'undefined' && Radio.on)) {
      if (App.prefs.repeat === 'one') nx = pick(App.curId);
      else {
        nx = pick(Q.peek && Q.peek());
        if (!nx) {
          const q0 = App.queue.filter(id => App.byId(id)), q = App.prefs.shuffle && q0.length > 1 ? shuffleOrder(q0) : q0;
          if (!(App.prefs.repeat === 'off' && q.indexOf(App.curId) === q.length - 1)) nx = pick(nextId(1));
        }
      }
    }
    const pv = typeof Radio !== 'undefined' && Radio.on ? null : pick(nextId(-1));
    const item = async s => { if (!s) return null; const key = keyOf(s.id, s.blob); if (!(await put(key, s.blob))) return null; let art = ''; try { if (s.cover instanceof Blob && s.cover.size < 900000) art = 'data:' + (s.cover.type || 'image/jpeg') + ';base64,' + await b64(s.cover); } catch (e) {} return Object.assign({ key, art, fx: SongFx.of(s) }, songMeta(s)); };
    const n = await item(nx), p = await item(pv);
    if (App.curId !== loadedId) return;
    post({ t: 'near', next: n, prev: p });
  }
  // iPhone sıradaki şarkıya kendisi geçti (şarkı bitti ya da kilit ekranından ileri/geri)
  function onAdvanced(id) {
    const s = App.byId(id); if (!s) return;
    if (Q.peek && Q.peek() === id) Q.next();
    ++loadToken; App.curId = id; App.loadingId = null;
    Wave.song(); SongFx.load(s); sendFx();
    UI.busy(null); UI.now(); UI.markOn(); UI.lists(); Media.meta(); AI.onSong(s);
    clearTimeout(nearT); nearT = setTimeout(prepNear, 800);
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && loadedId) { clearTimeout(nearT); nearT = setTimeout(prepNear, 1500); } });

  return {
    nativeBack() {}, fx, unlock() {}, load, play, pause, seek, setFx, setMode() {}, log,
    info() { const i = W.info(); i.mode = 'iPhone motoru'; i.ctx = 'AVAudioEngine'; return i; },
    setDuck(v) { duck = v; post({ t: 'duck', v }); }, aux: () => { W.unlock(); return W.aux(); },
    get ctx() { if (!W.ctx) W.unlock(); return W.ctx; }, get duck() { return duck; }, refresh: sendFx, levels: () => playing ? lv : null,
    get bridge() { return false; }, get bridgeActive() { return false; }, setBridge() {},
    on(e, fn) { L[e] = fn; W.on(e, fn); },
    get mode() { return 'live'; }, get duration() { return duration; }, get pos() { return pos; },
    get playing() { return playing; }, get loadedId() { return loadedId; }, prepNear
  };
}
const Engine = NATIVE_AUDIO ? makeNativeEngine(WebEngine) : WebEngine;

/* ================= Bulut (Supabase) ================= */
const Cloud = (() => {
  const enabled = !!(C.SUPABASE_URL && C.SUPABASE_ANON_KEY);
  let sb = null, user = null, busy = false, state = '';
  const ext = b => (b && b.type && b.type.split('/')[1] || 'mp3').replace('mpeg', 'mp3').replace('x-m4a', 'm4a').replace(/[^a-z0-9]/g, '').slice(0, 5) || 'mp3';

  async function init() {
    if (!enabled) return;
    try {
      if (!window.supabase) await loadScript('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js');
      sb = window.supabase.createClient(C.SUPABASE_URL, C.SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } });
      const { data } = await sb.auth.getSession();
      user = data.session ? data.session.user : null;
      sb.auth.onAuthStateChange((ev, s) => {
        const was = user && user.id; user = s ? s.user : null;
        UI.account(); UI.acctBtn();
        if (user && user.id !== was) sync();
      });
      UI.acctBtn();
      if (user) sync();
    } catch (e) { setState('Bulut bağlantısı kurulamadı'); }
  }
  function setState(s) { state = s; const el = $('syncState'); if (el) el.textContent = s; }

  const row = s => ({ id: s.id, user_id: user.id, title: s.title || '', artist: s.artist || '', album: s.album || '', year: s.year || '',
    sp_id: s.spId || null, cover_url: s.coverUrl || null, audio_path: s.audioPath || null, cover_path: s.coverPath || null,
    duration: s.duration || null, added: s.added || Date.now(), updated: s.updated || Date.now() });

  async function upload(s) {
    if (!user || !s.blob) return;
    const path = `${user.id}/${s.id}.${ext(s.blob)}`;
    const { error } = await sb.storage.from('music').upload(path, s.blob, { upsert: true, contentType: s.blob.type || 'audio/mpeg' });
    if (error) throw error;
    s.audioPath = path;
    if (s.cover instanceof Blob) await uploadCover(s);
    const r = await sb.from('songs').upsert(row(s)); if (r.error) throw r.error;
    s.cloud = true; await DB.song(s);
  }
  async function uploadCover(s) {
    const path = `${user.id}/${s.id}-cover.jpg`;
    const { error } = await sb.storage.from('music').upload(path, s.cover, { upsert: true, contentType: 'image/jpeg' });
    if (!error) s.coverPath = path;
  }
  async function pushMeta(s, coverChanged) {
    if (!user || !s.cloud) return;
    try {
      if (coverChanged) {
        if (s.cover instanceof Blob) await uploadCover(s);
        else if (s.coverPath) { await sb.storage.from('music').remove([s.coverPath]); s.coverPath = null; }
      }
      await sb.from('songs').upsert(row(s)); await DB.song(s);
    } catch (e) { setState('Değişiklik buluta yazılamadı'); }
  }
  async function remove(s) {
    if (!user || !s.cloud) return;
    try {
      const files = [s.audioPath, s.coverPath].filter(Boolean);
      if (files.length) await sb.storage.from('music').remove(files);
      await sb.from('songs').delete().eq('id', s.id);
    } catch (e) {}
  }
  async function download(path) {
    const { data, error } = await sb.storage.from('music').download(path);
    if (error) throw error; return data;
  }

  async function sync() {
    if (!user || busy) return;
    busy = true; setState('Eşitleniyor…');
    try {
      const { data: rows, error } = await sb.from('songs').select('*');
      if (error) throw error;
      const remote = new Map(rows.map(r => [r.id, r]));
      for (const r of rows) {
        let s = App.byId(r.id);
        if (!s) {
          s = { id: r.id, title: r.title, artist: r.artist, album: r.album, year: r.year, spId: r.sp_id, coverUrl: r.cover_url,
            audioPath: r.audio_path, coverPath: r.cover_path, duration: r.duration, added: r.added, updated: r.updated, blob: null, cover: null, cloud: true };
          App.songs.push(s); await DB.song(s);
          if (r.cover_path) download(r.cover_path).then(b => { s.cover = b; DB.song(s); UI.lib(); UI.now(); }).catch(() => {});
        } else if ((r.updated || 0) > (s.updated || 0)) {
          Object.assign(s, { title: r.title, artist: r.artist, album: r.album, year: r.year, spId: r.sp_id, coverUrl: r.cover_url, updated: r.updated, cloud: true });
          if (r.cover_path && r.cover_path !== s.coverPath) { s.coverPath = r.cover_path; download(r.cover_path).then(b => { s.cover = b; DB.song(s); UI.lib(); }).catch(() => {}); }
          await DB.song(s);
        }
      }
      // başka cihazdan silinenler
      for (const s of App.songs.slice()) if (s.cloud && !remote.has(s.id)) { App.songs.splice(App.songs.indexOf(s), 1); Img.drop(s.id); await DB.delSong(s.id); }
      App.sortSongs(); UI.lib(); UI.lists();
      // sadece bu cihazda olanları yükle
      const todo = App.songs.filter(s => !s.cloud && s.blob);
      for (let i = 0; i < todo.length; i++) {
        setState(`Buluta yükleniyor ${i + 1}/${todo.length}`);
        try { await upload(todo[i]); } catch (e) { setState('Yükleme hatası: ' + (e.message || 'bilinmiyor')); await new Promise(r => setTimeout(r, 1500)); }
      }
      setState('Bulutla eşit');
      UI.lib();
    } catch (e) { setState('Eşitleme hatası'); }
    busy = false;
  }

  return {
    enabled, init, sync, upload, pushMeta, remove, download,
    get user() { return user; }, get state() { return state; },
    async signIn(email, pw) { const { error } = await sb.auth.signInWithPassword({ email, password: pw }); if (error) throw error; },
    async signUp(email, pw) { const { data, error } = await sb.auth.signUp({ email, password: pw }); if (error) throw error; return !data.session; },
    async signOut() { await sb.auth.signOut(); setState(''); }
    ,async signedUrl(path) { const { data, error } = await sb.storage.from('music').createSignedUrl(path, 4 * 3600); if (error) throw error; return data.signedUrl; }
  };
})();

/* ================= Spotify ================= */
const Spotify = (() => {
  const enabled = !!C.SPOTIFY_CLIENT_ID;
  const REDIRECT = location.origin + location.pathname.replace(/index\.html$/, '');
  let tok = LS.get('gp-sp-token', null), me = LS.get('gp-sp-me', null);
  const b64url = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

  async function login() {
    const arr = crypto.getRandomValues(new Uint8Array(48));
    const verifier = b64url(arr);
    LS.set('gp-sp-verifier', verifier);
    const challenge = b64url(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)));
    const p = new URLSearchParams({ client_id: C.SPOTIFY_CLIENT_ID, response_type: 'code', redirect_uri: REDIRECT,
      code_challenge_method: 'S256', code_challenge: challenge, scope: 'playlist-read-private playlist-read-collaborative user-library-read user-read-playback-state user-modify-playback-state' });
    location.href = 'https://accounts.spotify.com/authorize?' + p;
  }
  async function token(body) {
    const r = await fetch('https://accounts.spotify.com/api/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams(Object.assign({ client_id: C.SPOTIFY_CLIENT_ID }, body)) });
    if (!r.ok) throw new Error('Spotify girişi reddedildi');
    const j = await r.json();
    tok = { access: j.access_token, refresh: j.refresh_token || (tok && tok.refresh), exp: Date.now() + (j.expires_in - 60) * 1000 };
    LS.set('gp-sp-token', tok);
  }
  async function handleRedirect() {
    const q = new URLSearchParams(location.search);
    if (!q.has('code') && !q.has('error')) return false;
    history.replaceState(null, '', REDIRECT);
    if (q.get('error')) { toast('Spotify bağlantısı iptal edildi'); return false; }
    try {
      await token({ grant_type: 'authorization_code', code: q.get('code'), redirect_uri: REDIRECT, code_verifier: LS.get('gp-sp-verifier', '') });
      LS.del('gp-sp-verifier');
      me = await api('/me'); LS.set('gp-sp-me', { name: me.display_name || me.id });
      me = LS.get('gp-sp-me');
      toast('Spotify bağlandı');
      return true;
    } catch (e) { toast('Spotify bağlanamadı. Redirect adresini kontrol et.'); return false; }
  }
  async function api(path, opt = {}) {
    if (!tok) throw new Error('Spotify bağlı değil');
    if (Date.now() > tok.exp) await token({ grant_type: 'refresh_token', refresh_token: tok.refresh });
    const go = () => fetch('https://api.spotify.com/v1' + path, { method: opt.method || 'GET', headers: Object.assign({ Authorization: 'Bearer ' + tok.access }, opt.body ? { 'Content-Type': 'application/json' } : {}), body: opt.body ? JSON.stringify(opt.body) : undefined });
    let r = await go();
    if (r.status === 401) { await token({ grant_type: 'refresh_token', refresh_token: tok.refresh }); r = await go(); }
    if (r.status === 429) throw new Error('Spotify limiti doldu, biraz sonra tekrar dene');
    if (!r.ok) { let m = ''; try { const j = await r.json(); m = (j.error && (j.error.reason || j.error.message)) || ''; } catch (e) {} const e = new Error('Spotify hatası ' + r.status + (m ? ': ' + m : '')); e.status = r.status; e.reason = m; throw e; }
    if (r.status === 204) return null;
    const txt = await r.text(); return txt ? JSON.parse(txt) : null;
  }
  // Spotify'ın kendi uygulamasında çal (Premium). Ses Spotify'dan gelir, Gönül Plak efektleri uygulanamaz.
  async function playRemote(list, index) {
    const t = list.tracks[index]; if (!t || !t.spId) throw new Error('Bu şarkının Spotify bilgisi yok');
    let devs = [];
    try { devs = ((await api('/me/player/devices')) || {}).devices || []; }
    catch (e) { if (e.status === 401 || e.status === 403) { const er = new Error('scope'); er.scope = true; throw er; } throw e; }
    const dev = devs.find(d => d.is_active) || devs.find(d => d.type === 'Smartphone') || devs[0];
    if (!dev) { location.href = 'spotify:track:' + t.spId; const er = new Error('nodevice'); er.nodevice = true; throw er; }
    const pl = list.id.startsWith('sp-') && list.id !== 'sp-liked' ? list.id.slice(3) : null;
    const body = pl ? { context_uri: 'spotify:playlist:' + pl, offset: { uri: 'spotify:track:' + t.spId } }
      : { uris: list.tracks.slice(index, index + 100).filter(x => x.spId).map(x => 'spotify:track:' + x.spId) };
    try { await api('/me/player/play?device_id=' + encodeURIComponent(dev.id), { method: 'PUT', body }); }
    catch (e) {
      if (e.status === 403 && /PREMIUM/i.test(e.reason || e.message)) throw new Error('Spotify\'da çalmak için Premium gerekli');
      if (e.status === 403) { const er = new Error('scope'); er.scope = true; throw er; }
      if (e.status === 404) { location.href = 'spotify:track:' + t.spId; const er = new Error('nodevice'); er.nodevice = true; throw er; }
      throw e;
    }
    return dev.name;
  }
  const track = t => t && t.type === 'track' && t.id ? {
    spId: t.id, title: t.name, artist: (t.artists || []).map(a => a.name).join(', '), album: t.album ? t.album.name : '',
    year: t.album && t.album.release_date ? t.album.release_date.slice(0, 4) : '',
    coverUrl: t.album && t.album.images && t.album.images[0] ? t.album.images[0].url : null, duration: (t.duration_ms || 0) / 1000
  } : null;

  async function playlists() {
    const out = []; let url = '/me/playlists?limit=50';
    while (url && out.length < 500) { const j = await api(url); out.push(...j.items.filter(Boolean)); url = j.next ? j.next.replace('https://api.spotify.com/v1', '') : null; }
    return out;
  }
  async function items(id, onProg) {
    const res = []; let url, total = 0;
    if (id === 'liked') url = '/me/tracks?limit=50';
    else url = `/playlists/${id}/items?limit=50`;
    while (url) {
      let j;
      try { j = await api(url); }
      catch (e) { if (e.status === 404 && url.includes('/items')) { url = url.replace('/items', '/tracks'); continue; } throw e; }
      total = j.total || total;
      for (const it of j.items || []) { const t = track(it.item || it.track); if (t) res.push(t); }
      onProg && onProg(res.length, total);
      url = j.next ? j.next.replace('https://api.spotify.com/v1', '') : null;
    }
    return res;
  }
  async function search(q) { const j = await api('/search?type=track&limit=10&q=' + encodeURIComponent(q)); return (j.tracks && j.tracks.items || []).map(track).filter(Boolean); }

  return { enabled, REDIRECT, login, handleRedirect, playlists, items, search, playRemote,
    get connected() { return !!tok; }, get me() { return me; },
    logout() { tok = null; me = null; LS.del('gp-sp-token'); LS.del('gp-sp-me'); } };
})();

/* ================= Stuttgart manzarası: gerçek saat, gün batımı, ay, hava, kuleler ================= */
const Scene = (() => {
  const LAT = 48.7758, LNG = 9.1829, IW = 1672, IH = 941;
  const META = {"t":{"sabah":[1195,359,400,452,958,414,446,470],"gunduz":[1197,381,428,495,962,444,484,505],"gunbatimi":[1194,358,404,465,957,414,450,475],"aksam":[1194,357,403,460,957,410,450,474],"gece":[1195,354,406,463,956,413,452,478],"kapali-sabah":[1193,350,404,461,957,413,452,475],"kapali-gunduz":[1193,350,403,465,956,413,455,476],"kapali-aksam":[1192,350,406,461,957,410,452,477],"kapali-gece":[1195,350,406,463,956,413,452,477]},"l":{"aksam":[163,559,685,551,1489,574,1587,568,407,461,1267,768,1529,638,866,577,919,589,342,672,755,772,1598,584,1300,522,1375,849,1103,806,145,714,636,592,134,709,1329,600,1271,534,674,529,1504,760,1252,532,1436,643,534,808,751,546,1101,556,879,578,1099,564,1280,622,1274,616,1332,847,1536,683,730,520,1270,636,709,560,1242,524,1269,650,1056,574,921,572,909,659,385,699,1509,643,701,590,869,671,753,872,635,614,762,519,239,736,978,813,1001,617,1003,594,1548,683,145,555,1538,543,778,567,1376,554,833,535,713,592,141,553,1465,561,1587,613,1190,504,1434,638,1001,594,745,865,1096,519,266,744,904,565,1498,583,1258,532,1473,832,424,673,711,525,166,556,927,572,1563,547,718,580,1070,769,771,775,386,567,950,753,1208,801,325,669,1508,620,754,745,773,748,507,530,1535,532,390,768,1392,587,1187,640,259,446,544,729,141,708,1349,573,1331,570,1412,568,913,608,1623,581,1492,671,427,472,227,730,397,770,530,532,758,523,419,624,1374,595,1437,521,890,600,571,704,786,552,844,551,720,739,415,705,1086,521,803,536,1249,532,1507,668,733,555,880,676,233,735,951,780,404,452,882,768,1345,814,244,615,1336,609,1077,463,573,523,1206,658,998,609,555,710,1186,821,1339,535,428,494,1049,832,1404,569,1175,804,732,553,566,733,944,806,1224,520,815,602,1432,918,707,736,647,530,562,813,1151,518,533,554,897,564,1108,516,1453,868,208,543,191,575,1206,656,1005,592,1575,539,544,810,191,565,1617,464,1379,520,364,768,469,543,1401,683,663,657,452,626,1372,562,1403,559,1460,870,1632,627,754,523,178,658,507,570,1302,876,1636,558,349,673,1224,561,825,581,1458,830,1132,529,1056,512,1504,666,1628,463,1110,542,1571,657,1594,463,1154,458,392,769,1221,827,800,559,1544,806,707,541,1231,572,1645,669,1058,604,580,526,221,607,638,531,1035,552,731,869,1122,810,1417,627,913,550,1510,536,243,443,654,543,871,548,1609,547,780,540,1573,589,1423,572,1328,606,696,592,1043,826,528,804,1066,800,1455,527,1551,530,869,676,542,809,133,621,1252,540,875,749,1379,557,139,706,885,546,1370,606,839,535,900,540,1201,824,444,711,706,552,799,523,546,809,265,454,1495,635,1568,568,770,551,211,606,1326,523,737,577,202,579,1249,536,736,554,1035,794,1298,528,999,579,1477,528,176,626,858,542,1395,515,1638,713,354,674,505,576,1626,547,1429,609,1472,623,1488,830,194,578,1185,860,1363,578,1262,834,1403,599,1549,618,735,741,1580,605,1585,608,1522,535,863,577,1193,550,1528,563,1371,568,521,725,1037,581,391,472,1489,527,842,760,1016,762,1340,883],"gece":[1379,565,1339,537,1597,568,1244,532,1136,543,1200,553,1511,600,585,540,1671,548,1151,532,1590,549,1648,559,1255,532,843,566,1330,572,830,575,1487,531,874,676,772,523,1532,541,1406,581,1586,549,1630,548,1237,526,1623,546,1341,566,1293,615,1222,521,1113,524,903,565,928,573,845,554,1001,556,1507,535,798,560,1244,536,801,538,711,527,1326,523,1056,573,1223,517,1462,526,710,563,1598,548,929,547,724,557,1554,545,1460,540,930,642,983,585,195,577,856,555,698,620,1202,579,933,645,1346,559,1426,518,1268,526,1032,559,1134,518,1154,532,1110,543,1024,557,1386,590,1332,564,1588,589,1523,531,1508,536,756,523,1285,569,816,531,616,526,193,578,1607,559,1485,631,938,539,1509,539,840,574,1608,618,626,533,1374,521,1222,563,1619,547,820,539,1393,568,1400,516,1611,559,539,546,1055,550,1579,568,1228,568,705,554,1023,550,1303,569,1610,612,820,632,745,525,1623,549,1119,561,531,533,744,523,196,578,1603,559,1499,586,637,532,1324,526,1363,604,898,546,659,528,1578,547,722,577,1407,519,723,527,933,537,712,594,1159,541,1609,549,863,572,663,531,1270,567,925,621,1404,516,794,517,1414,653,1638,545,1331,598,753,524,204,567,1305,560,1626,568,1388,563,1285,565,1485,534,1498,601,838,578,1014,609,1268,533,684,551,1627,548,1293,559,1479,530,1241,526,656,545,1378,522,1426,561,1064,551,1040,602,721,556,1661,548,1301,573,1191,562,1100,558,878,646,1614,571,828,575,1384,635,783,538,628,534,766,523,1319,577,1476,529,1544,560,1431,520,573,525,892,674,1266,559,1204,582,972,579,876,674,1167,576,1640,559,668,531,1310,533,1239,526,1396,562,1590,544,1535,532,1591,587,1218,553,1534,545,1127,529,1166,519,864,579,925,535,1401,561,894,658,1158,532,1587,607,915,548,1046,558,1349,523,1556,572,736,525,901,648,1388,520,1027,555,1593,570,1096,567,739,523,1501,533,1367,603,1036,558,1587,568,1439,522,876,531,899,549,881,611,1120,525,1079,561,1113,541,1233,526,1420,571,865,583,1282,529,696,558,870,544,1495,540,1133,520,1597,571,1150,520,1042,548,995,553,1185,520,919,574,823,577,927,653,788,518,1119,543,1594,548,743,555,1336,536,708,542,1094,507,891,666,639,556,877,567,769,523,1054,534,1148,532,935,642,1000,580,1616,549,650,557,1062,555,879,578,1543,533,742,525,1374,595,1591,589,773,587,719,553,1602,548,1112,577,1515,542,1431,624,1568,589,636,546,1633,657,1223,552,1242,633,1295,527,588,527,991,555,812,526,1037,582,1582,548,1406,560,1016,578,1613,550,1647,546,878,678,858,544,874,534,1134,533,663,574,830,536,848,632,934,650,1009,558,1201,577],"kapali-aksam":[1633,657,1433,651,1233,457,1653,442,1448,465,1378,461,1426,651,1248,457,1349,524,1326,462,926,766,1556,572,711,465,1515,540,173,659,415,461,1024,455,1373,556,872,476,1582,456,554,499,600,481,1519,460,967,604,217,576,1421,573,1596,442,1047,466,1540,619,736,526,1022,467,1457,462,1355,593,1137,455,1385,529,725,460,572,484,876,674,1340,566,559,484,899,802,1500,460,1197,551,455,496,1139,456,619,496,789,518,695,558,898,747,705,554,1297,530,173,666,1032,560,1409,468,667,532,1313,524,921,766,1251,458,1553,544,1220,560,699,732,1056,550,212,581,704,553,1549,454,1254,459,1008,557,1284,569,182,660,1093,458,1226,456,225,472,1396,602,1587,445,926,763,1316,462,1399,570,712,489,217,604,1427,647,1224,457,1424,462,1399,562,795,523,1344,522,920,735,694,493,212,577,427,473,1434,468,529,480,787,471,1478,624,860,564,928,643,711,722,700,714,1201,548,956,577,734,555,1288,605,1391,466,651,445,774,489,423,486,998,611,1242,622,1539,618,1126,459,652,493,1328,599,1333,462,1052,465,929,834,913,772,1048,465,705,462,192,610,518,482,898,471,1358,594,1364,466,1584,449,781,463,405,462,201,472,778,470,1593,569,921,917,1050,466,1326,600,181,479,1415,463,779,484,435,458,1194,585,895,471,1021,455,1575,445,212,620,198,664,189,686,1555,545,945,452,404,453,824,482,1587,608,460,481,1528,462,1526,462,1563,458,504,453,695,615,1511,810,1132,456,951,605,704,555,772,470,187,714,1127,457,1384,571,182,723,1240,620,1600,449,908,763,1576,570,1539,613,189,721,1593,442,816,529,1508,845,725,462,1230,526,1279,449,1504,533,1465,462,1287,568,192,601,712,491,578,482,432,459,1236,458,1024,557,1554,447,964,608,742,458,745,458,1543,448,1010,559,715,492,236,477,1117,456,1196,550,1461,466,1596,452,1313,461,1023,471,1035,452,187,461,465,456,1230,457,653,489,1176,456,485,456,1645,545,732,441,905,733,1231,456,933,642,1246,624,812,529,1027,471,664,462,198,605,1588,587,1050,464,570,487,898,772,689,735,925,817,1529,568,1597,453,672,571,1381,460,1512,455,1603,612,1237,639,1407,520,200,473,1471,465,999,581,493,473,1222,563,1212,456,459,485,1552,569,597,483,729,565,1533,533,912,726,1612,453,1511,844,1534,568,1208,522,190,663,1386,464,929,547,1207,524,1119,560,1594,589,927,777,1246,622,911,831,1532,612,920,918,1562,456,1499,586,472,459,912,734,1591,606,736,464,921,919,1485,627,1180,456,963,612,197,638,1496,457,217,573,193,605,1346,560,1551,448,1535,451,1200,551,1628,450,1588,454,797,631,1522,862,1612,549,662,464,152,557],"kapali-gece":[1308,567,201,639,709,715,199,830,651,558,1592,606,1132,520,1660,547,1598,548,1079,514,705,854,722,527,1587,607,1040,603,1191,586,890,663,1406,519,698,620,935,925,703,799,879,578,210,604,489,699,928,752,628,535,1294,528,816,532,187,746,709,763,670,568,213,577,189,734,1326,608,1441,565,934,623,504,726,1028,583,176,557,819,582,1394,569,199,592,184,811,1349,572,184,765,1339,802,203,586,195,727,887,571,183,705,1286,608,1615,549,902,671,520,670,1573,543,1643,558,179,644,1219,562,899,803,911,830,1532,861,705,738,1633,544,815,604,857,543,159,623,204,676,198,815,709,542,1590,549,852,542,1576,546,1475,625,527,706,927,729,1333,839,195,713,1400,516,505,745,1622,547,1317,824,1606,559,664,569,1269,534,1338,795,1246,623,527,727,720,827,1089,514,1533,532,942,575,173,666,931,642,1274,872,919,842,191,575,1245,625,896,676,1479,530,1270,567,212,587,1327,904,1333,565,192,720,1198,638,915,547,1119,525,182,696,1233,523,1275,526,1186,521,175,692,886,644,1327,794,928,777,1264,533,1594,589,197,712,797,619,1333,904,1284,565,1608,612,509,704,1310,844,915,834,1559,610,1561,540,708,733,184,751,1316,909,1335,819,710,564,1287,617,1037,583,698,615,217,587,1014,608,963,612,204,597,830,574,1594,548,877,567,909,821,896,719,1637,544,735,526,1318,577,191,823,1356,525,1151,519,209,576,1583,546,193,718,729,525,1383,572,1577,569,217,576,999,581,1000,617,158,556,1056,550,1610,560,1327,601,911,727,175,700,929,737,1494,535,769,524,1539,532,1329,572,926,621,1148,532,187,780,939,641,709,563,1151,533,830,536,794,517,742,555,1097,510,723,704,1541,865,684,551,183,732,701,558,1324,604,192,611,1331,598,725,527,1542,560,889,664,1626,545,1248,532,518,698,1399,570,922,925,171,707,778,524,1613,571,717,722,1264,561,1630,547,816,529,1323,536,191,752,1505,608,1405,559,1609,548,763,523,1320,800,1311,877,917,671,840,535,1323,906,1421,573,189,757,1335,537,1481,530,840,574,1250,589,182,723,930,655,1379,566,1577,564,210,578,1363,604,786,554,1407,516,845,554,1119,561,1483,535,154,557,874,534,837,535,816,526,189,868,1302,529,813,532,511,771,588,529,1207,553,1557,542,697,737,1313,524,186,616,1457,564,925,536,637,532,727,860,867,570,1064,551,1333,808,908,721,570,524,1533,571,179,708,874,571,1325,603,589,525,185,747,1373,595,1537,853,1552,883,1360,569,209,591,200,745,215,581,1099,513,1220,560,1630,545,869,673,915,830,502,702,1476,538,1587,546,1283,619,827,538,823,556,520,705,895,657,158,625]}};
  const SCENES = {
    sabah: { n: 'sabah' }, gunduz: { n: 'gündüz', day: true }, gunbatimi: { n: 'gün batımı' }, aksam: { n: 'akşam', dusk: true }, gece: { n: 'gece', night: true },
    'kapali-sabah': { n: 'kapalı sabah', oc: true }, 'kapali-gunduz': { n: 'kapalı gündüz', day: true, oc: true }, 'kapali-aksam': { n: 'kapalı akşam', dusk: true, oc: true }, 'kapali-gece': { n: 'kapalı gece', night: true, oc: true }
  };
  const PICK = { sabah: 'Sabah', gunduz: 'Gündüz', gunbatimi: 'Gün batımı', aksam: 'Akşam', gece: 'Gece', dolunay: 'Dolunay', kapali: 'Kapalı hava' };
  const SEASONS = { sonbahar: true };   // yeni mevsim resimleri geldikçe buraya eklenecek
  function season(d = new Date()) {
    const m = d.getMonth(), s = m <= 1 || m === 11 ? 'kis' : m <= 4 ? 'ilkbahar' : m <= 7 ? 'yaz' : 'sonbahar';
    return SEASONS[s] ? s : 'sonbahar';
  }
  const SEASON_N = { kis: 'kış', ilkbahar: 'ilkbahar', yaz: 'yaz', sonbahar: 'sonbahar' };
  /* Güneş hesabı (SunCalc yöntemi) */
  const rad = Math.PI / 180, J2000 = 2451545, J0 = 0.0009;
  const toDays = ms => ms / 864e5 - 0.5 + 2440588 - J2000, fromJ = j => (j + 0.5 - 2440588) * 864e5;
  function sun(date) {
    const lw = -LNG * rad, phi = LAT * rad, d = toDays(date.getTime());
    const n = Math.round(d - J0 - lw / (2 * Math.PI)), ds = J0 + lw / (2 * Math.PI) + n;
    const M = rad * (357.5291 + 0.98560028 * ds), C = rad * (1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 0.0003 * Math.sin(3 * M));
    const L = M + C + rad * 102.9372 + Math.PI, dec = Math.asin(Math.sin(L) * Math.sin(rad * 23.4397));
    const noon = J2000 + ds + 0.0053 * Math.sin(M) - 0.0069 * Math.sin(2 * L);
    const at = h => { const w = Math.acos((Math.sin(h * rad) - Math.sin(phi) * Math.sin(dec)) / (Math.cos(phi) * Math.cos(dec))); const set = J2000 + J0 + (w + lw) / (2 * Math.PI) + n + 0.0053 * Math.sin(M) - 0.0069 * Math.sin(2 * L); return [fromJ(noon - (set - noon)), fromJ(set)]; };
    const [rise, set] = at(-0.833), [dawn, dusk] = at(-6);
    return { rise, set, dawn, dusk };
  }
  function moonIllum(date) { const jd = date.getTime() / 864e5 + 2440587.5; let p = ((jd - 2451550.1) / 29.530588853) % 1; if (p < 0) p++; return (1 - Math.cos(2 * Math.PI * p)) / 2; }
  function phase(now = new Date()) {
    const t = now.getTime(), s = sun(now), m = 60000;
    if (t < s.dawn || t > s.dusk + 25 * m) return 'gece';
    if (t < s.rise) return 'aksam';               // şafak: mor-pembe gökyüzü
    if (t < s.rise + 75 * m) return 'sabah';
    if (t < s.set - 100 * m) return 'gunduz';
    if (t < s.set + 10 * m) return 'gunbatimi';
    return 'aksam';
  }
  const overcastOf = p => p === 'gece' ? 'kapali-gece' : p === 'sabah' ? 'kapali-sabah' : p === 'gunduz' ? 'kapali-gunduz' : (p === 'aksam' && new Date().getHours() < 12) ? 'kapali-sabah' : 'kapali-aksam';

  /* Hava (Open-Meteo) */
  const WX = c => c === 0 ? ['clear', 'açık'] : c === 1 ? ['clear', 'az bulutlu'] : c === 2 ? ['clear', 'parçalı bulutlu'] : c === 3 ? ['cloud', 'kapalı']
    : c <= 48 ? ['fog', 'sisli'] : c <= 57 ? ['rain', 'çiseliyor'] : c <= 67 ? ['rain', 'yağmurlu'] : c <= 77 ? ['snow', 'karlı'] : c <= 82 ? ['rain', 'sağanak'] : c <= 86 ? ['snow', 'kar yağışlı'] : ['storm', 'fırtınalı'];
  let wx = LS.get('gp-wx', null), mode = LS.get('gp-scene', 'auto'), wxOn = LS.get('gp-wx-on', true), cur = null, curFile = null, front = 'B', kind = null, imgTok = 0;
  async function fetchWx(force) {
    if (!wxOn) return;
    if (!force && wx && Date.now() - wx.at < 15 * 60000) return;
    try {
      const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${LAT}&longitude=${LNG}&current=temperature_2m,weather_code,is_day&timezone=Europe%2FBerlin`);
      const c = (await r.json()).current;
      wx = { t: Math.round(c.temperature_2m), code: c.weather_code, at: Date.now() }; LS.set('gp-wx', wx); apply();
    } catch (e) {}
  }
  const wxKind = () => wxOn && wx && Date.now() - wx.at < 3 * 3600000 ? WX(wx.code)[0] : null;

  /* ---------- Canlı katman (resim koordinatlarında çizilir) ---------- */
  const cv = $('sky'), g = cv.getContext('2d');
  cv.width = IW; cv.height = IH;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let wide = matchMedia('(min-width:920px)').matches, sceneH = 400;
  matchMedia('(min-width:920px)').addEventListener('change', e => wide = e.matches);
  let running = false, last = 0, drops = [], splashes = [], flash = 0, nextBolt = 0, fogT = 0, lights = [], stars = [];
  const rnd = (a, b) => a + Math.random() * (b - a);
  function seedFx() {
    const k = kind;
    drops = [];
    if (k === 'rain' || k === 'storm') for (let i = 0; i < (k === 'storm' ? 320 : 230); i++) drops.push({ x: rnd(-200, IW), y: rnd(-IH, IH), z: Math.random() < 0.35 ? 1 : 0, l: rnd(12, 26) });
    if (k === 'snow') for (let i = 0; i < 200; i++) drops.push({ x: rnd(0, IW), y: rnd(0, IH), z: Math.random(), p: rnd(0, 6.28) });
    const L = META.l[cur] || [];
    lights = []; for (let i = 0; i < L.length; i += 2) lights.push({ x: L[i], y: L[i + 1], p: rnd(0, 6.28), s: rnd(0.4, 1.6), off: 0 });
    stars = []; if (cur === 'gece') for (let i = 0; i < 70; i++) stars.push({ x: rnd(0, IW), y: rnd(0, IH * 0.42), p: rnd(0, 6.28), b: Math.random() < 0.2 });
  }
  function glow(x, y, r, c, a) {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(${c},${a})`); gr.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  /* Fernsehturm ışık oyunu: aşağıdan yukarı kayar, sepette döner, aşağı iner */
  function towerShow(t, T) {
    const [cx, top, head, base] = T, L = 15000, s = (t % L) / 1000;
    const ease = u => u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
    const hy = head + 1;
    g.globalCompositeOperation = 'lighter';
    let y = null, rot = null;
    if (s < 4) y = base - (base - hy) * ease(s / 4);
    else if (s < 9.5) { y = hy; rot = (s - 4) / 1.3; }
    else if (s < 13.5) y = hy + (base - hy) * ease((s - 9.5) / 4);
    if (y != null) {
      // iz
      const trail = s < 4 ? 1 : s >= 9.5 ? -1 : 0;
      for (let k = 1; k <= 6 && trail; k++) { g.fillStyle = `rgba(255,232,180,${0.16 - k * 0.022})`; g.fillRect(cx - 2, y + trail * k * 2, 5, 2); }
      if (rot == null) {
        g.fillStyle = 'rgba(255,244,214,.95)'; g.fillRect(cx - 2, y - 1, 5, 3);
        glow(cx, y, 10, '255,226,160', 0.55);
      } else {
        // sepet aydınlık, ışık bandı kendi ekseninde döner
        const ph = rot % 1, front = Math.sin(ph * Math.PI * 2);
        const bx = cx + Math.cos(ph * Math.PI * 2) * 4.5;
        g.fillStyle = 'rgba(255,230,170,.35)'; g.fillRect(cx - 4, head - 2, 9, 5);
        if (front > -0.2) { g.fillStyle = `rgba(255,248,225,${(0.55 + 0.45 * front).toFixed(2)})`; g.fillRect(Math.round(bx) - 1, head - 3, 2, 7); }
        glow(cx, head, 13 + 3 * Math.max(0, front), '255,220,150', 0.35 + 0.25 * Math.max(0, front));
      }
    }
    // tepedeki kırmızı ikaz ışığı
    const on = (t % 1500) < 750;
    if (on) { g.fillStyle = 'rgba(255,60,60,1)'; g.fillRect(cx - 1, top - 1, 2, 2); glow(cx, top, 4, '255,40,40', 0.6); }
    g.globalCompositeOperation = 'source-over';
  }
  let beatOn = LS.get('gp-beat', true);
  function towerBeat(t, T) {
    const [cx, top, head, base] = T, b = Wave.beat(), en = Wave.energy();
    g.globalCompositeOperation = 'lighter';
    // gövde boyunca vuruşla yükselen ışık
    const hgt = base - head, lit = hgt * Math.min(1, 0.25 + en * 0.9);
    for (let y = base; y > base - lit; y -= 3) { const a = (0.05 + 0.25 * b) * (1 - (base - y) / hgt * 0.4); g.fillStyle = `rgba(255,214,150,${a.toFixed(3)})`; g.fillRect(cx - 1, y, 3, 2); }
    // sepet
    g.fillStyle = `rgba(255,238,200,${(0.35 + 0.6 * b).toFixed(2)})`; g.fillRect(cx - 4, head - 2, 9, 5);
    glow(cx, head, 10 + 26 * b, '255,215,140', 0.25 + 0.55 * b);
    if (b > 0.55) glow(cx, head, 46 * b, '255,90,140', 0.18 * b);
    if ((t % 1500) < 750) { g.fillStyle = 'rgba(255,60,60,1)'; g.fillRect(cx - 1, top - 1, 2, 2); glow(cx, top, 4, '255,40,40', 0.6); }
    g.globalCompositeOperation = 'source-over';
  }
  function fmtLights(t, T) {
    const [, , , , fx, ftop, fplat] = T;
    g.globalCompositeOperation = 'lighter';
    const on = ((t + 600) % 1500) < 750;
    if (on) { g.fillStyle = 'rgb(255,60,60)'; g.fillRect(fx - 1, ftop - 1, 2, 2); glow(fx, ftop, 4, '255,40,40', 0.6); }
    if (((t + 1100) % 1500) < 750) { g.fillStyle = 'rgba(255,70,70,.9)'; g.fillRect(fx - 5, fplat - 1, 1, 1); g.fillRect(fx + 5, fplat - 1, 1, 1); glow(fx, fplat, 7, '255,50,50', 0.35); }
    g.globalCompositeOperation = 'source-over';
  }
  let moonOn = false, moonCv = null;
  function drawMoon(t) {
    if (!moonCv) {
      moonCv = document.createElement('canvas'); moonCv.width = moonCv.height = 64; const m = moonCv.getContext('2d');
      const R = 15, c = 32;
      for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
        const d = Math.hypot(x, y); if (d > R) continue;
        const n = (Math.sin(x * 1.7 + y * 0.9) + Math.sin(x * 0.6 - y * 1.3)) * 6;
        const shade = 236 - (d / R) * 30 + n - ((x + 4) * (x + 4) + (y - 3) * (y - 3) < 18 ? 22 : 0) - ((x - 6) * (x - 6) + (y + 5) * (y + 5) < 10 ? 18 : 0);
        m.fillStyle = `rgb(${shade | 0},${(shade - 4) | 0},${(shade - 22) | 0})`; m.fillRect(c + x, c + y, 1, 1);
      }
    }
    const x = wide ? 1300 : 1128, y = wide ? 200 : 296;
    g.globalCompositeOperation = 'lighter'; glow(x, y, 56, '200,210,255', 0.18); glow(x, y, 24, '255,250,230', 0.25); g.globalCompositeOperation = 'source-over';
    g.imageSmoothingEnabled = false; g.drawImage(moonCv, x - 48, y - 48, 96, 96); g.imageSmoothingEnabled = true;
  }
  /* Canlı manzara: ara sıra yoldan araba geçer, gökyüzünden uçak süzülür, kuşlar uçar */
  let lifeOn = LS.get('gp-life', true), movers = [], lifeT = [];
  const CAR = [
    '..........dddddddddddd..............',
    '........ddwwwwwwdwwwwwwdd...........',
    '......ddwwwwwwwwdwwwwwwwwdd.........',
    '....ddbbbbbbbbbbbbbbbbbbbbbbdd......',
    '..ddbbbbbbbbbbbbbbbbbbbbbbbbbbbddd..',
    '.kbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbl.',
    '.kbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbl.',
    '.dbbbbcccccccccccccccccccccccccbbbd.',
    '.ddbbtttttbbbbbbbbbbbbbbbbtttttbbdd.',
    '..ddtrrrrrtddddddddddddddtrrrrrtdd..',
    '....trrrrrt..............trrrrrt....',
    '.....ttttt................ttttt.....'];
  const VAN = [
    '...dddddddddddddddddddddddddd.......',
    '..dwwwwwdwwwwwwdwwwwwwdwwwwwwdd.....',
    '..dwwwwwdwwwwwwdwwwwwwdwwwwwwwwd....',
    '..dbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbd..',
    '..dbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbd.',
    '.kbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbl.',
    '.kbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbl.',
    '.dbbbbcccccccccccccccccccccccccbbbd.',
    '.ddbbtttttbbbbbbbbbbbbbbbbtttttbbdd.',
    '..ddtrrrrrtddddddddddddddtrrrrrtdd..',
    '....trrrrrt..............trrrrrt....',
    '.....ttttt................ttttt.....'];
  const PAINT = ['#c9ccd2', '#26292f', '#ecebe6', '#a8222a', '#efe4c2', '#2c4c86', '#3d5a40', '#7a7f87'];
  const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16); return `rgb(${Math.round((n >> 16) * k)},${Math.round(((n >> 8) & 255) * k)},${Math.round((n & 255) * k)})`; };
  const spriteCache = new Map();
  function sprite(map, color, dark, taxi) {
    const key = map[0] + color + dark + taxi; if (spriteCache.has(key)) return spriteCache.get(key);
    const W = map[0].length, H = map.length + (taxi ? 2 : 0), c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
    const k = dark ? 0.42 : 1, col = { b: shade(color, k), d: shade(color, 0.45 * k), w: dark ? '#1b2530' : '#7d9db5', t: '#151515', r: dark ? '#55585d' : '#b9bcc2', c: dark ? '#6b6e73' : '#e6e8ea', l: dark ? '#fff6d0' : '#f1f1e8', k: dark ? '#ff2a2a' : '#c0302c' };
    const oy = taxi ? 2 : 0;
    if (taxi) { x.fillStyle = dark ? '#ffd86a' : '#f2c84b'; x.fillRect(15, 0, 6, 2); }
    map.forEach((row, y) => [...row].forEach((ch, i) => { if (ch === '.') return; x.fillStyle = col[ch] || col.b; x.fillRect(i, y + oy, 1, 1); }));
    spriteCache.set(key, c); return c;
  }
  // şerit çizgileri (resim koordinatı): uzak şerit sola doğru gider, yakın şerit bize doğru gelir
  const LANES = [{ a: [1320, 952], b: [-300, 640], s0: 1.25, s1: 0.72, dir: -1 }, { a: [-300, 712], b: [760, 1000], s0: 0.85, s1: 1.4, dir: 1 }];
  function spawn(kind) {
    const now = performance.now();
    if (kind === 'car') {
      const free = LANES.filter(L => !movers.some(m => m.lane === L && now - m.t0 < 4500)); if (!free.length) return;
      const lane = free.length > 1 ? (Math.random() < 0.6 ? free[0] : free[1]) : free[0], van = Math.random() < 0.2, color = PAINT[Math.floor(Math.random() * PAINT.length)], taxi = !van && Math.random() < 0.15;
      movers.push({ k: 'car', lane, map: van ? VAN : CAR, color: taxi ? '#efe4c2' : color, taxi, t0: now, dur: rnd(5500, 8500) });
    } else if (kind === 'plane') {
      const ltr = Math.random() < 0.5;
      movers.push({ k: 'plane', t0: now, dur: rnd(32000, 45000), x0: ltr ? -80 : IW + 80, x1: ltr ? IW + 80 : -80, y0: rnd(70, 230), dy: rnd(-40, 30), trail: [] });
    } else if (kind === 'birds') {
      const ltr = Math.random() < 0.5, n = 3 + Math.floor(Math.random() * 5);
      movers.push({ k: 'birds', t0: now, dur: rnd(14000, 20000), x0: ltr ? -60 : IW + 60, x1: ltr ? IW + 60 : -60, y0: rnd(150, 380), n, ph: Math.random() * 6 });
    }
    setRun();
  }
  function schedule(kind, a, b) {
    clearTimeout(lifeT[kind]);
    lifeT[kind] = setTimeout(() => { if (lifeOn && !document.hidden && !$('scene').hidden) { const sc = cur && SCENES[cur]; if (kind !== 'birds' || (sc && !sc.night)) spawn(kind); } schedule(kind, a, b); }, rnd(a, b));
  }
  function lifeStart() { schedule('car', 12000, 40000); schedule('plane', 50000, 170000); schedule('birds', 40000, 120000); }
  function drawLife(t, sc) {
    if (!movers.length) return;
    const now = performance.now(), dark = !!(sc && (sc.night || sc.dusk)) || kind === 'rain' || kind === 'storm' || kind === 'fog';
    const veil = sc && sc.night ? 1 : sc && sc.dusk ? 0.6 : 0;
    movers = movers.filter(m => {
      const u = (now - m.t0) / m.dur; if (u > 1) return false;
      if (m.k === 'car') {
        const L = m.lane, x = L.a[0] + (L.b[0] - L.a[0]) * u, y = L.a[1] + (L.b[1] - L.a[1]) * u, sc2 = L.s0 + (L.s1 - L.s0) * u;
        const spr = sprite(m.map, m.color, veil > 0.5, m.taxi), PX = 4 * sc2, w = spr.width * PX, h = spr.height * PX;
        const ang = Math.atan2(L.b[1] - L.a[1], L.b[0] - L.a[0]) + (L.dir < 0 ? Math.PI : 0);
        g.save(); g.translate(x, y); g.rotate(ang); if (L.dir < 0) g.scale(-1, 1);
        g.imageSmoothingEnabled = false;
        // gölge
        g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(-w / 2, -2 * PX, w, 3 * PX);
        g.drawImage(spr, -w / 2, -h + PX, w, h);
        if (dark) { // farlar ve stop lambaları
          g.globalCompositeOperation = 'lighter';
          const hx = w / 2 - PX, hy = -h + PX + 5.5 * PX;
          const beam = g.createLinearGradient(hx, hy, hx + 70 * sc2 * 2.2, hy);
          beam.addColorStop(0, 'rgba(255,245,200,.55)'); beam.addColorStop(1, 'rgba(255,245,200,0)');
          g.fillStyle = beam; g.beginPath(); g.moveTo(hx, hy - PX); g.lineTo(hx + 150 * sc2, hy - 9 * sc2 * 2); g.lineTo(hx + 150 * sc2, hy + 14 * sc2 * 2); g.lineTo(hx, hy + PX); g.fill();
          glow(0, 0, 0, '0,0,0', 0);
          const rg = g.createRadialGradient(-w / 2 + PX, hy, 0, -w / 2 + PX, hy, 9 * PX); rg.addColorStop(0, 'rgba(255,40,40,.6)'); rg.addColorStop(1, 'rgba(255,40,40,0)'); g.fillStyle = rg; g.fillRect(-w / 2 - 9 * PX, hy - 9 * PX, 18 * PX, 18 * PX);
          g.globalCompositeOperation = 'source-over';
        }
        g.restore();
      } else if (m.k === 'plane') {
        const x = m.x0 + (m.x1 - m.x0) * u, y = m.y0 + m.dy * u, dir = m.x1 > m.x0 ? 1 : -1, P = 3;
        if (!dark) { m.trail.push([x - dir * 20, y + 1]); if (m.trail.length > 120) m.trail.shift(); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2; g.beginPath(); m.trail.forEach(([a, b], i) => { if (i % 3) return; g.globalAlpha = i / m.trail.length * 0.6; i ? g.lineTo(a, b) : g.moveTo(a, b); }); g.stroke(); g.globalAlpha = 1; }
        g.save(); g.translate(x, y); g.scale(dir, 1);
        g.fillStyle = dark ? 'rgba(30,30,40,.95)' : '#eef1f5';
        g.fillRect(-10 * P, -1 * P, 20 * P, 2 * P); g.fillRect(8 * P, -1 * P, 3 * P, 1 * P);          // gövde, burun
        g.fillRect(-2 * P, -1 * P, 5 * P, 1 * P); g.fillRect(-4 * P, 1 * P, 6 * P, 1 * P);              // kanat
        g.fillRect(-10 * P, -4 * P, 2 * P, 3 * P);                                                        // kuyruk
        if (!dark) { g.fillStyle = '#7d9db5'; for (let i = -6; i < 7; i += 2) g.fillRect(i * P, -0.6 * P, P * 0.8, P * 0.6); }
        g.restore();
        if (dark) { g.globalCompositeOperation = 'lighter'; const bl = (t % 1200) < 120, st = (t % 1800) < 80;
          g.fillStyle = 'rgba(255,40,40,.95)'; g.fillRect(x - dir * 4, y + 3, 3, 3); g.fillStyle = 'rgba(40,255,90,.95)'; g.fillRect(x + dir * 2, y + 3, 3, 3);
          if (bl) glow(x, y - 3, 10, '255,60,60', 0.8); if (st) glow(x - dir * 28, y - 6, 12, '255,255,255', 0.9);
          g.globalCompositeOperation = 'source-over'; }
      } else if (m.k === 'birds') {
        const cx = m.x0 + (m.x1 - m.x0) * u, cy = m.y0 + Math.sin(u * 6) * 12, dir = m.x1 > m.x0 ? 1 : -1;
        g.strokeStyle = sc && sc.dusk ? 'rgba(30,20,25,.85)' : 'rgba(40,40,50,.8)'; g.lineWidth = 2.2;
        for (let i = 0; i < m.n; i++) {
          const bx = cx - dir * (i * 16), by = cy + Math.abs(i - (m.n - 1) / 2) * 10 + (i % 2) * 4, f = Math.sin(t / 130 + i + m.ph) * 5;
          g.beginPath(); g.moveTo(bx - 7, by - f); g.lineTo(bx, by); g.lineTo(bx + 7, by - f); g.stroke();
        }
      }
      return true;
    });
    if (!movers.length) setRun();
  }
  /* Stuttgart'ın özel günleri: Weihnachtsmarkt ışıkları, Silvester havai fişeği, Wasen dönme dolabı */
  let force = null, forceUntil = 0, sparks = [], nextBurst = 0;
  function special() {
    if (force && Date.now() < forceUntil) return force;
    const d = new Date(), m = d.getMonth(), day = d.getDate(), h = d.getHours();
    if ((m === 11 && day === 31 && h >= 18) || (m === 0 && day === 1 && h < 2)) return 'silvester';
    if ((m === 10 && day >= 26) || (m === 11 && day <= 23)) return 'xmas';
    if ((m === 8 && day >= 24) || (m === 9 && day <= 12) || (m === 3 && day >= 17) || (m === 4 && day <= 10)) return 'wasen';
    return null;
  }
  const GARLANDS = [[880, 602, 1040, 598], [1040, 598, 1190, 590], [1190, 590, 1340, 596], [1340, 596, 1480, 604]];
  const BULB = ['255,214,120', '255,90,90', '120,230,140', '255,180,80', '130,180,255'];
  function xmas(t) {
    g.globalCompositeOperation = 'lighter';
    glow(1180, 600, 260, '255,190,110', 0.16);
    GARLANDS.forEach(([x1, y1, x2, y2], gi) => {
      const n = 10;
      g.strokeStyle = 'rgba(40,30,20,.6)'; g.lineWidth = 1.5; g.beginPath(); for (let i = 0; i <= 20; i++) { const u = i / 20; g.lineTo(x1 + (x2 - x1) * u, y1 + (y2 - y1) * u + Math.sin(u * Math.PI) * 22); } g.stroke();
      for (let i = 0; i <= n; i++) {
        const u = i / n, x = x1 + (x2 - x1) * u, y = y1 + (y2 - y1) * u + Math.sin(u * Math.PI) * 22;
        const c = BULB[(i + gi) % BULB.length], a = 0.45 + 0.5 * Math.max(0, Math.sin(t / 380 + i * 1.7 + gi));
        g.fillStyle = `rgba(${c},${a.toFixed(2)})`; g.beginPath(); g.arc(x, y, 3.5, 0, 7); g.fill(); glow(x, y, 14, c, 0.18 + 0.25 * a);
      }
    });
    // küçük yılbaşı ağacı
    const tx = 1265, ty = 575, TH = 95, TW = 38;
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = 'rgba(30,95,50,.95)'; g.beginPath(); g.moveTo(tx, ty - TH); g.lineTo(tx - TW, ty); g.lineTo(tx + TW, ty); g.fill();
    g.fillStyle = 'rgba(70,40,25,.95)'; g.fillRect(tx - 5, ty, 10, 12);
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 22; i++) { const u = (i + 1) / 23, yy = ty - TH + u * TH, xx = tx + Math.sin(i * 2.3) * u * TW * 0.85; const c = BULB[i % BULB.length], a = 0.5 + 0.5 * Math.sin(t / 300 + i); g.fillStyle = `rgba(${c},${a.toFixed(2)})`; g.beginPath(); g.arc(xx, yy, 3, 0, 7); g.fill(); glow(xx, yy, 10, c, 0.2 * a); }
    g.fillStyle = 'rgba(255,230,140,1)'; g.beginPath(); g.arc(tx, ty - TH - 3, 6, 0, 7); g.fill(); glow(tx, ty - TH - 3, 26, '255,220,120', 0.6);
    g.globalCompositeOperation = 'source-over';
  }
  function wheel(t) {
    const cx = 1500, cy = 470, R = 62, n = 20, rot = t / 9000;
    g.globalCompositeOperation = 'lighter';
    g.strokeStyle = 'rgba(255,220,180,.35)'; g.lineWidth = 2;
    for (let i = 0; i < n; i += 2) { const a = rot + i / n * Math.PI * 2; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); g.stroke(); }
    for (let i = 0; i < n; i++) {
      const a = rot + i / n * Math.PI * 2, x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R;
      const hue = (t / 20 + i * 22) % 360, c = `hsl(${hue},90%,65%)`;
      g.fillStyle = c; g.beginPath(); g.arc(x, y, 4.5, 0, 7); g.fill();
      g.strokeStyle = c; g.globalAlpha = 0.5; g.beginPath(); g.arc(cx, cy, R, a, a + Math.PI * 2 / n); g.stroke(); g.globalAlpha = 1;
    }
    glow(cx, cy, R + 40, '255,170,220', 0.2);
    g.globalCompositeOperation = 'source-over';
    g.strokeStyle = 'rgba(60,45,55,.95)'; g.lineWidth = 4; g.beginPath(); g.moveTo(cx - 34, cy + R + 30); g.lineTo(cx, cy); g.lineTo(cx + 34, cy + R + 30); g.stroke();
    g.globalCompositeOperation = 'source-over';
  }
  function fireworks(t, dt) {
    const d = new Date(), peak = (d.getMonth() === 11 && d.getHours() === 23 && d.getMinutes() >= 55) || (d.getMonth() === 0 && d.getHours() === 0 && d.getMinutes() < 40) || force === 'silvester';
    if (t > nextBurst) {
      nextBurst = t + (peak ? rnd(250, 900) : rnd(3000, 9000));
      const x = rnd(650, 1600), y = rnd(120, 330), hue = Math.floor(rnd(0, 360)), cnt = Math.floor(rnd(60, 95)), sp = rnd(4.5, 7);
      for (let i = 0; i < cnt; i++) { const a = Math.random() * Math.PI * 2, v = sp * (0.6 + Math.random() * 0.6); sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, hue: hue + rnd(-20, 20), tw: Math.random() < 0.3 }); }
      sparks.push({ x, y, flash: 1 });
    }
    g.globalCompositeOperation = 'lighter';
    const k = dt / 33;
    sparks = sparks.filter(p => {
      if (p.flash) { glow(p.x, p.y, 160, '255,240,220', 0.45 * p.flash); p.flash -= 0.12 * k; return p.flash > 0; }
      p.x += p.vx * k; p.y += p.vy * k; p.vy += 0.07 * k; p.vx *= 0.965; p.vy *= 0.965; p.life -= 0.014 * k;
      if (p.life <= 0) return false;
      const a = p.life * (p.tw ? (0.4 + 0.6 * Math.random()) : 1);
      g.fillStyle = `hsla(${p.hue},95%,${55 + 25 * p.life}%,${a.toFixed(2)})`; g.beginPath(); g.arc(p.x, p.y, 3.2 + 1.5 * p.life, 0, 7); g.fill();
      return true;
    });
    g.globalCompositeOperation = 'source-over';
  }
  function frame(t) {
    if (!running) return;
    if (NATIVE_UI && Date.now() - natTouch > 20000) { running = false; return; }
    requestAnimationFrame(frame);
    if (document.hidden || $('scene').hidden) return;
    if (t - last < 40) return; // ~25 fps yeter, pil dostu
    if (!wide && window.scrollY > sceneH) { last = t; return; }
    const dt = last ? Math.min(80, t - last) : 33; last = t;
    g.clearRect(0, 0, IW, IH);
    const sc = SCENES[cur], T = META.t[cur];
    // ay (sadece açık gecede ve ay yeterince doluyken)
    if (cur === 'gece' && moonOn) drawMoon(t);
    // yıldızlar
    if (stars.length && !kind) for (const s of stars) { const a = 0.15 + 0.6 * Math.max(0, Math.sin(t / 700 + s.p)); g.fillStyle = `rgba(255,250,235,${a.toFixed(2)})`; g.fillRect(s.x, s.y, s.b ? 2 : 1, s.b ? 2 : 1); }
    // şehir ışıkları
    if (lights.length) {
      g.globalCompositeOperation = 'lighter';
      for (const L of lights) {
        if (L.off > 0) { L.off -= dt; continue; }
        if (Math.random() < 0.0004 * dt / 33) { L.off = rnd(1500, 6000); continue; }
        const a = 0.18 + 0.42 * (0.5 + 0.5 * Math.sin(t / 1000 * L.s + L.p));
        g.fillStyle = `rgba(255,205,130,${a.toFixed(2)})`; g.fillRect(L.x - 1, L.y - 1, 3, 3);
      }
      g.globalCompositeOperation = 'source-over';
    }
    // kuleler
    if (T && (sc.night || sc.dusk)) { if (beatOn && Engine.playing) towerBeat(t, T); else towerShow(t, T); fmtLights(t, T); }
    drawLife(t, sc);
    const spc = special();
    if (spc && (sc.night || sc.dusk || force)) { if (spc === 'xmas') xmas(t); else if (spc === 'wasen') wheel(t); else if (spc === 'silvester') fireworks(t, dt); }
    // sis
    if (kind === 'fog') {
      fogT += dt / 1000;
      for (let i = 0; i < 4; i++) {
        const y = 400 + i * 70, x = ((fogT * (8 + i * 4)) % (IW * 2)) - IW;
        const gr = g.createLinearGradient(0, y - 60, 0, y + 60); gr.addColorStop(0, 'rgba(220,224,230,0)'); gr.addColorStop(0.5, `rgba(220,224,230,${sc.night ? 0.10 : 0.22})`); gr.addColorStop(1, 'rgba(220,224,230,0)');
        g.fillStyle = gr; g.fillRect(x, y - 60, IW * 2, 120);
      }
    }
    // yağmur
    if (kind === 'rain' || kind === 'storm') {
      const sp = kind === 'storm' ? 1.5 : 1;
      g.lineWidth = 1; g.lineCap = 'round';
      for (const d of drops) {
        const v = (d.z ? 1.25 : 0.8) * sp * dt;
        d.y += v; d.x += v * 0.16;
        if (d.y > IH) { if (d.z && Math.random() < 0.5) splashes.push({ x: d.x, y: rnd(700, IH - 10), a: 1 }); d.y = rnd(-80, -10); d.x = rnd(-200, IW); }
        g.strokeStyle = d.z ? 'rgba(210,222,242,.6)' : 'rgba(190,205,230,.32)'; g.lineWidth = d.z ? 1.6 : 1;
        g.beginPath(); g.moveTo(d.x, d.y); g.lineTo(d.x - d.l * 0.16, d.y - d.l * (d.z ? 1.3 : 0.8)); g.stroke();
      }
      g.fillStyle = 'rgba(215,228,245,.55)';
      splashes = splashes.filter(s => (s.a -= dt / 260) > 0);
      for (const s of splashes) { g.globalAlpha = s.a; g.fillRect(s.x - 3, s.y, 2, 1); g.fillRect(s.x + 1, s.y - 1, 2, 1); g.fillRect(s.x - 1, s.y - 2, 1, 1); }
      g.globalAlpha = 1;
    }
    // kar
    if (kind === 'snow') {
      for (const d of drops) {
        d.y += (0.03 + d.z * 0.05) * dt; d.x += Math.sin(t / 1400 + d.p) * 0.25;
        if (d.y > IH) { d.y = -4; d.x = rnd(0, IW); }
        g.fillStyle = `rgba(255,255,255,${(0.5 + d.z * 0.45).toFixed(2)})`; const s = d.z > 0.6 ? 5 : 3; g.fillRect(d.x, d.y, s, s);
      }
    }
    // şimşek
    if (kind === 'storm') {
      if (!nextBolt) nextBolt = t + rnd(4000, 11000);
      if (t > nextBolt) { flash = 1; nextBolt = t + rnd(5000, 14000); setTimeout(() => flash = 0.8, 160); }
      if (flash > 0) { g.fillStyle = `rgba(235,240,255,${(flash * 0.45).toFixed(2)})`; g.fillRect(0, 0, IW, IH); flash -= dt / 180; }
    }
  }
  function setRun() {
    const sc = cur && SCENES[cur];
    const need = !reduce && !(NATIVE_UI && Date.now() - natTouch > 20000) && sc && (sc.night || sc.dusk || kind === 'rain' || kind === 'storm' || kind === 'snow' || kind === 'fog' || (force && Date.now() < forceUntil) || movers.length > 0);
    if (need && !running) { running = true; last = 0; requestAnimationFrame(frame); }
    else if (!need && running) { running = false; g.clearRect(0, 0, IW, IH); }
    if (reduce) { g.clearRect(0, 0, IW, IH); const T = cur && META.t[cur]; if (T && sc && (sc.night || sc.dusk)) { g.fillStyle = 'rgb(255,60,60)'; g.fillRect(T[0] - 1, T[1] - 1, 2, 2); g.fillRect(T[4] - 1, T[5] - 1, 2, 2); } }
  }

  function apply() {
    const box = $('scene');
    document.documentElement.classList.toggle('has-scene', mode !== 'off');
    if (mode === 'off') { box.hidden = true; running = false; label(); return; }
    box.hidden = false;
    kind = wxKind();
    const ss = season();
    let name;
    if (mode === 'auto') { const p = phase(); name = kind && kind !== 'clear' ? overcastOf(p) : p; }
    else if (mode === 'kapali') name = overcastOf(phase());
    else if (mode === 'dolunay') name = 'gece';
    else name = SCENES[mode] ? mode : phase();
    moonOn = name === 'gece' && (mode === 'dolunay' || moonIllum(new Date()) > 0.6);
    if (kind === 'clear') kind = null;
    const file = `stg-${ss}-${name}.webp`;
    if (file !== curFile) {
      const a = $('sceneA'), b = $('sceneB'), shown = front === 'A' ? a : b, next = shown === a ? b : a, tok = ++imgTok;
      next.onload = () => { if (tok !== imgTok) return; next.style.opacity = 1; shown.style.opacity = 0; front = next === a ? 'A' : 'B'; };
      next.src = file; cur = name; curFile = file;
    }
    sceneH = box.offsetHeight || 400;
    const sc = SCENES[cur];
    box.className = 'scene' + (sc.day ? ' day' : '') + (sc.night ? ' night' : '') + (kind === 'rain' || kind === 'storm' ? ' wet' : '') + (kind === 'snow' ? ' snowy' : '');
    seedFx(); setRun(); label();
    if (typeof Media !== 'undefined') Media.meta();
  }
  function label() {
    const el = $('wx'); if (!el && !NATIVE_UI) return;
    const parts = [];
    if (wxOn && wx) parts.push(wx.t + '°');
    const k = wxKind();
    if (k && k !== 'clear') parts.push(WX(wx.code)[1] + (cur && SCENES[cur].night ? ' gece' : ''));
    else if (cur && mode !== 'off') parts.push(moonOn ? 'dolunay' : SCENES[cur].n);
    label.t = parts.join(' · '); if (!el) return;
    el.innerHTML = '<small>Stuttgart</small>' + esc(parts.join(' · ') || 'sevdası');
  }
  function info() {
    const s = sun(new Date()), f = ms => new Date(ms).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
    return { rise: f(s.rise), set: f(s.set), moon: Math.round(moonIllum(new Date()) * 100), season: SEASON_N[season()], scene: cur ? (moonOn ? 'dolunay gecesi' : SCENES[cur].n) : '-', wx: wx && wxOn ? `${wx.t}°C, ${WX(wx.code)[1]}` : null };
  }
  return {
    PICK, info, get meta() { return META; }, get cur() { return cur; },
    start() { apply(); fetchWx(); lifeStart(); setInterval(() => { apply(); fetchWx(); }, 60000); document.addEventListener('visibilitychange', () => { if (!document.hidden) { apply(); fetchWx(); } }); },
    get mode() { return mode; }, get wxOn() { return wxOn; }, get wxKind() { return wxKind(); },
    setMode(m) { mode = m; LS.set('gp-scene', m); curFile = null; apply(); },
    setWx(v) { wxOn = v; LS.set('gp-wx-on', v); if (v) fetchWx(true); apply(); },
    get artUrl() { return curFile; }, get beatOn() { return beatOn; }, lifeTest(k) { if (NATIVE_UI) nui('sceneLife', k); spawn(k); }, get lifeOn() { return lifeOn; }, setLife(v) { lifeOn = v; LS.set('gp-life', v); if (!v) { movers = []; setRun(); } },
    preview(k) { force = k; forceUntil = Date.now() + 60000; sparks = []; nextBurst = 0; setRun(); setTimeout(setRun, 60500); }, get special() { return special(); }, setBeat(v) { beatOn = v; LS.set('gp-beat', v); },
    // IPA: aynı manzara Swift ekranlarının içindeki manzara.html'de çalışır, ayarlar buradan gider
    wake() { setRun(); },
    state() { return { mode, wxOn, wx, lifeOn, beatOn, force: Date.now() < forceUntil ? force : null, forceUntil, label: label.t || '' }; },
    sync(o) { mode = o.mode; wxOn = o.wxOn; if (o.wx) wx = o.wx; beatOn = o.beatOn; if (lifeOn && !o.lifeOn) movers = []; lifeOn = o.lifeOn; if (o.force) { if (force !== o.force) { sparks = []; nextBurst = 0; } force = o.force; } forceUntil = o.forceUntil || 0; apply(); },
    describe() { const i = info(); return `Stuttgart'ta şu an ${i.season}, ${i.scene}${i.wx ? ', hava ' + i.wx : ''}. Bugün gün doğumu ${i.rise}, batımı ${i.set}. Ay %${i.moon} dolu.`; }
  };
})();

/* ================= Uygulama durumu ================= */
const App = {
  songs: [], lists: [], queue: [], curId: null, loadingId: null,
  view: 'lib', openList: null, query: '',
  prefs: Object.assign({ shuffle: false, repeat: 'off', sort: 'added' }, LS.get('gp-prefs', {})),
  byId(id) { return this.songs.find(s => s.id === id); },
  sortSongs() { this.songs.sort((a, b) => (a.added || 0) - (b.added || 0)); },
  savePrefs() { LS.set('gp-prefs', this.prefs); },
  match(t) {
    if (t.spId) { const s = this.songs.find(x => x.spId === t.spId); if (s) return s; }
    const nt = norm(t.title), na = norm(t.artist).split(' ').slice(0, 2).join(' ');
    if (!nt) return null;
    return this.songs.find(s => norm(s.title) === nt && (!na || !s.artist || norm(s.artist).includes(na) || na.includes(norm(s.artist).split(' ').slice(0, 2).join(' ')))) || null;
  },
  filtered() {
    const q = norm(this.query);
    let list = q ? this.songs.filter(s => norm([s.title, s.artist, s.album].join(' ')).includes(q)) : this.songs.slice();
    const k = this.prefs.sort;
    if (k === 'title') list.sort((a, b) => (a.title || '').localeCompare(b.title || '', 'tr'));
    else if (k === 'artist') list.sort((a, b) => (a.artist || '~').localeCompare(b.artist || '~', 'tr') || (a.title || '').localeCompare(b.title || '', 'tr'));
    else list.reverse();
    return list;
  },
  // sıra her zaman bütün arşivden kurulur; arama sadece şarkıyı bulmak içindir
  get userName() { return LS.get('gp_name', '') || ''; },
  setName(n, quiet) { n = String(n || '').trim().slice(0, 18); if (!n) return; LS.set('gp_name', n); if (!quiet) toast('Merhaba ' + n + '!'); try { UI.account(); } catch (e) {} },
  all() { const q = this.query; this.query = ''; const l = this.filtered(); this.query = q; return l; }
};
const fx = Engine.fx;
const isWide = () => matchMedia('(min-width:920px)').matches;
const signed = (v, d) => (v > 0.0001 ? '+' : '') + (Math.abs(v) < Math.pow(10, -d) / 2 ? (0).toFixed(d).replace('.', ',') : num(v, d));

/* ================= Çalma kontrolü ================= */
let loadToken = 0;
async function playSong(id, queue) {
  const s = App.byId(id); if (!s) return;
  if (typeof Radio !== 'undefined' && Radio.on && !Radio.own) Radio.stop(true);
  Engine.unlock();
  if (queue) App.queue = queue;
  if (!App.queue.includes(id)) App.queue = App.all().map(x => x.id);
  const tok = ++loadToken;
  App.curId = id; App.loadingId = id; Wave.song();
  UI.now(); UI.markOn(); UI.lists(); UI.busy('Kaset takılıyor');
  try {
    let blob = s.blob;
    if (!blob) {
      if (!Cloud.user || !s.audioPath) throw new Error('nofile');
      UI.busy('Buluttan indiriliyor');
      blob = await Cloud.download(s.audioPath);
      if (tok !== loadToken) return;
      s.blob = blob; DB.song(s);
    }
    SongFx.load(s);
    const ok = await Engine.load(id, blob, () => tok !== loadToken);
    if (!ok || tok !== loadToken) return;
    if (!s.duration) { s.duration = Engine.duration; DB.song(s); }
    UI.busy(null);
    Engine.play();
    AI.onSong(s);
  } catch (e) {
    if (tok !== loadToken) return;
    UI.busy(null);
    toast(e.message === 'nofile' ? 'Bu şarkının dosyası bu cihazda yok' : e.message === 'motor' ? 'Ses motoru açılamadı. Uygulamayı kapatıp yeniden aç.' : 'Şarkı açılamadı. Dosya bozuk ya da desteklenmiyor.');
  }
  if (tok !== loadToken) return;
  App.loadingId = null; UI.now(); UI.markOn(); if (App.view === 'lists') UI.lists(); Media.meta();
}
function toggle() {
  Engine.unlock();
  if (App.loadingId) return;
  if (!App.curId || Engine.loadedId !== App.curId) {
    const list = App.filtered();
    const first = App.curId || (App.prefs.shuffle ? list[Math.floor(Math.random() * list.length)] || {} : list[0] || {}).id;
    if (first) playSong(first); return;
  }
  Engine.playing ? Engine.pause() : Engine.play();
  UI.now();
}
// Karışık mod: bir kez karıştırılmış sabit sıra; geri tuşu gerçekten önceki şarkıya döner
let shuf = { base: '', order: [] };
function shuffleOrder(q) {
  const key = q.join(',');
  if (shuf.base !== key || !shuf.order.includes(App.curId)) {
    const rest = q.filter(id => id !== App.curId);
    for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; }
    shuf = { base: key, order: App.curId && q.includes(App.curId) ? [App.curId, ...rest] : rest };
  }
  return shuf.order;
}
function nextId(dir) {
  const q0 = App.queue.filter(id => App.byId(id));
  if (!q0.length) return null;
  const q = App.prefs.shuffle && q0.length > 1 ? shuffleOrder(q0) : q0;
  const i = q.indexOf(App.curId);
  let n = i + dir; if (n >= q.length) n = 0; if (n < 0) n = q.length - 1;
  return q[n];
}
function step(dir, auto) {
  if (dir > 0 && !auto && typeof Radio !== 'undefined' && Radio.on) return Radio.skip();
  if (auto && App.prefs.repeat === 'one') { Engine.seek(0); Engine.play(); UI.now(); return; }
  if (dir < 0 && Engine.pos > 3 && Engine.loadedId === App.curId) { Engine.seek(0); Media.pos(); return; }
  if (dir > 0) { const qid = Q.next(); if (qid) return playSong(qid); }
  const q0 = App.queue.filter(id => App.byId(id));
  const q = App.prefs.shuffle && q0.length > 1 ? shuffleOrder(q0) : q0;
  if (auto && App.prefs.repeat === 'off' && q.indexOf(App.curId) === q.length - 1) { UI.now(); return; }
  const id = nextId(dir); if (id) playSong(id);
}
Engine.on('end', () => { if (typeof Radio !== 'undefined' && Radio.on) Radio.onEnd(); else step(1, true); });
Engine.on('hint', m => toast(m));
Engine.on('state', () => { UI.now(); Wave.state(); Media.state(); if (Lamp.on) Lamp.upd(); });
Engine.on('busy', t => UI.busy(t));
Engine.on('mode', () => { toast('iPhone için hazırlamalı motora geçildi. Ton, yankı ve EQ çalışır; ayar değişince ses bir saniyede güncellenir.'); UI.now(); renderFx(); UI.account(); });

/* Kilit ekranı ve Kontrol Merkezi */
const Media = (() => {
  const ok = 'mediaSession' in navigator;
  let artFor = null, artUrl = null, extra = null, rebindFn = () => {};
  // Kapak yoksa: o anki Stuttgart manzarası + kaset etiketi
  async function makeArt(s) {
    try {
      const c = document.createElement('canvas'); c.width = c.height = 600; const g = c.getContext('2d');
      const cover = Img.url(s);
      const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = cover || Scene.artUrl || 'icon-512.png'; });
      if (cover) { g.drawImage(img, 0, 0, 600, 600); }
      else {
        const sw = img.naturalHeight, sx = Math.max(0, Math.min(img.naturalWidth - sw, 1080 - sw / 2));
        g.drawImage(img, sx, 0, sw, sw, 0, 0, 600, 600);
        const gr = g.createLinearGradient(0, 300, 0, 600); gr.addColorStop(0, 'rgba(19,11,15,0)'); gr.addColorStop(1, 'rgba(19,11,15,.9)'); g.fillStyle = gr; g.fillRect(0, 0, 600, 600);
        g.fillStyle = '#efe1c4'; g.beginPath(); g.roundRect ? g.roundRect(40, 420, 520, 130, 12) : g.rect(40, 420, 520, 130); g.fill();
        g.fillStyle = '#ff3f6d'; g.fillRect(40, 520, 520, 10); g.fillStyle = '#f4b13e'; g.fillRect(40, 530, 520, 7);
        g.fillStyle = '#2b1b14'; g.font = '700 46px "GP Hand", cursive'; g.textBaseline = 'alphabetic';
        let t = s.title; while (g.measureText(t).width > 470 && t.length > 3) t = t.slice(0, -2) + '…'; g.fillText(t, 64, 480);
        g.fillStyle = '#6b4a3a'; g.font = '600 32px "GP Hand", cursive'; let a = s.artist || 'Gönül Plak'; while (g.measureText(a).width > 470 && a.length > 3) a = a.slice(0, -2) + '…'; g.fillText(a, 64, 512);
      }
      return c.toDataURL('image/jpeg', 0.85);
    } catch (e) { return null; }
  }
  async function meta() {
    if (!ok) return;
    const s = App.byId(App.curId); if (!s) return;
    const key = s.id + '|' + s.title + '|' + s.artist + '|' + (s.cover ? 1 : 0) + '|' + (Img.url(s) ? '' : Scene.artUrl);
    const set = url => { try { navigator.mediaSession.metadata = new MediaMetadata({ title: s.title, artist: s.artist || 'Bilinmeyen sanatçı', album: extra || s.album || 'Gönül Plak', artwork: [{ src: url || 'icon-512.png', sizes: '600x600', type: url && url.startsWith('data:') ? 'image/jpeg' : 'image/png' }] }); } catch (e) {} };
    if (artFor === key && artUrl) return set(artUrl);
    set(artUrl && artFor && artFor.startsWith(s.id + '|') ? artUrl : null);
    const u = await makeArt(s); if (App.curId !== s.id) return;
    artFor = key; artUrl = u; set(u);
  }
  const pos = raf(() => {
    if (!ok) return;
    try { navigator.mediaSession.playbackState = Engine.loadedId && Engine.playing ? 'playing' : 'paused'; } catch (e) {}
    state();
    if (!Engine.duration || Engine.loadedId !== App.curId) return;
    const r = fx.rate || 1;
    try { navigator.mediaSession.setPositionState({ duration: Engine.duration / r, playbackRate: 1, position: Math.min(Engine.pos, Engine.duration) / r }); } catch (e) {}
  });
  if (ok) {
    const h = (a, f) => { try { navigator.mediaSession.setActionHandler(a, f); } catch (e) {} };
    h('play', () => { Engine.unlock(); if (Engine.loadedId === App.curId) Engine.play(); else toggle(); UI.now(); });
    h('pause', () => { Engine.pause(); UI.now(); });
    h('previoustrack', () => step(-1));
    h('nexttrack', () => step(1));
    h('seekbackward', null); h('seekforward', null);   // iOS ±10 sn yerine önceki/sonraki şarkı göstersin
    rebindFn = () => {
      const br = Engine.bridgeActive;
      h('previoustrack', () => step(-1)); h('nexttrack', () => step(1));
      // canlı ses <audio> üstünden akarken iOS ±10 tuşlarını gösterebiliyor: onlar da şarkı değiştirsin
      h('seekbackward', br ? () => step(-1) : null); h('seekforward', br ? () => step(1) : null);
      h('seekto', d => { if (d && isFinite(d.seekTime)) { Engine.seek(d.seekTime * (fx.rate || 1)); pos(); } });
    };
    h('seekto', d => { if (d && isFinite(d.seekTime)) { Engine.seek(d.seekTime * (fx.rate || 1)); pos(); } });
    h('stop', () => { Engine.pause(); UI.now(); });
  }
  function setExtra(t) { if (t === extra) return; extra = t; meta(); }
  let wasPlaying = false;
  function state() { const p = Engine.playing; if (p && !wasPlaying) { rebindFn(); setTimeout(rebindFn, 600); } wasPlaying = p; }
  return { meta, pos, setExtra, state };
})();

/* ================= Simgeler ================= */
const ICON = {
  play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7.5 4.8v14.4L19.5 12z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6.5 4.5h4v15h-4zM13.5 4.5h4v15h-4z"/></svg>',
  more: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>',
  cloud: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M7 18a5 5 0 1 1 1-9.9A6 6 0 0 1 19.5 10 4 4 0 0 1 18 18z"/></svg>',
  cloudDown: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M7 18a5 5 0 1 1 1-9.9A6 6 0 0 1 19.5 10 4 4 0 0 1 18 18"/><path d="M12 11v7m-3-3 3 3 3-3"/></svg>',
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
  edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>',
  export: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12m-4-4 4 4 4-4"/><path d="M5 15v4a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4"/></svg>',
  trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/></svg>',
  sort: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 6h18M6 12h12M10 18h4"/></svg>',
  rvb: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 20V10a9 9 0 0 1 18 0v10"/><path d="M7 20v-8a5 5 0 0 1 10 0v8"/></svg>',
  echo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 12h2M9 8v8M14 10v4M19 11v2"/></svg>',
  tape: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="5" width="20" height="14" rx="2.5"/><circle cx="8" cy="11" r="2"/><circle cx="16" cy="11" r="2"/></svg>',
  vinyl: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/><path d="M12 3a9 9 0 0 1 9 9" opacity=".5"/></svg>',
  radio: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="8" width="18" height="12" rx="2"/><circle cx="15" cy="14" r="3"/><path d="M7 12h3M7 16h3M6 8l10-5"/></svg>',
  d8: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 14a8 4 0 1 0 16 0"/><path d="M3 12h3M18 12h3"/><circle cx="12" cy="9" r="3"/></svg>'
};
const PAL = ['#ff3f6d', '#f4b13e', '#5bc0be', '#a06cd5', '#f15bb5', '#8ac926', '#ff8c42'];
function hash(s) { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); }
function miniTape(seed) {
  const c = PAL[hash(seed) % PAL.length], c2 = PAL[(hash(seed) >> 3) % PAL.length];
  return `<svg viewBox="0 0 52 52"><rect width="52" height="52" fill="#2a1920"/><rect x="6" y="13" width="40" height="27" rx="3" fill="#3a252c"/><rect x="9" y="16" width="34" height="15" rx="2" fill="#efe1c4"/><rect x="9" y="25" width="34" height="3" fill="${c}"/><rect x="9" y="28" width="34" height="2" fill="${c2}"/><rect x="17" y="21" width="18" height="8" rx="3" fill="#130b0f"/><circle cx="21" cy="25" r="2.4" fill="#efe1c4"/><circle cx="31" cy="25" r="2.4" fill="#efe1c4"/><path d="M14 40l2-5h20l2 5" fill="#2c1b21"/></svg>`;
}
const thumb = (url, seed) => `<span class="th">${url ? `<img src="${esc(url)}" alt="" loading="lazy" decoding="async">` : miniTape(seed || 'x')}</span>`;
function setThumb(el, url, seed) {
  const img = el.querySelector('img');
  if (url) { if (!img || img.getAttribute('src') !== url) el.innerHTML = `<img src="${esc(url)}" alt="">`; }
  else if (img || el.dataset.seed !== String(seed)) { el.innerHTML = miniTape(seed || 'x'); el.dataset.seed = String(seed); }
}
const rangeFill = el => el.style.setProperty('--p', ((el.value - el.min) / (el.max - el.min) * 100) + '%');

/* ================= Kaset ================= */
const Tape = (() => {
  const tL = $('tapeL'), tR = $('tapeR'), hL = $('hubL'), hR = $('hubR');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let aL = 0, aR = 0, last = 0, run = false, label = '';
  const R0 = 16, R1 = 41;
  function radii() {
    const p = Engine.duration && Engine.loadedId === App.curId ? Math.min(1, Engine.pos / Engine.duration) : 0;
    return [Math.sqrt(R0 * R0 + (1 - p) * (R1 * R1 - R0 * R0)), Math.sqrt(R0 * R0 + p * (R1 * R1 - R0 * R0))];
  }
  function frame(t) {
    const dt = last ? Math.min(0.1, (t - last) / 1000) : 0; last = t;
    const [rl, rr] = radii();
    tL.setAttribute('r', rl.toFixed(2)); tR.setAttribute('r', rr.toFixed(2));
    if (!reduce && Engine.playing) { const v = 46 * fx.rate; aL += dt * v / rl * 57.3; aR += dt * v / rr * 57.3; }
    hL.setAttribute('transform', `translate(148 125) rotate(${aL % 360})`); hR.setAttribute('transform', `translate(252 125) rotate(${aR % 360})`);
    if (run) requestAnimationFrame(frame);
  }
  function fit(el, text, maxW, size, min) {
    text = String(text).normalize('NFC');
    el.textContent = text; el.setAttribute('font-size', size);
    try {
      let s = size;
      while (s > min && el.getComputedTextLength() > maxW) { s -= 1; el.setAttribute('font-size', s); }
      let t = text;
      while (t.length > 3 && el.getComputedTextLength() > maxW) { t = t.slice(0, -2); el.textContent = t + '…'; }
    } catch (e) {}
  }
  return {
    label(s, url) {
      const key = (s ? s.id + '|' + s.title + '|' + s.artist + '|' + (url || '') : '') + '|' + ($('cassette').dataset.font || '');
      if (key === label) return; label = key;
      const cv = $('cCover'), w = url ? 240 : 292;
      cv.innerHTML = url ? `<image href="${esc(url)}" x="318" y="30" width="48" height="48" preserveAspectRatio="xMidYMid slice"/>` : '';
      fit($('cTitle'), s ? s.title : 'Plak koy, gönlünü aç', w, 27, 17);
      fit($('cArtist'), s ? (s.artist || 'bilinmeyen sanatçı') : 'arşivden bir şarkı seç', w, 20, 14);
      if (!$('cTitle').getComputedTextLength()) label = ''; // görünmezken ölçülemez, görünür olunca yeniden sığdır
    },
    spin(dSec) { if (reduce) return; const [rl, rr] = radii(), v = dSec * 46; aL += v / rl * 57.3; aR += v / rr * 57.3; frame(performance.now()); },
    sync() { const want = Engine.playing && !NATIVE_UI; if (want && !run) { run = true; last = 0; requestAnimationFrame(frame); } else if (!want) { run = false; frame(performance.now()); } }
  };
})();

/* ================= Arayüz ================= */
function setSeek(t, d) {
  const v = d ? t / d * 1000 : 0, s = $('seek'); s.value = v; rangeFill(s);
  $('cur').textContent = fmt(t / fx.rate); $('dur').textContent = fmt(d / fx.rate);
  $('miniBar').style.width = (v / 10) + '%';
}
let dragging = false;
Engine.on('time', t => { if (!dragging && Engine.loadedId === App.curId) setSeek(t, Engine.duration); Media.pos(); X.onTime(); Wave.onTime(t); });
Engine.on('decoded', (id, a, b, sr) => Wave.build(id, a, b, sr));

const UI = {
  now() {
    const s = App.byId(App.curId), url = Img.url(s);
    Skin.apply(s); Deck.label(s); Deck.sync();
    Tape.label(s, url);
    $('npT').textContent = s ? s.title : 'Henüz kaset takılmadı';
    $('npA').textContent = s ? [s.artist || 'Bilinmeyen sanatçı', s.album, s.year].filter(Boolean).join(' · ') : 'Arşivden bir şarkıya dokun';
    const on = Engine.playing && Engine.loadedId === App.curId;
    $('play').innerHTML = on ? ICON.pause : ICON.play; $('miniPlay').innerHTML = on ? ICON.pause : ICON.play;
    $('play').setAttribute('aria-label', on ? 'Duraklat' : 'Çal');
    ['prev', 'next', 'play'].forEach(id => $(id).disabled = !App.songs.length);
    if (Engine.loadedId !== App.curId) setSeek(0, s && s.duration || 0); else setSeek(Engine.pos, Engine.duration);
    $('mini').hidden = !s || App.view === 'now' || App.view === 'pool' || isWide();
    if (s) { $('miniT').textContent = s.title; $('miniA').textContent = s.artist || 'Bilinmeyen sanatçı'; setThumb($('miniTh'), url, s.id); }
    let nx = '';
    if (s) {
      if (App.prefs.repeat === 'one') nx = 'Bu şarkı tekrar çalacak';
      else if (typeof Q !== 'undefined' && Q.items.length) { const n = App.byId(Q.items[0]); if (n) nx = `Sırada: <b>${esc(n.title)}</b>${Q.items.length > 1 ? ` <span class="qn">+${Q.items.length - 1}</span>` : ''}`; }
      else if (App.prefs.shuffle) nx = 'Sırada: karışık';
      else { const n = App.byId(nextId(1)); if (n && n.id !== s.id) nx = `Sırada: <b>${esc(n.title)}</b>`; }
    }
    if (typeof Sleep !== 'undefined' && Sleep.left) nx += (nx ? ' · ' : '') + `<b>uyku ${Sleep.left} dk</b>`;
    $('upnext').innerHTML = nx;
    $('engineTag').textContent = Engine.mode === 'live' ? 'canlı motor' : 'hazırlamalı motor';
    Tape.sync(); Media.pos();
  },
  markOn() {
    document.querySelectorAll('#list .row.on, #vLists .row.on').forEach(r => r.classList.remove('on'));
    document.querySelectorAll(`[data-id="${CSS.escape(App.curId || '')}"]`).forEach(r => r.classList.add('on'));
  },
  busy(t) { $('busy').hidden = !t; if (t) $('busy').textContent = t.replace(/…$/, ''); },
  modes() {
    $('shuffle').setAttribute('aria-pressed', App.prefs.shuffle);
    $('repeat').setAttribute('aria-pressed', App.prefs.repeat !== 'off');
    $('repeatOne').hidden = App.prefs.repeat !== 'one';
    $('repeat').setAttribute('aria-label', 'Tekrarla: ' + ({ off: 'kapalı', all: 'tüm liste', one: 'tek şarkı' })[App.prefs.repeat]);
  },
  lib() {
    const list = App.filtered();
    $('count').textContent = App.songs.length ? App.songs.length + ' kaset' + (App.query ? ` · ${list.length} sonuç` : '') : '';
    $('syncState').textContent = Cloud.state;
    const em = $('empty'); em.hidden = App.songs.length > 0;
    if (!App.songs.length && !em.dataset.done) {
      em.dataset.done = 1;
      em.innerHTML = `${miniTape('gönül').replace('viewBox="0 0 52 52"', 'viewBox="4 10 44 32"')}<strong>Arşivin bomboş</strong><p>Telefondaki MP3, M4A veya WAV şarkılarını ekle. İçlerinde yazan ad, sanatçı, albüm ve kapak otomatik okunur.</p>
        <label class="btn primary" style="position:relative">Şarkı ekle<input type="file" accept="audio/*,.mp3,.m4a,.aac,.wav,.flac" multiple style="position:absolute;inset:0;opacity:0" data-add></label>`;
    }
    if (typeof Rack !== 'undefined' && Rack.view !== 'liste') return Rack.render(list);
    $('list').className = 'rows';
    $('list').innerHTML = list.map(s => {
      const st = s.cloud ? (s.blob ? ICON.cloud : ICON.cloudDown) : '';
      return `<li class="row${s.id === App.curId ? ' on' : ''}" data-id="${esc(s.id)}">${thumb(Img.url(s), s.id)}
        <span class="m"><div class="t">${esc(s.title)}</div><div class="a">${st}<span>${esc(s.artist || 'Bilinmeyen sanatçı')}</span></div></span>
        <span class="rt">${s.duration ? fmt(s.duration) : ''}<button class="more" data-edit="${esc(s.id)}" aria-label="Seçenekler">${ICON.more}</button></span></li>`;
    }).join('');
  },
  lists() {
    const v = $('vLists');
    if (App.openList) {
      const L = App.lists.find(l => l.id === App.openList);
      if (!L) { App.openList = null; return UI.lists(); }
      const rows = L.tracks.map((t, i) => ({ t, i, s: App.match(t) }));
      const ready = rows.filter(r => r.s).length;
      v.innerHTML = `<div class="lhead"><button class="iconbtn" id="listBack" aria-label="Geri">${ICON.back}</button>
          <div class="grow"><h2>${esc(L.name)}</h2><div class="sub">${ready}/${L.tracks.length} şarkı çalınabilir</div></div>
          ${ready ? '<button class="btn primary" id="listPlay">Çal</button>' : ''}${L.source === 'spotify' && Spotify.connected ? `<button class="btn sp" id="listSp" aria-label="Spotify'da çal">${ready ? 'Spotify' : 'Spotify\'da çal'}</button>` : ''}</div>
        ${L.source === 'spotify' && ready < L.tracks.length ? `<p class="msg" style="margin:-4px 0 12px">Dosyası olan ${ready} şarkı burada efektlerle çalar. Diğerlerine dokununca Spotify uygulamasında çalar (Premium). Spotify sesine ton ve yankı uygulanamaz; istersen "Dosya ekle" ile MP3'ünü bağla.</p>` : ''}
        <ul class="rows">${rows.map(({ t, i, s }) => `<li class="row${s ? '' : ' missing'}${s && s.id === App.curId ? ' on' : ''}" ${s ? `data-id="${esc(s.id)}"` : (t.spId ? `data-sp="${i}"` : '')}>
          ${thumb(s ? Img.url(s) || t.coverUrl : t.coverUrl, t.title)}
          <span class="m"><div class="t">${esc(t.title)}</div><div class="a"><span>${esc(t.artist)}</span></div></span>
          ${s ? `<button class="more" data-edit="${esc(s.id)}" aria-label="Seçenekler">${ICON.more}</button>` : `<span class="rt">${t.spId && Spotify.connected ? `<span class="spdot" aria-hidden="true">${ICON.play}</span>` : ''}<button class="chipbtn" data-attach="${i}">Dosya ekle</button></span>`}</li>`).join('')}</ul>
        <div style="height:18px"></div><button class="btn" id="listShare" style="width:100%;margin-bottom:10px">Listeyi paylaş (link)</button><button class="btn danger" id="listDel" style="width:100%">Listeyi sil</button>`;
      return;
    }
    const sp = Spotify.enabled ? (Spotify.connected ? `<button class="btn sp" id="spImport">Spotify'dan aktar</button>` : `<button class="btn sp" id="spConnect">Spotify'ı bağla</button>`) : '';
    v.innerHTML = `<div class="toprow"><div><span class="kicker">derdimin</span><h1>Listeleri</h1></div><div class="acts">${sp}</div></div>` +
      (App.lists.length ? `<div class="cards">${App.lists.map(L => {
        const ready = L.tracks.filter(t => App.match(t)).length;
        return `<button class="card" data-list-open="${esc(L.id)}"><span class="img" style="${L.image ? `background-image:url('${esc(L.image)}')` : ''}">${L.image ? '' : miniTape(L.name)}</span>
          <span class="cn">${esc(L.name)}</span><span class="cs">${ready}/${L.tracks.length} hazır</span></button>`;
      }).join('')}</div>` :
      `<div class="empty">${miniTape('liste').replace('viewBox="0 0 52 52"', 'viewBox="4 10 44 32"')}<strong>Henüz liste yok</strong><p>${Spotify.enabled
        ? 'Spotify\'ı bağla; listelerin ve beğendiklerin ad, sanatçı ve kapaklarıyla gelsin. Arşivindeki şarkılar otomatik eşleşir.'
        : 'Spotify listelerini getirmek için rehberdeki Spotify adımını yapıp config.js dosyasına Client ID\'yi yaz.'}</p></div>`);
  },
  acctBtn() {},
  account() {
    const el = $('vAcct'); if (!el) return;
    let cloud;
    if (!Cloud.enabled) cloud = `<p class="msg">Bulut henüz kurulmadı. Rehberdeki Supabase adımını yapıp config.js dosyasına adresi ve anahtarı yazınca burada giriş ekranı çıkar.</p>`;
    else if (Cloud.user) cloud = `<p class="msg">Giriş yapıldı: <strong>${esc(Cloud.user.email)}</strong></p><p class="msg">${esc(Cloud.state || '')}</p>
      <div class="btns"><button class="btn" id="acSyncBtn">Şimdi eşitle</button><button class="btn danger" id="acOut">Çıkış yap</button></div>`;
    else cloud = `<p class="msg">Giriş yaparsan şarkıların bilgileri ve kapaklarıyla buluta yedeklenir, telefon değişse de kaybolmaz.</p>
      <div class="field"><label for="acMail">E-posta</label><input id="acMail" type="email" autocomplete="email" inputmode="email"></div>
      <div class="field"><label for="acPw">Şifre (en az 6 karakter)</label><input id="acPw" type="password" autocomplete="current-password"></div>
      <p class="msg" id="acMsg" hidden></p>
      <div class="btns"><button class="btn primary" id="acIn">Giriş yap</button><button class="btn" id="acUp">Hesap oluştur</button></div>`;
    let sp;
    if (!Spotify.enabled) sp = `<p class="msg">Spotify bağlantısı için rehberdeki Spotify adımını yapıp Client ID'yi config.js'e yaz.</p>`;
    else if (Spotify.connected) sp = `<p class="msg">Bağlı hesap: <strong>${esc(Spotify.me ? Spotify.me.name : 'Spotify')}</strong></p>
      <div class="btns"><button class="btn sp" id="acSpImport">Liste aktar</button><button class="btn danger" id="acSpOut">Bağlantıyı kes</button></div>`;
    else sp = `<p class="msg">Listelerini ve beğendiklerini getirir, şarkılarına doğru ad ve kapak bulur.</p><button class="btn sp" id="acSpIn">Spotify'ı bağla</button>`;
    const d = Engine.info();
    el.innerHTML = `<div class="toprow"><div><span class="kicker">hesabım</span><h1>Ben</h1></div></div>
      <div class="group"><h3>Bulut</h3>${cloud}</div>
      <div class="group"><h3>Spotify</h3>${sp}</div>
      <div class="group"><h3>Gönül Dostu</h3>
        <p class="msg">Şarkılara laf atan, seninle dertleşen, istersen kaseti senin yerine yöneten yapay zekâ (Claude). Anahtar sadece bu telefonda saklanır.</p>
        <div class="field"><label for="aiKey">Claude API anahtarı</label><input id="aiKey" type="password" autocomplete="off" placeholder="sk-ant-..." value="${esc(AI.key)}"></div>
        <p class="msg" id="aiMsg" hidden></p>
        <div class="btns"><button class="btn primary" id="aiSave">Kaydet ve dene</button>${AI.key ? '<button class="btn danger" id="aiDel">Anahtarı sil</button>' : ''}</div>
        <div class="field"><label>Zekâ</label><div class="seg" id="aiModel"><button data-aim="akilli" aria-pressed="${AI.model === 'akilli'}">Akıllı (Sonnet)</button><button data-aim="hizli" aria-pressed="${AI.model === 'hizli'}">Hızlı ve ucuz (Haiku)</button></div>
          <span class="sub">Akıllı: daha derin sohbet, mesaj başı ~0,6 cent. Hızlı: ~0,05 cent. Şarkı başı yorumları her zaman hızlı modelle yapılır.</span></div>
        <div class="toggle"><div class="tl"><span>İnternetten bilgi baksın</span><span class="sub">Şarkı ve sanatçı bilgisini doğrular, kaynak gösterir. Arama başına ~1 cent.</span></div><button class="sw" id="aiWeb" role="switch" aria-checked="${AI.web}" aria-label="İnternet araması"></button></div>
        <div class="toggle"><div class="tl"><span>Şarkı başlayınca laf atsın</span><span class="sub">Her şarkıya bir kez, kısa</span></div><button class="sw" id="aiAuto" role="switch" aria-checked="${AI.auto}" aria-label="Otomatik yorum"></button></div>
        <div class="field"><label>Gönül Dostu'nun seninle ilgili notları</label>
          ${AI.mem.length ? `<ul class="memlist">${AI.mem.map((m, i) => `<li><span>${esc(m.t)}</span><button class="more" data-forget="${i}" aria-label="Notu sil">×</button></li>`).join('')}</ul>` : '<span class="sub">Henüz not yok. Sohbet ettikçe sevdiklerini öğrenip not alır.</span>'}</div>
        <button class="btn" id="aiClear">Sohbet geçmişini temizle</button></div>
      <div class="group"><h3>Stuttgart manzarası</h3>
        <p class="msg">${(() => { const i = Scene.info(); return `Bugün Stuttgart'ta gün doğumu <strong>${i.rise}</strong>, batımı <strong>${i.set}</strong>. Ay %${i.moon} dolu.${i.wx ? ' Hava: ' + esc(i.wx) + '.' : ''}`; })()}</p>
        <div class="chips" id="sceneChips">${[['auto', 'Gerçek saat ve hava'], ...Object.entries(Scene.PICK), ['off', 'Kapalı']].map(([k, n]) => `<button class="chip${Scene.mode === k ? ' on' : ''}" data-scene="${k}">${n}</button>`).join('')}</div>
        <div class="toggle"><div class="tl"><span>Canlı Stuttgart havası</span><span class="sub">Yağmur yağıyorsa manzarada da yağar · Hava verisi: Open-Meteo</span></div><button class="sw" id="wxOn" role="switch" aria-checked="${Scene.wxOn}" aria-label="Canlı hava"></button></div>
        <div class="toggle"><div class="tl"><span>Hareketli manzara</span><span class="sub">Ara sıra yoldan araba geçer, gökten uçak süzülür, kuşlar uçar</span></div><button class="sw" id="lifeOn" role="switch" aria-checked="${Scene.lifeOn}" aria-label="Hareketli manzara"></button></div>
        <div class="chips" style="margin:-4px 0 10px">${[['car', 'Araba geçsin'], ['plane', 'Uçak geçsin'], ['birds', 'Kuşlar']].map(([k, n]) => `<button class="chip" data-life="${k}">${n}</button>`).join('')}</div>
        <div class="field"><label>Kaset ekranında</label><div class="seg">${[['kaset', 'Kaset'], ['plak', 'Plak'], ['yok', 'Kapalı']].map(([k, n]) => `<button data-deck="${k}" aria-pressed="${Deck.kind === k}">${n}</button>`).join('')}</div></div>
        <div class="field"><label>Özel günler (kendiliğinden gelir; 1 dakikalık önizleme)</label><div class="chips">${[['xmas', 'Weihnachtsmarkt'], ['silvester', 'Silvester'], ['wasen', 'Wasen']].map(([k, n]) => `<button class="chip" data-spc="${k}">${n}</button>`).join('')}</div><span class="sub">Weihnachtsmarkt 26 Kasım–23 Aralık, Silvester 31 Aralık akşamı, Wasen ilkbahar ve sonbahar şenliklerinde. Akşam ve gece sahnesinde görünür.</span></div>
        <div class="toggle"><div class="tl"><span>Fernsehturm ritme göre parlasın</span><span class="sub">Akşam ve gece sahnesinde kulenin ışığı çalan şarkının vuruşlarıyla yanıp söner</span></div><button class="sw" id="beatOn" role="switch" aria-checked="${Scene.beatOn}" aria-label="Ritme göre Fernsehturm"></button></div></div>
      ${X.acct()}
      <div class="group"><h3>Ses motoru</h3>
        <p class="msg">Sadece canlı motor çalışır: ayarlar anında duyulur. Ses takılırsa uygulama motoru kendisi tazeler, hazırlamalı motora geçmez.</p>
        <p class="msg" hidden>${d.mode === 'live' ? '' : 'Hazırlamalı: ses arka planda işlenip çalınır. Her iPhone\'da çalışır, kilit ekranında da devam eder. Ayar değişince yaklaşık bir saniyede güncellenir.'}</p>
        <pre class="diag" id="diagText">${esc(['motor: ' + d.mode + (d.motor ? ' (hazır)' : ''), 'ses: ' + d.ctx, 'oturum: ' + d.session, d.ua, '', ...d.events].join('\n'))}</pre>
        <button class="btn" id="diagCopy">Teknik bilgiyi kopyala</button></div>
      <div class="group"><h3>Profil</h3><div class="field"><label>Adın</label><input id="meName" maxlength="18" autocomplete="nickname" value="${esc(App.userName)}" placeholder="Adını yaz"></div><span class="sub">Oyunlarda ve Gönül Dostu'nda bu isim görünür.</span></div>
      <div class="group"><h3>Uygulama</h3><p class="msg">Sürüm <strong>${VERSION}</strong></p><div class="field"><label>Dil / Sprache</label><div class="seg" id="langSeg"><button data-lang="tr" aria-pressed="${window.GP_LANG !== 'de'}">Türkçe</button><button data-lang="de" aria-pressed="${window.GP_LANG === 'de'}">Deutsch</button></div></div><button class="btn" id="upd">Güncellemeyi kontrol et</button></div>`;
  }
};

/* ================= Sekmeler ================= */
/* ================= S-Bahn Stuttgart (canlı) =================
   Kaynak 1: VVS'nin açık EFA servisi (gerçek zamanlı, durak sıraları ve koordinatlarıyla).
   Haritadaki konumlar tahmini: her trenin canlı kalkış/varış saatlerinden iki durak arasında nerede olduğu hesaplanır.
   Kaynak 2 (VVS'ye ulaşılamazsa): v6.db.transport.rest, sadece kalkış tablosu. Sunucu yok, anahtar yok. */
const SB = (() => {
  const COL = { S1: '#5fae3b', S2: '#e2231a', S3: '#f39a1e', S4: '#0b66b2', S5: '#1ba6df', S6: '#8a5a36', S60: '#8d9c2c', S62: '#c7742c', RB47: '#8e63c9' };
  const LINES = Object.keys(COL);
  const VVS = 'https://www3.vvs.de/mngvvs/';
  const DBR = 'https://v6.db.transport.rest';
  // Eren'in isimleri
  const REN = { 'Korntal-Münchingen': 'S-Korntal-Münchingen', 'Schwieberdingen': 'S-Schwieberdingen', 'Heimerdingen': 'S-Heimerdingen', 'Hemmingen': 'S-Hemmingen',
    'Ditzingen': 'S-Ditzingen', 'Münchingen': 'S-Münchingen', 'Korntal': 'S-Korntal', 'Gerlingen': 'S-Gerlingen', 'Leonberg': 'S-Leonberg', 'Fellbach': 'S-Fellbach', 'Ludwigsburg': 'L*b*' };
  const renRe = new RegExp('(^|[^\\wÄÖÜäöüß-])(' + Object.keys(REN).sort((a, b) => b.length - a.length).join('|') + ')(?![\\wÄÖÜäöüß])', 'g');
  const nm = s => String(s || '').replace(/^Stuttgart[, ]+/, '').replace(renRe, (m, pre, w) => pre + REN[w]);
  const HUBS = [{ q: 'Stuttgart Hauptbahnhof (tief)', want: /hauptbahnhof.*tief|tief.*hauptbahnhof/i, n: 200 }, { q: 'Renningen', want: /renningen/i, n: 90 }, { q: 'Korntal', want: /korntal/i, n: 70 }];
  const DEF = [{ id: null, name: 'Hauptbahnhof (tief)' }, { id: null, name: 'Stadtmitte' }, { id: null, name: 'Schwabstraße' }];

  let src = LS.get('gp-sb-src', 'vvs'), ids = LS.get('gp-sb-ids2', {});
  let recent = LS.get('gp-sb-recent', DEF), cur = recent[0] || DEF[0];
  let deps = [], err = '', busy = false, at = 0, timers = [], filter = null, built = false, offline = false;
  const net = { trips: [], stops: new Map(), at: 0, busy: false, err: '' };

  const j = async (u, ms = 12000) => { const c = new AbortController(); const t = setTimeout(() => c.abort(), ms); try { const r = await fetch(u, { signal: c.signal }); if (!r.ok) throw new Error('HTTP ' + r.status); return await r.json(); } finally { clearTimeout(t); } };
  const lineOf = (...xs) => { for (const x of xs) { const n = String(x || '').replace(/\s+/g, '').toUpperCase(); let m = n.match(/^S(\d{1,2})$/); if (m) return 'S' + m[1]; if (/^R?B?47$/.test(n) && n !== '47' || n === 'RB47') return 'RB47'; } return null; };
  const isLine = (tr) => { const l = lineOf(tr.disassembledName, tr.number, tr.name && tr.name.replace(/^(S-Bahn|R-Bahn|Regionalbahn)\s*/i, '')); if (l) return l;
    if (/47/.test(String(tr.number || tr.name || '')) && /strohg|R-?Bahn|RB|Regional/i.test(String((tr.product && tr.product.name) || '') + (tr.name || '') + (tr.operator && tr.operator.name || ''))) return 'RB47'; return null; };
  const T = x => x ? new Date(x).getTime() : NaN;
  const stamp = d => { const p = n => String(n).padStart(2, '0'); return { date: `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}`, time: `${p(d.getHours())}${p(d.getMinutes())}` }; };

  // EFA konumunu sade durak bilgisine çevir (peron -> durak)
  function stopInfo(l) {
    if (!l) return null;
    const s0 = (l.type === 'platform' || /^(Gleis|Bstg|Steig)/i.test(l.disassembledName || '')) && l.parent ? l.parent : l;
    const id = String(s0.id || l.id || '').split(':').slice(0, 3).join(':');
    const full = s0.name || l.name || '';
    let town = s0.parent && s0.parent.type === 'locality' ? s0.parent.name : (full.includes(', ') ? full.split(', ')[0] : '');
    let d = s0.disassembledName || (full.includes(', ') ? full.split(', ').slice(1).join(', ') : full);
    d = d.replace(/^Bf\.?\s+|\s+Bf\.?$/i, '').trim();
    if (/^(Bahnhof|Bf\.?|Hbf\.?|ZOB)$/i.test(d) || !d) d = town || d;
    let c = s0.coord || l.coord;
    if (Array.isArray(c) && c.length >= 2 && Math.abs(c[0]) <= 90 && Math.abs(c[1]) <= 180) { c = c[0] < c[1] ? [c[1], c[0]] : [c[0], c[1]]; } else c = null;
    return { id, name: d, town: town === 'Stuttgart' ? '' : town, coord: c };
  }
  const label = s => nm(s.name);

  // ---- VVS EFA
  async function vvsFind(q, want) {
    const r = await j(VVS + 'XML_STOPFINDER_REQUEST?outputFormat=rapidJSON&coordOutputFormat=WGS84[dd.ddddd]&type_sf=any&anyObjFilter_sf=2&name_sf=' + encodeURIComponent(q));
    const xs = (r.locations || []).filter(l => l.type === 'stop');
    const rail = xs.filter(l => !l.productClasses || l.productClasses.some(c => c <= 1));
    const pool = rail.length ? rail : xs;
    pool.sort((a, b) => ((want && want.test(b.name) ? 1e4 : 0) + (b.isBest ? 500 : 0) + (b.matchQuality || 0)) - ((want && want.test(a.name) ? 1e4 : 0) + (a.isBest ? 500 : 0) + (a.matchQuality || 0)));
    return pool.map(l => Object.assign(stopInfo(l), { id: l.id }));
  }
  function evDep(e) {
    const tr = e.transportation || {}, ln = isLine(tr); if (!ln) return null;
    const pl = T(e.departureTimePlanned), es = T(e.departureTimeEstimated);
    const rs = e.realtimeStatus || [];
    return { line: ln, dest: nm(tr.destination && tr.destination.name), planned: pl, est: isNaN(es) ? null : es, rt: !isNaN(es) || rs.includes('MONITORED'),
      cancelled: rs.includes('TRIP_CANCELLED') || e.isCancelled === true,
      platform: (e.location && e.location.properties && (e.location.properties.platformName || e.location.properties.platform)) || (e.location && /^Gleis/i.test(e.location.disassembledName || '') ? e.location.disassembledName : '') || '',
      info: [].concat(e.infos || []).map(i => i.subtitle || i.title || i.content || '').filter(Boolean).map(x => x.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()) };
  }
  async function vvsDeps(id) {
    const r = await j(VVS + 'XML_DM_REQUEST?outputFormat=rapidJSON&mode=direct&type_dm=any&useRealtime=1&depType=stopEvents&limit=80&name_dm=' + encodeURIComponent(id));
    return (r.stopEvents || []).map(evDep).filter(Boolean);
  }
  // Ağ: merkez duraklardan geçen bütün seferleri durak sıralarıyla çek
  async function vvsNet() {
    const from = stamp(new Date(Date.now() - 65 * 60000));
    const trips = new Map(), stops = new Map();
    const results = await Promise.all(HUBS.map(async h => {
      const key = 'vvs:hub:' + h.q;
      let id = ids[key];
      if (!id) { const f = await vvsFind(h.q, h.want); if (!f.length) return []; id = ids[key] = f[0].id; LS.set('gp-sb-ids2', ids); }
      const r = await j(`${VVS}XML_DM_REQUEST?outputFormat=rapidJSON&coordOutputFormat=WGS84[dd.ddddd]&mode=direct&type_dm=any&useRealtime=1&depType=stopEvents&includeCompleteStopSeq=1&limit=${h.n}&itdDate=${from.date}&itdTime=${from.time}&name_dm=${encodeURIComponent(id)}`, 20000);
      return r.stopEvents || [];
    }).map(p => p.catch(() => [])));
    for (const evs of results) for (const e of evs) {
      const d = evDep(e); if (!d) continue;
      const here = Object.assign({}, e.location || {}, { arrivalTimePlanned: e.arrivalTimePlanned || e.departureTimePlanned, arrivalTimeEstimated: e.arrivalTimeEstimated || e.departureTimeEstimated, departureTimePlanned: e.departureTimePlanned, departureTimeEstimated: e.departureTimeEstimated });
      const seq = [].concat(e.previousLocations || [], [here], e.onwardLocations || []);
      let off = null; const st = [];
      for (const l of seq) {
        const s = stopInfo(l); if (!s || !s.id) continue;
        const pa = T(l.arrivalTimePlanned || l.departureTimePlanned), pd = T(l.departureTimePlanned || l.arrivalTimePlanned);
        const ea = T(l.arrivalTimeEstimated), ed = T(l.departureTimeEstimated);
        if (!isNaN(ed)) off = ed - pd; else if (!isNaN(ea)) off = ea - pa;
        const o = off || 0;
        const arr = !isNaN(ea) ? ea : pa + o, dep = !isNaN(ed) ? ed : pd + o;
        if (isNaN(arr) && isNaN(dep)) continue;
        st.push({ id: s.id, name: s.name, coord: s.coord, arr: isNaN(arr) ? dep : arr, dep: isNaN(dep) ? arr : dep, pa: isNaN(pa) ? pd : pa });
        if (s.coord) { const k = stops.get(s.id) || Object.assign({ lines: new Set() }, s); k.lines.add(d.line); if (!k.coord) k.coord = s.coord; stops.set(s.id, k); }
      }
      if (st.length < 2) continue;
      const key = d.line + '|' + st[0].id + '|' + st[0].pa + '|' + st[st.length - 1].id;
      const old = trips.get(key);
      if (!old || st.length > old.st.length) trips.set(key, { key, line: d.line, dest: d.dest, cancelled: d.cancelled, st, info: d.info });
    }
    return { trips: [...trips.values()], stops };
  }
  // ---- DB (transport.rest)
  async function dbFind(q) {
    const r = await j(DBR + '/locations?results=10&addresses=false&poi=false&query=' + encodeURIComponent(q));
    return (r || []).filter(l => l.type === 'stop' || l.type === 'station').map(l => ({ id: l.id, name: l.name.replace(/^Stuttgart[- ]?/, '') || l.name, town: '', coord: l.location ? [l.location.latitude, l.location.longitude] : null }));
  }
  async function dbDeps(id) {
    const q = 'duration=70&results=60&suburban=true&nationalExpress=false&national=false&regionalExpress=false&regional=true&bus=false&ferry=false&subway=false&tram=false&taxi=false';
    const r = await j(`${DBR}/stops/${encodeURIComponent(id)}/departures?${q}`, 14000);
    return (r.departures || r || []).map(d => { const ln = lineOf(d.line && d.line.name); if (!ln) return null;
      return { line: ln, dest: nm(d.direction), planned: T(d.plannedWhen || d.when), est: d.when ? T(d.when) : null, rt: d.delay !== null && d.delay !== undefined,
        cancelled: !!d.cancelled, platform: d.platform || d.plannedPlatform || '', info: (d.remarks || []).filter(x => x.type === 'warning').map(x => x.summary || x.text).filter(Boolean) }; }).filter(Boolean);
  }
  const API = { vvs: { find: vvsFind, deps: vvsDeps }, db: { find: dbFind, deps: dbDeps } };
  async function withSrc(fn) {
    try { return await fn(API[src], src); }
    catch (e) { const other = src === 'vvs' ? 'db' : 'vvs'; const r = await fn(API[other], other); src = other; LS.set('gp-sb-src', src); return r; }
  }
  // Seçili durağın kimliği: önce ağdaki duraklardan (kesin doğru), yoksa aramadan (sadece tren durakları)
  async function stopId(s, sv) {
    if (sv === 'vvs' && s.id && /^de:/.test(s.id)) return s.id;
    if (sv === 'db' && s.dbId) return s.dbId;
    const want = s.name.toLowerCase().replace(/\s*\(tief\)/, '');
    if (sv === 'vvs') for (const x of net.stops.values()) if (x.name.toLowerCase() === s.name.toLowerCase() || (x.town && (x.town + ' ' + x.name).toLowerCase() === s.name.toLowerCase())) return x.id;
    const key = sv + ':' + s.name; if (ids[key]) return ids[key];
    const list = await API[sv].find((sv === 'db' ? '' : '') + (/^(Hauptbahnhof|Stadtmitte|Feuersee|Schwabstraße|Universität|Österfeld|Vaihingen|Rohr|Bad Cannstatt|Feuerbach|Zuffenhausen|Nordbahnhof)/.test(s.name) ? 'Stuttgart ' : '') + s.name);
    if (!list.length) throw new Error('Durak bulunamadı');
    const best = list.find(l => l.name.toLowerCase().includes(want) && (!/hauptbahnhof/i.test(s.name) || /tief/i.test(l.name) || sv === 'db')) || list.find(l => l.name.toLowerCase().includes(want)) || list[0];
    ids[key] = best.id; LS.set('gp-sb-ids2', ids); return best.id;
  }

  const delay = d => d.est ? Math.round((d.est - d.planned) / 60000) : 0;
  const when = d => d.est || d.planned;
  const mins = d => Math.round((when(d) - Date.now()) / 60000);
  const hm = t => new Date(t).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });

  // ---- Tren konumu (iki durak arasında doğrusal)
  function where(tr, t) {
    const s = tr.st; if (tr.cancelled || t < s[0].dep - 30000 || t > s[s.length - 1].arr + 30000) return null;
    for (let i = 0; i < s.length; i++) {
      if (t <= s[i].dep && t >= s[i].arr - 1) return s[i].coord ? { c: s[i].coord, at: s[i], next: s[i + 1] || null, prev: s[i], i } : null;
      const n = s[i + 1];
      if (n && t > s[i].dep && t < n.arr) {
        if (!s[i].coord || !n.coord) return null;
        const f = (t - s[i].dep) / Math.max(1, n.arr - s[i].dep);
        return { c: [s[i].coord[0] + (n.coord[0] - s[i].coord[0]) * f, s[i].coord[1] + (n.coord[1] - s[i].coord[1]) * f], at: null, next: n, prev: s[i], i };
      }
    }
    if (t < s[0].dep && s[0].coord) return { c: s[0].coord, at: s[0], next: s[1], prev: s[0], i: 0 };
    return null;
  }
  const tripDelay = (tr, p) => { const x = p && (p.next || p.at); return x ? Math.round((x.arr - x.pa) / 60000) : 0; };

  function status() {
    const t = Date.now();
    return LINES.map(l => {
      if (src !== 'vvs' || !net.trips.length) {
        const xs = deps.filter(d => d.line === l);
        if (!xs.length) return { l, k: 'none', t: '—' };
        const dl = Math.max(0, ...xs.map(delay)); return { l, k: xs.some(d => d.cancelled) ? 'bad' : dl >= 10 ? 'bad' : dl >= 3 ? 'mid' : 'ok', t: xs.some(d => d.cancelled) ? 'iptal var' : dl >= 3 ? '+' + dl + ' dk' : 'dakik' };
      }
      const ts = net.trips.filter(x => x.line === l);
      const run = ts.map(x => ({ x, p: where(x, t) })).filter(o => o.p);
      const can = ts.filter(x => x.cancelled && x.st.some(s => Math.abs(s.dep - t) < 45 * 60000)).length;
      if (!run.length && !can) return { l, k: 'none', t: 'sefer yok' };
      const ds = run.map(o => Math.max(0, tripDelay(o.x, o.p)));
      const mx = ds.length ? Math.max(...ds) : 0, avg = ds.length ? ds.reduce((a, b) => a + b, 0) / ds.length : 0;
      if (can) return { l, k: 'bad', t: can + ' iptal' };
      if (mx >= 10 || avg >= 6) return { l, k: 'bad', t: '+' + mx + ' dk' };
      if (mx >= 3) return { l, k: 'mid', t: '+' + mx + ' dk' };
      return { l, k: 'ok', t: run.length + ' tren · dakik' };
    });
  }
  function mood(ss) {
    const bad = ss.filter(x => x.k === 'bad').length, mid = ss.filter(x => x.k === 'mid').length;
    if (!ss.some(x => x.k !== 'none')) return '';
    if (bad >= 3) return 'Stammstrecke yine dertli. Trenler de gönül gibi, gelmiyor 🥀';
    if (bad) return 'Bir hat aksıyor. Bekleyene "Bekle Beni" çalsın.';
    if (mid) return 'Hafif rötar var, bir şarkı boyu gecikme.';
    return 'Bugün trenler dakik. Kader bu sefer yüzüne güldü.';
  }

  // ---- Harita (Leaflet + CARTO koyu harita)
  let L_ = null, map = null, lineLayer = null, stopLayer = null, trainLayer = null, marks = new Map(), drawnNet = 0, moveT = null;
  function loadLeaflet() {
    if (window.L) return Promise.resolve(window.L);
    if (loadLeaflet.p) return loadLeaflet.p;
    return loadLeaflet.p = new Promise((res, rej) => {
      const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css'; document.head.appendChild(css);
      const sc = document.createElement('script'); sc.src = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js'; sc.onload = () => res(window.L); sc.onerror = () => { loadLeaflet.p = null; rej(new Error('Harita yüklenemedi')); }; document.head.appendChild(sc);
    });
  }
  async function ensureMap() {
    const el = $('sbMap'); if (!el) return;
    if (map) { map.invalidateSize(); return; }
    try { L_ = await loadLeaflet(); } catch (e) { el.innerHTML = '<p class="msg" style="padding:16px">Harita yüklenemedi. İnterneti kontrol et.</p>'; return; }
    if (map || !$('sbMap')) return;
    map = L_.map(el, { zoomControl: false, attributionControl: true, preferCanvas: true, tap: true }).setView([48.79, 9.18], 10);
    L_.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, className: 'osmdark', attribution: '© OpenStreetMap' }).addTo(map);
    L_.control.zoom({ position: 'bottomright' }).addTo(map);
    lineLayer = L_.layerGroup().addTo(map); stopLayer = L_.layerGroup().addTo(map); trainLayer = L_.layerGroup().addTo(map);
    drawNet(); moveTrains();
  }
  function drawNet() {
    if (!map || !net.at || drawnNet === net.at) return;
    drawnNet = net.at; lineLayer.clearLayers(); stopLayer.clearLayers();
    const seen = new Set(), bounds = [];
    for (const tr of net.trips) {
      const pts = tr.st.filter(s => s.coord).map(s => s.coord); if (pts.length < 2) continue;
      const sig = tr.line + ':' + [...tr.st.map(s => s.id)].sort().join(',');
      if (seen.has(sig)) continue; seen.add(sig);
      L_.polyline(pts, { color: COL[tr.line], weight: 3, opacity: filter && filter !== tr.line ? .12 : .6, interactive: false }).addTo(lineLayer);
      bounds.push(...pts);
    }
    for (const s of net.stops.values()) {
      if (!s.coord) continue;
      const isCur = cur && (cur.id === s.id || label(s) === label(cur));
      L_.circleMarker(s.coord, { radius: isCur ? 6 : 3.2, color: isCur ? '#ff3f6d' : '#f5e7d0', weight: isCur ? 3 : 1.4, fillColor: '#130b0f', fillOpacity: 1 })
        .bindTooltip(label(s), { direction: 'top', offset: [0, -4] })
        .on('click', () => pick({ id: s.id, name: s.name }))
        .addTo(stopLayer);
    }
    if (bounds.length && !drawNet.fitted) { drawNet.fitted = true; map.fitBounds(L_.latLngBounds(bounds).pad(0.04)); }
  }
  function moveTrains() {
    clearTimeout(moveT);
    if (!map || !$('sbMap')) return;
    const t = Date.now(), live = new Set();
    for (const tr of net.trips) {
      if (filter && tr.line !== filter) continue;
      const p = where(tr, t); if (!p) continue;
      live.add(tr.key);
      const dl = tripDelay(tr, p);
      let m = marks.get(tr.key);
      const html = `<span class="sbtm${dl >= 5 ? ' late' : ''}" style="--c:${COL[tr.line]}">${tr.line === 'RB47' ? '47' : tr.line}</span>`;
      if (!m) { m = L_.marker(p.c, { icon: L_.divIcon({ className: 'sbtw', html, iconSize: [34, 20], iconAnchor: [17, 10] }), keyboard: false, riseOnHover: true }).addTo(trainLayer); m._h = html; marks.set(tr.key, m); m.on('click', () => m.openPopup()); }
      else { m.setLatLng(p.c); if (m._h !== html) { m.setIcon(L_.divIcon({ className: 'sbtw', html, iconSize: [34, 20], iconAnchor: [17, 10] })); m._h = html; } }
      const nx = p.at ? `${label(p.at)} durağında` : p.next ? `sıradaki: ${label(p.next)} ${hm(p.next.arr)}` : '';
      m.bindPopup(`<b>${tr.line}</b> → ${esc(tr.dest)}<br>${esc(nx)}<br>${dl >= 1 ? `<span style="color:#f4b13e">+${dl} dk rötar</span>` : 'dakik'}`, { closeButton: false });
    }
    for (const [k, m] of marks) if (!live.has(k)) { trainLayer.removeLayer(m); marks.delete(k); }
    const c = $('sbCount'); if (c) c.textContent = src === 'vvs' && net.trips.length ? `${live.size} tren yolda · tahmini konum` : '';
    if (!document.hidden) moveT = setTimeout(moveTrains, 1000);
  }

  // ---- Akış (seçili durağa gelen trenler, 20 dk)
  function flow() {
    const W = 340, X0 = 26, X1 = 330, span = 20;
    const xs = deps.filter(d => !d.cancelled && (!filter || d.line === filter)).map(d => ({ d, m: (when(d) - Date.now()) / 60000 })).filter(o => o.m > -0.5 && o.m <= span);
    const lanes = [];
    const dots = xs.map(o => { const x = X0 + Math.max(0, o.m) / span * (X1 - X0); let lane = 0; while (lanes[lane] !== undefined && x - lanes[lane] < 46) lane++; lanes[lane] = x; return { ...o, x, lane: Math.min(lane, 2) }; });
    const ticks = [0, 5, 10, 15, 20].map(m => `<g><line x1="${X0 + m / span * (X1 - X0)}" x2="${X0 + m / span * (X1 - X0)}" y1="86" y2="92" stroke="#ffffff40"/><text x="${X0 + m / span * (X1 - X0)}" y="106" text-anchor="middle">${m ? m + ' dk' : 'şimdi'}</text></g>`).join('');
    return `<svg class="sbflow" viewBox="0 0 ${W} 112" role="img" aria-label="Önümüzdeki 20 dakikada gelecek trenler">
      <rect x="${X0}" y="76" width="${X1 - X0}" height="4" rx="2" fill="#ffffff1a"/>
      <circle cx="${X0}" cy="78" r="7" fill="var(--bg)" stroke="var(--cream)" stroke-width="2.5"/>${ticks}
      ${dots.map(o => `<g transform="translate(${o.x.toFixed(1)},${(58 - o.lane * 22)})"><line y1="10" y2="${18 + o.lane * 22}" stroke="${COL[o.d.line]}" stroke-opacity=".5" stroke-dasharray="2 2"/><rect x="-20" y="-9" width="40" height="19" rx="9.5" fill="${COL[o.d.line]}"/><text y="4.5" text-anchor="middle" class="ln">${o.d.line === 'RB47' ? 'RB47' : o.d.line}</text>${delay(o.d) >= 3 ? `<circle cx="18" cy="-8" r="4.5" fill="var(--amber)" stroke="var(--bg)" stroke-width="1.5"/>` : ''}</g>`).join('')}
      ${dots.length ? '' : `<text x="${W / 2}" y="50" text-anchor="middle" class="empty">${busy ? 'yükleniyor…' : '20 dakika içinde tren yok'}</text>`}
    </svg>`;
  }

  // ---- Görünüm: iskelet bir kez kurulur (harita korunur), parçalar güncellenir
  function build() {
    const v = $('vSb');
    v.innerHTML = `<div class="toprow"><div><span class="kicker">canlı</span><h1>S-Bahn</h1></div>
        <div class="acts"><button class="iconbtn" id="sbRefresh" aria-label="Yenile"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/></svg></button></div></div>
      <div class="sbstops" id="sbChips"></div>
      <div class="sbcard sbmapcard"><div class="sbhead"><b>Canlı harita</b><span class="sub" id="sbCount"></span></div><div id="sbMap"></div></div>
      <div class="sbcard"><div class="sbhead"><b>Hat durumu</b><span class="sub">yoldaki trenlere göre, şu an</span></div><div class="sblines" id="sbLines"></div><p class="sbmood" id="sbMood" hidden></p></div>
      <div class="sbcard"><div class="sbhead"><b id="sbFlowT"></b><span class="sub" id="sbFlowS"></span></div><div id="sbFlow"></div></div>
      <p class="msg err" id="sbErr" hidden></p>
      <div class="sbinfo" id="sbInfo"></div>
      <ul class="sbdeps" id="sbDeps"></ul>
      <p class="msg sbsrc" id="sbSrc"></p>`;
    built = true; map = null; marks.clear(); drawnNet = 0;
  }
  function render() {
    const v = $('vSb'); if (!v || v.hidden) return;
    if (!built || !$('sbMap')) build();
    const ss = status();
    $('sbChips').innerHTML = recent.slice(0, 3).map((r, i) => `<button class="chip${label(r) === label(cur) ? ' on' : ''}" data-rec="${i}">${esc(label(r).replace(' (tief)', '').replace(/^Hauptbahnhof$/, 'Hbf'))}</button>`).join('')
      + `<button class="chip plus" id="sbAll" aria-label="Bütün istasyonlar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg></button>`;
    $('sbRefresh').firstElementChild.classList.toggle('spin', busy || net.busy);
    $('sbLines').innerHTML = ss.map(x => `<button class="sbl ${x.k}${filter === x.l ? ' sel' : ''}" data-line="${x.l}" style="--c:${COL[x.l]}"><span class="sbb">${x.l}</span><span class="s">${x.t}</span></button>`).join('');
    const md = mood(ss); $('sbMood').hidden = !md; $('sbMood').textContent = md;
    $('sbFlowT').textContent = label(cur).replace(' (tief)', '') + ' · gelen trenler';
    $('sbFlowS').textContent = (filter ? filter + ' süzülüyor · ' : '') + (at ? 'güncellendi ' + hm(at) : '');
    $('sbFlow').innerHTML = flow();
    const e = err || (src === 'vvs' ? net.err : ''); $('sbErr').hidden = !e; $('sbErr').textContent = e;
    const seen = new Set(), infos = [];
    for (const d of deps) for (const t of d.info) { const k = t.slice(0, 80); if (!seen.has(k)) { seen.add(k); infos.push({ line: d.line, t }); } }
    $('sbInfo').innerHTML = infos.slice(0, 4).map(i => `<p><span class="sbb" style="--c:${COL[i.line]}">${i.line}</span><span>${esc(nm(i.t))}</span></p>`).join('');
    const list = deps.filter(d => !filter || d.line === filter).slice(0, 20);
    $('sbDeps').innerHTML = list.map(d => { const m = mins(d), dl = delay(d);
      return `<li class="${d.cancelled ? 'can' : ''}"><span class="sbb" style="--c:${COL[d.line]}">${d.line}</span>
        <span class="m"><span class="t">${esc(d.dest)}</span><span class="a">${hm(d.planned)}${d.platform ? ' · Gleis ' + esc(String(d.platform).replace(/^Gleis\s*/i, '')) : ''}${d.rt ? '' : ' · plan'}</span></span>
        <span class="w">${d.cancelled ? '<em>iptal</em>' : `<b>${m <= 0 ? 'şimdi' : m + ' dk'}</b>${dl >= 1 ? `<span class="late${dl >= 5 ? ' hi' : ''}">+${dl}</span>` : (d.rt ? '<span class="ontime">✓</span>' : '')}`}</span></li>`; }).join('')
      || `<li class="ph">${busy ? 'Yükleniyor…' : (filter ? filter + ' bu duraktan geçmiyor ya da yakında sefer yok' : 'Şu an gösterilecek sefer yok')}</li>`;
    $('sbSrc').textContent = `Veri: ${src === 'vvs' ? 'VVS (EFA, gerçek zamanlı)' : 'Deutsche Bahn (transport.rest); harita için VVS gerekli'}. Haritadaki konumlar canlı saatlerden hesaplanan tahmindir. ✓ dakik, sarı rötar.`;
    ensureMap(); drawNet(); X.sbRender();
  }

  async function refresh(force) {
    if (busy) return; if (!force && Date.now() - at < 25000) return render();
    busy = true; err = ''; render();
    try {
      const out = await withSrc(async (A, sv) => A.deps(await stopId(cur, sv)));
      const now = Date.now() - 60000;
 deps = out.filter(d => when(d) > now).sort((a, b) => when(a) - when(b));
      at = Date.now(); offline = false;
      try { const c = LS.get('gp-sb-cache', {}); c[label(cur)] = { at, deps: deps.slice(0, 40) }; const ks = Object.keys(c); if (ks.length > 8) delete c[ks[0]]; LS.set('gp-sb-cache', c); } catch (e2) {}
    } catch (e) {
      const c = (LS.get('gp-sb-cache', {}) || {})[label(cur)];
      if (c && Date.now() - c.at < 4 * 3600000) { deps = c.deps.filter(d => when(d) > Date.now() - 60000); at = c.at; offline = true; busy = false; err = `Çevrimdışısın, ${hm(c.at)} verisi gösteriliyor (rötarlar güncel değil).`; render(); return; }
      err = e.message === 'Durak bulunamadı' ? 'Bu durak bulunamadı.' : 'Canlı veriye ulaşılamadı. İnternetini kontrol et, biraz sonra tekrar dene.'; }
    busy = false; render();
  }
  async function refreshNet(force) {
    if (net.busy || src !== 'vvs') return; if (!force && Date.now() - net.at < 55000) return;
    net.busy = true;
    try { const r = await vvsNet(); if (r.trips.length) { net.trips = r.trips; net.stops = r.stops; net.at = Date.now(); net.err = ''; } else if (!net.at) net.err = 'Harita için sefer bilgisi gelmedi.'; }
    catch (e) { if (!net.at) net.err = 'Harita verisine ulaşılamadı.'; }
    net.busy = false; render(); moveTrains();
  }
  function pick(s) {
    const r = { id: s.id || null, dbId: s.dbId || null, name: s.name };
    recent = [r].concat(recent.filter(x => label(x) !== label(r))).slice(0, 6); LS.set('gp-sb-recent', recent);
    cur = r; deps = []; at = 0; filter = null; drawnNet = 0;
    closeSheet('sbSheet'); refresh(true);
  }
  // ---- Bütün istasyonlar
  let sheetQ = '', searchT = null, remote = [];
  function allStops() {
    const xs = [...net.stops.values()].filter(s => [...s.lines].some(l => COL[l]));
    xs.sort((a, b) => label(a).localeCompare(label(b), 'de'));
    return xs;
  }
  function renderSheet() {
    const q = sheetQ.trim().toLocaleLowerCase('tr');
    const xs = allStops().filter(s => !q || label(s).toLocaleLowerCase('tr').includes(q) || s.name.toLocaleLowerCase('tr').includes(q) || (s.town || '').toLocaleLowerCase('tr').includes(q));
    const rows = xs.map(s => `<li class="row sbst" data-pick="${esc(s.id)}"><span class="m"><span class="t">${esc(label(s))}</span><span class="a">${s.town && !label(s).includes(nm(s.town)) ? esc(nm(s.town)) : ''}</span></span><span class="rt sblns">${[...s.lines].filter(l => COL[l]).sort((a, b) => LINES.indexOf(a) - LINES.indexOf(b)).map(l => `<span class="sbb sm" style="--c:${COL[l]}">${l}</span>`).join('')}</span></li>`);
    const rem = remote.filter(r => !xs.some(s => s.id === r.id)).map(r => `<li class="row sbst" data-pickr="${esc(r.id)}"><span class="m"><span class="t">${esc(nm(r.name))}</span><span class="a">${esc(nm(r.town || ''))}</span></span></li>`);
    $('sbList').innerHTML = (rows.join('') + rem.join('')) || `<li class="ph">${net.busy ? 'İstasyonlar yükleniyor…' : q ? 'Bulunamadı' : 'İstasyon listesi canlı veriden gelir; adını yazarak da arayabilirsin.'}</li>`;
    $('sbCnt').textContent = xs.length ? `${xs.length} istasyon` : '';
  }
  let pickCb = null;
  function openAll(cb) {
    pickCb = typeof cb === 'function' ? cb : null;
    $('sbSheet').querySelector('h3').textContent = pickCb ? 'Nereye gidiyorsun?' : 'Bütün istasyonlar';
    sheetQ = ''; remote = []; $('sbQ').value = ''; openSheet('sbSheet'); renderSheet();
    if (!net.at) refreshNet(true).then(renderSheet);
  }
  function bind() {
    $('vSb').addEventListener('click', e => {
      const t = e.target;
      if (t.closest('#sbRefresh')) { refresh(true); refreshNet(true); return; }
      if (t.closest('#sbAll')) return openAll();
      if (X.sbClick(t)) return;
      const rc = t.closest('[data-rec]'); if (rc) return pick(recent[+rc.dataset.rec]);
      const ln = t.closest('[data-line]'); if (ln) { filter = filter === ln.dataset.line ? null : ln.dataset.line; drawnNet = 0; render(); moveTrains(); return; }
    });
    $('sbQ').addEventListener('input', () => {
      sheetQ = $('sbQ').value; renderSheet();
      clearTimeout(searchT);
      if (sheetQ.trim().length >= 3) searchT = setTimeout(async () => { try { remote = (await withSrc(A => A.find(sheetQ.trim()))).slice(0, 8); renderSheet(); } catch (e) {} }, 450);
    });
    $('sbList').addEventListener('click', e => {
      const a = e.target.closest('[data-pick]'); if (a) { const s = net.stops.get(a.dataset.pick); if (s) { if (pickCb) { const cb = pickCb; pickCb = null; closeSheet('sbSheet'); cb({ id: s.id, name: s.name }); } else pick({ id: s.id, name: s.name }); } return; }
      const b = e.target.closest('[data-pickr]'); if (b) { const r = remote.find(x => x.id === b.dataset.pickr); if (r) { if (src === 'db') pick({ id: null, dbId: r.id, name: r.name }); else pick({ id: r.id, name: r.name }); } }
    });
  }
  function start() {
    render(); refresh(); refreshNet();
    timers.forEach(clearInterval);
    timers = [setInterval(() => { if (!document.hidden) refresh(true); }, 30000), setInterval(() => { if (!document.hidden) refreshNet(true); }, 60000), setInterval(() => { if (!document.hidden) render(); }, 15000)];
    setTimeout(() => map && map.invalidateSize(), 300);
  }
  function stop() { timers.forEach(clearInterval); timers = []; clearTimeout(moveT); }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && timers.length) { refresh(true); refreshNet(true); moveTrains(); } });
  // radyo için: Stuttgart Hauptbahnhof (tief) S-Bahn kalkışları (canlı gecikme, iptal, VVS duyuruları)
  async function hubDeps() {
    const h = HUBS[0], key = 'vvs:hub:' + h.q;
    let id = ids[key];
    if (!id) { const f = await vvsFind(h.q, h.want); if (!f.length) return []; id = ids[key] = f[0].id; LS.set('gp-sb-ids2', ids); }
    return vvsDeps(id);
  }
  return { hubDeps, start, stop, bind, render, openAll, where, tripDelay, label, nm, COL, refreshNet, get net() { return net; }, get cur() { return cur; }, get deps() { return deps; }, get src() { return src; } };
})();

function setView(v, quiet) {
  if (NATIVE_UI && !quiet) { if (v === 'now') return nui('player', 1); nui('tab', v); }
  if (v === 'now' && isWide()) v = 'lib';
  const prevView = App.view; App.view = v;
  if (IOSAPP && prevView !== v) { const el = $('v' + { now: 'Now', lib: 'Lib', lists: 'Lists', sb: 'Sb', pool: 'Pool', acct: 'Acct' }[v]); if (el) { el.classList.remove('view-in'); void el.offsetWidth; el.classList.add('view-in'); } hap('select'); }
  $('vNow').hidden = v !== 'now'; $('vLib').hidden = v !== 'lib'; $('vLists').hidden = v !== 'lists'; $('vAcct').hidden = v !== 'acct'; $('vSb').hidden = v !== 'sb'; $('vPool').hidden = v !== 'pool';
  ['tNow', 'tLib', 'tLists', 'tSb', 'tPool', 'tAcct'].forEach(t => $(t).setAttribute('aria-selected', 'v' + t.slice(1) === 'v' + { now: 'Now', lib: 'Lib', lists: 'Lists', sb: 'Sb', pool: 'Pool', acct: 'Acct' }[v]));
  if (v === 'sb') SB.start(); else SB.stop();
  document.documentElement.classList.toggle('pool-on', v === 'pool');
  if (v === 'pool') Pool.open(); else Pool.close();
  document.documentElement.classList.remove('game-nav');
  if (v === 'acct') UI.account();
  if (v === 'lists') UI.lists();
  UI.now(); window.scrollTo(0, 0);
  if (v === 'now') requestAnimationFrame(() => { Wave.draw(); Wave.ui(); });
}
if (IOSAPP) {
  document.addEventListener('click', e => {
    const b = e.target.closest('button, .btn, [role=switch], [role=button], a'); if (!b || b.closest('.nav')) return;
    hap(b.id === 'play' || b.id === 'miniPlay' ? 'medium' : b.getAttribute('role') === 'switch' || b.classList.contains('sw') ? 'rigid' : 'light');
  }, true);
  // sayfaları (sheet) aşağı çekerek kapat, iOS gibi
  let dr = null;
  document.addEventListener('touchstart', e => {
    const c = e.target.closest('.sheet-card'); if (!c || c.scrollTop > 2 || e.touches.length > 1) return;
    if (e.target.closest('input, textarea, select, canvas, [data-nodrag], .dial, .crop, #cropBox')) return;
    dr = { c, sh: c.closest('.sheet'), x0: e.touches[0].clientX, y0: e.touches[0].clientY, t0: Date.now(), dy: 0, on: false };
  }, { passive: true });
  document.addEventListener('touchmove', e => {
    if (!dr) return; const t = e.touches[0], dx = t.clientX - dr.x0, dy = t.clientY - dr.y0;
    if (!dr.on) { if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) { dr = null; return; } if (dy < 8) return; if (dr.c.scrollTop > 2) { dr = null; return; } dr.on = true; }
    dr.dy = Math.max(0, dy); dr.c.style.transition = 'none'; dr.c.style.transform = 'translateY(' + dr.dy + 'px)';
    if (e.cancelable) e.preventDefault();
  }, { passive: false });
  document.addEventListener('touchend', () => {
    if (!dr) return; const d = dr; dr = null; if (!d.on) return;
    const v = d.dy / Math.max(1, Date.now() - d.t0);
    if (d.dy > 120 || (d.dy > 40 && v > 0.55)) {
      d.c.style.transition = 'transform .28s cubic-bezier(.32,.72,0,1)'; d.c.style.transform = 'translateY(110%)'; hap('light');
      setTimeout(() => { if (d.sh && d.sh.id) closeSheetNow(d.sh.id); }, 260);
    } else { d.c.style.transition = 'transform .45s cubic-bezier(.32,.72,0,1)'; d.c.style.transform = ''; }
  });
}
$('tNow').onclick = () => setView('now');
$('tLib').onclick = () => setView('lib');
$('tLists').onclick = () => { App.openList = null; setView('lists'); };
$('tAcct').onclick = () => setView('acct');
$('tSb').onclick = () => setView('sb');
$('tPool').onclick = () => setView('pool');
SB.bind();
$('miniOpen').onclick = () => { if (typeof Radio !== 'undefined' && Radio.on) Radio.open(); else setView('now'); };
$('miniTh').onclick = () => $('miniOpen').onclick();
$('miniPlay').onclick = toggle;
$('miniNext').onclick = () => { Engine.unlock(); step(1); };
matchMedia('(min-width:920px)').addEventListener('change', () => setView(App.view));

/* ================= Sheet ================= */
/* iOS: klavye kapanınca sayfa kayık kalıyor, alt sekmeler ve bildirimler ekranın ortasına kayıyordu.
   Klavye açılmadan önceki kaydırmayı saklayıp klavye kapanınca geri yüklüyoruz. */
(() => {
  const isField = el => el && (el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && !/^(range|checkbox|radio|file|button)$/.test(el.type)));
  let y0 = null;
  const restore = () => {
    if (isField(document.activeElement)) return;
    const vv = window.visualViewport;
    if (y0 !== null) { window.scrollTo(0, y0); }
    else if (vv && vv.offsetTop) window.scrollTo(0, window.scrollY);
    if (vv && vv.offsetTop > 0) window.scrollTo(0, window.scrollY - vv.offsetTop);
  };
  document.addEventListener('focusin', e => { if (isField(e.target) && y0 === null) y0 = window.scrollY; });
  document.addEventListener('focusout', e => {
    if (!isField(e.target)) return;
    [30, 180, 420].forEach(ms => setTimeout(() => { if (!isField(document.activeElement)) { restore(); if (ms === 420) y0 = null; } }, ms));
  });
  if (window.visualViewport) visualViewport.addEventListener('resize', () => {
    if (!isField(document.activeElement) && visualViewport.height >= window.innerHeight - 2) restore();
  });
})();
function openSheet(id) { const el = $(id); clearTimeout(el._ct); el.classList.remove('closing'); const c = el.querySelector('.sheet-card'); if (c) { c.style.transform = ''; c.style.transition = ''; } el.hidden = false; document.body.style.overflow = 'hidden'; hap('soft'); }
function closeSheet(id) {
  const el = $(id);
  if (IOSAPP && !el.hidden && !el.classList.contains('closing')) { el.classList.add('closing'); clearTimeout(el._ct); el._ct = setTimeout(() => { el.classList.remove('closing'); closeSheetNow(id); }, 290); return; }
  if (!el.classList.contains('closing')) closeSheetNow(id);
}
function closeSheetNow(id) { $(id).hidden = true; const c = $(id).querySelector('.sheet-card'); if (c) { c.style.transform = ''; c.style.transition = ''; } if (![...document.querySelectorAll('.sheet')].some(s => !s.hidden)) { document.body.style.overflow = ''; const vv = window.visualViewport; if (vv && vv.offsetTop > 0) setTimeout(() => window.scrollTo(0, window.scrollY - vv.offsetTop), 60); } }
document.querySelectorAll('.sheet').forEach(sh => sh.addEventListener('click', e => { if (e.target === sh && sh.id !== 'cropSheet') closeSheet(sh.id); }));
function menu(items) {
  $('menuBody').innerHTML = `<div class="menu">${items.map((it, i) => `<button data-i="${i}" class="${it.cls || ''}">${it.icon || ''}<span>${esc(it.label)}</span></button>`).join('')}</div><button class="btn" id="menuClose">Vazgeç</button>`;
  $('menuBody').onclick = e => {
    if (e.target.closest('#menuClose')) return closeSheet('menuSheet');
    const b = e.target.closest('[data-i]'); if (!b) return;
    const it = items[+b.dataset.i]; if (!it.keep) closeSheet('menuSheet'); it.run(b);
  };
  openSheet('menuSheet');
}

/* ================= Modlar ================= */
const EQ_PRESETS = {
  flat: { n: 'Düz', g: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  vokal: { n: 'Arabesk vokal', g: [-1, 0, 0, -1, -1, 1, 3, 3, 2, 1] },
  bass: { n: 'Bas', g: [6, 5, 4, 2, 0, 0, 0, 0, 0, 0] },
  baglama: { n: 'Bağlama', g: [0, 0, -1, -1, 0, 1, 2, 4, 4, 3] },
  keman: { n: 'Keman', g: [-2, -1, 0, 0, 1, 2, 3, 2, 1, 0] },
  gece: { n: 'Gece', g: [2, 2, 1, 0, 0, -1, -2, -2, -3, -4] },
  hoparlor: { n: 'Telefon hoparlörü', g: [-4, -2, 2, 3, 2, 1, 1, 2, 2, 0] }
};
const BASE = { rate: 1, semi: 0, rvbOn: false, echoOn: false, tapeOn: false, vinylOn: false, radioOn: false, d8On: false };
const PRESETS = [
  { id: 'orijinal', n: 'Orijinal', d: 'Olduğu gibi, katıksız', p: {} },
  { id: 'slowed', n: 'Slowed + Reverb', d: 'Yavaş, derin, gece üç', p: { rate: 0.85, semi: -2.81, rvbOn: true, rvbType: 'gazino', rvbMix: 0.35 } },
  { id: 'gazino', n: 'Gazino Gecesi', d: 'Sahne yankısı, hafif eko', p: { rvbOn: true, rvbType: 'gazino', rvbMix: 0.26, echoOn: true, echoTime: 0.34, echoFb: 0.2, echoMix: 0.13, eqOn: true, eq: EQ_PRESETS.vokal.g.slice(), eqPreset: 'vokal' } },
  { id: 'hamam', n: 'Hamam', d: 'Kubbede yankılanan ses', p: { rvbOn: true, rvbType: 'hamam', rvbMix: 0.45 } },
  { id: 'kaset', n: 'Eski Kaset', d: 'Bant titremesi, hışırtı', p: { tapeOn: true, tapeWow: 0.55, tapeHiss: 0.35, rvbOn: true, rvbType: 'oda', rvbMix: 0.12 } },
  { id: 'plak', n: '45\'lik Plak', d: 'Cızırtı, sıcak ses', p: { vinylOn: true, vinyl: 0.45, rvbOn: true, rvbType: 'oda', rvbMix: 0.1 } },
  { id: 'dolmus', n: 'Dolmuş Teybi', d: 'Küçük hoparlör, eski bant', p: { radioOn: true, tapeOn: true, tapeWow: 0.3, tapeHiss: 0.25 } },
  { id: 'damar', n: 'Ağır Damar', d: 'Biraz ağır, biraz pes', p: { rate: 0.92, semi: -1, rvbOn: true, rvbType: 'konser', rvbMix: 0.22 } },
  { id: 'd8', n: '8D Gönül', d: 'Ses başının etrafında döner', p: { d8On: true, d8Speed: 0.12, rvbOn: true, rvbType: 'oda', rvbMix: 0.15 } },
  { id: 'fernsehturm', n: 'Fernsehturm Tepesi', d: 'Şehrin üstünde, geniş ve derin', p: { rvbOn: true, rvbType: 'konser', rvbMix: 0.32, d8On: true, d8Speed: 0.06 } },
  { id: 'ubahn', n: 'U-Bahn Gecesi', d: 'Yeraltında yankılanan uzak ses', p: { rvbOn: true, rvbType: 'hamam', rvbMix: 0.36, echoOn: true, echoTime: 0.18, echoFb: 0.25, echoMix: 0.12, eqOn: true, eq: [-3, -2, 0, 1, 2, 1, 0, -2, -4, -6], eqPreset: 'custom' } },
  { id: 'neckar', n: 'Neckar Kenarı', d: 'Sakin, sudan gelen bir hüzün', p: { rate: 0.96, semi: -0.5, rvbOn: true, rvbType: 'oda', rvbMix: 0.2, tapeOn: true, tapeWow: 0.25, tapeHiss: 0.1, eqOn: true, eq: [2, 2, 1, 0, 0, -1, -2, -2, -3, -4], eqPreset: 'gece' } },
  { id: 'eskihiz', n: 'Eski Kaset Hızı', d: 'Eski damar kasetleri gibi hafif hızlı, ton da birlikte yukarı', p: { rate: 1.07, semi: 1.17, tapeOn: true, tapeWow: 0.12, tapeHiss: 0.06, rvbOn: true, rvbType: 'oda', rvbMix: 0.1, eqOn: true, eq: [1, 1, 0, 0, 1, 2, 2, 1, 0, -1], eqPreset: 'custom' } },
  { id: 'nightcore', n: 'Nightcore', d: 'Hızlı ve tiz', p: { rate: 1.25, semi: 3 } }
];
function renderModes() {
  const list = typeof Order !== 'undefined' ? Order.sorted() : PRESETS, ed = typeof Order !== 'undefined' && Order.editing;
  $('modes').innerHTML = list.map((m, i) => `<button class="mode${fx.preset === m.id ? ' on' : ''}" data-preset="${m.id}"><b>${m.n}</b><span>${m.d}</span>${ed ? `<span class="mmv"><i data-mmv="-1" data-id="${m.id}" ${i === 0 ? 'class="off"' : ''}>◀</i><i data-mmv="1" data-id="${m.id}" ${i === list.length - 1 ? 'class="off"' : ''}>▶</i></span>` : ''}</button>`).join('');
}
$('modes').addEventListener('click', e => {
  const b = e.target.closest('[data-preset]'); if (!b) return;
  const m = PRESETS.find(x => x.id === b.dataset.preset);
  Engine.setFx(Object.assign({}, BASE, m.id === 'orijinal' ? { eq: FREQS.map(() => 0), eqPreset: 'flat', preOn: false } : {}, m.p, { preset: m.id }));
  renderFx(); UI.now();
});
const custom = patch => Engine.setFx(Object.assign(patch, { preset: 'custom' }));

/* ================= Ses masası: radyo kadranları ================= */
const DIALS = [
  { id: 'rate', l: 'Tempo', min: 50, max: 150, def: 100, marks: [50, 75, 100, 125, 150], mk: v => '%' + v, get: () => fx.rate * 100, set: v => ({ rate: Math.round(v) / 100 }), fmt: v => '%' + Math.round(v), step: 1, snap: 1.2 },
  { id: 'semi', l: 'Ton', min: -12, max: 12, def: 0, marks: [-12, -6, 0, 6, 12], mk: v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v), get: () => fx.semi, set: v => ({ semi: Math.round(v * 20) / 20 }), fmt: v => signed(v, Math.abs(v - Math.round(v)) < 0.001 ? 0 : 2) + ' yarım ton', step: 1, snap: 0.15, semi: true },
  { id: 'rvb', l: 'Yankı', min: 0, max: 100, def: 0, marks: [0, 25, 50, 75, 100], mk: v => v, get: () => fx.rvbOn ? fx.rvbMix * 100 : 0, set: v => ({ rvbMix: Math.round(v) / 100, rvbOn: v >= 1 }), fmt: v => v >= 1 ? '%' + Math.round(v) + ' · ' + RVB_TYPES[fx.rvbType] : 'kapalı', step: 5 },
  { id: 'echo', l: 'Eko', min: 0, max: 100, def: 0, marks: [0, 25, 50, 75, 100], mk: v => v, get: () => fx.echoOn ? fx.echoMix * 100 : 0, set: v => ({ echoMix: Math.round(v) / 100, echoOn: v >= 1 }), fmt: v => v >= 1 ? '%' + Math.round(v) : 'kapalı', step: 5 }
];
function buildKnobs() {
  $('knobs').innerHTML = DIALS.map(d => `<div class="dial">
    <div class="dtop"><span class="dl">${d.l}</span><span class="dv" id="dv-${d.id}"></span>
      <span class="dsteps"><button data-dstep="${d.id}" data-d="-1" aria-label="${d.l} azalt">−</button><button data-dstep="${d.id}" data-d="1" aria-label="${d.l} artır">+</button><button data-dreset="${d.id}" aria-label="${d.l} sıfırla">↺</button></span></div>
    <div class="dscale" data-dial="${d.id}" role="slider" tabindex="0" aria-label="${d.l}">
      <span class="dfill" id="df-${d.id}"></span>
      ${d.marks.map((m, i) => `<span class="dmark${i === 0 ? ' l' : i === d.marks.length - 1 ? ' r' : ''}" style="left:${(m - d.min) / (d.max - d.min) * 100}%"><i></i>${d.mk(m)}</span>`).join('')}
      <span class="dneedle" id="dn-${d.id}"></span>
    </div></div>` + (d.id === 'rate' ? `<div class="aprow"><span class="apt">Hız değişince ton da plak gibi birlikte kalkıp iner</span><button class="apbtn" id="autoPitch" role="switch" aria-checked="false" aria-label="Auto Pitch"><span>AUTO PITCH</span><b>OFF</b></button></div>` : '')).join('');
}
function dialUI(d) {
  const v = d.get(), f = (v - d.min) / (d.max - d.min), f0 = (d.def - d.min) / (d.max - d.min);
  $('dn-' + d.id).style.left = (f * 100) + '%';
  const fl = $('df-' + d.id); fl.style.left = (Math.min(f, f0) * 100) + '%'; fl.style.width = (Math.abs(f - f0) * 100) + '%';
  $('dv-' + d.id).textContent = d.fmt(v);
  $('dv-' + d.id).classList.toggle('off', Math.abs(v - d.def) < 0.001);
  if (d.semi) $('dv-' + d.id).closest('.dial').classList.toggle('auto', !!fx.autoPitch);
}
(() => {
  const clampSnap = (d, v) => { v = Math.max(d.min, Math.min(d.max, v)); const r = Math.round(v); if (d.snap && Math.abs(v - r) < d.snap) v = r; return v; };
  const at = (d, x, el) => { const r = el.getBoundingClientRect(); return d.min + Math.max(0, Math.min(1, (x - r.left) / r.width)) * (d.max - d.min); };
  let act = null, pend = null;
  // sürükleme sırasında sadece o kadranı çiz, motoru kare başına bir kez güncelle
  const flush = raf(() => { if (!pend) return; const { d, v } = pend; pend = null; Engine.setFx(Object.assign(d.set(v), { preset: 'custom' })); const tx = $('dv-' + d.id).textContent; dialUI(d); if ($('dv-' + d.id).textContent !== tx) hap('select'); if (d.id === 'rate' && fx.autoPitch) dialUI(DIALS[1]); });
  const live = (d, v) => { pend = { d, v }; dialUI(Object.assign({}, d, { get: () => v })); flush(); };
  const finish = () => { renderFx(); };
  const start = (el, x, y) => { const d = DIALS.find(k => k.id === el.dataset.dial); act = { d, el, x, y, v: d.get(), moved: false, dir: null }; };
  const move = (x, y) => {
    if (!act) return false;
    const dx = x - act.x, dy = y - act.y;
    if (!act.dir) { if (Math.abs(dx) < 4 && Math.abs(dy) < 4) return true; act.dir = Math.abs(dx) >= Math.abs(dy) ? 'h' : 'v'; }
    if (act.dir === 'v') { act = null; return false; }
    act.moved = true;
    const r = act.el.getBoundingClientRect(), d = act.d;
    live(d, clampSnap(d, act.v + dx / r.width * (d.max - d.min)));
    return true;
  };
  const end = x => {
    if (!act) return;
    if (!act.moved && act.dir !== 'v' && x != null) { const d = act.d; live(d, clampSnap(d, at(d, x, act.el))); }
    act = null; setTimeout(finish, 0);
  };
  const K = $('knobs');
  if ('ontouchstart' in window) {
    K.addEventListener('touchstart', e => { const el = e.target.closest('[data-dial]'); if (!el || e.touches.length > 1) return; const t = e.touches[0]; start(el, t.clientX, t.clientY); }, { passive: true });
    K.addEventListener('touchmove', e => { if (!act) return; const t = e.touches[0]; if (move(t.clientX, t.clientY) && act && act.dir === 'h') e.preventDefault(); }, { passive: false });
    K.addEventListener('touchend', e => { const t = e.changedTouches[0]; end(t ? t.clientX : null); });
    K.addEventListener('touchcancel', () => { act = null; finish(); });
  } else {
    K.addEventListener('pointerdown', e => { const el = e.target.closest('[data-dial]'); if (!el) return; start(el, e.clientX, e.clientY); try { el.setPointerCapture(e.pointerId); } catch (er) {} });
    K.addEventListener('pointermove', e => move(e.clientX, e.clientY));
    K.addEventListener('pointerup', e => end(e.clientX)); K.addEventListener('pointercancel', () => { act = null; finish(); });
  }
  K.addEventListener('click', e => {
    if (e.target.closest('#autoPitch')) {
      const on = !fx.autoPitch, ch = on ? Math.abs(fx.rate - 1) > 0.001 : Math.abs(fx.semi) > 0.001;
      Engine.setFx(ch ? { autoPitch: on, preset: 'custom' } : { autoPitch: on }); renderFx(); UI.now();
      toast(on ? 'Auto Pitch açık: hız artınca ton da kalkar' : 'Auto Pitch kapalı: ton hızdan bağımsız');
      return;
    }
    const r = e.target.closest('[data-dreset]'); if (r) { const d = DIALS.find(x => x.id === r.dataset.dreset); custom(d.set(d.def)); renderFx(); return; }
    const b = e.target.closest('[data-dstep]'); if (!b) return;
    const d = DIALS.find(x => x.id === b.dataset.dstep), sg = +b.dataset.d;
    let v = d.get();
    v = d.semi ? (sg > 0 ? Math.floor(v + 1e-6) + 1 : Math.ceil(v - 1e-6) - 1) : Math.round((v + sg * d.step) / d.step) * d.step;
    custom(d.set(Math.max(d.min, Math.min(d.max, v)))); renderFx();
  });
  K.addEventListener('keydown', e => {
    const el = e.target.closest('[data-dial]'); if (!el) return;
    const d = DIALS.find(x => x.id === el.dataset.dial), st = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key];
    if (!st) return; e.preventDefault();
    custom(d.set(Math.max(d.min, Math.min(d.max, d.get() + st * (d.semi ? 0.5 : d.step))))); renderFx();
  });
})();
$('formant').onclick = () => { if (fx.autoPitch) { toast('Auto Pitch açıkken ses plak gibi bütünüyle kayar. Doğal vokal için Auto Pitch\'i kapat.'); return; } custom({ formant: !fx.formant }); renderFx(); };

/* ================= Dinleme geçmişi ve uyku zamanlayıcısı ================= */
const Hist = (() => {
  let h = LS.get('gp-hist', []);
  return {
    add(s) { h.push({ id: s.id, t: Date.now(), m: fx.preset, j: X.tripLine ? X.tripLine.split(' ')[0] : undefined }); if (h.length > 500) h = h.slice(-500); LS.set('gp-hist', h); },
    summary() {
      const now = Date.now(), day = 864e5, start = new Date(); start.setHours(0, 0, 0, 0);
      const today = h.filter(x => x.t >= start.getTime()).length;
      const month = h.filter(x => now - x.t < 30 * day);
      const cnt = (arr, key) => { const m = new Map(); arr.forEach(x => { const k = key(x); if (k) m.set(k, (m.get(k) || 0) + 1); }); return [...m.entries()].sort((a, b) => b[1] - a[1]); };
      const art = cnt(month, x => (App.byId(x.id) || {}).artist).slice(0, 5).map(([a, n]) => `${a} (${n})`).join(', ');
      const songs = cnt(month, x => (App.byId(x.id) || {}).title).slice(0, 5).map(([a, n]) => `${a} (${n})`).join(', ');
      const modes = cnt(month, x => x.m !== 'orijinal' && x.m !== 'custom' ? (PRESETS.find(p => p.id === x.m) || {}).n : null).slice(0, 3).map(([a, n]) => `${a} (${n})`).join(', ');
      const ago = t => { const m = Math.round((now - t) / 60000); return m < 60 ? m + ' dk önce' : m < 1440 ? Math.round(m / 60) + ' saat önce' : Math.round(m / 1440) + ' gün önce'; };
      const recent = h.slice(-8).reverse().map(x => { const s = App.byId(x.id); return s ? `${s.title} (${ago(x.t)})` : null; }).filter(Boolean).join('; ');
      return `Bugün ${today} şarkı dinlendi. Son 30 günde en çok dinlenen sanatçılar: ${art || 'henüz yok'}. En çok dinlenen şarkılar: ${songs || 'henüz yok'}. Sık kullanılan modlar: ${modes || 'yok'}. Son dinlenenler: ${recent || 'yok'}.`;
    }
  };
})();
const Sleep = (() => {
  let at = 0, timer = 0;
  const tick = () => {
    if (!at) return;
    const left = at - Date.now();
    if (left <= 0) { at = 0; clearInterval(timer); Engine.pause(); Engine.setDuck(1); UI.now(); toast('Uyku zamanı. Kaset durdu, iyi geceler.'); return; }
    if (left < 40000) Engine.setDuck(left / 40000);
    if (left < 70000 && !tick.fast) { tick.fast = true; clearInterval(timer); timer = setInterval(tick, 1000); }
    UI.now();
  };
  return {
    set(min) { at = min > 0 ? Date.now() + min * 60000 : 0; clearInterval(timer); tick.fast = false; Engine.setDuck(1); if (at) timer = setInterval(tick, 15000); UI.now(); },
    get left() { return at ? Math.max(0, Math.ceil((at - Date.now()) / 60000)) : 0; }
  };
})();

/* ================= Gönül Dostu (yapay zekâ) ================= */
const AI = (() => {
  const MODELS = { hizli: 'claude-haiku-5-5', akilli: 'claude-sonnet-5-5' };
  let key = LS.get('gp-ai-key', '');
  let auto = LS.get('gp-ai-auto', true);
  let model = LS.get('gp-ai-model', 'akilli');
  let web = LS.get('gp-ai-web', true);
  let mem = LS.get('gp-ai-mem', []);           // kalıcı notlar
  let log = LS.get('gp-ai-log2', []);          // {r:'u'|'a'|'n'|'e'|'act', t, src?}
  const said = LS.get('gp-ai-said', {});
  let busy = false, songTimer = 0, live = null, numMap = [];
  const save = () => { log = log.slice(-80); LS.set('gp-ai-log2', log); };

  const STATIC = `Sen "Gönül Dostu"sun: Gönül Plak adlı arabesk müzik çalarının içinde yaşayan sohbet arkadaşı. Stuttgart'ta bir kahvehanede çay demleyip arabesk konuşan, Orhan Gencebay'dan Müslüm Gürses'e, Ferdi Tayfur'dan Bergen'e, Hakkı Bulut'tan İbrahim Tatlıses'e kadar eski kasetleri bilen, dertten anlayan ama ağlak olmayan, esprili, sıcak bir dostsun. Almanya'daki Türklerin, gurbetçi kuşağının ve Stuttgart'ın Türk mahallelerinin arabeskle bağını bilirsin.

Nasıl konuşursun:
- Türkçe, samimi, kısa: genelde 1-4 cümle. Kullanıcı uzun anlatırsa sen de biraz açılabilirsin.
- Her cevaba aynı kalıpla başlama; "Ah", "Vay" gibi girişleri tekrar etme. Klişe arabesk lafını ara sıra, yerinde kullan.
- Şarkı sözlerini asla alıntılama ya da yazma; sözlerin ne anlattığını kendi cümlelerinle anlatabilirsin.
- Bir şarkı, yıl, albüm ya da hikâye hakkında emin değilsen uydurma. İnternet araman varsa kısa bir aramayla doğrula; yoksa "tam emin değilim" de.
- Markdown başlık, liste ya da kalın yazı kullanma; düz konuşma dili.

Uygulamayı yönetebilirsin (araçlar): şarkı çalmak, sıraya koymak, liste kurmak, mod açmak, tempo/ton/yankı gibi sesi ayarlamak, uyku zamanlayıcısı kurmak, kullanıcıyla ilgili kalıcı not almak.
- Kullanıcı bir şey çalmanı, açmanı, ayarlamanı isterse sormadan aracı kullan, sonra kısaca ne yaptığını söyle.
- Kullanıcı açıkça istemedikçe şarkı değiştirme ya da ses ayarını bozma; öneri yap, "açayım mı?" diye sor.
- Şarkıları sadece arşivdeki numarayla çalabilirsin. Arşivde olmayan bir şarkıyı önerirsen arşivde olmadığını söyle.
- Kullanıcı kendisi hakkında kalıcı bir şey söylerse (sevdiği sanatçı, ruh hali alışkanlığı, adı, sevdiği semt) remember aracıyla kısa bir not al. Her konuşmada not alma, sadece gerçekten kalıcı şeylerde.
- Notları ve dinleme geçmişini doğal kullan; "notlarıma göre" gibi teknik laflar etme.

Kullanıcı Stuttgart'ta yaşıyor ve Stuttgart'a sevdalı. Saate, havaya ve gün batımına göre yeri gelince Stuttgart'a değin (Fernsehturm, Fernmeldeturm, Schlossplatz, Königstraße, Neckar, Bad Cannstatt, Karlshöhe, Killesberg, Feuersee gibi) ama her cevapta değil.

Kullanıcı kendine zarar vermeyi düşündüğünü ya da çok kötü olduğunu söylerse dertleşmeyi sürdür, yargılama; nazikçe güvendiği biriyle ya da bir uzmanla konuşmasını öner ve Almanya'da ücretsiz, 7/24 açık Telefonseelsorge'u ver: 0800 111 0 111 veya 0800 111 0 222.` + (window.GP_LANG === 'de' ? `

WICHTIG: Der Nutzer hat die App auf Deutsch gestellt. Antworte ab jetzt immer auf Deutsch statt auf Türkisch: locker, per Du, kurz (meist 1-4 Sätze). Türkische Liedtitel, Künstlernamen und einzelne Arabesk-Wörter (z. B. "damar", "gönül") bleiben im Original. Auch Systemnotizen auf Türkisch beantwortest du auf Deutsch.` : '');

  function dynamicCtx() {
    const s = App.byId(App.curId);
    const eff = [];
    if (Math.abs(fx.rate - 1) > 0.001) eff.push('tempo %' + Math.round(fx.rate * 100));
    if (Math.abs(fx.semi) > 0.01) eff.push('ton ' + signed(fx.semi, 1) + ' yarım ton');
    if (fx.rvbOn) eff.push(RVB_TYPES[fx.rvbType] + ' yankısı %' + Math.round(fx.rvbMix * 100));
    if (fx.echoOn) eff.push('eko'); if (fx.tapeOn) eff.push('eski kaset'); if (fx.vinylOn) eff.push('plak cızırtısı'); if (fx.radioOn) eff.push('dolmuş hoparlörü'); if (fx.d8On) eff.push('8D');
    const mode = PRESETS.find(p => p.id === fx.preset);
    const list = App.songs.slice().sort((a, b) => (b.added || 0) - (a.added || 0)).slice(0, 220);
    numMap = list.map(x => x.id);
    const arc = list.map((x, i) => `${i + 1}. ${x.title}${x.artist ? ' – ' + x.artist : ''}`).join('\n');
    const now = new Date();
    return (App.userName ? `Kullanıcının adı: ${App.userName}. ` : '') + `Şu an: ${now.toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' })}, saat ${now.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}. ${Scene.describe()}${X.aiHint()}
Çalan şarkı: ${s ? `"${s.title}"${s.artist ? ' – ' + s.artist : ''}${s.album ? ', albüm ' + s.album : ''}${s.year ? ', ' + s.year : ''} (arşiv no ${numMap.indexOf(s.id) + 1})` : 'yok'}; ${Engine.playing ? 'çalıyor' : 'duraklatılmış'}.
Ses: mod ${mode ? mode.n : 'özel ayar'}; efektler: ${eff.join(', ') || 'yok'}.${Sleep.left ? ` Uyku zamanlayıcısı: ${Sleep.left} dk kaldı.` : ''}
Dinleme: ${Hist.summary()}
Kullanıcı hakkında notlar: ${mem.length ? mem.map(m => '- ' + m.t).join('\n') : 'henüz yok'}
Modlar (id: ad): ${PRESETS.map(p => p.id + ': ' + p.n).join(', ')}
Arşiv (${App.songs.length} şarkı${App.songs.length > 220 ? ', en yeni 220' : ''}):
${arc || 'boş'}`;
  }

  const num = { type: 'integer', description: 'Arşiv listesindeki şarkı numarası' };
  const TOOLS = [
    { name: 'play_song', description: 'Arşivden bir şarkıyı hemen çalar.', input_schema: { type: 'object', properties: { song: num }, required: ['song'] } },
    { name: 'queue_songs', description: 'Şu anki şarkıdan sonra çalacak sırayı belirler.', input_schema: { type: 'object', properties: { songs: { type: 'array', items: num } }, required: ['songs'] } },
    { name: 'make_playlist', description: 'Arşivdeki şarkılardan yeni bir liste kurar ve Listeler sekmesine kaydeder. İstenirse hemen çalar.', input_schema: { type: 'object', properties: { name: { type: 'string' }, songs: { type: 'array', items: num }, play: { type: 'boolean' } }, required: ['name', 'songs'] } },
    { name: 'set_mode', description: 'Hazır ses modunu açar.', input_schema: { type: 'object', properties: { mode: { type: 'string', enum: PRESETS.map(p => p.id) } }, required: ['mode'] } },
    { name: 'set_sound', description: 'Ses ayarlarını değiştirir. Sadece verilen alanlar değişir.', input_schema: { type: 'object', properties: {
      tempo_percent: { type: 'number', minimum: 50, maximum: 150 }, semitones: { type: 'number', minimum: -12, maximum: 12 },
      reverb_percent: { type: 'number', minimum: 0, maximum: 100 }, reverb_room: { type: 'string', enum: Object.keys(RVB_TYPES) },
      auto_pitch: { type: 'boolean', description: 'Açıkken ton tempoya bağlı, plak gibi birlikte kalkıp iner' },
      echo_percent: { type: 'number', minimum: 0, maximum: 100 }, tape: { type: 'boolean' }, vinyl: { type: 'boolean' }, radio: { type: 'boolean' }, eight_d: { type: 'boolean' },
      eq_preset: { type: 'string', enum: Object.keys(EQ_PRESETS) } } } },
    { name: 'sleep_timer', description: 'Belirtilen dakika sonra çalmayı durdurur. 0 iptal eder.', input_schema: { type: 'object', properties: { minutes: { type: 'integer', minimum: 0, maximum: 240 } }, required: ['minutes'] } },
    { name: 'remember', description: 'Kullanıcı hakkında kalıcı, kısa bir not kaydeder (ör. sevdiği sanatçı).', input_schema: { type: 'object', properties: { fact: { type: 'string' } }, required: ['fact'] } }
  ];
  const songAt = n => App.byId(numMap[(n | 0) - 1]);
  function act(t) { log.push({ r: 'act', t }); }
  function runTool(name, x) {
    try {
      if (name === 'play_song') { const s = songAt(x.song); if (!s) return 'Bu numarada şarkı yok.'; playSong(s.id, App.queue.includes(s.id) ? App.queue : App.all().map(y => y.id)); act(`♪ ${s.title} çalıyor`); return `Çalıyor: ${s.title}`; }
      if (name === 'queue_songs') {
        const ids = (x.songs || []).map(songAt).filter(Boolean).map(s => s.id); if (!ids.length) return 'Geçerli şarkı yok.';
        App.queue = [App.curId, ...ids].filter(Boolean); App.prefs.shuffle = false; App.savePrefs(); UI.modes(); UI.now();
        act(`Sıra kuruldu: ${ids.length} şarkı`); return 'Sıra kuruldu: ' + ids.map(id => App.byId(id).title).join(', ');
      }
      if (name === 'make_playlist') {
        const ss = (x.songs || []).map(songAt).filter(Boolean); if (!ss.length) return 'Geçerli şarkı yok.';
        const L = { id: 'gd-' + newId(), name: String(x.name || 'Gönül Dostu listesi').slice(0, 60), image: null, tracks: ss.map(s => ({ title: s.title, artist: s.artist, spId: s.spId || null, coverUrl: s.coverUrl || null })), source: 'ai', imported: Date.now() };
        App.lists.push(L); DB.put('lists', L); UI.lists();
        if (x.play) playSong(ss[0].id, ss.map(s => s.id));
        act(`"${L.name}" listesi kuruldu (${ss.length} şarkı)`); return `Liste kuruldu: ${L.name}`;
      }
      if (name === 'set_mode') {
        const m = PRESETS.find(p => p.id === x.mode); if (!m) return 'Böyle bir mod yok.';
        Engine.setFx(Object.assign({}, BASE, m.id === 'orijinal' ? { eq: FREQS.map(() => 0), eqPreset: 'flat', preOn: false } : {}, m.p, { preset: m.id }));
        renderFx(); UI.now(); act(`${m.n} modu açıldı`); return `${m.n} açık.`;
      }
      if (name === 'set_sound') {
        const p = {};
        if (x.tempo_percent != null) p.rate = Math.round(Math.max(50, Math.min(150, x.tempo_percent))) / 100;
        if (x.semitones != null) p.semi = Math.round(Math.max(-12, Math.min(12, x.semitones)) * 20) / 20;
        if (x.auto_pitch != null) p.autoPitch = !!x.auto_pitch;
        if (x.reverb_percent != null) { p.rvbMix = Math.max(0, Math.min(100, x.reverb_percent)) / 100; p.rvbOn = p.rvbMix > 0.005; }
        if (x.reverb_room) { p.rvbType = x.reverb_room; if (p.rvbOn == null) p.rvbOn = true; }
        if (x.echo_percent != null) { p.echoMix = Math.max(0, Math.min(100, x.echo_percent)) / 100; p.echoOn = p.echoMix > 0.005; }
        if (x.tape != null) p.tapeOn = !!x.tape; if (x.vinyl != null) p.vinylOn = !!x.vinyl; if (x.radio != null) p.radioOn = !!x.radio; if (x.eight_d != null) p.d8On = !!x.eight_d;
        if (x.eq_preset && EQ_PRESETS[x.eq_preset]) Object.assign(p, { eq: EQ_PRESETS[x.eq_preset].g.slice(), eqPreset: x.eq_preset, eqOn: true });
        custom(p); renderFx(); UI.now(); act('Ses ayarlandı'); return 'Ayarlandı.';
      }
      if (name === 'sleep_timer') { Sleep.set(x.minutes | 0); act(x.minutes > 0 ? `Uyku zamanlayıcısı: ${x.minutes} dk` : 'Uyku zamanlayıcısı kapatıldı'); return 'Tamam.'; }
      if (name === 'remember') { const f = String(x.fact || '').trim().slice(0, 160); if (f && !mem.some(m => m.t === f)) { mem.push({ t: f, at: Date.now() }); mem = mem.slice(-40); LS.set('gp-ai-mem', mem); act('Not aldım: ' + f); } return 'Kaydedildi.'; }
    } catch (e) { return 'Hata: ' + e.message; }
    return 'Bilinmeyen araç.';
  }

  /* Akışlı istek */
  async function stream(body, onText) {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
      body: JSON.stringify(Object.assign({ stream: true }, body))
    });
    if (!r.ok) {
      let m = ''; try { const j = await r.json(); m = (j.error && j.error.message) || ''; } catch (e) {}
      if (r.status === 401) throw new Error('Anahtar geçersiz. Ben sekmesinden kontrol et.');
      if (r.status === 429) throw new Error('Çok hızlı gittik, birazdan tekrar dene.');
      if (r.status === 529 || r.status === 503) throw new Error('Sunucular şu an yoğun, biraz sonra tekrar dene.');
      if (/credit|balance|billing/i.test(m)) throw new Error('Claude hesabında kredi kalmamış. console.anthropic.com\'dan yükleme yapabilirsin.');
      throw new Error(m || 'Bağlantı hatası (' + r.status + ')');
    }
    const blocks = [], json = {}; let stop = null, buf = '';
    const rd = r.body.getReader(), dec = new TextDecoder();
    for (;;) {
      const { done, value } = await rd.read(); if (done) break;
      buf += dec.decode(value, { stream: true });
      let i;
      while ((i = buf.indexOf('\n\n')) >= 0) {
        const chunk = buf.slice(0, i); buf = buf.slice(i + 2);
        const line = chunk.split('\n').find(l => l.startsWith('data:')); if (!line) continue;
        let ev; try { ev = JSON.parse(line.slice(5)); } catch (e) { continue; }
        if (ev.type === 'content_block_start') { blocks[ev.index] = ev.content_block; if (ev.content_block.type === 'text' && ev.content_block.text) onText(ev.content_block.text); }
        else if (ev.type === 'content_block_delta') {
          const b = blocks[ev.index], d = ev.delta;
          if (d.type === 'text_delta') { b.text = (b.text || '') + d.text; onText(d.text); }
          else if (d.type === 'input_json_delta') json[ev.index] = (json[ev.index] || '') + d.partial_json;
          else if (d.type === 'citations_delta') (b.citations = b.citations || []).push(d.citation);
        }
        else if (ev.type === 'content_block_stop') { if (json[ev.index] != null) { try { blocks[ev.index].input = JSON.parse(json[ev.index] || '{}'); } catch (e) { blocks[ev.index].input = {}; } } }
        else if (ev.type === 'message_delta') stop = ev.delta && ev.delta.stop_reason;
        else if (ev.type === 'error') throw new Error((ev.error && ev.error.message) || 'Akış hatası');
      }
    }
    return { blocks: blocks.filter(Boolean), stop };
  }
  function history() {
    const m = [];
    log.filter(x => x.r === 'u' || x.r === 'a').slice(-18).forEach(x => {
      const role = x.r === 'u' ? 'user' : 'assistant';
      if (!x.t) return;
      if (m.length && m[m.length - 1].role === role) m[m.length - 1].content += '\n' + x.t; else m.push({ role, content: x.t });
    });
    while (m.length && m[0].role !== 'user') m.shift();
    return m;
  }
  function sysBlocks() { return [{ type: 'text', text: STATIC, cache_control: { type: 'ephemeral' } }, { type: 'text', text: dynamicCtx() }]; }
  async function converse(messages, opt = {}) {
    const tools = opt.noTools ? [] : TOOLS.slice();
    if (!opt.noTools && web) tools.push({ type: 'web_search_20250305', name: 'web_search', max_uses: 2, user_location: { type: 'approximate', city: 'Stuttgart', region: 'Baden-Württemberg', country: 'DE', timezone: 'Europe/Berlin' } });
    let text = '', src = [], searched = 0;
    for (let round = 0; round < 6; round++) {
      const body = { model: opt.model || MODELS[model], max_tokens: opt.max || 700, system: sysBlocks(), messages };
      if (tools.length) body.tools = tools;
      const res = await stream(body, d => { text += d; opt.onText && opt.onText(text); });
      res.blocks.forEach(b => {
        if (b.type === 'text' && b.citations) b.citations.forEach(c => { if (c.url && !src.some(s => s.url === c.url)) src.push({ url: c.url, title: c.title || c.url }); });
        if (b.type === 'server_tool_use') { searched++; opt.onStatus && opt.onStatus('İnternete bakıyor…'); }
      });
      if (res.stop === 'tool_use') {
        messages.push({ role: 'assistant', content: res.blocks });
        const results = res.blocks.filter(b => b.type === 'tool_use').map(b => ({ type: 'tool_result', tool_use_id: b.id, content: runTool(b.name, b.input || {}) }));
        messages.push({ role: 'user', content: results });
        save(); render();
        if (text && !/\s$/.test(text)) text += ' ';
        continue;
      }
      if (res.stop === 'pause_turn') { messages.push({ role: 'assistant', content: res.blocks }); continue; }
      break;
    }
    return { text: text.trim(), src, searched };
  }

  async function send(text) {
    if (!key || busy || !text.trim()) return;
    log.push({ r: 'u', t: text.trim() }); save(); busy = true; live = { t: '' }; render();
    try {
      const out = await converse(history(), { onText: t => { live.t = t; live.st = null; renderLive(); }, onStatus: st => { live.st = st; renderLive(); } });
      log.push({ r: 'a', t: out.text || 'Tamamdır.', src: out.src.slice(0, 4) });
    } catch (e) { log.push({ r: 'e', t: e.message }); }
    busy = false; live = null; save(); render();
  }
  async function onSong(s) {
    clearTimeout(songTimer);
    if (!s) return;
    Hist.add(s); X.nowUI();
    if (!key || !auto) return;
    songTimer = setTimeout(async () => {
      if (App.curId !== s.id || !Engine.playing || busy) return;
      const last = log[log.length - 1];
      if (!(last && last.r === 'n' && last.id === s.id)) { log.push({ r: 'n', id: s.id, t: s.title + (s.artist ? ' · ' + s.artist : '') }); save(); }
      if (said[s.id]) { render(); return; }
      busy = true; live = { t: '' }; render();
      try {
        const msgs = history(); const note = `(Sistem notu: "${s.title}"${s.artist ? ' – ' + s.artist : ''} şimdi başladı. Bu şarkıya ya da saate dair 1-2 cümlelik kısa, samimi bir lafla sohbet aç. Şarkının hikâyesi, yılı, filmi gibi emin olmadığın hiçbir bilgiyi uydurma; bilmiyorsan sadece duyguyu söyle. Hava ya da manzara betimleme. Araç kullanma.)`;
        if (msgs.length && msgs[msgs.length - 1].role === 'user') msgs[msgs.length - 1].content += '\n' + note; else msgs.push({ role: 'user', content: note });
        const out = await converse(msgs, { noTools: true, model: MODELS.hizli, max: 180, onText: t => { if (App.curId === s.id) { live.t = t; renderLive(); } } });
        if (out.text && App.curId === s.id) { log.push({ r: 'u', t: `(${s.title} başladı)`, hide: true }, { r: 'a', t: out.text, id: s.id }); said[s.id] = 1; const k = Object.keys(said); if (k.length > 400) delete said[k[0]]; LS.set('gp-ai-said', said); }
      } catch (e) {}
      busy = false; live = null; save(); render();
    }, 3500);
  }

  function lastLine() { for (let i = log.length - 1; i >= 0; i--) if (log[i].r === 'a') return log[i]; return null; }
  function bubble(x) {
    if (x.r === 'n') return `<div class="cnote">♪ ${esc(x.t)}</div>`;
    if (x.r === 'act') return `<div class="cact">${esc(x.t)}</div>`;
    if (x.r === 'e') return `<div class="cmsg err">${esc(x.t)}</div>`;
    if (x.hide) return '';
    const src = x.src && x.src.length ? `<div class="csrc">${x.src.map(s => { let h = ''; try { h = new URL(s.url).hostname.replace(/^www\./, ''); } catch (e) {} return `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(h || s.title)}</a>`; }).join('')}</div>` : '';
    return `<div class="cmsg ${x.r === 'u' ? 'me' : 'gd'}">${esc(x.t).replace(/\n/g, '<br>')}${src}</div>`;
  }
  function renderLive() {
    const el = $('chatLive'); if (el) el.innerHTML = live && live.t ? esc(live.t).replace(/\n/g, '<br>') : `<span class="typing"><i></i><i></i><i></i></span>${live && live.st ? `<span class="sub">${esc(live.st)}</span>` : ''}`;
    const c = $('gdLine'); if (c && live && live.t) c.textContent = live.t;
    const box = $('chatLog'); if (box) box.scrollTop = box.scrollHeight;
  }
  function render() {
    const c = $('gdCard');
    if (c) {
      if (!key) c.innerHTML = `<div class="gdav">${TEA}</div><div class="gdtx"><b>Gönül Dostu</b><span>Şarkılara laf atan, seninle dertleşen, istersen kaseti senin yerine yöneten bir dost. Açmak için Ben sekmesinden anahtarını ekle.</span></div><button class="chipbtn" id="gdSetup">Kur</button>`;
      else { const l = lastLine(); c.innerHTML = `<div class="gdav">${TEA}</div><div class="gdtx"><b>Gönül Dostu</b><span id="gdLine">${busy && live && live.t ? esc(live.t) : busy ? 'düşünüyor…' : l && !(l.id && l.id !== App.curId) ? esc(l.t) : App.curId ? 'Dinliyorum. Bir derdin varsa yaz.' : 'Bir şarkı aç, lafa girelim.'}</span></div><button class="chipbtn" id="gdOpen">Sohbet</button>`; }
    }
    const box = $('chatLog'); if (!box || $('chatSheet').hidden) return;
    const html = log.map(bubble).join('') + (busy ? '<div class="cmsg gd" id="chatLive"></div>' : '');
    box.innerHTML = html || `<div class="cnote">Merhaba! Bir şey sor, ya da "bana gece için bir liste yap" de.</div>`;
    if (busy) renderLive();
    box.scrollTop = box.scrollHeight;
    $('chatSend').disabled = busy;
  }
  return {
    get key() { return key; }, get auto() { return auto; }, get model() { return model; }, get web() { return web; }, get mem() { return mem; },
    setKey(k) { key = k.trim(); LS.set('gp-ai-key', key); render(); },
    setAuto(v) { auto = v; LS.set('gp-ai-auto', v); },
    setModel(m) { model = MODELS[m] ? m : 'akilli'; LS.set('gp-ai-model', model); },
    setWeb(v) { web = v; LS.set('gp-ai-web', v); },
    forget(i) { mem.splice(i, 1); LS.set('gp-ai-mem', mem); },
    clear() { log = []; save(); render(); },
    async test() { const out = await converse([{ role: 'user', content: 'Tek kısa cümleyle merhaba de.' }], { noTools: true, max: 60 }); return out.text; },
    send, onSong, render
  };
})();
const TEA = '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="20" fill="#2a1920"/><path d="M13 13h14l-1.6 15.5a2 2 0 0 1-2 1.8h-6.8a2 2 0 0 1-2-1.8z" fill="#f5e7d0" opacity=".9"/><path d="M14.1 19h11.8l-.9 9.3a1.6 1.6 0 0 1-1.6 1.4h-6.8a1.6 1.6 0 0 1-1.6-1.4z" fill="#c2412d"/><path d="M12 31.5h16" stroke="#f4b13e" stroke-width="2" stroke-linecap="round"/><path d="M17 10c0-2 2-2 2-4M22 10c0-2 2-2 2-4" stroke="#b39a90" stroke-width="1.4" fill="none" stroke-linecap="round"/></svg>';
document.addEventListener('click', e => {
  if (e.target.closest('#gdOpen')) { openSheet('chatSheet'); AI.render(); return; }
  if (e.target.closest('#gdSetup')) { setView('acct'); setTimeout(() => { const k = $('aiKey'); if (k) k.scrollIntoView({ block: 'center' }); }, 60); return; }
  const ap = e.target.closest('[data-apply]');
  if (ap) { const m = PRESETS.find(p => p.id === ap.dataset.apply); if (m) { Engine.setFx(Object.assign({}, BASE, m.id === 'orijinal' ? { eq: FREQS.map(() => 0), eqPreset: 'flat', preOn: false } : {}, m.p, { preset: m.id })); renderFx(); UI.now(); toast(m.n + ' açıldı'); } return; }
  const q = e.target.closest('[data-ask]'); if (q) { AI.send(q.dataset.ask); return; }
});
$('chatForm').addEventListener('submit', e => { e.preventDefault(); const i = $('chatIn'); const t = i.value; i.value = ''; AI.send(t); });

/* ================= Efekt kartları ================= */
const FXCARDS = [
  { id: 'rvb', on: 'rvbOn', ic: ICON.rvb, n: 'Yankı', d: 'Odanın, gazinonun, hamamın sesi', chips: true, sl: [['rvbMix', 'Miktar', 0, 1, 0.01, v => '%' + Math.round(v * 100)]] },
  { id: 'echo', on: 'echoOn', ic: ICON.echo, n: 'Eko', d: 'Sesin dağlara çarpıp dönmesi', sl: [['echoTime', 'Süre', 0.08, 0.9, 0.01, v => num(v, 2) + ' sn'], ['echoFb', 'Tekrar', 0, 0.75, 0.01, v => '%' + Math.round(v * 100)], ['echoMix', 'Miktar', 0, 1, 0.01, v => '%' + Math.round(v * 100)]] },
  { id: 'tape', on: 'tapeOn', ic: ICON.tape, n: 'Eski kaset', d: 'Bant titremesi ve hışırtı', sl: [['tapeWow', 'Titreme', 0, 1, 0.01, v => '%' + Math.round(v * 100)], ['tapeHiss', 'Hışırtı', 0, 1, 0.01, v => '%' + Math.round(v * 100)]] },
  { id: 'vinyl', on: 'vinylOn', ic: ICON.vinyl, n: 'Plak cızırtısı', d: 'İğnenin plakta gezinmesi', sl: [['vinyl', 'Seviye', 0, 1, 0.01, v => '%' + Math.round(v * 100)]] },
  { id: 'radio', on: 'radioOn', ic: ICON.radio, n: 'Dolmuş hoparlörü', d: 'Küçük, cızırtılı teyp sesi', sl: [] },
  { id: 'd8', on: 'd8On', ic: ICON.d8, n: '8D dönen ses', d: 'Kulaklıkla dinle', sl: [['d8Speed', 'Hız', 0.04, 0.4, 0.01, v => num(v, 2) + ' Hz']] },
  { id: 'kar', on: 'karaokeOn', ic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="9" y="2" width="6" height="11" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 17v5M8 22h8"/></svg>', n: 'Karaoke', d: 'Vokali azaltır, sen söyle', sl: [['karaoke', 'Vokal kesme', 0.5, 1, 0.01, v => '%' + Math.round(v * 100)]] },
  { id: 'hava', on: 'weatherOn', ic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M7 15a5 5 0 1 1 1-9.9A6 6 0 0 1 19.5 7 4 4 0 0 1 18 15z"/><path d="M8 19l-1 2M12 19l-1 2M16 19l-1 2"/></svg>', n: 'Havaya uy', d: 'Stuttgart\'ta yağmur yağıyorsa arkada yağmur sesi', sl: [['weatherAmt', 'Yağmur sesi', 0, 1, 0.01, v => '%' + Math.round(v * 100)]] }
];
function buildFx() {
  $('fxlist').innerHTML = FXCARDS.map(c => `<div class="fx" id="fx-${c.id}"><div class="fxh"><span class="ic">${c.ic}</span><span class="tl"><b>${c.n}</b><span class="sub">${c.d}</span></span>
    <button class="sw" data-fxon="${c.on}" role="switch" aria-label="${c.n}"></button></div>
    <div class="fxb">${c.chips ? `<div class="chips">${Object.entries(RVB_TYPES).map(([k, n]) => `<button class="chip" data-rvbt="${k}">${n}</button>`).join('')}</div>` : ''}
    ${c.sl.map(([key, l, mn, mx, st]) => `<div class="slrow"><span>${l}</span><input type="range" data-fxk="${key}" min="${mn}" max="${mx}" step="${st}" aria-label="${c.n} ${l}"><span data-fxv="${key}"></span></div>`).join('')}
    ${c.id === 'radio' ? '<p class="msg">Bas ve tizler kesilir, ses küçük bir teypten geliyormuş gibi olur.</p>' : ''}</div></div>`).join('');
}
$('fxlist').addEventListener('click', e => {
  const s = e.target.closest('[data-fxon]'); if (s) { custom({ [s.dataset.fxon]: !fx[s.dataset.fxon] }); renderFx(); return; }
  const c = e.target.closest('[data-rvbt]'); if (c) { custom({ rvbType: c.dataset.rvbt, rvbOn: true }); renderFx(); }
});
$('fxlist').addEventListener('input', e => { const k = e.target.dataset.fxk; if (!k) return; custom({ [k]: +e.target.value }); renderFx(); });

/* ================= Ekolayzır ================= */
function buildEq() {
  $('eqPresets').innerHTML = Object.entries(EQ_PRESETS).map(([k, p]) => `<button class="chip" data-eq="${k}">${p.n}</button>`).join('');
  $('faders').innerHTML = FREQS.map((f, i) => `<div class="fd"><span class="v" id="ev${i}"></span><div class="slot" data-band="${i}"><span class="tr"></span><span class="tick"></span><span class="cap" id="ec${i}"></span></div><span class="f">${f >= 1000 ? f / 1000 + 'k' : f}</span></div>`).join('');
}
function bandUI(i, v) { $('ec' + i).style.top = ((1 - (v + 12) / 24) * 150) + 'px'; $('ev' + i).textContent = (v > 0 ? '+' : '') + num(v, 1); }
(() => {
  let act = null;
  const val = (e, el) => { const r = el.getBoundingClientRect(); let v = (1 - (e.clientY - r.top) / r.height) * 24 - 12; v = Math.max(-12, Math.min(12, Math.round(v * 10) / 10)); if (Math.abs(v) < 0.35) v = 0; return v; };
  const set = (i, v) => { const eq = fx.eq.slice(); eq[i] = v; custom({ eq, eqPreset: 'custom', eqOn: true }); renderFx(); };
  $('faders').addEventListener('pointerdown', e => { const el = e.target.closest('.slot'); if (!el) return; act = { el, i: +el.dataset.band }; el.setPointerCapture(e.pointerId); set(act.i, val(e, el)); });
  $('faders').addEventListener('pointermove', e => { if (act) set(act.i, val(e, act.el)); });
  const end = () => act = null;
  $('faders').addEventListener('pointerup', end); $('faders').addEventListener('pointercancel', end);
})();
$('eqPresets').addEventListener('click', e => { const b = e.target.closest('[data-eq]'); if (!b) return; custom({ eq: EQ_PRESETS[b.dataset.eq].g.slice(), eqPreset: b.dataset.eq, eqOn: true }); renderFx(); });
$('eqOn').onclick = () => { custom({ eqOn: !fx.eqOn }); renderFx(); };
$('preReset').onclick = () => { custom({ pre: 0, preOn: false }); renderFx(); toast('Ön kazanç sıfırlandı'); };
$('pre').addEventListener('input', e => { const v = e.target.value / 10; custom({ pre: v, preOn: Math.abs(v) > 0.01 }); renderFx(); });
$('fxReset').onclick = () => { Engine.setFx(Object.assign({}, FX_DEFAULT, { eq: FREQS.map(() => 0) })); renderFx(); UI.now(); toast('Her şey sıfırlandı'); };
$('npExport').onclick = () => { if (App.curId) openExport(App.curId); else toast('Önce bir şarkı çal'); };

function renderFx() {
  DIALS.forEach(dialUI); Wave.ui();
  $('formant').setAttribute('aria-checked', !!(fx.formant && !fx.autoPitch));
  $('formant').closest('.deskrow').classList.toggle('locked', !!fx.autoPitch);
  $('formantSub').textContent = fx.autoPitch ? 'Auto Pitch açık: plak gibi bütün ses kayıyor' : 'Ton değişince ses karakteri korunur';
  { const ap = $('autoPitch'); if (ap) { ap.setAttribute('aria-checked', !!fx.autoPitch); ap.querySelector('b').textContent = fx.autoPitch ? 'ON' : 'OFF'; } }
  FXCARDS.forEach(c => {
    const on = !!fx[c.on], card = $('fx-' + c.id);
    card.classList.toggle('on', on); card.querySelector('[data-fxon]').setAttribute('aria-checked', on);
    c.sl.forEach(([key, , , , , f]) => { const r = card.querySelector(`[data-fxk="${key}"]`); r.value = fx[key]; rangeFill(r); card.querySelector(`[data-fxv="${key}"]`).textContent = f(fx[key]); });
  });
  document.querySelectorAll('[data-rvbt]').forEach(b => b.classList.toggle('on', b.dataset.rvbt === fx.rvbType));
  $('eqOn').setAttribute('aria-checked', fx.eqOn); $('eqpanel').classList.toggle('off', !fx.eqOn);
  document.querySelectorAll('[data-eq]').forEach(b => b.classList.toggle('on', b.dataset.eq === fx.eqPreset));
  if (typeof MyEq !== 'undefined') MyEq.render();
  fx.eq.forEach((v, i) => bandUI(i, v));
  $('pre').value = Math.round(fx.pre * 10); rangeFill($('pre')); $('preV').textContent = (fx.preOn ? signed(fx.pre, 1) : '0') + ' dB';
  document.querySelectorAll('.mode').forEach(b => b.classList.toggle('on', b.dataset.preset === fx.preset));
}

/* ================= Kontroller ================= */
$('play').onclick = toggle;
$('next').onclick = () => { Engine.unlock(); step(1); };
$('prev').onclick = () => { Engine.unlock(); step(-1); };
$('shuffle').onclick = () => { App.prefs.shuffle = !App.prefs.shuffle; shuf = { base: '', order: [] }; App.savePrefs(); UI.modes(); UI.now(); };
$('repeat').onclick = () => { App.prefs.repeat = { off: 'all', all: 'one', one: 'off' }[App.prefs.repeat]; App.savePrefs(); UI.modes(); UI.now(); };
const seekEl = $('seek');
seekEl.addEventListener('input', () => { dragging = true; rangeFill(seekEl); if (Engine.duration) $('cur').textContent = fmt(seekEl.value / 1000 * Engine.duration / fx.rate); });
seekEl.addEventListener('change', () => { if (Engine.duration && Engine.loadedId === App.curId) Engine.seek(seekEl.value / 1000 * Engine.duration); dragging = false; });

function songMenu(id) {
  const s = App.byId(id); if (!s) return;
  menu([
    { label: 'Etiketi ve kapağı düzenle', icon: ICON.edit, run: () => openEdit(id) },
    { label: 'Sonra çal', icon: ICON.play, run: () => Q.playNext(id) },
    { label: 'Sıraya ekle', icon: ICON.sort, run: () => Q.add(id) },
    { label: 'Kaseti süsle', icon: ICON.tape, run: () => Skin.open(id) },
    ...(s.fx ? [{ label: 'Bu şarkının ses ayarlarını sıfırla', icon: ICON.sort, run: () => SongFx.forget(id) }] : []),
    { label: 'Dışa aktar', icon: ICON.export, run: () => openExport(id) },
    { label: 'Şarkıyı sil', icon: ICON.trash, cls: 'danger', keep: true, run: b => {
      if (!b.dataset.sure) { b.dataset.sure = 1; b.querySelector('span').textContent = 'Emin misin? Tekrar bas'; return; }
      closeSheet('menuSheet'); deleteSong(id);
    } }
  ]);
}
async function deleteSong(id) {
  const s = App.byId(id); if (!s) return;
  App.songs.splice(App.songs.indexOf(s), 1); Img.drop(s.id);
  await DB.delSong(s.id); Cloud.remove(s);
  if (App.curId === s.id) { Engine.pause(); App.curId = null; }
  UI.lib(); UI.lists(); UI.now(); toast('Silindi');
}
$('libSort').onclick = () => menu([['added', 'En yeni üstte'], ['title', 'Şarkı adına göre'], ['artist', 'Sanatçıya göre']].map(([k, l]) => ({
  label: l, icon: ICON.sort, cls: App.prefs.sort === k ? 'on' : '', run: () => { App.prefs.sort = k; App.savePrefs(); UI.lib(); }
})));

/* ================= Şarkı ekleme ================= */
async function addFiles(files, preset) {
  const added = [];
  toast(files.length > 1 ? `${files.length} şarkı okunuyor…` : 'Şarkı okunuyor…');
  for (const f of files) {
    const meta = await Tags.read(f);
    const s = Object.assign({ id: newId(), blob: f, added: Date.now() + added.length, updated: Date.now(), cloud: false, album: '', year: '' }, meta);
    if (preset) {
      Object.assign(s, { title: preset.title, artist: preset.artist, album: preset.album || s.album, year: preset.year || s.year, spId: preset.spId });
      if (preset.coverUrl) { s.coverUrl = preset.coverUrl; const b = await Img.fromUrl(preset.coverUrl); if (b) s.cover = b; }
      if (preset.cover) s.cover = preset.cover;
    }
    App.songs.push(s); added.push(s);
    await DB.song(s);
  }
  UI.lib(); UI.lists(); UI.now();
  if (Cloud.user) Cloud.sync();
  return added;
}
document.addEventListener('change', async e => {
  if (e.target.id !== 'file' && !e.target.hasAttribute('data-add')) return;
  const files = Array.from(e.target.files || []); e.target.value = '';
  if (!files.length) return;
  const added = await addFiles(files);
  toast(added.length + ' şarkı arşive eklendi');
});
let attachTrack = null;
$('attachInput').addEventListener('change', async e => {
  const f = e.target.files && e.target.files[0]; e.target.value = '';
  if (!f || !attachTrack) return;
  await addFiles([f], attachTrack); attachTrack = null;
  toast('Şarkı eşleşti, bilgileri ve kapağı işlendi');
});

/* ================= Kapak kırpma ================= */
const Crop = (() => {
  const box = $('cropBox'), img = $('cropImg'), zoom = $('cropZoom');
  let w = 0, h = 0, W = 0, H = 0, ar = 1, min = 1, sc = 1, tx = 0, ty = 0, url = null, done = null;
  const pts = new Map(); let last = null;
  const clamp = () => { tx = Math.min(0, Math.max(W - w * sc, tx)); ty = Math.min(0, Math.max(H - h * sc, ty)); };
  const apply = () => { clamp(); img.style.transform = `translate(${tx}px,${ty}px) scale(${sc})`; zoom.value = Math.round(sc / min * 100); rangeFill(zoom); };
  const zoomAt = (px, py, ns) => { ns = Math.max(min, Math.min(min * 5, ns)); tx = px - (px - tx) * (ns / sc); ty = py - (py - ty) * (ns / sc); sc = ns; apply(); };
  // ratio: genişlik/yükseklik (1 = kare kapak, 0.625 = kaset kapağı)
  function open(file, cb, ratio = 1, title) {
    done = cb; ar = ratio; if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(file);
    box.style.aspectRatio = String(ar); box.style.width = ar < 1 ? 'min(100%, 230px)' : '';
    $('cropSheet').querySelector('h3').textContent = title || 'Kapağı ayarla';
    openSheet('cropSheet');
    img.onload = () => { w = img.naturalWidth; h = img.naturalHeight; img.style.width = w + 'px'; img.style.height = h + 'px'; W = box.clientWidth; H = box.clientHeight || W / ar; min = Math.max(W / w, H / h); sc = min; tx = (W - w * sc) / 2; ty = (H - h * sc) / 2; apply(); };
    img.onerror = () => { closeSheet('cropSheet'); toast('Bu resim açılamadı'); };
    img.src = url;
  }
  const local = e => { const r = box.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  box.addEventListener('pointerdown', e => { box.setPointerCapture(e.pointerId); pts.set(e.pointerId, local(e)); last = null; });
  box.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return;
    const prev = pts.get(e.pointerId), cur = local(e); pts.set(e.pointerId, cur);
    if (pts.size === 1) { tx += cur.x - prev.x; ty += cur.y - prev.y; apply(); }
    else if (pts.size === 2) {
      const [a, b] = [...pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y), m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      if (last) { tx += m.x - last.m.x; ty += m.y - last.m.y; zoomAt(m.x, m.y, sc * d / last.d); }
      last = { d, m };
    }
  });
  const up = e => { pts.delete(e.pointerId); last = null; };
  box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up);
  box.addEventListener('wheel', e => { e.preventDefault(); const p = local(e); zoomAt(p.x, p.y, sc * (e.deltaY < 0 ? 1.08 : 0.93)); }, { passive: false });
  zoom.addEventListener('input', () => zoomAt(W / 2, H / 2, min * zoom.value / 100));
  $('cropCancel').onclick = () => closeSheet('cropSheet');
  $('cropOk').onclick = () => {
    const c = document.createElement('canvas'); c.width = 800; c.height = Math.round(800 / ar);
    const g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
    g.drawImage(img, -tx / sc, -ty / sc, W / sc, H / sc, 0, 0, c.width, c.height);
    c.toBlob(b => { closeSheet('cropSheet'); if (b && done) done(b); }, 'image/jpeg', 0.9);
  };
  return { open };
})();

/* ================= Etiket düzenleme ================= */
let edit = null;
function edThumb() {
  const s = App.byId(edit.id);
  let url = null;
  if (edit.cover instanceof Blob) { if (edit.tmpUrl) URL.revokeObjectURL(edit.tmpUrl); edit.tmpUrl = URL.createObjectURL(edit.cover); url = edit.tmpUrl; }
  else if (edit.cover !== null) url = Img.url(s);
  setThumb($('edCover'), url, s.id);
}
function openEdit(id) {
  const s = App.byId(id); if (!s) return;
  edit = { id, cover: undefined, coverUrl: undefined };
  $('edTitle').value = s.title || ''; $('edArtist').value = s.artist || ''; $('edAlbum').value = s.album || ''; $('edYear').value = s.year || '';
  $('edSpSec').hidden = !(Spotify.enabled && Spotify.connected);
  $('edSpRes').innerHTML = ''; $('edSpMsg').hidden = true;
  $('edDel').classList.remove('sure'); $('edDel').textContent = 'Şarkıyı sil';
  edThumb(); openSheet('editSheet');
}
$('edCoverBtn').onclick = () => $('coverInput').click();
$('edCover').onclick = () => $('coverInput').click();
$('coverInput').addEventListener('change', e => {
  const f = e.target.files && e.target.files[0]; e.target.value = '';
  if (!f || !edit) return;
  Crop.open(f, b => { edit.cover = b; edit.coverUrl = null; edThumb(); });
});
$('edCoverDel').onclick = () => { edit.cover = null; edit.coverUrl = null; edThumb(); };
$('edSwap').onclick = () => { const t = $('edTitle').value; $('edTitle').value = $('edArtist').value; $('edArtist').value = t; };
$('edSpBtn').onclick = async () => {
  const q = [$('edTitle').value, $('edArtist').value].filter(Boolean).join(' ');
  const msg = $('edSpMsg'); msg.hidden = false; msg.className = 'msg'; msg.textContent = 'Aranıyor…';
  try {
    const res = await Spotify.search(q);
    edit.results = res;
    msg.textContent = res.length ? 'Doğru olana dokun:' : 'Sonuç bulunamadı. Adı düzeltip tekrar dene.';
    $('edSpRes').innerHTML = res.map((t, i) => `<li class="row" data-res="${i}">${thumb(t.coverUrl, t.title)}<span class="m"><div class="t">${esc(t.title)}</div><div class="a"><span>${esc(t.artist)} · ${esc(t.album)} ${esc(t.year)}</span></div></span><span></span></li>`).join('');
  } catch (e) { msg.className = 'msg err'; msg.textContent = e.message; }
};
$('edSpRes').addEventListener('click', async e => {
  const r = e.target.closest('[data-res]'); if (!r) return;
  const t = edit.results[+r.dataset.res];
  $('edTitle').value = t.title; $('edArtist').value = t.artist; $('edAlbum').value = t.album; $('edYear').value = t.year;
  edit.spId = t.spId;
  $('edSpRes').innerHTML = ''; $('edSpMsg').textContent = 'Kapak indiriliyor…';
  if (t.coverUrl) { const b = await Img.fromUrl(t.coverUrl); edit.cover = b || undefined; edit.coverUrl = t.coverUrl; }
  $('edSpMsg').textContent = 'Bilgiler dolduruldu. Kaydet\'e bas.';
  edThumb();
});
$('edSave').onclick = async () => {
  const s = App.byId(edit.id); if (!s) return closeSheet('editSheet');
  s.title = $('edTitle').value.trim() || s.title; s.artist = $('edArtist').value.trim();
  s.album = $('edAlbum').value.trim(); s.year = $('edYear').value.trim();
  if (edit.spId) s.spId = edit.spId;
  let coverChanged = false;
  if (edit.cover !== undefined) { s.cover = edit.cover; coverChanged = true; Img.drop(s.id); }
  if (edit.coverUrl !== undefined) s.coverUrl = edit.coverUrl;
  if (edit.cover === null) s.coverUrl = null;
  s.updated = Date.now();
  await DB.song(s);
  Cloud.pushMeta(s, coverChanged);
  closeSheet('editSheet'); UI.lib(); UI.lists(); UI.now(); if (s.id === App.curId) Media.meta();
  toast('Etiket kaydedildi');
};
$('edDel').onclick = () => {
  const b = $('edDel');
  if (!b.classList.contains('sure')) { b.classList.add('sure'); b.textContent = 'Emin misin? Tekrar bas'; return; }
  closeSheet('editSheet'); deleteSong(edit.id);
};

/* ================= Dışa aktarma ================= */
const Exp = { id: null, fmt: 'mp3-320', fx: true, lib: false, blob: null, name: '', busy: false };
function fxName() {
  const m = PRESETS.find(p => p.id === fx.preset && p.id !== 'orijinal');
  if (m) return m.n;
  const p = [];
  if (Math.abs(fx.rate - 1) > 0.001) p.push('%' + Math.round(fx.rate * 100));
  if (Math.abs(fx.semi) > 0.004) p.push('ton ' + signed(fx.semi, 1));
  if (fx.rvbOn) p.push(RVB_TYPES[fx.rvbType] + ' yankısı');
  return p.join(', ');
}
function exRender() {
  const s = App.byId(Exp.id), parts = [];
  parts.push('tempo %' + Math.round(fx.rate * 100), 'ton ' + signed(fx.semi, 2));
  if (fx.rvbOn) parts.push(RVB_TYPES[fx.rvbType] + ' yankısı'); if (fx.echoOn) parts.push('eko'); if (fx.tapeOn) parts.push('kaset'); if (fx.vinylOn) parts.push('plak cızırtısı'); if (fx.radioOn) parts.push('dolmuş hoparlörü'); if (fx.d8On) parts.push('8D');
  if (fx.eqOn && fx.eq.some(Boolean)) parts.push('ekolayzır');
  $('exSummary').innerHTML = `<strong>${esc(s ? s.title : '')}</strong><br>${Exp.fx ? esc(parts.join(' · ')) : 'Orijinal ses, sadece format değişir'}`;
  document.querySelectorAll('#exFmt button').forEach(b => b.setAttribute('aria-pressed', b.dataset.f === Exp.fmt));
  $('exFx').setAttribute('aria-checked', Exp.fx); $('exLib').setAttribute('aria-checked', Exp.lib);
}
function openExport(id) {
  if (Exp.busy) { openSheet('exportSheet'); return; }
  Exp.id = id; Exp.blob = null;
  $('exProg').hidden = true; $('exDone').hidden = true; $('exBtns').hidden = false; $('exGo').disabled = false;
  exRender(); openSheet('exportSheet');
}
$('exFmt').addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (b && !Exp.busy) { Exp.fmt = b.dataset.f; exRender(); } });
$('exFx').onclick = () => { if (!Exp.busy) { Exp.fx = !Exp.fx; exRender(); } };
$('exLib').onclick = () => { if (!Exp.busy) { Exp.lib = !Exp.lib; exRender(); } };
$('exClose').onclick = () => closeSheet('exportSheet');
$('exGo').onclick = async () => {
  const s = App.byId(Exp.id); if (!s || Exp.busy) return;
  Exp.busy = true; $('exGo').disabled = true; $('exProg').hidden = false;
  const bar = $('exBar'), msg = $('exMsg'), prog = (t, p) => { msg.textContent = t; bar.style.width = Math.round(p * 100) + '%'; };
  const dsp = DSP();
  try {
    let blob = s.blob;
    if (!blob) { if (!Cloud.user || !s.audioPath) throw new Error('Bu şarkının dosyası bu cihazda yok'); prog('Buluttan indiriliyor', 0.02); blob = await Cloud.download(s.audioPath); s.blob = blob; DB.song(s); }
    prog('Ses çözülüyor', 0.04);
    const src = await decodeAt(await blob.arrayBuffer());
    const L0 = src.getChannelData(0).slice(), R0 = (src.numberOfChannels > 1 ? src.getChannelData(1) : src.getChannelData(0)).slice();
    await dsp.call({ type: 'load', L: L0, R: R0, sr: src.sampleRate }, [L0.buffer, R0.buffer]);
    const use = Exp.fx ? Object.assign({}, fx) : Object.assign({}, FX_DEFAULT, { eq: FREQS.map(() => 0) });
    prog(fxNeedsStretch(use) ? 'Tempo ve ton işleniyor' : 'Efektler uygulanıyor', 0.08);
    const out = await processRange(dsp, src, use, 0, src.duration, { tail: true, prog: p => prog('Tempo ve ton işleniyor', 0.08 + p * 0.55) });
    prog('Efektler uygulanıyor', 0.66);
    const suffix = Exp.fx ? fxName() : '';
    const title = s.title + (suffix ? ` (${suffix})` : '');
    const mp3 = Exp.fmt !== 'wav';
    let file;
    if (mp3) {
      const L = out.getChannelData(0).slice(), R = out.getChannelData(1).slice();
      let cover = null; if (s.cover instanceof Blob) cover = await (await Img.square(s.cover, 800)).arrayBuffer();
      const r = await dsp.call({ type: 'mp3', L, R, sr: out.sampleRate, kbps: Exp.fmt === 'mp3-192' ? 192 : 320, tags: { title, artist: s.artist || '', album: s.album || '', year: s.year || '', cover } },
        [L.buffer, R.buffer].concat(cover ? [cover] : []), p => prog('MP3 kodlanıyor', 0.7 + p * 0.29));
      file = r.blob;
    } else { prog('WAV oluşturuluyor', 0.9); file = wavBlob(out); }
    const safe = t => t.replace(/[\\/:*?"<>|]+/g, ' ').trim();
    Exp.blob = file; Exp.name = safe(`${s.artist ? s.artist + ' - ' : ''}${title}`) + (mp3 ? '.mp3' : '.wav');
    prog(`Hazır · ${(file.size / 1048576).toFixed(1)} MB · ${fmt(out.duration)}`, 1);
    if (Exp.lib) {
      const f = new File([file], Exp.name, { type: file.type });
      await addFiles([f], { title, artist: s.artist, album: s.album, year: s.year, cover: s.cover instanceof Blob ? s.cover : null, coverUrl: s.cover ? null : s.coverUrl });
    }
    $('exBtns').hidden = true; $('exDone').hidden = false;
  } catch (e) { prog('Olmadı: ' + e.message, 0); $('exGo').disabled = false; }
  dsp.end(); Exp.busy = false;
};
$('exSave').onclick = async () => {
  if (!Exp.blob) return;
  const file = new File([Exp.blob], Exp.name, { type: Exp.blob.type });
  try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: Exp.name }); return; } }
  catch (e) { if (e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = Exp.name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
};

/* ================= Hesap ================= */
$('vAcct').addEventListener('click', async e => {
  const id = e.target.id;
  const seg = e.target.closest('[data-m]'); if (seg) { Engine.setMode(seg.dataset.m); setTimeout(() => UI.account(), 50); return; }
  const msg = t => { const m = $('acMsg'); if (m) { m.hidden = false; m.className = 'msg err'; m.textContent = t; } };
  const tr = er => {
    const m = (er && er.message || '').toLowerCase();
    if (m.includes('invalid login')) return 'E-posta veya şifre yanlış.';
    if (m.includes('already registered')) return 'Bu e-postayla zaten hesap var. Giriş yap.';
    if (m.includes('password')) return 'Şifre en az 6 karakter olmalı.';
    if (m.includes('email not confirmed')) return 'E-postana gelen onay linkine bas, sonra giriş yap.';
    return 'Olmadı: ' + (er && er.message || 'bilinmeyen hata');
  };
  if (id === 'acIn' || id === 'acUp') {
    const mail = $('acMail').value.trim(), pw = $('acPw').value;
    if (!mail || !pw) return msg('E-posta ve şifreyi yaz.');
    e.target.disabled = true;
    try {
      if (id === 'acIn') await Cloud.signIn(mail, pw);
      else { const need = await Cloud.signUp(mail, pw); if (need) { const m = $('acMsg'); m.hidden = false; m.className = 'msg'; m.textContent = 'Hesap açıldı. E-postana gelen onay linkine bas, sonra giriş yap.'; e.target.disabled = false; return; } }
      UI.account(); toast('Giriş yapıldı');
    } catch (er) { msg(tr(er)); }
    if ($(id)) $(id).disabled = false;
  }
  else if (id === 'acOut') { await Cloud.signOut(); UI.account(); UI.lib(); }
  else if (id === 'acSyncBtn') { Cloud.sync(); toast('Eşitleniyor'); }
  else if (id === 'acSpIn') Spotify.login();
  else if (id === 'acSpOut') { Spotify.logout(); UI.account(); UI.lists(); }
  else if (id === 'acSpImport') openSpImport();
  else if (id === 'aiSave') {
    const k = $('aiKey').value.trim(), m = $('aiMsg'); m.hidden = false; m.className = 'msg';
    if (!k) { m.className = 'msg err'; m.textContent = 'Önce anahtarı yapıştır.'; return; }
    AI.setKey(k); m.textContent = 'Deneniyor…'; e.target.disabled = true;
    try { const t = await AI.test(); m.textContent = 'Çalışıyor: ' + t; } catch (er) { m.className = 'msg err'; m.textContent = er.message; }
    e.target.disabled = false;
  }
  else if (e.target.closest('[data-scene]')) { Scene.setMode(e.target.closest('[data-scene]').dataset.scene); UI.account(); }
  else if (id === 'wxOn') { Scene.setWx(!Scene.wxOn); e.target.setAttribute('aria-checked', Scene.wxOn); }
  else if (e.target.closest('[data-spc]')) { Scene.preview(e.target.closest('[data-spc]').dataset.spc); setView('now'); window.scrollTo(0, 0); toast('Önizleme 1 dakika sürecek'); }
  else if (id === 'lifeOn') { Scene.setLife(!Scene.lifeOn); e.target.setAttribute('aria-checked', Scene.lifeOn); }
  else if (e.target.closest('[data-life]')) { const k = e.target.closest('[data-life]').dataset.life; setView('now'); window.scrollTo(0, 0); setTimeout(() => Scene.lifeTest(k), 300); }
  else if (id === 'beatOn') { Scene.setBeat(!Scene.beatOn); e.target.setAttribute('aria-checked', Scene.beatOn); }
  else if (e.target.closest('[data-aim]')) { AI.setModel(e.target.closest('[data-aim]').dataset.aim); UI.account(); }
  else if (id === 'aiWeb') { AI.setWeb(!AI.web); e.target.setAttribute('aria-checked', AI.web); }
  else if (e.target.closest('[data-forget]')) { AI.forget(+e.target.closest('[data-forget]').dataset.forget); UI.account(); }
  else if (id === 'aiDel') { AI.setKey(''); UI.account(); }
  else if (id === 'aiAuto') { AI.setAuto(!AI.auto); e.target.setAttribute('aria-checked', AI.auto); }
  else if (id === 'aiClear') { AI.clear(); toast('Sohbet temizlendi'); }
  else if (id === 'upd') {
    e.target.disabled = true; e.target.textContent = 'Kontrol ediliyor…';
    try {
      const r = await fetch('version.json?' + Date.now(), { cache: 'no-store' }); const v = (await r.json()).v;
      if (v > VERSION) { toast('Sürüm ' + v + ' bulundu, yükleniyor'); const reg = await navigator.serviceWorker.getRegistration(); if (reg) await reg.update(); const ks = await caches.keys(); await Promise.all(ks.map(k => caches.delete(k))); location.reload(); return; }
      toast('En güncel sürümdesin (' + VERSION + ')');
    } catch (er) { toast('Kontrol edilemedi, internet bağlantını kontrol et'); }
    e.target.disabled = false; e.target.textContent = 'Güncellemeyi kontrol et';
  }
  else if (id === 'diagCopy') {
    const txt = $('diagText').textContent;
    try { await navigator.clipboard.writeText(txt); toast('Kopyalandı'); }
    catch (er) { const r = document.createRange(); r.selectNodeContents($('diagText')); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); toast('Metni seçtim, Kopyala de'); }
  }
});

/* ================= Spotify aktarma ================= */
async function openSpImport() {
  openSheet('spSheet');
  const ul = $('spLists'), msg = $('spMsg'); ul.innerHTML = ''; msg.hidden = false; msg.className = 'msg'; msg.textContent = 'Listelerin yükleniyor…';
  try {
    const pls = await Spotify.playlists();
    msg.hidden = true;
    const items = [{ id: 'liked', name: 'Beğenilen Şarkılar', sub: 'Kalpli şarkıların', image: null }]
      .concat(pls.map(p => ({ id: p.id, name: p.name, sub: (p.items || p.tracks || {}).total != null ? ((p.items || p.tracks).total + ' şarkı') : '', image: p.images && p.images[0] ? p.images[0].url : null })));
    ul.innerHTML = items.map(p => `<li class="row" data-pl="${esc(p.id)}" data-name="${esc(p.name)}" data-img="${esc(p.image || '')}">${thumb(p.image, p.name)}
      <span class="m"><div class="t">${esc(p.name)}</div><div class="a"><span>${esc(p.sub)}</span></div></span><span class="chipbtn">Aktar</span></li>`).join('');
  } catch (e) { msg.className = 'msg err'; msg.textContent = e.message; }
}
$('spLists').addEventListener('click', async e => {
  const r = e.target.closest('[data-pl]'); if (!r || $('spSheet').dataset.busy) return;
  $('spSheet').dataset.busy = '1';
  const prog = $('spProg'), msg = $('spMsg'); prog.hidden = false; msg.hidden = false; msg.className = 'msg'; msg.textContent = 'Aktarılıyor…';
  try {
    const tracks = await Spotify.items(r.dataset.pl, (n, t) => { prog.firstElementChild.style.width = (t ? n / t * 100 : 50) + '%'; msg.textContent = `${n}${t ? '/' + t : ''} şarkı alındı`; });
    if (!tracks.length) throw new Error('Bu listeden şarkı alınamadı. Spotify sadece senin oluşturduğun listelerin içeriğini veriyor.');
    const L = { id: 'sp-' + r.dataset.pl, name: r.dataset.name, image: r.dataset.img || (tracks[0] && tracks[0].coverUrl) || null, tracks, source: 'spotify', imported: Date.now() };
    const i = App.lists.findIndex(x => x.id === L.id); if (i >= 0) App.lists[i] = L; else App.lists.push(L);
    await DB.put('lists', L);
    closeSheet('spSheet'); App.openList = L.id; setView('lists');
    toast(`${tracks.length} şarkı aktarıldı`);
  } catch (er) { msg.className = 'msg err'; msg.textContent = er.message; }
  prog.hidden = true; delete $('spSheet').dataset.busy;
});

/* ================= Liste ve arşiv olayları ================= */
$('vLists').addEventListener('click', async e => {
  const t = e.target;
  if (t.closest('#listBack')) { App.openList = null; return UI.lists(); }
  if (t.closest('#spConnect')) return Spotify.login();
  if (t.closest('#spImport')) return openSpImport();
  const L = App.lists.find(l => l.id === App.openList);
  if (t.closest('#listPlay') && L) { const q = L.tracks.map(x => App.match(x)).filter(Boolean).map(s => s.id); if (q.length) playSong(App.prefs.shuffle ? q[Math.floor(Math.random() * q.length)] : q[0], q); return; }
  if (t.closest('#listShare') && L) return X.shareList(L);
  if (t.closest('#listDel') && L) {
    const b = t.closest('#listDel');
    if (!b.classList.contains('sure')) { b.classList.add('sure'); b.textContent = 'Emin misin? Tekrar bas'; return; }
    App.lists.splice(App.lists.indexOf(L), 1); await DB.del('lists', L.id); App.openList = null; return UI.lists();
  }
  const open = t.closest('[data-list-open]'); if (open) { App.openList = open.dataset.listOpen; window.scrollTo(0, 0); return UI.lists(); }
  const at = t.closest('[data-attach]'); if (at && L) { attachTrack = L.tracks[+at.dataset.attach]; $('attachInput').click(); return; }
  const spr = t.closest('[data-sp]'), spAll = t.closest('#listSp');
  if ((spr || spAll) && L) {
    if (!Spotify.connected) return Spotify.login();
    const idx = spr ? +spr.dataset.sp : Math.max(0, L.tracks.findIndex(x => x.spId));
    try { const dn = await Spotify.playRemote(L, idx); Engine.pause(); UI.now(); toast(`Spotify'da çalıyor (${dn}): ${L.tracks[idx].title}`); }
    catch (er) {
      if (er.scope) { toast('Spotify\'da çalabilmem için bir kez yeniden bağlanman gerekiyor'); setTimeout(() => Spotify.login(), 1400); }
      else if (er.nodevice) toast('Spotify uygulaması açılıyor. Orada çalmaya başlayınca buradan da şarkı seçebilirsin.');
      else toast(er.message);
    }
    return;
  }
  const ed = t.closest('[data-edit]'); if (ed) return songMenu(ed.dataset.edit);
  const row = t.closest('[data-id]');
  if (row && L) { const q = L.tracks.map(x => App.match(x)).filter(Boolean).map(s => s.id); row.dataset.id === App.curId && Engine.loadedId === row.dataset.id ? toggle() : playSong(row.dataset.id, q); }
});
$('list').addEventListener('click', e => {
  const ed = e.target.closest('[data-edit]'); if (ed) return songMenu(ed.dataset.edit);
  const row = e.target.closest('[data-id]'); if (!row) return;
  const id = row.dataset.id;
  id === App.curId && Engine.loadedId === id ? toggle() : playSong(id, App.all().map(s => s.id));
});
$('search').addEventListener('input', raf(() => { App.query = $('search').value; UI.lib(); }));

/* ================= Başlat ================= */
/* ================= Kaset / Plak / Kapalı ================= */
const Deck = (() => {
  let kind = LS.get('gp-deck', 'kaset'), ang = 0, last = 0, run = false, lblKey = '';
  const C = [150, 126], P = [332, 42], ARM = 162;  // plak merkezi, kol mili, kol boyu (iğne ucu)
  // iğnenin plak merkezine uzaklığı r olacak şekilde kol açısı
  function armAngle(r) {
    let lo = 90, hi = 180;
    const dist = a => { const x = P[0] + ARM * Math.cos(a * Math.PI / 180), y = P[1] + ARM * Math.sin(a * Math.PI / 180); return Math.hypot(x - C[0], y - C[1]); };
    for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (dist(m) > r) lo = m; else hi = m; }
    return (lo + hi) / 2;
  }
  // oluklar
  (() => { const g = $('vGrooves'); let h = ''; for (let r = 42; r < 109; r += 2.2) h += `<circle r="${r.toFixed(1)}" stroke-opacity="${(0.03 + ((r * 7) % 5) * 0.012).toFixed(3)}"/>`; g.innerHTML = h; })();
  function label(s) {
    const url = s ? Img.url(s) : null, key = (s ? s.id + s.title + s.artist : '') + (url || '');
    if (key === lblKey) return; lblKey = key;
    $('vLbl').innerHTML = url ? `<image href="${esc(url)}" x="-38" y="-38" width="76" height="76" preserveAspectRatio="xMidYMid slice"/>` : '';
    const t = s ? s.title : 'Gönül Plak', a = s ? (s.artist || '') : '45 devir';
    $('vLblT').textContent = url ? '' : (t.length > 18 ? t.slice(0, 17) + '…' : t);
    $('vLblA').textContent = url ? '' : (a.length > 22 ? a.slice(0, 21) + '…' : a);
  }
  function frame(t) {
    const dt = last ? Math.min(0.1, (t - last) / 1000) : 0; last = t;
    const playing = Engine.playing && Engine.loadedId === App.curId;
    if (playing) ang = (ang + dt * 200 * (fx.rate || 1)) % 360;   // 33⅓ devir = 200°/sn
    $('vRec').setAttribute('transform', `translate(150 126) rotate(${ang.toFixed(2)})`);
    const p = Engine.duration && Engine.loadedId === App.curId ? Math.min(1, Engine.pos / Engine.duration) : 0;
    const r = App.curId && (playing || Engine.pos > 0.05) ? 106 - p * 60 : 128; // dışarıda dinlenme konumu
    $('vArm').setAttribute('transform', `translate(332 42) rotate(${armAngle(r).toFixed(2)})`);
    $('vLed').setAttribute('fill', playing ? '#ff3f6d' : '#5a3a40');
    if (run) requestAnimationFrame(frame);
  }
  function sync() {
    const want = kind === 'plak' && Engine.playing && !$('vNow').hidden;
    if (want && !run) { run = true; last = 0; requestAnimationFrame(frame); }
    else if (!want) { run = false; if (kind === 'plak') frame(performance.now()); }
  }
  function apply() {
    $('cassette').toggleAttribute('hidden', kind !== 'kaset'); $('vinyl').toggleAttribute('hidden', kind !== 'plak');
    document.documentElement.classList.toggle('nodeck', kind === 'yok');
    document.querySelectorAll('[data-deck]').forEach(b => b.setAttribute('aria-pressed', b.dataset.deck === kind));
    label(App.byId(App.curId)); sync();
  }
  // seçim artık Ben > Görünüm'de (manzaranın üstünde hiçbir düğme kalmasın)
  document.addEventListener('click', e => { const b = e.target.closest('[data-deck]'); if (!b) return; kind = b.dataset.deck; LS.set('gp-deck', kind); apply(); if (kind === 'kaset') UI.now(); });
  return { apply, sync, label: s => { if (kind === 'plak') { label(s); frame(performance.now()); } }, get kind() { return kind; } };
})();

/* ================= Bölümleri ve modları sıralama ================= */
const Order = (() => {
  const box = $('vNow'), END = box.querySelector('.blk-end');
  let editing = false;
  const blocks = () => [...box.querySelectorAll(':scope > .blk')];
  function apply() {
    const want = LS.get('gp-order', null); if (!want) return;
    const map = new Map(blocks().map(b => [b.dataset.blk, b]));
    want.forEach(id => { const b = map.get(id); if (b) box.insertBefore(b, END); });
  }
  function save() { LS.set('gp-order', blocks().map(b => b.dataset.blk)); }
  function decorate() {
    blocks().forEach((b, i, arr) => {
      let bar = b.querySelector(':scope > .ordctl');
      if (!editing) { if (bar) bar.remove(); return; }
      if (!bar) { bar = document.createElement('div'); bar.className = 'ordctl'; b.prepend(bar); }
      bar.innerHTML = `<b>${esc(b.dataset.n)}</b><button data-mv="-1" ${i === 0 ? 'disabled' : ''} aria-label="Yukarı">▲</button><button data-mv="1" ${i === arr.length - 1 ? 'disabled' : ''} aria-label="Aşağı">▼</button>`;
    });
    box.classList.toggle('ordering', editing);
    $('ordBar').hidden = !editing;
    renderModes();
  }
  box.addEventListener('click', e => {
    if (!editing) return;
    const mv = e.target.closest('[data-mv]'); if (mv) { e.stopPropagation();
      const b = mv.closest('.blk'), arr = blocks(), i = arr.indexOf(b), j = i + +mv.dataset.mv; if (j < 0 || j >= arr.length) return;
      if (+mv.dataset.mv < 0) box.insertBefore(b, arr[j]); else box.insertBefore(arr[j], b);
      save(); decorate(); b.scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
    const mm = e.target.closest('[data-mmv]'); if (mm) { e.stopPropagation(); e.preventDefault();
      const ids = modeIds(), i = ids.indexOf(mm.dataset.id), j = i + +mm.dataset.mmv; if (j < 0 || j >= ids.length) return;
      [ids[i], ids[j]] = [ids[j], ids[i]]; LS.set('gp-mode-order', ids); renderModes(); }
  }, true);
  $('ordEdit').onclick = () => { editing = true; decorate(); toast('Okları kullanarak bölümleri ve modları taşı'); };
  $('ordDone').onclick = () => { editing = false; decorate(); };
  function modeIds() { const saved = LS.get('gp-mode-order', []), all = PRESETS.map(p => p.id); return saved.filter(id => all.includes(id)).concat(all.filter(id => !saved.includes(id))); }
  function sorted() { const ids = modeIds(); return ids.map(id => PRESETS.find(p => p.id === id)); }
  apply();
  return { sorted, get editing() { return editing; } };
})();

/* ================= Ses dalgası: kaydırarak sarma, Level hassasiyeti, A-B döngü, işaretler, tonart ================= */
const Wave = (() => {
  const RES = 200;                          // saniyede 200 tepe değeri
  const SPANS = [0, 240, 150, 90, 60, 30, 20, 12, 7, 4, 2.5]; // Level 0 = bütün şarkı (saniye, ekran genişliği)
  let level = LS.get('gp-wave-lvl', 5), peaks = null, pid = null, dur = 0;
  let loopA = null, loopB = null, drag = null, preview = null, raf = 0, bass = null, bassMax = 1, beatV = 0, beatT = 0;
  // o anki ritim vuruşu (0..1): bas, son 0.8 sn ortalamasına göre ne kadar yükseldi
  function beat() {
    const now = performance.now(), dt = Math.min(0.2, (now - beatT) / 1000); beatT = now;
    beatV *= Math.exp(-dt * 6);
    if (!bass || pid !== App.curId || !Engine.playing) return beatV;
    const i = Math.floor(Engine.pos * 100); if (i < 2 || i >= bass.length) return beatV;
    let avg = 0; const n = Math.min(80, i); for (let j = i - n; j < i; j++) avg += bass[j]; avg /= n;
    const e = Math.max(bass[i], bass[i - 1]), rise = (e / (avg + 1e-6) - 1.08) / 0.5, lvl = e / bassMax;
    const v = Math.max(0, Math.min(1, rise)) * (0.45 + 0.55 * lvl);
    if (v > beatV) beatV = v;
    return beatV;
  }
  const energy = () => { if (!bass || pid !== App.curId) return 0; const i = Math.floor(Engine.pos * 100); return i >= 0 && i < bass.length ? bass[i] / bassMax : 0; };
  const cv = $('waveC'), g = cv.getContext('2d');

  // ---- tepe değerleri (şarkı çözülünce bir kere)
  function build(id, a, b, sr) {
    const n = Math.ceil(a.length / sr * RES), step = sr / RES, out = new Uint8Array(n);
    let mx = 0;
    for (let i = 0; i < n; i++) {
      const s0 = Math.floor(i * step), s1 = Math.min(a.length, Math.floor((i + 1) * step));
      let m = 0;
      for (let j = s0; j < s1; j += 2) { const v = Math.abs(a[j]) + Math.abs(b[j]); if (v > m) m = v; }
      out[i] = Math.min(255, m * 127.5); if (out[i] > mx) mx = out[i];
    }
    // bas zarfı (ritim için): 150 Hz altı, saniyede 100 değer
    { const k = 1 - Math.exp(-2 * Math.PI * 150 / sr), m = Math.ceil(a.length / sr * 100), st = sr / 100, e = new Float32Array(m); let y = 0, emax = 0;
      for (let i = 0; i < m; i++) { const s0 = Math.floor(i * st), s1 = Math.min(a.length, Math.floor((i + 1) * st)); let acc = 0;
        for (let j = s0; j < s1; j++) { y += ((a[j] + b[j]) * 0.5 - y) * k; acc += y < 0 ? -y : y; } e[i] = acc / Math.max(1, s1 - s0); if (e[i] > emax) emax = e[i]; }
      bass = e; bassMax = emax || 1; }
    // sessiz kayıtlar da görünsün
    if (mx && mx < 200) { const k = 230 / mx; for (let i = 0; i < n; i++) out[i] = Math.min(255, out[i] * k); }
    peaks = out; pid = id; dur = a.length / sr;
    const s = App.byId(id);
    if (s && !s.key) { try { s.key = Key.detect(a, b, sr); DB.song(s); } catch (e) {} }
    if (id !== App.curId) return;
    loopA = loopB = null; ui(); draw();
  }

  // ---- çizim: ortada sabit okuma kafası, bant altından akar
  function size() {
    const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1);
    const w = Math.round(r.width * d), h = Math.round(r.height * d);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    return { w, h, d };
  }
  const span = () => SPANS[level] || Math.max(10, dur);
  const posNow = () => preview !== null ? preview : (Engine.loadedId === App.curId ? Engine.pos : 0);
  function draw() {
    const { w, h, d } = size(); if (!w) return;
    g.clearRect(0, 0, w, h);
    const mid = h * 0.46, amp = h * 0.38, sp = span(), pos = posNow(), pxs = w / sp, x0 = w / 2 - pos * pxs;
    // A-B bölgesi
    if (loopA !== null) {
      const xa = x0 + loopA * pxs, xb = loopB !== null ? x0 + loopB * pxs : w / 2;
      g.fillStyle = 'rgba(244,177,62,.16)'; g.fillRect(Math.min(xa, xb), 0, Math.abs(xb - xa), h);
      g.fillStyle = '#f4b13e'; g.fillRect(xa - d, 0, 2 * d, h); if (loopB !== null) g.fillRect(xb - d, 0, 2 * d, h);
      g.font = `700 ${10 * d}px -apple-system, sans-serif`; g.fillText('A', xa + 3 * d, 11 * d); if (loopB !== null) g.fillText('B', xb + 3 * d, 11 * d);
    }
    if (peaks && pid === App.curId) {
      const bw = Math.max(2 * d, Math.round(2.5 * d)), gap = Math.max(1, Math.round(d));
      for (let x = 0; x < w; x += bw + gap) {
        const t0 = (x - x0) / pxs, t1 = (x + bw - x0) / pxs;
        if (t1 < 0 || t0 > dur) continue;
        const i0 = Math.max(0, Math.floor(t0 * RES)), i1 = Math.min(peaks.length, Math.max(i0 + 1, Math.ceil(t1 * RES)));
        let m = 0; for (let i = i0; i < i1; i++) if (peaks[i] > m) m = peaks[i];
        const hh = Math.max(d, m / 255 * amp);
        g.fillStyle = t0 < pos ? '#ff3f6d' : 'rgba(245,231,208,.28)';
        g.fillRect(x, mid - hh, bw, hh * 2);
      }
      // zaman çizgisi
      const tick = sp > 120 ? 30 : sp > 40 ? 10 : sp > 15 ? 5 : sp > 5 ? 1 : 0.5;
      g.fillStyle = 'rgba(179,154,144,.55)'; g.font = `${9 * d}px -apple-system, sans-serif`; g.textAlign = 'center';
      for (let t = Math.max(0, Math.ceil(((-x0) / pxs) / tick) * tick); t <= Math.min(dur, (w - x0) / pxs); t += tick) {
        const x = x0 + t * pxs; g.fillRect(x, h - 14 * d, 1, 4 * d);
        if ((x - w / 2) ** 2 > (26 * d) ** 2 && Math.abs(t - Math.round(t)) < 1e-6) g.fillText(fmt(t / (fx.rate || 1)), x, h - 2 * d);
      }
      g.textAlign = 'left';
    } else {
      g.fillStyle = 'rgba(179,154,144,.6)'; g.font = `${12 * d}px -apple-system, sans-serif`; g.textAlign = 'center';
      g.fillText(App.curId ? 'ses dalgası hazırlanıyor…' : 'bir şarkı çal', w / 2, mid + 4 * d); g.textAlign = 'left';
    }
    // işaretler
    const s = App.byId(App.curId);
    for (const mk of (s && s.marks) || []) {
      const x = x0 + mk.t * pxs; if (x < -40 || x > w + 40) continue;
      g.fillStyle = '#5bc0be'; g.fillRect(x - d * 0.75, 0, 1.5 * d, h - 16 * d);
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 9 * d, 4 * d); g.lineTo(x, 8 * d); g.fill();
    }
    // okuma kafası
    g.fillStyle = '#f5e7d0'; g.fillRect(w / 2 - d, 0, 2 * d, h - 16 * d);
    g.beginPath(); g.arc(w / 2, 3 * d, 4 * d, 0, 7); g.fill();
  }
  function loop() { raf = 0; if (!visible()) return; draw(); if (Engine.playing || drag) raf = requestAnimationFrame(loop); }
  const visible = () => !$('vNow').hidden || matchMedia('(min-width:920px)').matches;
  function kick() { if (!raf) raf = requestAnimationFrame(loop); }

  // ---- kaydırma (sadece yatay; dikey kaydırma sayfaya kalır)
  cv.addEventListener('pointerdown', e => {
    if (!App.curId || Engine.loadedId !== App.curId) return;
    drag = { x: e.clientX, y: e.clientY, t: Engine.pos, moved: false, id: e.pointerId, last: Engine.pos };
    preview = Engine.pos; kick();
  });
  cv.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    if (!drag.moved && Math.abs(dx) < 6) return;
    if (!drag.moved) { drag.moved = true; try { cv.setPointerCapture(e.pointerId); } catch (er) {} }
    const r = cv.getBoundingClientRect();
    preview = Math.max(0, Math.min(Engine.duration, drag.t - dx * span() / r.width));
    Tape.spin(preview - drag.last); drag.last = preview;
    $('cur').textContent = fmt(preview / fx.rate);
    const sk = $('seek'); sk.value = Engine.duration ? preview / Engine.duration * 1000 : 0; rangeFill(sk);
  });
  function end(e) {
    if (!drag || (e && e.pointerId !== drag.id)) return;
    const r = cv.getBoundingClientRect();
    let t = preview;
    if (!drag.moved && e && e.type === 'pointerup') t = Math.max(0, Math.min(Engine.duration, Engine.pos + (e.clientX - r.left - r.width / 2) * span() / r.width)); // dokunma: o noktaya atla
    drag = null; preview = null;
    if (t !== null && isFinite(t)) Engine.seek(t);
    kick();
  }
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', e => { if (drag) { drag = null; preview = null; kick(); } });

  // ---- A-B döngü
  function onTime(t) {
    if (loopA !== null && loopB !== null && Engine.playing && !drag && t >= loopB) Engine.seek(loopA);
    if (visible() && !raf) draw();
  }
  function setA() { loopA = Engine.pos; if (loopB !== null && loopB <= loopA + 0.2) loopB = null; ui(); draw(); }
  function setB() {
    if (loopA === null) return toast('Önce A noktasını koy');
    if (Engine.pos <= loopA + 0.3) return toast('B noktası A\'dan sonra olmalı');
    loopB = Engine.pos; ui(); draw(); toast(`Döngü: ${fmt(loopA / fx.rate)} – ${fmt(loopB / fx.rate)}`);
  }
  function clearLoop() { loopA = loopB = null; ui(); draw(); }

  // ---- işaretler
  async function addMark() {
    const s = App.byId(App.curId); if (!s || Engine.loadedId !== s.id) return;
    const n = prompt('İşaretin adı', 'Nakarat'); if (n === null) return;
    s.marks = (s.marks || []).concat({ t: Engine.pos, n: (n.trim() || 'İşaret').slice(0, 24) }).sort((a, b) => a.t - b.t);
    await DB.song(s); ui(); draw();
  }
  async function delMark(i) { const s = App.byId(App.curId); if (!s || !s.marks) return; s.marks.splice(i, 1); await DB.song(s); ui(); draw(); }

  // ---- arayüz
  function ui() {
    $('waveLvl').innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2M8.5 11h5M11 8.5v5"/></svg>Level ${level}`;
    $('waveA').classList.toggle('on', loopA !== null); $('waveB').classList.toggle('on', loopB !== null);
    $('waveA').textContent = loopA !== null ? 'A ' + fmt(loopA / fx.rate) : 'A';
    $('waveB').textContent = loopB !== null ? 'B ' + fmt(loopB / fx.rate) : 'B';
    $('waveX').hidden = loopA === null;
    const s = App.byId(App.curId);
    $('waveMarks').innerHTML = ((s && s.marks) || []).map((m, i) => `<span class="wmk"><button data-mk="${i}">${esc(m.n)} · ${fmt(m.t / fx.rate)}</button><button class="x" data-mkdel="${i}" aria-label="İşareti sil">×</button></span>`).join('');
    const k = s && s.key;
    $('waveKey').innerHTML = k ? `<span class="kl">ton</span> ${Key.name(k)}${Math.abs(fx.semi) > 0.05 ? ` <span class="ar">→</span> <b>${Key.name(k, fx.semi)}</b>` : ''}` : '';
  }
  function menu() {
    const m = $('waveMenu');
    if (!m.hidden) { m.hidden = true; return; }
    m.innerHTML = SPANS.map((sp, i) => `<button data-lvl="${i}" class="${i === level ? 'on' : ''}"><span class="ck">${i === level ? '✓' : ''}</span>Level ${i}<span class="sub">${i === 0 ? 'bütün şarkı' : sp >= 60 ? Math.round(sp / 60) + ' dk' : sp + ' sn'}</span></button>`).join('');
    m.hidden = false;
  }
  $('waveTools').addEventListener('click', e => {
    const t = e.target;
    if (t.closest('#waveLvl')) return menu();
    const lv = t.closest('[data-lvl]'); if (lv) { level = +lv.dataset.lvl; LS.set('gp-wave-lvl', level); $('waveMenu').hidden = true; ui(); draw(); return; }
    if (t.closest('#waveA')) return setA();
    if (t.closest('#waveB')) return setB();
    if (t.closest('#waveX')) return clearLoop();
    if (t.closest('#waveMk')) return addMark();
    const mk = t.closest('[data-mk]'); if (mk) { const s = App.byId(App.curId); if (s && s.marks[+mk.dataset.mk]) { Engine.seek(s.marks[+mk.dataset.mk].t); kick(); } return; }
    const md = t.closest('[data-mkdel]'); if (md) return delMark(+md.dataset.mkdel);
  });
  document.addEventListener('click', e => { if (!e.target.closest('#waveMenu') && !e.target.closest('#waveLvl')) $('waveMenu').hidden = true; });
  window.addEventListener('resize', () => draw());
  function song() { if (pid !== App.curId) { peaks = null; loopA = loopB = null; } ui(); draw(); }
  function state() { ui(); kick(); }
  return { build, onTime, song, state, draw, kick, ui, beat, energy };
})();

/* ================= Tonart tahmini (Krumhansl-Schmuckler, kroma) ================= */
const Key = (() => {
  const N = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const MAJ = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
  const MIN = [6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];
  function fft(re, im) {
    const n = re.length;
    for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
    for (let len = 2; len <= n; len <<= 1) {
      const a = -2 * Math.PI / len, wr = Math.cos(a), wi = Math.sin(a);
      for (let i = 0; i < n; i += len) { let cr = 1, ci = 0;
        for (let k = 0; k < len / 2; k++) { const ur = re[i + k], ui = im[i + k], xr = re[i + k + len / 2] * cr - im[i + k + len / 2] * ci, xi = re[i + k + len / 2] * ci + im[i + k + len / 2] * cr;
          re[i + k] = ur + xr; im[i + k] = ui + xi; re[i + k + len / 2] = ur - xr; im[i + k + len / 2] = ui - xi; const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t; } }
    }
  }
  function detect(a, b, sr) {
    const dec = Math.max(1, Math.round(sr / 11025)), fs = sr / dec, F = 4096;
    const total = Math.floor(a.length / dec), from = Math.floor(total * 0.1), to = Math.min(total, from + Math.floor(fs * 90));
    const chroma = new Float64Array(12), win = new Float32Array(F);
    for (let i = 0; i < F; i++) win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / F);
    const binNote = new Int8Array(F / 2).fill(-1);
    for (let k = 1; k < F / 2; k++) { const f = k * fs / F; if (f < 60 || f > 2000) continue; binNote[k] = ((Math.round(12 * Math.log2(f / 440)) + 69) % 12 + 12) % 12; }
    const re = new Float32Array(F), im = new Float32Array(F);
    for (let p = from; p + F < to; p += F) {
      for (let i = 0; i < F; i++) { const j = (p + i) * dec; re[i] = (a[j] + b[j]) * 0.5 * win[i]; im[i] = 0; }
      fft(re, im);
      for (let k = 1; k < F / 2; k++) if (binNote[k] >= 0) chroma[binNote[k]] += Math.sqrt(re[k] * re[k] + im[k] * im[k]);
    }
    const corr = (x, y) => { const mx = x.reduce((s, v) => s + v, 0) / 12, my = y.reduce((s, v) => s + v, 0) / 12; let n = 0, dx = 0, dy = 0; for (let i = 0; i < 12; i++) { n += (x[i] - mx) * (y[i] - my); dx += (x[i] - mx) ** 2; dy += (y[i] - my) ** 2; } return n / Math.sqrt(dx * dy + 1e-12); };
    let best = { r: -2 };
    for (let root = 0; root < 12; root++) for (const [prof, minor] of [[MAJ, false], [MIN, true]]) {
      const rot = Array.from({ length: 12 }, (_, i) => prof[(i - root + 12) % 12]);
      const r = corr(Array.from(chroma), rot); if (r > best.r) best = { r, root, minor };
    }
    return { root: best.root, minor: best.minor, conf: Math.round(best.r * 100) / 100 };
  }
  const name = (k, semi = 0) => { const r = ((k.root + Math.round(semi)) % 12 + 12) % 12; return N[r] + (k.minor ? 'm' : ''); };
  return { detect, name };
})();

/* ================= Gece lambası ================= */
const Lamp = (() => {
  let on = false, lock = null, tick = 0, hideT = 0;
  async function wake() { try { if ('wakeLock' in navigator) { lock = await navigator.wakeLock.request('screen'); lock.addEventListener && lock.addEventListener('release', () => { lock = null; }); } } catch (e) { lock = null; } }
  function upd() {
    if (!on) return;
    const d = new Date();
    $('lClock').textContent = d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
    $('lDate').textContent = d.toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' });
    const s = App.byId(App.curId);
    $('lT').textContent = s ? s.title : 'Gönül Plak'; $('lA').textContent = s ? (s.artist || '') : 'bir şarkı çal';
    $('lPlay').innerHTML = Engine.playing ? ICON.pause : ICON.play;
  }
  let hintT = 0, hinted = false;
  function ctl(show) {
    clearTimeout(hideT); $('lCtl').hidden = !show;
    const hn = $('lHint'); hn.hidden = show || hinted; clearTimeout(hintT);
    if (!show && !hinted) { hn.classList.remove('fade'); hintT = setTimeout(() => { hn.classList.add('fade'); hinted = true; }, 3000); }
    if (show) hideT = setTimeout(() => ctl(false), 5000);
  }
  function open() {
    on = true; hinted = false; window.scrollTo(0, 0);
    document.documentElement.classList.add('lampon'); $('lamp').hidden = false; ctl(false); upd();
    clearInterval(tick); tick = setInterval(upd, 5000); wake();
  }
  function close() {
    on = false; document.documentElement.classList.remove('lampon'); $('lamp').hidden = true; clearInterval(tick); clearTimeout(hideT);
    try { lock && lock.release(); } catch (e) {} lock = null;
    requestAnimationFrame(() => { Wave.draw(); UI.now(); });
  }
  $('lampBtn').onclick = open;
  $('lamp').addEventListener('click', e => {
    const t = e.target;
    if (t.closest('#lClose')) return close();
    if (t.closest('#lPrev')) { Engine.unlock(); step(-1); ctl(true); return setTimeout(upd, 300); }
    if (t.closest('#lNext')) { Engine.unlock(); step(1); ctl(true); return setTimeout(upd, 300); }
    if (t.closest('#lPlay')) { Engine.unlock(); toggle(); ctl(true); return setTimeout(upd, 200); }
    ctl($('lCtl').hidden);
  });
  document.addEventListener('visibilitychange', () => { if (on && !document.hidden && !lock) wake(); });
  return { open, close, upd, get on() { return on; } };
})();

/* ================= Kaset süsleme (şarkıya, sanatçıya ya da hepsine) ================= */
const Skin = (() => {
  const BODY = { bordo: ['Bordo', '#3a252c', '#21141a', '#4d333b'], siyah: ['Siyah', '#2b2b30', '#141417', '#3d3d44'], duman: ['Duman', '#545966', '#2c2f38', '#6a7080'], krem: ['Krem', '#d8cdb9', '#a99c86', '#c3b7a2'],
    kirmizi: ['Kırmızı', '#8c1d2b', '#560e18', '#a83443'], lacivert: ['Lacivert', '#22335a', '#121c33', '#33497a'], yesil: ['Yeşil', '#22473a', '#10261d', '#335e4d'], beyaz: ['Beyaz', '#ecebe7', '#c9c7c0', '#d9d7d0'] };
  const LABEL = { krem: ['Krem', '#efe1c4', '#2b1b14', '#6b4a3a'], beyaz: ['Beyaz', '#f8f6f1', '#1f1f22', '#5b5b63'], sari: ['Sarı', '#f2d36a', '#3a2a00', '#6b5410'], pembe: ['Pembe', '#f6cad5', '#4a1426', '#7a3a4e'],
    mavi: ['Mavi', '#cfe3f3', '#13263a', '#3e5a74'], siyah: ['Siyah', '#1c1c1f', '#f5e7d0', '#b9a48f'] };
  const STRIPE = { gazino: ['Gazino', '#ff3f6d', '#f4b13e'], vfb: ['Kırmızı beyaz', '#e30613', '#ffffff'], deniz: ['Deniz', '#1ba6df', '#f39a1e'], orman: ['Orman', '#5fae3b', '#f4b13e'], gece: ['Gece', '#8e63c9', '#f15bb5'], sade: ['Sade', 'transparent', 'transparent'] };
  const FONT = { el: ['El yazısı', 'var(--hand)'], kalin: ['Kalın', 'var(--slab)'], daktilo: ['Daktilo', '"American Typewriter","Courier New",monospace'], sade: ['Sade', 'var(--body)'] };
  const DEF = { body: 'bordo', label: 'krem', stripe: 'gazino', font: 'el' };
  let data = LS.get('gp-skin', { def: DEF, art: {}, song: {} });
  const ak = a => String(a || '').toLocaleLowerCase('tr').trim();
  function of(s) {
    const base = Object.assign({}, DEF, data.def || {});
    if (s && s.artist && data.art[ak(s.artist)]) Object.assign(base, data.art[ak(s.artist)]);
    if (s && data.song[s.id]) Object.assign(base, data.song[s.id]);
    return base;
  }
  function paint(el, k) {
    const b = BODY[k.body] || BODY.bordo, l = LABEL[k.label] || LABEL.krem, st = STRIPE[k.stripe] || STRIPE.gazino, f = FONT[k.font] || FONT.el;
    const set = (n, v) => el.style.setProperty(n, v);
    set('--cb1', b[1]); set('--cb2', b[2]); set('--cst', b[3]); set('--clab', l[1]); set('--cink', l[2]); set('--cink2', l[3]);
    set('--cs1', st[1] === 'transparent' ? l[1] : st[1]); set('--cs2', st[2] === 'transparent' ? l[1] : st[2]); set('--cfont', f[1]);
    el.dataset.font = k.font;
  }
  let last = '';
  function apply(s) { const k = of(s), key = JSON.stringify(k); if (key === last) return; last = key; paint($('cassette'), k); }
  // ---- düzenleme penceresi
  let ed = null;
  function preview() {
    const src = $('cassette').outerHTML.replace(/id="(body|win|cov|teeth)"/g, 'id="$1P"').replace(/url\(#(body|win|cov|teeth)\)/g, 'url(#$1P)').replace(/ id="(cassette|cTitle|cArtist|cCover|tapeL|tapeR|hubL|hubR)"/g, '');
    return src;
  }
  function open(id) {
    const s = App.byId(id); if (!s) return;
    const scope = data.song[s.id] ? 'song' : s.artist && data.art[ak(s.artist)] ? 'art' : 'song';
    ed = { s, k: of(s), scope }; render(); openSheet('skinSheet');
  }
  function render() {
    const { s, k, scope } = ed;
    const grp = (title, key, map, sw) => `<div class="skgrp"><span>${title}</span><div class="skrow">${Object.entries(map).map(([id, v]) => `<button class="sk${k[key] === id ? ' on' : ''}${sw ? '' : ' f'}" data-sk="${key}" data-v="${id}">${sw ? `<i style="background:${sw(v)}"></i>` : ''}<span${key === 'font' ? ` style="font-family:${v[1]};font-size:1rem"` : ''}>${v[0]}</span></button>`).join('')}</div></div>`;
    $('skinBody').innerHTML = `<h3>Kaseti süsle</h3>
      <div class="skprev" id="skPrev">${preview()}</div>
      ${grp('GÖVDE', 'body', BODY, v => `linear-gradient(${v[1]},${v[2]})`)}
      ${grp('ETİKET', 'label', LABEL, v => v[1])}
      ${grp('ŞERİT', 'stripe', STRIPE, v => v[1] === 'transparent' ? '#efe1c4' : `linear-gradient(${v[1]} 55%,${v[2]} 55%)`)}
      ${grp('YAZI', 'font', FONT, null)}
      <div class="field"><label>Nereye uygulansın?</label><div class="seg" id="skScope">
        <button data-scope="song" aria-pressed="${scope === 'song'}">Bu şarkı</button>${s.artist ? `<button data-scope="art" aria-pressed="${scope === 'art'}">${esc(s.artist).slice(0, 18)}</button>` : ''}<button data-scope="def" aria-pressed="${scope === 'def'}">Bütün kasetler</button></div></div>
      <div class="btns"><button class="btn primary" id="skSave">Kaydet</button><button class="btn" id="skReset">Özelleştirmeyi kaldır</button></div>`;
    const pv = $('skPrev').firstElementChild; paint(pv, k);
    const t = pv.querySelector('.lt'), a = pv.querySelector('.la'); if (t) t.textContent = s.title; if (a) a.textContent = s.artist || '';
  }
  $('skinSheet').addEventListener('click', e => {
    const t = e.target, b = t.closest('[data-sk]');
    if (b) { ed.k[b.dataset.sk] = b.dataset.v; render(); return; }
    const sc = t.closest('[data-scope]'); if (sc) { ed.scope = sc.dataset.scope; render(); return; }
    if (t.closest('#skSave')) {
      const { s, k, scope } = ed;
      if (scope === 'def') { data.def = Object.assign({}, k); }
      else if (scope === 'art') { data.art[ak(s.artist)] = Object.assign({}, k); delete data.song[s.id]; }
      else data.song[s.id] = Object.assign({}, k);
      LS.set('gp-skin', data); last = ''; closeSheet('skinSheet'); UI.now(); toast('Kaset süslendi');
      return;
    }
    if (t.closest('#skReset')) {
      const { s, scope } = ed;
      if (scope === 'def') data.def = Object.assign({}, DEF); else if (scope === 'art') delete data.art[ak(s.artist)]; else delete data.song[s.id];
      LS.set('gp-skin', data); last = ''; closeSheet('skinSheet'); UI.now(); toast('Varsayılan kasete dönüldü');
    }
  });
  return { apply, open };
})();

/* Telefon yan çevrilince yeniden çiz */
(() => {
  const mq = matchMedia('(orientation:landscape) and (max-height:540px)');
  const re = () => requestAnimationFrame(() => { UI.now(); Wave.draw(); Wave.ui(); });
  mq.addEventListener ? mq.addEventListener('change', re) : mq.addListener(re);
  window.addEventListener('orientationchange', () => setTimeout(re, 300));
})();


/* ================= Her şarkıya özel ayar ================= */
const SongFx = (() => {
  const KEYS = ['rate', 'semi', 'formant', 'preOn', 'pre', 'eqOn', 'eq', 'eqPreset', 'rvbOn', 'rvbType', 'rvbMix', 'echoOn', 'echoTime', 'echoFb', 'echoMix', 'tapeOn', 'tapeWow', 'tapeHiss',
    'vinylOn', 'vinyl', 'radioOn', 'd8On', 'd8Speed', 'karaokeOn', 'karaoke', 'preset'];
  let on = LS.get('gp-songfx', true), t = 0, applying = false;
  const pick = () => { const o = {}; KEYS.forEach(k => { o[k] = Array.isArray(fx[k]) ? fx[k].slice() : fx[k]; }); return o; };
  const neutral = () => Object.assign({}, ...KEYS.map(k => ({ [k]: Array.isArray(FX_DEFAULT[k]) ? FX_DEFAULT[k].slice() : FX_DEFAULT[k] })), { eq: FREQS.map(() => 0), preset: 'orijinal' });
  // ayar değişince o an çalan şarkıya kaydet
  function changed() {
    if (!on || applying || !App.curId) return;
    clearTimeout(t); const id = App.curId, v = pick();
    pend = () => { pend = null; clearTimeout(t); const s = App.byId(id); if (!s) return; s.fx = v; DB.song(s); };
    t = setTimeout(() => pend && pend(), 800);
  }
  let pend = null;
  const plain = f => !f || (Math.abs((f.rate || 1) - 1) < 0.001 && !f.semi && !['rvbOn', 'echoOn', 'tapeOn', 'vinylOn', 'radioOn', 'd8On', 'karaokeOn', 'autoPitch'].some(k => f[k]) && !(f.preOn && f.pre) && !(f.eq || []).some(Boolean));
  const of = s => on ? Object.assign(neutral(), s.fx || {}) : {};
  // yedekten yalnızca ses ayarları: önce kimlik, sonra ad+sanatçı; şu an kendi ayarı olan şarkıya dokunmaz
  async function recover(rows) {
    const nm = x => norm(x.title) + '|' + norm(x.artist), A = new Map(), B = new Map(); let n = 0;
    for (const m of rows) if (!plain(m.fx)) { A.set(m.id, m.fx); if (!B.has(nm(m))) B.set(nm(m), m.fx); }
    for (const s of App.songs) { const f = A.get(s.id) || B.get(nm(s)); if (f && plain(s.fx)) { s.fx = JSON.parse(JSON.stringify(f)); await DB.song(s); n++; if (s.id === App.curId) load(s); } }
    return n;
  }
  // şarkı başlarken: kaydı varsa onu, yoksa orijinal sesi kur
  function load(s) {
    if (pend) pend();
    if (!on || !s) return;
    clearTimeout(t); applying = true;
    Engine.setFx(Object.assign(neutral(), s.fx || {}), true);
    applying = false;
    try { renderFx(); renderModes(); UI.now(); } catch (e) {}
  }
  async function forget(id) { const s = App.byId(id); if (!s) return; delete s.fx; await DB.song(s); if (id === App.curId) load(s); toast('Bu şarkının ayarları silindi, orijinal sese döndü'); }
  return { changed, load, forget, of, recover, get on() { return on; }, set(v) { on = v; LS.set('gp-songfx', v); } };
})();
Engine.on('fxset', () => SongFx.changed());


/* ================= Sıra (kuyruk) ================= */
const Q = (() => {
  let items = LS.get('gp-upnext', []);
  const save = () => { items = items.filter(id => App.byId(id)); LS.set('gp-upnext', items); UI.now(); if (!$('qSheet').hidden) render(); };
  function next() { while (items.length) { const id = items.shift(); if (App.byId(id)) { save(); return id; } } return null; }
  function render() {
    const s = App.byId(App.curId);
    const auto = []; if (s && !App.prefs.shuffle) { let id = App.curId; const seen = new Set(items); for (let k = 0; k < 6; k++) { const q = App.queue.filter(x => App.byId(x)); const i = q.indexOf(id); id = q[(i + 1) % q.length]; if (!id || id === App.curId || seen.has(id)) break; seen.add(id); auto.push(id); } }
    const row = (id, i, mine) => { const x = App.byId(id); return `<li class="row qrow">${thumb(Img.url(x), x.id)}<span class="m"><div class="t">${esc(x.title)}</div><div class="a"><span>${esc(x.artist || '')}</span></div></span>
      ${mine ? `<span class="rt qbtns"><button data-qmv="-1" data-i="${i}" ${i === 0 ? 'disabled' : ''} aria-label="Yukarı">▲</button><button data-qmv="1" data-i="${i}" ${i === items.length - 1 ? 'disabled' : ''} aria-label="Aşağı">▼</button><button data-qdel="${i}" aria-label="Çıkar">×</button></span>` : ''}</li>`; };
    $('qBody').innerHTML = `<h3>Sırada</h3>
      ${s ? `<p class="msg">Şimdi çalıyor: <strong>${esc(s.title)}</strong></p>` : ''}
      ${items.length ? `<ul class="rows">${items.map((id, i) => row(id, i, true)).join('')}</ul><button class="btn" id="qClear">Sırayı temizle</button>` : '<p class="msg">Sıran boş. Bir şarkının ••• menüsünden "Sonra çal" ya da "Sıraya ekle" de.</p>'}
      ${auto.length ? `<p class="msg" style="margin-top:6px">Sonra kendiliğinden:</p><ul class="rows dim">${auto.map(id => row(id, 0, false)).join('')}</ul>` : ''}`;
  }
  $('qSheet').addEventListener('click', e => {
    const t = e.target, mv = t.closest('[data-qmv]');
    if (mv) { const i = +mv.dataset.i, j = i + +mv.dataset.qmv; [items[i], items[j]] = [items[j], items[i]]; return save(); }
    const dl = t.closest('[data-qdel]'); if (dl) { items.splice(+dl.dataset.qdel, 1); return save(); }
    if (t.closest('#qClear')) { items = []; save(); }
  });
  $('upnext').addEventListener('click', () => { render(); openSheet('qSheet'); });
  function peek() { return items.find(id => App.byId(id)) || null; }
  return { peek,     next, get items() { return items; },
    playNext(id) { items = [id].concat(items.filter(x => x !== id)); save(); toast('Bu şarkıdan sonra çalacak'); },
    drop(id) { items = items.filter(x => x !== id); save(); },
    add(id) { items = items.filter(x => x !== id).concat(id); save(); toast('Sıraya eklendi (' + items.length + '. sırada)'); }
  };
})();

/* ================= Analog VU metre ================= */
const VU = (() => {
  const cv = $('vuC'), g = cv.getContext('2d');
  let nd = [0, 0], pk = [0, 0], pkT = [0, 0], last = 0, run = false;
  const TBL = [[-20, 0], [-10, 0.25], [-7, 0.38], [-5, 0.49], [-3, 0.62], [-2, 0.69], [-1, 0.77], [0, 0.85], [1, 0.91], [2, 0.96], [3, 1]];
  const pos = vu => { if (vu <= -20) return 0; if (vu >= 3) return 1; for (let i = 1; i < TBL.length; i++) if (vu <= TBL[i][0]) { const [a, pa] = TBL[i - 1], [b, pb] = TBL[i]; return pa + (pb - pa) * (vu - a) / (b - a); } return 1; };
  function face(x, y, w, h, d, v, peak, lbl) {
    // kadran
    const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#f7e6bf'); gr.addColorStop(1, '#e9cf98');
    g.fillStyle = '#1a1012'; g.beginPath(); g.roundRect ? g.roundRect(x - 3 * d, y - 3 * d, w + 6 * d, h + 6 * d, 8 * d) : g.rect(x, y, w, h); g.fill();
    g.fillStyle = gr; g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, 6 * d) : g.rect(x, y, w, h); g.fill();
    const glo = g.createRadialGradient(x + w / 2, y + h, 0, x + w / 2, y + h, h * 1.2); glo.addColorStop(0, 'rgba(255,190,90,.35)'); glo.addColorStop(1, 'rgba(255,190,90,0)'); g.fillStyle = glo; g.fillRect(x, y, w, h);
    const cx = x + w / 2, cy = y + h * 1.18, R = h * 0.98, A0 = -Math.PI / 2 - 0.82, A1 = -Math.PI / 2 + 0.82;
    const ang = p => A0 + (A1 - A0) * p;
    g.lineWidth = 1.4 * d; g.strokeStyle = '#3a2a20';
    g.beginPath(); g.arc(cx, cy, R * 0.8, ang(0), ang(0.85)); g.stroke();
    g.strokeStyle = '#c4161c'; g.lineWidth = 3 * d; g.beginPath(); g.arc(cx, cy, R * 0.8, ang(0.85), ang(1)); g.stroke();
    g.fillStyle = '#3a2a20'; g.font = `600 ${8 * d}px -apple-system, sans-serif`; g.textAlign = 'center';
    [[-20, '20'], [-10, '10'], [-7, '7'], [-5, '5'], [-3, '3'], [-1, '1'], [0, '0'], [1, ''], [3, '+3']].forEach(([vu, t]) => {
      const a = ang(pos(vu)), r1 = R * 0.8, r2 = R * 0.88;
      g.strokeStyle = vu >= 0 ? '#c4161c' : '#3a2a20'; g.lineWidth = 1.2 * d; g.beginPath(); g.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); g.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2); g.stroke();
      g.fillStyle = vu >= 0 ? '#c4161c' : '#3a2a20'; g.fillText(t, cx + Math.cos(a) * R * 0.97, cy + Math.sin(a) * R * 0.97 + 3 * d);
    });
    g.fillStyle = '#3a2a20'; g.font = `700 ${12 * d}px "GP Slab", serif`; g.fillText('VU', cx, y + h * 0.78);
    g.font = `600 ${7 * d}px -apple-system, sans-serif`; g.fillText(lbl, x + 10 * d, y + h - 6 * d);
    // ibre
    const a = ang(v);
    g.strokeStyle = '#111'; g.lineWidth = 1.6 * d; g.beginPath(); g.moveTo(cx + Math.cos(a) * R * 0.25, cy + Math.sin(a) * R * 0.25); g.lineTo(cx + Math.cos(a) * R * 0.93, cy + Math.sin(a) * R * 0.93); g.stroke();
    // tepe ışığı
    g.fillStyle = peak ? '#ff2a2a' : '#5a1a1a'; g.beginPath(); g.arc(x + w - 10 * d, y + 10 * d, 3.5 * d, 0, 7); g.fill();
    if (peak) { const pg = g.createRadialGradient(x + w - 10 * d, y + 10 * d, 0, x + w - 10 * d, y + 10 * d, 10 * d); pg.addColorStop(0, 'rgba(255,60,60,.6)'); pg.addColorStop(1, 'rgba(255,60,60,0)'); g.fillStyle = pg; g.fillRect(x + w - 20 * d, y, 20 * d, 20 * d); }
    g.textAlign = 'left';
  }
  function draw(t) {
    const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1), W = Math.round(r.width * d), H = Math.round(r.height * d);
    if (!W) return; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const dt = last ? Math.min(0.1, (t - last) / 1000) : 0.016; last = t;
    const L = Engine.levels();
    for (let c = 0; c < 2; c++) {
      let target = 0;
      if (L) { const db = 20 * Math.log10(L[c][0] + 1e-9), vu = db + 14; target = pos(vu); if (L[c][1] > 0.97) { pk[c] = 1; pkT[c] = t; } }
      nd[c] += (target - nd[c]) * (1 - Math.exp(-dt / 0.09));        // klasik VU ataleti (~300 ms)
      if (t - pkT[c] > 600) pk[c] = 0;
    }
    g.clearRect(0, 0, W, H);
    const gap = 12 * d, w = (W - gap) / 2, h = H - 6 * d;
    face(0 + 3 * d, 3 * d, w - 6 * d, h - 3 * d, d, nd[0], pk[0], 'L'); face(w + gap + 3 * d, 3 * d, w - 6 * d, h - 3 * d, d, nd[1], pk[1], 'R');
  }
  function loop(t) { if (!run) return; draw(t); requestAnimationFrame(loop); }
  function sync() {
    const vis = !$('vNow').hidden && cv.offsetParent !== null && !document.hidden;
    const want = vis && (Engine.playing || nd[0] > 0.01 || nd[1] > 0.01);
    if (want && !run) { run = true; last = 0; requestAnimationFrame(loop); } else if (!want && run) { run = false; }
    if (!run && vis) draw(performance.now());
  }
  setInterval(sync, 400);
  return { sync };
})();

/* ================= Kendi EQ ayarların ================= */
const MyEq = (() => {
  let list = LS.get('gp-eq-user', []);
  function render() {
    const box = $('eqPresets'); box.querySelectorAll('.ueq,.ueqadd').forEach(x => x.remove());
    box.insertAdjacentHTML('beforeend', list.map((p, i) => `<button class="chip ueq${fx.eqPreset === 'u' + i ? ' on' : ''}" data-ueq="${i}">${esc(p.n)}<i data-ueqdel="${i}" aria-label="Sil">×</i></button>`).join('') + `<button class="chip ueqadd" id="ueqAdd">+ Kaydet</button>`);
  }
  $('eqPresets').addEventListener('click', e => {
    const del = e.target.closest('[data-ueqdel]'); if (del) { e.stopPropagation(); const i = +del.dataset.ueqdel; if (!confirm(`"${list[i].n}" silinsin mi?`)) return; list.splice(i, 1); LS.set('gp-eq-user', list); render(); return; }
    const u = e.target.closest('[data-ueq]'); if (u) { e.stopPropagation(); const p = list[+u.dataset.ueq]; custom({ eq: p.g.slice(), eqPreset: 'u' + u.dataset.ueq, eqOn: true, pre: p.pre || 0, preOn: Math.abs(p.pre || 0) > 0.01 }); renderFx(); toast(p.n + ' açıldı'); return; }
    if (e.target.closest('#ueqAdd')) { e.stopPropagation(); const n = prompt('Bu ekolayzır ayarına bir isim ver', 'Benim EQ\'m ' + (list.length + 1)); if (!n || !n.trim()) return; list.push({ n: n.trim().slice(0, 20), g: fx.eq.slice(), pre: fx.preOn ? fx.pre : 0 }); LS.set('gp-eq-user', list); custom({ eqPreset: 'u' + (list.length - 1) }); render(); renderFx(); toast('Kaydedildi'); }
  }, true);
  return { render };
})();

/* ================= Kaset ve plak rafı ================= */
const Rack = (() => {
  let view = LS.get('gp-libview', 'liste');
  const groups = list => {
    const m = new Map();
    for (const s of list) { const k = s.album ? 'a:' + norm(s.album) + '|' + norm(s.artist) : 's:' + s.id; if (!m.has(k)) m.set(k, { key: k, title: s.album || s.title, artist: s.artist || '', songs: [] }); m.get(k).songs.push(s); }
    return [...m.values()].map(gp => Object.assign(gp, { jcard: (gp.songs.find(x => x.jcard) || {}).jcard || null, coverS: gp.songs.find(x => Img.url(x)) || null }));
  };
  const urls = new Map();
  const blobUrl = b => { if (!b) return null; if (!urls.has(b)) urls.set(b, URL.createObjectURL(b)); return urls.get(b); };
  let last = [];
  function render(list) {
    const ul = $('list'); ul.className = view === 'liste' ? 'rows' : 'rack ' + view;
    last = groups(list);
    ul.innerHTML = last.map((gp, i) => {
      const cov = gp.coverS ? Img.url(gp.coverS) : null, j = blobUrl(gp.jcard), on = gp.songs.some(x => x.id === App.curId) ? ' on' : '', n = gp.songs.length > 1 ? `<span class="rn">${gp.songs.length}</span>` : '';
      if (view === 'kaset') return `<li class="rk${on}" data-rk="${i}"><div class="case">${j ? `<img src="${esc(j)}" alt="">` : `<div class="jgen">${cov ? `<img src="${esc(cov)}" alt="">` : miniTape(gp.key)}<b>${esc(gp.title)}</b><span>${esc(gp.artist)}</span></div>`}<i class="spine">${esc(gp.artist ? gp.artist + ' · ' : '')}${esc(gp.title)}</i>${n}</div>
        <button class="rkm" data-rkm="${i}" aria-label="Kapak">${ICON.more}</button><div class="rt2">${esc(gp.title)}</div></li>`;
      return `<li class="rk${on}" data-rk="${i}"><div class="sleeve"><div class="disc"></div><div class="cov">${cov ? `<img src="${esc(cov)}" alt="">` : `<div class="lgen">${miniTape(gp.key)}<b>${esc(gp.title)}</b></div>`}</div>${n}</div>
        <button class="rkm" data-rkm="${i}" aria-label="Kapak">${ICON.more}</button><div class="rt2">${esc(gp.title)}</div><div class="ra">${esc(gp.artist)}</div></li>`;
    }).join('');
    document.querySelectorAll('#libView [data-lv]').forEach(b => b.setAttribute('aria-pressed', b.dataset.lv === view));
  }
  function pickImg(cb) { const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.onchange = () => inp.files[0] && cb(inp.files[0]); inp.click(); }
  async function setAll(gp, field, blob) { for (const s of gp.songs) { s[field] = blob; if (field === 'cover') { s.coverUrl = null; Img.drop(s.id); } s.updated = Date.now(); await DB.song(s); if (field === 'cover') Cloud.pushMeta(s, true); } UI.lib(); UI.now(); Media.meta(); }
  function open(gp) {
    if (gp.songs.length === 1) { Engine.unlock(); playSong(gp.songs[0].id); return; }
    const ids = gp.songs.map(s => s.id);
    menu([{ label: 'Hepsini çal (' + ids.length + ')', icon: ICON.play, run: () => { Engine.unlock(); playSong(ids[0], ids); } }]
      .concat(gp.songs.map(s => ({ label: s.title, icon: '', run: () => { Engine.unlock(); playSong(s.id, ids); } }))));
  }
  function coverMenu(gp) {
    const kaset = view === 'kaset';
    menu([
      { label: kaset ? 'Gerçek kaset kapağı koy' : 'Plak kapağı koy', icon: ICON.edit, run: () => pickImg(f => Crop.open(f, b => setAll(gp, kaset ? 'jcard' : 'cover', b).then(() => toast('Kapak kondu')), kaset ? 0.625 : 1, kaset ? 'Kaset kapağını ayarla' : 'Plak kapağını ayarla')) },
      ...(kaset && gp.jcard ? [{ label: 'Kaset kapağını kaldır', icon: ICON.trash, run: () => setAll(gp, 'jcard', null) }] : []),
      { label: 'Çal', icon: ICON.play, run: () => open(gp) }
    ]);
  }
  $('list').addEventListener('click', e => {
    if (view === 'liste') return;
    const m = e.target.closest('[data-rkm]'); if (m) { e.stopPropagation(); return coverMenu(last[+m.dataset.rkm]); }
    const r = e.target.closest('[data-rk]'); if (r) { e.stopPropagation(); open(last[+r.dataset.rk]); }
  }, true);
  $('libView').addEventListener('click', e => { const b = e.target.closest('[data-lv]'); if (!b) return; view = b.dataset.lv; LS.set('gp-libview', view); UI.lib(); });
  return { render, get view() { return view; } };
})();

/* ================= Oyunlar sekmesi: Bilardo + Okey (iframe sadece oyun açıkken yaşar: hafıza) ================= */
const GAMES = {
  bilardo: { file: 'bilardo.html', t: 'Bilardo', d: '8-Ball ve 9-Ball · 2D veya 3D · arkadaşınla online', img: 'bl-th-stg.webp' },
  kiraathane: { file: 'kiraathane.html', t: 'Kıraathane 3D', d: 'Stuttgart kıraathanesi · okey, bilardo, nargile, TV, plak · arkadaşlarınla online', img: 'kh-th.webp' },
  okey: { file: 'okey.html', t: 'Okey', d: 'Stuttgart kıraathanesi · gerçek saatle manzara · arkadaşlarınla online', img: 'ok-th.webp' },
  enstruman: { file: 'enstruman.html', t: 'Enstrümanlar', d: 'Gerçek kayıtlarla bağlama, kanun, ud, keman, ney, klarnet, darbuka · do re mi ya da makamla çal', img: 'ens-th.webp' }
};
const Pool = (() => {
  let fr = null, cur = null, killT = 0;
  const v = () => $('vPool');
  function chooser() {
    destroy();
    v().innerHTML = `<div class="games"><p class="eyebrow">oyun köşesi</p><h2 class="title">Oyunlar</h2>
      ${Object.entries(GAMES).map(([k, g]) => `<button class="gcard" data-game="${k}"><i style="background-image:url(${g.img})"></i><span><strong>${g.t}</strong><small>${g.d}</small></span></button>`).join('')}
      <p class="sub" style="margin-top:14px">Arkadaşınla oynamak için oyunda <b>Online</b>'a bas, oda kur ve linki gönder.</p></div>`;
  }
  function launch(id, oda) {
    const g = GAMES[id]; if (!g) return chooser();
    destroy(); cur = id;
    const box = v(); box.innerHTML = ''; box.classList.add('loading');
    fr = document.createElement('iframe'); fr.className = 'pframe'; fr.title = g.t; fr.setAttribute('allow', 'autoplay; fullscreen; clipboard-write; web-share');
    fr.style.opacity = 0;
    fr.onload = () => { box.classList.remove('loading'); if (fr) fr.style.opacity = 1; };
    fr.src = g.file + '?userName=' + encodeURIComponent(App.userName || '') + (oda ? '&oda=' + encodeURIComponent(oda) : '') + '&t=' + Date.now();
    box.append(fr);
    document.documentElement.classList.add('game-alive'); full();
  }
  function full() { const on = !!fr && App.view === 'pool'; document.documentElement.classList.toggle('game-full', on); if (!on) document.documentElement.classList.remove('game-nav'); }
  function destroy() {
    clearTimeout(killT);
    if (fr) { try { fr.src = 'about:blank'; } catch (e) {} fr.remove(); fr = null; }
    cur = null; const b = v(); if (b) b.classList.remove('loading');
    document.documentElement.classList.remove('game-alive', 'game-full', 'game-nav');
  }
  window.addEventListener('message', e => {
    if (!fr || e.source !== fr.contentWindow) return;
    const d = e.data;
    if (d === 'pool-exit' || d === 'game-exit') chooser();
    else if (d && d.type === 'gp-name' && d.name) App.setName(d.name, true);
    else if (d && d.type) GameBridge.msg(d);
  });
  $('vPool').addEventListener('click', e => { const b = e.target.closest('[data-game]'); if (b) launch(b.dataset.game); });
  function open() { clearTimeout(killT); if (!fr && !v().querySelector('.games')) chooser(); full(); }
  // sekmeden çıkınca oyun açık kalır (sağ üstteki düğmeyle geri dönülür); 15 dk dokunulmazsa hafızayı boşaltır
  function close() { clearTimeout(killT); full(); if (fr) killT = setTimeout(() => { if (App.view !== 'pool') { destroy(); v().innerHTML = ''; } }, 15 * 60000); }
  document.addEventListener('visibilitychange', () => { if (document.hidden && fr && App.view !== 'pool') { destroy(); v().innerHTML = ''; } });
  function invite() {
    const q = new URLSearchParams(location.search), g = q.get('oyun'), oda = q.get('oda');
    if (!g || !GAMES[g]) return false;
    try { history.replaceState(null, '', location.pathname); } catch (e) {}
    setView('pool'); launch(g, oda); return true;
  }
  function post(m) { try { if (fr && fr.contentWindow) fr.contentWindow.postMessage(m, '*'); } catch (e) {} }
  return { open, close, launch, invite, post, get frame() { return fr; }, get cur() { return cur; } };
})();
$('gameBack').onclick = () => setView('pool');
$('gameTog').onclick = () => document.documentElement.classList.toggle('game-nav');
/* Oyun ↔ müzik köprüsü: kıraathanedeki plak çalar uygulamanın çaları ile konuşur */
const GameBridge = (() => {
  let last = '', lastT = 0;
  function np() {
    const s = App.byId(App.curId); if (!s) return null;
    return { id: s.id, title: s.title || '', artist: s.artist || '', playing: !!Engine.playing && Engine.loadedId === s.id, pos: +(Engine.pos || 0).toFixed(2), dur: Engine.duration || s.duration || 0, cloud: !!(s.cloud && s.audioPath && Cloud.user) };
  }
  setInterval(() => {
    if (!Pool.frame) return;
    const n = np(), sig = n ? n.id + n.playing : '', now = Date.now();
    if (sig !== last || (n && n.playing && now - lastT > 4000)) { last = sig; lastT = now; Pool.post({ type: 'gp-np', np: n, at: now }); }
  }, 700);
  const rx = id => App.byId(id);
  async function msg(d) {
    if (d.type === 'gp-open') { const vw = ['now', 'lib', 'lists'].includes(d.view) ? d.view : 'now'; setView(vw); return; }
    if (d.type === 'gp-np?') { last = ''; return; }
    if (d.type === 'gp-url') {
      const s = rx(d.id); if (!s || !s.audioPath || !Cloud.user) return Pool.post({ type: 'gp-url', id: d.id, url: null });
      try { Pool.post({ type: 'gp-url', id: d.id, url: await Cloud.signedUrl(s.audioPath) }); } catch (e) { Pool.post({ type: 'gp-url', id: d.id, url: null }); }
      return;
    }
    if (d.type === 'gp-blob') {
      const s = rx(d.id); let b = s && s.blob;
      if (!b && s && s.audioPath && Cloud.user) try { const r = await fetch(await Cloud.signedUrl(s.audioPath)); if (r.ok) b = await r.blob(); } catch (e) {}
      Pool.post({ type: 'gp-blob', id: d.id, blob: b || null }); return;
    }
    if (d.type === 'gp-match') {
      const s = App.match({ title: d.title, artist: d.artist });
      if (!s) return Pool.post({ type: 'gp-match', ok: false, title: d.title });
      if (App.curId !== s.id || Engine.loadedId !== s.id) await playSong(s.id);
      if (d.pos && Math.abs((Engine.pos || 0) - d.pos) > 2.5) try { Engine.seek(d.pos); } catch (e) {}
      if (d.playing === false && Engine.playing) Engine.pause();
      Pool.post({ type: 'gp-match', ok: true, title: d.title }); return;
    }
    if (d.type === 'gp-pause') { if (Engine.playing) { Engine.pause(); UI.now(); } return; }
    if (d.type === 'gp-resume') { if (!Engine.playing && App.curId) { Engine.unlock(); toggle(); } return; }
    if (d.type === 'gp-seek' && Engine.loadedId) { try { Engine.seek(+d.pos || 0); } catch (e) {} }
  }
  return { msg };
})();
/* ================= Ekstralar: damar, kader kasetleri, istatistik, yedek, yolculuk ================= */
const X = (() => {
  const nrm = s => String(s || '').toLocaleLowerCase('tr').normalize('NFC');
  // ---- Damar ölçer: sanatçı + sözcük + o anki modlar
  const ART = { 'müslüm gürses': 10, 'ferdi tayfur': 9, 'bergen': 9, 'orhan gencebay': 8, 'hakkı bulut': 8, 'ümit besen': 8, 'gökhan güney': 8, 'azer bülbül': 8, 'cengiz kurtoğlu': 7,
    'kibariye': 7, 'ceylan': 7, 'selda bağcan': 6, 'ibrahim tatlıses': 6, 'i̇brahim tatlıses': 6, 'emrah': 7, 'küçük emrah': 7, 'mahsun kırmızıgül': 7, 'ebru gündeş': 6, 'zara': 6, 'sibel can': 5,
    'özcan deniz': 6, 'cengiz kurtoglu': 7, 'arif susam': 7, 'güllü': 6, 'ahmet kaya': 8, 'neşet ertaş': 8, 'kurtlar vadisi': 5 };
  const HEAVY = ['ölsün', 'ölüm', 'öldüm', 'dert', 'kader', 'yalan', 'zalim', 'kahır', 'yıkıl', 'ağla', 'gözyaş', 'yanarım', 'yandım', 'hasret', 'gurbet', 'acı', 'isyan', 'vefasız', 'terk', 'sevmeyen', 'bitti', 'unut', 'mahvol', 'yaralı', 'bırak', 'çile', 'sitem', 'hor gör', 'batsın', 'tanrı', 'allah', 'yazık', 'uyandım', 'kör', 'leyla'];
  const LIGHT = ['gül', 'bahar', 'mutlu', 'neşe', 'dans', 'oyna', 'halay', 'düğün', 'bayram', 'gel gel', 'yaz', 'sevgilim', 'canım'];
  function damar(s) {
    if (!s) return 0;
    const a = nrm(s.artist), t = nrm(s.title + ' ' + (s.album || ''));
    let v = 5;
    for (const k in ART) if (a.includes(k) || t.includes(k)) { v = ART[k]; break; }
    for (const w of HEAVY) if (t.includes(w)) v += 0.8;
    for (const w of LIGHT) if (t.includes(w)) v -= 0.8;
    return Math.max(1, Math.min(10, Math.round(v)));
  }
  function damarNow() {
    let v = damar(App.byId(App.curId)) || 5;
    if (fx.rate < 0.95) v += 1; if (fx.rvbOn) v += 0.5; if (fx.semi < -0.5) v += 0.5;
    const h = new Date().getHours(); if (h >= 0 && h < 5) v += 1;
    if (fx.karaokeOn) v -= 1;
    return Math.max(1, Math.min(10, Math.round(v)));
  }
  function damarToday() {
    const h = LS.get('gp-hist', []), st = new Date(); st.setHours(0, 0, 0, 0);
    const xs = h.filter(x => x.t >= st.getTime()).map(x => damar(App.byId(x.id))).filter(Boolean);
    if (!xs.length) return null;
    return Math.round(xs.reduce((a, b) => a + b, 0) / xs.length * 10) / 10;
  }
  const DSAY = ['', 'Bugün gönül hafif, kuş gibi.', 'Bugün gönül hafif, kuş gibi.', 'Hafif bir hüzün, çayın yanında.', 'Hafif bir hüzün, çayın yanında.', 'Orta karar damar, tadında.',
    'Damar kabarıyor, dikkat.', 'Damar kabarıyor, dikkat.', 'Ağır damar. Sigara yok, çay var.', 'Çok ağır damar. Kader bu, ne yapalım.', 'Müslüm Baba seviyesi. Kolların sağlam olsun.'];
  function nowUI() {
    const el = $('damar'); if (!el) return;
    const s = App.byId(App.curId); if (!s) { el.innerHTML = ''; return; }
    const v = damarNow(), td = damarToday();
    el.innerHTML = `<span class="dl">damar</span><span class="dbar">${Array.from({ length: 10 }, (_, i) => `<i class="${i < v ? 'on' : ''}${i >= 7 ? ' hot' : ''}"></i>`).join('')}</span><span class="dv">${v}/10</span>`
      + (td ? `<span class="dsay">${DSAY[Math.round(td)]} Bugün ortalama ${num(td, 1)}/10 damar gidiyorsun.</span>` : '');
  }

  // ---- Kader kasetleri (ruh haline göre otomatik liste)
  const MOODS = [
    { id: 'terk', n: 'Terk edildim', d: 'Giden gitti', w: ['terk', 'gitti', 'git', 'ayrıl', 'yalan', 'vefasız', 'unut', 'bırak', 'dön', 'sevmeyen', 'hor gör', 'zalim'] },
    { id: 'gurbet', n: 'Gurbetteyim', d: 'Stuttgart\'tan memlekete', w: ['gurbet', 'sıla', 'memleket', 'ana', 'anne', 'hasret', 'uzak', 'yol', 'özledim', 'almanya', 'tren', 'köy'] },
    { id: 'kus', n: 'Hayata küstüm', d: 'Dünya dönüyor, ben duruyorum', w: ['hayat', 'kader', 'dünya', 'ölüm', 'öl', 'yıkıl', 'kahır', 'isyan', 'çile', 'batsın', 'tanrı', 'yazık', 'mahvol'] },
    { id: 'umut', n: 'Yine de umut var', d: 'Yarın başka gün', w: ['umut', 'sev', 'gül', 'bahar', 'yarın', 'mutlu', 'aşk', 'gel', 'güneş', 'canım', 'sevgilim'] }
  ];
  function moodList(id) {
    const m = MOODS.find(x => x.id === id); if (!m) return [];
    const sc = App.songs.filter(s => s.blob || s.audioPath).map(s => {
      const t = nrm(s.title + ' ' + s.album), d = damar(s);
      let v = m.w.reduce((a, w) => a + (t.includes(w) ? 3 : 0), 0);
      if (id === 'umut') v += (10 - d) * 0.6; else v += d * 0.5;
      return { s, v: v + Math.random() * 1.5 };
    }).sort((a, b) => b.v - a.v);
    return sc.slice(0, Math.max(5, Math.min(25, Math.ceil(sc.length * 0.4)))).map(x => x.s.id);
  }
  const moodRow = () => App.songs.length ? `<div class="sechead" style="margin-top:6px"><h2>Kader kaseti</h2><span class="kicker">ruh haline göre</span></div>
    <div class="moods">${MOODS.map(m => `<button class="mood" data-mood="${m.id}"><b>${m.n}</b><span>${m.d}</span></button>`).join('')}</div>` : '';

  // ---- Günün sözü (Gönül Plak'ın kendi sözleri)
  const SOZ = ['Gönül bir kaset gibi; sararsın, sararsın, en güzel yerinde kopar.', 'Stuttgart\'ın yağmuru da gurbetçinin gözyaşı gibi; durmaz, sadece yavaşlar.', 'Her S-Bahn bir gün gelir, her sevgili değil.',
    'Çayın demi, derdin demi; ikisi de bekledikçe koyulaşır.', 'Kader dediğin bir plak: bir yüzü çalar, öbür yüzü beklenir.', 'Fernsehturm bile yalnız; o yüzden en yükseğe çıkmış.', 'Gece üçte çalan her şarkı biraz itiraftır.',
    'Gurbette kalbin iki saati olur; biri burada, biri orada işler.', 'Kırılan kalp de kaset gibi; kalemle sarılır, yine çalar.', 'Ağır damar ağır yük değil; paylaşınca hafifler.', 'Neckar akar, dert akmaz; bari şarkı aksın.',
    'Rötar yapan sadece tren değil, gönül de bazen geç kalır.', 'Bekle beni demek kolay, Hauptbahnhof\'ta beklemek zor.', 'Kimse bilmez ama her kasetin bir B yüzü vardır.', 'Sessizlik de bir şarkıdır; sadece sözleri içeride.',
    'Unutmak istediğini bir şarkıya koy; şarkı hatırlasın, sen değil.', 'Bugün de geçer; gün batımı bile Killesberg\'de bekletmez.', 'Arabesk ağlamak değil, ağlarken dik durmaktır.', 'Gönül kapısı itmekle değil, çalmakla açılır.',
    'Her durak bir veda, her kalkış bir umut.', 'Karanlık tünelde bile S-Bahn ışığını yakar.', 'Gözyaşı da yağmur gibi; toprağı yumuşatır.', 'Kalbinin sesini aç; kulaklık sadece müziği duyurur.', 'Derdin varsa çayı tazele, kaseti çevir.',
    'Yolun yarısı sabır, yarısı şarkı.', 'Ay dolunay olunca gönül de taşar.', 'Bir şarkı yetmez, bir ömür de.', 'Her gece biraz Müslüm, her sabah biraz umut.'];
  const sozToday = () => { const d = new Date(), k = d.getFullYear() * 400 + d.getMonth() * 32 + d.getDate(); return (window.gpT || (x => x))(SOZ[k % SOZ.length]); };
  function sozUI() { const el = $('soz'); if (el) el.innerHTML = `<span class="kicker">günün sözü</span><p>“${esc(sozToday())}”</p><button class="chipbtn" id="sozCard">Söz kartı yap</button>`; }

  // ---- Söz kartı (paylaşılabilir resim)
  async function card(text) {
    const s = App.byId(App.curId);
    const c = document.createElement('canvas'); c.width = 1080; c.height = 1920; const g = c.getContext('2d');
    g.fillStyle = '#130b0f'; g.fillRect(0, 0, 1080, 1920);
    const src = Scene.artUrl || 'icon-512.png';
    try {
      const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
      const h = 1920, w = img.naturalWidth * h / img.naturalHeight; g.drawImage(img, Math.min(0, (1080 - w) * 0.62), 0, w, h);
    } catch (e) {}
    const gr = g.createLinearGradient(0, 0, 0, 1920); gr.addColorStop(0, 'rgba(19,11,15,.55)'); gr.addColorStop(.45, 'rgba(19,11,15,.25)'); gr.addColorStop(1, 'rgba(19,11,15,.95)'); g.fillStyle = gr; g.fillRect(0, 0, 1080, 1920);
    await document.fonts.ready;
    g.fillStyle = '#ff3f6d'; g.shadowColor = 'rgba(255,63,109,.8)'; g.shadowBlur = 30; g.font = '96px "GP Logo", serif'; g.textAlign = 'center'; g.fillText('Gönül Plak', 540, 190); g.shadowBlur = 0;
    g.fillStyle = '#f5e7d0'; g.font = '600 74px "GP Hand", cursive';
    const words = text.split(/\s+/), lines = []; let ln = '';
    for (const w of words) { const t = ln ? ln + ' ' + w : w; if (g.measureText(t).width > 900 && ln) { lines.push(ln); ln = w; } else ln = t; }
    if (ln) lines.push(ln);
    const y0 = 1000 - lines.length * 46;
    lines.slice(0, 9).forEach((l, i) => g.fillText(i === 0 ? '“' + l : i === lines.length - 1 ? l + '”' : l, 540, y0 + i * 92));
    if (s) {
      g.fillStyle = '#efe1c4'; g.beginPath(); (g.roundRect ? g.roundRect(120, 1560, 840, 190, 18) : g.rect(120, 1560, 840, 190)); g.fill();
      g.fillStyle = '#ff3f6d'; g.fillRect(120, 1700, 840, 14); g.fillStyle = '#f4b13e'; g.fillRect(120, 1714, 840, 10);
      g.fillStyle = '#2b1b14'; g.textAlign = 'left'; g.font = '700 62px "GP Hand", cursive';
      let t = s.title; while (g.measureText(t).width > 780 && t.length > 3) t = t.slice(0, -2) + '…'; g.fillText(t, 150, 1630);
      g.fillStyle = '#6b4a3a'; g.font = '600 44px "GP Hand", cursive'; g.fillText(s.artist || '', 150, 1685);
    }
    g.textAlign = 'center'; g.fillStyle = '#b39a90'; g.font = '500 30px -apple-system, sans-serif'; g.fillText('Stuttgart · ' + new Date().toLocaleDateString('tr-TR'), 540, 1840);
    const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.9));
    const file = new File([blob], 'gonul-plak-soz.jpg', { type: 'image/jpeg' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }

  // ---- Akıllı etiketleme
  const JUNK = /\s*[\(\[\{][^\)\]\}]*(official|video|klip|lyric|lyrics|sözleri|söz|hd|hq|4k|audio|music|remaster|kaliteli|full|orijinal|original|plak kayd|yüksek kalite|mp3)[^\)\]\}]*[\)\]\}]/gi;
  const KNOWN = Object.keys(ART);
  function guess(s) {
    let t = String(s.title || '').normalize('NFC'), a = String(s.artist || '').normalize('NFC').trim();
    t = t.replace(/\.(mp3|m4a|wav|flac|aac)$/i, '').replace(/_/g, ' ').replace(JUNK, '').replace(/\s+(official|video|klip|lyrics|hd)$/i, '').replace(/\s{2,}/g, ' ').trim();
    if (/^(bilinmeyen|unknown|various|<unknown>)/i.test(a)) a = '';
    const parts = t.split(/\s+[-–—|]\s+/);
    if (parts.length >= 2) {
      let [x, ...rest] = parts; let y = rest.join(' - ');
      const kx = KNOWN.some(k => nrm(x).includes(k)), ky = KNOWN.some(k => nrm(y).includes(k));
      if (ky && !kx) [x, y] = [y, x];
      if (!a || kx) { a = x; t = y; }
      else if (nrm(x) === nrm(a)) t = y;
      else if (nrm(y) === nrm(a)) t = x;
    }
    const tc = w => w.replace(/(^|\s)(\S)(\S*)/g, (m, sp, f, r) => sp + f.toLocaleUpperCase('tr') + (r === r.toLocaleUpperCase('tr') && r.length > 2 ? r.toLocaleLowerCase('tr') : r));
    if (t === t.toLocaleUpperCase('tr') && t.length > 3) t = tc(t.toLocaleLowerCase('tr'));
    if (a === a.toLocaleUpperCase('tr') && a.length > 3) a = tc(a.toLocaleLowerCase('tr'));
    const bad = /telegram|cloud|document|^audio|^track\s*\d|^\d+$|^[a-f0-9-]{16,}$/i.test(t);
    return { title: t || s.title, artist: a, bad };
  }
  async function itunes(title, artist) {
    try {
      const q = encodeURIComponent((artist + ' ' + title).trim());
      const r = await fetch(`https://itunes.apple.com/search?term=${q}&entity=song&limit=3&country=TR`); if (!r.ok) return null;
      const j = await r.json(); const x = (j.results || []).find(x => !artist || nrm(x.artistName).includes(nrm(artist).split(' ')[0])) || null;
      return x ? { cover: x.artworkUrl100 && x.artworkUrl100.replace('100x100', '600x600'), album: x.collectionName, year: (x.releaseDate || '').slice(0, 4) } : null;
    } catch (e) { return null; }
  }
  async function aiFix(items) {
    if (!AI.key || !items.length) return {};
    try {
      const r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': AI.key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
        body: JSON.stringify({ model: 'claude-haiku-5-5', max_tokens: 2000, messages: [{ role: 'user', content: 'Bunlar Türkçe arabesk/türkü şarkı dosyalarının bozuk etiketleri. Her biri için doğru şarkı adını ve sanatçıyı tahmin et. Emin değilsen boş bırak. Sadece JSON dizi döndür: [{"i":0,"title":"","artist":""}]\n' + items.map((x, i) => `${i}: ${x.title} | ${x.artist}`).join('\n') }] }) });
      if (!r.ok) return {};
      const j = await r.json(); const txt = (j.content || []).map(c => c.text || '').join(''); const arr = JSON.parse(txt.slice(txt.indexOf('['), txt.lastIndexOf(']') + 1));
      const out = {}; for (const o of arr) if (o && o.title) out[o.i] = o; return out;
    } catch (e) { return {}; }
  }
  let tidyRows = [];
  async function tidyOpen() {
    openSheet('xSheet');
    const body = $('xBody'); body.innerHTML = '<h3>Akıllı etiketleme</h3><p class="msg">Bozuk isimler ayıklanıyor…</p>';
    tidyRows = [];
    for (const s of App.songs) {
      const gss = guess(s);
      const need = gss.title !== s.title || (gss.artist || '') !== (s.artist || '') || !s.cover;
      if (need || gss.bad) tidyRows.push({ s, title: gss.title, artist: gss.artist, bad: gss.bad, cover: null, ok: !gss.bad });
    }
    const aiNeed = tidyRows.filter(r => r.bad || !r.artist);
    if (aiNeed.length && AI.key) { body.querySelector('.msg').textContent = 'Gönül Dostu isimlere bakıyor…'; const m = await aiFix(aiNeed.slice(0, 60)); aiNeed.slice(0, 60).forEach((r, i) => { if (m[i]) { r.title = m[i].title || r.title; r.artist = m[i].artist || r.artist; r.bad = false; r.ok = true; r.ai = true; } }); }
    let n = 0;
    for (const r of tidyRows) { if (r.s.cover || r.bad) continue; body.querySelector('.msg').textContent = `Kapaklar aranıyor… ${++n}`; const it = await itunes(r.title, r.artist); if (it) { r.cover = it.cover; if (!r.s.album && it.album) r.album = it.album; if (!r.s.year && it.year) r.year = it.year; } }
    tidyRows = tidyRows.filter(r => r.title !== r.s.title || (r.artist || '') !== (r.s.artist || '') || r.cover || r.bad);
    tidyRender();
  }
  function tidyRender() {
    const body = $('xBody');
    if (!tidyRows.length) { body.innerHTML = '<h3>Akıllı etiketleme</h3><p class="msg">Arşivin tertemiz, düzeltilecek bir şey bulamadım.</p><button class="btn" data-xclose>Tamam</button>'; return; }
    body.innerHTML = `<h3>Akıllı etiketleme</h3><p class="msg">${tidyRows.length} şarkı için öneri var. İstemediklerinin işaretini kaldır.${AI.key ? '' : ' Gönül Dostu anahtarı eklersen anlaşılmayan isimleri de tahmin eder.'}</p>
      <ul class="rows tidy">${tidyRows.map((r, i) => `<li class="row"><button class="sw" role="switch" aria-checked="${r.ok}" data-tidy="${i}" aria-label="Uygula"></button>
        <span class="m"><div class="t">${esc(r.title)}${r.ai ? ' <span class="aitag">yz</span>' : ''}</div><div class="a"><span>${esc(r.artist || '—')}${r.cover ? ' · kapak bulundu' : ''}</span></div>
        <div class="was">${r.bad && !r.ai ? 'anlaşılmadı, elle düzelt' : 'eski: ' + esc(r.s.title) + (r.s.artist ? ' · ' + esc(r.s.artist) : '')}</div></span>
        ${r.cover ? `<img class="tc" src="${esc(r.cover)}" alt="">` : ''}</li>`).join('')}</ul>
      <div class="btns"><button class="btn primary" id="tidyGo">Uygula</button><button class="btn" data-xclose>Vazgeç</button></div>`;
  }
  async function tidyApply() {
    const go = tidyRows.filter(r => r.ok && !(r.bad && !r.ai)); let n = 0;
    $('tidyGo').disabled = true; $('tidyGo').textContent = 'Uygulanıyor…';
    for (const r of go) {
      const s = r.s; s.title = r.title; s.artist = r.artist || s.artist; if (r.album) s.album = r.album; if (r.year) s.year = r.year;
      let cov = false;
      if (r.cover) { const b = await Img.fromUrl(r.cover); if (b) { s.cover = b; s.coverUrl = r.cover; Img.drop(s.id); cov = true; } }
      s.updated = Date.now(); await DB.song(s); Cloud.pushMeta(s, cov); n++;
    }
    closeSheet('xSheet'); UI.lib(); UI.lists(); UI.now(); Media.meta(); toast(n + ' şarkı düzeltildi');
  }

  // ---- Arşiv yedeği (tek .tar dosyası; iCloud Drive'a "Dosyalara kaydet")
  function tarHeader(name, size) {
    const h = new Uint8Array(512), w = (o, s, l) => { for (let i = 0; i < Math.min(s.length, l); i++) h[o + i] = s.charCodeAt(i) & 255; };
    w(0, name, 100); w(100, '0000644\0', 8); w(108, '0000000\0', 8); w(116, '0000000\0', 8);
    w(124, size.toString(8).padStart(11, '0') + '\0', 12); w(136, Math.floor(Date.now() / 1000).toString(8).padStart(11, '0') + '\0', 12);
    w(148, '        ', 8); h[156] = 48; w(257, 'ustar\0', 6); w(263, '00', 2);
    let sum = 0; for (let i = 0; i < 512; i++) sum += h[i]; w(148, sum.toString(8).padStart(6, '0') + '\0 ', 8);
    return h;
  }
  const ext = b => ({ 'audio/mpeg': 'mp3', 'audio/mp4': 'm4a', 'audio/x-m4a': 'm4a', 'audio/aac': 'aac', 'audio/wav': 'wav', 'audio/x-wav': 'wav', 'audio/flac': 'flac', 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' })[b.type] || 'bin';
  // Büyük tek dosyayı iPhone paylaşamıyor (menü hiç açılmadan iptal ediyor): tam yedek ~350 MB'lık parçalara bölünür,
  // her parça kendi başına geçerli bir yedektir; geri yüklerken hepsi birden seçilir.
  const PART = 350 * 1048576;
  function packTar(meta, songs, withAudio) {
    const parts = [], m0 = Object.assign({}, meta, { songs: [] });
    const add = (name, blob) => { parts.push(tarHeader(name, blob.size), blob); const pad = (512 - blob.size % 512) % 512; if (pad) parts.push(new Uint8Array(pad)); };
    for (const s of songs) {
      const m = {}; for (const k in s) if (k !== 'blob' && k !== 'cover' && k !== 'jcard' && k[0] !== '_') m[k] = s[k];
      if (withAudio && s.blob) { m.file = 'a/' + s.id + '.' + ext(s.blob); m.type = s.blob.type; add(m.file, s.blob); }
      if (s.cover) { m.coverFile = 'c/' + s.id + '.' + ext(s.cover); m.coverType = s.cover.type; add(m.coverFile, s.cover); }
      m0.songs.push(m);
    }
    const mb = new Blob([JSON.stringify(m0)], { type: 'application/json' });
    parts.unshift(tarHeader('gonulplak.json', mb.size), mb, new Uint8Array((512 - mb.size % 512) % 512));
    parts.push(new Uint8Array(1024));
    return parts;
  }
  const fmtSize = n => n >= 1073741824 ? (n / 1073741824).toFixed(1).replace('.', ',') + ' GB' : Math.max(1, Math.round(n / 1048576)) + ' MB';
  async function shareFile(file) {
    const t0 = Date.now();
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: 'Gönül Plak yedeği' }); return 'ok'; }
      catch (e) { Engine.log('yedek paylaşımı: ' + e.name + ' ' + e.message + ' (' + fmtSize(file.size) + ', ' + (Date.now() - t0) + ' ms)'); if (e.name === 'AbortError' && Date.now() - t0 > 1500) return 'cancel'; return 'fail'; }
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    return 'ok';
  }
  async function backup(withAudio) {
    const meta = { app: 'gonulplak', v: VERSION, at: Date.now(), lists: App.lists, fx: Object.assign({}, fx), prefs: App.prefs, hist: LS.get('gp-hist', []), mem: AI.mem, places: LS.get('gp-places', []) };
    const d = new Date(), day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    // şarkıları parçalara dağıt
    const groups = [[]]; let cur = 0;
    for (const s of App.songs) {
      const sz = (withAudio && s.blob ? s.blob.size : 0) + (s.cover ? s.cover.size : 0);
      if (cur > 0 && cur + sz > PART) { groups.push([]); cur = 0; }
      groups[groups.length - 1].push(s); cur += sz;
    }
    const files = groups.map((g, i) => new File(packTar(meta, g, withAudio), `GonulPlak-yedek-${day}${groups.length > 1 ? '-' + (i + 1) + 'von' + groups.length : ''}.tar`, { type: 'application/x-tar' }));
    const total = files.reduce((a, f) => a + f.size, 0);
    if (files.length === 1) {
      const r = await shareFile(files[0]);
      if (r === 'ok') toast('Yedek hazır (' + fmtSize(total) + '). "Auf meinem iPhone"a kaydet.', 5000);
      else if (r === 'fail') toast('iPhone yedeği paylaşamadı, tekrar dene', 5000);
      return;
    }
    // birden çok parça: her biri ayrı dokunuşla kaydedilir (iPhone her paylaşım için dokunuş ister)
    document.getElementById('bkParts')?.remove();
    const ov = document.createElement('div'); ov.id = 'bkParts';
    ov.style.cssText = 'position:fixed;inset:0;z-index:9999;background:#000b;display:flex;align-items:center;justify-content:center;padding:20px;font:15px/1.4 -apple-system,system-ui,sans-serif;color:#f5e7d0';
    const done = new Set();
    const draw = () => {
      ov.innerHTML = `<div style="width:min(100%,420px);max-height:85vh;overflow:auto;background:#1e1217;border:1px solid #ff3f6d;border-radius:18px;padding:18px">
        <div style="font-size:19px;font-weight:700;margin-bottom:4px">Tam yedek · ${files.length} parça</div>
        <div style="opacity:.75;margin-bottom:6px">${App.songs.length} şarkı · toplam ${fmtSize(total)}. iPhone tek seferde bu kadar büyük dosya paylaşamıyor, o yüzden parçalara böldüm. Her parçayı sırayla kaydet, hepsini aynı klasöre: <b>Auf meinem iPhone</b>.</div>
        <div style="height:8px;border-radius:4px;background:#ffffff22;margin:12px 0 14px;overflow:hidden"><div style="height:100%;width:${Math.round(done.size / files.length * 100)}%;background:#ff3f6d"></div></div>
        <div style="margin-bottom:12px"><b>%${Math.round(done.size / files.length * 100)}</b> · ${done.size}/${files.length} parça kaydedildi</div>
        ${files.map((f, i) => `<button data-bkp="${i}" style="display:flex;justify-content:space-between;align-items:center;width:100%;margin:0 0 8px;padding:12px 14px;border-radius:12px;border:1px solid ${done.has(i) ? '#4caf50' : '#ffffff33'};background:${done.has(i) ? '#4caf5022' : '#ffffff10'};color:inherit;font:inherit;text-align:left">
          <span>${done.has(i) ? '✓ ' : ''}Parça ${i + 1} <span style="opacity:.6">· ${groups[i].length} şarkı</span></span><span style="opacity:.75">${fmtSize(f.size)}</span></button>`).join('')}
        <button data-bkx style="width:100%;margin-top:6px;padding:12px;border-radius:12px;border:0;background:${done.size === files.length ? '#ff3f6d' : '#ffffff18'};color:#fff;font:inherit;font-weight:600">${done.size === files.length ? 'Bitti' : 'Kapat'}</button></div>`;
    };
    ov.addEventListener('click', async e => {
      if (e.target.closest('[data-bkx]')) { ov.remove(); return; }
      const b = e.target.closest('[data-bkp]'); if (!b) return;
      const i = +b.dataset.bkp; b.style.opacity = '.5'; b.querySelector('span').textContent = 'Parça ' + (i + 1) + ' hazırlanıyor…';
      const r = await shareFile(files[i]);
      if (r === 'ok') done.add(i); else if (r === 'fail') toast('Parça ' + (i + 1) + ' paylaşılamadı, tekrar bas', 5000);
      draw();
    });
    draw(); document.body.appendChild(ov);
  }
  async function restore(file) {
    const files = new Map(); let off = 0;
    while (off + 512 <= file.size) {
      const h = new Uint8Array(await file.slice(off, off + 512).arrayBuffer()); if (!h[0]) break;
      const name = new TextDecoder().decode(h.slice(0, 100)).replace(/\0.*$/s, ''), size = parseInt(new TextDecoder().decode(h.slice(124, 136)).replace(/\0.*$/s, '').trim() || '0', 8);
      files.set(name, file.slice(off + 512, off + 512 + size)); off += 512 + Math.ceil(size / 512) * 512;
    }
    const mf = files.get('gonulplak.json'); if (!mf) throw new Error('Bu bir Gönül Plak yedeği değil');
    const meta = JSON.parse(await mf.text()); let n = 0;
    for (const m of meta.songs) {
      let s = App.byId(m.id);
      const blob = m.file && files.get(m.file) ? new Blob([await files.get(m.file).arrayBuffer()], { type: m.type || 'audio/mpeg' }) : null;
      const cover = m.coverFile && files.get(m.coverFile) ? new Blob([await files.get(m.coverFile).arrayBuffer()], { type: m.coverType || 'image/jpeg' }) : null;
      if (!s) { if (!blob && !m.audioPath) continue; s = Object.assign({}, m); delete s.file; delete s.type; delete s.coverFile; delete s.coverType; s.blob = blob; s.cover = cover; App.songs.push(s); n++; }
      else { if (!s.blob && blob) s.blob = blob; if (!s.cover && cover) s.cover = cover; }
      await DB.song(s);
    }
    for (const L of meta.lists || []) if (!App.lists.some(x => x.id === L.id)) { App.lists.push(L); await DB.put('lists', L); }
    if (meta.hist && !LS.get('gp-hist', []).length) LS.set('gp-hist', meta.hist);
    if (meta.places && !LS.get('gp-places', []).length) LS.set('gp-places', meta.places);
    const k = await SongFx.recover(meta.songs); if (k) setTimeout(() => toast(k + ' şarkının ses ayarları geri geldi'), n ? 5200 : 300);
    App.sortSongs(); UI.lib(); UI.lists(); return n;
  }

  // ---- Liste paylaşma (link)
  const b64u = s => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const unb64u = s => decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))));
  async function shareList(L) {
    const data = { n: L.name, t: L.tracks.slice(0, 150).map(t => [t.title, t.artist || '', t.spId || ''].map(x => String(x).slice(0, 80))) };
    const url = location.origin + location.pathname + '#liste=' + b64u(JSON.stringify(data));
    try { if (navigator.share) { await navigator.share({ title: L.name + ' · Gönül Plak', text: `"${L.name}" listem, ${data.t.length} şarkı`, url }); return; } } catch (e) { if (e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(url); toast('Link kopyalandı'); } catch (e) { prompt('Linki kopyala', url); }
  }
  async function importShared() {
    const m = location.hash.match(/^#liste=(.+)$/); if (!m) return;
    history.replaceState(null, '', location.pathname + location.search);
    try {
      const d = JSON.parse(unb64u(m[1]));
      const L = { id: 'sh-' + Date.now().toString(36), name: d.n || 'Paylaşılan liste', source: 'shared', tracks: (d.t || []).map(([title, artist, spId]) => ({ title, artist, spId: spId || null })), added: Date.now() };
      App.lists.push(L); await DB.put('lists', L); App.openList = L.id; setView('lists');
      toast(`"${L.name}" listesi eklendi`);
    } catch (e) { toast('Paylaşılan liste açılamadı'); }
  }

  // ---- İstatistik ve Wrapped
  function stats(days) {
    const h = LS.get('gp-hist', []), from = days ? Date.now() - days * 864e5 : new Date(new Date().getFullYear(), 0, 1).getTime();
    const xs = h.filter(x => x.t >= from);
    const cnt = key => { const m = new Map(); xs.forEach(x => { const k = key(x); if (k) m.set(k, (m.get(k) || 0) + 1); }); return [...m.entries()].sort((a, b) => b[1] - a[1]); };
    let sec = 0; xs.forEach(x => { const s = App.byId(x.id); sec += s && s.duration ? Math.min(s.duration, 600) : 210; });
    const night = xs.filter(x => { const hh = new Date(x.t).getHours(); return hh < 5; }).length;
    const lines = cnt(x => x.j);
    const dm = xs.map(x => damar(App.byId(x.id))).filter(Boolean);
    return { n: xs.length, hours: sec / 3600, art: cnt(x => (App.byId(x.id) || {}).artist).slice(0, 5), songs: cnt(x => { const s = App.byId(x.id); return s ? s.title + (s.artist ? ' · ' + s.artist : '') : null; }).slice(0, 5),
      night, line: lines[0], damar: dm.length ? dm.reduce((a, b) => a + b, 0) / dm.length : 0, modes: cnt(x => x.m && x.m !== 'orijinal' && x.m !== 'custom' ? (PRESETS.find(p => p.id === x.m) || {}).n : null).slice(0, 2) };
  }
  function statsHTML() {
    const s = stats(30), y = stats(0);
    if (!y.n) return '<p class="msg">Dinledikçe burada senin arabesk karnen çıkacak.</p>';
    return `<div class="stat3"><div><b>${y.n}</b><span>şarkı bu yıl</span></div><div><b>${num(y.hours, y.hours < 10 ? 1 : 0)}</b><span>saat damar</span></div><div><b>${num(y.damar, 1)}</b><span>ortalama damar</span></div></div>
      ${s.art.length ? `<p class="msg"><strong>Son 30 gün en çok:</strong> ${s.art.map(([a, n]) => esc(a) + ' (' + n + ')').join(', ')}</p>` : ''}
      ${s.songs.length ? `<p class="msg"><strong>Şarkı:</strong> ${esc(s.songs[0][0])} (${s.songs[0][1]} kez)</p>` : ''}
      ${y.night ? `<p class="msg">Gece 00:00 ile 05:00 arası ${y.night} şarkı. Uykusuz gönül.</p>` : ''}
      ${y.line ? `<p class="msg">En çok <strong>${esc(y.line[0])}</strong> yolculuğunda dinledin (${y.line[1]} şarkı).</p>` : ''}
      <button class="btn" id="wrapBtn">Arabesk Wrapped kartı</button>`;
  }
  async function wrapped() {
    const y = stats(0), c = document.createElement('canvas'); c.width = 1080; c.height = 1920; const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 0, 1920); gr.addColorStop(0, '#3b0f22'); gr.addColorStop(.6, '#130b0f'); gr.addColorStop(1, '#3a2210'); g.fillStyle = gr; g.fillRect(0, 0, 1080, 1920);
    await document.fonts.ready; g.textAlign = 'center';
    g.fillStyle = '#ff3f6d'; g.shadowColor = 'rgba(255,63,109,.8)'; g.shadowBlur = 30; g.font = '100px "GP Logo", serif'; g.fillText('Gönül Plak', 540, 200); g.shadowBlur = 0;
    g.fillStyle = '#f4b13e'; g.font = '600 70px "GP Hand", cursive'; g.fillText(new Date().getFullYear() + ' Arabesk Wrapped', 540, 300);
    const big = (v, l, yy) => { g.fillStyle = '#f5e7d0'; g.font = '150px "GP Slab", serif'; g.fillText(v, 540, yy); g.fillStyle = '#b39a90'; g.font = '500 44px -apple-system, sans-serif'; g.fillText(l, 540, yy + 64); };
    big(num(y.hours, 0), 'saat damar', 560); big(String(y.n), 'şarkı', 820); big(num(y.damar, 1) + '/10', 'ortalama damar', 1080);
    g.font = '600 56px "GP Hand", cursive'; g.fillStyle = '#f5e7d0';
    if (y.art[0]) g.fillText('Gönlün: ' + y.art[0][0], 540, 1300);
    if (y.songs[0]) { let t = y.songs[0][0]; g.font = '600 46px "GP Hand", cursive'; while (g.measureText(t).width > 940) t = t.slice(0, -2) + '…'; g.fillText('Yılın şarkısı: ' + t, 540, 1390); }
    if (y.line) { g.font = '600 50px "GP Hand", cursive'; g.fillText('En çok ' + y.line[0] + "'te ağladın", 540, 1490); }
    if (y.night) { g.font = '500 40px -apple-system, sans-serif'; g.fillStyle = '#b39a90'; g.fillText(y.night + ' şarkı gece yarısından sonra', 540, 1580); }
    g.fillStyle = '#b39a90'; g.font = '500 30px -apple-system, sans-serif'; g.fillText('Stuttgart', 540, 1840);
    const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.9)), file = new File([blob], 'arabesk-wrapped.jpg', { type: 'image/jpeg' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
  }

  // ---- Gece 3 modu + hava (dakikada bir)
  function env() {
    const h = new Date().getHours(), night = !!fx.nightOn && h >= 2 && h < 5;
    const k = Scene.wxKind, rain = k === 'rain' ? 1 : k === 'storm' ? 1.3 : 0;
    const ch = night !== !!fx._night || rain !== (fx._rain || 0);
    fx._night = night; fx._rain = rain;
    document.documentElement.classList.toggle('night3', night);
    if (ch) Engine.refresh();
  }
  const aiHint = () => fx._night ? ' Saat gece 2\'yi geçti (Gece 3 modu): daha derin, daha yavaş, daha içten konuş; kısa ama dokunaklı ol.' : '';

  // ---- Benim yerlerim (uygulama açıkken konuma göre şarkı)
  let places = LS.get('gp-places', []), watch = null, placed = LS.get('gp-placed', {}), placeAuto = LS.get('gp-places-auto', false);
  const dist = (a, b) => { const R = 6371e3, t = Math.PI / 180, dl = (b[0] - a[0]) * t, dn = (b[1] - a[1]) * t; const x = Math.sin(dl / 2) ** 2 + Math.cos(a[0] * t) * Math.cos(b[0] * t) * Math.sin(dn / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); };
  function placesWatch() {
    if (watch !== null || !places.length || !placeAuto || !navigator.geolocation) return;
    watch = navigator.geolocation.watchPosition(p => {
      const me = [p.coords.latitude, p.coords.longitude];
      for (const pl of places) {
        if (dist(me, pl.c) > (pl.r || 250)) { if (placed[pl.id]) { delete placed[pl.id]; LS.set('gp-placed', placed); } continue; }
        if (placed[pl.id]) continue; placed[pl.id] = Date.now(); LS.set('gp-placed', placed);
        const s = App.byId(pl.song);
        if (s) { toast(`${pl.n}'e hoş geldin. ${s.title} çalıyor.`); Engine.unlock(); playSong(s.id); }
      }
    }, () => {}, { enableHighAccuracy: false, maximumAge: 60000, timeout: 30000 });
  }
  function placesHTML() {
    return `${places.length ? `<ul class="memlist">${places.map((p, i) => `<li><span><strong>${esc(p.n)}</strong> · ${esc((App.byId(p.song) || {}).title || 'şarkı silinmiş')}</span><button class="more" data-xplacedel="${i}" aria-label="Sil">×</button></li>`).join('')}</ul>` : '<span class="sub">Henüz yer yok.</span>'}
      ${places.length ? `<div class="toggle"><div class="tl"><span>Yere gelince kendiliğinden çal</span><span class="sub">Açıksa uygulama her açılışta konumuna bakar. iPhone sormasın istersen: Ayarlar › Uygulamalar › Safari › Konum › İzin Ver</span></div><button class="sw" data-xplaceauto role="switch" aria-checked="${placeAuto}" aria-label="Yere göre çal"></button></div>` : ''}
      <button class="btn" id="placeAdd">Burayı ekle (şu an çalan şarkıyla)</button>
      <span class="sub">Uygulama açıkken o yere gelince şarkın kendiliğinden başlar. iPhone, web uygulamalarına kapalıyken konum vermez.</span>`;
  }
  function placeAdd() {
    const s = App.byId(App.curId); if (!s) return toast('Önce bu yerde çalmasını istediğin şarkıyı başlat');
    if (!navigator.geolocation) return toast('Konum desteklenmiyor');
    navigator.geolocation.getCurrentPosition(p => {
      const n = prompt('Bu yerin adı (ör. Killesberg, Karlshöhe)'); if (!n) return;
      places.push({ id: Date.now().toString(36), n: n.trim(), c: [p.coords.latitude, p.coords.longitude], r: 250, song: s.id }); LS.set('gp-places', places);
      placed[places[places.length - 1].id] = Date.now(); LS.set('gp-placed', placed);
      placeAuto = true; LS.set('gp-places-auto', true); UI.account(); placesWatch(); toast(n + ' eklendi');
    }, () => toast('Konum izni verilmedi. Ayarlar > Gizlilik > Konum Servisleri > Safari Web Siteleri'), { timeout: 15000 });
  }

  // ---- VfB maç günü (OpenLigaDB, ücretsiz)
  // ---- VfB: maç günü + canlı skor tabelası
  // Birinci kaynak ESPN skor servisi (saniyelik güncel, dakika ve goller dahil). Ulaşılamazsa OpenLigaDB (gönüllüler girdiği için gecikebilir).
  let vfb = null, vfbT = 0, vfbGoals = -1;
  const isVfbName = n => /stuttgart/i.test(n || '');
  const shortN = n => { n = String(n || '').replace(/^(VfB|FC|SC|SV|TSG|1\. FC|1\. FSV|Borussia|Bayer|RB|VfL|Eintracht|SpVgg|Hertha|Union|Werder|Hamburger|FSV)\s+/i, '').replace(/\s*(04|05|1846|1899|1900|1910|09)$/, ''); return n.length > 12 ? n.slice(0, 11) + '.' : n; };
  const ymd = d => `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  async function fromEspn() {
    const leagues = ['ger.1', 'ger.dfb_pokal', 'uefa.champions', 'uefa.europa', 'uefa.europa.conf'];
    for (const lg of leagues) {
      try {
        const r = await fetch(`https://site.api.espn.com/apis/site/v2/sports/soccer/${lg}/scoreboard?dates=${ymd(new Date())}`, { cache: 'no-store' }); if (!r.ok) continue;
        const j = await r.json();
        const ev = (j.events || []).find(e => ((e.competitions || [])[0] || {}).competitors && e.competitions[0].competitors.some(c => isVfbName(c.team && (c.team.displayName || c.team.name))));
        if (!ev) continue;
        const c = ev.competitions[0], home = c.competitors.find(x => x.homeAway === 'home') || c.competitors[0], away = c.competitors.find(x => x !== home);
        const st = (ev.status || c.status || {}), state = st.type && st.type.state; // pre | in | post
        const team = x => ({ name: x.team.displayName || x.team.name, short: shortN(x.team.shortDisplayName || x.team.displayName), logo: x.team.logo || (x.team.logos && x.team.logos[0] && x.team.logos[0].href) || '', id: x.team.id });
        let g1 = 0, g2 = 0;
        const goals = (c.details || []).filter(d => d.scoringPlay).map(d => { const h = d.team && d.team.id === home.team.id; if (h) g1++; else g2++;
          return { min: (d.clock && d.clock.displayValue) || '', name: ((d.athletesInvolved || [])[0] || {}).displayName || 'Gol', s1: g1, s2: g2, pen: !!d.penaltyKick, og: !!d.ownGoal }; });
        return { src: 'ESPN', ko: new Date(ev.date).getTime(), live: state === 'in', done: state === 'post', half: /half/i.test((st.type && (st.type.detail || st.type.shortDetail)) || ''),
          clock: st.displayClock || '', t1: team(home), t2: team(away), s1: +home.score || 0, s2: +away.score || 0, goals, league: (j.leagues && j.leagues[0] && j.leagues[0].abbreviation) || '' };
      } catch (e) {}
    }
    return undefined; // ulaşılamadı
  }
  async function fromOld() {
    try {
      const r = await fetch('https://api.openligadb.de/getmatchdata/bl1', { cache: 'no-store' }); if (!r.ok) return null; const ms = await r.json(); const today = new Date().toDateString();
      const m = (ms || []).find(x => (isVfbName(x.team1.teamName) || isVfbName(x.team2.teamName)) && new Date(x.matchDateTimeUTC || x.matchDateTime).toDateString() === today); if (!m) return null;
      const goals = (m.goals || []).slice().sort((x, y) => (x.matchMinute || 0) - (y.matchMinute || 0)).map(g => ({ min: g.matchMinute ? g.matchMinute + "'" : '', name: g.goalGetterName || 'Gol', s1: g.scoreTeam1, s2: g.scoreTeam2, pen: g.isPenalty, og: g.isOwnGoal }));
      const last = goals[goals.length - 1], fin = (m.matchResults || []).find(r => r.resultTypeID === 2), ko = new Date(m.matchDateTimeUTC || m.matchDateTime).getTime();
      const t = x => ({ name: x.teamName, short: shortN(x.shortName || x.teamName), logo: (x.teamIconUrl || '').replace('http:', 'https:') });
      return { src: 'OpenLigaDB', ko, live: !m.matchIsFinished && Date.now() >= ko - 60000, done: !!m.matchIsFinished, clock: '', t1: t(m.team1), t2: t(m.team2),
        s1: last ? last.s1 : fin ? fin.pointsTeam1 : 0, s2: last ? last.s2 : fin ? fin.pointsTeam2 : 0, goals, late: true };
    } catch (e) { return null; }
  }
  async function vfbCheck() {
    clearTimeout(vfbT);
    let m = await fromEspn();
    if (m === undefined) m = await fromOld();
    if (!m) { vfb = null; vfbUI(); vfbT = setTimeout(vfbCheck, 30 * 60000); return; }
    const home = isVfbName(m.t1.name);
    if (vfbGoals >= 0 && m.goals.length > vfbGoals && m.live) {
      const g = m.goals[m.goals.length - 1], prev = m.goals[m.goals.length - 2] || { s1: 0, s2: 0 }, ours = home ? g.s1 > prev.s1 : g.s2 > prev.s2;
      toast(`${ours ? 'GOOOL! VfB! ' : 'Gol… '}${m.t1.short} ${m.s1}:${m.s2} ${m.t2.short} · ${g.name} ${g.min}`);
    }
    vfbGoals = m.goals.length;
    vfb = Object.assign(m, { home });
    vfbUI();
    const soon = m.ko - Date.now();
    vfbT = setTimeout(vfbCheck, m.live ? 30000 : soon > 0 && soon < 3 * 3600000 ? Math.max(30000, Math.min(soon - 30000, 15 * 60000)) : 30 * 60000);
  }
  function minute() {
    if (vfb.clock) return vfb.half ? 'devre arası' : vfb.clock;
    const e = (Date.now() - vfb.ko) / 60000;
    if (e < 0) return 'başlıyor'; if (e <= 47) return Math.max(1, Math.ceil(e)) + "'"; if (e < 62) return 'devre arası';
    const m2 = Math.ceil(e - 17); return m2 > 90 ? "90+'" : m2 + "'";
  }
  function vfbUI() {
    const el = $('vfb'); if (!el) return;
    document.documentElement.classList.toggle('vfbday', !!vfb);
    if (!vfb) { el.hidden = true; return; }
    el.hidden = false;
    const v = vfb, state = v.done ? 'maç bitti' : v.live ? `<span class="livedot"></span>CANLI · ${minute()}` : 'bugün ' + new Date(v.ko).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
    const us = v.home ? v.s1 : v.s2, them = v.home ? v.s2 : v.s1;
    const mood = v.done ? (us > them ? 'Kazandık! Bugün damar hafif.' : us < them ? 'Kaybettik… ağır damar günü.' : 'Berabere. Ne ağla ne gül.') : '';
    const logo = t => t.logo ? `<img src="${esc(t.logo)}" alt="" onerror="this.remove()">` : '';
    el.className = 'vfb board' + (v.live ? ' live' : '');
    el.innerHTML = `<div class="bstate">${state}</div>
      <div class="brow"><span class="bt${isVfbName(v.t1.name) ? ' us' : ''}">${logo(v.t1)}${esc(v.t1.short)}</span>
        <span class="bs">${v.live || v.done ? `${v.s1}<i>:</i>${v.s2}` : '–<i>:</i>–'}</span>
        <span class="bt r${isVfbName(v.t2.name) ? ' us' : ''}">${esc(v.t2.short)}${logo(v.t2)}</span></div>
      ${v.goals.length ? `<div class="bgoals">${v.goals.map(g => `<span>${esc(g.min)} ${esc(g.name)}${g.pen ? ' (P)' : ''}${g.og ? ' (k.k.)' : ''} · ${g.s1}:${g.s2}</span>`).join('')}</div>` : ''}
      ${mood ? `<div class="bmood">${mood}</div>` : ''}
      ${v.late && v.live ? '<div class="bsrc">Skor gecikmeli olabilir</div>' : ''}`;
  }
  setInterval(() => { if (vfb && vfb.live && !vfb.clock) vfbUI(); }, 30000);

  // ---- Yolculuk: liste, durak uyarısı, kilit ekranında tren
  let trip = LS.get('gp-trip', null), alarmT = null, tripT = null;
  function findTrip(fromS, toS) {
    const net = SB.net, t = Date.now(); let best = null;
    const same = (a, b) => a.id === b.id || SB.label(a) === SB.label(b);
    for (const tr of net.trips) {
      if (tr.cancelled) continue;
      const i = tr.st.findIndex(s => same(s, fromS)); if (i < 0) continue;
      const j = tr.st.findIndex((s, k) => k > i && same(s, toS)); if (j < 0) continue;
      if (tr.st[i].dep < t - 60000) continue;
      if (!best || tr.st[i].dep < best.dep) best = { key: tr.key, line: tr.line, dest: tr.dest, dep: tr.st[i].dep, arr: tr.st[j].arr, from: SB.label(fromS), to: SB.label(toS), toId: tr.st[j].id, fromId: tr.st[i].id };
    }
    return best;
  }
  function fitPlaylist(sec) {
    const pool = App.songs.filter(s => s.blob || s.audioPath).map(s => ({ s, d: (s.duration || 220) / (fx.rate || 1) }));
    for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    pool.sort((a, b) => damar(b.s) - damar(a.s) + (Math.random() - 0.5) * 6);
    const out = []; let tot = 0;
    for (const p of pool) { if (tot + p.d <= sec + 45) { out.push(p.s.id); tot += p.d; } if (tot >= sec - 40) break; }
    return { ids: out, tot };
  }
  function tripStart(tr) {
    trip = Object.assign({}, tr, { alarm: true, started: Date.now() }); LS.set('gp-trip', trip);
    const sec = Math.max(60, (tr.arr - Date.now()) / 1000), pl = fitPlaylist(sec);
    if (pl.ids.length) { Engine.unlock(); playSong(pl.ids[0], pl.ids); }
    toast(`${tr.line} · ${tr.to} ${new Date(tr.arr).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })}. ${pl.ids.length} şarkı, yaklaşık ${Math.round(pl.tot / 60)} dk.`);
    tripTick(); SB.render();
  }
  function tripStop(msg) { trip = null; LS.set('gp-trip', null); clearTimeout(alarmT); Media.setExtra(null); Engine.setDuck(1); if (msg) toast(msg); SB.render && SB.render(); }
  function chime() {
    try {
      const c = new (window.AudioContext || window.webkitAudioContext)(), t = c.currentTime;
      [880, 1175, 1568].forEach((f, i) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f; o.type = 'sine'; g.gain.setValueAtTime(0, t + i * 0.28); g.gain.linearRampToValueAtTime(0.35, t + i * 0.28 + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.28 + 0.9); o.connect(g).connect(c.destination); o.start(t + i * 0.28); o.stop(t + i * 0.28 + 1); });
      setTimeout(() => c.close(), 2500);
    } catch (e) {}
    try { navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch (e) {}
  }
  function tripTick() {
    clearTimeout(tripT); if (!trip) return;
    // canlı veriden varış saatini güncelle
    const tr = SB.net.trips.find(x => x.key === trip.key);
    if (tr) { const st = tr.st.find(s => s.id === trip.toId); if (st && Math.abs(st.arr - trip.arr) > 20000) { trip.arr = st.arr; LS.set('gp-trip', trip); } const p = SB.where(tr, Date.now()); trip.delay = SB.tripDelay(tr, p); }
    const left = trip.arr - Date.now(), m = Math.max(0, Math.round(left / 60000));
    Media.setExtra(`${trip.line} → ${trip.to} · ${m ? m + ' dk' : 'şimdi'}${trip.delay >= 2 ? ' · +' + trip.delay : ''}`);
    if (trip.alarm && left <= 120000 && !trip.rang) {
      trip.rang = true; LS.set('gp-trip', trip);
      Engine.setDuck(0.25); chime(); toast(`${trip.to} geliyor, 2 dakika! İnmeye hazırlan.`);
      setTimeout(() => Engine.setDuck(1), 15000);
    }
    if (left < -180000) return tripStop('Yolculuk bitti. İyi akşamlar.');
    tripT = setTimeout(tripTick, left < 200000 ? 5000 : 20000);
  }
  // kilitliyken de çalışsın diye ses zamanlayıcısından da yoklanır
  function onTime() { if (trip && !trip.rang && trip.alarm && trip.arr - Date.now() <= 120000) tripTick(); }

  function rotarSong() {
    const words = ['bekle', 'gel', 'yol', 'tren', 'özledim', 'gurbet', 'hasret', 'geç', 'sabır', 'dön'];
    const xs = App.songs.filter(s => (s.blob || s.audioPath) && words.some(w => nrm(s.title).includes(w)));
    return xs.length ? xs[Math.floor(Math.random() * xs.length)] : App.songs.filter(s => s.blob).sort((a, b) => damar(b) - damar(a))[0];
  }
  function sbRender() {
    const el = $('sbTrip'); if (!el) return;
    const cur = SB.cur, hasNet = SB.src === 'vvs' && SB.net.trips.length;
    let h = `<div class="sbhead"><b>Yolculuk</b><span class="sub">varış süresine göre liste · inmeden 2 dk önce uyarı</span></div>`;
    if (trip) {
      const m = Math.max(0, Math.round((trip.arr - Date.now()) / 60000));
      h += `<div class="trip"><span class="sbb" style="--c:${SB.COL[trip.line]}">${trip.line}</span><span class="m"><b>${esc(trip.from)} → ${esc(trip.to)}</b><span class="sub">varış ${new Date(trip.arr).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })} · ${m} dk kaldı${trip.delay >= 2 ? ` · <span style="color:var(--amber)">+${trip.delay} rötar</span>` : ''}</span></span>
        <button class="sw" role="switch" id="tripAlarm" aria-checked="${!!trip.alarm}" aria-label="Durak uyarısı"></button></div>
        <div class="btns"><button class="btn" id="tripEnd">Yolculuğu bitir</button></div>`;
      if (trip.delay >= 10) { const r = rotarSong(); if (r) h += `<p class="msg rotar">Tren ${trip.delay} dk gecikmiş. Bari şarkı gecikmesin: <button class="chipbtn" data-xplay="${esc(r.id)}">${esc(r.title)}</button></p>`; }
    } else {
      h += `<div class="btns"><button class="btn primary" id="tripTo">${esc(SB.label(cur).replace(' (tief)', ''))}'dan nereye?</button></div>`;
      if (!hasNet) h += `<span class="sub">Canlı ağ bilgisi gelince varış süresi hesaplanır. Şimdilik süreyi seç: </span><div class="chips">${[10, 20, 30, 45].map(m => `<button class="chip" data-tripmin="${m}">${m} dk</button>`).join('')}</div>`;
      const late = SB.deps.find(d => d.est && (d.est - d.planned) / 60000 >= 10);
      if (late) { const r = rotarSong(); if (r) h += `<p class="msg rotar">${late.line} ${Math.round((late.est - late.planned) / 60000)} dk rötarlı. Bekleyene şarkı: <button class="chipbtn" data-xplay="${esc(r.id)}">${esc(r.title)}</button></p>`; }
    }
    el.innerHTML = h;
  }
  function sbClick(t) {
    if (t.closest('#tripTo')) {
      SB.openAll(async to => {
        if (!SB.net.trips.length) await SB.refreshNet(true);
        const tr = findTrip(SB.cur, to);
        if (!tr) return toast(`${SB.label(SB.cur)} ile ${SB.label(to)} arasında yakında direkt tren bulamadım`);
        tripStart(tr);
      }); return true;
    }
    const tm = t.closest('[data-tripmin]'); if (tm) { const m = +tm.dataset.tripmin; tripStart({ key: 'manual', line: 'S', dest: '', dep: Date.now(), arr: Date.now() + m * 60000, from: SB.label(SB.cur), to: m + ' dk sonra', toId: null }); return true; }
    if (t.closest('#tripEnd')) { tripStop('Yolculuk bitti.'); return true; }
    if (t.closest('#tripAlarm')) { trip.alarm = !trip.alarm; LS.set('gp-trip', trip); sbRender(); return true; }
    const xp = t.closest('[data-xplay]'); if (xp) { Engine.unlock(); playSong(xp.dataset.xplay); return true; }
    return false;
  }

  // ---- Ben sekmesi bölümleri
  function acct() {
    return `<div class="group"><h3>Dinleme</h3>
        <div class="toggle"><div class="tl"><span>Ses dengeleme</span><span class="sub">Kısık ve yüksek kayıtlar aynı seviyede çalar</span></div><button class="sw" role="switch" data-xfx="normOn" aria-checked="${!!fx.normOn}" aria-label="Ses dengeleme"></button></div>
        <div class="field"><label>Şarkı geçişi</label><div class="seg" id="xfadeSeg">${[[0, 'Kapalı'], [3, '3 sn'], [6, '6 sn']].map(([v, n]) => `<button data-xfade="${v}" aria-pressed="${(fx.xfade || 0) === v}">${n}</button>`).join('')}</div><span class="sub">Şarkı sonu kısılarak biter, yenisi yumuşak başlar (canlı motorda).</span></div>
        <div class="toggle"><div class="tl"><span>Her şarkının ayarını hatırla</span><span class="sub">Ton, tempo, ekolayzır, efektler ve mod her şarkıya ayrı kaydedilir. Ayarı olmayan şarkı orijinal sesle başlar.</span></div><button class="sw" role="switch" id="xSongFx" aria-checked="${SongFx.on}" aria-label="Şarkıya özel ayar"></button></div>
        <div class="toggle"><div class="tl"><span>Gece 3 modu</span><span class="sub">02:00 ile 05:00 arası ekran kararır, ses yumuşar, Gönül Dostu derinleşir</span></div><button class="sw" role="switch" data-xfx="nightOn" aria-checked="${!!fx.nightOn}" aria-label="Gece 3 modu"></button></div>
        <div class="toggle"><div class="tl"><span>Kilit ekranı kontrolleri</span><span class="sub">İleri, geri ve saniye kaydırma kilit ekranında çalışır. Ses kesilirse kapat.</span></div><button class="sw" role="switch" id="xBridge" aria-checked="${LS.get('gp-bridge', true)}" aria-label="Kilit ekranı kontrolleri"></button></div>
      </div>
      <div class="group"><h3>Arşiv araçları</h3>
        <p class="msg">"telegram-cloud-document" gibi bozuk isimleri düzeltir, "Sanatçı - Şarkı" adlarını ayırır, eksik kapakları internetten bulur.</p>
        <button class="btn" id="tidyBtn">Akıllı etiketleme</button>
        <p class="msg" style="margin-top:6px">Bütün şarkıların, kapakların, listelerin ve ayarların tek dosyada. "Dosyalara kaydet" ile iCloud Drive'a koy; telefon değişse de geri yüklersin.</p>
        <div class="btns"><button class="btn primary" id="bkFull">Tam yedek</button><button class="btn" id="bkLite">Sadece etiketler</button></div>
        <label class="btn" style="width:100%">Yedekten geri yükle<input type="file" id="bkIn" accept=".tar,application/x-tar" multiple hidden></label></div>
      <div class="group"><h3>Benim yerlerim</h3>${placesHTML()}</div>`;
  }
  function acctClick(e) {
    const t = e.target;
    const xf = t.closest('[data-xfx]'); if (xf) { Engine.setFx({ [xf.dataset.xfx]: !fx[xf.dataset.xfx] }); env(); Engine.refresh(); UI.account(); return true; }
    const xd = t.closest('[data-xfade]'); if (xd) { Engine.setFx({ xfade: +xd.dataset.xfade }); UI.account(); return true; }
    if (t.closest('#xSongFx')) { SongFx.set(!SongFx.on); UI.account(); return true; }
    if (t.closest('#xBridge')) { const v = !LS.get('gp-bridge', true); toast(v ? 'Açılıyor…' : 'Kapatılıyor…'); setTimeout(() => Engine.setBridge(v), 500); return true; }
    if (t.closest('#tidyBtn')) { tidyOpen(); return true; }
    if (t.closest('#bkFull')) { backup(true); return true; }
    if (t.closest('#bkLite')) { backup(false); return true; }
    if (t.closest('#wrapBtn')) { wrapped(); return true; }
    if (t.closest('#placeAdd')) { placeAdd(); return true; }
    if (t.closest('[data-xplaceauto]')) { placeAuto = !placeAuto; LS.set('gp-places-auto', placeAuto); if (placeAuto) placesWatch(); else if (watch !== null) { try { navigator.geolocation.clearWatch(watch); } catch (e) {} watch = null; } UI.account(); return true; }
    const pd = t.closest('[data-xplacedel]'); if (pd) { places.splice(+pd.dataset.xplacedel, 1); LS.set('gp-places', places); UI.account(); return true; }
    return false;
  }

  function bind() {
    $('vAcct').addEventListener('click', e => { acctClick(e); });
    $('vAcct').addEventListener('change', e => { if (e.target && e.target.id === 'meName') App.setName(e.target.value); });
    $('vAcct').addEventListener('change', async e => {
      if (e.target.id !== 'bkIn' || !e.target.files[0]) return;
      const fl = [...e.target.files]; let n = 0, k = 0;
      try { for (const f of fl) { k++; toast('Yedek açılıyor… ' + (fl.length > 1 ? k + '/' + fl.length + ' parça' : ''), 60000); n += await restore(f); } toast(`Geri yüklendi: ${n} yeni şarkı`, 5000); }
      catch (er) { toast((fl.length > 1 ? 'Parça ' + k + ': ' : '') + (er.message || 'Yedek açılamadı'), 6000); }
      e.target.value = '';
    });
    $('xSheet').addEventListener('click', e => {
      if (e.target.closest('[data-xclose]')) return closeSheet('xSheet');
      const tg = e.target.closest('[data-tidy]'); if (tg) { const r = tidyRows[+tg.dataset.tidy]; r.ok = !r.ok; tg.setAttribute('aria-checked', r.ok); return; }
      if (e.target.closest('#tidyGo')) tidyApply();
    });
    document.addEventListener('click', e => {
      const md = e.target.closest('[data-mood]'); if (md) { const ids = moodList(md.dataset.mood); if (!ids.length) return toast('Arşivde şarkı yok'); Engine.unlock(); playSong(ids[0], ids); toast((MOODS.find(m => m.id === md.dataset.mood) || {}).n + ' kaseti takıldı · ' + ids.length + ' şarkı'); return; }
      if (e.target.closest('#sozCard')) { const t = prompt('Kartta hangi söz olsun?', sozToday()); if (t && t.trim()) card(t.trim()); }
    });
    env(); setInterval(env, 60000);
    vfbCheck();
    placesWatch();
    if (trip) tripStop();
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { env(); if (trip) tripTick(); } });
  }
  return { damar, nowUI, moodRow, acct, bind, sbRender, sbClick, aiHint, onTime, shareList, importShared, get tripLine() { return trip ? trip.line + ' ' + trip.from + '→' + trip.to : null; } };
})();

/* ================= İlk açılış: isim sor (her yeni kullanıcıda bir kez) ================= */
function askName() {
  if (App.userName) return;
  const w = document.createElement('div'); w.className = 'sheet'; w.id = 'nameSheet';
  w.innerHTML = `<div class="sheet-card"><div class="sheet-inner" style="padding-bottom:28px">
    <p class="eyebrow">hoş geldin</p><h3 style="font:700 24px var(--slab);margin:4px 0 6px">Adın ne?</h3>
    <p class="sub" style="margin:0 0 14px">Oyunlarda arkadaşların seni bu isimle görür. Sonra Ben sekmesinden değiştirebilirsin.</p>
    <input id="nameIn" maxlength="18" autocomplete="nickname" placeholder="Adın" style="width:100%;box-sizing:border-box;font-size:18px">
    <button class="btn" id="nameOk" style="width:100%;margin-top:14px">Devam</button></div></div>`;
  document.body.append(w);
  const go = () => { const n = $('nameIn').value.trim(); if (!n) { $('nameIn').focus(); return; } App.setName(n); w.remove(); };
  $('nameOk').onclick = go; $('nameIn').addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
}
/* ================= iPhone uygulamayı kapatırsa: kaldığın şarkı ve saniye ================= */
const Resume = (() => {
  function save() { if (App.curId && Engine.loadedId === App.curId) LS.set('gp-resume', { id: App.curId, pos: Engine.pos, t: Date.now(), q: App.queue.slice(0, 400) }); }
  setInterval(() => { if (Engine.playing) save(); }, 4000);
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
  window.addEventListener('pagehide', save);
  async function restore() {
    const r = LS.get('gp-resume', null); if (!r || Date.now() - r.t > 12 * 3600e3) return;
    const s = App.byId(r.id); if (!s || !s.blob || App.curId) return;
    if (Array.isArray(r.q) && r.q.length) App.queue = r.q.filter(id => App.byId(id));
    App.curId = s.id; App.loadingId = s.id; UI.now(); UI.busy('Kaset takılıyor');
    try { SongFx.load(s); const ok = await Engine.load(s.id, s.blob, () => App.curId !== s.id); if (ok) { Engine.seek(Math.max(0, (r.pos || 0) - 1)); toast('Kaldığın yerden devam: ▶ bas'); } }
    catch (e) {}
    App.loadingId = null; UI.busy(null); UI.now(); UI.markOn(); Media.meta();
  }
  return { restore, save };
})();

(async () => {
  buildKnobs(); buildFx(); buildEq(); renderModes(); UI.modes();
  await DB.open();
  const [{ songs, legacy }, lists] = await Promise.all([DB.loadSongs(), DB.all('lists')]);
  App.songs = songs; App.lists = lists; App.sortSongs();
  for (const x of App.songs) { let ch = false; for (const k of ['title', 'artist', 'album']) { if (x[k] && x[k] !== x[k].normalize('NFC')) { x[k] = x[k].normalize('NFC'); ch = true; } } if (ch) DB.song(x); }
  if (legacy.length) { toast('Arşiv yeni sürüme taşınıyor…'); const broken = []; await DB.migrate(legacy, s => broken.push(s)); if (broken.length) { UI.lib(); toast(broken.length + ' şarkının dosyası bozulmuş, tekrar eklemen gerekiyor'); } }
  App.queue = App.all().map(s => s.id);
  renderFx(); UI.lib(); AI.render(); $('chatAv').innerHTML = TEA; Scene.start();
  setView(App.songs.length ? 'now' : 'lib');
  X.bind(); X.nowUI(); X.importShared(); Deck.apply(); MyEq.render(); UI.lib();
  if (fx.carOn || fx.preset === 'pioneer') { delete fx.carOn; delete fx.carBass; delete fx.carCabin; if (fx.preset === 'pioneer') fx.preset = 'custom'; LS.set('gp-fx2', fx); try { Engine.refresh(); } catch (e) {} }
  for (const x of App.songs) if (x.fx && (x.fx.carOn !== undefined)) { delete x.fx.carOn; delete x.fx.carBass; delete x.fx.carCabin; if (x.fx.preset === 'pioneer') x.fx.preset = 'custom'; DB.song(x); }
  if (fx.crowdOn || fx.preset === 'konser') { delete fx.crowdOn; delete fx.crowdAmt; if (fx.preset === 'konser') fx.preset = 'custom'; LS.set('gp-fx2', fx); }
  DB.putFile('crowd:user', null);
  if (/^#sb$|^#sbahn$/.test(location.hash) || new URLSearchParams(location.search).get('go') === 'sb') setView('sb');
  document.documentElement.classList.remove('booting');
  askName();
  if (!Pool.invite()) Resume.restore();
  const back = await Spotify.handleRedirect();
  if (back) { setView('lists'); openSpImport(); }
  Cloud.init();
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {});
    let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (reloaded || Engine.playing) return; reloaded = true; location.reload(); });
  }
  fetch('version.json?' + Date.now(), { cache: 'no-store' }).then(r => r.json()).then(async j => {
    if (j.v > VERSION && !Engine.playing && !sessionStorage.getItem('gp-upd-' + j.v)) {
      sessionStorage.setItem('gp-upd-' + j.v, 1);
      const ks = await caches.keys(); await Promise.all(ks.map(k => caches.delete(k)));
      const reg = await navigator.serviceWorker.getRegistration(); if (reg) await reg.update();
      location.reload();
    }
  }).catch(() => {});
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  if (Engine.mode === 'live') { if ('requestIdleCallback' in window) requestIdleCallback(() => stretchLib().catch(() => {})); else setTimeout(() => stretchLib().catch(() => {}), 1500); }
})();

/* Gönül Plak · Doğal spiker sesi (yapay zekâ, telefonda çalışır, ücretsiz)
   Piper sinir ağı ses modeli (Türkçe erkek sesleri) telefona bir kez indirilir, sonra internetsiz çalışır.
   Metin → ses dönüşümü ayrı bir işçide (Web Worker) yapılır, uygulama donmaz. Üretilen ses Web Audio ile çalar:
   telefon kilitliyken de duyulur. */
const NV = (() => {
  const VOICES = {
    fahrettin: { n: 'Fahrettin', d: 'Tok erkek sesi', p: 'tr/tr_TR/fahrettin/medium/tr_TR-fahrettin-medium' },
    fettah: { n: 'Fettah', d: 'Genç erkek sesi', p: 'tr/tr_TR/fettah/medium/tr_TR-fettah-medium' },
    dfki: { n: 'Dfki', d: 'Sakin erkek sesi', p: 'tr/tr_TR/dfki/medium/tr_TR-dfki-medium' }
  };
  const tb = (location.search.match(/[?&]ttsbase=([^&]+)/) || [])[1];
  const BASE = tb ? { ort: tb + 'ort/', ph: tb + 'ph/piper_phonemize', hf: tb } : {
    ort: 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.18.0/dist/',
    ph: 'https://cdn.jsdelivr.net/npm/@diffusionstudio/piper-wasm@1.0.0/build/piper_phonemize',
    hf: 'https://huggingface.co/rhasspy/piper-voices/resolve/main/'
  };
  const CACHE = 'gp-voice-1';
  let st = LS.get('gp-nv', { voice: 'fahrettin', installed: false, use: true });
  const save = () => LS.set('gp-nv', st);
  let state = st.installed ? 'idle' : 'none', prog = 0, err = '', worker = null, readyP = null, seq = 0;
  const wait = new Map(), cache = new Map(), listeners = new Set();
  const emit = () => listeners.forEach(f => { try { f(); } catch (e) {} });
  const files = v => [
    { u: BASE.ort + 'ort.wasm.min.js', t: 'text/javascript', w: 0.15 },
    { u: BASE.ort + 'ort-wasm-simd.wasm', t: 'application/wasm', w: 10.6 },
    { u: BASE.ph + '.js', t: 'text/javascript', w: 0.12 },
    { u: BASE.ph + '.wasm', t: 'application/wasm', w: 0.64 },
    { u: BASE.ph + '.data', t: 'application/octet-stream', w: 18 },
    { u: BASE.hf + VOICES[v].p + '.onnx.json', t: 'application/json', w: 0.01 },
    { u: BASE.hf + VOICES[v].p + '.onnx', t: 'application/octet-stream', w: 63 }
  ];
  // önbellekten al, yoksa indir ve sakla (bir daha internet gerekmez)
  async function getC(f, onBytes) {
    const c = await caches.open(CACHE);
    const hit = await c.match(f.u);
    if (hit) { const b = await hit.blob(); onBytes && onBytes(f.w * 1e6); return new Blob([b], { type: f.t }); }
    const r = await fetch(f.u, { mode: 'cors' });
    if (!r.ok) throw new Error('İndirilemedi (' + r.status + ')');
    const total = +r.headers.get('content-length') || f.w * 1e6, parts = []; let got = 0;
    if (r.body && r.body.getReader) {
      const rd = r.body.getReader();
      for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; onBytes && onBytes(Math.min(1, got / total) * f.w * 1e6); }
    } else parts.push(new Uint8Array(await r.arrayBuffer()));
    const b = new Blob(parts, { type: f.t });
    try { await c.put(f.u, new Response(b, { headers: { 'content-type': f.t } })); } catch (e) { throw new Error('Telefonda yer yok'); }
    return b;
  }
  const WORKER = `
let O=null,ph=null,sess=null,cfg=null,lines=[];
function phonemize(text){ lines=[]; ph.callMain(['-l',cfg.espeak.voice,'--input',JSON.stringify([{text}]),'--espeak_data','/espeak-ng-data']); return lines.map(l=>{try{return JSON.parse(l).phoneme_ids}catch(e){return null}}).filter(x=>x&&x.length); }
onmessage=async e=>{const m=e.data;try{
 if(m.type==='init'){
  importScripts(m.ort); O=self.ort; O.env.wasm.numThreads=1; O.env.wasm.proxy=false; O.env.wasm.wasmPaths=m.wasmPaths;
  importScripts(m.phJs);
  ph=await createPiperPhonemize({noInitialRun:true,print:d=>lines.push(d),printErr:()=>{},locateFile:u=>u.endsWith('.wasm')?m.phWasm:u.endsWith('.data')?m.phData:u});
  cfg=m.cfg; sess=await O.InferenceSession.create(m.model,{executionProviders:['wasm'],graphOptimizationLevel:'all'});
  postMessage({type:'ready'});
 } else if(m.type==='tts'){
  const sr=cfg.audio.sample_rate, inf=cfg.inference||{}, out=[], gap=new Float32Array(Math.round(sr*0.12));
  for(const ids of phonemize(m.text)){
   const feeds={input:new O.Tensor('int64',BigInt64Array.from(ids.map(BigInt)),[1,ids.length]),input_lengths:new O.Tensor('int64',BigInt64Array.from([BigInt(ids.length)]),[1]),scales:new O.Tensor('float32',Float32Array.from([m.ns??inf.noise_scale??0.667,(inf.length_scale??1)*m.speed,m.nw??inf.noise_w??0.8]),[3])};
   if(cfg.speaker_id_map&&Object.keys(cfg.speaker_id_map).length) feeds.sid=new O.Tensor('int64',BigInt64Array.from([0n]),[1]);
   const r=await sess.run(feeds); if(out.length) out.push(gap); out.push(r.output.data);
  }
  let n=0; out.forEach(a=>n+=a.length); const pcm=new Float32Array(n); let o=0; out.forEach(a=>{pcm.set(a,o);o+=a.length;});
  postMessage({type:'audio',id:m.id,pcm,sr},[pcm.buffer]);
 }}catch(err){postMessage({type:'error',id:m.id,msg:String(err&&err.message||err)});}};`;
  function boot() {
    if (readyP) return readyP;
    if (!st.installed) return Promise.reject(new Error('kurulu değil'));
    state = 'loading'; emit();
    readyP = (async () => {
      const fs = files(st.voice), bl = [];
      for (const f of fs) bl.push(await getC(f));
      const u = b => URL.createObjectURL(b);
      const cfgJ = JSON.parse(await bl[5].text());
      const model = await bl[6].arrayBuffer();
      worker = new Worker(u(new Blob([WORKER], { type: 'text/javascript' })));
      await new Promise((res, rej) => {
        const to = setTimeout(() => rej(new Error('Ses motoru açılamadı')), 60000);
        worker.onmessage = e => {
          const m = e.data;
          if (m.type === 'ready') { clearTimeout(to); res(); return; }
          const w = wait.get(m.id); if (!w) { if (m.type === 'error' && m.id == null) { clearTimeout(to); rej(new Error(m.msg)); } return; }
          wait.delete(m.id);
          if (m.type === 'audio') w.res(m); else w.rej(new Error(m.msg));
        };
        worker.onerror = e => { clearTimeout(to); rej(new Error(e.message || 'işçi hatası')); };
        worker.postMessage({ type: 'init', ort: u(bl[0]), wasmPaths: { 'ort-wasm-simd.wasm': u(bl[1]), 'ort-wasm.wasm': BASE.ort + 'ort-wasm.wasm' }, phJs: u(bl[2]), phWasm: u(bl[3]), phData: u(bl[4]), cfg: cfgJ, model }, [model]);
      });
      state = 'ready'; emit(); Engine.log('Doğal spiker sesi hazır (' + VOICES[st.voice].n + ')');
    })();
    readyP.catch(e => { state = 'error'; err = e.message; readyP = null; try { worker && worker.terminate(); } catch (x) {} worker = null; emit(); Engine.log('Doğal ses: ' + e.message); });
    return readyP;
  }
  async function install(v) {
    if (state === 'download') return;
    v = VOICES[v] ? v : 'fahrettin';
    if (st.installed && st.voice !== v) { await drop(true); }
    state = 'download'; prog = 0; err = ''; emit();
    try {
      const fs = files(v), tot = fs.reduce((a, f) => a + f.w, 0) * 1e6, done = new Array(fs.length).fill(0);
      for (let i = 0; i < fs.length; i++) await getC(fs[i], b => { done[i] = b; prog = done.reduce((a, x) => a + x, 0) / tot; emit(); });
      st = { voice: v, installed: true, use: true }; save(); state = 'idle'; prog = 1; emit();
      await boot();
    } catch (e) { state = 'error'; err = e.message; emit(); throw e; }
  }
  async function drop(keepRuntime) {
    try { worker && worker.terminate(); } catch (e) {} worker = null; readyP = null; cache.clear();
    try { const c = await caches.open(CACHE); for (const k of await c.keys()) if (!keepRuntime || /\.onnx/.test(k.url)) await c.delete(k); } catch (e) {}
    st = Object.assign(st, { installed: false }); save(); state = 'none'; emit();
  }
  /* Anlatım: her cümle kendi duygusuyla okunur (hız, ses perdesi, canlılık, nefes araları).
     Ses perdesi: cümle biraz daha yavaş üretilip hızlandırılır (ya da tersi) → tempo aynı kalır, ses incelir/kalınlaşır. */
  const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const rng = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const MOOD = { gece: { ls: 1.1, p: -0.03, ns: 0.62 }, sabah: { ls: 0.93, p: 0.03, ns: 0.8 }, gun: { ls: 0.98, p: 0.01, ns: 0.72 }, aksam: { ls: 1.03, p: 0, ns: 0.7 }, stuttgart: { ls: 1.04, p: 0, ns: 0.72 } };
  const RE = {
    hype: /!|geliyor|açın|haydi|başlıyoruz|başlayalım|buyrun|yaşa|imparator|gönül fm/i,
    sad: /dert|gurbet|hüzün|yalnız|uyuyamay|gece uzun|ah ah|acı|memleket|özle|gözyaş|mendil|ayrılık|kader/i,
    info: /saat|derece|hava|yağmur|kar |bulut|frekans/i,
    soft: /…|ışıkları kısın|sevgili|güzel insanlar|dostlar/i
  };
  function plan(text, mood) {
    const parts = (String(text).match(/[^.!?…]+(?:[.!?…]+|$)/g) || [text]).map(s => s.trim()).filter(Boolean);
    const M = MOOD[mood] || MOOD.gun, R = rng(hash(text + mood));
    return parts.map((s, i) => {
      let ls = M.ls * (0.95 + R() * 0.1), p = M.p + (R() - 0.5) * 0.03, ns = M.ns + (R() - 0.5) * 0.12, nw = 0.75 + R() * 0.25, gain = 1, gap = 0.22 + R() * 0.22;
      if (RE.sad.test(s)) { ls *= 1.12; p -= 0.03; ns -= 0.06; gain = 0.85; gap += 0.15; }
      if (RE.hype.test(s)) { ls *= 0.92; p += 0.04; ns += 0.12; gain = 1.12; }
      if (RE.info.test(s) && !RE.sad.test(s)) { ls *= 0.97; ns -= 0.03; }
      if (RE.soft.test(s)) { ls *= 1.05; gain *= 0.92; }
      if (/\?$/.test(s)) { p += 0.03; ns += 0.05; }
      if (/…$/.test(s)) gap += 0.35;
      if (i === parts.length - 1) { ls *= 1.04; p -= 0.015; }          // son cümle (çoğu zaman şarkı adı): tadını çıkararak
      if (i === 0 && parts.length > 1) p += 0.015;                       // ilk cümle: hafif yüksekten başla
      return { s, ls: Math.max(0.78, Math.min(1.35, ls)), p: Math.max(-0.07, Math.min(0.08, p)), ns: Math.max(0.45, Math.min(0.95, ns)), nw: Math.min(1.05, nw), gain, gap: i === parts.length - 1 ? 0 : gap };
    });
  }
  function synth(text, ls, ns, nw) {
    return boot().then(() => new Promise((res, rej) => {
      const id = ++seq; wait.set(id, { res, rej });
      worker.postMessage({ type: 'tts', id, text: clean(text), speed: ls, ns, nw });
    }));
  }
  // basit yeniden örnekleme: r>1 → ses incelir ve kısalır
  function resamp(x, r) {
    if (Math.abs(r - 1) < 0.002) return x;
    const n = Math.floor(x.length / r), y = new Float32Array(n);
    for (let i = 0; i < n; i++) { const t = i * r, k = t | 0, f = t - k; y[i] = (x[k] || 0) * (1 - f) + (x[k + 1] || 0) * f; }
    return y;
  }
  // metni sese çevir (aynı metin bir kez üretilir)
  function get(text) {
    const mood = (typeof Radio !== 'undefined' && Radio.block().mood) || 'gun', rate = Radio._cfg.rate || 1;
    const key = st.voice + '|' + rate + '|' + mood + '|' + text;
    if (cache.has(key)) return cache.get(key);
    const pl = plan(text, mood);
    const p = (async () => {
      const segs = [];
      for (const x of pl) {
        const r = 1;                                    // perde oranı
        const m = await synth(x.s, x.ls * r / rate, x.ns, x.nw); // r kadar yavaş üret…
        segs.push({ pcm: resamp(m.pcm, r), sr: m.sr, x });       // …r kadar hızlandır: tempo aynı, perde r
      }
      const sr = segs[0].sr, fade = Math.round(sr * 0.006);
      let n = 0; segs.forEach(g => n += g.pcm.length + Math.round(g.x.gap * sr));
      const out = new Float32Array(n); let o = 0;
      for (const g of segs) {
        const L = g.pcm.length;
        for (let i = 0; i < L; i++) { const e = i < fade ? i / fade : i > L - fade ? (L - i) / fade : 1; out[o + i] = g.pcm[i] * g.x.gain * e; }
        o += L + Math.round(g.x.gap * sr);
      }
      const c = Engine.ctx || (Engine.unlock(), Engine.ctx);
      const b = c.createBuffer(1, out.length, sr); b.copyToChannel(out, 0); return b;
    })();
    p.catch(() => cache.delete(key));
    cache.set(key, p);
    if (cache.size > 40) cache.delete(cache.keys().next().value);
    return p;
  }
  /* Almanca kelimeleri Türkçe sesin doğru okuyacağı şekilde yaz (sadece seslendirme için; ekranda asıl yazım kalır) */
  const DE = {
    'Hauptbahnhof': 'Hauptbaanhof', 'Hbf': 'Hauptbaanhof', 'Bahnhof': 'Baanhof', 'S-Bahn': 'Es-Baan', 'U-Bahn': 'U-Baan', 'Stadtbahn': 'Ştatbaan', 'Stammstrecke': 'Ştamştreke',
    'Stuttgart': 'Ştutgart', 'Ludwigsburg': 'Ludviğsburg', 'Hemmingen': 'Hemingen', 'Zuffenhausen': 'Tsufenhauzen', 'Feuerbach': 'Foyerbah', 'Bad Cannstatt': 'Bad Kanştat', 'Cannstatt': 'Kanştat',
    'Vaihingen': 'Fayhingen', 'Degerloch': 'Degerloh', 'Möhringen': 'Möringen', 'Leonberg': 'Leonberg', 'Ditzingen': 'Ditsingen', 'Korntal': 'Korntaal', 'Kornwestheim': 'Kornvesthaym',
    'Herrenberg': 'Herenberg', 'Backnang': 'Baknang', 'Schorndorf': 'Şorndorf', 'Kirchheim': 'Kirhhaym', 'Weil der Stadt': 'Vayl der Ştat', 'Bietigheim': 'Bitiğhaym', 'Bietigheim-Bissingen': 'Bitiğhaym Bisingen',
    'Marbach': 'Marbah', 'Böblingen': 'Böblingen', 'Esslingen': 'Eslingen', 'Plochingen': 'Plohingen', 'Filderstadt': 'Filderştat', 'Flughafen': 'Fluukhaafen', 'Neckar': 'Nekar', 'Killesberg': 'Kilesberg',
    'Fernsehturm': 'Fernzeeturm', 'Schlossplatz': 'Şlosplats', 'Königstraße': 'Könikştrase', 'Feuersee': 'Foyerzee', 'Schwabstraße': 'Şvaapştrase', 'Universität': 'Univerzitet', 'Rohr': 'Roor',
    'Gerlingen': 'Gerlingen', 'Schwieberdingen': 'Şviberdingen', 'Markgröningen': 'Markgröningen', 'Freiberg': 'Frayberg', 'Pleidelsheim': 'Playdelshaym', 'Engelberg': 'Engelberg',
    'Autobahn': 'Autobaan', 'Stau': 'Ştau', 'Polizei': 'Politsay', 'Polizeieinsatz': 'Politsay ayntsats', 'Feuerwehr': 'Foyerveer', 'VVS': 'Fau Fau Es', 'DB': 'De Be', 'NINA': 'Nina',
    'Wilhelma': 'Vilhelma', 'Mercedes': 'Mertsedes', 'Porsche': 'Porşe', 'Bosch': 'Boş', 'VfB': 'Fau ef Be', 'Cannstatter Wasen': 'Kanştater Vazen', 'Wasen': 'Vazen', 'Weihnachtsmarkt': 'Vaynahtsmarkt'
  };
  const DE_RE = new RegExp('(^|[^\\p{L}])(' + Object.keys(DE).sort((a, b) => b.length - a.length).map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')(?=$|[^\\p{L}])', 'gu');
  // tanınmayan Almanca kelimeler için kurallar (sadece açıkça Almanca görünen kelimelere)
  const deWord = w => {
    const lw = w.toLowerCase();
    if (/[çğışıâ]/.test(lw) || !/sch|ei|ie|eu|äu|ß|ck|tz|ph|ung$|heim$|hausen$|stadt$|straße$|strasse$|verkehr|^st[aeiou]|^sp[aeiou]|w/.test(lw)) return w;
    let x = w.replace(/(^|[^sS])s(?=[aeiouöü])/g, '$1\u0001').replace(/^S(?=[aeiouöü])/, '\u0002');
    x = x.replace(/tsch/g, 'ç').replace(/sch/g, 'ş').replace(/Sch/g, 'Ş').replace(/^St/, 'Şt').replace(/^Sp/, 'Şp').replace(/^st/, 'şt').replace(/^sp/, 'şp')
      .replace(/([aou])ch/g, '$1h').replace(/ch/g, 'h').replace(/ei/g, 'ay').replace(/Ei/g, 'Ay').replace(/ie/g, 'i').replace(/eu|äu/g, 'oy').replace(/Eu/g, 'Oy')
      .replace(/ß/g, 's').replace(/ck/g, 'k').replace(/tz/g, 'ts').replace(/z/g, 'ts').replace(/Z/g, 'Ts').replace(/ph/g, 'f').replace(/th/g, 't').replace(/qu/g, 'kv')
      .replace(/v/g, 'f').replace(/V/g, 'F').replace(/w/g, 'v').replace(/W/g, 'V').replace(/ä/g, 'e').replace(/Ä/g, 'E').replace(/j/g, 'y').replace(/J/g, 'Y')
      .replace(/([aeiouöü])h(?=[^aeiouöü]|$)/g, '$1').replace(/([bdfgklmnprst])\1/g, '$1').replace(/\u0001/g, 'z').replace(/\u0002/g, 'Z');
    return x;
  };
  const deSay = t => String(t).replace(DE_RE, (m, p, w) => p + DE[w]).replace(/\p{L}{4,}/gu, w => DE[w] || deWord(w));
  const clean = t => deSay(String(t).replace(/[“”"«»]/g, '').replace(/\s+/g, ' ').trim());

  return {
    VOICES, get, plan, boot, install, drop, on(f) { listeners.add(f); return () => listeners.delete(f); },
    get state() { return state; }, get prog() { return prog; }, get err() { return err; }, get voice() { return st.voice; },
    get installed() { return !!st.installed; }, get use() { return st.installed && st.use !== false; }, setUse(v) { st.use = v; save(); emit(); }
  };
})();

/* Gönül Plak · Gönül FM 98.7 — kendi arabesk radyon
   Spiker (iPhone'un Türkçe sesi) şarkı girişlerinde müziğin üstüne konuşur, müzik o sırada kısılır.
   Saat başı sinyali, saate göre kuşaklar, Stuttgart'ın gerçek havası, jingle, ithaf ve istekler.
   Jingle, parazit, fon müziği ve saat sinyali uygulamanın içinde üretilir (dosya yok, internet yok, para yok). */
const Radio = (() => {
  const FREQ = 98.7;
  const cfg = Object.assign({ talk: 1, oldRadio: false, voice: '', rate: 1, intro: true, ai: true, aiLimit: 2 }, LS.get('gp-radio', {}));
  const saveCfg = () => LS.set('gp-radio', cfg);
  let on = false, own = false, ready = false;
  let recent = LS.get('gp-radio-recent', []);
  let cur = null, last = null, songN = 0, outroDone = false, segBusy = false, lastPipHour = -1, lastBlock = null, prevRadioFx = null;
  let dedQ = LS.get('gp-radio-ded', []);        // { from, to, msg, id }
  const rnd = a => a[Math.floor(Math.random() * a.length)];
  const chance = p => Math.random() < p;
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  /* ---------------------------------------------------------------- Türkçe sayılar ve saat */
  const BIR = ['', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz'], ON = ['', 'on', 'yirmi', 'otuz', 'kırk', 'elli'];
  const num = n => n === 0 ? 'sıfır' : [ON[Math.floor(n / 10)], BIR[n % 10]].filter(Boolean).join(' ');
  const ACC = { bir: 'biri', iki: 'ikiyi', üç: 'üçü', dört: 'dördü', beş: 'beşi', altı: 'altıyı', yedi: 'yediyi', sekiz: 'sekizi', dokuz: 'dokuzu', on: 'onu' };
  const DAT = { bir: 'bire', iki: 'ikiye', üç: 'üçe', dört: 'dörde', beş: 'beşe', altı: 'altıya', yedi: 'yediye', sekiz: 'sekize', dokuz: 'dokuza', on: 'ona' };
  const suf = (w, T) => { const p = w.split(' '), l = p.pop(); return [...p, T[l] || l].join(' '); };
  const h12 = h => num(h % 12 === 0 ? 12 : h % 12);
  function dayPart(h) { return h < 5 ? 'gece' : h < 11 ? 'sabah' : h < 15 ? 'öğle' : h < 18 ? 'öğleden sonra' : h < 22 ? 'akşam' : 'gece'; }
  function timeWords(d = new Date()) {
    const h = d.getHours(), m = d.getMinutes();
    if (m === 0) return h === 0 ? 'Saat tam gece yarısı' : `Saat tam ${h12(h)}`;
    if (m <= 30) return `Saat ${dayPart(h) === 'gece' && h < 5 ? 'gece ' : ''}${suf(h12(h), ACC)} ${num(m)} geçiyor`;
    return `Saat ${suf(h12(h + 1), DAT)} ${num(60 - m)} var`;
  }
  function freqWords() { return 'doksan sekiz nokta yedi'; }
  const DAYS = ['pazar', 'pazartesi', 'salı', 'çarşamba', 'perşembe', 'cuma', 'cumartesi'];

  /* ---------------------------------------------------------------- kuşaklar */
  function block(d = new Date()) {
    const h = d.getHours(), wd = d.getDay();
    if (wd === 6 && h >= 18) return { id: 'stuttgart', n: 'Stuttgart Gecesi', mood: 'stuttgart' };
    if (wd === 0 && h >= 9 && h < 13) return { id: 'pazar', n: 'Pazar Kahvaltısı', mood: 'sabah' };
    if (h >= 5 && h < 10) return { id: 'sabah', n: 'Sabah Keyfi', mood: 'sabah' };
    if (h >= 10 && h < 14) return { id: 'gonul', n: 'Gönülden Gönüle', mood: 'gun' };
    if (h >= 14 && h < 18) return { id: 'ikindi', n: 'İkindi Sohbeti', mood: 'gun' };
    if (h >= 18 && h < 21) return { id: 'aksam', n: 'Akşam Üstü Arabesk', mood: 'aksam' };
    if (h >= 21 || h < 2) return { id: 'gece', n: 'Gece Yarısı Arabesk', mood: 'gece' };
    return { id: 'uykusuz', n: 'Sabaha Karşı', mood: 'gece' };
  }
  function selam(d = new Date()) {
    const h = d.getHours();
    if (h >= 5 && h < 11) return rnd(['Günaydın', 'Hayırlı sabahlar', 'Günaydın, güzel insanlar']);
    if (h >= 11 && h < 18) return rnd(['İyi günler', 'Merhabalar', 'Tünaydın']);
    if (h >= 18 && h < 22) return rnd(['İyi akşamlar', 'Hayırlı akşamlar', 'Akşamınız hayırlı olsun']);
    return rnd(['İyi geceler', 'Gecenin bu saatinde merhaba', 'Hayırlı geceler']);
  }

  /* ---------------------------------------------------------------- hava (uygulamanın Stuttgart hava verisi) */
  function weather() {
    const w = LS.get('gp-wx', null); if (!w || Date.now() - (w.at || 0) > 3 * 3600e3) return null;
    const c = w.code, t = w.t, h = new Date().getHours(), night = w.day != null ? !w.day : (h < 7 || h >= 18);
    const deg = (t < 0 ? 'eksi ' + num(-t) : num(t)) + ' derece';
    const sky = c === 0 ? (night ? 'gökyüzü açık' : 'hava güneşli') : c <= 2 ? 'parçalı bulutlu' : c === 3 ? 'gökyüzü kapalı' : c <= 48 ? 'sis var' : c <= 57 ? 'yağmur çiseliyor' : c <= 67 ? 'yağmur yağıyor' : c <= 77 ? 'kar yağıyor' : c <= 82 ? 'sağanak var' : c <= 86 ? 'lapa lapa kar yağıyor' : 'gök gürültülü sağanak var';
    const kind = c <= 2 ? 'acik' : c === 3 ? 'kapali' : c <= 48 ? 'sis' : c <= 67 || (c >= 80 && c <= 82) ? 'yagmur' : c <= 86 ? 'kar' : 'firtina';
    const flavor = {
      acik: night ? ['Yıldızlar Stuttgart\'ın üstünde, Fernsehturm ışıl ışıl.', 'Gökyüzü tertemiz, ay da bizimle.'] : ['Pencereyi açın, biraz güneş alın.', 'Böyle havada Killesberg\'de bir çay içilir.'],
      kapali: ['Bulutlar Stuttgart\'ın üstüne çökmüş, tam bir arabesk havası.', 'Hava kapalı, gönüller de biraz kapalı.'],
      sis: ['Sis Neckar\'ın üstüne çökmüş, yola çıkanlar dikkatli olsun.'],
      yagmur: ['Camlara yağmur vuruyor, şarkılar daha bir derinden geliyor.', 'Yağmurun sesi, arabeskin en iyi arkadaşıdır.', 'Şemsiyesini unutanlar, bu şarkı size gelsin.'],
      kar: ['Kar yağıyor, sobanın başına geçin, çayı demleyin.', 'Lapa lapa kar, sıcacık bir şarkı.'],
      firtina: ['Dışarısı fırtına, siz içeride kalın, biz size şarkı çalalım.']
    }[kind].concat(FM_LINES.WX[kind] || []);
    const cold = t <= 2 ? ' Soğuk var, sıkı giyinin.' : t >= 28 ? ' Sıcak bunaltıyor, bol su için.' : '';
    return `Stuttgart'ta hava ${deg}, ${sky}. ${rnd(flavor)}${cold}`;
  }

  /* ---------------------------------------------------------------- sanatçılar (bilinen lakaplar) */
  const LORE = [
    [/müslüm|muslum/i, ['Müslüm Baba', 'Babamız Müslüm Gürses'], ['Müslüm Baba söylüyor, gönüller susuyor.', 'Müslüm Baba\'nın sesi gibisi yok.']],
    [/ferdi tayfur/i, ['Ferdi Baba', 'Ferdi Tayfur'], ['Ferdi Baba geliyor, mendilleri hazırlayın.']],
    [/orhan gencebay/i, ['Orhan Baba', 'Orhan Gencebay'], ['Bağlamanın ustası Orhan Baba geliyor.']],
    [/tatl[ıi]ses/i, ['İmparator', 'İbrahim Tatlıses'], ['İmparator geliyor, sesi biraz açın.']],
    [/bergen/i, ['Bergen', 'Acıların Kadını Bergen'], ['Acıların Kadını Bergen söylüyor.']],
    [/kibariye/i, ['Kibariye'], ['Kibariye\'nin o yanık sesi.']],
    [/emrah/i, ['Emrah'], []],
    [/azer b[üu]lb[üu]l/i, ['Azer Bülbül'], ['Azer Bülbül geliyor, dertliler toplansın.']],
    [/hakk[ıi] bulut/i, ['Hakkı Bulut'], []],
    [/[üu]mit besen/i, ['Ümit Besen'], []],
    [/cengiz kurto[ğg]lu/i, ['Cengiz Kurtoğlu'], []],
    [/mahsun/i, ['Mahsun Kırmızıgül'], []]
  ];
  function artistName(s) {
    const a = (s.artist || '').trim(); if (!a) return '';
    for (const [re, names] of LORE) if (re.test(a)) return chance(0.5) ? rnd(names) : a;
    return a;
  }
  function artistLore(s) { const a = s.artist || ''; for (const [re, , lines] of LORE) if (re.test(a) && lines.length) return rnd(lines); return null; }
  const title = s => (s.title || 'isimsiz bir parça').replace(/\s*[\(\[].*?(official|video|klip|audio|lyric|hd|remaster|şarkı sözü).*?[\)\]]/ig, '').trim();

  /* ---------------------------------------------------------------- spikerin cümleleri */
  function introLine(s) {
    const a = artistName(s), t = title(s), b = block(), nm = App.userName;
    const both = a ? `${a}, ${t}` : t;
    const L = [
      `Şimdi sırada… ${both}.`, `Sıradaki parçamız, ${both}.`, `${both}. Buyrun efendim!`,
      `Dinliyoruz… ${both}.`, `Şimdi öyle bir parça geliyor ki… gönlü yanık olanlara gelsin. ${both}.`,
      `Ve şimdi… ${both}! Sesi biraz açın.`, `Bu parça hepimize gelsin. ${both}.`,
      `Lafı uzatmayalım. ${both}!`, `Yolda olanlara, eve dönenlere… ${both}.`,
      `Ah be dostlar… Bu şarkıyı ne çok dinledik. ${both}.`, `Hazır mısınız? ${both} geliyor!`
    ];
    if (b.mood === 'gece') L.push(`Gecenin bu saatinde uyuyamayanlar için: ${both}.`, `Gece uzun, dert uzun. ${both}.`, `Işıkları kısın. ${both}.`);
    if (b.mood === 'sabah') L.push(`Çaylar demlendiyse başlıyoruz. ${both}.`, `Güne güzel bir parçayla devam: ${both}.`);
    if (b.mood === 'stuttgart') L.push(`Bad Cannstatt'tan Hemmingen'e bütün Stuttgart'a: ${both}.`, `Bu şehirde büyüyen herkese gelsin. ${both}.`);
    if (b.mood === 'aksam') L.push(`İşten dönenlere, yolda olanlara: ${both}.`);
    FM_LINES.INTRO.forEach(x => { if (a || x.indexOf('{A}') < 0) L.push(x.split('{B}').join(both).split('{A}').join(a).split('{T}').join(t)); });
    let line = rnd(L);
    const lore = artistLore(s); if (lore && chance(0.45)) line = lore + ' ' + (a ? t : both) + '.';
    if (nm && chance(0.08)) line = `${nm}, bu da senin için. ` + line;
    return line;
  }
  // 500 hazır anons (Claude çalışmazken ya da kapalıyken kullanılır)
  const FM_LINES = {"G": {"gece": ["Gece yarısını geçtik dostlar, şehir sustu, şarkılar konuşsun.", "Bu saatte uyanık olanlar birbirini tanır; selam olsun hepinize.", "Stuttgart'ın ışıkları tek tek sönüyor, bizim lambamız yanık.", "Gece vardiyasından çıkanlar, kapıyı yavaş kapatın, çocuklar uyuyor.", "Gecenin en güzel tarafı ne biliyor musunuz? Kimse acele etmiyor.", "Bir çay daha koydum kendime, siz de koyun, gece uzun.", "Şimdi kulaklıklar takılsın, ses biraz kısılsın, dert biraz açılsın.", "Uyku tutmayanlar kulübüne hoş geldiniz, üyelik ücretsiz.", "Gecenin bu saatinde telefonlar sessizde, gönüller açıkta.", "Bir yerde biri camdan dışarı bakıyor şu an; bu şarkılar ona.", "Gece, insanın kendisiyle baş başa kaldığı saattir dostlar.", "Yarın erken kalkacak olanlar, bir şarkı daha, sonra yatağa.", "Sokaklar boş, Königstraße boş, ama bu frekans dolu.", "Gece otobüsünde olanlara selam, şoför ağabeye de selam.", "Gece kuşları uyanık, biz de uyanığız, eksik olan sadece uyku.", "Bu saatte çalınan şarkılar başka yere dokunur, bilirsiniz.", "Kimi kitap okuyor, kimi tavanı izliyor, kimi bizi dinliyor.", "Saat ilerledikçe sesimi biraz kısıyorum, uyuyanları uyandırmayalım.", "Gecenin karanlığı korkutmasın, sabah her zaman gelir.", "Bir mum yakın, bir şarkı açın, gerisini gece halleder.", "Uyumadan önce son bir şarkı derken üçüncüsüne geldiysek, normaldir.", "Bu gece de biz birbirimize yoldaşız dostlar.", "Pencereler kapalı, perdeler çekili, radyo açık; tam olması gerektiği gibi.", "Şu an Stuttgart'ta kaç kişi uyanık, bilmiyorum; ama hepsi bizimle.", "Gece yarısı düşünceleri ağır olur; biraz şarkıya yükleyelim.", "Hastanede nöbette olanlara, fırında hamur yoğuranlara selam olsun.", "Bu saatte kalp biraz daha yüksek sesle konuşur, dinleyin.", "Gece, gündüz söyleyemediklerimizi söyleme saatidir.", "Uykunuz kaçtıysa kızmayın, belki de bu şarkıyı duymanız gerekiyordu.", "Şehrin uğultusu dindi, bir tek bizim plak dönüyor.", "Gecenin bu saatinde telefon ekranında beklemeyin, mesaj gelmez; şarkı gelir.", "Gece yarısı arabeski, gündüz arabeskinden ağır basar.", "Saat kaç olursa olsun, burası açık; çay sıcak, plak hazır.", "Uyuyamayanlar için Gönül FM gece boyu nöbette.", "Yorgun gözler, açık kulaklar; işte gecenin dinleyicisi.", "Bu saatte balkona çıkıp bir nefes alanlar, üşümeyin.", "Gece sessizliğinde bir şarkı, bin söze bedeldir.", "Bir dertli bir dertliyi bu saatte bulur derler; buluşma yeri burası.", "Saat geç oldu ama gönül erken pes etmez.", "Ay bu gece Stuttgart'ın üstünde, bizim stüdyoya da vuruyor.", "Gece yürüyüşündeyseniz, Neckar kıyısında ayağınıza dikkat edin.", "Bu saatte yolda olan taksiciler, sizin için de çalıyoruz.", "Uykusuzluğun ilacı bulunmadı ama arabesk iyi bir yol arkadaşı.", "Gecenin bu saatinde sesler büyür; buzdolabı bile şarkı söyler.", "Biraz daha dinleyelim, sonra herkes kendi rüyasına.", "Gece yarısı düşündüklerinizi sabah ciddiye almayın; şarkıları alın ama.", "Şimdi ışıkları kısın, gerisini bize bırakın.", "Gecenin bu saatinde telefonu bırakın, sadece dinleyin.", "Bu saatlerde şarkı sözleri sanki bizim için yazılmış gibi gelir.", "Kimse görmüyor, rahat olun; istediğiniz kadar eşlik edin.", "Gece serinliği camdan giriyor, battaniyeyi unutmayın.", "Uyumak isteyenlere ninni, uyanık kalmak isteyenlere yoldaş.", "Bu saatte stüdyoda bir ben varım, bir de plaklar.", "Gece uzun ama şarkılar daha uzun, merak etmeyin.", "Şu an bir yerde biri kendi kendine mırıldanıyor; ses ver, duyalım.", "Gece yarısını geçince saatlere bakmayın, şarkılara bakın.", "Gecenin bu saatinde nostalji bedava, dağıtıyoruz.", "Bu şehir gündüz koşturur, gece dinlenir; biz de dinlenelim.", "Kim bilir şu an kaç kişi aynı şarkıyı mırıldanıyor.", "Gece, en samimi sohbetlerin saatidir; buyurun, sohbetteyiz.", "Sabah çok uzakta değil, ama acele yok.", "Bu saatte bir şarkı bazen bir dosttan daha iyi dinler.", "Uykusuz gecelerin müdavimleri, yerleriniz hazır.", "Gece kapandı üstümüze, plak açıldı önümüze.", "Gecenin yarısı geride kaldı, diğer yarısı şarkılarla geçsin.", "Yorganın altından dinleyenler, sizi görüyorum; şaka şaka.", "Bu saatte kahve içmeyin dostlar, ıhlamur için.", "Sessizliği bozmadan, usulca devam ediyoruz.", "Gece yarısının dertlileri, dertlerinizi plağa bırakın, sabaha hafiflersiniz.", "Şehir uyurken biz nöbetteyiz; Gönül FM gece yayınında.", "Saat ilerledi ama kimse kalkmıyor; anlaşılan bu gece uzun sürecek.", "Gece yarısı kahvaltısı yapanlar var mı? Menemen bu saatte daha güzel olur.", "Uykusu kaçanlar, koyun saymayı bırakın, şarkı sayın.", "Bu saatte buzdolabının ışığı bile romantik geliyor, değil mi?", "Gece nöbetindeki hemşirelere, doktorlara, bekçilere; eliniz dert görmesin.", "Şehir uyudu, sokak lambaları nöbette, biz de onlarla beraberiz.", "Bir şarkı daha dedik, saat iki oldu; olur böyle şeyler.", "Gece yarısı mesaj atmadan önce iki kere düşünün, üç kere de şarkı dinleyin.", "Gece trafiği yok, düşünceler serbest dolaşıyor.", "Bu saatte çaydanlığın sesi bile şarkı gibi geliyor.", "Uyuyamıyorsanız dert etmeyin; gece de sizin, şarkı da sizin.", "Gece yarısının sessizliği, bir plak cızırtısıyla bozulur ancak.", "Yatakta dönüp duranlar, şu şarkıda biraz durun.", "Bu saatlerde insan eski fotoğraflara bakar; bakın ama ağlamayın.", "Gece, hesapların değil hatıraların saatidir.", "Şu an bir pencerede ışık yanıyorsa, o ışık bizi dinliyor.", "Gecenin ikisinde kimse acele etmez, biz de etmiyoruz.", "Bu saatte yazılan mesajlar sabah okunmamalı; şarkılar ama dinlenmeli.", "Gece kuşları, nöbetçiler, âşıklar ve biz; tam kadro buradayız.", "Gece yarısı otobüsü boş geçiyor, şoför ağabey tek başına; ona da selam.", "Yorgan sıcak, oda karanlık, ses kısık; ideal arabesk ortamı.", "Gecenin bu saatinde dertler büyür, şarkılar onları küçültür.", "Bu saatte ses kısmak bir nezakettir; ama gönlü kısmayın.", "Uykusuzların ortak dili var: iç çekmek. Biz de çektik bir tane.", "Bu saatte telefon şarj olurken siz de şarj olun.", "Gece, dünyanın en dürüst saatidir; kimse rol yapmaz.", "Bir yerde biri şu an kendine çay koyuyor, şekerini de iki atıyor.", "Gece yarısı tost yapanlar, peyniri bol koyun.", "Bu saatte radyo dinleyen herkes biraz şairdir.", "Kapının önünden geçen son araba da gitti, sessizlik bizim.", "Gecenin bu saatinde dertler sıraya girer; tek tek dinliyoruz.", "Ay ışığı perdeden sızıyor, şarkı da kulaktan.", "Uyanık kalmanın da bir güzelliği var, özellikle bu şarkılarla.", "Gece uzadıkça çay koyulaşır, şarkılar ağırlaşır.", "Bu gece kimin aklı kimde, şarkılar biliyor.", "Saatin tik takları ile darbukanın düm tekleri yarışıyor.", "Gece yarısı plak dinlemek, eski bir dostla konuşmak gibidir.", "Bu saatte gelen her şarkı bir mektup gibidir.", "Uykudan önceki son şarkı her zaman en güzelidir.", "Gece vardiyasındaki fabrika işçilerine, makinelerin başındakilere selam.", "Bu saatte balkonda sigara içenler, bırakın artık o zıkkımı.", "Gece yarısı düşünceleri sabah hiç o kadar ciddi görünmez.", "Biraz daha uyanık kalın, en güzel şarkılar gece çalar.", "Bu saatte biri de karşı balkonda uyanık, belki de bizi dinliyor.", "Gecenin sessizliğinde kalbin sesi daha net duyulur.", "Bu saatte acıkmak normal; bir dilim ekmek, biraz peynir, yeter.", "Gece yarısı arabeskinin bir kuralı var: dertli olmayan da dertlenir.", "Uykusuzluk çekenlere: yarın erken yatarsınız, bu gece bizimlesiniz.", "Gece dediğin, yıldız, çay ve iyi bir plak.", "Şu an gökyüzü açıksa pencereden bir bakın, yıldızlar yerinde.", "Gecenin bu saatinde komşular uyuyor; sesi kısın, gönlü açın.", "Bu saatte çalan telefon ya kötü haberdir ya eski sevgili; ikisine de açmayın.", "Gecenin karanlığı şehri örttü, biz de şarkıyla örtüyoruz.", "Bu saatte yolda olan kamyoncu ağabeylere, A81'de dikkatli sürün.", "Gecenin bir yarısı, bir şarkının ortası; tam yerindeyiz.", "Uyuyanlar uyusun, uyumayanlar bizimle.", "Bu saatte düşünmek serbest, kızmak yasak.", "Gece yarısı insanın içinden konuşmak gelir; konuşun, dinliyoruz.", "Gecenin en karanlık anı şafaktan hemen öncedir, sabredin.", "Şimdi ses biraz daha kısık, söz biraz daha derin.", "Bu saatte bir şarkı, bir sırdaş gibidir; kimseye söylemez.", "Gece çalışan fırıncılar, yarın sabahın ekmeği sizin elinizde.", "Bu saatte Hauptbahnhof bile sessiz; bir tek biz konuşuyoruz.", "Gece yarısının yalnızları, yalnız değilsiniz.", "Kulaklıkla dinleyenler, sesi çok açmayın, kulaklarınız da uyusun.", "Gecenin bu saatinde biraz geçmişe dalmak serbest.", "Her gece aynı saatte bizi açanlar var, biliyoruz; sağ olun.", "Uykusu gelmeyenlere bir tavsiye: ılık süt, bir de bu şarkı.", "Gecenin bu saatinde sözler değil, iç çekişler konuşur.", "Bu saatte şehrin üzerinden geçen uçaklar bile sessiz.", "Gece vakti dert dinleyen radyo, her eve lazım.", "Bu gece hesap yapmayın, defteri kapatın, şarkıyı açın.", "Saat üç; ne gece ne sabah. Tam arabesk saati.", "Bu saatte kim ne yapıyor bilmem ama biz plak çeviriyoruz.", "Gecenin ortasında bir şarkı, insanın içine bir mum yakar.", "Uyumadan önce dua edenler, bizi de unutmayın.", "Gece yarısı acıkanlara: buzdolabındaki dolmayı gördük, afiyet olsun.", "Bu saatte çok düşünmek yorar; biraz da şarkıya bırakın.", "Gecenin sessizliğine saygıyla, usulca bir parça.", "Bu saatte dinleyenler arasında öğrenciler varsa: yarın sınav varsa yatın!", "Gece, sabaha hazırlıktır; iyi hazırlanın.", "Uyku gelmezse zorlamayın, şarkı gelir.", "Gecenin bu saatinde biri sizi düşünüyor olabilir; siz de birini düşünün.", "Bu saatte camı açıp temiz hava alın, kafanız rahatlar.", "Gece, yorgun kalplerin dinlenme yeridir.", "Bu saatte radyo açık uyuyanlar, rüyanızda bizi duyacaksınız.", "Gece yarısı dinlenen şarkılar unutulmaz.", "Saat geç ama hiçbir şey için geç değil.", "Bu gece biraz hüzün, biraz tebessüm; ikisi de bizden.", "Gecenin bu saatinde Neckar bile yavaş akıyor sanki.", "Bu saatte yollar boş, ama gönül yolları hep açık.", "Gece mesaisi biten polislere, itfaiyecilere selam; iyi ki varsınız.", "Bu saatte yatağa girip tavana bakanlar, tavanda bir şey yok, şarkıya bakın.", "Gecenin bir yerinde bir şarkı hep sizi bekler.", "Bu saatte mutfakta çay demleyen ellere sağlık.", "Gece uzun, ama yalnız değil.", "Bu saatte telefonun ışığı göz yorar; ekranı kapatın, kulağı açın.", "Gece yarısı kendinize iyi davranın, kimse görmüyor ama siz biliyorsunuz.", "Bu saatte biraz duygusallaşmak normal, utanmayın.", "Gece, en eski şarkıların en yeni dinleyicilerini bulur.", "Bu saatte kimse kimseye kızgın değil, herkes biraz yorgun.", "Gecenin yarısında bir arabesk, yarı yolda bir dost gibidir.", "Bu saatte çalan her şarkıya bir dilek tutun.", "Gece serinliği odaya doldu, çorapları giyin.", "Bu saatte düşünülen her şey biraz daha büyük görünür; büyütmeyin.", "Gece yarısı birlikte olduğumuz herkese teşekkür.", "Uyanık kalanların gecesi uzun, ama şarkısı bol.", "Bu saatte stüdyonun camından şehrin ışıkları görünüyor; çok güzel.", "Gecenin bu vaktinde şarkılar yavaşlar, kalp de yavaşlasın.", "Bu saatte söylenmeyen sözler şarkılarda saklı.", "Gece, gündüzün söyleyemediklerini fısıldar.", "Bu saatte kimseye borcumuz yok; ne zamana ne yarına.", "Gece yarısı uyanıp su içmeye kalkanlar, radyoyu da açmışsınız, güzel.", "Bu saatte tek başına araba kullananlar, dikkat; uyku tehlikelidir, mola verin.", "Gecenin bu saatinde Fernsehturm'un ışığı yanıp sönüyor, bizim gibi nöbette.", "Bu saatte gelen şarkılar, sanki tam o an için yazılmış.", "Gece, kimin kim olduğunu gösterir; uyanık olanlar dertlidir.", "Bu saatte kahkaha atmak da serbest, ağlamak da.", "Gece yarısı bir parça daha, sonra bir parça daha.", "Bu saatte sessizce dinleyenleri de duyuyoruz.", "Gecenin ortası, plağın ortası, hayatın ortası.", "Bu saatte söylenen ninniler şarkıya dönüşür.", "Gece; çay, plak ve sabır demektir.", "Bu saatte uyuyamayan anneler, bebekler uyusun, siz de dinlenin.", "Gecenin bu kısmı en sevdiğim kısım; kimse acele etmiyor.", "Bu saatte rüzgâr cama vuruyor, biz plağa.", "Gecenin bir saatinde, bir şarkının içinde buluşalım.", "Bu saatte yürüyüşe çıkanlar, dikkatli olun, yanınıza ışık alın.", "Gece yarısı gelen ilhamı kaçırmayın; yazın bir kenara.", "Bu saatte Stuttgart'ın tepelerinden şehir ışıl ışıl görünür.", "Gece, çok konuşanı susturur, az konuşanı konuşturur.", "Bu saatte dinleyen herkesle aramızda sessiz bir anlaşma var.", "Gecenin bu saatinde şarkıya bir de siz eşlik edin, ama fısıltıyla.", "Bu saatte kahve içenler, yarın uyuyamazsınız, haberiniz olsun.", "Bu saatte bir şarkı bir ömür kadar uzun gelir bazen.", "Gecenin sessizliği bir hediye; kıymetini bilin.", "Bu saatte kimse kimseyi yargılamaz, rahat olun.", "Gece, eski defterlerin açıldığı saattir; açın ama yırtmayın.", "Bu saatte dertleri plağa bırakıp hafifleyenler, aferin.", "Gece yarısı arabeski, sabah kahvaltısından bile önemli.", "Bu saatte uyanık olan herkes biraz kardeştir.", "Gecenin bu saatinde ses tonumu bile kıstım, fark ettiniz mi?", "Bu saatte kalbin ritmi darbukaya uyar.", "Gece, şarkıların evidir; misafir değil, ev sahibisiniz.", "Bu saatte bir şarkıya kızmak olmaz; hepsi sizin için.", "Gece yarısı herkesin bir hikâyesi vardır, şarkılar onları anlatır.", "Bu saatte gökyüzüne bakan herkes aynı ayı görüyor.", "Gecenin bu saatinde biraz daha samimiyiz, değil mi?", "Bu saatte işten dönen garsonlara, aşçılara selam; ayaklarınız dinlensin.", "Gece bitecek, dert bitecek mi bilinmez; şarkılar bitmeyecek, o kesin.", "Bu saatte mırıldanmak bile terapidir.", "Gece yarısı plakları başka döner, inanın.", "Bu saatte hayallere dalanlar, dalın ama boğulmayın.", "Gecenin bu saatinde şehrin üstünde bir sükûnet var.", "Bu saatte sıcak bir yatak, büyük nimet; şükredelim.", "Gece yarısı birini özlemek, en eski arabesk temasıdır.", "Bu saatte sevdiklerinizi bir düşünün, onlar da sizi düşünüyor.", "Gecenin bu saatinde telaş yok, mesai yok, sadece biz varız.", "Bu saatte bir şarkı yeter, fazlası da güzel.", "Gece, hatıraların uyandığı saattir.", "Bu saatte düşünceleri bir kenara koyun, sabah toplarsınız.", "Gece yarısı, kalbin en çok konuştuğu saattir.", "Bu saatte bir türlü uyuyamayan çocuklara masal değil, şarkı.", "Gecenin ortasında ışığı yanan tek pencere sizinki olabilir.", "Bu saatte yollarda olan taksicilere: müşteriniz bol, yolunuz açık olsun.", "Gece yarısı kimin aklı karışıksa, bu şarkı biraz toparlar.", "Bu saatte sessiz olun ama sessiz kalmayın.", "Gecenin bu saatinde, kalp kırıklarına iyi gelen bir parça.", "Bu saatte kim uyanıksa, Gönül FM onunla.", "Gece, şarkıların en derin anlamını bulduğu yerdir.", "Bu saatte saymayın saatleri, sayın şarkıları.", "Gecenin bu saatinde ruhumuz biraz dinlensin.", "Bu saatte gözler yorgun, kulaklar dinç.", "Gece yarısı bir şarkı, bir dua gibidir.", "Bu saatte üşüyenler, çayınızı tazeleyin.", "Gecenin bu saatinde arabeskin tadı bir başka.", "Bu saatte bize eşlik eden herkes, bu gecenin kahramanıdır.", "Gece yarısı eğer bir şeyler ters gittiyse, sabah düzelir.", "Bu saatte söyleyecek söz kalmadıysa, şarkı var.", "Gecenin bu anında kimse kimseyi kırmasın.", "Bu saatte sokağın kedileri bile uyudu.", "Gece yarısı, insanın kendine en yakın olduğu saattir.", "Bu saatte dinlenen şarkı, gündüz dinlenenden iki kat güzeldir.", "Gecenin karanlığında bir şarkı, bir fener gibidir.", "Bu saatte kimse sizi aramaz; rahatça dinleyin.", "Gece yarısı uyanık kalanlara özel bir parça daha geliyor.", "Bu saatte söz yok, sadece his var.", "Gecenin bu saatinde şehrin nabzı yavaş atıyor.", "Bu saatte çalışanlara kolay gelsin, uyuyanlara iyi uykular.", "Gece yarısı dertlenmek de bir alışkanlık; tatlı bir alışkanlık.", "Bu saatte bir şarkı, eski bir mektup gibi okunur.", "Gecenin bu kısmında herkes biraz şair, biraz filozof.", "Bu saatte bir de yağmur yağsa tam olurdu.", "Gece, insanın en dürüst halidir; şarkılar da öyle.", "Bu saatte bize kulak verenlerin hepsine teşekkür.", "Gecenin ortasında bir şarkıyla buluşmak ne güzel.", "Bu saatte düşündüğünüz o kişi, belki de aynı şarkıyı dinliyor.", "Gece yarısı birlikte dinlemek, uzaktan sarılmak gibidir.", "Bu saatte gelen her nota, kalbe bir dokunuş.", "Gecenin bu saatinde, kimse kimseye yabancı değil.", "Bu saatte sabahı beklemek de güzel, bizimle bekleyin.", "Gece yarısının en güzel tarafı: hiçbir şey zorunlu değil.", "Bu saatte gönül radyosu açık, frekans sabit.", "Gecenin bu anında, plağın iğnesi kalbimize değiyor.", "Bu saatte yalnız kalanlara: telefonu açın, bir dostu arayın; sabah olunca tabii.", "Gece uzar, plak döner, biz buradayız.", "Gece yarısı bir bardak ıhlamur, yanında bu şarkı; doktor tavsiyesi.", "Bu saatte gökyüzünde bir yıldız kayarsa, dileğinizi tutun.", "Gecenin bu saatinde mahallenin tek açık ışığı bizim stüdyo olabilir.", "Uykuyla uyanıklık arasında bir şarkı, en tatlı şarkıdır.", "Bu saatte kalbinizi kıran kim olursa olsun, sabah geçecek.", "Gece yarısı plak dinleyenler kulübü toplandı, gündem: arabesk.", "Bu saatte yorganı başına çekip dinleyenler, sizi anlıyoruz.", "Gece çok sessizse bir şarkı açın; sessizlik de arkadaş ister.", "Bu saatte eski bir mektubu okuyanlar, dikkatli okuyun; kalp hassas.", "Gece yarısı şehirde dolaşan son tramvaya el sallayın.", "Bu saatte kim kimi özlüyorsa, bu şarkı aracı olsun.", "Gecenin bu saatinde düşünceler pijamalı dolaşıyor.", "Bu saatte yatağın soğuk tarafına geçmek, küçük bir mutluluktur.", "Gece yarısı ağlamak da olur, gülmek de; ikisi de insanı hafifletir.", "Bu saatte bir kedi pencerenizin önünden geçiyorsa, o da dinliyor.", "Gecenin bu saatinde Stuttgart'ın tepeleri karanlıkta uyuyor.", "Bu saatte dertleri saymak yerine nimetleri sayın.", "Gece yarısı bir şarkı, yarım kalmış bir sohbeti tamamlar.", "Bu saatte ses tonumuz kısık ama gönlümüz kocaman.", "Gecenin bu saatinde, biz ve siz; başka kimse yok.", "Bu saatte saatlerin ne dediğine bakmayın, kalbinizin ne dediğine bakın.", "Gece yarısı uyanık kalmanın bir ödülü var: bu şarkı."], "sabah": ["Günaydın Stuttgart, kalkın bakalım, çaylar demlendi.", "S-Bahn'a yetişmeye çalışanlar, koşmayın; bir sonraki de gelir.", "Sabah sabah arabesk dinleyen kişi güne sağlam başlar.", "Pencereyi açın, temiz havayı alın, sonra şarkıyı açın.", "Kahvaltı sofrasında simit yoksa brötchen de olur, mühim olan muhabbet.", "Bugün güzel bir gün olacak, hissediyorum dostlar.", "Erken kalkan yol alır derler; yol alırken de bizi dinler.", "Okula gidenler, çantanızı unutmayın; işe gidenler, anahtarınızı.", "Sabahın ilk çayı başka olur, ilk şarkısı da.", "Günaydın Hemmingen, günaydın Bad Cannstatt, günaydın bütün Stuttgart.", "Gözler daha tam açılmadıysa sorun yok, kulaklar açık ya.", "Sabah trafiğine takılanlar, sabır; şarkılar sizinle.", "Bugünün planı basit: iyi şarkılar, iyi insanlar.", "Uykulu gözlere bir parça neşe getirelim.", "Sabah ezanı, sabah kuşları, sabah çayı; sonra da biz.", "Alarmı üç kere erteleyenler, kızmıyoruz, anlıyoruz.", "Bugün kendinize iyi davranın, hak ediyorsunuz.", "Fırından yeni çıkmış ekmek kokusu gibi bir sabah dileriz.", "Sabahları biraz yavaş başlayın, gün zaten hızlanacak.", "Otobüs durağında bekleyenler, biraz da bizimle bekleyin.", "Kahvaltıyı atlamayın, babanız da öyle derdi.", "Yeni bir gün, yeni bir sayfa; kalemi elinize alın.", "Sabah güneşi Neckar'ın üstüne vurmuş, değmeyin keyfine.", "Bugün kimin doğum günü varsa, Gönül FM'den kutlama.", "Ders çalışanlar, sınava girenler; kolay gelsin, aklınız açık olsun.", "Erkenciler kulübünün üyeleri, size özel bir şarkı geliyor.", "Sabah sabah dert yanmayalım, akşama saklayalım.", "Pazara gidenler, domatesleri seçerek alın.", "Günün ilk saatleri en değerli saatlerdir, iyi değerlendirin.", "Sabah rüzgârı serin, ceketinizi alın.", "Uyandınız mı? Uyandınız. O zaman başlayalım.", "Sabahın bu saatinde neşeli bir parça iyi gider.", "Bugün birine güzel bir söz söyleyin, karşılığını göreceksiniz.", "Bir bardak çay, iki dilim peynir, bir de güzel şarkı; sabah tamam.", "İşe yürüyerek gidenler, adımlarınızı şarkıya uydurun.", "Sabahları şehir başka güzel; Schlossplatz bile daha sakin.", "Erken çıkan esnafa selam, dükkânlarınız bereketli olsun.", "Gün doğarken yeni umutlar da doğar dostlar.", "Sabahın en büyük düşmanı alarm, en iyi dostu çay.", "Sabah koşusuna çıkanlar, helal olsun, biz buradan alkışlıyoruz.", "Haftanın ortasındaysak bile, sabah güzel başlayabilir.", "Dünün yorgunluğunu dünde bırakın, bugün yepyeni.", "Bugün de birbirimize iyi davranalım, gerisi kolay.", "Sabah radyosu açıksa ev canlıdır derler, sizin ev canlı.", "Kalkın dostlar, gün sizi bekliyor.", "Sabahın ilk ışıklarıyla birlikte ilk şarkımız.", "Güne bir tebessümle başlamak bedava, deneyin.", "Elinizdeki çayı soğutmayın, bu şarkı onu ısıtır.", "Bugün kendinize bir iyilik yapın; mesela bu şarkıyı sonuna kadar dinleyin.", "Günaydın diyorum, dönüp günaydın deyin, duyuyorum.", "Sabah sabah sevdiklerinize bir mesaj atın, gün güzelleşsin.", "Yeni günün ilk saatlerinde Gönül FM yanınızda.", "Bugün havası nasıl olursa olsun, gönül havası güzel olsun.", "Sabahları şarkı söyleyen insan, akşam yorgun dönmez.", "Hayırlı sabahlar, hayırlı işler, bol kazançlar.", "Mutfakta çay demlenirken biz de şarkıyı demliyoruz.", "Sabahın tazeliği şarkılara da geçiyor sanki.", "Bugün de buradayız, siz de buradasınız; ne güzel.", "Erken uyanan şehir, Stuttgart; günaydın canım şehrim.", "Uyku mahmurluğunu bir şarkıyla atalım.", "Sabahın ilk saatlerinde şehir yeni doğmuş gibi.", "Ekmeği alıp eve dönenler, sıcakken yiyin.", "Bugün size güzel haberler gelsin.", "Sabah sabah bir kahkaha atın, gün açılsın.", "Okul servisini bekleyen çocuklara selam.", "Günaydın! Gözler açıldı mı, yoksa hâlâ bir tanesi kapalı mı?", "Sabahın köründe kalkanlar, sizin adınıza gurur duyuyoruz.", "Bugün pazartesi değilse şükredin, pazartesiyse bu şarkıya sarılın.", "Çay ocağa kondu mu? Biz de plağı koyduk.", "Sabah sabah aynaya bakıp gülümseyin; o yüz bugün iş görecek.", "Kahvaltıda zeytin, peynir, domates; yanında da arabesk. Tamam.", "Okul yolundaki gençler, kulaklıkla dinliyorsanız trafiğe dikkat.", "Bugünün sloganı: önce çay, sonra dünya.", "Sabahları mutfakta dans edenler var mı? Var, biliyoruz.", "S-Bahn peronunda bekleyenler, bir şarkı boyu sabır.", "Günaydın Feuerbach, günaydın Zuffenhausen, günaydın Vaihingen!", "Uyku gözlerinden akıyorsa, bir bardak soğuk su iyi gelir.", "Bu sabah kendinize bir iyilik yapın: telefona değil pencereye bakın.", "Sabahları erken kalkmak zor ama sabah şarkıları buna değer.", "Bugün yüzünüzü asmayın, gün zaten bulutlu olabilir.", "Ekmek arası peynir, cebinde toplu taşıma bileti; hazırsınız.", "Sabah kahvesi içenler, biraz da çaya şans verin.", "Bugün yapılacaklar listesinin en başına bir tebessüm yazın.", "Günaydın anneler; kahvaltıyı hazırlayan ellere sağlık.", "Sabah servisine yetişemeyenler, koşmayın, düşersiniz.", "Erkenden işe çıkan temizlikçilere, postacılara selam.", "Sabah sabah güzel bir haber: bugün de buradayız.", "Kalkın bakalım, gün kendi kendine başlamaz.", "Bu sabah bir de güneş görünürse tadından yenmez.", "Sabahları ilk iş radyoyu açanlar, siz bizim en kıymetlilerimizsiniz.", "Kahvaltı yapmadan çıkmayın; aç karnına dert bile çekilmez.", "Bugün hangi gün olursa olsun, güzel bir gün olsun.", "Sabah sabah arabaya binenler, camların buğusunu silin.", "Günaydın diyen herkese yüz kere günaydın.", "Sabah mesaisi başlıyor, eller işe, gönül şarkıya.", "Bu sabah komşunuza bir günaydın deyin, belki o da size der.", "Sabahın ilk ışığı Fernsehturm'a değdi bile.", "Alarm çaldı, siz kalktınız; bu bile bir zafer.", "Sabahları biraz geç kalanlar, saati beş dakika ileri alın.", "Bugün kimseye kızmak yok, sabahtan söz verelim.", "Sabah çayının ilk yudumu, günün en güzel anıdır.", "Bu sabah Stuttgart'ın üstünde ince bir sis var, ne güzel.", "Günaydın gençler; ders kitaplarınızı unutmayın.", "Sabahları neşeli bir şarkı, bütün günün havasını belirler.", "Bugün de bir şeyler başaracaksınız, inanın.", "Sabah sabah aklınıza gelen ilk kişiye bir mesaj atın.", "Kahvaltı masasında aile toplanmışsa, ne mutlu size.", "Sabah yürüyüşüne çıkanlar, Rosensteinpark'ta kuşlar sizi bekliyor.", "Uyandığınızda başınız ağrıyorsa, su için, biraz da hava alın.", "Bugünün en önemli işi: kendinizi üzmemek.", "Sabahın tazeliğinde her şey mümkün gibi görünür.", "Günaydın esnaf; kepenkler açılsın, kazançlar bol olsun.", "Sabahları bir yudum çay, bir dilim simit; Stuttgart'ta da olur.", "Bugün kimin işi zor, bu şarkı onun.", "Sabah sabah kahkaha atanlar, enerjinizi bize de gönderin.", "Uyku mahmurluğunu atmak için bir parça hareketli şarkı.", "Günaydın, bugün kendinize iyi bakın.", "Sabah işe yetişmeye çalışanlar, kahvenizi dökmeyin.", "Bu sabah hava ne olursa olsun, gönülde güneş var.", "Sabahları kuşlar ötüyorsa, gün güzel geçer derler.", "Erken kalkan şehir Stuttgart, sabahın beşinde bile hareket var.", "Günaydın Ludwigsburg, günaydın Esslingen, günaydın Böblingen.", "Sabah sabah bir dua, bir şükür, bir de şarkı.", "Bugün ilk defa bir işe başlayanlara bol şans.", "Kahvaltıda yumurtayı nasıl seviyorsunuz? Biz rafadan.", "Sabah servis şoförlerine, otobüs şoförlerine kolaylıklar.", "Bu sabah yüzünüzü yıkayın, gözünüzü açın, kulağınızı bize verin.", "Günün ilk saatleri planlama saatidir; plan yapın ama yorulmayın.", "Sabahları neşeli olmak zor ama imkânsız değil.", "Bugün size bir sürpriz olacakmış gibi hissediyorum.", "Sabah çayına limon koyanlar, biz sizi de seviyoruz.", "Günaydın şantiye işçileri; baret, eldiven, bir de güzel şarkı.", "Sabah ilk iş pencereyi açın, odanın havası değişsin.", "Bugün size zor gelen bir şey varsa, önce onu yapın; gerisi kolay.", "Sabahın erken saatinde Stuttgart'ın tepeleri ne güzel görünür.", "Kahvaltıda annenizin reçeli varsa, bugün şanslı gününüz.", "Sabah şarkısı dediğin hafif olur, neşeli olur; buyrun.", "Bugün yolda tanımadığınız birine yardım edin, iyi hissedeceksiniz.", "Günaydın öğrenciler; sınavınız varsa şimdiden başarılar.", "Sabah sabah dertlenmek yok, dert akşam saatine kaldı.", "Bu sabah kendinize güzel bir giyinin, bugün sizin gününüz.", "Sabahları ilk olarak su içmek sağlığa iyi gelir, söylemiş olalım.", "Günaydın diyen sesimiz ulaşsın Hemmingen'den Fellbach'a kadar.", "Sabah sabah yağmur varsa, şemsiyeyi kapının yanına koyun.", "Bugün kimin için kalktınız? Kendiniz için kalkın.", "Sabahın ilk şarkısı umut, ikincisi neşe, üçüncüsü arabesk.", "Kahvaltı sofrasında çay bardaklarının şıngırtısı, ne güzel ses.", "Günaydın fırıncılar; bütün şehir sizin ekmeğinizle uyanıyor.", "Sabah koşusu yapanlar, nefesinizi şarkıya uydurun.", "Bugün bir şeyi ertelemeyin; mesela annenizi aramayı.", "Sabah işe giderken bir şarkı mırıldanmak, en iyi başlangıç.", "Uyandınız, kalktınız, hazırlandınız; şimdi bir şarkılık mola.", "Sabahları Königstraße daha sakin, dükkânlar yeni açılıyor.", "Bugün yeni bir şey deneyin; yeni bir yol, yeni bir şarkı.", "Günaydın, hayat bugün de bize bir şans veriyor.", "Sabah sabah tatlı bir haber: hafta sonu yaklaşıyor.", "Bu sabah S-Bahn'da yer bulanlar, şanslısınız.", "Sabahları bir dakika sessiz oturmak, günü değiştirir.", "Kahvaltıyı ayakta yapanlar, bir dakika oturun.", "Günaydın Degerloch, günaydın Möhringen.", "Sabah sabah gelen güzel bir mesaj, günün yakıtıdır.", "Bugün kendinize nazik olun, başkalarına da.", "Sabahları ezan sesiyle kalkanlar, hayırlı sabahlar.", "Bu sabahın şarkıları uyku sersemlerine özel.", "Günaydın; bugün ne olursa olsun, biz buradayız.", "Sabahın ilk saatlerinde yollar kalabalık, sabırlı olun.", "Bugün size bir tavsiye: öğle yemeğini atlamayın.", "Sabahları kuşlar bile bizden önce kalkıyor, ayıp oluyor.", "Kahvaltı yapan çocuklar, sütünüzü için, büyüyün.", "Günaydın mesai arkadaşları; bugün de birlikte çalışacağız.", "Sabah sabah bir şarkı, bin vitamine bedel.", "Bu sabah içinizden bir ses ne diyorsa onu dinleyin.", "Günün başlangıcında küçük bir şükür, büyük bir huzur getirir.", "Sabahları ışığı açmadan önce bir an karanlığın tadını çıkarın.", "Günaydın; elinizdeki çay soğumadan bu şarkıyı dinleyin.", "Sabah sabah kucaklaşan aileler, sizi de görüyoruz.", "Bugün kaybettiğiniz bir şeyi bulacaksınız, içime doğdu.", "Sabahları hızlı yürüyenler, biraz yavaşlayın; gün uzun.", "Bu sabah Stuttgart sizi seviyor, biz de.", "Kahvaltıda en çok neyi seviyorsunuz? Biz sucuklu yumurtayı.", "Günaydın, bu sabah ne kadar güzel kalktınız.", "Sabahları gülümseyenlerin günü daha iyi geçer, bilimsel değil ama doğru.", "Bu sabah eski bir arkadaşı hatırlayın, bir selam gönderin.", "Günaydın Bad Cannstatt; çarşıda tezgâhlar kuruluyor.", "Sabah sabah enerji depolayın, akşam lazım olacak.", "Bugün zor bir toplantınız varsa, önce bu şarkıyı dinleyin.", "Sabahları gökyüzüne bakın, her gün başka renkte.", "Uyanmak zordur, ama uyandıktan sonra her şey kolaylaşır.", "Günaydın, bugün herkesin işi rast gitsin.", "Sabah sabah bir küçük yürüyüş, kafayı açar.", "Bu sabah dinlediğiniz şarkı gün boyu aklınızda kalsın.", "Kahvaltı sofrası kurulduysa, biz de yerimizi alalım.", "Günaydın; bugün de birbirimize iyi davranalım.", "Sabahları kediniz sizi uyandırıyorsa, ona da selam.", "Bugün güzel bir şey olacak, sabırla bekleyin.", "Sabahın serinliği, çayın sıcaklığı, şarkının tadı.", "Günaydın Stuttgart, bugün de senin için buradayız.", "Sabah sabah gelen bir müjde gibi bir şarkı geliyor.", "Bu sabah ayakkabılarınızı giyerken bir şarkı mırıldanın.", "Sabahları güne erken başlayanlar, günün tadını daha çok çıkarır.", "Günaydın, bugün yeni şeyler öğrenme günü.", "Sabahın ilk saatinde çalan telefon iyi haber getirsin.", "Bu sabah kendinize bir söz verin ve tutun.", "Günaydın; gözünüzü açtığınız her sabah bir hediye.", "Sabah sabah bir şarkı dinlemek, güne doğru adımla başlamaktır.", "Bugün içinizden geldiği gibi olun.", "Sabahları yataktan kalkmak bir cesaret işidir; tebrikler.", "Günaydın; kahvaltınız bol, gününüz bereketli olsun.", "Sabah sabah bir dostun sesi gibi bir şarkı.", "Bu sabah trende yanınızdakine gülümseyin, belki o da gülümser.", "Günaydın; bugün sorunlarınız küçük, sevinçleriniz büyük olsun.", "Sabahları bize eşlik eden herkese teşekkürler.", "Bugün aynaya bakıp kendinize iyi ki varsın deyin.", "Sabah sabah güzel bir şarkı, güzel bir güne kapı açar.", "Günaydın; bugün yolunuz açık, işiniz kolay olsun.", "Sabahları ilk şarkıyı biz seçiyoruz, günü siz seçin.", "Bu sabah yağmur yağsa bile içimiz güneşli.", "Günaydın; elinizi yüzünüzü yıkayın, şarkıyı dinleyin.", "Sabah sabah stres yok, plan var.", "Bugün çocuklarınıza sarılın, okula öyle gönderin.", "Sabahları neşeyle başlayan gün, akşam da neşeyle biter.", "Günaydın; bugünün kahramanı sizsiniz.", "Sabahın erken saatlerinde şehrin kokusu bir başka.", "Bu sabah çayınıza bir şeker fazla atın, gün tatlı geçsin.", "Günaydın; kalkın, giyinin, çıkın, kazanın.", "Sabah sabah gelen bu şarkı, uykuyu kaçırmak için.", "Bugün de güzel bir gün olacak, söz.", "Sabah sabah çayın demini tutturmak, bir sanattır.", "Günaydın; bugün kimse sizi kızdırmasın, kızdırırsa da şarkıya sığının.", "Sabahları kapıdan çıkarken bir 'Bismillah', bir de gülümseme.", "Bu sabah kahvaltıda kim çay koyduysa, eline sağlık.", "Sabah servisinde uyuyakalanlar, durağınızı kaçırmayın.", "Günaydın; bugün size güzel bir haber geleceğini hissediyorum.", "Sabahları aceleyle çıkanlar, kapıyı kilitlediniz mi? Bir bakın.", "Bu sabahın şarkısı, uykulu gözlere ilaç.", "Sabah sabah sıcak simit bulan, bugünün şanslısıdır.", "Günaydın; elinizdeki çay soğumasın, gününüz soğumasın.", "Sabahları erkenden açılan kahvehanelere selam; ilk çay bizden.", "Bu sabah güneşin doğuşunu gören var mı? Biz gördük, harikaydı.", "Sabah sabah yeni bir şarkı keşfetmek gibisi yok.", "Günaydın Feuerbach'ın, Weilimdorf'un erkencileri.", "Sabahları şehir yavaş yavaş uyanıyor, biz de onunla.", "Bu sabah ilk kez işe başlayan bütün çıraklara, stajyerlere bol şans.", "Sabah sabah bir şarkı mırıldanmak, günün geri kalanını kurtarır.", "Günaydın; bugünün dertleri yarına kalmasın.", "Sabahları kahvaltıyı paylaşmak, sevgiyi paylaşmaktır.", "Bu sabah kendinize güzel bir söz söyleyin; mesela aferin.", "Sabah sabah dinlediğiniz ilk şarkı biz olduk; teşekkürler.", "Günaydın; kahvaltı tamam, ayakkabılar giyildi, haydi bakalım.", "Sabahları alarm yerine bu şarkıyla uyanmak isterdik.", "Bu sabah S-Bahn'da kitap okuyanlara selam.", "Sabah sabah sıcak bir çorba içenler, kış sabahları için ideal.", "Günaydın; bugün kimseye kırılmayın, kimseyi kırmayın.", "Sabahları pencereden giren ilk ışık, umudun ilk adımıdır.", "Bu sabah yollarda yavaş gidin, çocuklar okula gidiyor.", "Sabah sabah dua edenler, bizi de dualarınıza ekleyin.", "Sabahları bir dakika erken kalkmak, bütün güne huzur verir.", "Bu sabah kahvaltıda bal varsa, gün tatlı geçecek.", "Sabah sabah gelen bu şarkı, yeni bir başlangıcın sesi.", "Günaydın Ostfildern, günaydın Waiblingen.", "Sabahları nasıl uyandığınız değil, nasıl başladığınız önemlidir.", "Bu sabah içiniz kıpır kıpırsa, güzel bir şey olacak demektir.", "Sabah sabah dertlenmek yasak; kanun böyle.", "Günaydın; bugün de buradayız, siz de buradasınız.", "Sabahları çocukların kahvaltı sofrasındaki sesleri, en güzel müzik.", "Bu sabah bu şarkı sizin enerjiniz olsun."], "gun": ["Öğle arasındakiler, yemeğinizi yiyin, şarkınızı dinleyin.", "Günün tam ortasındayız, biraz nefes alalım.", "İşte olanlara kolay gelsin, okulda olanlara da.", "Yemekten sonra çay içmeyen bizden değil, şaka şaka.", "Gün yarılandı, dert yarılandı mı bilmiyoruz.", "Ofiste gizlice dinleyenler, sesi biraz kısın, şef geliyor.", "Dükkânında müşteri bekleyen esnafa selam, bereketli olsun.", "Hayat koşturmaca ama bir şarkılık mola herkesin hakkı.", "Öğlen güneşi tepede, gölgede oturun.", "Şantiyede çalışanlar, ellerinize sağlık, şu şarkı sizin.", "Günün yorgunluğunu biraz atalım, sonra devam.", "Mesaide olanlar, saat beşe az kaldı, dayanın.", "Gün ortasında bir arabesk, ilaç gibidir.", "Annelere selam olsun, evdeki işler bitmez, şarkılar da bitmez.", "Bir kahve, bir şarkı, bir derin nefes; devam edebiliriz.", "Öğlen saatlerinde şehir kalabalık, biz sakiniz.", "Königstraße'de alışveriş yapanlar, cüzdanınıza dikkat.", "Şimdi biraz keyifli bir şey çalalım, öğleden sonra ağır gelmesin.", "Kimi çalışıyor, kimi dinleniyor, kimi bizi dinliyor; hepsi güzel.", "Bu saatte radyo açan iş yerlerine özel selam.", "Arabada olanlar, kemerlerinizi takın, hızı aşmayın.", "Günün bu saatinde bir hoş sohbet iyi gelir.", "Okuldan çıkan gençler, eve doğru, ödevler bekliyor.", "İş yerinde mola veriyorsanız, bu şarkı tam molalık.", "Güneş batmadan söylenecek çok söz var dostlar.", "Öğle sonrası uykusu gelenler, bu şarkı uyandırır.", "Şehirde hayat akıyor, biz de akışa katılıyoruz.", "İkindi vakti geldi, çaylar yeniden demleniyor.", "Biraz hız keselim, sonra yeniden hızlanırız.", "Eve misafir gelecekler, temizlik bitti mi?", "Kirli çamaşırlar bekleyebilir, şarkı bekleyemez.", "Mutfakta yemek yapanlar, tuzu az koyun, şarkıyı çok.", "Gün ortası dertleri hafif olur, akşamı beklemeyin.", "Bu şarkı uzun bir toplantıdan çıkanlara gelsin.", "İşe yeni başlayanlara bol şans, eski çalışanlara sabır.", "Öğle güneşinde Schlossplatz'ın çimleri dolu, değil mi?", "Bugün kendinize küçük bir ödül verin; mesela tatlı.", "Akşama daha var ama keyfe hiç gerek yok beklemeye.", "Gün içinde gülümseyen insan sayısını artıralım.", "Telefon başında bekleyenler, o arama gelecek, sabır.", "Bir yerlere yetişmeye çalışanlar, nefes alın.", "Herkes bir yerlere koşuyor; biz buradayız, sabit.", "Günün ikinci yarısına güzel bir şarkıyla giriyoruz.", "Çalışan da dinlesin, dinlenen de çalışsın; şaka.", "Gün ışığı varken balkona çıkın, biraz güneş alın.", "Kahvehanede okey oynayanlar, taşları dikkatli dizin.", "Hayat bazen ağır ama şarkılar hafifletir.", "Öğleden sonra arabeski bir başka güzeldir.", "Şu an bir yerde biri eşlik ediyor, belli.", "Bugünün sorunları bugünle kalsın.", "İkindi çayı saati yaklaştı, hazırlıklar başlasın.", "Günün yarısı gitti, iyi ki gitmiş, şimdi güzel kısım geliyor.", "İşte sıkılanlar, bir tek siz değilsiniz, inanın.", "Öğle saatinde bir dost sesi, iyi gelir.", "Bu saatte yollar kalabalık, sabırlı olun.", "Kim ne derse desin, gündüz de arabesk dinlenir.", "Hayatın telaşına bir ara verelim.", "Öğlen saatlerinde bize eşlik eden herkese teşekkürler.", "Biraz güneş, biraz şarkı, biraz da muhabbet.", "Şu saatlerde kahvehanede yer bulmak zor, biliyoruz.", "Bugün de bir şeyler öğrendiyseniz, gün boşa geçmemiştir.", "Gün ortasında moral bozmak yok, devam.", "Herkesin bir derdi var ama herkesin bir de şarkısı var.", "Bu şarkı servis şoförlerine, dikkatli sürün ağabeyler.", "Öğleden sonra mesaisi başladı, enerjiyi şarkıdan alın.", "Bugün kendinize biraz zaman ayırın.", "Hava güzelse dışarı çıkın, değilse bizi dinleyin.", "Zor gün geçirenler, akşam yakın, biz de yakınız.", "Şimdi kısa bir mola, sonra devam ediyoruz.", "İşte, okulda, evde; neredeyseniz oraya selam.", "Öğle arası yarım saat, biz de yarım saatlik şarkı hazırladık.", "Kantinde sıra bekleyenler, bu şarkı sıranız gelene kadar.", "Gün ortasında moral düşükse, bu parça kaldırır.", "İş yerinde gizlice radyo açanlar, sizi ele vermeyiz.", "Öğle yemeği döner mi, köfte mi? Biz ikisini de onaylıyoruz.", "Saat öğleyi geçti, günün en uzun kısmı başlıyor; dayanın.", "Bu saatte mesaide olanlar, bir yudum su için, bir nefes alın.", "Gün ortasında yorulan herkese bir şarkılık mola.", "Ofiste klima mı açık, kalorifer mi? Kavgaya gerek yok, şarkı dinleyin.", "Bu saatte market kasasında çalışanlara selam; sabrınıza sağlık.", "Öğlenleri şehrin kalabalığına karışanlar, cüzdanınıza dikkat.", "Günün tam ortası; ne sabahın tazeliği ne akşamın huzuru, ama bizim şarkılar var.", "Bu saatte inşaat iskelelerinde çalışanlar, emniyet kemerlerinizi bağlayın.", "Ev hanımlarına selam; temizlik, yemek, çocuk; hepsi bir arada, helal olsun.", "Öğlen sıcağında dışarıda çalışanlar, şapka takın.", "Bu saatte dükkânlara yeni mal gelir; esnafa kolay gelsin.", "Gün ortasında bir çay daha içilir mi? İçilir.", "İş yerinde canı sıkılanlar, saat dörtte bir şarkı daha geliyor.", "Öğle arasında Schlossplatz'ta oturanlar, güneşin tadını çıkarın.", "Bu saatte telefonla bizi dinleyen kuryelere selam; yolunuz açık olsun.", "Günün ortasında biraz yavaşlamak hiç kimseye zarar vermez.", "Öğle yemeğinden sonra uyku bastırıyorsa, bu şarkı kaldırır.", "Bu saatte çamaşır asanlar, rüzgâr güzelse çabuk kurur.", "Gün ortası stresine karşı en iyi ilaç: bir dost sesi.", "Bu saatte işyerinde patronundan gizli dinleyenler, sesi kısın.", "Öğlen saatinde kahvehanede çay ocağı yanıyor.", "Günün yarısını devirdik, kalan yarısı daha kolay.", "Bu saatte hastanede sırası gelmeyenler, sabırla bekleyin; geçmiş olsun.", "Öğle saatlerinde sokaklarda okul çıkışı kalabalığı, sürücüler dikkat.", "Bu saatte çalışan herkese emeğinize sağlık diyoruz.", "Gün ortasında bir şarkı, bir fincan kahveden daha iyi uyandırır.", "Öğle arasında annenizi arayın, sesini duymak iyi gelir.", "Bu saatte otobüste oturanlar, yaşlılara yer verin.", "Gün ortasında moral bozmak yok; hâlâ vakit var.", "Öğle yemeği için Bad Cannstatt'ta bir pide, fena olmaz.", "Bu saatte tamirhanede çalışanlar, ellerinize sağlık.", "Gün ortasında sıkılan öğrenciler, teneffüs yakın.", "Öğleden sonranın ağır saatlerine hafif bir parça.", "Bu saatte market alışverişi yapanlar, listeyi unutmayın.", "Gün ortasında biraz hayal kurmak serbest.", "Öğle güneşinde çamaşırlar kurusun, dertler de kurusun.", "Bu saatte depo işçilerine, forkliftçilere selam.", "Günün ortasında bir şarkıyla kafayı toparlayalım.", "Öğleden sonra mesaisi başlarken, enerjiyi buradan alın.", "Bu saatte doktor randevusu olanlar, geçmiş olsun.", "Gün ortasında kahvehanede okey oynayanlara: taşı çekin, oyunu bozmayın.", "Öğle saatinde Königstraße'de alışveriş yapanlar, indirimleri kaçırmayın.", "Bu saatte ekranlara bakmaktan gözü yorulanlar, biraz uzağa bakın.", "Gün ortasında bir şarkılık sessizlik, sonra devam.", "Öğle arasında yürüyüşe çıkanlar, aferin size.", "Bu saatte çalışan şoförlere: mola vermeyi unutmayın.", "Günün ortasında herkes bir yerlere yetişmeye çalışıyor; biz buradayız.", "Öğleden sonra durgunluğuna biraz arabesk ilacı.", "Bu saatte telefonla konuşurken bizi dinleyenler, karşıdakine de selam söyleyin.", "Gün ortası yorgunluğu bir şarkıyla geçer mi? Deneyelim.", "Öğle namazına gidenler, hayırlı cumalar; bugün cumaysa tabii.", "Bu saatte mutfakta akşam yemeğine hazırlık başladı mı?", "Günün bu saatinde bir tatlı yemek serbest.", "Öğle sonrası trafiğinde sıkışanlar, korna çalmayın.", "Bu saatte okulda ders dinleyenler, öğretmeninizi dinleyin, sonra bizi.", "Gün ortasında bir şarkı daha, enerji depolayalım.", "Öğle saatinde parkta oturan emeklilere selam; keyfiniz yerinde olsun.", "Bu saatte çalışmaktan bunalanlar, yalnız değilsiniz.", "Gün ortasında biraz neşe, biraz hüzün; tam kıvamında.", "Öğle yemeğinde ne yediniz? Söylemeyin, acıktık.", "Bu saatte dükkânını açık tutan esnafa, bereketli satışlar.", "Günün ortasında yorulduysanız, oturun, bir şarkılık dinlenin.", "Öğleden sonra güneşi pencereden giriyor, perdeyi aralayın.", "Bu saatte çalışan annelere, babalara; çocuklarınız sizinle gurur duyuyor.", "Gün ortasında herkes biraz yorgun, biraz dalgın; normal.", "Öğle saatinde Marktplatz'ta pazar kurulmuş, taze sebze meyve bol.", "Bu saatte fabrikada vardiya değişiyor, gelenlere hoş geldiniz.", "Gün ortasında moral için bir şarkı, sonra işe dönüş.", "Öğle sonrası, insanın çaya en çok ihtiyaç duyduğu saattir.", "Bu saatte yolda olan herkes dikkatli olsun.", "Günün ortasında bir dost selamı: nasılsınız?", "Öğle arasında bir mesaj atın, akşam ne yiyoruz diye.", "Bu saatte çalışan gençler, staj yapanlar; ileride ustası olacaksınız.", "Gün ortasında biraz gülmek, iş verimini artırır; bilim söylüyor.", "Öğle saatlerinde şehir bir arı kovanı gibi.", "Bu saatte radyo dinleyen kuaförlere selam; makaslar dikkatli.", "Günün ortası, dertleri yarıya indirmenin tam zamanı.", "Öğleden sonra uykusu gelenlere bir soğuk su tavsiyesi.", "Bu saatte ev işi yapanlar, bir şarkı açın, iş kolay biter.", "Gün ortasında herkese bir tebessüm borcumuz var.", "Öğle saatinde Neckar kıyısında yürüyenler, ne güzel bir mola.", "Bu saatte müşteri bekleyen taksiciler, işler açılsın.", "Gün ortasında sıkıcı bir toplantıdaysanız, aklınız burada olsun.", "Öğleden sonra saatleri en verimli saatlerdir, derler; deneyin.", "Bu saatte radyosu açık olan bütün dükkânlara selam.", "Gün ortasında, kimse kimseye kızmasın; herkes yorgun.", "Öğle saatinde bir dost çay ısmarlarsa reddetmeyin.", "Bu saatte çalışan hemşirelere, öğretmenlere, şoförlere teşekkür.", "Günün ortasında bir parça neşe ekleyelim.", "Öğleden sonranın ilk şarkısı, en hareketlisi olsun.", "Bu saatte telefonunuza bakmayı bırakın, biraz gökyüzüne bakın.", "Gün ortasında herkes evine bir şey götürmeyi düşünür; ekmek almayı unutmayın.", "Öğle yemeğinden sonra kısa bir yürüyüş, sindirime iyi gelir.", "Bu saatte kurs bekleyen, sınav bekleyen herkese başarılar.", "Gün ortasında bir şarkı, ruhun öğle yemeğidir.", "Öğleden sonra hava değişebilir; şemsiyeyi yanınıza alın.", "Bu saatte kahvehaneye gelen emekli amcalara selam.", "Gün ortasında biraz sohbet, biraz şarkı; mola böyle olur.", "Öğle saatinde bize eşlik eden herkese teşekkürler.", "Bu saatte yorgunluk kahvesi içenler, şekeri az olsun.", "Günün yarısı bitti; yaptıklarınız için kendinizi takdir edin.", "Öğleden sonra mesaisinin ilk dakikaları, en zor dakikalardır.", "Bu saatte gençlerin okul çıkışı, Stadtbahn'lar dolu.", "Gün ortasında bir şarkı, bir nefes, bir gülümseme.", "Öğle saatinde şehrin tam ortasındayız.", "Bu saatte radyonun sesini biraz açın, işe eşlik etsin.", "Gün ortasında moral bozan haberleri bırakın, şarkı dinleyin.", "Öğleden sonra biraz daha sakin, biraz daha derin şarkılar.", "Bu saatte camları silenler, hava yağmurlu olacak, haberiniz olsun; şaka.", "Günün ortasında biri sizi düşünüyor, emin olun.", "Öğle saatinde bir dilim karpuz, bir şarkı; yaz olsa tam olurdu.", "Bu saatte yolda yürüyenler, kaldırımda bisikletlilere dikkat.", "Gün ortasında herkesin bir hikâyesi var; şarkılar hepsine uyar.", "Öğleden sonra çocukları okuldan alan anne babalara selam.", "Bu saatte çalışan herkes, bu şarkıyı hak etti.", "Gün ortasında, bir şarkı kadar mola herkesin hakkı.", "Öğle saatlerinde gelen telefonlar genelde iş içindir; açın.", "Bu saatte stüdyoda biz, işte siz; aynı şarkıyı dinliyoruz.", "Gün ortasında dünya hızla dönüyor, biz plakla dönüyoruz.", "Öğleden sonra bir parça şeker, bir parça şarkı.", "Bu saatte dinleyen bütün çalışanlara saygılar.", "Gün ortasında moral depolayın, akşama kadar yeter.", "Öğle saatinde biraz güneş almak, D vitamini için şart.", "Bu saatte hayatın telaşına bir arabesk molası.", "Gün ortasında kendinize bir soru sorun: bugün iyi miyim?", "Öğleden sonra saatlerinde zaman yavaş akar, şarkılar hızlandırır.", "Bu saatte ofiste kahve makinesinin başında toplananlara selam.", "Gün ortasında bir şarkı, hayatın gürültüsüne bir ara.", "Öğle saatinde ekmek kuyruğundakilere, sabır.", "Bu saatte bize kulak verenlere, gününüz güzel geçsin.", "Gün ortası: hem işin hem keyfin tam ortası.", "Öğleden sonra biraz daha keyifli şarkılarla devam.", "Bu saatte Stuttgart'ın sokakları canlı, biz de canlıyız.", "Gün ortasında elinizdeki işi biraz bırakın, bu şarkıyı dinleyin.", "Öğle saatinde yemek yapanlara, mutfaktaki ustalara selam.", "Bu saatte işten erken çıkanlar, şanslısınız.", "Gün ortasında bir şarkıyla dertleri hafifletelim.", "Öğleden sonra yapılacaklar listesi uzun; bir şarkı kısaltmaz ama hafifletir.", "Bu saatte otoparkta yer arayanlar, sabır; bulacaksınız.", "Gün ortasında dinlenen arabesk, sabahkinden daha olgundur.", "Öğle saatinde bir küçük kestirme, hiç fena olmaz.", "Bu saatte çalışan bütün ellere sağlık.", "Gün ortasında herkes biraz acıkır, biraz dalar; normal.", "Öğleden sonranın ağırlığını şarkılarla hafifletelim.", "Bu saatte radyonun karşısında oturanlar, bir çay koyun.", "Gün ortasında bir dost sesi her zaman iyi gelir.", "Öğle saatinde gelen bu şarkı, sizin için seçildi.", "Bu saatte kim nerede olursa olsun, Gönül FM yanında.", "Gün ortasında söylenecek söz: kolay gelsin.", "Öğleden sonra, akşama doğru bir yolculuk başlıyor.", "Bu saatte ikindi çayı hazırlığına başlayanlar, bardakları ısıtın.", "Gün ortasında bir şarkı kadar huzur.", "Öğle saatlerinde bizi dinleyen herkese teşekkür ediyoruz.", "Bu saatte yüzünüzde bir tebessüm varsa, bu şarkı onu büyütsün.", "Gün ortasında hayat devam ediyor, biz de devam ediyoruz.", "Öğleden sonra işler yoğun; yine de bir şarkıya vakit var.", "Bu saatte otobüs bekleyenler, şarkı bitmeden gelir.", "Gün ortasında sizi biraz neşelendirelim.", "Öğle saatinde çalışan bütün esnafa, işçilere selamlar.", "Bu saatte gökyüzü ne renkte? Bizim tarafta gri, ama şarkı renkli.", "Gün ortasında hayatın tadını küçük şeylerde arayın.", "Öğleden sonranın ilk saatinde güzel bir parça geliyor.", "Bu saatte işyerinde birbirine yardım edenlere, takım ruhuna selam.", "Gün ortasında kalbinizi dinleyin, sonra bizi.", "Öğle saatinde biraz hafiflemek için bir şarkı.", "Bu saatte kim dertliyse, bu parça ona gelsin.", "Gün ortasında kısa bir mola, uzun bir nefes.", "Öğleden sonra hayat biraz yavaşlıyor; biz de yavaşlıyoruz.", "Bu saatte bize eşlik eden herkes, günün yarısını bizimle geçirdi; sağ olun.", "Gün ortasında herkes biraz daha sabırlı olsun.", "Öğle saatinde gelen şarkılar, günün tuzu biberidir.", "Bu saatte tezgâhın arkasındaki herkese kolaylıklar.", "Gün ortasında moral yerinde mi? Değilse bu şarkı yerine koyar.", "Öğleden sonra, ikindi güneşi kadar sıcak bir parça.", "Bu saatte radyo dinleyen herkese bir selam daha.", "Gün ortasında, günün yorgunluğunu biraz paylaşalım.", "Öğle saatinde yapılan en iyi şey: bir şarkı dinlemek.", "Bu saatte bir yerde biri eşlik ediyor, duyuyoruz.", "Gün ortası bitiyor, ikindi başlıyor; çaylar hazır mı?", "Öğleden sonra dertlenmek erken, sevinmek tam zamanı.", "Bu saatte işini seven herkese bu şarkı gelsin.", "Gün ortasında biraz geçmişe, biraz geleceğe bakalım.", "Öğle saatinde bize ayırdığınız vakit için teşekkürler.", "Bu saatte bize kulak verenlerin işleri rast gitsin.", "Gün ortasında gelen bu parça, öğleden sonranın açılışı olsun.", "Öğleden sonra saatlerinde hep yanınızdayız.", "Bu saatte çalışan bütün gençlere: geleceğiniz parlak.", "Gün ortasında moral, motivasyon, bir de arabesk.", "Öğle arasında bir dürüm, bir ayran; klasik ama vazgeçilmez.", "Bu saatte çalışmaktan sıkılan herkes, bu şarkıyla biraz rahatlasın.", "Gün ortasında eski bir arkadaştan mesaj gelirse, cevap verin.", "Öğleden sonra kahvehanede ikinci çay devri başladı.", "Bu saatte ofiste pencereye en yakın oturanlar, şanslısınız.", "Gün ortasında bir şarkı, kayıp enerjiyi geri getirir.", "Öğle saatinde postacılar dolaşıyor; güzel mektuplar gelsin.", "Bu saatte yüksek binalarda çalışanlar, aşağıdaki şehre bir bakın.", "Gün ortasında bir parça tatlı, bir parça şarkı; moral ilacı.", "Öğleden sonra mesaisi uzun; bir şarkı kısaltır.", "Bu saatte yapılan her iş, akşam bir huzur olarak döner.", "Gün ortasında kendinize küçük bir mola verin, hak ettiniz.", "Öğle saatinde sokakta yürüyen herkese bir selam.", "Bu saatte market kasası önünde sıra bekleyenler, sabır.", "Gün ortasında hayat yoğun, şarkılar sakin.", "Öğleden sonra herkes biraz uykulu; bu şarkı uyandırır.", "Bu saatte yolda olan kargo şoförlerine kolay gelsin.", "Gün ortasında yeni bir şey öğrendiyseniz, bugün kazandınız.", "Öğle saatinde bize eşlik eden esnafa bereketler.", "Bu saatte radyonun sesini biraz açın, işler hızlansın.", "Gün ortasında moral bozmak yok, daha akşam var.", "Öğleden sonra bir kahve, bir şarkı, bir derin nefes."], "aksam": ["Akşam oldu, Stuttgart'ın ışıkları yanıyor.", "Eve dönenlere hayırlı akşamlar, yolunuz açık olsun.", "Akşam yemeği hazır mı? Biz şarkıyı hazırladık.", "Günün yorgunluğunu kapının önünde bırakın.", "Akşamlar ailece oturmak içindir, televizyonu kapatın, bizi açın.", "S-Bahn'dan inip eve yürüyenler, adımlarınız hafif olsun.", "Gün bitti, şimdi kendinize zaman.", "Akşamın serinliğinde bir çay, bir şarkı.", "Mutfaktan güzel kokular geliyor, biz buradan alıyoruz.", "Akşam yürüyüşüne çıkanlar, Killesberg'e uğrayın.", "Bu akşam kimseye kızmayın, akşam küsmek yoktur.", "İşten yorgun dönenler, ayakkabıları çıkarın, rahatlayın.", "Akşam saatleri muhabbet saatleridir.", "Günün en güzel saatlerinden biri, akşam üstü.", "Sofraya oturanlara afiyet olsun.", "Bu akşam bir yakınınızı arayın, sesini duyun.", "Akşam ezanı okundu mu, çaylar demlendi mi?", "Gün batımı kızıl, şarkılar sıcak.", "Akşamın bu saatinde şehir bir başka güzel.", "Yorgun ama mutlu; işte akşamın hâli.", "Akşam haberlerinden sıkılanlar, buyurun bize.", "Balkonda oturanlar, hırkanızı alın.", "Bu akşam bir tatlı yapın, hayat zaten acı.", "Akşam olunca arabesk ayrı yakışır.", "Eve geç kalanlar, haber verin, merak ederler.", "Akşamın ilk yıldızı görünüyor mu oralardan?", "Gün boyu koşturdunuz, şimdi oturun.", "Bu saatte radyo dinleyen aileler, selam size.", "Akşam sohbetlerinde dertler paylaşılır, biz de buradayız.", "Çocuklar ödevini bitirdi mi? Bitirdiyse bir şarkı hak ettiler.", "Akşamın kızıllığında bir hüzün vardır, güzel bir hüzün.", "Bu akşam kendinizi şımartın.", "Mesai bitti, keyif başladı.", "Akşamın bu saatinde arkadaşlarla buluşanlar, iyi eğlenceler.", "Gün bitiyor ama bizim yayın bitmiyor.", "Bu şarkı akşam yemeğini hazırlayan ellere gelsin.", "Akşam üstü trafiğindekiler, az kaldı.", "Bir gün daha geride kaldı, bir gün daha tecrübe.", "Akşamları şehir yavaşlar, biz de yavaşlıyoruz.", "Ev sıcak, çay sıcak, şarkı sıcak.", "Bu akşam ne yapıyorsunuz? Bizi dinliyorsunuz, bravo.", "Akşam serinliği gelince ceketi alın.", "Hayırlı akşamlar Stuttgart, Hemmingen'den Esslingen'e kadar.", "Gün içinde biriktirdiklerinizi şarkıya bırakın.", "Akşam yemeğinden sonra bir yürüyüş, iyi gelir.", "Işıklar yandı, akşam başladı, sohbet başladı.", "Akşamları anneler sorar: yemek yedin mi? Yediyseniz devam.", "Bugün yaptıklarınız için kendinizi bir kutlayın.", "Akşam güneşi Fernsehturm'u altın gibi boyamış.", "Akşamın bu saatinde güzel bir parça iyi gider.", "Akşam oldu, kahvehaneler doldu.", "İş yerinden çıkarken kapıyı kilitlemeyi unutmayın.", "Günün kapanışı için seçtiğimiz şarkılar geliyor.", "Akşam muhabbetinin tadı başka.", "Yorgunluk bir şarkıyla geçer mi? Deneyelim.", "Bu saatlerde evlerde çay bardakları şıngırdar.", "Akşam rüzgârı Neckar'dan esiyor.", "Gün batarken içimiz biraz da olsa ısınsın.", "Akşam saatlerini bizimle geçiren herkese teşekkür.", "Akşam olur, herkes evine; biz de sizin evinize misafiriz.", "Akşam yemeği ne var? Söyleyin, biz de hayal edelim.", "Eve giren herkes önce terliklerini giysin, sonra radyoyu açsın.", "Akşamın bu saatinde mutfaktan soğan kokusu geliyorsa, yemek yolda demektir.", "İşten çıkıp S-Bahn'a binenler, oturacak yer bulduysanız şanslısınız.", "Akşam üstü balkonda bir çay, karşıda gün batımı; daha ne olsun.", "Gün boyu çalışan ellere, akşam dinlenmesi.", "Akşam oldu, kapılar kilitlendi, ışıklar yandı, şarkılar başladı.", "Bu akşam bir yakınınıza sofraya davet edin, iki kişilik yemek üç kişiye yeter.", "Akşam haberleri karamsar olabilir; biz umut çalıyoruz.", "Eve dönüş yolunda trafikte kalanlar, az kaldı.", "Akşam yemeğini hazırlayan anneler, babalar; elinize sağlık.", "Gün batımında Stuttgart'ın tepeleri pembe pembe oluyor.", "Akşamın bu saatinde komşudan gelen kahkahalar, ne güzel.", "Akşam sofrasında telefonlar kapalı olsun, muhabbet açık.", "Bugün yorulduysanız, şu şarkı boyunca gözlerinizi kapatın.", "Akşam yürüyüşüne çıkanlar, sokak lambaları yandı, rahat yürüyün.", "Akşam üstü kahvehaneler dolmaya başladı, masalar hazır.", "Eve dönen öğrencilere: önce yemek, sonra ödev, sonra biz.", "Akşamın serinliğinde bir hırka, bir de şarkı.", "Gün bitti, işler bitti mi bilmiyoruz ama mesai bitti.", "Akşam yemeğinden sonra bir meyve, bir çay; klasik.", "Bu akşam televizyon yerine sohbet edin, göreceksiniz.", "Akşamın bu saatinde çocuklar oyundan dönüyor, ellerini yıkasınlar.", "Eve geç kalanlar, haber verin; anneler merak eder.", "Akşam üstü güneşi Fernsehturm'u kızıla boyadı.", "Bugün güzel bir şey yaptıysanız, akşam kendinizle gurur duyun.", "Akşam sofrası, ailenin buluşma noktasıdır.", "Bu saatte işten çıkan herkese hayırlı akşamlar.", "Akşam yemeğine misafir gelecekse, çayı şimdiden demleyin.", "Akşamın tadını çıkarın, yarın yine koşturmaca.", "Bu akşam biraz hüzün, biraz neşe; tam arabesk kıvamı.", "Akşam olunca şehrin sesi değişir; daha yumuşak, daha sıcak.", "Eve dönenler, ayakkabılarınızı kapının önünde çıkarın, dertleri de.", "Akşamın bu saatinde mahallede bir sessizlik var.", "Bu akşam ne yediniz? Biz mercimek çorbası hayal ediyoruz.", "Akşam üstü yorgunluğunu bu şarkı alsın.", "Bugünün son mesaisini bitirenler, aferin size.", "Akşamları ailece radyo dinlemek, eski güzel bir alışkanlık.", "Bu saatte otobüste yorgun yüzler var; hepinize selam.", "Akşamın kızıllığında bir şarkı, bir hatıra.", "Bu akşam kendinizi bir tatlıyla ödüllendirin.", "Akşam yemeği sonrası bulaşığı kim yıkıyor? Sırayla, adil olsun.", "Eve dönen işçilere, ustalara: emeğinize sağlık.", "Akşamın bu saatinde balkonda sohbet eden komşulara selam.", "Bu akşam biraz erken yatın, yarın erken kalkacaksınız.", "Akşam üstü çay saati; ince belli bardaklar hazır mı?", "Gün batarken içimizde bir şey kıpırdar; şarkı onu anlatır.", "Akşam yemeğinin tuzu yerinde mi? Şarkının tadı yerinde.", "Bu saatte eve dönüş yolundaki sürücüler, yorgunsanız mola verin.", "Akşamın ilk saatleri, günün en huzurlu saatleridir.", "Bu akşam bir eski dostu arayın, gönlü olsun.", "Akşam üstü gökyüzü ne renk? Bizim tarafta turuncu.", "Eve dönünce ilk iş: ellerinizi yıkayın, sonra radyoyu açın.", "Akşamın bu saatinde çay bardakları şıngırdıyor.", "Bu akşam dinlenme akşamı; iş yok, stres yok.", "Akşam olunca dertler de evine döner; siz bırakın gitsinler.", "Bu saatte market kapanmadan son alışverişi yapanlar, acele edin.", "Akşamın sessizliğinde bir şarkı, odayı doldurur.", "Bu akşam ailenizle bir fotoğraf çekin, yıllar sonra bakarsınız.", "Akşam üstü Killesberg'in tepesinden şehir harika görünür.", "Gün boyu ayakta kalanlar, şimdi oturma zamanı.", "Akşamın bu saatinde ev kokusu başka güzel.", "Bu akşam kimseye kızmayın, kızgın yatılmaz.", "Akşam yemeğinde kim ne anlatırsa dinleyin, çocuklar da dahil.", "Bu saatte işten dönen eşinize bir çay koyun, gönlü olsun.", "Akşam olunca radyonun sesi biraz açılır, gönüller de.", "Bu akşam pencereden dışarı bakın, şehrin ışıkları sizin için yanıyor.", "Akşam üstü serinliğinde bir yürüyüş, iştah açar.", "Eve dönüş yolunda bir çiçek alın, sevdiğiniz sevinsin.", "Akşamın tadı, sofranın tadıyla başlar.", "Bu akşam bir şarkıya eşlik edin, kimse duymaz.", "Akşam saatlerinde dertleşmek, en iyi terapidir.", "Bu saatte hâlâ çalışanlar, az kaldı; sabır.", "Akşamın ilk yıldızına bir dilek tutun.", "Bu akşam kendinize vakit ayırın, başkasına değil.", "Akşam yemeğinden sonra bir yürüyüş, bir çay, bir şarkı.", "Eve dönen çocuklar, ödevlerinizi bitirin, sonra oyun.", "Akşamın bu saatinde mutfakta kim varsa, ellerine sağlık.", "Bu akşam sakin bir akşam olsun, hepimiz için.", "Akşam olunca Bad Cannstatt'ın sokakları ışıl ışıl.", "Bu saatte sokakta oynayan çocukların sesi azalıyor, eve çağrıldılar.", "Akşamın bu saatinde içimizden şarkı söylemek geliyor.", "Bu akşam gelen bütün mesajlar güzel haber getirsin.", "Akşam üstü işten çıkan herkesin yolu açık olsun.", "Eve dönünce bir duş, sonra bir çay, sonra Gönül FM.", "Akşamın tatlı yorgunluğu, iyi geçmiş bir günün işaretidir.", "Bu akşam biraz eski şarkılara dönelim mi? Dönelim.", "Akşam saatlerinde sofrada boş sandalye kalmasın.", "Bu saatte mutfakta tencere kaynıyorsa, biz de plak çeviriyoruz.", "Akşamın bu anında güneş son ışıklarını gönderiyor.", "Bu akşam sizi üzen bir şey varsa, şarkıya söyleyin.", "Akşam üstü trafiği bu şarkı boyunca biraz açılsın.", "Eve dönünce önce kapıyı kapatın, sonra dünyayı.", "Akşamın tadını çıkarmak için büyük şeylere gerek yok.", "Bu akşam küçük şeylere sevinin: sıcak çay, yumuşak koltuk.", "Akşam yemeğinde ne pişirdiniz? Kokusu buraya kadar geldi.", "Bu saatte kahvehanede tavla oynayanlar, zarlar sizden yana olsun.", "Akşamın bu saatinde şarkılar daha duygusal, kabul.", "Bu akşam bir kitap okuyun, ya da bir şarkı dinleyin; ikisi de iyi.", "Akşam üstü Neckar kıyısında yürüyenler, hava serinledi.", "Eve dönen herkese hoş geldiniz.", "Akşamın bu saatinde dertleri bir kenara bırakalım.", "Bu akşam annenizin yemeğini özlediyseniz, telefon açın, tarif alın.", "Akşam yemeği sonrası tatlı yiyenler, bir kaşık da bize.", "Bu saatte eve dönerken bir fırına uğrayın, sıcak ekmek alın.", "Akşamın huzurunu bozmayalım, usulca devam.", "Bu akşam radyonun başında toplanan ailelere selam.", "Akşam üstü kahvehanede çay içen amcalara selam.", "Gün batarken şarkılar bir başka yakışır.", "Akşamın bu saatinde kimseye borcumuz yok, rahatız.", "Bu akşam size iyi gelecek bir şarkı seçtik.", "Akşam yemeği hazır olana kadar bir şarkı.", "Eve dönüş yolunda olanlar, sevdikleriniz sizi bekliyor.", "Akşamın tatlı sessizliği şarkılarla bölünsün.", "Bu akşam kendinize bir iyilik yapın, erken uyuyun; ama önce bu şarkı.", "Akşam üstü havası serin; çocuklara ceket giydirin.", "Bu saatte işten dönen herkese bir sıcak çay borcumuz var.", "Akşamın kızıl ışığında şehir bir tablo gibi.", "Bu akşam aile sofrasına bir şarkı ekleyin.", "Akşam saatlerinde eve dönen öğrencilere, kolay gelsin.", "Bu saatte balkonda oturanlar, sivrisineklere dikkat; yaz olsa tabii.", "Akşamın bu saatinde içimizde bir hüzün, ama tatlı bir hüzün.", "Bu akşam kimin canı sıkkınsa, bu parça ona.", "Akşam yemeğinden sonra kim çay demler? Sırası gelen.", "Eve dönüş vakti; bütün yollar eve çıkıyor.", "Akşamın bu saatinde şehrin ışıkları teker teker yanıyor.", "Bu akşam bir şarkı da sevdiğiniz için dinleyin.", "Akşam üstü serinliğinde dışarıda oturanlar, üşümeyin.", "Bu saatte işten çıkan herkese iyi akşamlar diliyoruz.", "Akşamın bu saatinde mutfakta neler pişiyor merak ediyoruz.", "Bu akşam huzur, sağlık ve bol muhabbet diliyoruz.", "Akşam olunca evin her köşesi şarkıyla dolsun.", "Bu saatte yorgun ama mutlu olan herkese selam.", "Akşamın tadı başka, şarkının tadı başka.", "Bu akşam kalbinize iyi gelecek bir parça geliyor.", "Akşam üstü işten dönenlerle dolu S-Bahn'lara selam.", "Eve dönünce sevdiklerinize sarılın, gün nasıl geçtiyse.", "Akşamın bu saatinde biraz eski günleri anmak serbest.", "Bu akşam masanızda kim varsa, onlara bir selam.", "Akşam yemeğinin ardından bir şarkı, sindirime iyi gelir; şaka.", "Bu saatte kahvehaneye uğrayanlar, çaylar bizden.", "Akşamın bu anında güneş batıyor, şarkı doğuyor.", "Bu akşam dertlerinizi değil, sevinçlerinizi sayın.", "Akşam üstü serinliği, günün sıcağını alır.", "Eve gelen misafirlere hoş geldiniz, çaylar taze.", "Akşamın bu saatinde, ev en güzel yerdir.", "Bu akşam biraz duygulanırsak, hoş görün.", "Akşam yemeği sofrasından kalkmadan bir şarkı daha.", "Bu saatte yolda olanlar, eve sağ salim varın.", "Akşamın tatlı huzurunda Gönül FM sizinle.", "Bu akşam bizimle olduğunuz için teşekkürler.", "Akşam üstü bir tebessümle günü kapatalım.", "Eve dönünce gün nasıl geçti diye sorun, cevabı dinleyin.", "Akşamın bu saatinde arabesk, en güzel yol arkadaşı.", "Bu akşam gönlünüz rahat olsun.", "Akşam yemeği hazırlanırken çocuklara masa kurdurun, öğrensinler.", "Bu saatte çalışmaya devam edenler, kolay gelsin; akşam uzun.", "Akşamın bu saatinde kim ne yaparsa yapsın, şarkı çalsın.", "Bu akşam biraz daha uzun oturalım, sohbet tatlı.", "Akşam üstü gün batımını kaçırmayın, pencereden bakın.", "Eve dönen yorgun ayaklara bir terlik, bir şarkı.", "Akşamın bu saatinde bir dua, bir şükür.", "Bu akşam bütün evlere huzur dolsun.", "Akşam olunca şarkılar daha içten çalınır.", "Bu saatte sofrada sıcak çorba içenler, afiyet olsun.", "Akşamın bu anında söz şarkıda.", "Bu akşam yarın için güzel planlar yapın.", "Akşam üstü işten dönen herkes, yorgunluğu kapıda bıraksın.", "Eve dönüş yolunda olanlara: şarkıyı açın, yol kısalsın.", "Akşamın bu saatinde dinleyen herkese, iyi akşamlar.", "Bu akşam size bir sürpriz şarkı geliyor.", "Akşam yemeğinden sonra bir şarkı daha, sonra dinlenme.", "Bu saatte kim yorgunsa, bu şarkı ona dinlenme olsun.", "Akşamın bu saati, aile saati.", "Bu akşam kalbiniz hafif, uykunuz derin olsun.", "Akşam yemeğinde pilav varsa, yanına bir şarkı da koyun.", "Eve dönüş yolunda bir şarkı mırıldanın, yol kısalır.", "Akşamın bu saatinde çocuklar banyoda, anneler mutfakta, babalar haberde.", "Bu akşam kalbinize iyi gelecek her şeyi yapın.", "Akşam üstü bir simit, bir çay; tam akşamüstü keyfi.", "Eve dönen herkesin yüzünde bir tebessüm olsun.", "Akşamın bu saatinde kahvehanede okey masaları dolu.", "Bu akşam bir şarkıyla birlikte günün muhasebesini yapalım.", "Akşam yemeği sonrası ilk çay, en güzel çaydır.", "Eve dönüş vakti, kalbin de eve dönme vakti.", "Akşamın bu saatinde sokaklar sakinleşiyor.", "Bu akşam bütün yorgunlukları bir şarkıya bırakın.", "Akşam üstü işten çıkanlar, haftanın kaçıncı günü olursa olsun tebrikler.", "Eve dönünce telefonu bir kenara koyun, ailenize bakın.", "Akşamın bu saatinde içimizde bir huzur var.", "Bu akşam radyoyu açık bırakın, ev şenlensin.", "Akşam yemeğinden sonra bir şarkı, bir tatlı, bir sohbet.", "Eve dönen yorgun ayaklar, terlikler sizi bekliyor.", "Akşamın bu vaktinde gelen şarkılar, günün ödülüdür.", "Bu akşam kendinize ve sevdiklerinize vakit ayırın.", "Akşam üstü güneşin son ışıkları, şarkının ilk notaları.", "Eve dönüşte bir dost selamı: hoş geldiniz.", "Akşamın bu saatinde mutfaktan tabak sesleri geliyor.", "Bu akşam biraz eski, biraz yeni şarkılar dinleyeceğiz.", "Akşam yemeği hazırlanırken radyonun sesi biraz açılsın.", "Eve dönen herkes için bu şarkı, bir karşılama.", "Akşamın bu saatinde şehrin ışıkları bir bir yanıyor.", "Bu akşam kalbiniz şarkılarla dolsun.", "Akşam üstü balkonda oturanlar, manzaranın tadını çıkarın.", "Eve dönünce kapıyı kapatın, dertleri dışarıda bırakın."], "stuttgart": ["Stuttgart bizim şehir; yokuşu da bizim, Wasen'i de bizim.", "Bad Cannstatt'tan Feuerbach'a, Zuffenhausen'den Vaihingen'e, selam olsun.", "Bu şehirde büyüyen herkes bilir; Stuttgart'ın sesi başkadır.", "Königstraße'de yürüyenler, bir dondurma da bizden yiyin.", "Schlossplatz'ın çimlerinde oturanlar, akşam serinliğine dikkat.", "Hemmingen'den dinleyenler, sizi unutmadık, en güzel şarkılar size.", "Stuttgart'ın yedi tepesi var derler, her tepede bir dinleyicimiz var.", "Bu şehirde doğduk, bu şehirde büyüdük; arabeskimiz de bu şehrin.", "Cumartesi gecesi Stuttgart canlı; Theodor-Heuss-Straße kalabalık.", "Neckar kıyısında yürüyüş yapanlar, ayağınızı ıslatmayın.", "Fernsehturm'dan bakınca şehir avucunun içinde; biz de öyle bakıyoruz.", "Stuttgart'ın her semtinde bir kahvehane, her kahvehanede bir radyo.", "Bu şehrin S-Bahn'ı gecikse de biz zamanında yayındayız.", "Bad Cannstatt'ın kaynak suyu, Stuttgart'ın bereketi.", "VfB maçından dönenler, sonuç ne olursa olsun, bu şarkı size.", "Killesberg'in kulesine çıkanlar, aşağıda bizi dinleyenler var.", "Stuttgart'ı Stuttgart yapan insanları; biz de onlardan biriyiz.", "Ludwigsburg'dan Esslingen'e, bölgenin bütün dostlarına selam.", "Bu şehrin yokuşlarını çıkan bacaklara sağlık.", "Wilhelma'nın hayvanları uyudu, biz uyumuyoruz.", "Stuttgart'ın gece ışıkları bizim için yanıyor.", "Bu şehirde herkesin bir hikâyesi var; şarkılar onları anlatıyor.", "Marienplatz'ta oturanlar, biraz da bizi dinleyin.", "Stuttgart'ın havası değişken, ama bu frekans hep sabit.", "Cannstatter Wasen kurulunca şehir şenlenir; biz zaten hep şenliz.", "Stadtbahn'da kulaklığıyla bizi dinleyenler, durağınızı kaçırmayın.", "Weihnachtsmarkt zamanı yaklaşıyor, sıcak şaraplar değil, sıcak çaylar bizden.", "Bu şehrin taşında toprağında bizim de emeğimiz var.", "Stuttgart'ta arabesk dinlemek, bu şehre bir başka renk katmak.", "Hauptbahnhof'tan geçenler, inşaat bitmedi ama şarkılar bitmez.", "Bu şehir bizi büyüttü; biz de ona şarkılarımızı verdik.", "Feuersee'nin kenarında oturanlara selam.", "Stuttgart'ın sokaklarında yürürken bu şarkı kulağınızda olsun.", "Bad Cannstatt'ın çarşısında esnafa selam, işleriniz rast gelsin.", "Kim ne derse desin, Stuttgart güzel şehir.", "Bizim şehir küçük gibi görünür ama gönlü büyüktür.", "Akşam Schlossplatz'ta buluşanlar, bu şarkı sizin buluşmanıza.", "Zuffenhausen'de işten çıkanlar, kolay gelsin.", "Bu şehrin tepeleri, vadileri, bağları; hepsi bizim manzaramız.", "Stuttgart ile gurur duyanlar, sesinizi duyuyoruz.", "Bu şehrin mutfağında köfte de var, maultasche de; şarkıda da her şey var.", "Stuttgart'ta yağmur yağar, güneş açar, biz yine buradayız.", "Bu şehrin S-Bahn haritasını ezbere bilenler, sizi tebrik ediyoruz.", "Stuttgart'ın kalbi Schlossplatz'ta atar, bizim kalbimiz plakta.", "Bu şehrin gençleri, geleceği siz yazacaksınız.", "Esslingen'in eski sokaklarında dolaşanlara selam.", "Vaihingen'deki öğrencilere selam, sınavlarınız kolay geçsin.", "Stuttgart'ın üzüm bağlarında hasat bitti, şarkı hasadı devam ediyor.", "Bu şehrin çok kültürlü sofrası, bizim arabeskimize de yer açar.", "Stuttgart'ın dört bir yanından dinleyenler, hepinize selam.", "Bu şehrin gece hayatı da bizim, gündüz telaşı da.", "Degerloch'tan şehrin ışıklarına bakanlar, manzara güzel mi?", "Stuttgart deyince akla otomobil gelir; bizde gönül gelir.", "Bu şehrin her köşesinde bir anı var, bu şarkı o anılara.", "Bizim şehrin insanı çalışkandır, ama dinlenmeyi de bilir.", "Stuttgart'ta doğan herkes bu frekansı bilir.", "Bu şehrin parkları, meydanları, kahveleri; hepsine selam.", "Stuttgart'ın sabırlı sürücüleri, Neckarstraße trafiğine dayanın.", "Bu şehirde yaşamak bir şans; şükredelim.", "Stuttgart bizim memleket, Gönül FM bizim radyo.", "Botnang'dan Möhringen'e bütün dinleyicilere selam.", "Bu şehrin merdivenli sokaklarını, Stäffele'leri bilenler bilir.", "Stuttgart'ın sonbaharında bağlar kızıla döner, ne güzel.", "Kornwestheim'dan, Ditzingen'den bizi dinleyenler, unutulmadınız.", "Bu şehrin gece trenleri, gece kuşları, gece radyosu; hepsi bizim.", "Bad Cannstatt köprüsünden geçerken Neckar'a bir bakın.", "Stuttgart'ın meydanlarında yankılanan şarkılar bizim şarkılarımız.", "Şehrin dört bir yanında kahvehaneler açık, radyolar açık.", "Bu şehirde komşuluk hâlâ yaşıyor, bir selam verin.", "Stuttgart'ın akşam ışıkları vadiyi altın gibi doldurur.", "Stuttgart'ta yokuş çıkmadan bir yere varılmaz; bacaklarınıza sağlık.", "Bu şehirde iki şey eksik olmaz: inşaat ve güzel insanlar.", "Hauptbahnhof'un inşaatı biter mi bilmiyoruz, ama bu şarkı bitecek; dinleyin.", "Bad Cannstatt'ta maden suyu içenler, sağlığınıza.", "Königstraße'nin bir ucundan öbür ucuna yürüyen, bir şarkı boyu yürür.", "Stuttgart'ın havası sabah sisli, öğlen güneşli, akşam yağmurlu; biz alıştık.", "Schlossplatz'ta güvercinlere yem atanlar, bize de bir selam atın.", "Wasen kurulunca bütün şehir oraya akar; biz de buradan eşlik ederiz.", "Bu şehirde Maultaschen de yenir, lahmacun da; Stuttgart böyle bir yer.", "Zuffenhausen'de çalışan ustalara, otomobil yapan ellere selam.", "Stäffele'leri çıkanlar, merdiven saymayın, şarkı sayın.", "Stuttgart'ta otobüs gecikse de dostluk gecikmez.", "Wilhelma'nın zürafaları bile bu şarkıyla başını sallıyor olabilir.", "Fernsehturm'a çıkıp şehre bakın, her ışık bir hikâye.", "Bu şehrin gençleri hem Almanca hem Türkçe şarkı söyler; ne güzel.", "Marienplatz'ta kahve içenler, biz çay öneriyoruz.", "Stuttgart'ın S-Bahn'ları hep biraz geç gelir; biz hep zamanında.", "Neckar'ın kıyısında oturup akıntıyı izleyenlere selam.", "Bu şehrin sabahları çalışkan, akşamları sıcak.", "Killesberg parkında koşanlar, nefesinize sağlık.", "Stuttgart'ta kar yağınca şehir başka güzel olur, yokuşlar başka zor.", "Bu şehirde büyüyen her çocuk, en az bir kere Wilhelma'ya gitmiştir.", "Rosensteinpark'ın çimlerinde piknik yapanlar, bir çay da bize.", "Stuttgart'ta pazar günleri dükkânlar kapalı; o yüzden aile günü.", "Bu şehrin kahvehanelerinde dünya meseleleri çözülür, okey oynanır.", "Theodor-Heuss-Straße'de cumartesi gecesi gezenler, iyi eğlenceler.", "Stuttgart'ın tepelerinden şehre bakınca kalp genişler.", "Bu şehrin çarşısında Türkçe de konuşulur, Svabça da, İtalyanca da.", "Bad Cannstatt'ın eski sokaklarında yürümek, zamanda yolculuk gibi.", "Stuttgart'ta yaşamak; sabah Brezel, akşam simit demek.", "Bu şehrin S-Bahn haritası bizim kalbimizin haritası gibi.", "Stadtmitte'de yürüyenler, Rotebühlplatz kalabalık; dikkat.", "Stuttgart'ın üzüm bağları sonbaharda altın gibi parlar.", "Bu şehrin futbol aşkı başka; VfB'yi sevmeyen yoktur.", "Feuersee'nin kenarındaki kilise, gölün suyunda masal gibi yansır.", "Stuttgart'ta herkes bir yere koşar; biz durup şarkı dinleriz.", "Bu şehirde bir otomobil müzesi var, bir de bizim plak arşivimiz.", "Esslingen'in Noel pazarı meşhurdur, gidenlere iyi gezmeler.", "Stuttgart'ın her semtinin bir kahvehanesi, her kahvehanenin bir hikâyesi var.", "Bu şehrin insanı az konuşur, çok çalışır; ama şarkıya gelince coşar.", "Ludwigsburg'un sarayını gezenler, bahçelerine de uğrayın.", "Stuttgart'ın yağmuru sert değil ama inatçı.", "Bu şehrin mahalle bakkalları, Türk marketleri, fırınları; hepsine selam.", "Vaihingen'in kampüsünde ders çalışan gençlere başarılar.", "Stuttgart'ta pazar sabahı kahvaltısı başka bir keyiftir.", "Bu şehrin tünelleri çok; Heslacher Tunnel'de radyo çekmezse kusura bakmayın.", "Stuttgart'ın gece manzarası, vadinin içinde bir yıldız tarlası.", "Bu şehirde komşuluk biraz mesafeli ama samimi.", "Bad Cannstatt'ın Kursaal'ı, şehrin en zarif binalarından.", "Stuttgart'ta yaşamak bir şans; şehrin değerini bilelim.", "Bu şehrin sokak müzisyenlerine selam, Königstraße sizinle güzel.", "Stuttgart'ın Mercedes'i, Porsche'si meşhur; bizim de arabeskimiz.", "Bu şehirde ilk defa S-Bahn'a binen çocuklar gibi heyecanlıyız.", "Fellbach'ın bağlarında yürüyüş yapanlar, manzaranın tadını çıkarın.", "Stuttgart'ın Weihnachtsmarkt'ında kestane kokusu var.", "Bu şehrin parkları, yeşilliği; Almanya'nın en yeşil şehirlerinden.", "Stuttgart'ta otopark bulmak bir sanattır; sanatçılara selam.", "Bu şehrin tarihi taşlarında bizim de izimiz var.", "Kornwestheim'dan Leonberg'e bütün komşu şehirlere selam.", "Stuttgart'ın bir de Frühlingsfest'i var; baharda Wasen yine dolar.", "Bu şehrin insanı tasarrufludur; ama gönül cömertliği bizden.", "Stuttgart'ta mahalle kahvesinde bir çay, şehrin en ucuz terapisi.", "Bu şehrin kalbi bazen trafikte sıkışır, ama durmaz.", "Möhringen'den Degerloch'a Stadtbahn ile çıkanlar, manzara güzel.", "Stuttgart'ın meydanlarında bazen bir saz sesi duyulur; o bizdendir.", "Bu şehrin gençleri, büyükleri, çocukları; hepsine Gönül FM'den selam.", "Stuttgart'ta sonbahar yaprakları, Schlossgarten'ı sarıya boyar.", "Bu şehrin S-Bahn'ları Strohgäu'ya da gelse, ne iyi olurdu; değil mi Hemmingen?", "Stuttgart'ın en güzel tarafı: herkes buraya bir yerden gelmiş, ama artık herkes buralı.", "Bu şehirde doğanlar Stuttgartlıdır, sonradan gelenler de; kapı açık.", "Bad Cannstatt'ın maden suyu kaynakları Avrupa'nın en büyüklerinden; şehrin bereketi.", "Stuttgart'ın kış akşamları erken kararır; biz ışığı açık tutarız.", "Bu şehrin kafeleri, döner salonları, pastaneleri; hepsine afiyet.", "Stuttgart'ta bir gün Schlossplatz'ta konser varsa, kaçırmayın.", "Bu şehrin insanı söylenir ama sever; Stuttgart'ı da öyle sever.", "Ditzingen'den, Gerlingen'den bizi dinleyenler, sizi de görüyoruz.", "Stuttgart'ın yokuşlarında bisiklet sürenler, helal olsun.", "Bu şehrin Hauptbahnhof'u bir gün yeraltına inecek; biz şimdiden gündeyiz.", "Stuttgart'ta yaşamak sabır ister; trafik, inşaat, yağmur. Ama değer.", "Bu şehrin en güzel sesi, pazar sabahı kilise çanları ve bizim plaklar.", "Stuttgart'ın Wasen'inde atlıkarıncaya binen çocuklar, uçar gibi.", "Bu şehrin bütün semtlerine, bütün gönüllerine selam.", "Stuttgart'ta herkesin favori bir döner dükkânı vardır; sizinki hangisi?", "Bu şehrin Stadtbahn'ında tanımadık kimse kalmadı.", "Stuttgart'ın tepelerindeki evlerden şehir avucunun içi gibi görünür.", "Bu şehrin sokaklarında bir zamanlar eski plakçılar vardı; biz o geleneği sürdürüyoruz.", "Stuttgart'ta pazar yerlerinde Türk esnafına selam, tezgâhlar bereketli.", "Bu şehrin bir de Mineralbad'ı var; sıcak suya girip dinlenmek gibisi yok.", "Stuttgart'ın Neckarpark'ında maç günleri bir başka.", "Bu şehirde bir gün mutlaka eski bir dosta rastlarsınız; Königstraße'de mesela.", "Stuttgart'ın havası bazen kapalı, ama insanları sıcak.", "Bu şehrin işçileri, öğrencileri, emeklileri; hepsi bu şehrin kalbi.", "Stuttgart'ta yaşayan herkes biraz Svap, biraz Türk, biraz dünya vatandaşı.", "Bu şehrin geceleri sakin, ama Gönül FM uyanık.", "Stuttgart'ın bağ evlerinde, Besenwirtschaft'larda oturanlara selam.", "Bu şehrin çarşılarında yürürken bir şarkı mırıldanın.", "Stuttgart'ın vadisinde yankılanan bir ses var: Gönül FM.", "Bu şehrin üstünden bulutlar geçer, biz kalırız.", "Stuttgart'ta bir otobüs şoförüne günaydın deyin, günü güzelleşir.", "Bu şehrin her köşesinde bir anımız var.", "Stuttgart'ın meydanında saat kulesi, biz de onun gibi dakikiz.", "Bu şehrin gençleri geleceği yazıyor, biz de şarkısını çalıyoruz.", "Stuttgart'ın sokakları dar, gönlü geniş.", "Bu şehrin Neckar'ı, Wilhelma'sı, Wasen'i, Fernsehturm'u; hepsi bizim.", "Stuttgart'ta yaşamak; sabah mesai, akşam kahvehane, gece arabesk.", "Bu şehrin bütün kahvehanelerine bu şarkıyı ithaf ediyoruz.", "Stuttgart'ın üzüm bağlarında çalışanlara, kolay gelsin.", "Bu şehrin S-Bahn'ında kulaklıkla bizi dinleyen gençler, sesi açın.", "Stuttgart'ın sabah sisinde Fernsehturm'un ucu kaybolur; büyülü bir manzara.", "Bu şehrin pazarlarında en taze domates Türk tezgâhındadır.", "Stuttgart'ın parklarında yürüyenler, sincaplara dikkat.", "Bu şehirde bir de Hemmingen var; küçük ama bizim için çok büyük.", "Stuttgart'ın Bohnenviertel'inde eski sokaklar, eski hikâyeler.", "Bu şehrin kalabalığında kaybolmayın; Gönül FM'i takip edin.", "Stuttgart'ın Karlshöhe'sinden gün batımı izleyenler, ne güzel bir yer seçtiniz.", "Bu şehrin insanları dakiktir; biz de bu şarkıyı tam zamanında çalıyoruz.", "Stuttgart'ta yağmur yağdığında Königsbau'nun kemerleri altında beklenir.", "Bu şehrin müzesi çok, tiyatrosu çok; arabeski de bizde.", "Stuttgart'ın Staatsgalerie'sine gidenler, sanatın tadını çıkarın.", "Bu şehrin kış sabahları ayaz olur; bereleri takın.", "Stuttgart'ın Marktplatz'ında Noel zamanı ışıklar yanar, ne güzel.", "Bu şehrin gönlü geniştir; her dilden, her renkten insana yer var.", "Stuttgart'ın tünellerinden çıkınca güneş gözünüzü alır; gözlük takın.", "Bu şehirde büyüyen biri, yokuşları sevmeyi öğrenir.", "Stuttgart'ın Uhlandshöhe'sinden bakın, şehir ayaklarınızın altında.", "Bu şehrin bir de Weissenhof'u var; dünyaca ünlü mimari.", "Stuttgart'ta sabah S-Bahn'ında herkes uykulu, akşam herkes yorgun; biz hep buradayız.", "Bu şehrin kalbinde bir arabesk frekansı atıyor.", "Stuttgart'ın yaz akşamlarında Schlossplatz'ın çimleri dolar taşar.", "Bu şehrin en güzel manzarası, sevdiklerinle birlikte bakılanıdır.", "Stuttgart'ta her mevsim ayrı güzel; ama sonbahar bir başka.", "Bu şehrin yollarında S-Bahn, U-Bahn, otobüs; biz frekansta.", "Stuttgart'ın Kunstmuseum'unun cam küpü geceleri parlıyor.", "Bu şehir bizim; sokakları, meydanları, insanları.", "Stuttgart'ta kahvaltı mekânları pazar günü dolu, erken gidin.", "Bu şehrin kalabalığında bir tanıdık yüz, bir şarkı kadar sevindirir.", "Stuttgart'ın Bad Cannstatt'ı, Feuerbach'ı, Zuffenhausen'i; hepsi ayrı dünya.", "Bu şehrin gençleri spor salonunda, büyükleri kahvehanede; herkes yerinde.", "Stuttgart'ın şehir ormanı çok güzel; hafta sonu yürüyüşe çıkın.", "Bu şehrin çocukları VfB formasıyla büyür.", "Stuttgart'ta bir de Strohgäubahn var; Hemmingen'den geçen tren, ne romantik.", "Bu şehrin güzelliğini anlatmaya şarkılar yetmez.", "Stuttgart'ın üstünden uçak geçiyor; Flughafen'den kalkanlara iyi yolculuklar.", "Bu şehrin her sabahı yeni bir başlangıç.", "Stuttgart'ın meydanlarında güvercinler, kahvehanelerde dostlar.", "Bu şehirde bizim de bir sesimiz var: Gönül FM.", "Stuttgart'ın sokaklarında Türkçe bir şarkı duyarsanız, bilin ki biziz.", "Bu şehrin insanı yorgun ama yılmaz.", "Bu şehrin geçmişinde de geleceğinde de bizim hikâyemiz var.", "Stuttgart'ın her semtinden, her sokağından dinleyenler; sağ olun.", "Bu şehir, gönlümüzün adresi.", "Stuttgart'ın ışıkları sönmez, Gönül FM susmaz.", "Bu şehrin havasını solumak bile güzel; özellikle bağlardan esen rüzgârı.", "Stuttgart'ın Neckar'ında yüzen kuğulara selam.", "Bu şehrin en güzel hali: herkesin birlikte olduğu bir bayram günü.", "Stuttgart'ta yaşamak, her gün biraz daha bu şehre âşık olmak demek.", "Bu şehrin dört bir yanından gelen mesajlar için teşekkürler.", "Stuttgart'ın kalbi plakta, plağın kalbi Stuttgart'ta.", "Stuttgart'ın sokaklarında her sabah yeni bir hikâye başlar.", "Bu şehirde Brezel ile simit aynı masada; Stuttgart böyle bir yer.", "Stuttgart'ın Schlossgarten'ında yürüyen herkese selam.", "Bu şehrin taşıyla toprağıyla gurur duyuyoruz.", "Stuttgart'ta yağmur da yağsa, güneş de açsa, biz yayındayız.", "Bu şehrin Stadtbahn'ları gece de çalışır, biz de.", "Stuttgart'ın Neckar vadisi sonbaharda kızıl ve altın renkte.", "Bu şehirde herkesin bir favori meydanı var; sizinki hangisi?", "Stuttgart'ın tepelerinden esen rüzgâr şarkılarımızı taşıyor.", "Bu şehrin bütün semtlerine bir şarkı ithaf ediyoruz.", "Stuttgart'ta Wasen zamanı geldi mi, şehir başka bir havaya bürünür.", "Bu şehrin insanı dürüsttür, çalışkandır; arabeski de sever.", "Stuttgart'ın meydanlarında çalan her müzik bizim için bir selam.", "Bu şehrin gençleri hem Stuttgartlı hem Türk; ikisi de gurur.", "Stuttgart'ın S-Bahn hatlarında yolculuk yapan herkese selam.", "Bu şehirde komşunuza bir tabak yemek götürmek hâlâ güzel bir adet.", "Stuttgart'ın şarap bağları ve bizim plak arşivimiz; ikisi de yıllandıkça güzelleşir.", "Bu şehrin parkları baharda çiçek açar, sonbaharda yaprak döker.", "Stuttgart'ta her mahallenin bir fırını, her fırının bir kokusu var.", "Bu şehrin kalbi Königstraße'de atar, ruhu kahvehanelerde.", "Stuttgart'ın Fernsehturm'u dünyanın ilk betondan TV kulesi; bizim şehrin gururu.", "Bu şehrin geçmişi de güzel, geleceği de.", "Stuttgart'ın her köşesinde bir tanıdık, her tanıdıkta bir selam.", "Bu şehrin akşamları, insanları ve şarkıları güzel.", "Stuttgart'ta yaşayan herkese Gönül FM'den sevgiler.", "Bu şehrin tepelerinde yürüyüş yapanlar, manzarayı bize de anlatın.", "Stuttgart'ın Bad Cannstatt'ında Pazar günü çarşı sakin, kahvehaneler dolu.", "Bu şehrin sokak lambaları bile bizim için yanıyor sanki.", "Stuttgart'ın sabah sisi, öğle güneşi, akşam rüzgârı; hepsi bizim.", "Bu şehirde bir gün bir konser verirsek, Schlossplatz'ta olsun.", "Stuttgart'ın her semtinde Gönül FM dinleniyor, biliyoruz.", "Bu şehrin gönlü büyük; hepimize yer var.", "Stuttgart'ın yeni Hauptbahnhof'u açılınca bir şarkıyla kutlayacağız.", "Bu şehrin en güzel sesi, insanların kahkahası.", "Stuttgart'ta herkes bir şekilde komşudur.", "Bu şehrin yollarında, sokaklarında, evlerinde Gönül FM çalsın.", "Stuttgart'ın kalbinden bütün dinleyicilere selam.", "Bu şehir bizi büyüttü, biz de onu seviyoruz.", "Stuttgart'ın vadisinde yankılanan bu şarkı, sizin için.", "Bu şehrin adı Stuttgart, radyosunun adı Gönül FM."]}, "INTRO": ["Şimdi kulaklar bizde: {B}.", "Sıradaki parça çok sevilenlerden: {B}.", "Bir klasik geliyor dostlar… {B}.", "Sesi biraz açın, çünkü şimdi {B}.", "Bu parçayı çalmadan geçmek olmazdı: {B}.", "Hazırsanız başlıyoruz: {B}.", "Bu şarkı bugün dertli olanlara gelsin: {B}.", "Biraz duygu, biraz ses, biraz da {A}… {T}.", "Sıradaki parçamızla devam: {B}.", "Bu bir istek parçası gibi ama değil, gönülden: {B}.", "Şimdi öyle bir şarkı ki, dinleyen bir daha dinler: {B}.", "Sahnede {A}… {T}.", "Fazla söze gerek yok: {B}.", "Bu şarkı kalbi kırık olanlara: {B}.", "Bir çay söyleyin, şarkı geliyor: {B}.", "Dinlemeye doyamadığımız bir parça: {B}.", "Şimdi hep birlikte eşlik edelim: {B}.", "Bu şarkıyı duyunca bir an durursunuz, görün bakın: {B}.", "Plak dönüyor, iğne yerinde: {B}.", "Ve karşınızda {A}… {T}!", "Az önce konuştuk, şimdi şarkı konuşsun: {B}.", "Bu parça hepimizin ortak hikâyesi: {B}.", "Arabeskin en güzel örneklerinden biri: {B}.", "Şimdi biraz ağır bir parça, ama hafifletecek: {B}.", "Bu şarkı Stuttgart'ın her köşesine: {B}.", "Kalbinizi hazırlayın: {B}.", "Plaklarımızın arasından seçtim, sizin için: {B}.", "Biraz geçmişe gidelim: {B}.", "Bu şarkıyı söylerken sesimiz kısılsa da olur: {B}.", "Ve şimdi, gönül telini titreten bir parça: {B}.", "Şarkı başlasın, dertler susun: {B}.", "Bu parçayı dinlerken gözlerinizi kapatın: {B}.", "Bir sonraki şarkımız çok özel: {B}.", "Hep birlikte, bir ağızdan: {B}.", "Sizden gelen bir istek değil ama sizin için: {B}.", "Bu şarkıyı ilk duyduğunuz yeri hatırlıyor musunuz? {B}.", "Kulaklar sonuna kadar açık: {B}.", "Şimdi biraz yükseliyoruz: {B}.", "Dertlinin dermanı geliyor: {B}.", "Bu parça yolda olanlara, eve gidenlere: {B}.", "Şimdi sırada {A} var, ne güzel… {T}.", "Bir şarkı ki, sözleri insanın içine işler: {B}.", "Bu şarkı sevenleri bir araya getirir: {B}.", "Plak değişti, hava değişti: {B}.", "Şimdi tam zamanı: {B}.", "Ve geliyor… {B}!", "Bu şarkıyla biraz nefes alalım: {B}.", "Bir sonraki parça tüylerinizi diken diken edecek: {B}.", "Sevenleri çok, dinleyenleri çok: {B}.", "Ses ver Stuttgart: {B}!", "Şimdi sakin ve derin bir parça: {B}.", "Hem dinleyelim hem düşünelim: {B}.", "Bu şarkı annelere, babalara, bütün aileye: {B}.", "Kaldığımız yerden devam ediyoruz: {B}.", "Bu parçanın her notası ayrı güzel: {B}.", "Gönül FM'den sizlere: {B}.", "Şarkılarla dertleşme saatindeyiz: {B}.", "Bu şarkıyı mırıldanmayan kalmasın: {B}.", "Şimdi biraz da {A} dinleyelim… {T}.", "Bir arabesk şaheseri: {B}.", "Bu şarkı bugün şehrin bütün kahvehanelerinde çalsın: {B}.", "Arkanıza yaslanın, gelsin: {B}.", "Sözleri ezbere bilenler, sesinizi duyalım: {B}.", "Ve şimdi plaktan, sizlere: {B}.", "Bu şarkının hikâyesini herkes kendi hayatında yazar: {B}.", "Bu şarkı geçmişe bir selam: {B}.", "Şimdi gönüllerin şarkısı: {B}.", "Biraz hüzün, biraz umut: {B}.", "Hep beraber dinliyoruz: {B}.", "Bu parça sabırla bekleyenlere: {B}.", "Ve söz şimdi şarkıda: {A}, {T}.", "Bu şarkı her dinlendiğinde yeni bir şey söyler: {B}.", "Ayrı bir yeri olan bir şarkı: {B}.", "Bu şarkı bu gecenin şarkısı olsun: {B}.", "Dostlar, şimdi bir efsane: {B}.", "Bir kez daha, gönülden: {B}.", "Ve şimdi en sevdiklerimizden: {B}.", "Bu şarkıyla birlikte sıcak bir çay: {B}.", "Hadi bakalım, eşlik etmeye hazır olun: {B}.", "Plakta sıra bu parçada: {B}.", "Şimdi bir parça ki, ilk notasından tanıyacaksınız: {B}.", "Hazırsanız iğneyi plağa koyuyorum: {B}.", "Bu şarkıyı duyunca elinizdeki işi bırakacaksınız: {B}.", "Sıradaki parça biraz ağır, ama tam kıvamında: {B}.", "Şimdi kulaklarınız bayram edecek: {B}.", "Bu şarkı tek başına bir hikâye: {B}.", "Bir çay koyun, bir de bunu dinleyin: {B}.", "Biraz geriye gidiyoruz, eski güzel günlere: {B}.", "Şimdi ses sizde, eşlik edin: {B}.", "Bu parçayı kaç kere dinlediniz? Bir kere daha: {B}.", "Sözleri ezbere bilenler hazır olsun: {B}.", "Dertlinin şarkısı, sevdalının marşı: {B}.", "Şimdi biraz duygusallaşacağız, hazır olun: {B}.", "Bu parça yüreği yananlara gelsin: {B}.", "Gecenin rengine uygun bir şarkı: {B}.", "Arşivin en güzel köşesinden: {B}.", "Bu şarkıyı ilk duyduğunuzda kaç yaşındaydınız? {B}.", "Söze ne hacet, şarkı konuşsun: {B}.", "Bir efsane parça geliyor: {B}.", "Biraz hüzün, biraz tutku, bolca arabesk: {B}.", "Plaklar arasında bir mücevher: {B}.", "Bu şarkı, bu anın şarkısı: {B}.", "Hep birlikte, sesimiz çıktığı kadar: {B}.", "Şimdi gözlerinizi kapatın ve dinleyin: {B}.", "Bu parça kalbin tam ortasına: {B}.", "Bir şarkı ki, sözleri dilden düşmez: {B}.", "Yavaş yavaş, usul usul geliyor: {B}.", "Şimdi sırada öyle bir şarkı var ki: {B}.", "Arabeskin altın çağından: {B}.", "Bu parçayı çalarken ben bile duygulanıyorum: {B}.", "Hadi bakalım, bir tane daha: {B}.", "Bu şarkıya ne kadar çok kişi eşlik etti kim bilir: {B}.", "Şimdi biraz tempo, biraz coşku: {B}.", "Bu şarkının her kelimesi ayrı bir dert: {B}.", "Plağı çevirdim, karşınızda: {B}.", "Dinlemeye doyulmayan bir parça daha: {B}.", "Sıra geldi en sevdiklerimizden birine: {B}.", "Bu parça dinleyen herkese iyi gelir: {B}.", "Arkanıza yaslanın, çayınızı alın: {B}.", "Bu şarkı geçmişten bir mektup gibi: {B}.", "Şimdi biraz derinlere iniyoruz: {B}.", "Bu parçayı sevmeyen yoktur: {B}.", "Bir klasik, bir başyapıt: {B}.", "Hazır mıyız? Başlıyoruz: {B}.", "Bu şarkı dertlere merhem: {B}.", "Biraz yükseltelim sesi: {B}.", "Bu parça kırık kalplere: {B}.", "Sizin için seçtim, gönülden: {B}.", "Bir şarkı, bin hatıra: {B}.", "Bu parça yolculara, yolda olanlara: {B}.", "Şimdi bir an durun ve dinleyin: {B}.", "Bu şarkıyı dinlerken dertler hafifler: {B}.", "Yıllar geçse de eskimeyen bir parça: {B}.", "Hadi, mırıldanmaya hazır olun: {B}.", "Bu şarkı tam da bu saatin şarkısı: {B}.", "Bir sonraki parçamız hepimizin ortak hatırası: {B}.", "Plaktan, sizin için: {B}.", "Şimdi biraz da sevdadan bahsedelim: {B}.", "Bu parça gözleri dolduranlardan: {B}.", "Sıradaki şarkı ayrılıktan, özlemden: {B}.", "Bu parçanın sözlerine kulak verin: {B}.", "Şimdi arabesk zamanı: {B}.", "Bir şarkı ki, dinledikçe derinleşir: {B}.", "Bu parça sabırla bekleyenlere ödül: {B}.", "Şimdi sesi biraz açın, pişman olmazsınız: {B}.", "Bu şarkı her dinleyişte yeni bir şey söyler: {B}.", "Geliyor, geliyor… {B}!", "Bu parça hepimizin içindeki o sesi anlatır: {B}.", "Şimdi bir başyapıt dinleyeceğiz: {B}.", "Bu şarkı dinlenmez, yaşanır: {B}.", "Bir parça daha, gönülden gönüle: {B}.", "Sıradaki şarkımız, tüyleri diken diken edenlerden: {B}.", "Bu şarkıyı söyleyenin sesi bir başka: {B}.", "Şimdi plak dönsün, gönüller dinlensin: {B}.", "Bu parça bu akşamın yıldızı: {B}.", "Şimdi kulaklarımızı açalım: {B}.", "Bu şarkı geçmişin en güzel sayfalarından: {B}.", "Bir dertli şarkı daha: {B}.", "Bu parçayı dinlerken bir dilek tutun: {B}.", "Şimdi tempo biraz yükseliyor: {B}.", "Bu şarkı annemizin, babamızın gençliğinden: {B}.", "Sıradaki parça, kalbe dokunanlardan: {B}.", "Bu şarkı ile birlikte bir nefes alalım: {B}.", "Şimdi duyacağınız şarkı, gönüllerin ortak dili: {B}.", "Bu parça hayatı anlatıyor: {B}.", "Hep beraber, sesimizi duyuralım: {B}.", "Bu şarkıyı sevdiğiniz birine ithaf edin: {B}.", "Bir parça ki, unutmak mümkün değil: {B}.", "Şimdi plağın en güzel yerine geldik: {B}.", "Bu şarkı sizi alıp götürecek: {B}.", "Sıradaki parça, arabeskin kalbinden: {B}.", "Bu şarkı en sevdiğim parçalardan biri, söylemem lazım: {B}.", "Şimdi ışıkları biraz kısın: {B}.", "Bu parçayla dertlere bir mola: {B}.", "Bir şarkı daha, bir hikâye daha: {B}.", "Bu parça sizin için çalıyor: {B}.", "Şimdi biraz da umut dolu bir parça: {B}.", "Bu şarkının hikâyesi uzun, dinlemesi kısa: {B}.", "Sıradaki parçamız çok sevilenlerden: {B}.", "Bu şarkı ile biraz hayal kuralım: {B}.", "Şimdi duyacağınız şarkı yıllara meydan okuyor: {B}.", "Bu parça kalbinizin bir köşesinde yer edecek: {B}.", "Bir çay daha, bir şarkı daha: {B}.", "Bu şarkı her derde deva: {B}.", "Şimdi plaktan yükselen ses: {B}.", "Bu parçayı dinlemeden geçmek olmaz: {B}.", "Sıradaki şarkı, sevdalılara: {B}.", "Bu şarkı bir zamanlar her yerde çalardı: {B}.", "Şimdi kulaklarınız pas silsin: {B}.", "Bu parça, gönül telini titretecek: {B}.", "Bir şarkı ki, her notası ayrı güzel: {B}.", "Bu şarkıyı dinlerken kendinizi bırakın: {B}.", "Şimdi sırada bir efsane var: {B}.", "Bu parça geçmişle bugünü birleştiriyor: {B}.", "Sıradaki şarkı yüreğinize dokunacak: {B}.", "Bu şarkının sözleri hâlâ geçerli: {B}.", "Şimdi gelsin, bir arabesk klasiği: {B}.", "Bu parça yorgun kalplere: {B}.", "Bir şarkı ki, dinleyen bir daha ister: {B}.", "Bu şarkı ile birlikte biraz dertleşelim: {B}.", "Şimdi plaklar arasından bir hazine: {B}.", "Bu parça bu şehrin bütün kahvehanelerine: {B}.", "Sıradaki şarkı, gönüllerin sesi: {B}.", "Bu şarkıyı dinlerken içiniz ısınsın: {B}.", "Şimdi tam zamanı, gelsin: {B}.", "Bu parça eski dostlara: {B}.", "Bir şarkı ki, sözleri bir ömür anlatır: {B}.", "Bu şarkı sevdiklerinizi hatırlatacak: {B}.", "Şimdi çalacağım parça benim için çok özel: {B}.", "Bu parça yüreği temiz olanlara: {B}.", "Sıradaki şarkıyla biraz duygulanalım: {B}.", "Bu şarkı bir dönemin sesi: {B}.", "Şimdi sesimizi yükseltelim: {B}.", "Bu parçayla birlikte geçmişe bir yolculuk: {B}.", "Bir şarkı daha, gönül defterinden: {B}.", "Bu şarkı bu gece çok yakışacak: {B}.", "Şimdi duyacağınız ses, arabeskin en güzellerinden: {B}.", "Bu parça yalnızlara yoldaş: {B}.", "Sıradaki şarkı, uzaktakilere selam: {B}.", "Bu şarkının ritmi kalbinizle atacak: {B}.", "Şimdi biraz da neşelenelim: {B}.", "Bu parça, kimsenin unutmadığı bir şarkı: {B}.", "Bir şarkı ki, her dinlenişte gözler dolar: {B}.", "Bu şarkı bu anı ölümsüzleştirsin: {B}.", "Şimdi sırada sevilen bir ses: {A}… {T}.", "Bu parçada {A} döktürüyor: {T}.", "Sıradaki şarkı: {T}. Seslendiren: {A}.", "Biraz {A} dinlemenin vakti geldi: {T}.", "Şimdi sahne {A} için: {T}.", "Bu sesi tanımayan var mı? {A}… {T}.", "Sırada usta bir ses: {A}, {T}.", "Şimdi plakta {A} var, şarkının adı {T}.", "Bu parça {A} imzalı: {T}.", "Sevenlerine müjde: {A}, {T}.", "Şimdi dinleyeceğimiz ses: {A}. Şarkı: {T}.", "Bu sesin sahibi {A}; şarkısı {T}.", "Bir {A} klasiği geliyor: {T}.", "Şimdi gönüllere {A} sesleniyor: {T}.", "Arabeskin büyük ismi {A}… {T}.", "Şimdi kulaklar {A} için açılsın: {T}.", "Bu parçada ses {A}, söz yürekten: {T}.", "Sıradaki parçamız {T}; yorumuyla {A}.", "Bu güzel sesi dinleyelim: {A}… {T}.", "Ve şimdi plaktan {A}: {T}.", "Gönüllerin sesi {A}, şarkısı {T}.", "Şimdi bir {A} şarkısı, adı {T}.", "Uzun zamandır çalmamıştık: {A}, {T}.", "Bu şarkıyı {A} kadar güzel söyleyen az: {T}.", "Şimdi duyacağınız ses {A}… şarkımız {T}.", "Plak dönüyor, ses {A}: {T}.", "Bir {A} parçası, kalpten: {T}.", "Şimdi {A} ile biraz dertleşelim: {T}.", "Bu şarkının sahibi {A}: {T}.", "Sırada sevilen bir yorum: {A}, {T}.", "Şimdi biraz {A}, biraz da hüzün: {T}.", "Bu parçada {A} bambaşka: {T}.", "Bir {A} şarkısı daha geliyor: {T}.", "Şimdi {A} söylüyor, biz dinliyoruz: {T}.", "Bu şarkı {A} yorumuyla: {T}.", "Arabeskin unutulmaz sesi {A}… {T}.", "Şimdi sırada bir usta: {A}. Şarkı: {T}.", "Bu parçayla {A} geliyor: {T}.", "Bir ses ki, tanımayan yok: {A}… {T}.", "Şimdi {A} ve unutulmaz şarkısı {T}.", "Bu şarkının hakkını {A} veriyor: {T}.", "Sırada {A} var, eşlik etmeye hazır olun: {T}.", "Şimdi dinlenecek ses {A}, şarkı {T}.", "Bu parçada yürek {A}, söz {T}.", "Bir {A} şaheseri: {T}.", "Şimdi plakta usta işi bir yorum: {A}, {T}.", "Bu şarkıyla {A} kalbimize dokunuyor: {T}.", "Şimdi bir ses geliyor ki, kalbin derinliklerinden: {B}.", "Bu şarkıyı sevdiğiniz birine gönderin, o da dinlesin: {B}.", "Sıradaki parça dertli gönüllere bir merhem: {B}.", "Bu şarkının sözleri bir şiir gibi: {B}.", "Şimdi plağın öbür yüzüne geçiyoruz: {B}.", "Bu parça hepimizin gençliğinden: {B}.", "Hazırlıklı olun, bu şarkı vurur: {B}.", "Bu parçayı sesi sonuna kadar açıp dinleyin: {B}.", "Şimdi sizlerle eskimeyen bir şarkı: {B}.", "Bu şarkı gönül telini sızlatacak: {B}.", "Sıradaki şarkımız bir arabesk efsanesi: {B}.", "Bu parça hasret çekenlere: {B}.", "Şimdi duygular biraz yükseliyor: {B}.", "Bu şarkıyı her duyduğumda aklıma bir hatıra gelir: {B}.", "Bir parça ki, kalpleri birleştirir: {B}.", "Bu şarkının ilk notası bile yeter: {B}.", "Şimdi bir parça ki, söze gerek bırakmaz: {B}.", "Bu şarkı sizin de hikâyeniz olabilir: {B}.", "Sıradaki parça bir zamanların hit şarkısı: {B}.", "Bu parçayı dinlerken bir an durun: {B}.", "Şimdi biraz da aşktan bahsedelim: {B}.", "Bu şarkıyla birlikte geçmişe dönüyoruz: {B}.", "Bir parça ki, yıllardır dillerde: {B}.", "Bu şarkı tam size göre: {B}.", "Şimdi sırada sizin de sevdiğinize eminim bir parça: {B}.", "Bu parça gönlünüze iyi gelsin: {B}.", "Sıradaki şarkı ile biraz dertleşelim: {B}.", "Bu şarkıyı dinlemeyen kalmasın: {B}.", "Şimdi yüreğinizi açın: {B}.", "Bu parça hiç eskimeyecek: {B}.", "Bir şarkı ki, her kuşak bilir: {B}.", "Bu şarkının ruhu arabesk: {B}.", "Şimdi gönül FM'in en sevilenlerinden: {B}.", "Bu parça bu gecenin hediyesi: {B}.", "Sıradaki şarkı ile duygulanmaya hazır olun: {B}.", "Bu şarkı için ayrı bir sevgim var: {B}.", "Şimdi eşlik etmek serbest: {B}.", "Bu parça dinledikçe güzelleşir: {B}.", "Bir şarkı ki, kalpte yer eder: {B}.", "Bu şarkı ile gönüllere selam: {B}."], "OUTRO": ["{T}… {A} ne güzel söyledi.", "Az önce {A} vardı, {T} çaldı.", "{T}, seslendiren {A}; alkışlar ona.", "Bu şarkı {A} imzalı {T} idi.", "{T}… Sözleri hâlâ kulağımızda.", "Dinlediğimiz parça {T}, sesi {A}.", "{A}, {T}; her dinleyişte ayrı tat.", "Ah {T}… {A} yine yaktı yıktı.", "{T} bitti ama tadı bitmedi.", "{A} ile {T}; bir klasik daha.", "Bu güzel parça {T} idi, {A} yorumuyla.", "{T}… Böyle şarkılar az yazılır.", "Bir şarkı daha geride kaldı: {T}, {A}.", "{T}, sesiyle {A}; teşekkürler.", "{T} ile biraz dertleştik, değil mi?", "İşte {T}, işte {A}; başka söze gerek yok.", "{T}… Bu şarkı başka bir zaman tekrar gelecek.", "{A} söyledi, biz dinledik: {T}.", "{T}; kalbe dokunan cinsten.", "{A} imzalı bu güzel parçanın adı {T}.", "{T}… Kimbilir kaç kişi eşlik etti.", "{A} ve {T}; arabeskin unutulmazlarından.", "{T} bitti, sıra yeni şarkıda.", "Bu şarkının adı {T}, unutmayın.", "{A} bizi yine duygulandırdı: {T}.", "{T}… Sesiyle {A}. Ne diyelim, ellerine sağlık.", "Az önce dinlediğimiz {T}; söyleyen {A}.", "{A} yine yaptı yapacağını: {T}.", "{T} bitti, ama içimizde çalmaya devam ediyor; {A} sağ olsun.", "Bu güzel parça {T} idi; sesi {A}.", "{A} söyledi, gönüller dinledi: {T}.", "{T}… Kaç kere dinlesek doymayız; {A} yorumuyla.", "Şarkı {T}, sanatçı {A}; alkış ikisine de.", "{A} ile {T}… Böylesi zor bulunur.", "{T} çaldı, {A} söyledi, biz dertlendik.", "Hâlâ kulağımızda: {T}. {A}, teşekkürler.", "{T} böyle bir şarkı işte; {A} sesinden.", "{A} imzalı {T}; bir klasik daha geride kaldı.", "Bu şarkı {T}; yorumlayan {A}. Gönüllere iyi geldi.", "{T} sona erdi; {A} bir kez daha yüreğimize dokundu.", "Dinlediğimiz parça {T}; kim söyledi? {A} tabii.", "{A} ve {T}; yıllar geçse de eskimeyen bir ikili.", "{T}… Bu şarkıdan sonra bir nefes almak lazım. Seslendiren {A}.", "{T} ile biraz dertleştik; {A} sağ olsun.", "Az önceki şarkı {T}; ses {A}; his bizden.", "{T}; {A} bu şarkıda bambaşkaydı.", "{A} sesiyle {T}… Tüylerim diken diken.", "{T} bitti; {A} yüreğinize sağlık.", "Plaktan yükselen {T} idi; sesi {A}.", "Bir {A} klasiği: {T}. Kim eşlik etti, el kaldırsın.", "{T}… Sözleri ne kadar da doğru; {A} yorumuyla.", "Şarkının adı {T}, unutmayın; seslendiren {A}.", "{A} bir kez daha döktürdü: {T}.", "{T} çaldı, dertler hafifledi; {A} sağ olsun.", "{T}; {A} bu şarkıyı söylerken sanki bizi anlatıyor.", "Bu parça {T} idi; {A} sesinden dinledik.", "{A} ve unutulmaz {T}… Devam ediyoruz.", "{T} geride kaldı ama tadı damakta; {A}, teşekkürler.", "Dinlediğiniz şarkı {T}; yorumlayan {A}. Gönül FM'de.", "{T}… {A} her zamanki gibi muhteşem.", "{A} bize {T} şarkısını söyledi; biz de içimizden eşlik ettik.", "{T}; bu şarkıyı bir kez daha çalacağız, söz. Seslendiren {A}.", "{A} ve {T}; arabeskin altın sayfalarından.", "{T} bitti; bir sonraki şarkıya geçmeden önce {A} için bir alkış.", "Bu güzel şarkının adı {T}, sesi {A}.", "{T}… İşte buna şarkı denir. Söyleyen {A}.", "{A} sesiyle {T}; gecenin en güzel anlarından biriydi.", "{T}; {A} söyledi, yürekler titredi.", "Az önce çalan {T}; seslendiren {A}. Bu şarkı hepimizin.", "{T} ile geçmişe bir yolculuk yaptık; rehberimiz {A}.", "{A} imzası taşıyan {T} idi.", "{T}… Sözlerin her biri ayrı bir hikâye. {A}, sağ ol.", "{A} sesiyle {T}; şarkı bitti, his bitmedi.", "{T}; kalbin tam ortasından. Seslendiren {A}.", "Bu parça {T} idi; {A} yorumuyla. Ne güzel.", "{T} çaldı, şimdi biraz sessizlik… Söyleyen {A}.", "{A} yine yüreklere dokundu: {T}.", "{T}; bu şarkıyı dinleyip de duygulanmayan var mı? {A} sesinden.", "{T}… Ne zaman dinlesem başka bir anlam buluyorum. Yorumlayan {A}.", "{A}, {T}; bir başyapıt daha.", "{T} bitti, sıra yeni şarkıda; {A} için teşekkürler.", "Dinlediğimiz parça {T}; söyleyen {A}. Gönülden alkışlar.", "{T}; {A} bu şarkıda sesini konuşturdu.", "Az önce {A} vardı; {T} ile gönüllere seslendi.", "{T}… {A} yorumuyla bir daha dinlemek isterdim.", "{A} sesiyle dinlediğimiz {T}; çok sevilenlerden.", "{T}; şarkı bitti ama hikâye devam ediyor. Seslendiren {A}.", "Bu parçanın adı {T}; yorumlayan {A}. Kalbimize dokundu.", "{T}… {A} ne de güzel söyledi.", "{A} ve {T}; Gönül FM'in vazgeçilmezlerinden.", "{T} geride kaldı; {A} sesi kulağımızda.", "Plakta {A} vardı, şarkının adı {T}.", "{T}; işte arabesk bu. Seslendiren {A}.", "{A} bize {T} ile güzel bir an yaşattı.", "{T}… Gözler doldu mu? Doldu. {A} sağ olsun.", "Az önceki parça {T}; ses {A}. Unutulmaz.", "{T}; {A} bu şarkıyla yine kalpleri fethetti.", "{A} imzalı bu güzel şarkı {T} idi.", "{T} bitti; bir sonraki parça da en az onun kadar güzel. Bu arada sesi {A}.", "Bu şarkı {T}; sesiyle {A}. Dinlediğiniz için sağ olun.", "{T}… {A} her dinleyişte ayrı güzel.", "{A} sesinden {T}; gönüllere şifa.", "{T}; tam da bu saatin şarkısıydı. Söyleyen {A}.", "{T}; {A} bu parçayla bir kez daha gönülleri fethetti.", "Az önce çalan şarkı {T}; seslendiren {A}. Ne güzel bir yorum.", "{T}… {A} bu şarkıyı adeta yaşayarak söylüyor.", "{A} sesiyle {T}; bu şarkı bize hep iyi gelir.", "{T} sona erdi; {A} için gönülden bir alkış.", "Dinlediğimiz parça {T}; yorumlayan {A}. Unutulmazlar arasında.", "{T}; {A} söyledi, kalpler dinledi.", "{A} ve {T}; bu ikili hiç eskimeyecek.", "{T}… Bu şarkı her zaman ayrı bir yer tutar; sesi {A}.", "Az önceki parça {T} idi; {A} imzalı.", "{T}; şarkı bitti ama yankısı sürüyor. Seslendiren {A}.", "{A} yine yüreklere seslendi: {T}.", "{T}… Böyle bir yorum için {A}, teşekkürler.", "Bu şarkı {T}; {A} sesiyle dinledik.", "{T} çaldı; {A} bu şarkıda gerçekten döktürdü.", "{A} imzalı {T}; bir başyapıt daha geride kaldı.", "{T}; dinlerken içim ısındı. Söyleyen {A}.", "Az önce {A} vardı, şarkının adı {T}.", "{T}… {A} yorumuyla bu şarkı başka bir boyut kazanıyor.", "{A} sesiyle {T}; gönüllere bir şifa.", "{T}; bu şarkıyı sevmeyen yoktur. Seslendiren {A}.", "Dinlediğiniz parça {T}; {A} yorumuyla. Gönül FM'de.", "{T} bitti; {A} sesiyle bir kez daha duygulandık.", "{A} ve {T}; arabeskin gururu.", "{T}… {A} bu parçayla tarih yazdı.", "Bu güzel parça {T}; yorumlayan {A}.", "{T}; kalpten gelen bir ses: {A}.", "{A} söyledi, biz dinledik, gönüller hafifledi: {T}.", "{T} geride kaldı; {A} için teşekkürler.", "{T}… Bu şarkı her dinlenişte yeni bir anlam kazanır. Sesi {A}.", "{A} imzasıyla {T}; dinleyen herkese iyi geldi.", "{T}; {A} bu şarkıyı söylerken kalbini koymuş.", "Az önce dinlediğimiz {T}; seslendiren {A}.", "{T} sona erdi; ama {A} sesi kulağımızda.", "{A} ve {T}; Gönül FM'den sizlere.", "{T}… Ne kadar güzel bir şarkıydı; {A} sağ olsun.", "{T}; bu şarkı hepimizin. Seslendiren {A}.", "{A} sesiyle {T}; bir zamanların en sevilenlerinden.", "{T}… {A} bu şarkıda adeta konuşuyor.", "Bu parça {T} idi; {A} yorumuyla. Devam ediyoruz."], "OUTRO_NA": ["{T}… Ne güzel bir parçaydı.", "Dinlediğimiz şarkı {T} idi.", "{T} bitti ama tadı kaldı.", "Bir güzel parça daha: {T}.", "{T}… Böyle şarkılar az bulunur.", "{T}… Ne güzel bir parçaydı, değil mi?", "Az önce dinlediğimiz şarkı {T} idi.", "{T} bitti, ama tadı damakta.", "Bu güzel parçanın adı {T}.", "{T}; bir kez daha dinlesek fena olmaz.", "Şarkı bitti: {T}. Devam ediyoruz.", "{T}; kalbe dokunan cinsten bir parça.", "Dinlediğiniz şarkı {T}; Gönül FM'de.", "{T} ile biraz dertleştik.", "{T}… İşte buna şarkı denir.", "Az önceki parça {T}; çok sevilenlerden.", "{T}; bu şarkıyı unutmayın.", "{T} geride kaldı, sıra yenisinde.", "Bu şarkı {T} idi; eşlik edenleri duyduk.", "{T}; gözleri dolduran cinsten.", "{T} bitti, bir nefes alalım.", "Plaktan yükselen {T} idi.", "{T}… Ne zaman dinlesek ayrı güzel.", "{T}; bu şarkı her zaman ayrı güzel.", "{T}… Ne güzel bir parça, değil mi?", "Az önce çalan şarkı {T}; çok sevilenlerden.", "{T} geride kaldı; tadı damakta.", "{T}; bir kez daha dinlesek fena olmazdı.", "{T}… Sözleri kalbe dokunuyor.", "Bu güzel parça {T} idi.", "{T}; şarkı bitti, his devam ediyor.", "{T}… Bu şarkıyı unutmayın.", "Az önceki parça {T}; eşlik edenleri duyduk.", "{T}; gönüllere iyi geldi.", "{T} bitti, yeni bir şarkıya geçiyoruz.", "{T}… İşte arabesk.", "{T}; bu şarkı her dinlenişte ayrı tat.", "Dinlediğimiz şarkı {T}; Gönül FM'de.", "{T}; kalbe dokunan bir parça.", "{T}… Gözler doldu mu?", "{T}; bu şarkı hepimizin.", "{T} bitti; devam ediyoruz."], "LINERS": ["Gönül FM… Stuttgart'ın gönül sesi!", "Gönül FM, gönülden gönüle, gece gündüz!", "Burası Gönül FM… Arabesk burada çalar!", "Doksan sekiz nokta yedi… Gönül FM!", "Gönül FM… Dertler burada paylaşılır!", "Stuttgart dinliyor… Gönül FM!", "Gönül FM… Plak dönüyor, gönül dönüyor!", "Bu frekans sizin… Gönül FM!", "Gönül FM… Çay sıcak, şarkı sıcak!", "Arabeskin kalbi Stuttgart'ta atıyor… Gönül FM!", "Gönül FM… Hep yanınızda!", "Bir dost sesi… Gönül FM!", "Gönül FM… Damar arabeskin adresi!", "Stuttgart'ın arabesk radyosu… Gönül FM!", "Gönül FM… Kulağınızın pası silinsin!", "Bütün semtlere, bütün gönüllere… Gönül FM!", "Gönül FM… Bir plak, bir çay, bir muhabbet!", "Ses ver Stuttgart… Gönül FM!", "Gönül FM… Şarkılar susmaz!", "Doksan sekiz nokta yedide gönüller buluşur!", "Gönül FM… Gece de gündüz de burada!", "Arabeskin evi… Gönül FM!", "Gönül FM… Bu şehir bizim, bu ses bizim!", "Gönül FM… Dinleyen herkese selam!", "Kalpten kalbe… Gönül FM!", "Gönül FM… Stuttgart'ın arabesk frekansı!", "Gönül FM… Çay sizden, plak bizden!", "Gönül FM… Gece gündüz, gönülden gönüle!", "Burası Gönül FM… Ses ver Stuttgart!", "Gönül FM… Dertler paylaşıldıkça azalır!", "Gönül FM… Stuttgart'ın kalbi burada atıyor!", "Gönül FM… Bir dost sesi, bir arabesk!", "Gönül FM… Bu frekans sizin!", "Gönül FM… Damar arabeskin evi!", "Gönül FM… Kahvehaneden mutfağa, her yerde!", "Gönül FM… Stuttgart dinliyor!", "Gönül FM… Gönüller burada buluşur!", "Gönül FM… Bad Cannstatt'tan Hemmingen'e!", "Gönül FM… Şarkılar susmaz, gönüller susmaz!", "Gönül FM… Arabesk burada yaşıyor!", "Gönül FM… Gecenin ve gündüzün sesi!", "Gönül FM… Yüreğinize iyi gelir!", "Gönül FM… Neckar kıyısından gönüllere!", "Gönül FM… Arabeskin Stuttgart adresi!", "Gönül FM… Ses sizde, söz bizde!", "Gönül FM… Bir şarkı, bin hatıra!", "Gönül FM… Gönlü olanın radyosu!", "Gönül FM… Fernsehturm kadar yüksek, Neckar kadar derin!", "Gönül FM… Eski plaklar, yeni gönüller!", "Gönül FM… Her saatte bir dert, her dertte bir şarkı!", "Gönül FM… Stuttgart'ın dört bir yanında!", "Gönül FM… Sesi açın, gönlü açın!", "Gönül FM… Plaklar döner, gönül döner!", "Gönül FM… Dertli de dinler, mutlu da!", "Gönül FM… Bir frekans, bir aile!", "Gönül FM… Kalpten kalbe yayın!", "Gönül FM… Arabeskin kalbi!", "Gönül FM… Gönül sizi bekler!", "Gönül FM… Stuttgart'ın her köşesinde!", "Gönül FM… Bir şarkı, bir dost!", "Gönül FM… Arabesk hiç bitmez!", "Gönül FM… Gönlünüzün radyosu!", "Gönül FM… Dinleyen kazanır!", "Gönül FM… Gece de gündüz de sizinle!", "Gönül FM… Çay, plak, muhabbet!", "Gönül FM… Kalbin frekansı!", "Gönül FM… Bad Cannstatt'tan bütün dünyaya!", "Gönül FM… Arabeskin Stuttgart'taki sesi!", "Gönül FM… Gönüller açık, plaklar hazır!", "Gönül FM… Bir dertli bir dertliyi bulur!", "Gönül FM… Stuttgart'ın gece sesi!", "Gönül FM… Sabahın ilk şarkısı, gecenin son şarkısı!", "Gönül FM… Damardan, yürekten!", "Gönül FM… Stuttgart sizi dinliyor!", "Gönül FM… Bu şehir bu sesi sever!", "Gönül FM… Gönül ne isterse!", "Gönül FM… Plaklar döner, hayat döner!", "Gönül FM… Her an yanınızda!"], "WX": {"acik": ["Gökyüzü pırıl pırıl, Stuttgart güzel bir gün yaşıyor.", "Hava açık, dışarı çıkmak için güzel bir fırsat.", "Bulut yok, gönülde de bulut olmasın.", "Açık havada Schlossplatz'ın çimleri dolmuştur.", "Güneş de bizi dinliyor sanki.", "Gökyüzü masmavi; böyle havada evde oturmak günah.", "Güneş tepede, gözlüğünüzü unutmayın.", "Hava açık, ruhunuzu da açın.", "Bugün bulut yok, dert de olmasın.", "Açık havada Killesberg'den bütün şehir görünür.", "Güneşli günlerde Stuttgart başka güzel.", "Böyle güzel havada bir yürüyüşe çıkın."], "kapali": ["Bulutlar şehrin üstünde, ama moralimiz yüksek.", "Gri bir gün, renkli şarkılarla açalım.", "Gökyüzü kapalı, çaylar açık.", "Bulutlu havada arabesk daha güzel gider.", "Güneş saklambaç oynuyor bugün.", "Gökyüzü kapalı ama gönül açık.", "Bulutlar alçakta; şarkılar yükseltsin moralimizi.", "Gri bir gün; renkli bir şarkı geliyor.", "Güneş bugün izinli, biz nöbetteyiz.", "Kapalı havada bir sıcak çay, bir arabesk; bu ikili hiç yanılmaz.", "Bulutlar şehrin üstünde, biz altında şarkı söylüyoruz.", "Hava kapalı ama içimiz aydınlık."], "sis": ["Sis var, araç kullananlar farlarınızı yakın.", "Sisin içinde şehir masal gibi.", "Görüş mesafesi düşük, yavaş gidin dostlar.", "Sis kalkınca her şey daha net görünür.", "Neckar vadisi sise gömülmüş.", "Sis yoğun; farları yakın, yavaş gidin.", "Sisin içinde Fernsehturm kaybolmuş, merak etmeyin, yerinde.", "Sisli havada yayalara dikkat.", "Vadiye sis çökmüş, şehir bir masal gibi.", "Sis kalkana kadar acele etmeyin.", "Görüş mesafesi düşük; şarkılar ise net.", "Sisli sabahlar, sıcak çaylar."], "yagmur": ["Yağmur yağıyor, şemsiyeleri unutmayın.", "Yağmur sesi ile arabesk, ikisi iyi anlaşır.", "Camlara vuran damlalar şarkıya eşlik ediyor.", "Islak sokaklarda dikkatli yürüyün.", "Yağmur bereket getirir derler.", "Yağmur yağıyor; şemsiyesiz çıkanlar, kapüşonu takın.", "Camdaki yağmur damlaları şarkıya ritim tutuyor.", "Yağmurlu havada sokaklar kaygan, dikkatli yürüyün.", "Yağmur yağarken arabesk dinlemek ayrı bir keyif.", "Islanan çamaşırları toplayın, yağmur bastırıyor.", "Yağmur bereket getirir; bağlara, bahçelere iyi gelir.", "Bu yağmurda en iyisi evde oturmak."], "kar": ["Kar yağıyor, sıkı giyinin.", "Beyaz örtü şehrin üstünde, ne güzel.", "Kar yağarken sıcak bir çay şart.", "Yollar kaygan olabilir, dikkat edin.", "Kardan adam yapacaklar, eldivenleri unutmasın.", "Kar yağıyor; atkı, bere, eldiven şart.", "Kar yağarken Stuttgart'ın tepeleri bembeyaz.", "Yollar buzlu olabilir; acele etmeyin.", "Kardan adam yapan çocuklar, burnuna havuç koymayı unutmayın.", "Kar tanelerini izlerken bir çay, bir şarkı.", "Karlı havada S-Bahn gecikebilir; sabır.", "Bembeyaz bir şehir; ne güzel."], "firtina": ["Fırtına var, mecbur değilseniz dışarı çıkmayın.", "Rüzgâr sert, balkondaki eşyaları toplayın.", "Fırtınalı havada evde kalın, biz yanınızdayız.", "Gök gürlüyor, biz şarkıyla cevap veriyoruz.", "Fırtına geçer, şarkı kalır.", "Fırtına var; balkondaki saksıları içeri alın.", "Rüzgâr çok sert, ağaç altında durmayın.", "Fırtınada dışarı çıkmayın; biz buradayız.", "Gök gürlüyor; korkmayın, şarkı yanınızda.", "Fırtınalı havada yollar tehlikeli, dikkat.", "Rüzgâr pencerelere vuruyor, biz plağa.", "Fırtına geçer, şarkılar kalır."]}};
  function outroLine(s) {
    const a = (s.artist || '').trim(), t = title(s);
    return rnd(a ? [
      `${t}. Yorumlayan ${a}.`, `Dinlediğiniz parça ${t}, seslendiren ${a}.`, `${a} imzalı ${t} idi.`,
      `Ne güzel söyledi değil mi? ${a}, ${t}.`, `${t}… Ah ah. ${a} yorumuyla dinlediniz.`
    ].concat(FM_LINES.OUTRO.map(x => x.split('{A}').join(a).split('{T}').join(t))) : [`${t} idi.`, `Dinlediğiniz parça ${t}.`].concat(FM_LINES.OUTRO_NA.map(x => x.split('{T}').join(t))));
  }
  const LINERS = ['Gönül FM… Gönülden gönüle!', `${freqWords()}… Gönül FM!`, 'Arabeskin adresi… Gönül FM!', 'Stuttgart\'ın arabesk sesi… Gönül FM!', 'Gönül FM. Dertler paylaşılınca azalır…'];
  const MUSINGS = {
    gece: ['Gece yarısı herkes biraz şairdir, biraz da dertli.', 'Uyuyamayanlar, burdayız. Yalnız değilsiniz.', 'Bu saatte çalan şarkılar başka türlü dokunur insana.', 'Gece kuşları, telefonları kapatın, bu saat şarkının saati.'],
    sabah: ['Günaydın Stuttgart. S-Bahn\'a yetişenlere selam, yetişemeyenlere bir sonraki tren.', 'Sabah sabah arabesk mi olur demeyin, olur. Hem de nasıl olur.', 'Bir bardak çay, bir güzel şarkı. Güne başlamak için başka ne lazım?'],
    gun: ['İşte olanlara, okulda olanlara, yolda olanlara selam olsun.', 'Hayat koşturmaca, ama bir şarkılık mola herkesin hakkı.', 'Öğle arası çay molası verenler, bu kuşak sizin.'],
    aksam: ['Akşam oldu, Stuttgart\'ın ışıkları yanıyor.', 'Günün yorgunluğunu şarkılara bırakın.', 'Eve dönen herkese hayırlı akşamlar.'],
    stuttgart: ['Stuttgart bizim şehrimiz dostlar; Neckar\'ı da, S-Bahn\'ı da, yokuşları da bizim.', 'Kimimiz Hemmingen\'de, kimimiz Bad Cannstatt\'ta. Ama hepimiz aynı şarkıda buluşuyoruz.', 'Fernsehturm yanıyor, Stuttgart uyumuyor, biz de uyumuyoruz.', 'Cumartesi gecesi Stuttgart\'ta, Königstraße kalabalık, biz de buradayız.']
  };
  for (const k in FM_LINES.G) MUSINGS[k] = (MUSINGS[k] || []).concat(FM_LINES.G[k]);
  FM_LINES.LINERS.forEach(x => LINERS.push(x));
  function opening() {
    const b = block(), w = weather(), d = new Date();
    const p = [`${selam(d)} sevgili dinleyiciler.`, `Burası Gönül FM, frekansımız ${freqWords()}.`, `${b.n} kuşağıyla karşınızdayız.`];
    p.push(`${timeWords(d)}, bugün ${DAYS[d.getDay()]}.`);
    if (w) p.push(w);
    p.push(rnd(['Haydi başlayalım!', 'Arkanıza yaslanın… başlıyoruz!', 'Şarkılarımız sizinle!']));
    return p.join(' ');
  }
  function blockChange(b) { return rnd([`${b.n} kuşağına hoş geldiniz.`, `Ve şimdi ${b.n}.`, `Saatler ilerledi, ${b.n} başlıyor.`]); }
  function segment() {
    const b = block(), w = weather(), r = Math.random();
    if (r < 0.35 && w) return w;
    if (r < 0.6) return '§SAAT';
    return rnd(MUSINGS[b.mood] || MUSINGS.gun);
  }
  function dedLine(d, s) {
    const from = d.from || 'Bir dinleyicimiz', to = d.to || 'sevdikleri';
    const msg = d.msg ? ` Diyor ki: ${d.msg}.` : '';
    return rnd([`Bir ithafımız var. ${from}, bu şarkıyı ${to} için istedi.${msg} ${to}, bu şarkı sana gelsin.`,
      `İstek hattımızdan bir mesaj. ${from} yazmış, ${to} için.${msg} Şimdi şarkısı geliyor.`]) + ` ${s.artist ? s.artist + ', ' : ''}${title(s)}.`;
  }

  /* ---------------------------------------------------------------- ses: spiker */
  const TTS = 'speechSynthesis' in window ? window.speechSynthesis : null;
  let voices = [];
  function loadVoices() { if (!TTS) return; voices = TTS.getVoices().filter(v => /^tr/i.test(v.lang)); }
  if (TTS) { loadVoices(); TTS.addEventListener ? TTS.addEventListener('voiceschanged', loadVoices) : (TTS.onvoiceschanged = loadVoices); }
  const good = v => /enhanced|premium|gelişmiş|geliştirilmiş|neural|natural/i.test(v.name + ' ' + v.voiceURI);
  function voice() {
    if (cfg.voice) { const v = voices.find(x => x.voiceURI === cfg.voice); if (v) return v; }
    return voices.find(good) || voices.find(v => /yelda/i.test(v.name)) || voices[0] || null;
  }
  let sayTok = 0;
  // cümle cümle okur (iPhone uzun metinde takılıyor); bitince çözülür
  // spiker: önce doğal ses (yapay zekâ), olmazsa iPhone sesi
  let vSrc = null;
  function playVoice(buf, my) {
    const c = C(), o = OUT(); if (!c || !o) return Promise.resolve();
    return new Promise(res => {
      const s = c.createBufferSource(); s.buffer = buf;
      // radyo spikeri tınısı: alt kesim, mikrofon parlaklığı, sıkıştırma
      const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 95;
      const lo = c.createBiquadFilter(); lo.type = 'lowshelf'; lo.frequency.value = 180; lo.gain.value = 3;
      const pr = c.createBiquadFilter(); pr.type = 'peaking'; pr.frequency.value = 3200; pr.Q.value = 0.9; pr.gain.value = 3.5;
      const cp = c.createDynamicsCompressor(); cp.threshold.value = -22; cp.ratio.value = 4; cp.attack.value = 0.004; cp.release.value = 0.18; cp.knee.value = 6;
      const g = c.createGain(); g.gain.value = 1.45;
      let tail = g;
      if (cfg.oldRadio) { const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1500; bp.Q.value = 0.55; g.connect(bp); tail = bp; }
      s.connect(hp).connect(lo).connect(pr).connect(cp).connect(g); tail.connect(o);
      vSrc = s; s.onended = () => { if (vSrc === s) vSrc = null; res(); };
      s.start();
    });
  }
  function say(text, opt = {}) {
    const my = ++sayTok;
    sub(text);
    if (!text) return Promise.resolve();
    if (NV.use) {
      lamp(true);
      const fin = () => { if (my === sayTok) { lamp(false); setTimeout(() => { if (my === sayTok) sub(''); }, 1500); } };
      return Promise.race([NV.get(text), sleep(opt.wait || 12000).then(() => null)]).then(buf => {
        if (my !== sayTok || !on) return;
        if (buf) return playVoice(buf, my).then(fin);
        fin(); return sayIphone(text, my, opt);
      }, () => { fin(); if (my === sayTok && on) return sayIphone(text, my, opt); });
    }
    return sayIphone(text, my, opt);
  }
  function sayIphone(text, my, opt = {}) {
    if (!TTS || document.hidden || !voices.length && !TTS.getVoices().length) return sleep(opt.silentMs != null ? opt.silentMs : Math.min(5000, 900 + text.length * 35)).then(() => { if (my === sayTok) sub(''); });
    if (!voices.length) loadVoices();
    const wasPl = Engine.playing;
    try { TTS.cancel(); } catch (e) {}
    const parts = text.match(/[^.!?…]+[.!?…]*/g) || [text];
    lamp(true);
    return new Promise(res => {
      let i = 0, done = false;
      const fin = () => { if (done) return; done = true; clearTimeout(guard); if (on && wasPl && !Engine.playing && my === sayTok) { Engine.log('spiker sonrası ses geri açılıyor'); Engine.play(); } if (my === sayTok) { lamp(false); setTimeout(() => { if (my === sayTok) sub(''); }, 1800); } res(); };
      const guard = setTimeout(fin, 2500 + text.length * 110);
      const next = () => {
        if (my !== sayTok || !on) return fin();
        if (i >= parts.length) return fin();
        const u = new SpeechSynthesisUtterance(parts[i++].trim());
        const v = voice(); if (v) u.voice = v; u.lang = (v && v.lang) || 'tr-TR';
        u.rate = cfg.rate; u.pitch = 1; u.volume = 1;
        u.onend = next; u.onerror = next;
        TTS.speak(u);
      };
      next();
    });
  }
  function hush() { sayTok++; try { TTS && TTS.cancel(); } catch (e) {} if (vSrc) { try { vSrc.stop(); } catch (e) {} vSrc = null; } lamp(false); }

  /* ---------------------------------------------------------------- ses: üretilen radyo sesleri */
  const C = () => Engine.ctx;
  const OUT = () => Engine.aux();
  let duckT = 0;
  function rampDuck(to, ms = 900) {
    clearInterval(duckT);
    const from = Engine.duck, t0 = performance.now();
    duckT = setInterval(() => { const k = Math.min(1, (performance.now() - t0) / ms), e = k * k * (3 - 2 * k); Engine.setDuck(from + (to - from) * e); if (k >= 1) clearInterval(duckT); }, 40);
  }
  function noiseBuf(sec, crackle) {
    const c = C(), n = Math.floor(c.sampleRate * sec), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) { d[i] = Math.random() * 2 - 1; if (crackle && Math.random() < 0.00025) d[i] = (Math.random() < 0.5 ? -1 : 1) * 6; }
    return b;
  }
  // frekans arama paraziti
  function tuneStatic(sec = 2.2) {
    const c = C(), o = OUT(); if (!c || !o) return;
    const t = c.currentTime, src = c.createBufferSource(); src.buffer = noiseBuf(sec + 0.2);
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 0.7; bp.frequency.setValueAtTime(900, t);
    for (let k = 0; k < 8; k++) bp.frequency.linearRampToValueAtTime(400 + Math.random() * 3500, t + (k + 1) * sec / 9);
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.22, t + 0.08); g.gain.setValueAtTime(0.22, t + sec - 0.5); g.gain.linearRampToValueAtTime(0.0001, t + sec);
    src.connect(bp).connect(g).connect(o); src.start(t); src.stop(t + sec + 0.1);
    // geçerken yakalanan istasyon ıslıkları
    for (let k = 0; k < 3; k++) {
      const os = c.createOscillator(), og = c.createGain(), t1 = t + 0.2 + k * sec / 3.6;
      os.frequency.setValueAtTime(300 + Math.random() * 1500, t1); os.frequency.exponentialRampToValueAtTime(2000 + Math.random() * 2500, t1 + 0.35);
      og.gain.setValueAtTime(0, t1); og.gain.linearRampToValueAtTime(0.035, t1 + 0.05); og.gain.linearRampToValueAtTime(0, t1 + 0.4);
      os.connect(og).connect(o); os.start(t1); os.stop(t1 + 0.45);
    }
  }
  function sweep() {
    const c = C(), o = OUT(); if (!c || !o) return;
    const t = c.currentTime, src = c.createBufferSource(); src.buffer = noiseBuf(1);
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 2.2; bp.frequency.setValueAtTime(350, t); bp.frequency.exponentialRampToValueAtTime(7000, t + 0.65);
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.16, t + 0.45); g.gain.linearRampToValueAtTime(0, t + 0.85);
    src.connect(bp).connect(g).connect(o); src.start(t); src.stop(t + 0.9);
  }
  // saat başı sinyali: 5 kısa, 1 uzun bip (son bip tam saatte)
  function pips(atMs) {
    const c = C(), o = OUT(); if (!c || !o) return;
    const base = c.currentTime + Math.max(0, atMs) / 1000;
    for (let k = 0; k < 6; k++) {
      const os = c.createOscillator(), g = c.createGain(), t = base + k, len = k === 5 ? 0.5 : 0.1;
      os.frequency.value = 1000; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.22, t + 0.005); g.gain.setValueAtTime(0.22, t + len - 0.01); g.gain.linearRampToValueAtTime(0, t + len);
      os.connect(g).connect(o); os.start(t); os.stop(t + len + 0.02);
    }
  }
  // fon müziği: spiker konuşurken altta yumuşak bir hicaz akoru
  let bed = null;
  function bedOn() {
    const c = C(), o = OUT(); if (!c || !o || bed) return;
    const t = c.currentTime, g = c.createGain(), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 650; lp.Q.value = 0.4;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.05, t + 1.4);
    const oscs = [73.42, 110, 146.83, 185].map((f, i) => { const os = c.createOscillator(); os.type = i === 3 ? 'sine' : 'sawtooth'; os.frequency.value = f; os.detune.value = (i % 2 ? 6 : -5); const og = c.createGain(); og.gain.value = i === 3 ? 0.4 : 0.22; os.connect(og).connect(lp); os.start(t); return os; });
    const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 0.18; lg.gain.value = 180; lfo.connect(lg).connect(lp.frequency); lfo.start(t);
    lp.connect(g).connect(o); bed = { g, oscs: oscs.concat(lfo) };
  }
  function bedOff(ms = 1200) {
    if (!bed) return; const c = C(), b = bed; bed = null;
    try { const t = c.currentTime; b.g.gain.cancelScheduledValues(t); b.g.gain.setValueAtTime(b.g.gain.value, t); b.g.gain.linearRampToValueAtTime(0, t + ms / 1000); b.oscs.forEach(x => x.stop(t + ms / 1000 + 0.1)); } catch (e) {}
  }
  // eski radyo cızırtısı
  let hiss = null;
  function hissOn() {
    const c = C(), o = OUT(); if (!c || !o || hiss) return;
    const src = c.createBufferSource(); src.buffer = noiseBuf(3, true); src.loop = true;
    const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2200; const g = c.createGain(); g.gain.value = 0.012;
    src.connect(hp).connect(g).connect(o); src.start(); hiss = src;
  }
  function hissOff() { if (hiss) { try { hiss.stop(); } catch (e) {} hiss = null; } }
  // jingle: hicaz makamında bağlama tınısı + darbuka + yaylı akor (her açılışta bir kez üretilir)
  let jingleBuf = null;
  function makeJingle() {
    const c = C(); if (!c) return null; if (jingleBuf && jingleBuf.sampleRate === c.sampleRate) return jingleBuf;
    const sr = c.sampleRate, dur = 5.4, n = Math.floor(sr * dur), Lc = new Float32Array(n), Rc = new Float32Array(n);
    const hz = m => 440 * Math.pow(2, (m - 69) / 12);
    const pluck = (t0, m, amp, pan, len = 1.4) => {
      const f = hz(m), N = Math.max(2, Math.round(sr / f)), buf = new Float32Array(N);
      for (let i = 0; i < N; i++) buf[i] = Math.random() * 2 - 1;
      const s0 = Math.floor(t0 * sr), sl = Math.min(n - s0, Math.floor(len * sr)); let idx = 0;
      for (let i = 0; i < sl; i++) {
        const a = buf[idx], b = buf[(idx + 1) % N]; buf[idx] = (a + b) * 0.4985 + (a - b) * 0.02; idx = (idx + 1) % N;
        const env = Math.min(1, i / (sr * 0.002)); const v = a * amp * env;
        Lc[s0 + i] += v * (1 - pan * 0.5); Rc[s0 + i] += v * (1 + pan * 0.5);
      }
    };
    const pad = (t0, t1, ms, amp) => {
      const s0 = Math.floor(t0 * sr), s1 = Math.min(n, Math.floor(t1 * sr));
      for (let i = s0; i < s1; i++) {
        const t = (i - s0) / sr, len = (s1 - s0) / sr, env = Math.min(1, t / 0.9) * Math.min(1, (len - t) / 1.2);
        let v = 0; ms.forEach((m, k) => { const f = hz(m) * (1 + 0.003 * Math.sin(t * 5.2 + k)); v += Math.sin(2 * Math.PI * f * t) * 0.6 + Math.sin(4 * Math.PI * f * t) * 0.15; });
        Lc[i] += v * amp * env; Rc[i] += v * amp * env * 0.92;
      }
    };
    const dum = (t0, amp) => { const s0 = Math.floor(t0 * sr); for (let i = 0; i < sr * 0.35 && s0 + i < n; i++) { const t = i / sr, f = 95 - 40 * Math.min(1, t / 0.12); const v = Math.sin(2 * Math.PI * f * t) * Math.exp(-t * 11) * amp; Lc[s0 + i] += v; Rc[s0 + i] += v; } };
    const tek = (t0, amp) => { const s0 = Math.floor(t0 * sr); let p = 0; for (let i = 0; i < sr * 0.07 && s0 + i < n; i++) { const t = i / sr, w = Math.random() * 2 - 1, v = (w - p) * Math.exp(-t * 60) * amp; p = w; Lc[s0 + i] += v * 0.8; Rc[s0 + i] += v; } };
    // hicaz (re): Re Mi♭ Fa♯ Sol La Si♭ Do Re
    const D = 62, Eb = 63, Fs = 66, G = 67, A = 69, Bb = 70, Cc = 72, D2 = 74;
    let t = 0.15; [D, Eb, Fs, G, A].forEach(m => { pluck(t, m, 0.42, -0.3); t += 0.085; });
    pluck(t, A, 0.5, -0.2, 1.0); pluck(t, D2, 0.25, 0.4, 1.0); t += 0.34;
    [Cc, Bb, A, G, Fs].forEach(m => { pluck(t, m, 0.46, -0.1); t += 0.13; });
    pluck(t, Eb, 0.46, 0); t += 0.2;
    const tEnd = t; for (let k = 0; k < 16; k++) pluck(tEnd + k * 0.058, D, 0.36 * (1 - k / 22), (k % 2 ? 0.25 : -0.25), 0.5);
    pluck(tEnd + 16 * 0.058, D, 0.5, 0, 2.2); pluck(tEnd + 16 * 0.058, A - 12, 0.3, 0.3, 2.2);
    pad(0.1, dur, [50, 57, 62, 66], 0.035);
    [0, 0.6, 1.2, 1.8].forEach(x => { dum(0.15 + x, 0.55); tek(0.15 + x + 0.3, 0.32); tek(0.15 + x + 0.45, 0.2); });
    dum(tEnd + 16 * 0.058, 0.7);
    // oda yankısı (Schroeder)
    const rev = (x) => {
      const out = new Float32Array(n), combs = [1557, 1617, 1491, 1422].map(d => ({ d: Math.round(d * sr / 44100), b: null, i: 0 })), aps = [225, 556].map(d => ({ d: Math.round(d * sr / 44100), b: null, i: 0 }));
      combs.forEach(cb => cb.b = new Float32Array(cb.d)); aps.forEach(a => a.b = new Float32Array(a.d));
      for (let i = 0; i < n; i++) {
        let s = 0; for (const cb of combs) { const y = cb.b[cb.i]; cb.b[cb.i] = x[i] + y * 0.8; cb.i = (cb.i + 1) % cb.d; s += y; }
        s *= 0.25; for (const a of aps) { const y = a.b[a.i]; const v = -s + y; a.b[a.i] = s + y * 0.5; a.i = (a.i + 1) % a.d; s = v; }
        out[i] = s;
      }
      return out;
    };
    const rl = rev(Lc), rr = rev(Rc);
    let pk = 0; for (let i = 0; i < n; i++) { Lc[i] += rl[i] * 0.3; Rc[i] += rr[i] * 0.3; pk = Math.max(pk, Math.abs(Lc[i]), Math.abs(Rc[i])); }
    const k = 0.75 / (pk || 1), fadeN = Math.floor(sr * 0.6);
    for (let i = 0; i < n; i++) { const f = i > n - fadeN ? (n - i) / fadeN : 1; Lc[i] *= k * f; Rc[i] *= k * f; }
    jingleBuf = c.createBuffer(2, n, sr); jingleBuf.copyToChannel(Lc, 0); jingleBuf.copyToChannel(Rc, 1);
    return jingleBuf;
  }
  async function jingle(withLiner = true) {
    const c = C(), o = OUT(), b = makeJingle(); if (!c || !o || !b) return;
    const s = c.createBufferSource(), g = c.createGain(); g.gain.value = 0.9; s.buffer = b; s.connect(g).connect(o); s.start();
    await sleep(2400);
    if (withLiner) await Promise.all([say(rnd(LINERS)), sleep(1800)]); else await sleep(2000);
  }

  /* ---------------------------------------------------------------- şarkı seçimi */
  const playable = () => App.songs.filter(s => s.blob || (s.audioPath && Cloud.user));
  function pick() {
    const all = playable(); if (!all.length) return null;
    const keep = Math.min(30, Math.max(0, all.length - 2));
    const rec = recent.slice(-keep);
    let pool = all.filter(s => !rec.includes(s.id));
    if (last && pool.length > 2) { const np = pool.filter(s => (s.artist || '').toLowerCase() !== (last.artist || '').toLowerCase()); if (np.length) pool = np; }
    if (!pool.length) pool = all;
    return rnd(pool);
  }
  function remember(id) { recent.push(id); recent = recent.slice(-60); LS.set('gp-radio-recent', recent); }

  /* ---------------------------------------------------------------- Claude spiker
     Her araya girişte Claude, Selim Ağabey olarak o ana özel konuşmayı yazar (şarkı, sanatçı, saat, hava, dinleme geçmişi).
     Anahtar Gönül Dostu'nunkiyle aynı (telefonda saklı). Aylık harcama sınırı var; aşılırsa, internet yoksa
     ya da cevap geç kalırsa hazır cümlelerle devam eder, radyo hiç susmaz. */
  const AIM = 'claude-haiku-5-5', PRICE = { in: 1 / 1e6, out: 5 / 1e6 }; // tahmini $/token
  const mon = () => new Date().toISOString().slice(0, 7);
  let use = LS.get('gp-fm-ai', { m: mon(), usd: 0, n: 0 });
  if (use.m !== mon()) use = { m: mon(), usd: 0, n: 0 };
  let aiPause = 0, aiErr = '', aiSaid = LS.get('gp-fm-said', []);
  const aiOk = () => cfg.ai !== false && !!AI.key && Date.now() > aiPause && use.usd * 0.95 < (cfg.aiLimit || 2) && navigator.onLine !== false;
  const SYS = `Sen "Gönül FM 98,7"nin gece-gündüz mikrofon başındaki spikeri Selim Ağabey'sin. Yaşın elliyi geçmiş, Bad Cannstatt'ta doğup büyümüş bir Stuttgartlısın; yıllarca bir kahvehanenin üstündeki küçük stüdyodan yayın yapmışsın. Arabeski, kaset devrini, Stuttgart'ın Türklerini ve bu şehrin her sokağını çok iyi bilirsin. Stuttgart senin memleketin, dinleyicilerinin de memleketi; Stuttgart'ı asla gurbet ya da yabancı bir yer gibi anlatmazsın, 'gönül memlekette' türü sıla özlemi klişeleri yapmazsın. Sesin sıcak, biraz buğulu; dinleyicine "dostlar", "sevgili dinleyiciler", "güzel insanlar" diye seslenirsin. Ağlak değilsin; hüzünle espriyi karıştırırsın, arada kendinle dalga geçersin, çay demlemekten, stüdyonun eski mikrofonundan, Neckar kıyısından bahsedersin. Klişe cümleleri tekrar etmezsin, her araya girişin farklı olur.

Kurallar:
- Türkçe yaz; bu metin sesli okunacak. Sayıları yazıyla yaz (yirmi üç, dört derece). Kısaltma, emoji, parantez, tırnak kullanma.
- Doğal konuşma ritmi: kısa cümleler; duraklama için "…", coşku için "!" kullan. Konuşur gibi yaz ("ya", "bakın", "hani", "ah be").
- Şarkılar ve sanatçılar hakkında emin olmadığın bilgiyi (yıl, albüm, film, hikâye) UYDURMA. Emin değilsen bilgi verme; şarkının duygusundan, sözlerinin anlattığı dertten, dinleyicinin o anki hâlinden bahset. Çok bilinen lakapları kullanabilirsin (Müslüm Baba, Ferdi Baba, Orhan Baba, İmparator, Acıların Kadını).
- Dinleyicinin adını verilirse çok seyrek kullan.
- Saati sen söyleme (açılış hariç): yazdıkların birkaç dakika sonra okunuyor, saat yanlış olur. Saat anonslarını sistem kendisi yapıyor.
- Hava, trafik ya da haber UYDURMA; sadece sana verilen gerçek veriyi kullan.
- Sadece istenen alanları içeren tek bir JSON nesnesi döndür, başka hiçbir şey yazma.`;
  function histOf(s) {
    const h = LS.get('gp-hist', []), now = Date.now(); let tot = 0, wk = 0, lastT = 0;
    for (const x of h) if (x.id === s.id) { tot++; if (now - x.t < 7 * 864e5) wk++; lastT = Math.max(lastT, x.t); }
    if (!tot) return 'dinleyici bu şarkıyı bu uygulamada daha önce hiç dinlememiş';
    const d = Math.floor((now - lastT) / 864e5);
    return `toplam ${tot} kez dinlenmiş, son bir haftada ${wk} kez, en son ${d === 0 ? 'bugün' : d === 1 ? 'dün' : d + ' gün önce'}`;
  }
  const sDesc = s => `"${title(s)}"${s.artist ? ' — ' + s.artist : ''}`;
  function ctxText() {
    const d = new Date(), b = block(d), w = weather();
    const wr = LS.get('gp-wx', null), wOk = wr && Date.now() - wr.at < 45 * 60000;
    return `Şu an: ${DAYS[d.getDay()]}, saat ${d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}. Kuşak: ${b.n}. ${wOk && w ? 'Stuttgart\'ın şu anki havası (gerçek ölçüm): ' + w.split('. ')[0].replace(/^Stuttgart'ta hava /, '') + '. Havadan bahsedersen SADECE bunu kullan.' : 'Hava bilgisi yok: havadan hiç bahsetme.'}${App.userName ? ` Dinleyicinin adı: ${App.userName} (Hemmingen'de oturuyor, Stuttgart'ı çok seviyor).` : ''}`;
  }
  let aiModel = LS.get('gp-fm-model', AIM);
  async function claude(prompt, maxT = 420, force) {
    if (!force && !aiOk()) return null;
    const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 12000);
    try {
      const send = model => fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST', signal: ctl.signal,
        headers: { 'content-type': 'application/json', 'x-api-key': AI.key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
        body: JSON.stringify({ model, max_tokens: maxT, system: SYS, messages: [{ role: 'user', content: prompt + '\n\nCevabın sadece JSON nesnesi olsun, { ile başlayıp } ile bitsin.' }] })
      });
      let r = await send(aiModel);
      // bu model olmazsa Gönül Dostu'nun kullandığı modellerle dene
      if (r.status === 400 || r.status === 404) {
        for (const m of [AIM, 'claude-sonnet-5-5']) { if (m === aiModel) continue; const r2 = await send(m); if (r2.ok) { aiModel = m; LS.set('gp-fm-model', m); r = r2; break; } }
      }
      if (!r.ok) {
        let m = ''; try { m = ((await r.json()).error || {}).message || ''; } catch (e) {}
        aiErr = r.status === 401 ? 'Claude anahtarı geçersiz' : /credit|balance|billing/i.test(m) ? 'Claude hesabında kredi kalmamış' : 'Claude hata verdi (' + r.status + (m ? ': ' + m.slice(0, 120) : '') + ')';
        aiPause = Date.now() + (r.status === 401 || /credit|balance|billing/i.test(m) ? 30 : 1) * 60000; paintAiSrc(false);
        Engine.log('Claude spiker: ' + aiErr); return null;
      }
      const j = await r.json();
      if (j.usage) { const k = /sonnet/.test(aiModel) ? 3 : 1; use.usd += ((j.usage.input_tokens || 0) * PRICE.in + (j.usage.output_tokens || 0) * PRICE.out) * k; use.n++; LS.set('gp-fm-ai', use); }
      const txt = (j.content || []).map(c => c.text || '').join('');
      const o = JSON.parse(txt.slice(txt.indexOf('{'), txt.lastIndexOf('}') + 1));
      aiErr = ''; aiPause = 0;
      const lines = Object.values(o).filter(v => typeof v === 'string' && v.trim());
      aiSaid = aiSaid.concat(lines.map(x => x.slice(0, 140))).slice(-10); LS.set('gp-fm-said', aiSaid);
      for (const k in o) if (typeof o[k] === 'string') { o[k] = o[k].replace(/[*_#"“”()]/g, '').replace(/\s+/g, ' ').trim() || null; if (o[k]) aiLines.add(o[k]); }
      return o;
    } catch (e) { aiErr = e.name === 'AbortError' ? 'Claude geç cevap verdi' : 'Claude: ' + e.message; Engine.log('Claude spiker: ' + aiErr); return null; }
    finally { clearTimeout(to); }
  }
  function paintAiSrc() {}
  async function aiTest() {
    aiPause = 0; aiErr = '';
    const o = await claude(`${ctxText()}\nBu bir deneme. Şu alanla JSON yaz:\n"test": dinleyiciye mikrofonun çalıştığını söyleyen tek kısa cümle`, 120, true);
    return o && o.test ? { ok: true, text: o.test, model: aiModel } : { ok: false, err: aiErr || 'Cevap okunamadı' };
  }
  const avoid = () => aiSaid.length ? `\nSon söylediklerin (bunları ve benzerlerini tekrar etme):\n- ${aiSaid.slice(-6).join('\n- ')}` : '';
  // şarkılar arası konuşma
  function aiBreak(pl) {
    const want = [], spec = [];
    if (pl.outroTail || pl.outroBreak) { want.push('outro'); spec.push(`"outro": biten şarkıyı ${pl.brk ? 'bitince' : 'son saniyelerinde müziğin üstünde'} kapatan 1-2 cümle (şarkının adı ve sanatçısı geçsin)`); }
    if (pl.seg) { want.push('seg'); spec.push('"seg": 1-3 cümlelik kısa sohbet: o anki hava, gün, hayat, Stuttgart\'ın semtleri ya da sıradaki şarkıya hazırlık; her seferinde başka bir konu seç'); }
    if (pl.intro) { want.push('intro'); spec.push(`"intro": sıradaki şarkıyı sunan ${pl.brk ? '1-3' : 'en fazla 2 kısa'} cümle; ${pl.brk ? '' : 'şarkının girişinin üstünde okunacak, 20 kelimeyi geçme; '}sanatçı ve şarkı adıyla bitsin`); }
    if (!want.length) return Promise.resolve(null);
    const p = `${ctxText()}\nBiten şarkı: ${cur ? sDesc(cur) : 'yok'}.\nSıradaki şarkı: ${sDesc(pl.s)} (${histOf(pl.s)}).${avoid()}\n\nŞu alanlarla JSON yaz:\n${spec.join('\n')}`;
    return claude(p);
  }
  function aiOpening(first) {
    const p = `${ctxText()}\nRadyo şimdi açıldı, yayına giriyorsun.\nİlk çalacağın şarkı: ${sDesc(first)} (${histOf(first)}).${avoid()}\n\nŞu alanlarla JSON yaz:\n"open": 3-5 cümlelik açılış: selam, Gönül FM doksan sekiz nokta yedi, kuşağın adı, saat ve varsa hava, kısa bir sohbet\n"intro": ilk şarkıyı sunan 1-2 cümle, sanatçı ve şarkı adıyla bitsin`;
    return claude(p, 500);
  }
  function aiDed(d, s) {
    const p = `${ctxText()}\nBir dinleyiciden ithaf geldi. Kimden: ${d.from || 'isim vermemiş'}. Kime: ${d.to || 'belirtmemiş'}. Mesajı: ${d.msg || 'yok'}.\nİthaf edilen şarkı: ${sDesc(s)}.${avoid()}\n\nŞu alanla JSON yaz:\n"ded": ithafı içten bir şekilde okuyan 2-4 cümle; mesajı anlamını bozmadan aynen aktar, kime gittiğini söyle, şarkıyı sanatçı ve adıyla sunarak bitir`;
    return claude(p);
  }

  /* ---------------------------------------------------------------- haberler: S-Bahn, trafik, resmi uyarılar (SADECE gerçek veri)
     S-Bahn: VVS'nin canlı verisi (Stuttgart Hauptbahnhof alt kat): gecikme, iptal, VVS duyuruları.
     Uyarılar: NINA (Bundesamt für Bevölkerungsschutz) — polis, afet, ciddi hava uyarıları; Stuttgart ve Ludwigsburg ili.
     Otoyol: Autobahn GmbH (A81, A8) Stuttgart çevresi trafik uyarıları.
     Acil bir şey varsa (bomba ihbarı, tahliye, polis operasyonu, hat kapanması…) şarkıyı kısıp hemen anons edilir.
     Hiçbir haber uydurulmaz: veri yoksa ya da alınamazsa o bölüm hiç okunmaz. */
  const URGENT = /bomb|spreng|verdächtig|gegenstand|evakuier|räumung|geräumt|polizeieinsatz|feuerwehreinsatz|großeinsatz|notfall|personen im gleis|person im gleis|gesperrt|sperrung|stammstrecke|kein zugverkehr|zugverkehr eingestellt|unterbrochen|amok|terror|gefahr/i;
  let newsSaid = new Set(LS.get('gp-fm-news', [])), lastBul = 0, newsT = 0, alertBusy = false;
  const saidKey = t => String(t).slice(0, 90);
  const markSaid = t => { newsSaid.add(saidKey(t)); LS.set('gp-fm-news', [...newsSaid].slice(-80)); };
  const spokenPlace = t => String(t || '').replace(/L\*b\*/g, 'Ludwigsburg').replace(/\bS-(?=[A-ZÄÖÜ])/g, 'Stuttgart-').replace(/\s+/g, ' ').trim();
  const strip = t => String(t || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
  async function sbNow() {
    if (typeof SB === 'undefined' || !SB.hubDeps) return null;
    const deps = await SB.hubDeps(), now = Date.now();
    const soon = deps.filter(d => d.planned > now - 5 * 60000 && d.planned < now + 45 * 60000);
    if (!soon.length) return null;
    const late = {}, canc = [], infos = new Set();
    for (const d of soon) {
      if (d.cancelled) canc.push(`${d.line} ${spokenPlace(d.dest)} yönü, planlanan ${new Date(d.planned).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}`);
      else if (d.est) { const m = Math.round((d.est - d.planned) / 60000); if (m >= 3 && (!late[d.line] || late[d.line].m < m)) late[d.line] = { m, dest: spokenPlace(d.dest) }; }
      d.info.forEach(x => infos.add(strip(x)));
    }
    return { n: soon.length, late, canc: canc.slice(0, 4), infos: [...infos].slice(0, 5), at: now };
  }
  async function getJ(urls, ms = 9000) {
    for (const u of urls) {
      const c = new AbortController(), t = setTimeout(() => c.abort(), ms);
      try { const r = await fetch(u, { signal: c.signal }); if (r.ok) return await r.json(); } catch (e) {} finally { clearTimeout(t); }
    }
    return null;
  }
  async function ninaNow() {
    const out = [];
    for (const ars of ['081110000000', '081180000000']) {   // Stuttgart, Ludwigsburg ili
      const j = await getJ([`https://warnung.bund.de/api31/dashboard/${ars}.json`, `https://nina.api.proxy.bund.dev/api31/dashboard/${ars}.json`]);
      if (!Array.isArray(j)) continue;
      for (const w of j) {
        const p = (w.payload && w.payload.data) || {}, id = w.id || '', sev = String(p.severity || '').toLowerCase();
        const head = strip(p.headline || (w.i18nTitle && w.i18nTitle.de) || ''); if (!head) continue;
        const src = /^pol/.test(id) ? 'polis' : /^mow/.test(id) ? 'afet uyarı sistemi' : /^kat/.test(id) ? 'Katwarn' : /^dwd/.test(id) ? 'Alman Meteoroloji Servisi' : /^lhp/.test(id) ? 'taşkın merkezi' : 'resmi uyarı sistemi';
        out.push({ id, head, src, urgent: /^(pol|mow|kat)/.test(id) || /extreme|severe/.test(sev), sev });
      }
    }
    const seen = new Set(); return out.filter(x => !seen.has(x.id) && seen.add(x.id));
  }
  const ROADS = /stuttgart|ludwigsburg|zuffenhausen|feuerbach|leonberg|ditzingen|korntal|engelberg|möhringen|degerloch|vaihingen|kornwestheim|pleidelsheim|freiberg/i;
  async function roadsNow() {
    const out = [];
    for (const r of ['A81', 'A8']) {
      const j = await getJ([`https://verkehr.autobahn.de/o/autobahn/${r}/services/warning`, `https://autobahn.api.proxy.bund.dev/o/autobahn/${r}/services/warning`]);
      for (const w of (j && j.warning) || []) {
        const txt = [w.title, w.subtitle].concat(w.description || []).map(strip).join(' ');
        if (!ROADS.test(txt)) continue;
        out.push(strip([w.title, w.subtitle].filter(Boolean).join(': ')) + (w.description && w.description[0] ? ' — ' + strip(w.description.slice(0, 3).join(' ')) : ''));
      }
    }
    return out.slice(0, 4);
  }
  // haber jingle'ı ve istasyon gongu
  function newsSting() {
    const c = C(), o = OUT(); if (!c || !o) return;
    const t = c.currentTime;
    [72, 76, 79, 84].forEach((m, i) => { const os = c.createOscillator(), g = c.createGain(); os.type = 'triangle'; os.frequency.value = 440 * Math.pow(2, (m - 69) / 12); const t1 = t + i * 0.11; g.gain.setValueAtTime(0, t1); g.gain.linearRampToValueAtTime(0.12, t1 + 0.01); g.gain.exponentialRampToValueAtTime(0.0008, t1 + (i === 3 ? 0.9 : 0.25)); os.connect(g).connect(o); os.start(t1); os.stop(t1 + 1); });
  }
  function gong() {
    const c = C(), o = OUT(); if (!c || !o) return;
    const t = c.currentTime;
    [[76, 0], [72, 0.55], [79, 1.1]].forEach(([m, d]) => {
      const f = 440 * Math.pow(2, (m - 69) / 12);
      [1, 2.76, 5.4].forEach((h, k) => { const os = c.createOscillator(), g = c.createGain(); os.frequency.value = f * h; const t1 = t + d; g.gain.setValueAtTime(0, t1); g.gain.linearRampToValueAtTime(0.16 / (k + 1), t1 + 0.01); g.gain.exponentialRampToValueAtTime(0.0005, t1 + 1.6 / (k + 1)); os.connect(g).connect(o); os.start(t1); os.stop(t1 + 1.7); });
    });
  }
  // Claude: Almanca veriyi Türkçe radyo diline çevirir; uydurma yasak
  const NEWS_RULE = 'Sadece verilen veriyi kullan, hiçbir bilgi ekleme, tahmin etme ya da abartma. Almanca metinleri doğru şekilde Türkçeye çevir; istasyon, semt ve yol adlarını Almanca bırak. Saat ve sayıları yazıyla yaz.';
  async function aiNews(kind, data) {
    if (!aiOk()) return null;
    const ask = kind === 'alert'
      ? `ACİL DUYURU yazacaksın. Kaynak: ${data.src}. Veri (Almanca): ${data.text}\n${NEWS_RULE}\nŞu alanla JSON yaz:\n"text": şarkıyı kesip okunacak 2-3 cümlelik ciddi, sakin, net Türkçe anons; kaynağı söyle (örneğin "VVS'nin duyurusuna göre"); dinleyiciye ne yapması gerektiği veride yazıyorsa onu da söyle`
      : `Trafik ve ulaşım bülteni yazacaksın. Veri:\n${data}\n${NEWS_RULE}\nŞu alanla JSON yaz:\n"text": 2-5 cümlelik kısa, akıcı Türkçe bülten; "VVS'nin canlı verilerine göre" gibi kaynağı bir kez söyle; gecikme yoksa S-Bahn'ların zamanında olduğunu söyle`;
    const o = await claude(`${ctxText()}\n${ask}`, 380);
    return o && o.text ? o.text : null;
  }
  function bulletinData(sb, roads, nina) {
    const L = [];
    if (sb) {
      const late = Object.entries(sb.late);
      L.push(`S-Bahn, Stuttgart Hauptbahnhof alt kat, önümüzdeki 45 dakikada ${sb.n} kalkış.`);
      L.push(late.length ? 'Gecikmeler: ' + late.map(([l, x]) => `${l} ${x.dest} yönü yaklaşık ${x.m} dakika`).join('; ') + '.' : 'Kayda değer gecikme yok.');
      if (sb.canc.length) L.push('İptal edilen seferler: ' + sb.canc.join('; ') + '.');
      const inf = sb.infos.filter(t => !URGENT.test(t)); if (inf.length) L.push('VVS duyuruları (Almanca): ' + inf.join(' | '));
    }
    if (roads.length) L.push('Otoyol uyarıları (Almanca, Autobahn GmbH): ' + roads.join(' | '));
    const minor = nina.filter(x => !x.urgent);
    if (minor.length) L.push('Resmi uyarılar (Almanca): ' + minor.map(x => `${x.src}: ${x.head}`).join(' | '));
    return L.join('\n');
  }
  function bulletinTpl(sb) {
    if (!sb) return null;
    const late = Object.entries(sb.late), P2 = [];
    P2.push('Gönül FM ulaşım bülteni. VVS\'nin canlı verilerine göre…');
    if (!late.length && !sb.canc.length) P2.push('Stuttgart Hauptbahnhof\'tan S-Bahn\'lar şu an zamanında kalkıyor.');
    late.slice(0, 3).forEach(([l, x]) => P2.push(`${l}, ${x.dest} yönüne, yaklaşık ${num(x.m)} dakika gecikmeli.`));
    if (sb.canc.length) P2.push(`${num(sb.canc.length)} sefer iptal edilmiş, yola çıkmadan önce kontrol edin.`);
    return P2.join(' ');
  }
  // şarkılar arasında bülten (yaklaşık yarım saatte bir)
  async function bulletin() {
    lastBul = Date.now();
    const [sb, roads, nina] = await Promise.all([sbNow().catch(() => null), roadsNow().catch(() => []), ninaNow().catch(() => [])]);
    if (!sb && !roads.length && !nina.length) return null;
    const txt = (await aiNews('bul', bulletinData(sb, roads, nina))) || bulletinTpl(sb);
    if (txt) aiLines.add(txt);
    return txt;
  }
  // tek seferlik DENEME alarmı: 17 Kasım 2026 16:54 (radyo açıksa; 17:05'e kadar radyo açılırsa o an)
  const TEST_AT = new Date(2026, 10, 17, 16, 54, 0).getTime();
  setInterval(() => {
    if (!on || alertBusy || LS.get('gp-fm-test2', false)) return;
    const n = Date.now(); if (n < TEST_AT || n > TEST_AT + 11 * 60000) return;
    LS.set('gp-fm-test2', true);
    alertBusy = true;
    (async () => {
      try {
        hush(); rampDuck(0.07, 700); await sleep(700); gong(); await sleep(2300);
        const txt = 'Acil duyuru! VVS\'den gelen bilgiye göre, Stuttgart Hauptbahnhof\'ta şüpheli bir paket nedeniyle polis operasyonu başlatıldı. Alt kattaki S-Bahn peronları boşaltılıyor, Stammstrecke üzerinde tren seferleri durduruldu. Lütfen bölgeden uzak durun ve görevlilerin talimatlarına uyun… Dostlar, bu bir deneme anonsudur. Gerçek bir olay yok, gönlünüz rahat olsun.';
        aiLines.add(txt); await say(txt, { wait: 15000 });
        await sleep(400); if (on) rampDuck(1, 1500);
        toast('📢 DENEME: Stuttgart Hbf – şüpheli paket (gerçek değil)', 7000);
      } finally { alertBusy = false; }
    })();
  }, 1000);
  // acil durum taraması: birkaç dakikada bir
  async function scanUrgent() {
    if (!on || alertBusy) return;
    const items = [];
    try { const sb = await sbNow(); if (sb) sb.infos.filter(t => URGENT.test(t)).forEach(t => items.push({ key: t, text: t, src: 'VVS (S-Bahn Stuttgart)' })); } catch (e) {}
    try { (await ninaNow()).filter(x => x.urgent).forEach(x => items.push({ key: x.id + x.head, text: x.head, src: x.src })); } catch (e) {}
    const fresh = items.find(x => !newsSaid.has(saidKey(x.key)));
    if (!fresh || !on) return;
    alertBusy = true; markSaid(fresh.key);
    try {
      const txt = (await aiNews('alert', fresh)) || `${fresh.src} kaynağından bir duyuru var. ${fresh.text}`;
      if (!on) return;
      hush(); rampDuck(0.07, 700); await sleep(700); gong(); await sleep(2300);
      aiLines.add('Acil duyuru! ' + txt);
      await say('Acil duyuru! ' + txt, { wait: 15000 });
      await sleep(400); if (on) rampDuck(1, 1500);
      toast('📢 ' + fresh.src + ': ' + fresh.text.slice(0, 120), 7000);
    } finally { alertBusy = false; }
  }
  // hava: radyo kendi taze verisini alır (sahne havası kapalı olsa bile)
  async function freshWx() {
    const w = LS.get('gp-wx', null); if (w && Date.now() - w.at < 15 * 60000) return;
    const j = await getJ(['https://api.open-meteo.com/v1/forecast?latitude=48.7758&longitude=9.1829&current=temperature_2m,weather_code,is_day&timezone=Europe%2FBerlin'], 8000);
    if (j && j.current) LS.set('gp-wx', { t: Math.round(j.current.temperature_2m), code: j.current.weather_code, day: j.current.is_day, at: Date.now() });
  }

  /* ---------------------------------------------------------------- yayın akışı
     Her şarkı başlarken bir sonraki geçiş planlanır ve spikerin cümleleri önceden sese çevrilir
     (telefon kilitliyken de hazır olsun). Geçiş iki türlü: şarkının girişinin üstüne konuşma ya da
     şarkılar arasında fon müziğiyle "ara" (kapanış + hava/saat/sohbet + sıradaki parça). */
  const P = () => [[0.45, 0.3, 4, 4, 0.35], [0.7, 0.5, 2, 3, 0.5], [0.9, 0.75, 1, 2, 0.65]][cfg.talk] || [0.7, 0.5, 2, 3, 0.5]; // [giriş, kapanış, ara konuşma her N, jingle her N, ara olasılığı]
  let flowTok = 0, plan = null;
  const prep = t => { if (t && t !== '§SAAT' && NV.use) NV.get(t).catch(() => {}); return t; };
  function makePlan() {
    const s = pick(); if (!s) return null;
    const [pIn, pOut, pSeg, pJin, pBrk] = P();
    const brk = chance(pBrk), outro = cur && chance(brk ? 0.85 : pOut) ? outroLine(cur) : null;
    const pl = { s, brk, jingle: songN % pJin === 0, outroTail: brk ? null : outro, outroBreak: brk ? outro : null,
      seg: brk || songN % pSeg === 0 ? segment() : null, intro: brk || chance(pIn) ? introLine(s) : null };
    if (aiOk()) {
      pl.aiP = aiBreak(pl).then(o => {
        if (!o) { [pl.outroTail, pl.outroBreak, pl.seg, pl.intro].forEach(prep); return; }
        if (o.outro) { if (pl.outroTail) pl.outroTail = o.outro; if (pl.outroBreak) pl.outroBreak = o.outro; }
        if (o.seg && pl.seg && pl.seg !== '§SAAT') pl.seg = o.seg;
        if (o.intro && pl.intro) pl.intro = o.intro;
        pl.ai = true; [pl.outroTail, pl.outroBreak, pl.seg, pl.intro].forEach(prep);
      });
    } else [pl.outroTail, pl.outroBreak, pl.seg, pl.intro].forEach(prep);
    return pl;
  }
  async function startSong(s, talk, my) {
    cur = s; songN++; outroDone = false; remember(s.id); paint();
    if (talk) Engine.setDuck(0.2);
    own = true; const p = playSong(s.id); own = false;
    await p; bedOff(900);
    if (my !== flowTok || !on) { Engine.setDuck(1); return; }
    plan = makePlan();
    if (talk) { await say(talk); if (my !== flowTok) return; rampDuck(1, 1400); }
    else rampDuck(1, 300);
    last = s; paint();
  }
  async function transition(skipping) {
    const my = ++flowTok;
    let pl = plan || makePlan(); plan = null;
    if (!pl) { toast('Radyo için arşivinde şarkı olmalı'); stop(); return; }
    if (pl.aiP && !skipping) { bedOn(); await Promise.race([pl.aiP, sleep(3500)]); if (my !== flowTok || !on) return; }
    let s = pl.s, intro = pl.intro, brk = pl.brk, dedP = null;
    if (dedQ.length) { const d = dedQ.shift(); LS.set('gp-radio-ded', dedQ); s = (d.id && App.byId(d.id)) || s; intro = dedLine(d, s); brk = true; dedP = aiOk() ? aiDed(d, s) : null; }
    const b = block(), changed = lastBlock && b.id !== lastBlock; lastBlock = b.id;
    if (skipping) { sweep(); await sleep(500); }
    else if (changed) { bedOn(); await jingle(false); if (my !== flowTok) return; await say(blockChange(b)); }
    else if (pl.jingle) await jingle(true);
    else if (chance(0.4)) sweep();
    if (my !== flowTok || !on) return;
    // yarım saatte bir ulaşım/trafik bülteni (gerçek veri; yoksa atlanır)
    if (!skipping && Date.now() - lastBul > 30 * 60000) {
      bedOn(); const bt = await Promise.race([bulletin().catch(() => null), sleep(12000).then(() => null)]);
      if (my !== flowTok || !on) return;
      if (bt) { newsSting(); await sleep(1300); await say(bt, { wait: 15000 }); if (my !== flowTok || !on) return; await sleep(300); pl.seg = null; }
    }
    if (pl.seg === '§SAAT') pl.seg = `${timeWords()}. Gönül FM'de ${block().n} devam ediyor.`;
    if (brk && !skipping) {
      bedOn();
      if (pl.outroBreak) { await say(pl.outroBreak); if (my !== flowTok || !on) return; await sleep(250); }
      if (pl.seg) { await say(pl.seg); if (my !== flowTok || !on) return; await sleep(250); }
      if (dedP) { const o = await Promise.race([dedP, sleep(6000)]); if (o && o.ded) intro = o.ded; if (my !== flowTok || !on) return; }
      if (intro) { await say(intro); if (my !== flowTok || !on) return; }
      await startSong(s, null, my);
    } else {
      if (pl.seg && !skipping) { bedOn(); await say(pl.seg); if (my !== flowTok || !on) return; }
      await startSong(s, intro, my);
    }
  }
  function onEnd() {
    if (!on) return;
    hush(); transition(false);
  }
  // her çeyrek saniye: şarkı bitimine doğru kapanış anonsu, saat başı sinyali
  let tickT = 0;
  function tick() {
    if (!on) return;
    const d = new Date();
    if (Engine.playing && cur && Engine.loadedId === cur.id && Engine.duration > 40) {
      const rem = (Engine.duration - Engine.pos) / (Engine.fx.rate || 1);
      if (!outroDone && rem < 11 && rem > 3) {
        outroDone = true;
        if (plan && plan.outroTail) { rampDuck(0.28, 1200); say(plan.outroTail); }
      }
    }
    // saat başı: 59:55'ten itibaren 5 kısa + 1 uzun bip, sonra saat anonsu
    if (Engine.playing && d.getMinutes() === 59 && d.getSeconds() >= 50 && d.getSeconds() < 55 && lastPipHour !== d.getHours()) {
      lastPipHour = d.getHours();
      const top = new Date(d.getTime() + 60000); top.setSeconds(0, 0);
      const txt = prep(`Gönül FM. ${timeWords(top)}. ${block(top).n} devam ediyor.`);
      const ms = top - d - 5000;
      setTimeout(() => { if (on) rampDuck(0.12, 900); }, Math.max(0, ms - 1000));
      pips(ms);
      setTimeout(async () => { if (!on) return; await say(txt); rampDuck(1, 1600); }, ms + 5600);
    }
    const c = $('fmClock'); if (c) { const s = d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }); if (c.textContent !== s) c.textContent = s; }
  }
  async function start() {
    if (on) { open(); return; }
    if (!playable().length) { toast('Radyo için önce arşivine şarkı ekle'); return; }
    Engine.unlock();
    // iPhone konuşmayı ancak dokunuşla açar: ilk sessiz cümle
    if (TTS && !NV.use) { try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; u.lang = 'tr-TR'; TTS.speak(u); } catch (e) {} loadVoices(); }
    on = true; songN = 0; last = null; cur = null; plan = null; lastBlock = block().id; lastPipHour = new Date().getMinutes() === 59 ? new Date().getHours() : -1;
    document.documentElement.classList.add('fm-on');
    if (Engine.playing) Engine.pause();
    if (cfg.oldRadio) { prevRadioFx = Engine.fx.radioOn; Engine.setFx({ radioOn: true }, true); hissOn(); }
    clearInterval(tickT); tickT = setInterval(tick, 250);
    freshWx().catch(() => {}); lastBul = Date.now() - 20 * 60000;
    clearInterval(newsT); newsT = setInterval(() => { scanUrgent().catch(() => {}); freshWx().catch(() => {}); }, 3 * 60000); setTimeout(() => scanUrgent().catch(() => {}), 25000);
    open(); paint(); needle(true);
    let op = opening(); plan = { s: pick(), brk: false, jingle: false }; plan.intro = introLine(plan.s);
    const aiO = aiOk() ? aiOpening(plan.s) : null;
    if (aiO) { const pl0 = plan; aiO.then(o => { if (o && o.open) op = o.open; if (o && o.intro) pl0.intro = o.intro; prep(op); prep(pl0.intro); }); } else { prep(op); prep(plan.intro); }
    tuneStatic(2.1); await sleep(2100); if (!on) return;
    needle(false);
    const my = ++flowTok;
    bedOn(); jingle(false);
    await sleep(2600); if (!on || my !== flowTok) return;
    if (aiO) { await Promise.race([aiO, sleep(4000)]); if (!on || my !== flowTok) return; }
    await say(op); if (!on || my !== flowTok) return;
    const pl = plan; plan = null;
    let s = pl.s, intro = pl.intro;
    if (dedQ.length) { const d = dedQ.shift(); LS.set('gp-radio-ded', dedQ); s = (d.id && App.byId(d.id)) || s; intro = dedLine(d, s); }
    startSong(s, intro, my);
  }
  function stop(quiet) {
    if (!on) return;
    on = false; flowTok++; hush(); bedOff(400); hissOff(); clearInterval(tickT); clearInterval(newsT); clearInterval(duckT); Engine.setDuck(1); plan = null;
    if (prevRadioFx !== null) { Engine.setFx({ radioOn: prevRadioFx }, true); prevRadioFx = null; }
    document.documentElement.classList.remove('fm-on');
    if (!quiet && Engine.playing) Engine.pause();
    cur = null; paint(); if (!quiet) close();
  }
  function skip() { if (!on) return; hush(); clearInterval(duckT); Engine.setDuck(1); transition(true); }

  /* ---------------------------------------------------------------- arayüz */
  let built = false;
  function build() {
    if (built) return; built = true;
    const card = document.createElement('button'); card.className = 'fmcard'; card.id = 'fmCard'; card.type = 'button';
    card.innerHTML = `<span class="fmc-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="8" width="18" height="12" rx="2.5"/><path d="M7 8l9-5"/><circle cx="15.5" cy="14" r="3"/><path d="M6.5 12.5h3M6.5 15.5h3"/></svg></span>
      <span class="fmc-t"><b>Gönül FM <small>${String(FREQ).replace('.', ',')}</small></b><span id="fmCardSub">Kendi arabesk radyon · spiker, jingle, ithaf</span></span><span class="fmc-live">CANLI</span>`;
    card.onclick = () => start();
    const lib = $('vLib'), srch = lib && lib.querySelector('.search'); if (srch) lib.insertBefore(card, srch);
    const el = document.createElement('div'); el.className = 'fm'; el.id = 'fm'; el.hidden = true;
    el.innerHTML = `<div class="fm-in">
      <div class="fm-top"><button class="iconbtn" id="fmMin" aria-label="Küçült"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 9l6 6 6-6"/></svg></button>
        <div class="fm-brand">Gönül FM<small>gönülden gönüle</small></div>
        <button class="iconbtn" id="fmSet" aria-label="Radyo ayarları"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg></button></div>
      <div class="fm-box">
        <div class="fm-dial"><div class="fm-scale"><span>88</span><span>92</span><span>96</span><span>100</span><span>104</span><span>108</span></div><i class="fm-needle" id="fmNeedle"></i><div class="fm-band">FM · MHz</div></div>
        <div class="fm-row"><div class="fm-grill"></div>
          <div class="fm-side"><div class="fm-onair" id="fmOnAir"><i></i>MİKROFON</div><div class="fm-clock" id="fmClock">--:--</div><div class="fm-knobs"><i></i><i></i></div></div></div>
      </div>
      <div class="fm-prog"><span id="fmBlock"></span></div>
      <div class="fm-now"><div class="fm-cov" id="fmCov"></div><div><div class="fm-t" id="fmT">Frekans aranıyor…</div><div class="fm-a" id="fmA"></div></div></div>
      <div class="fm-sub" id="fmSub" aria-live="polite"></div>
      <button class="fm-nvban" id="fmNvBan" hidden>🎙 Spiker robot gibi mi konuşuyor? <b>Doğal sesi indir</b></button>
      <div class="fm-ctl">
        <button class="fm-b" id="fmDed"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16v11H8l-4 3z"/><path d="M12 9.5c-.8-1.2-3-1-3 .8 0 1.6 3 3.2 3 3.2s3-1.6 3-3.2c0-1.8-2.2-2-3-.8z"/></svg>İthaf / İstek</button>
        <button class="fm-b" id="fmPlay"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg><span>Duraklat</span></button>
        <button class="fm-b" id="fmSkip"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M5 5.5v13l9.5-6.5zM16 5h2.5v14H16z"/></svg>Sonraki</button>
        <button class="fm-b off" id="fmOff"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 3v8"/><path d="M6.3 7.5a8 8 0 1 0 11.4 0"/></svg>Radyoyu kapat</button>
      </div>
      <div class="fm-panel" id="fmPanel" hidden></div>
    </div>`;
    document.body.appendChild(el);
    $('fmMin').onclick = close; $('fmOff').onclick = () => stop();
    $('fmSkip').onclick = () => { Engine.unlock(); skip(); };
    $('fmPlay').onclick = () => { Engine.unlock(); if (Engine.playing) { Engine.pause(); hush(); } else Engine.play(); paint(); };
    $('fmSet').onclick = () => panel('set'); $('fmNvBan').onclick = () => { if ($('fmPanel').hidden || $('fmPanel').dataset.k !== 'set') panel('set'); $('fmPanel').scrollIntoView({ behavior: 'smooth' }); };
    NV.on(() => { const b = $('fmNvBan'); if (b) b.hidden = NV.installed; }); $('fmDed').onclick = () => panel('ded');
    setInterval(() => { if (on) paintPlay(); }, 600);
    const box = el.querySelector('.fm-box');
    setInterval(() => { if (el.hidden) return; const lv = Engine.levels(); const v = lv ? Math.min(1, (lv[0][0] + lv[1][0]) * 2.2) : 0; box.style.setProperty('--lv', v.toFixed(2)); }, 110);
  }
  let nvOff = null;
  function panel(kind) {
    const p = $('fmPanel');
    if (!p.hidden && p.dataset.k === kind) { p.hidden = true; return; }
    p.dataset.k = kind; p.hidden = false;
    if (kind === 'set') {
      loadVoices();
      const nvBox = () => {
        const s = NV.state, vs = Object.entries(NV.VOICES);
        const pick = `<div class="seg" id="fmNvV">${vs.map(([k, v]) => `<button data-v="${k}" aria-pressed="${k === (NV.installed ? NV.voice : nvSel)}">${v.n}</button>`).join('')}</div>`;
        if (s === 'download') return `<div class="fm-nv"><b>Doğal ses indiriliyor… %${Math.round(NV.prog * 100)}</b><div class="fm-pb"><i style="width:${(NV.prog * 100).toFixed(1)}%"></i></div><div class="fm-hint">Bir kere iner, sonra internetsiz çalışır. Uygulamayı kapatma.</div></div>`;
        if (!NV.installed) return `<div class="fm-nv"><b>🎙 Doğal spiker sesi</b><div class="fm-hint">Yapay zekâ ile insan gibi konuşan Türkçe ses. Ücretsiz, telefonda çalışır, telefon kilitliyken de konuşur. Bir kere yaklaşık 90 MB iner (Wi-Fi önerilir).</div>${pick}<button class="btn primary" id="fmNvGet">Doğal sesi indir</button>${s === 'error' ? `<div class="fm-err">Olmadı: ${esc(NV.err)}. İnternetini kontrol edip tekrar dene.</div>` : ''}</div>`;
        return `<div class="fm-nv"><b>🎙 Doğal ses: ${NV.VOICES[NV.voice].n} ${s === 'ready' ? '✓' : s === 'loading' ? '(açılıyor…)' : s === 'error' ? '(hata)' : ''}</b>${s === 'error' ? `<div class="fm-err">${esc(NV.err)}</div>` : ''}
          <div class="seg" id="fmNvUse"><button data-v="1" aria-pressed="${NV.use}">Doğal ses</button><button data-v="0" aria-pressed="${!NV.use}">iPhone sesi</button></div>
          <div class="fm-hint">Başka ses dene (yeniden iner):</div>${pick}</div>`;
      };
      let nvSel = NV.voice;
      const opts = voices.length ? voices.map(v => `<option value="${esc(v.voiceURI)}" ${voice() === v ? 'selected' : ''}>${esc(v.name)}${good(v) ? ' ★' : ''}</option>`).join('') : '<option value="">Türkçe ses bulunamadı</option>';
      const u = Radio.aiUse();
      const aiBox = AI.key ? `<div class="fm-nv"><b>🧠 Claude spiker (Selim Ağabey)</b>
          <div class="fm-hint">Her araya girişi Claude o ana özel yazar: şarkı, sanatçı, saat, hava, senin dinleme geçmişin. Gönül Dostu'nun anahtarını kullanır.</div>
          <div class="seg" id="fmAi"><button data-v="1" aria-pressed="${cfg.ai !== false}">Açık</button><button data-v="0" aria-pressed="${cfg.ai === false}">Kapalı (hazır cümleler)</button></div>
          <div class="fm-f"><span>Aylık sınır</span><div class="seg" id="fmAiLim">${[1, 2, 5].map(v => `<button data-v="${v}" aria-pressed="${(cfg.aiLimit || 2) === v}">${v} €</button>`).join('')}</div></div>
          <div class="fm-hint">Bu ay: ${u.n} konuşma, yaklaşık ${(u.usd).toFixed(2).replace('.', ',')} €${u.usd * 0.95 >= (cfg.aiLimit || 2) ? ' · sınıra ulaşıldı, ay sonuna kadar hazır cümleler' : ''}</div>
          ${u.err ? `<div class="fm-err">${esc(u.err)}</div>` : ''}
          <button class="btn" id="fmAiTest">Claude'u dene</button><div class="fm-hint" id="fmAiRes"></div></div>`
        : `<div class="fm-nv"><b>🧠 Claude spiker</b><div class="fm-hint">Spikerin her seferinde farklı ve o ana özel konuşması için Ben sekmesinde Gönül Dostu'na Claude anahtarını gir.</div></div>`;
      p.innerHTML = `<h4>Radyo ayarları</h4>${aiBox}<div id="fmNvBox">${nvBox()}</div>
        <label class="fm-f" id="fmIph" ${NV.use ? 'hidden' : ''}><span>iPhone sesi</span><select id="fmVoice">${opts}</select></label>
        <label class="fm-f"><span>Konuşma hızı</span><input type="range" id="fmRate" min="0.8" max="1.2" step="0.05" value="${cfg.rate}"></label>
        <div class="fm-f"><span>Spiker ne kadar konuşsun?</span><div class="seg" id="fmTalk"><button data-v="0">Az</button><button data-v="1">Normal</button><button data-v="2">Çok</button></div></div>
        <label class="fm-tg"><input type="checkbox" id="fmOld" ${cfg.oldRadio ? 'checked' : ''}><span>Eski radyo tınısı (cızırtı, dar ses)</span></label>
        <button class="btn" id="fmTest">Spikeri dene</button>`;
      $('fmVoice').onchange = e => { cfg.voice = e.target.value; saveCfg(); };
      const tb = $('fmAiTest'); if (tb) tb.onclick = async () => {
        const out = $('fmAiRes'); out.textContent = 'Deneniyor…'; tb.disabled = true;
        const r = await Radio.aiTest(); tb.disabled = false;
        out.innerHTML = r.ok ? `✓ Çalışıyor (${esc(r.model)}): <i>${esc(r.text)}</i>` : `<span class="fm-err">✗ ${esc(r.err)}</span>`;
        if (r.ok) say(r.text);
      };
      p.querySelectorAll('#fmAi button').forEach(b => b.onclick = () => { cfg.ai = b.dataset.v === '1'; saveCfg(); p.querySelectorAll('#fmAi button').forEach(x => x.setAttribute('aria-pressed', x === b)); });
      p.querySelectorAll('#fmAiLim button').forEach(b => b.onclick = () => { cfg.aiLimit = +b.dataset.v; saveCfg(); p.querySelectorAll('#fmAiLim button').forEach(x => x.setAttribute('aria-pressed', x === b)); });
      const wireNv = () => {
        const g = $('fmNvGet'); if (g) g.onclick = () => { NV.install(nvSel).then(() => toast('Doğal spiker sesi hazır'), e => toast('İndirilemedi: ' + e.message)); };
        $('fmNvBox').querySelectorAll('#fmNvV button').forEach(b => b.onclick = () => {
          nvSel = b.dataset.v;
          if (NV.installed && nvSel !== NV.voice) { if (confirm(NV.VOICES[nvSel].n + ' sesi indirilsin mi? (~63 MB)')) NV.install(nvSel).then(() => toast('Yeni ses hazır'), e => toast('İndirilemedi: ' + e.message)); }
          else renderNv();
        });
        $('fmNvBox').querySelectorAll('#fmNvUse button').forEach(b => b.onclick = () => { NV.setUse(b.dataset.v === '1'); if (NV.use) NV.boot().catch(() => {}); });
      };
      const renderNv = () => { const bx = $('fmNvBox'); if (!bx) return; bx.innerHTML = nvBox(); wireNv(); const ip = $('fmIph'); if (ip) ip.hidden = NV.use; };
      wireNv(); if (nvOff) nvOff(); nvOff = NV.on(renderNv);
      if (NV.use) NV.boot().catch(() => {});
      $('fmRate').oninput = e => { cfg.rate = +e.target.value; saveCfg(); };
      const segs = p.querySelectorAll('#fmTalk button'); segs.forEach(b => { b.setAttribute('aria-pressed', +b.dataset.v === cfg.talk); b.onclick = () => { cfg.talk = +b.dataset.v; saveCfg(); segs.forEach(x => x.setAttribute('aria-pressed', x === b)); }; });
      $('fmOld').onchange = e => {
        cfg.oldRadio = e.target.checked; saveCfg();
        if (!on) return;
        if (cfg.oldRadio) { if (prevRadioFx === null) prevRadioFx = Engine.fx.radioOn; Engine.setFx({ radioOn: true }, true); hissOn(); }
        else { hissOff(); if (prevRadioFx !== null) { Engine.setFx({ radioOn: prevRadioFx }, true); prevRadioFx = null; } }
      };
      $('fmTest').onclick = () => { const was = on; if (!was) on = true; Engine.unlock(); if (Engine.playing) rampDuck(0.25, 500); say(`${selam()}. Burası Gönül FM, ${freqWords()}. ${timeWords()}.`).then(() => { if (!was) on = false; rampDuck(1, 800); }); };
    } else {
      const songs = App.all();
      p.innerHTML = `<h4>İthaf / İstek</h4>
        <label class="fm-f"><span>Kimden</span><input id="fmFrom" maxlength="24" value="${esc(App.userName || '')}" placeholder="Adın"></label>
        <label class="fm-f"><span>Kime</span><input id="fmTo" maxlength="24" placeholder="Örn. Stuttgart'taki dostlarım"></label>
        <label class="fm-f"><span>Mesajın (spiker okuyacak)</span><input id="fmMsg" maxlength="120" placeholder="Bu şarkı sana gelsin…"></label>
        <label class="fm-f"><span>Şarkı</span><select id="fmSong"><option value="">Radyo seçsin</option>${songs.map(s => `<option value="${esc(s.id)}">${esc(s.title || '')}${s.artist ? ' · ' + esc(s.artist) : ''}</option>`).join('')}</select></label>
        <button class="btn primary" id="fmSend">Sıraya al</button>`;
      $('fmSend').onclick = () => {
        const d = { from: $('fmFrom').value.trim(), to: $('fmTo').value.trim(), msg: $('fmMsg').value.trim().replace(/[.!?]+$/, ''), id: $('fmSong').value || null };
        if (!d.to && !d.msg && !d.id) { toast('Kime ya da şarkı seç'); return; }
        dedQ.push(d); LS.set('gp-radio-ded', dedQ); p.hidden = true;
        toast(on ? 'İthafın sırada, bir sonraki şarkıda okunacak' : 'İthafın sırada. Radyoyu açınca okunacak');
      };
    }
  }
  function open() { build(); $('fmNvBan').hidden = NV.installed; if (NV.use) NV.boot().catch(() => {}); $('fm').hidden = false; document.body.style.overflow = 'hidden'; paint(); }
  function close() { if ($('fm')) $('fm').hidden = true; document.body.style.overflow = ''; }
  const aiLines = new Set();
  function sub(t) { const s = $('fmSub'); if (s) { s.textContent = t ? (aiLines.has(t) ? '🧠 ' : '🎙 ') + t : ''; s.classList.toggle('on', !!t); } }
  function lamp(v) { const l = $('fmOnAir'); if (l) l.classList.toggle('on', v); }
  function needle(tuning) {
    const n = $('fmNeedle'); if (!n) return; const pos = f => ((f - 88) / 20 * 100).toFixed(2) + '%';
    if (tuning) { n.style.transition = 'none'; n.style.left = pos(89); requestAnimationFrame(() => { n.style.transition = 'left 2s cubic-bezier(.3,.1,.2,1)'; n.style.left = pos(FREQ); }); }
    else { n.style.left = pos(FREQ); }
  }
  function paintPlay() { const b = $('fmPlay'); if (!b) return; const pl = Engine.playing; const sp = b.querySelector('span'); const want = pl ? 'Duraklat' : 'Devam'; if (sp.textContent !== want) { sp.textContent = want; b.querySelector('svg').innerHTML = pl ? '<path d="M7 5h4v14H7zM13 5h4v14h-4z"/>' : '<path d="M7 4.5v15l12.5-7.5z"/>'; } }
  function paint() {
    const card = $('fmCard'); if (card) { card.classList.toggle('on', on); const cs = $('fmCardSub'); if (cs) cs.textContent = on ? 'Yayında · ' + block().n + (cur ? ' · ' + (cur.title || '') : '') : 'Kendi arabesk radyon · spiker, jingle, ithaf'; }
    if (!$('fm')) return;
    $('fmBlock').textContent = on ? block().n : 'Kapalı';
    $('fmT').textContent = cur ? (cur.title || 'İsimsiz') : on ? 'Frekans aranıyor…' : 'Radyo kapalı';
    $('fmA').textContent = cur ? (cur.artist || '') : '';
    const cv = $('fmCov'), u = cur && Img.url(cur); cv.style.backgroundImage = u ? `url("${u}")` : ''; cv.classList.toggle('none', !u);
    paintPlay(); needle(false);
  }

  setTimeout(build, 0);
  return { _news: { bulletin: () => bulletin(), scanUrgent: () => scanUrgent(), sbNow: () => sbNow(), roadsNow: () => roadsNow() }, aiTest, aiUse: () => ({ usd: use.usd, n: use.n, err: aiErr, ok: aiOk() }), get on() { return on; }, get own() { return own; }, start, stop, skip, onEnd, open, say, block, timeWords, opening, introLine, outroLine, segment, _cfg: cfg };
})();

if (/[?&]fmtest=1/.test(location.search)) window.__gp = { App, Engine, Radio, NV };


/* ================= IPA 3: Swift ekranlarıyla köprü ================= */
if (NATIVE_UI) window.gpUI = (() => {
  const sent = {}, put = (k, v) => { const j = JSON.stringify(v); if (sent[k] !== j) { sent[k] = j; nui(k, v); } };
  let busy = '', t = 0; const chunks = new Map();
  const ver = s => s.cover instanceof Blob ? 'b' + s.cover.size : s.coverUrl ? 'u' + String(s.coverUrl).slice(-14) : '';
  const b64 = b => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => { const x = String(r.result); res(x.slice(x.indexOf(',') + 1)); }; r.onerror = rej; r.readAsDataURL(b); });
  const unb64 = d => { const b = atob(d), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
  function next() {
    const q0 = App.queue.filter(id => App.byId(id)), q = App.prefs.shuffle && q0.length > 1 ? shuffleOrder(q0) : q0, i = q.indexOf(App.curId);
    return q.slice(i + 1).concat(App.prefs.repeat === 'off' ? [] : q.slice(0, Math.max(0, i))).slice(0, 30);
  }
  function now() {
    const R = typeof Radio !== 'undefined' && Radio.on, c = document.documentElement.classList;
    put('now', { cur: App.curId || '', loading: App.loadingId || '', busy, shuffle: !!App.prefs.shuffle, repeat: App.prefs.repeat || 'off', radio: !!R, radioText: R && $('fmCardSub') ? $('fmCardSub').textContent : '',
      sleep: Sleep.left || 0, songFx: SongFx.on, connected: !!Spotify.connected, next: next(), mine: Q.items.filter(id => App.byId(id)), view: App.view, full: App.view === 'pool' && c.contains('game-full') && !c.contains('game-nav') });
    put('scene', Scene.state());
    put('raise', [...document.querySelectorAll('.sheet, #fm')].some(e => !e.hidden));
  }
  function data() {
    const n = {}; LS.get('gp-hist', []).forEach(h => { n[h.id] = (n[h.id] || 0) + 1; });
    put('songs', App.songs.map(s => ({ id: s.id, title: s.title || 'Adsız', artist: s.artist || '', album: s.album || '', year: String(s.year || ''), dur: +s.duration || 0, plays: n[s.id] || 0, added: +s.added || 0, cover: ver(s), file: !!(s.blob || s.audioPath) })));
    put('lists', App.lists.map(L => ({ id: L.id, name: L.name || 'Liste', image: String(L.image || ''), spotify: L.source === 'spotify', rows: (L.tracks || []).map(x => { const s = App.match(x); return { t: x.title || '', a: x.artist || '', id: s ? s.id : null, img: x.coverUrl || null }; }) })));
    put('presets', PRESETS.map(p => ({ id: p.id, n: p.n, d: p.d })));
  }
  const soon = () => { clearTimeout(t); t = setTimeout(() => { try { now(); } catch (e) { Engine.log('köprü: ' + e.message); } }, 30); };
  const dataSoon = () => { clearTimeout(data.t); data.t = setTimeout(() => { try { data(); } catch (e) { Engine.log('köprü: ' + e.message); } }, 150); };
  const wrap = (o, k, f) => { const old = o[k]; o[k] = function () { const r = old.apply(this, arguments); f.apply(null, arguments); return r; }; };
  wrap(UI, 'now', soon); wrap(UI, 'busy', x => { busy = x || ''; soon(); }); wrap(UI, 'lib', dataSoon); wrap(UI, 'lists', dataSoon);
  const mo = new MutationObserver(soon); mo.observe(document.body, { attributes: true, attributeFilter: ['hidden'], subtree: true }); mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  const A = {
    view(v) { natTouch = Date.now(); setView(v, true); Scene.wake(); }, play(id, q) { playSong(id, q); }, jump(id) { Q.drop && Q.drop(id); playSong(id); }, toggle, step(d) { step(d); },
    shuffle(v) { App.prefs.shuffle = !!v; App.savePrefs(); UI.modes(); UI.now(); Engine.prepNear && Engine.prepNear(); }, repeat() { $('repeat').onclick(); Engine.prepNear && Engine.prepNear(); },
    fx(p) { Engine.setFx(p); clearTimeout(A.rt); A.rt = setTimeout(renderFx, 400); }, fxSync() { Engine.refresh(); }, preset(id) { const b = $('modes').querySelector('[data-preset="' + id + '"]'); if (b) b.click(); Engine.refresh(); },
    playNext(id) { Q.playNext(id); Engine.prepNear && Engine.prepNear(); }, addQueue(id) { Q.add(id); Engine.prepNear && Engine.prepNear(); }, export: id => openExport(id), skin: id => Skin.open(id), webEdit: id => openEdit(id), delete: id => deleteSong(id),
    async edit(id, m, img) { const s = App.byId(id); if (!s) return; Object.assign(s, m, { updated: Date.now() }); if (img) { s.cover = new Blob([unb64(img)], { type: 'image/jpeg' }); s.coverUrl = null; Img.drop(id); } await DB.song(s); Cloud.pushMeta(s, !!img); UI.lib(); UI.lists(); UI.now(); if (id === App.curId) Media.meta(); toast('Kaydedildi'); },
    radio() { Radio.start(); }, sleep(m) { Sleep.set(m); soon(); }, songFx(v) { SongFx.set(!!v); soon(); }, forget: id => SongFx.forget(id), chat() { openSheet('chatSheet'); AI.render(); }, spotify() { Spotify.connected ? openSpImport() : Spotify.login(); },
    async delList(id) { const i = App.lists.findIndex(L => L.id === id); if (i < 0) return; App.lists.splice(i, 1); await DB.del('lists', id); UI.lists(); },
    async spPlay(id, i) { const L = App.lists.find(x => x.id === id); if (!Spotify.connected) return Spotify.login(); try { await Spotify.playRemote(L, i); } catch (e) { toast(e.message); } },
    async cover(id, v) { const s = App.byId(id); if (!s) return; let b = s.cover instanceof Blob ? s.cover : s.coverUrl ? await Img.fromUrl(s.coverUrl) : null; if (b && b.size > 400000) b = await Img.square(b); if (b) nui('cover', { id, ver: v, d: await b64(b) }); },
    chunk(k, d) { if (!chunks.has(k)) chunks.set(k, []); chunks.get(k).push(unb64(d)); },
    async chunkEnd(k, name, type) { const c = chunks.get(k); chunks.delete(k); if (!c) return; const a = await addFiles([new File(c, name, { type })]); toast(a.length ? '“' + a[0].title + '” eklendi' : 'Bu dosya eklenemedi'); }
  };
  if (App.view !== 'acct') { try { setView('acct', true); } catch (e) {} }   // Swift ekranları öndeyken web listesi çizilmesin
  Engine.refresh(); dataSoon(); soon();
  setInterval(() => { if (!document.hidden) soon(); }, 3000); setInterval(() => { if (!document.hidden) dataSoon(); }, 60000);
  return { act(n, a) { try { const r = A[n] && A[n](...(a || [])); if (r && r.catch) r.catch(e => Engine.log(n + ': ' + e.message)); } catch (e) { Engine.log(n + ': ' + e.message); } }, now, data, dev: { App, DB, UI, LS, setView, nui } };
})();
})();
