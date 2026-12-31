/* Hbf-Umgebung (landmark ajanı): Arnulf-Klett-Platz / Lautenschlagerstraße / Königstraße-Anfang — gerçek LoD2 plan + yükseklik, detaylı cephe + sokak mobilyası
 ---------------------------------------------------------------------------------------------------
 YÖNTEM (src/landmarks/umgebung.js ile aynı): seçilen LoD2 binalarının (ext chunk 3_2: data/ext/chunk_3_2.js) duvar/çatı üçgenleri chunk mesh'inde sıfır alana indirilir
  (hbf.js hideIn ile aynı sayım yöntemi; chunk yeniden yüklenince tekrarlanır). Plan ve yükseklik DEĞİŞMEZ; görünmez vekil mesh EXT_WORLD.rayMeshes'e eklenir (kamera çarpışması),
  oyuncu çarpışması (extInBld) LoD2 footprint'inde kalır.
 KAT SAYISI: LoD2 saçak yüksekliği E (en uzun duvar kenarlarının tepesi) → zemin kat gh (FAC_STYLES.gr) + n × kat; kat yüksekliği 3,3–4,0 m aralığına sıkıştırılır.
 CEPHE STİLİ: window.FACADE_VARIANT(b) (src/textures/facade.js) → style 0..15 + tint + cam rengi; FAC_STYLES (bay, fl, gr, co) kullanılır. Stil → geometri tipi (KIND) eşlemesi ANNAHME.
 GECE: pencere kimliği (aWid) + NIGHT.windowGlow (üst katlar %40, zemin kat vitrinleri %80 yanık).
 KAYNAK / ANNAHME (fotoğraf yok):
  - Kimlik eşlemesi: Arnulf-Klett-Platz 7 = Steigenberger Hotel Graf Zeppelin (adres, recherche). "Arnulf-Klett-Platz 1, 3" = LBBW binası: ANNAHME (LoD2 4081 m², Hbf'ye bakan blok;
    adres LoD2'de yalnız Hausnummer — doğrulanmalı). Lautenschlagerstraße 14 = Motel One (adres, recherche).
  - Pencere sayısı/ritmi, parapet, çatı üstü teknik yapılar, giriş saçakları, tabela atlası: ANNAHME. Çatı rengi: data/ext/roof_colors_ext.json (DOP20 ölçümü), yoksa varsayılan.
  - Sokak mobilyası konumları (Taxistand direği, otobüs siperlikleri, Fernwanderweg tüneli, bariyerler, fenerler, ağaçlar, kuyruk direkleri): ANNAHME.
    Dinamik taksi/otobüsler src/world/hbf_leben.js'te (oynanis); burada yalnız duraklarının ALTYAPISI (direk, siperlik, tabela) var.
 YOK (bilerek): DB/SSB/Mercedes logoları. Tabelalarda yalnız düz yazı (isim), logo yok.
 PERFORMANS: tek geçişte kare başına bir bina; hedef ≤ ~170k üçgen (HBFU.tris), ≈10 draw call.
===================================================================================================== */
const HBFU={ready:false,tris:0,ms:0,built:[],hidden:[],meshes:{},stats:{}};
(function(){
'use strict';
if(typeof THREE==='undefined'||typeof scene==='undefined'||typeof hAt!=='function'||typeof EXT_WORLD==='undefined'||!EXT_WORLD.on||typeof hbfToWorld!=='function'||typeof FACADE_VARIANT!=='function')return;
if(/[?&]nohbfu/.test(location.search))return;
const PI=Math.PI;
const fract=v=>v-Math.floor(v),rnd=i=>fract(Math.sin(i*12.9898+78.233)*43758.5453);
const hex=h=>{const v=parseInt(h.slice(1),16);return [(v>>16&255)/255,(v>>8&255)/255,(v&255)/255];};
const mul=(c,k)=>[Math.min(1.6,c[0]*k),Math.min(1.6,c[1]*k),Math.min(1.6,c[2]*k)];
const hashS=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return (h>>>0)/4294967296;};
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const W3=(u,w,z)=>{const p=hbfToWorld(u,w);return [p[0],p[1],z];};

/* ---------- 1) Hedef binalar (chunk 3_2): ad + yaklaşık merkez ile eşleştirilir (indeks değişirse de bulunur) ---------- */
// role: özel davranış. sign: tabela atlası hücresi (SIGN_TXT). shop: zemin kat vitrin. ent: giriş saçağı.
const SPEC=[
 {n:'Arnulf-Klett-Platz 7',x:-120,y:626,role:'hotel',sign:8,ent:1,gh:4.6,note:'Steigenberger Hotel Graf Zeppelin (karşı taraf)'},
 {n:'Arnulf-Klett-Platz',x:-124,y:629,role:'low',note:'Graf Zeppelin yan yapısı (alçak, 11,7 m)'},
 {n:'Arnulf-Klett-Platz 1, 3',x:-12,y:536,role:'lbbw',sign:9,ent:1,shop:1,gh:5.0,note:'LBBW (ANNAHME), Königstraße başı, Hbf\'ye bakan'},
 {n:'Lautenschlagerstraße 14',x:-175,y:487,role:'motel',sign:10,ent:1,shop:1,note:'Motel One'},
 {n:'Lautenschlagerstraße 16',x:-192,y:465},
 {n:'Lautenschlagerstraße 2, 4',x:-125,y:580,shop:1},
 {n:'Lautenschlagerstraße 3',x:-71,y:559,shop:1},
 {n:'Friedrichstraße 3',x:-169,y:645,shop:1},
 {n:'Friedrichstraße 5',x:-184,y:634,shop:1},
 {n:'Friedrichstraße 7',x:-199,y:607,shop:1},
 {n:'Königstraße 4',x:23,y:488,shop:1},
 {n:'Königstraße 6',x:-22,y:482,shop:1},
 {n:'Königstraße 10A',x:-31,y:410,shop:1},
 {n:'Königstraße 10C',x:-41,y:392,shop:1},
 {n:'Kronenstraße 4',x:-75,y:511}
].filter(e=>!(window.KOENIG&&/^Königstraße/.test(e.n)));   // Königstraße cepheleri: koenigstrasse.js
// (LoD2'de 26–47 m² tabanlı 'ince' parçalar — Lautenschlagerstraße 1, 29 m yüksek kule parçaları vb. — bilerek hariç: bina değil artefakt/şaft, cephe detayı anlamsız)
const CHUNK='3_2';

/* ---------- 2) Dokular ---------- */
function ctex(w,h,draw,rep,srgb){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);
 t.wrapS=t.wrapT=THREE.RepeatWrapping;if(srgb!==false)t.encoding=THREE.sRGBEncoding;t.anisotropy=4;if(rep)t.repeat.set(rep[0],rep[1]);return t;}
const grain=(g,w,h,base,amp,n)=>{g.fillStyle=base;g.fillRect(0,0,w,h);for(let i=0;i<n;i++){const v=Math.floor(128+(rnd(i*3.1)-.5)*amp);g.fillStyle=`rgba(${v},${v},${v},0.30)`;g.fillRect(Math.floor(rnd(i*1.7+4)*w),Math.floor(rnd(i*2.9+9)*h),1+Math.floor(rnd(i)*2),1+Math.floor(rnd(i+3)*2));}};
const TX={
 // Putz: feines Korn + schwache senkrechte Schmutzfahnen (4 m Kachel)
 plaster:ctex(256,256,(g,w,h)=>{grain(g,w,h,'#ededed',50,1800);for(let i=0;i<14;i++){g.fillStyle='rgba(70,64,56,.07)';g.fillRect(Math.floor(rnd(i*5.3)*w),Math.floor(rnd(i*2.2)*h*.4),2+Math.floor(rnd(i)*5),h*(.3+rnd(i*1.9)*.7));}},[.25,.25]),
 tile:ctex(128,128,(g,w,h)=>{g.fillStyle='#eee';g.fillRect(0,0,w,h);for(let r=0;r<8;r++){const y=r*16,off=(r&1)?8:0;for(let k=0;k<8;k++){const v=215+Math.floor(rnd(r*8+k)*40);g.fillStyle=`rgb(${v},${v-6},${v-10})`;g.fillRect((k*16+off)%128+1,y+1,14,13);}g.fillStyle='rgba(30,15,10,.5)';g.fillRect(0,y+14,w,2);}},[1/1.4,1/1.4]),
 gravel:ctex(128,128,(g,w,h)=>{grain(g,w,h,'#d8d8d6',34,900);},[.35,.35]),
};
// Tabela atlası: 4 sütun × 8 satır (256×64 hücre). Yalnız düz yazı; logo yok. Hücre = (k%4, floor(k/4)).
const SIGN_TXT=[['CAFÉ','#3a2f26'],['APOTHEKE','#1f5a3a'],['MODE','#2b2b30'],['BÜCHER','#6a1f26'],['BÄCKEREI','#7a5a2a'],['OPTIK','#233a5a'],['SCHUHE','#3a2f2a'],['BANK','#1d3d6b'],
 ['HOTEL GRAF ZEPPELIN','#2a2622'],['LBBW','#2d3237'],['MOTEL ONE','#2a2a2e'],['IMBISS','#6a4a1f'],['TAXI','#2d3a46'],['BUS','#2d3a46'],['Eingang Haupthalle','#27323d'],['Zu den Gleisen 1–16','#27323d'],
 ['Fernwanderweg → Gleise','#27323d'],['Klett-Passage ↓','#27323d'],['Mittelabgang gesperrt','#5a2a26'],['Umleitung ⟶','#5a4a1f'],['Information','#27323d'],['Reisezentrum','#27323d'],['Zugang Gleise →','#27323d'],['HOTEL','#2a2622'],
 ['BÜRO','#2d3237'],['KIOSK','#3a2f26'],['PARKEN','#27323d'],['Fahrradabstellplatz','#27323d'],['Ausgang','#27323d'],['Bahnhofsmission','#27323d'],['WC','#27323d'],['Gleise 1–16','#27323d']];
const TXS=ctex(1024,512,(g,w,h)=>{SIGN_TXT.forEach((s,k)=>{const x=(k%4)*256,y=Math.floor(k/4)*64;g.fillStyle=s[1];g.fillRect(x,y,256,64);g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=2;g.strokeRect(x+3,y+3,250,58);
 g.fillStyle='#f1ead6';let fs=34;g.textAlign='center';g.textBaseline='middle';do{g.font='bold '+fs+'px Arial, Helvetica, sans-serif';fs-=2;}while(g.measureText(s[0]).width>236&&fs>12);g.fillText(s[0],x+128,y+34);});},[1,1]);
TXS.wrapS=TXS.wrapT=THREE.ClampToEdgeWrapping;
const sgUV=k=>{const c=k%4,r=Math.floor(k/4),e=.004;return [[c/4+e,1-(r+1)/8+e],[(c+1)/4-e,1-(r+1)/8+e],[(c+1)/4-e,1-r/8-e],[c/4+e,1-r/8-e]];};

/* ---------- 3) Birleştirici (harita xyz, z = yukarı → Three (x,z,−y)) ---------- */
function Acc(wid){this.p=[];this.n=[];this.c=[];this.uv=[];this.fr=null;this.wid=wid?[]:null;this.cid=0;}
Acc.prototype.tri=function(a,b,c,ca,cb,cc,uv){
 const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
 let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const l=Math.hypot(nx,ny,nz);if(l<1e-10)return;nx/=l;ny/=l;nz/=l;
 const P=[a,b,c],C=[ca,cb||ca,cc||ca];let hx,hy,hz,dx,dy,dz;const f=this.fr;
 if(f){hx=f.h[0];hy=f.h[1];hz=f.h[2];dx=f.d[0];dy=f.d[1];dz=f.d[2];}
 else if(Math.abs(nz)<0.7){const q=Math.hypot(nx,ny)||1;hx=-ny/q;hy=nx/q;hz=0;dx=0;dy=0;dz=1;}else{hx=1;hy=0;hz=0;dx=0;dy=1;dz=0;}
 for(let k=0;k<3;k++){const p=P[k];this.p.push(p[0],p[2],-p[1]);this.n.push(nx,nz,-ny);this.c.push(C[k][0],C[k][1],C[k][2]);if(this.wid)this.wid.push(this.cid);
  if(uv)this.uv.push(uv[k][0],uv[k][1]);else this.uv.push(p[0]*hx+p[1]*hy+p[2]*hz,p[0]*dx+p[1]*dy+p[2]*dz);}};
Acc.prototype.quad=function(a,b,c,d,cs,out,uv){const C=Array.isArray(cs[0])?cs:[cs,cs,cs,cs];
 const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
 if(out&&nx*out[0]+ny*out[1]+nz*out[2]<0){this.tri(a,c,b,C[0],C[2],C[1],uv&&[uv[0],uv[2],uv[1]]);this.tri(a,d,c,C[0],C[3],C[2],uv&&[uv[0],uv[3],uv[2]]);}
 else{this.tri(a,b,c,C[0],C[1],C[2],uv&&[uv[0],uv[1],uv[2]]);this.tri(a,c,d,C[0],C[2],C[3],uv&&[uv[0],uv[2],uv[3]]);}};
Acc.prototype.triO=function(a,b,c,col,out){const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
 const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;if(nx*out[0]+ny*out[1]+nz*out[2]<0)this.tri(a,c,b,col,col,col);else this.tri(a,b,c,col,col,col);};
Acc.prototype.count=function(){return this.p.length/9;};
Acc.prototype.mesh=function(mat,cast,recv){if(!this.p.length)return null;
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));
 g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(this.uv,2));
 if(this.wid)g.setAttribute('aWid',new THREE.Float32BufferAttribute(this.wid,1));g.computeBoundingSphere();
 const m=new THREE.Mesh(g,mat);m.castShadow=!!cast;m.receiveShadow=!!recv;scene.add(m);HBFU.tris+=this.count();return m;};
let A=null;
const mkAcc=()=>({plaster:new Acc(),roofP:new Acc(),roofF:new Acc(),glass:new Acc(true),shop:new Acc(true),sign:new Acc(),plain:new Acc(),lamp:new Acc(),tree:new Acc(),awn:new Acc()});
// duvar yerel çerçevesi: t sağa teğet, n dış normal; P(u,d,z) = nokta
function Fr(o,nx,ny){const tx=-ny,ty=nx;return {o,tx,ty,nx,ny,P:(u,d,z)=>[o[0]+tx*u+nx*d,o[1]+ty*u+ny*d,z],out:[nx,ny,0]};}
// duvar kutusu: ön yüz d1, üst, (alt), (yanlar)
function wbox(Ac,F,u0,u1,d0,d1,z0,z1,c,o){o=o||{};const P=F.P;
 Ac.quad(P(u0,d1,z0),P(u1,d1,z0),P(u1,d1,z1),P(u0,d1,z1),c,F.out);
 if(!o.noTop)Ac.quad(P(u0,d1,z1),P(u1,d1,z1),P(u1,d0,z1),P(u0,d0,z1),o.top||c,[0,0,1]);
 if(!o.noBot)Ac.quad(P(u0,d0,z0),P(u1,d0,z0),P(u1,d1,z0),P(u0,d1,z0),mul(c,.8),[0,0,-1]);
 if(o.sides){Ac.quad(P(u0,d0,z0),P(u0,d1,z0),P(u0,d1,z1),P(u0,d0,z1),c,[-F.tx,-F.ty,0]);Ac.quad(P(u1,d1,z0),P(u1,d0,z0),P(u1,d0,z1),P(u1,d1,z1),c,[F.tx,F.ty,0]);}}
// dünya-eksenli kutu (mobilya)
function box(Ac,x0,x1,y0,y1,z0,z1,c,o){o=o||{};
 Ac.quad([x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1],c,[0,1,0]);Ac.quad([x1,y0,z0],[x0,y0,z0],[x0,y0,z1],[x1,y0,z1],c,[0,-1,0]);
 Ac.quad([x0,y0,z0],[x0,y1,z0],[x0,y1,z1],[x0,y0,z1],c,[-1,0,0]);Ac.quad([x1,y1,z0],[x1,y0,z0],[x1,y0,z1],[x1,y1,z1],c,[1,0,0]);
 if(!o.noTop)Ac.quad([x0,y0,z1],[x0,y1,z1],[x1,y1,z1],[x1,y0,z1],o.top||c,[0,0,1]);}
// yerel eksenli (kendi yaw'ı olan) kutu: merkez cx,cy, yarı boyutlar hl (boyuna), hw (enine), yaw
function obox(Ac,cx,cy,hl,hw,z0,z1,yaw,c,o){o=o||{};const ca=Math.cos(yaw),sa=Math.sin(yaw);const R=(a,b)=>[cx+ca*a-sa*b,cy+sa*a+ca*b];
 const k=[R(-hl,-hw),R(hl,-hw),R(hl,hw),R(-hl,hw)];
 for(let i=0;i<4;i++){const j=(i+1)%4,mx=(k[i][0]+k[j][0])/2-cx,my=(k[i][1]+k[j][1])/2-cy;Ac.quad([k[i][0],k[i][1],z0],[k[j][0],k[j][1],z0],[k[j][0],k[j][1],z1],[k[i][0],k[i][1],z1],c,[mx,my,0]);}
 if(!o.noTop)Ac.quad([k[0][0],k[0][1],z1],[k[1][0],k[1][1],z1],[k[2][0],k[2][1],z1],[k[3][0],k[3][1],z1],o.top||c,[0,0,1]);}
function bar(Ac,p,q,t,col){const dx=q[0]-p[0],dy=q[1]-p[1],dz=q[2]-p[2],L=Math.hypot(dx,dy,dz);if(L<1e-4)return;const d=[dx/L,dy/L,dz/L];
 let e=Math.abs(d[2])>.9?[1,0,0]:[0,0,1];let e1=[d[1]*e[2]-d[2]*e[1],d[2]*e[0]-d[0]*e[2],d[0]*e[1]-d[1]*e[0]];const l1=Math.hypot(...e1);e1=e1.map(v=>v/l1*t);
 let e2=[d[1]*e1[2]-d[2]*e1[1],d[2]*e1[0]-d[0]*e1[2],d[0]*e1[1]-d[1]*e1[0]];const l2=Math.hypot(...e2);e2=e2.map(v=>v/l2*t);
 const c=(b,s1,s2)=>[b[0]+e1[0]*s1+e2[0]*s2,b[1]+e1[1]*s1+e2[1]*s2,b[2]+e1[2]*s1+e2[2]*s2];const k=[[1,1],[-1,1],[-1,-1],[1,-1]];
 for(let i=0;i<4;i++){const j=(i+1)%4;const mid=[(k[i][0]+k[j][0])/2,(k[i][1]+k[j][1])/2];Ac.quad(c(p,k[i][0],k[i][1]),c(p,k[j][0],k[j][1]),c(q,k[j][0],k[j][1]),c(q,k[i][0],k[i][1]),col,[e1[0]*mid[0]+e2[0]*mid[1],e1[1]*mid[0]+e2[1]*mid[1],e1[2]*mid[0]+e2[2]*mid[1]]);}}
function blob(Ac,cx,cy,cz,R,col,seed){ // düşük poligon ikosaeder (taç)
 const t=(1+Math.sqrt(5))/2,V=[[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]].map((v,i)=>{const l=Math.hypot(...v),s=R*(.88+.24*rnd(seed*7+i));return [cx+v[0]/l*s,cy+v[1]/l*s,cz+v[2]/l*s*.86];});
 const F=[[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]];
 for(const f of F){const a=V[f[0]],b=V[f[1]],c=V[f[2]],m=[(a[0]+b[0]+c[0])/3-cx,(a[1]+b[1]+c[1])/3-cy,(a[2]+b[2]+c[2])/3-cz];Ac.triO(a,b,c,mul(col,.85+.3*rnd(seed*3+f[0]+f[1]*2)),m);}}

/* ---------- 4) Geometri yardımcıları (poligon testi vb.) ---------- */
const BIGSOLID=[];  // komşu footprint'ler (party wall testi)
function pipR(f,x,y){let c=false;for(let i=0,j=f.length-2;i<f.length;j=i,i+=2){const xi=f[i],yi=f[i+1],xj=f[j],yj=f[j+1];if(((yi>y)!==(yj>y))&&(x<(xj-xi)*(y-yi)/(yj-yi)+xi))c=!c;}return c;}
function bbOf(fp){let a=1e9,c=-1e9,d=1e9,e=-1e9;for(const f of fp)for(let k=0;k<f.length;k+=2){a=Math.min(a,f[k]);c=Math.max(c,f[k]);d=Math.min(d,f[k+1]);e=Math.max(e,f[k+1]);}return [a,c,d,e];}
function solidOf(s,x,y){const bb=s.bb;if(x<bb[0]||x>bb[1]||y<bb[2]||y>bb[3])return false;let c=false;for(const f of s.fp)if(pipR(f,x,y))c=!c;return c;}
function solidAny(x,y,skip){for(const s of BIGSOLID){if(s===skip)continue;if(solidOf(s,x,y))return true;}return false;}
// komşu bina bu noktada dolu ise onun çatı kotu (mutlak z), yoksa -1e9. Duvar yalnız komşunun çatısının ÜSTÜNDE açık cephedir (Podium + Hochhaus vb.).
function partyTop(x,y,skip){let t=-1e9;for(const s of BIGSOLID){if(s===skip)continue;if(solidOf(s,x,y))t=Math.max(t,s.b.z+s.b.h);}return t;}
function poly2in(P,u,z){let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>z)!==(b[1]>z)&&u<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c;}return c;}
// dış yön testi: normal boyunca ±d örnekle; tam biri footprint içindeyse karar ver (+1: n dışa bakıyor, −1: içe), aksi halde 0
function outSign(self,mx,my,nx,ny){for(const d of [.3,.15,.6,1.0]){const a=solidOf(self,mx+nx*d,my+ny*d),c=solidOf(self,mx-nx*d,my-ny*d);if(a&&!c)return -1;if(!a&&c)return 1;}return 0;}
function eaveOf(b){const eaves=new Map();for(const f of b.w){let zmin=1e9;for(let k=2;k<f.length;k+=3)zmin=Math.min(zmin,f[k]);let top=1e9,L=0;
  for(let k=0;k<f.length;k+=3){if(f[k+2]>zmin+0.5)top=Math.min(top,f[k+2]);const k2=(k+3)%f.length;L=Math.max(L,Math.hypot(f[k2]-f[k],f[k2+1]-f[k+1]));}
  if(top<1e9&&zmin<1.5){const key=Math.round(top*2)/2;eaves.set(key,(eaves.get(key)||0)+L);}}
 let E=b.h,best=-1;for(const [k,v] of eaves)if(v>best){best=v;E=k;}return E;}
const ROOFC={};let roofReady=false;
fetch('data/ext/roof_colors_ext.json').then(r=>r.json()).then(j=>{Object.assign(ROOFC,j.chunks||{});roofReady=true;}).catch(()=>{roofReady=true;});

/* ---------- 5) Cephe tipi ---------- */
// FAC_STYLES indeksi → geometri tipi: p = delikli pencere (Lochfassade), s = taş söveli/geleneksel, g = beton ızgara (derin çerçeve), r = şerit cam (Vorhang/Band). ANNAHME eşleme.
const KIND=['p','p','p','r','g','s','s','s','p','p','g','g','r','s','s','s'];
const FS=(typeof FAC_STYLES!=='undefined')?FAC_STYLES:null;
const GLASSC={hotel:'#2d3945',lbbw:'#2a3640',motel:'#33404d'};
function stoneOf(c){return [Math.min(1,c[0]*1.05+.02),Math.min(1,c[1]*1.05+.02),Math.min(1,c[2]*1.04+.02)];}

/* pencere birimleri (≈26–40 üçgen). F: duvar çerçevesi, u0..u1 yatay, z0..z1 mutlak */
function glassQuad(Ac,F,u0,u1,z0,z1,d,col,id){if(id!=null)Ac.cid=id;const gc=col;Ac.quad(F.P(u0,d,z0),F.P(u1,d,z0),F.P(u1,d,z1),F.P(u0,d,z1),[mul(gc,.8),mul(gc,.8),mul(gc,1.9),mul(gc,1.9)],F.out,[[0,0],[1,0],[1,1],[0,1]]);}
let WID=0;
function winP(F,u0,u1,z0,z1,cx){ // delikli pencere: cam + dar çerçeve + orta kayıt + denizlik + lento
 const P=F.P,w=u1-u0,h=z1-z0,fo=F.out,fr=cx.frame,t=A.plaster;
 glassQuad(A.glass,F,u0,u1,z0,z1,.03,cx.glassC,++WID);
 const f=.06,d=.055;
 t.quad(P(u0,d,z0),P(u1,d,z0),P(u1,d,z0+f),P(u0,d,z0+f),fr,fo);t.quad(P(u0,d,z1-f),P(u1,d,z1-f),P(u1,d,z1),P(u0,d,z1),fr,fo);
 t.quad(P(u0,d,z0),P(u0+f,d,z0),P(u0+f,d,z1),P(u0,d,z1),fr,fo);t.quad(P(u1-f,d,z0),P(u1,d,z0),P(u1,d,z1),P(u1-f,d,z1),fr,fo);
 if(w>.95)t.quad(P((u0+u1)/2-.03,d,z0),P((u0+u1)/2+.03,d,z0),P((u0+u1)/2+.03,d,z1),P((u0+u1)/2-.03,d,z1),fr,fo);
 t.quad(P(u0,d,z0+h*.7),P(u1,d,z0+h*.7),P(u1,d,z0+h*.7+.05),P(u0,d,z0+h*.7+.05),fr,fo);
 wbox(t,F,u0-.1,u1+.1,0,.15,z0-.11,z0,cx.stone,{sides:true,noBot:true});                       // denizlik
 wbox(t,F,u0-.06,u1+.06,0,.1,z1,z1+.11,cx.stone,{noBot:true,sides:true});}                        // lento
function winS(F,u0,u1,z0,z1,cx,pedi){ // taş söveli: winP + yan sövenin ön plakaları + üst kaş
 winP(F,u0,u1,z0,z1,cx);const t=A.plaster,sc=mul(cx.stone,1.04);
 wbox(t,F,u0-.2,u0,0,.09,z0-.11,z1+.2,sc,{noTop:true,noBot:true});wbox(t,F,u1,u1+.2,0,.09,z0-.11,z1+.2,sc,{noTop:true,noBot:true});
 wbox(t,F,u0-.24,u1+.24,0,.14,z1+.11,z1+.26,sc,{sides:true,noBot:true});
 if(pedi){const a=F.P(u0-.24,.14,z1+.26),b=F.P(u1+.24,.14,z1+.26),c=F.P((u0+u1)/2,.14,z1+.26+(u1-u0+.5)*.17);t.triO(a,b,c,sc,F.out);}}
function winG(F,u0,u1,z0,z1,cx){ // beton çerçeve + geniş cam, derin söve hissi (çerçeve öne taşar)
 const P=F.P,t=A.plaster,cc=cx.conc,fo=F.out;
 glassQuad(A.glass,F,u0,u1,z0,z1,.02,cx.glassC,++WID);
 wbox(t,F,u0-.16,u0,0,.3,z0-.16,z1+.16,cc,{noTop:true,noBot:true,sides:true});wbox(t,F,u1,u1+.16,0,.3,z0-.16,z1+.16,cc,{noTop:true,noBot:true,sides:true});
 wbox(t,F,u0-.16,u1+.16,0,.3,z1,z1+.16,cc,{sides:false});wbox(t,F,u0-.16,u1+.16,0,.3,z0-.16,z0,cc,{noBot:true});
 const um=(u0+u1)/2;t.quad(P(um-.04,.06,z0),P(um+.04,.06,z0),P(um+.04,.06,z1),P(um-.04,.06,z1),cx.frame,fo);}
function ribbon(F,u0,u1,z0,z1,cx,step){ // şerit cam + dikmeler + parapet bandı
 const P=F.P,t=A.plaster,n=Math.max(1,Math.round((u1-u0)/step)),bw=(u1-u0)/n;
 for(let i=0;i<n;i++){const a=u0+i*bw,b=a+bw;glassQuad(A.glass,F,a+.02,b-.02,z0,z1,.03,cx.glassC,++WID);t.quad(P(a-.03,.07,z0),P(a+.03,.07,z0),P(a+.03,.07,z1),P(a-.03,.07,z1),cx.frame,F.out);}
 t.quad(P(u1-.03,.07,z0),P(u1+.03,.07,z0),P(u1+.03,.07,z1),P(u1-.03,.07,z1),cx.frame,F.out);
 wbox(t,F,u0,u1,0,.1,z1,z1+.1,cx.conc,{noBot:true});wbox(t,F,u0,u1,0,.1,z0-.12,z0,cx.conc,{noBot:true});}

/* zemin kat: vitrin / lobi */
function shopFront(F,L,poly,z0,gh,cx,spec,bi,rndSigns){
 const P=F.P,t=A.plaster,fo=F.out,fr=[.17,.17,.18],bay=3.3,nb=Math.max(1,Math.round(L/bay)),bw=L/nb;
 const vz0=z0+.45,vz1=z0+gh-1.2;let k=0;
 for(let j=0;j<nb;j++){const uc=(j+.5)*bw,u0=uc-bw/2+.18,u1=uc+bw/2-.18;if(!(poly2in(poly,u0,vz0)&&poly2in(poly,u1,vz1+1.3)))continue;
  const door=rnd(j*3.3+bi*5.1)<.2;
  A.shop.cid=++WID;const gc=door?[.2,.2,.18]:[.17,.2,.22];
  A.shop.quad(P(u0,.03,vz0),P(u1,.03,vz0),P(u1,.03,vz1),P(u0,.03,vz1),[mul(gc,.85),mul(gc,.85),mul(gc,2.1),mul(gc,2.1)],fo,[[0,0],[1,0],[1,1],[0,1]]);
  const f=.08;t.quad(P(u0,.06,vz0),P(u1,.06,vz0),P(u1,.06,vz0+f),P(u0,.06,vz0+f),fr,fo);t.quad(P(u0,.06,vz1-f),P(u1,.06,vz1-f),P(u1,.06,vz1),P(u0,.06,vz1),fr,fo);
  t.quad(P(u0,.06,vz0),P(u0+f,.06,vz0),P(u0+f,.06,vz1),P(u0,.06,vz1),fr,fo);t.quad(P(u1-f,.06,vz0),P(u1,.06,vz0),P(u1,.06,vz1),P(u1-f,.06,vz1),fr,fo);
  if(bw>2.5){const um=(u0+u1)/2;t.quad(P(um-.03,.06,vz0),P(um+.03,.06,vz0),P(um+.03,.06,vz1),P(um-.03,.06,vz1),fr,fo);}
  // pano şeridi + tabela (yalnız düz yazı): atlas hücresi, kategori kelimesi
  const su0=u0+.1,su1=u1-.1,sz0=vz1+.18,sz1=sz0+.6;
  if(rndSigns&&rnd(j*7.1+bi*3)>.4&&su1-su0>1.6&&poly2in(poly,su0,sz1+.3)&&poly2in(poly,su1,sz1+.3)){const c=Math.floor(rnd(j*5.3+bi)*8);A.sign.quad(P(su0,.12,sz0),P(su1,.12,sz0),P(su1,.12,sz1),P(su0,.12,sz1),[1,1,1],fo,sgUV(c));}
  if(rndSigns&&rnd(j*1.9+bi*2.7)>.62&&bw>2.8){const ac=[[.7,.2,.18],[.15,.3,.2],[.82,.78,.7],[.2,.3,.45]][Math.floor(rnd(j*2.3+bi)*4)],tz=vz1+.9,st=4,sw=(u1-u0)/st;
   for(let s=0;s<st;s++){const cc=(s&1)?mul(ac,1.3):mul(ac,.8);A.awn.quad(P(u0+s*sw,.1,tz),P(u0+(s+1)*sw,.1,tz),P(u0+(s+1)*sw,1.1,tz-.5),P(u0+s*sw,1.1,tz-.5),cc,[F.nx*.4,F.ny*.4,1]);}}
  k++;}
 // büyük tabela bandı (spec.sign) — yalnız bina adı, logo yok
 if(spec&&spec.sign!=null&&L>8){const su0=L*.18,su1=Math.min(L*.18+9,L*.82),sz0=z0+gh-.95,sz1=sz0+.8;if(poly2in(poly,su0,sz1)&&poly2in(poly,su1,sz1))A.sign.quad(P(su0,.14,sz0),P(su1,.14,sz0),P(su1,.14,sz1),P(su0,.14,sz1),[1,1,1],fo,sgUV(spec.sign));}
 return k;}

/* giriş saçağı (Vordach): 7 × 3 m levha + iki dikme; spec.sign varsa üstte yazı */
function canopy(F,uc,z,W,Dp,cx){const t=A.plaster;wbox(t,F,uc-W/2,uc+W/2,0,Dp,z,z+.28,cx.conc,{sides:true});
 for(const s of [-1,1])wbox(t,F,uc+s*(W/2-.4)-.1,uc+s*(W/2-.4)+.1,Dp-.5,Dp-.3,z-3.3,z,[.2,.2,.21],{});}

/* ---------- 6) Bina üreticisi ---------- */
function buildOne(b,bi,spec,self){
 const zo=b.z,V=FACADE_VARIANT(b),style=V.style,kind=spec.role==='lbbw'?'g':spec.role==='hotel'?'r':spec.role==='motel'?'p':KIND[style]||'p';
 const fs=FS&&FS[style]||{bay:3.2,fl:3.5,gr:4.4,co:.4},E=eaveOf(b),flat=(()=>{let a=1e9,c=-1e9;for(const f of b.r)for(let k=2;k<f.length;k+=3){a=Math.min(a,f[k]);c=Math.max(c,f[k]);}return c-a<1.5;})();
 let gh=spec.gh!=null?spec.gh:fs.gr;if(E<gh+3.4)gh=Math.max(0,E*.45);
 const co=clamp(fs.co,.3,.8),flT=clamp(fs.fl,3.3,4.0);
 const nF=Math.max(1,Math.round((E-gh-co)/flT)),fl=(E-gh-co)/nF;
 const tint=hex(V.tint),stone=stoneOf(tint),conc=mul([.62,.61,.59],1),frame=kind==='s'||kind==='p'?[.92,.9,.86]:[.2,.21,.23];
 const gcol=hex(spec.role&&GLASSC[spec.role]||V.glass);
 const cx={tint,stone:mul(stone,1.04),conc,frame,glassC:[gcol[0]*.9,gcol[1]*.9,gcol[2]*1.0]};
 const info={name:b.n,role:spec.role||'',style:V.label,kind,E:+E.toFixed(1),h:b.h,floors:nF+(gh>0?1:0),fl:+fl.toFixed(2),gh:+gh.toFixed(1),windows:0,note:spec.note||''};
 // renk varyasyonu: duvar parçası başına çok küçük
 const wallCol=mul(tint,.97+.06*rnd(bi*1.3));
 for(const f of b.w){
  const pts=[];for(let k=0;k<f.length;k+=3)pts.push(new THREE.Vector3(f[k],f[k+1],f[k+2]+zo));
  const {n,tris}=triangulate(pts);if(Math.abs(n.z)>0.4)continue;
  let nx=n.x,ny=n.y;const nl=Math.hypot(nx,ny);if(nl<1e-6)continue;nx/=nl;ny/=nl;
  let mx=0,my=0;for(const p of pts){mx+=p.x;my+=p.y;}mx/=pts.length;my/=pts.length;
  {const sgn=outSign(self,mx,my,nx,ny);if(sgn<0){nx=-nx;ny=-ny;}}   // belirsizse Newell normali (CityGML: dışa) korunur
  const F0=Fr([0,0],nx,ny);let umin=1e9,umax=-1e9,zmin=1e9,zmax=-1e9;const U=pts.map(p=>{const u=p.x*F0.tx+p.y*F0.ty;umin=Math.min(umin,u);umax=Math.max(umax,u);zmin=Math.min(zmin,p.z);zmax=Math.max(zmax,p.z);return u;});
  const L=umax-umin,dd=mx*nx+my*ny,o=[nx*dd+F0.tx*umin,ny*dd+F0.ty*umin],F=Fr(o,nx,ny);
  const poly=pts.map((p,k)=>[U[k]-umin,p.z]);
  // taban dolgu (üçgenler dışa bakan sarım)
  for(const t of tris){const q=t.map(i=>pts[i]);A.plaster.fr=null;A.plaster.triO([q[0].x,q[0].y,q[0].z],[q[1].x,q[1].y,q[1].z],[q[2].x,q[2].y,q[2].z],wallCol,[nx,ny,0]);}
  // komşu çatı kotu: duvarın birkaç noktasında örneklenir (u boyunca), en yüksek komşu çatı → altı 'party', üstü açık
  let ptop=-1e9;
  {const ends=[umin,umax];for(const t of [.1,.3,.5,.7,.9]){const uu=ends[0]+(ends[1]-ends[0])*t,px=F0.tx*uu+nx*dd,py=F0.ty*uu+ny*dd;ptop=Math.max(ptop,partyTop(px+nx*.5,py+ny*.5,self));}}
  (HBFU.walls=HBFU.walls||[]).push({n:b.n,L:+L.toFixed(1),x:+mx.toFixed(0),y:+my.toFixed(0),z0:+zmin.toFixed(1),z1:+zmax.toFixed(1),ptop:+ptop.toFixed(1),nx:+nx.toFixed(2),ny:+ny.toFixed(2),skip:L<1.6||ptop>top0(pts)-1.5});
  if(L<1.6||ptop>top0(pts)-1.5)continue;
  const z0=zmin,g0=hAt(mx,my);let top=1e9;for(const p of pts)if(p.z>zmin+.5)top=Math.min(top,p.z);if(top===1e9)top=zmax;
  const lowWall=z0<zo+1.0,pz=ptop;
  // Sockel: araziye kadar uzat (taban LoD2 z'si ile hAt farkı)
  if(lowWall&&pz<z0){const base=Math.min(z0,g0)-.4;wbox(A.plaster,F,0,L,0,.07,base,Math.max(z0,g0)+.6,mul(cx.stone,.74),{noTop:false,noBot:true,sides:true});}
  // korniş (düz üst kenar) + parapet
  let tu0=1e9,tu1=-1e9;for(let k=0;k<pts.length;k++)if(pts[k].z>zmin+.5&&pts[k].z<top+.15){tu0=Math.min(tu0,U[k]-umin);tu1=Math.max(tu1,U[k]-umin);}
  const flatTop=(tu1-tu0)>=.9*L&&poly2in(poly,.12,top-co*.7)&&poly2in(poly,L-.12,top-co*.7)&&poly2in(poly,L*.5,top-co*.7);
  if(flatTop){const cd=kind==='s'?.5:kind==='g'?.22:.28;wbox(A.plaster,F,-cd*.5,L+cd*.5,0,cd,top-co,top-co*.35,mul(cx.stone,1.0),{sides:true});wbox(A.plaster,F,-cd*.6,L+cd*.6,0,cd*.6,top-co*.35,top+.02,mul(cx.stone,.96),{sides:true});
   if(flat&&kind!=='r')wbox(A.plaster,F,0,L,0,.25,top,top+.75,mul(cx.stone,.92),{sides:true});}   // Attika/Parapet (düz çatı)
  const lines=[];if(kind==='s'||kind==='g')for(let k=0;k<=nF;k++)lines.push(z0+(lowWall?gh:0)+k*fl);
  for(const zl of lines){if(zl>top-.7||zl<z0+.3||zl<pz+.2)continue;if(!(poly2in(poly,L*.5,zl)&&poly2in(poly,.12,zl)&&poly2in(poly,L-.12,zl)))continue;wbox(A.plaster,F,-.04,L+.04,0,kind==='g'?.2:.12,zl-.1,zl+.1,kind==='g'?cx.conc:mul(cx.stone,1.03),{sides:true});}
  // pencere ızgarası
  const bay=kind==='r'?3.0:kind==='g'?clamp(fs.bay,3,3.4):clamp(fs.bay,2.8,3.5),nb=Math.max(1,Math.round(L/bay)),bw=L/nb;
  const wGeo=kind==='p'?{w:Math.min(1.35,bw*.46),h:fl*.5,sill:.86}:kind==='s'?{w:Math.min(1.4,bw*.4),h:fl*.62,sill:.72}:kind==='g'?{w:Math.min(2.3,bw*.7),h:fl*.6,sill:.62}:{w:bw,h:fl*.52,sill:.92};
  const startZ=z0+(lowWall?gh:0);
  const nFl=lowWall?nF:Math.max(1,Math.round((top-z0-co)/fl));
  for(let r=0;r<nFl;r++){const fz=startZ+r*fl,wz0=fz+wGeo.sill,wz1=wz0+wGeo.h;if(wz1>top-co*.9||wz0<pz+.4)continue;
   if(kind==='r'){ // şerit: 2,1 m'lik hücreler; poligonun içinde kalan ardışık hücreler tek şeritte birleştirilir (çentikli/basamaklı duvarlar)
    const m0=Math.min(1.0,L*.1),cw=2.1,nR=Math.max(1,Math.round((L-2*m0)/cw)),sw=(L-2*m0)/nR;let rs=-1;
    for(let j=0;j<=nR;j++){const a=m0+j*sw,b=a+sw;const ok=j<nR&&poly2in(poly,a+.05,wz0)&&poly2in(poly,b-.05,wz0)&&poly2in(poly,a+.05,wz1+.2)&&poly2in(poly,b-.05,wz1+.2);
     if(ok&&rs<0)rs=a;if(!ok&&rs>=0){const e=m0+j*sw;ribbon(F,rs,e,wz0,wz1,cx,cw);info.windows+=Math.round((e-rs)/cw);rs=-1;}}
    continue;}
   for(let j=0;j<nb;j++){const uc=(j+.5)*bw,u0=uc-wGeo.w/2,u1=uc+wGeo.w/2;
    if(!(poly2in(poly,u0,wz0)&&poly2in(poly,u1,wz0)&&poly2in(poly,u0,wz1+.3)&&poly2in(poly,u1,wz1+.3)))continue;
    if(kind==='p')winP(F,u0,u1,wz0,wz1,cx);else if(kind==='s')winS(F,u0,u1,wz0,wz1,cx,r===0&&style>=5&&style!==7&&nF>2);else winG(F,u0,u1,wz0,wz1,cx);info.windows++;}}
  // zemin kat
  if(lowWall&&gh>0&&top>z0+gh+1&&pz<z0+.5){
   if(spec.shop||spec.role||kind==='g'){const pc=hbfToWorld(20,45),dl=Math.hypot(pc[0]-mx,pc[1]-my)||1,fp=((pc[0]-mx)*nx+(pc[1]-my)*ny)/dl;   // Wand zum Platz gewandt?
    const useSign=spec.sign!=null&&L>9&&fp>.2&&!info._signed;if(useSign)info._signed=1;
    const kk=shopFront(F,L,poly,z0,gh,cx,useSign?spec:null,bi,!!spec.shop);info.windows+=kk;
    if(spec.ent&&L>8&&(!info._ent||L>info._entL)){info._ent=1;info._entL=L;info._entF=F;info._entPoly=poly;}}
   else{const wz0=z0+gh*.3,wz1=wz0+Math.min(gh*.5,2.4);for(let j=0;j<nb;j++){const uc=(j+.5)*bw,u0=uc-.65,u1=uc+.65;if(!(poly2in(poly,u0,wz0)&&poly2in(poly,u1,wz1)))continue;
    if(kind==='g')winG(F,u0,u1,wz0,wz1,cx);else winS(F,u0,u1,wz0,wz1,cx,false);info.windows++;}}}
 }
 if(info._ent&&info._entF){const F=info._entF,uc=Math.max(...info._entPoly.map(p=>p[0]))*.5;canopy(F,uc,Math.min(...info._entPoly.map(p=>p[1]))+3.9,7.5,3.0,cx);info.canopy=1;}
 delete info._signed;delete info._ent;delete info._entL;delete info._entF;delete info._entPoly;
 /* çatı */
 const rc=ROOFC[CHUNK]&&ROOFC[CHUNK].colors&&(ROOFC[CHUNK].colors[bi]||ROOFC[CHUNK].shaded_only&&ROOFC[CHUNK].shaded_only[bi]);
 let rcol=rc&&rc.length>=3?(Math.max(rc[0],rc[1],rc[2])>1.5?[rc[0]/255,rc[1]/255,rc[2]/255]:rc):null;
 if(rcol&&rcol[1]>rcol[0]+.05&&rcol[1]>rcol[2]+.03)rcol=null;   // Vegetation/Fehlmessung im DOP20 → Standardfarbe
 let plat=0;
 for(const f of b.r){
  const pts=[];for(let k=0;k<f.length;k+=3)pts.push(new THREE.Vector3(f[k],f[k+1],f[k+2]+zo));
  const {n,tris}=triangulate(pts);const nn=n.clone();if(nn.z<0)nn.negate();const pitch=Math.acos(Math.min(1,nn.z))*180/PI,isFlat=pitch<9;
  const Ac=isFlat?A.roofF:A.roofP;let hx=-nn.y,hy=nn.x;const hl=Math.hypot(hx,hy)||1;hx/=hl;hy/=hl;
  let dX=-nn.x*nn.z,dY=-nn.y*nn.z,dZ=1-nn.z*nn.z;const dl=Math.hypot(dX,dY,dZ)||1;dX/=dl;dY/=dl;dZ/=dl;
  Ac.fr=isFlat?{h:[1,0,0],d:[0,1,0]}:{h:[hx,hy,0],d:[dX,dY,dZ]};
  const base=rcol||(isFlat?[.5,.49,.47]:[.42,.3,.26]);const v=.92+.16*rnd(bi*3.7+pts[0].x*.31+pts[0].y*.17);const cc=isFlat?[Math.min(.7,base[0]*1.1),Math.min(.7,base[1]*1.1),Math.min(.7,base[2]*1.1)].map(x=>x*v):mul(base,v*1.25);
  for(const t of tris){const q=t.map(i=>[pts[i].x,pts[i].y,pts[i].z]);const ux=q[1][0]-q[0][0],uy=q[1][1]-q[0][1],vx=q[2][0]-q[0][0],vy=q[2][1]-q[0][1];if(ux*vy-uy*vx>=0)Ac.tri(q[0],q[1],q[2],cc);else Ac.tri(q[0],q[2],q[1],cc);}
  Ac.fr=null;
  // düz çatı: teknik yapılar (Annahme), yalnız footprint içinde
  if(isFlat&&plat<3){let xs=0,ys=0,zz=0;for(const p of pts){xs+=p.x;ys+=p.y;zz=Math.max(zz,p.z);}xs/=pts.length;ys/=pts.length;
   let ar=0;for(let i=0;i<pts.length;i++){const a=pts[i],c2=pts[(i+1)%pts.length];ar+=a.x*c2.y-c2.x*a.y;}ar=Math.abs(ar/2);
   if(ar>60){const cnt=Math.min(3-plat,1+Math.floor(ar/250));for(let q=0;q<cnt;q++){const px=xs+(rnd(bi*5+q*2.1)-.5)*Math.sqrt(ar)*.35,py=ys+(rnd(bi*7+q*3.3)-.5)*Math.sqrt(ar)*.35;
     const hlx=1.2+rnd(bi+q)*1.6,hly=.9+rnd(bi*2+q)*1.2,yaw=Math.atan2(ny0(b),nx0(b));
     const ok=[[-1,-1],[1,-1],[1,1],[-1,1]].every(s=>pipR(pts.map(p=>[p.x,p.y]).flat(),px+Math.cos(yaw)*s[0]*hlx-Math.sin(yaw)*s[1]*hly,py+Math.sin(yaw)*s[0]*hlx+Math.cos(yaw)*s[1]*hly));
     if(ok){obox(A.plain,px,py,hlx,hly,zz,zz+1.3+rnd(bi*3+q)*1.6,yaw,[.66,.67,.68],{top:[.74,.75,.76]});plat++;}}}}
 }
 HBFU.built.push(info);}
function top0(pts){let m=-1e9;for(const p of pts)m=Math.max(m,p.z);return m;}
function nx0(b){const f=b.fp&&b.fp[0];return f&&f.length>=4?(f[2]-f[0]):1;}function ny0(b){const f=b.fp&&b.fp[0];return f&&f.length>=4?(f[3]-f[1]):0;}

/* ---------- 7) Sokak mobilyası (hepsi ANNAHME-Lage; yerel Hbf-Rahmen: u = Bonatzbau-Front, w = nach außen) ---------- */
const FURN_DONE=[];
function placeLocal(u,w){const p=hbfToWorld(u,w);return [p[0],p[1],hAt(p[0],p[1])];}
const FY=(()=>{const f=HBF_FRAME;return f.ang;})();    // u-Achse yaw (Harita xy)
const STEEL=[.45,.47,.5],DKS=[.16,.17,.19],WHT=[.9,.9,.88];
function signPlate(cx,cy,z,wd,ht,yaw,k,both){const ca=Math.cos(yaw),sa=Math.sin(yaw),nx=-sa,ny=ca;const hw=wd/2;
 const a=[cx-ca*hw,cy-sa*hw,z],b=[cx+ca*hw,cy+sa*hw,z],c=[b[0],b[1],z+ht],d=[a[0],a[1],z+ht],o=.03;
 const sh=(p,s)=>[p[0]+nx*o*s,p[1]+ny*o*s,p[2]];
 A.sign.quad(sh(b,1),sh(a,1),sh(d,1),sh(c,1),[1,1,1],[nx,ny,0],sgUV(k));if(both)A.sign.quad(sh(a,-1),sh(b,-1),sh(c,-1),sh(d,-1),[1,1,1],[-nx,-ny,0],sgUV(k));}
function pole(x,y,z0,h,t,col){bar(A.plain,[x,y,z0],[x,y,z0+h],t,col);}
// Meydan feneri (118/1008): ince gri direk, tepede basık "mantar" disk. Boyut fotoğraftan tahmin (Annahme). yaw kullanılmaz.
function streetLamp(x,y,yaw,h){const z=hAt(x,y),H=h+2,R=.95,N=12,G1=[.52,.54,.56],G2=[.66,.68,.70];
 pole(x,y,z,H,.09,G1);
 const P=(k,r,dz)=>{const a=k/N*Math.PI*2;return [x+Math.cos(a)*r,y+Math.sin(a)*r,z+H+dz];};
 for(let k=0;k<N;k++){const a=(k+.5)/N*Math.PI*2,o=[Math.cos(a),Math.sin(a),0];
  A.plain.quad(P(k,R,0),P(k+1,R,0),P(k+1,R,.28),P(k,R,.28),G1,o);
  A.plain.quad(P(k,R,.28),P(k+1,R,.28),P(k+1,.3,.5),P(k,.3,.5),G2,[o[0],o[1],2]);
  A.plain.quad(P(k,.3,.5),P(k+1,.3,.5),P(k+1,.001,.52),P(k,.001,.52),G2,[0,0,1]);
  A.plain.quad(P(k,.1,0),P(k+1,.1,0),P(k+1,R,0),P(k,R,0),G1,[0,0,-1]);
  A.lamp.quad(P(k,.25,-.02),P(k+1,.25,-.02),P(k+1,.7,-.02),P(k,.7,-.02),[1,.95,.82],[0,0,-1]);}
 if(typeof STREET_LIGHTS!=='undefined')STREET_LIGHTS.push({x,y,z:z+H-.1,type:'led',i:.8});}
function busShelter(u,w,len,yaw){ // Haltestellen-Unterstand: Stahlrahmen, Glas-Rückwand, Dachplatte, Bank, Haltestellenmast (Nur Mast+Tafel, kein Logo)
 const p=placeLocal(u,w),ca=Math.cos(yaw),sa=Math.sin(yaw),nx=-sa,ny=ca,z=p[2],hl=len/2;
 const P=(a,b,zz)=>[p[0]+ca*a+nx*b,p[1]+sa*a+ny*b,zz];
 for(const s of [-1,1]){bar(A.plain,P(s*hl,.0,z),P(s*hl,.0,z+2.6),.05,STEEL);bar(A.plain,P(s*hl,1.4,z),P(s*hl,1.4,z+2.4),.05,STEEL);}
 A.plain.quad(P(-hl-.2,-.2,z+2.65),P(hl+.2,-.2,z+2.65),P(hl+.2,1.7,z+2.45),P(-hl-.2,1.7,z+2.45),[.55,.58,.6],[0,0,1]);
 A.plain.quad(P(hl+.2,-.2,z+2.65),P(-hl-.2,-.2,z+2.65),P(-hl-.2,1.7,z+2.45),P(hl+.2,1.7,z+2.45),[.35,.37,.4],[0,0,-1]);
 A.glass.cid=++WID;const gcl=[.2,.27,.3];A.glass.quad(P(-hl,.0,z+.35),P(hl,.0,z+.35),P(hl,.0,z+2.3),P(-hl,.0,z+2.3),[mul(gcl,.8),mul(gcl,.8),mul(gcl,1.8),mul(gcl,1.8)],[-nx,-ny,0],[[0,0],[1,0],[1,1],[0,1]]);
 for(let i=-1;i<=1;i++)bar(A.plain,P(i*hl*.5,0,z+.35),P(i*hl*.5,0,z+2.3),.025,STEEL);
 obox(A.plain,p[0]+nx*.5+ca*0,p[1]+ny*.5,hl*.7,.22,z+.42,z+.5,yaw,[.5,.36,.22]);                       // Sitzbank
 const m=P(hl+.9,.7,z);pole(m[0],m[1],z,2.9,.035,STEEL);signPlate(m[0],m[1],z+2.35,.5,.5,yaw+PI/2*0,13,true);}
function taxiStand(u,w){const p=placeLocal(u,w),z=p[2];pole(p[0],p[1],z,2.6,.04,STEEL);signPlate(p[0],p[1],z+2.0,.9,.28,FY+PI/2,12,true);
 // Randstein-Geländer (niedrig) entlang des Standplatzes
 for(let i=0;i<4;i++){const q=placeLocal(u-3+i*2.2,w+.5);bar(A.plain,[q[0],q[1],q[2]],[q[0],q[1],q[2]+.85],.03,DKS);if(i)bar(A.plain,[...placeLocal(u-3+(i-1)*2.2,w+.5).slice(0,2),placeLocal(u-3+(i-1)*2.2,w+.5)[2]+.8],[q[0],q[1],q[2]+.8],.025,DKS);}}
function barrier(u,w,yaw){const p=placeLocal(u,w),ca=Math.cos(yaw),sa=Math.sin(yaw),z=p[2];
 bar(A.plain,[p[0]-ca*1.0,p[1]-sa*1.0,z],[p[0]-ca*1.0,p[1]-sa*1.0,z+1.05],.03,STEEL);bar(A.plain,[p[0]+ca*1.0,p[1]+sa*1.0,z],[p[0]+ca*1.0,p[1]+sa*1.0,z+1.05],.03,STEEL);
 for(const zz of [.35,.75]){for(let k=0;k<5;k++){const a=-1+k*.4;A.plain.quad([p[0]+ca*a,p[1]+sa*a,z+zz],[p[0]+ca*(a+.2),p[1]+sa*(a+.2),z+zz],[p[0]+ca*(a+.2),p[1]+sa*(a+.2),z+zz+.2],[p[0]+ca*a,p[1]+sa*a,z+zz+.2],k%2?[.88,.88,.86]:[.8,.15,.12],[-sa,ca,0]);
   A.plain.quad([p[0]+ca*(a+.2),p[1]+sa*(a+.2),z+zz],[p[0]+ca*a,p[1]+sa*a,z+zz],[p[0]+ca*a,p[1]+sa*a,z+zz+.2],[p[0]+ca*(a+.2),p[1]+sa*(a+.2),z+zz+.2],k%2?[.88,.88,.86]:[.8,.15,.12],[sa,-ca,0]);}}}
function stanchions(u0,u1,w,n){ // Gurtabsperrpfosten (Warteschlange) am Haupteingang
 let prev=null;for(let i=0;i<=n;i++){const u=u0+(u1-u0)*i/n,p=placeLocal(u,w);const z=p[2]+.02;
  bar(A.plain,[p[0],p[1],z],[p[0],p[1],z+.95],.035,STEEL);box(A.plain,p[0]-.17,p[0]+.17,p[1]-.17,p[1]+.17,z,z+.04,DKS);
  if(prev)A.plain.quad([prev[0],prev[1],prev[2]+.78],[p[0],p[1],z+.78],[p[0],p[1],z+.88],[prev[0],prev[1],prev[2]+.88],[.15,.2,.35],[-(p[1]-prev[1]),p[0]-prev[0],0]),
   A.plain.quad([p[0],p[1],z+.78],[prev[0],prev[1],prev[2]+.78],[prev[0],prev[1],prev[2]+.88],[p[0],p[1],z+.88],[.15,.2,.35],[p[1]-prev[1],-(p[0]-prev[0]),0]);
  prev=[p[0],p[1],z];}}
function tree(x,y,h,R,seed){const z=hAt(x,y);bar(A.tree,[x,y,z],[x,y,z+h*.55],.13,[.28,.22,.17]);
 const gc=[[.29,.4,.2],[.33,.43,.21],[.26,.37,.2],[.36,.42,.22]][Math.floor(rnd(seed)*4)];blob(A.tree,x,y,z+h*.78,R,gc,seed);blob(A.tree,x+R*.5,y+R*.25,z+h*.62,R*.7,mul(gc,.92),seed+1);blob(A.tree,x-R*.4,y-R*.3,z+h*.92,R*.65,mul(gc,1.05),seed+2);}
function furniture(){
 // Taxistand (Direkt vor dem Bonatzbau, Warteschlange der Taxis = src/world/hbf_leben.js)
 taxiStand(4,15.5);taxiStand(-12,15.5);
 // Bushaltestelle (hbf_leben: S_BUS ≈ u 62, w 11): drei Unterstände + Masten (ANNAHME)
 busShelter(58,17.5,5.2,FY);busShelter(66,17.5,5.2,FY);busShelter(-42,17.5,5.2,FY);
 // Warteschlange Haupteingang: zwei Pfostenreihen + Schilder (nur Text, kein Logo)
 stanchions(14.5,24.5,17.3,5);stanchions(14.5,24.5,20.3,5);
 {const p=placeLocal(14.2,18.8);pole(p[0],p[1],p[2],2.5,.035,STEEL);signPlate(p[0],p[1],p[2]+1.85,1.3,.33,FY+PI/2,14,true);}
 {const p=placeLocal(25.2,18.8);pole(p[0],p[1],p[2],2.5,.035,STEEL);signPlate(p[0],p[1],p[2]+1.85,1.3,.33,FY+PI/2,15,true);}
 {const p=placeLocal(33,17.5);pole(p[0],p[1],p[2],2.6,.04,STEEL);signPlate(p[0],p[1],p[2]+2.0,1.3,.33,FY+PI/2,17,true);}
 // gesperrter Mittelabgang zur Klett-Passage (bis voraussichtlich Ende 2027): Absperrgitter + Schild (ANNAHME Lage: zwischen Süd- und Nord-Glasdach)
 for(let k=0;k<3;k++)barrier(-12+k*2.1,11.5,FY);
 {const p=placeLocal(-9,11.9);pole(p[0],p[1],p[2],2.2,.035,STEEL);signPlate(p[0],p[1],p[2]+1.45,1.3,.33,FY+PI/2,18,true);}
 // Umleitung / Information
 {const p=placeLocal(40,15);pole(p[0],p[1],p[2],2.3,.035,STEEL);signPlate(p[0],p[1],p[2]+1.6,1.3,.33,FY+PI/2,19,true);}
 {const p=placeLocal(-58,14);pole(p[0],p[1],p[2],2.3,.035,STEEL);signPlate(p[0],p[1],p[2]+1.6,1.3,.33,FY+PI/2,17,true);}
 // Straßenbeleuchtung (Peitschenmasten) entlang der Platzkante
 {let i=0;for(const [u,w,s] of [[-80,17],[-60,17],[-30,19],[0,17],[30,17],[60,19],[-95,45],[-60,60],[-20,66],[20,62],[60,58]]){const p=hbfToWorld(u,w);streetLamp(p[0],p[1],FY+(i++%2?PI/2:-PI/2)+PI*(w>40?1:0),7.5);void s;}
  if(typeof NIGHT!=='undefined'&&NIGHT.rebuildLights)try{NIGHT.rebuildLights();}catch(e){}}
 // Bäume: Straßenbäume an Lautenschlager-/Friedrichstraße (nur wo kein erkanntes Baum-Objekt steht, s. checkTrees)
 let ts=1;for(const [x,y,h,R] of TREE_SPOTS){if(!treeFree(x,y))continue;tree(x,y,h,R,ts++);}
}
const TREE_SPOTS=[[-96,568,7,2.3],[-96,548,7.5,2.4],[-86,528,7,2.2],[-60,540,6.5,2.2],[-150,600,8,2.6],[-150,585,7.5,2.5],[-168,610,7,2.4],[-205,590,7,2.2],[40,538,7,2.3],[46,520,7.5,2.5],[70,505,7,2.3]];
let TREEHITS=null;
function treeFree(x,y){ // verfügbare Baum-Instanzen (C.tl) prüfen; gebäudeinnen und tiefer als nötig nie
 const C=EXT_WORLD.chunks.get(CHUNK);if(C&&C.tl)for(const t of C.tl)if(Math.hypot(t[0]-x,t[1]-y)<4)return false;
 if(typeof extInBld==='function'&&extInBld(x,y))return false;return true;}

/* ---------- 8) LoD2 gizleme (hbf.js hideIn ile aynı sayım yöntemi) ---------- */
const cntT=(f,zo)=>{const pts=[];for(let k=0;k<f.length;k+=3)pts.push(new THREE.Vector3(f[k],f[k+1],f[k+2]+zo));return triangulate(pts).tris.length*3;};
const PROXY={};
function makeProxy(C,idx){const P=[];for(const bi of idx){const b=C.d.buildings[bi];for(const list of [b.w,b.r])for(const f of list){const pts=[];for(let k=0;k<f.length;k+=3)pts.push(new THREE.Vector3(f[k],f[k+1],f[k+2]+b.z));
  const {tris}=triangulate(pts);for(const t of tris)for(const i of t)P.push(pts[i].x,pts[i].z,-pts[i].y);}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.computeBoundingSphere();
 const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));m.updateMatrixWorld(true);m.matrixAutoUpdate=false;return m;}
function hideIn(C,idx){
 const L=C.d.buildings,set=new Set(idx),wp=C.wm.geometry.attributes.position,rp=C.rm.geometry.attributes.position;let wi=0,ri=0;const wr=[],rr=[];
 try{for(let bi=0;bi<L.length;bi++){const b=L[bi],h=set.has(bi);for(const f of b.w){const n=cntT(f,b.z);if(h)wr.push([wi,n]);wi+=n;}for(const f of b.r){const n=cntT(f,b.z);if(h)rr.push([ri,n]);ri+=n;}}}catch(e){wi=-1;}
 const collapse=(attr,list)=>{const a=attr.array;for(const [s,n] of list)for(let i=s+1;i<s+n;i++){a[i*3]=a[s*3];a[i*3+1]=a[s*3+1];a[i*3+2]=a[s*3+2];}attr.needsUpdate=true;};
 if(wi===wp.count&&ri===rp.count){collapse(wp,wr);collapse(rp,rr);}
 else{console.warn('hbf_umgebung: LoD2 üçgen sayımı tutmadı → uzamsal gizleme');
  const fps=idx.map(i=>L[i].fp).flat();
  const near=(x,y)=>{for(const f of fps){if(pipR(f,x,y))return true;for(let i=0,j=f.length-2;i<f.length;j=i,i+=2){const ax=f[j],ay=f[j+1],bx=f[i],by=f[i+1],dx=bx-ax,dy=by-ay,t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1)));if(Math.hypot(ax+dx*t-x,ay+dy*t-y)<.8)return true;}}return false;};
  for(const attr of [wp,rp]){const a=attr.array;for(let t=0;t<attr.count;t+=3){const cx=(a[t*3]+a[t*3+3]+a[t*3+6])/3,cy=-(a[t*3+2]+a[t*3+5]+a[t*3+8])/3;
   if(near(cx,cy))for(let k=1;k<3;k++){a[(t+k)*3]=a[t*3];a[(t+k)*3+1]=a[t*3+1];a[(t+k)*3+2]=a[t*3+2];}}attr.needsUpdate=true;}}
 C.wm.userData.hbfuHid=C.rm.userData.hbfuHid=true;
 if(!PROXY[C.id]){try{PROXY[C.id]=makeProxy(C,idx);}catch(e){console.warn('hbf_umgebung proxy',e);}}}
function findIdx(C){const L=C.d.buildings,idx=[],used=new Set();
 for(const s of SPEC){let best=-1,bd=1e9;for(let i=0;i<L.length;i++){const b=L[i];if(b.n!==s.n||used.has(i))continue;const f=b.fp&&b.fp[0];if(!f)continue;let sx=0,sy=0,n=0;for(const q of b.fp)for(let k=0;k<q.length;k+=2){sx+=q[k];sy+=q[k+1];n++;}
   const d=Math.hypot(sx/n-s.x,sy/n-s.y);if(d<bd){bd=d;best=i;}}
  if(best>=0&&bd<12){idx.push(best);used.add(best);s._i=best;}else s._i=-1;}
 return idx;}

/* ---------- 9) Orkestrasyon ---------- */
let gen=null,built=false,IDX=null,mats=null,startT=0;
function makeMats(){
 const std=(tex,rough,ds)=>new THREE.MeshStandardMaterial({vertexColors:true,map:tex,roughness:rough,metalness:0,side:ds?THREE.DoubleSide:THREE.FrontSide});
 const m={plaster:std(TX.plaster,.93),roofP:std(TX.tile,.85,1),roofF:std(TX.gravel,.95,1),
  glass:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.12,metalness:.4}),shop:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.14,metalness:.3}),
  sign:new THREE.MeshStandardMaterial({vertexColors:true,map:TXS,roughness:.5,emissive:0x000000}),plain:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.7,metalness:.15}),
  lamp:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.5,emissive:0x000000}),tree:new THREE.MeshLambertMaterial({vertexColors:true}),
  awn:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.9,side:THREE.DoubleSide})};
 m.sign.emissiveMap=TXS;
 if(typeof NIGHT!=='undefined'){try{NIGHT.windowGlow(m.glass,{idAttr:'aWid',frac:.4,warm:true});NIGHT.windowGlow(m.shop,{idAttr:'aWid',frac:.8,warm:true});
  for(const k of ['glass','shop']){const pv=m[k].onBeforeCompile,pk=m[k].customProgramCacheKey.bind(m[k]);   // varying-ID Interpolationsrauschen vermeiden (Hash empfindlich) → runden
   m[k].onBeforeCompile=function(sh,r){pv.call(this,sh,r);sh.fragmentShader=sh.fragmentShader.replace('vec3(vWgId,7.0,3.0)','vec3(floor(vWgId+0.5),7.0,3.0)');};m[k].customProgramCacheKey=()=>pk()+'|wgr';m[k].needsUpdate=true;}
  NIGHT.emissiveAtNight(m.sign,0xffffff,.7,'night');NIGHT.emissiveAtNight(m.lamp,0xfff0cc,1.0,'lamps');}catch(e){console.warn('hbfu nacht',e);}
  for(const k in m){try{if(NIGHT.patchMat)NIGHT.patchMat(m[k]);}catch(e){}}}
 return m;}
function* job(C){
 A=mkAcc();IDX=findIdx(C);const L=C.d.buildings;
 for(const b of L){if(b.fp&&b.fp.length)BIGSOLID.push({fp:b.fp,bb:bbOf(b.fp),b});}
 yield;
 for(const s of SPEC){if(s._i<0){console.warn('hbf_umgebung: bina bulunamadı',s.n);continue;}
  const b=L[s._i],self=BIGSOLID.find(q=>q.b===b);
  try{buildOne(b,s._i,s,self);}catch(e){console.warn('hbf_umgebung bina hatası',s.n,e);}
  yield;}
 try{furniture();}catch(e){console.warn('hbf_umgebung mobilya hatası',e);}
 yield;
 mats=makeMats();const ms=HBFU.meshes;
 ms.plaster=A.plaster.mesh(mats.plaster,true,true);ms.roofP=A.roofP.mesh(mats.roofP,true,true);ms.roofF=A.roofF.mesh(mats.roofF,true,true);
 ms.glass=A.glass.mesh(mats.glass,false,true);ms.shop=A.shop.mesh(mats.shop,false,true);ms.sign=A.sign.mesh(mats.sign,false,true);
 ms.plain=A.plain.mesh(mats.plain,true,true);ms.lamp=A.lamp.mesh(mats.lamp,false,false);ms.tree=A.tree.mesh(mats.tree,true,true);ms.awn=A.awn.mesh(mats.awn,false,true);
 for(const k in A)HBFU.stats[k]=Math.round(A[k].count());
 A=null;built=true;HBFU.ready=true;HBFU.ms=Math.round(performance.now()-startT);
 console.log('hbf_umgebung: '+HBFU.built.length+' bina, '+Math.round(HBFU.tris)+' üçgen, '+Object.values(ms).filter(Boolean).length+' mesh, '+HBFU.ms+' ms');}
const NEEDC=['3_2'];
let acc=0;
const _upd=EXT_WORLD.update;
EXT_WORLD.update=function(dt){_upd.apply(this,arguments);
 if(!window.__settings||!__settings.ext||!roofReady)return;
 const C=EXT_WORLD.chunks.get(CHUNK);
 if(!C)return;
 if(!built){
  if(!gen){if(C.d&&C.h&&C.wm&&C.has&&C.has.bld&&P&&Math.hypot(P.x+60,P.y-570)<1400&&TEL.izin('Hbf çevresi',330,-60,570)){startT=performance.now();gen=job(C);}}
  if(gen){const t0=performance.now();let r;do{r=gen.next();}while(!r.done&&performance.now()-t0<6);if(r.done)gen=null;}}
 acc+=dt||.016;
 if(built&&acc>.2){acc=0;if(C.wm&&C.rm&&C.d&&C.has&&C.has.bld&&!C.wm.userData.hbfuHid){try{const idx=findIdx(C);hideIn(C,idx);for(const i of idx)if(!HBFU.hidden.some(h=>h.index===i))HBFU.hidden.push({chunk:C.id,index:i,name:C.d.buildings[i].n});}catch(e){console.warn('hbf_umgebung gizleme',e);C.wm.userData.hbfuHid=C.rm.userData.hbfuHid=true;}}}};
const _rm=EXT_WORLD.rayMeshes;
EXT_WORLD.rayMeshes=function(x,y,rad){const out=_rm.apply(this,arguments);if(Math.hypot(x+60,y-570)<rad+250)for(const id in PROXY)if(PROXY[id])out.push(PROXY[id]);return out;};
HBFU.rebuildHide=()=>{const C=EXT_WORLD.chunks.get(CHUNK);if(C&&C.wm)C.wm.userData.hbfuHid=false;};
void NEEDC;void FURN_DONE;void TREEHITS;
})();
