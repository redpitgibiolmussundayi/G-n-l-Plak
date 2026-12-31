// Stuttgart Open World — Bina/obje çarpışması
// Not: Dosyalar klasik <script> olarak sırayla yüklenir; üst seviye const/let'ler ortak (global) kapsamdadır.
/* ---------- collision ---------- */
const GC=16,grid=new Map();const B=M.buildings;
B.forEach((b,i)=>{let a=1e9,c=1e9,d=-1e9,e=-1e9;for(const f of b.fp)for(let k=0;k<f.length;k+=2){a=Math.min(a,f[k]);d=Math.max(d,f[k]);c=Math.min(c,f[k+1]);e=Math.max(e,f[k+1]);}
 b.bb=[a,c,d,e];for(let gx=Math.floor(a/GC);gx<=Math.floor(d/GC);gx++)for(let gy=Math.floor(c/GC);gy<=Math.floor(e/GC);gy++){const k=gx+','+gy;if(!grid.has(k))grid.set(k,[]);grid.get(k).push(i);}});
function pip(f,x,y){let c=false;for(let i=0,j=f.length-2;i<f.length;j=i,i+=2){const xi=f[i],yi=f[i+1],xj=f[j],yj=f[j+1];if(((yi>y)!==(yj>y))&&(x<(xj-xi)*(y-yi)/(yj-yi)+xi))c=!c;}return c;}
function inBld(x,y){if(typeof extInBld==='function'&&extInBld(x,y))return true;const l=grid.get(Math.floor(x/GC)+','+Math.floor(y/GC));if(!l)return false;for(const i of l){const b=B[i];if(x<b.bb[0]||x>b.bb[2]||y<b.bb[1]||y>b.bb[3])continue;for(const f of b.fp)if(pip(f,x,y))return true;}return false;}
const ROUND=[[...M.landmarks.column,3.6],...M.landmarks.fountains.map(f=>[f[0],f[1],f[2]+0.4]),[M.landmarks.ehrenhofFountain[0],M.landmarks.ehrenhofFountain[1],M.landmarks.ehrenhofFountain[2]+0.4]];
const TG=new Map();for(const t of M.trees){const k=Math.floor(t[0]/8)+','+Math.floor(t[1]/8);if(!TG.has(k))TG.set(k,[]);TG.get(k).push(t);}
function blocked(x,y){const r=0.35;if(x<X0+2||x>X1-2||y<Y0+2||y>Y1-2){if(typeof extBlockedOut!=='function'||extBlockedOut(x,y))return true;}   // çekirdek dışı: ext harita (src/engine/ext_world.js) sınırı + chunk yüklü mü
 // U-Bahn istasyonları (ubahn_stations.js): içerideyse kendi duvar/kenar kuralları; yeraltındaysa yüzey binaları/ağaçlar atlanır
 const zN=(typeof hero!=='undefined')?hero.position.y:null;
 if(window.ECKENSEE&&ECKENSEE.ici(x,y))return true;
 if(window.KULTUR_ICI&&KULTUR_ICI(x,y))return true;   // Landesbibliothek yeni binası (src/landmarks/kulturmeile.js)
 if(zN!==null&&window.SANTIYE&&SANTIYE.blocked(x,y,zN))return true;
 if(zN!==null&&typeof CHARLOTTENPLATZ!=='undefined'&&CHARLOTTENPLATZ.tupte){const t=CHARLOTTENPLATZ.tupte(x,y,zN);if(t)return t.dolu;}
 if(zN!==null&&window.TUNEL){const t=TUNEL.blocked(x,y,zN);if(t!==null)return t;}   // araba tünelleri (src/world/tuneller.js)
 // Hbf kancaları (src/landmarks/hbf_halle.js): salon kapı eşiği + Fernwanderweg/üst peronlar
 if(typeof HBF_HALLE!=='undefined'){const h=HBF_HALLE.blocked(x,y,zN);if(h!==null)return h;}
 if(window.FERNBAHN&&FERNBAHN.blocked(x,y,zN))return true;   // duran/giden trenler (src/world/fernbahn.js)
 if(typeof HBF_GLEISE!=='undefined'){const g=HBF_GLEISE.blocked(x,y,zN);if(g!==null)return g;}
 if(window.CANN&&CANN.blocked){const k=CANN.blocked(x,y,zN);if(k!==null)return k;}   // Cannstatt durağı, yaya köprüsü, Bahnhof salonu
 // LBBW meydanı, açık alt katlar, Steinerner Hof ve rampa (src/landmarks/lbbw.js): LoD2 bina engeli açık katta devre dışı
 if(typeof LBBW!=='undefined'){const l=LBBW.blocked(x,y,zN);if(l!==null)return l;}
 if(zN!==null&&typeof UBAHN_STATION!=='undefined'){const sb=UBAHN_STATION.blocked(x,y,zN);if(sb!==null)return sb;}
 const under=zN!==null&&zN<hAt(x,y)-2;
 if(!under)for(const [dx,dy] of [[r,0],[-r,0],[0,r],[0,-r],[r*.7,r*.7],[-r*.7,-r*.7],[r*.7,-r*.7],[-r*.7,r*.7]])if(inBld(x+dx,y+dy))return true;
 if(typeof SP_COLLIDERS==='undefined'){for(const c of ROUND)if(Math.hypot(x-c[0],y-c[1])<c[2])return true;}
 else if(extraBlocked(x,y,r))return true;
 if(under)return false;
 const l=TG.get(Math.floor(x/8)+','+Math.floor(y/8));if(l)for(const t of l)if(Math.hypot(x-t[0],y-t[1])<0.55)return true;
 if(typeof extTreeBlocked==='function'&&extTreeBlocked(x,y))return true;
 return false;}

/* ---------- zemin yüksekliği (oyuncu + karakter ayağı): hAt + landmark yüzeyleri ---------- */
// Landmark globalleri (schlossplatz.js) sonradan yüklenebilir; her çağrıda typeof ile kontrol edilir.
const UBX=[];   // U-Bahn boşlukları için önbellek
function ubInfoG(O){let I=UBX.find(i=>i.O===O);if(I)return I;
 const cr=Math.cos(O.rot),sr=Math.sin(O.rot),L=O.l,W=O.w,h0=hAt(O.cx,O.cy);let he=0;
 for(let v=-W/2;v<=W/2+1e-6;v+=W/4){const u=-L/2;he+=hAt(O.cx+u*cr-v*sr,O.cy+u*sr+v*cr)-h0;}he/=5;
 I={O,cr,sr,L,W,D:O.depth,h0,he,n:28,tr:0.30,rise:(he+O.depth)/28,tail:O.tail!=null?O.tail:UB_TAIL};UBX.push(I);return I;}   // profil cutscene.js ubGround ile aynı (28 x 0.30 m)
const UB_TAIL=5.5;   // derin uçtan sonra tünel ağzına kadar düz zemin; ötesi duvar (O.tail ile açılış başına değiştirilebilir; Hbf girişleri)
// U-Bahn boşluğuna göre durum: 0 = dışarıda, 1 = yürünebilir (merdiven), 2 = korkuluk/duvar bandı
function ubState(x,y,I){const O=I.O,dx=x-O.cx,dy=y-O.cy;if(Math.abs(dx)>14||Math.abs(dy)>14)return 0;
 const u=dx*I.cr+dy*I.sr,v=-dx*I.sr+dy*I.cr;
 if(u<-I.L/2||u>I.L/2+I.tail+0.3||Math.abs(v)>I.W/2+0.3)return 0;
 if(Math.abs(v)<I.W/2-0.35&&u<I.L/2+I.tail-0.3)return 1;return 2;}
function ubGroundH(x,y){if(typeof UBAHN_OPENINGS==='undefined')return null;
 for(const O of UBAHN_OPENINGS){const I=ubInfoG(O),dx=x-O.cx,dy=y-O.cy;if(Math.abs(dx)>14||Math.abs(dy)>14)continue;
  const u=dx*I.cr+dy*I.sr,v=-dx*I.sr+dy*I.cr;
  if(Math.abs(v)>I.W/2||u<-I.L/2||u>I.L/2+I.tail)continue;
  const k=Math.floor((u+I.L/2)/I.tr);return k<I.n?I.h0+I.he-k*I.rise:I.h0-I.D;}
 return null;}
function groundH(x,y){
 if(typeof hero!=='undefined'){const hz=hero.position.y;
  if(typeof CHARLOTTENPLATZ!=='undefined'&&CHARLOTTENPLATZ.tupte){const t=CHARLOTTENPLATZ.tupte(x,y,hz);if(t)return t.z;}
  if(window.TUNEL){const t=TUNEL.floorH(x,y,hz);if(t!==null)return t;}
  if(typeof HBF_HALLE!=='undefined'){const h=HBF_HALLE.floorH(x,y,hz);if(h!==null)return h;}
  if(typeof HBF_GLEISE!=='undefined'){const g=HBF_GLEISE.floorH(x,y,hz);if(g!==null)return g;}
  if(typeof LBBW!=='undefined'){const l=LBBW.floorH(x,y,hz);if(l!==null)return l;}}
 if(typeof UBAHN_STATION!=='undefined'&&typeof hero!=='undefined'){const s=UBAHN_STATION.floorH(x,y,hero.position.y);if(s!==null)return s;}
 const g=ubGroundH(x,y);if(g!==null)return g;
 if(typeof pavilionFloorH==='function'&&Math.abs(x+154.3)<9&&Math.abs(y-111.5)<9){const h=pavilionFloorH(x,y);if(h<=PAVILION.floor+0.01)return h;}   // NOT: landmark'ta arka basamak (s<0) hatası var; zeminden yüksek değer geçersiz sayılır

 if(typeof kbStepH==='function'&&x>-260&&x<-90&&y>40&&y<200)return kbStepH(x,y);
 if(typeof PLANIE_TUNNEL!=='undefined'&&PLANIE_TUNNEL.surfaceH){const th=PLANIE_TUNNEL.surfaceH(x,y);if(th!=null)return th;}
 if(window.ZPLAN){const h=ZPLAN.h(x,y);if(h!==null)return h;}   // düzgün kaldırım/merdiven (src/engine/zemin_plan.js)
 if(typeof CHARLOTTENPLATZ!=='undefined'&&CHARLOTTENPLATZ.surfaceH&&x>15&&x<270&&y>-345&&y<-60)return CHARLOTTENPLATZ.surfaceH(x,y);
 if(window.CANN&&CANN.floorH){const k=CANN.floorH(x,y,typeof hero!=='undefined'?hero.position.y:null);if(k!==null)return k;}
 if(window.KOENIG&&KOENIG.floorH){const k=KOENIG.floorH(x,y);if(k!==null)return k;}
 return hAt(x,y);}
if(typeof heroChar!=='undefined'&&heroChar.setGround)heroChar.setGround((x,z)=>groundH(x,-z));   // karakter ayak IK'sı (x, three-z)

/* ---------- ek engeller ---------- */
const NPC_R=0.3;
function extraBlocked(x,y,r){
 if(typeof spDetailBlocked==='function'&&spDetailBlocked(x,y,r))return true;
 // Königsbau sütunları (Ø0.94)
 if(typeof KB_FRONT!=='undefined'&&x>-260&&x<-90&&y>40&&y<200){const K=KB_FRONT,c=Math.cos(K.ang),s=Math.sin(K.ang);
  for(let i=1;i<K.cols.length-1;i++){const u=K.cols[i],cx=K.ox+u*c+K.dc*s,cy=K.oy+u*s-K.dc*c;if(Math.abs(x-cx)<0.9&&Math.abs(y-cy)<0.9&&Math.hypot(x-cx,y-cy)<0.47+r)return true;}}
 // U-Bahn korkuluk/yan duvar ve uç duvarı
 if(typeof UBAHN_OPENINGS!=='undefined')for(const O of UBAHN_OPENINGS)if(ubState(x,y,ubInfoG(O))===2)return true;
 // cutscene kalabalığı (cutscene.js bir dizi [x,y] verirse: CUTSCENE.npcPositions())
 if(typeof CUTSCENE!=='undefined'&&CUTSCENE.npcPositions){const l=CUTSCENE.npcPositions();for(let i=0;i<l.length;i++){const n=l[i];if(Math.abs(x-n[0])<NPC_R+r&&Math.abs(y-n[1])<NPC_R+r&&Math.hypot(x-n[0],y-n[1])<NPC_R+r)return true;}}
 // dik kenarlar (çukur/rampa/tünel duvarı, podyum): hareket yönünde ±0.4 m'de eğim > 1.5 ise geçilmez; merdiven basamakları (eğim ~0.6) geçer
 const mx=x-P.x,my=y-P.y,ml=Math.hypot(mx,my);
 if(ml>1e-5&&ml<1.5){const ux=mx/ml*0.4,uy=my/ml*0.4;if(Math.abs(groundH(x+ux,y+uy)-groundH(x-ux,y-uy))>1.2)return true;}
 return false;}
