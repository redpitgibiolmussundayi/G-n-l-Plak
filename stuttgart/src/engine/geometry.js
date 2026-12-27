// Stuttgart Open World — Poligon üçgenleme, bina renkleri
// Not: Dosyalar klasik <script> olarak sırayla yüklenir; üst seviye const/let'ler ortak (global) kapsamdadır.
/* ---------- geometry helpers ---------- */
function triangulate(pts3){const n=new THREE.Vector3();
 for(let i=0;i<pts3.length;i++){const a=pts3[i],b=pts3[(i+1)%pts3.length];n.x+=(a.y-b.y)*(a.z+b.z);n.y+=(a.z-b.z)*(a.x+b.x);n.z+=(a.x-b.x)*(a.y+b.y);}
 n.normalize();const ax=Math.abs(n.x),ay=Math.abs(n.y),az=Math.abs(n.z);
 const p2=pts3.map(p=>az>=ax&&az>=ay?new THREE.Vector2(p.x,p.y):ax>=ay?new THREE.Vector2(p.y,p.z):new THREE.Vector2(p.x,p.z));
 let tris;try{tris=THREE.ShapeUtils.triangulateShape(p2,[]);}catch(e){tris=[];}
 if(!tris.length&&pts3.length>=3){tris=[];for(let i=1;i<pts3.length-1;i++)tris.push([0,i,i+1]);}
 return {n,tris};}
const hashCol=s=>{let h=0;for(const ch of s)h=(h*31+ch.charCodeAt(0))|0;return Math.abs(h);};
const PLASTER=[[0.93,0.87,0.76],[0.95,0.92,0.84],[0.86,0.84,0.80],[0.91,0.80,0.64],[0.96,0.95,0.92],[0.90,0.80,0.74],[0.84,0.86,0.82]];
function wallColor(b){if(/Schloßplatz 4|Königstraße 28/.test(b.n))return [0.95,0.88,0.72];if(/Schillerplatz 6/.test(b.n))return [0.86,0.74,0.60];return PLASTER[hashCol(b.n+b.h)%PLASTER.length];}
