/* Stuttgart Hauptbahnhof (Aralık 2026 hâli) — dış model (landmark ajanı)
 ---------------------------------------------------------------------------------------------------
 KAYNAKLAR (doğrulanmış):
  - Plan + yükseklik: LoD2 (data/ext/chunk_3_2.js bina 11/39/43, chunk_4_2.js bina 2 = Turm h=56,0 m) → roof/footprint poligonları uw-çerçevesine
    çevrilip ölçüldü. Çerçeve: orijin (58.9, 597.2), u ekseni = Bonatzbau ön cephe yönü (ESE), w = dışa (Arnulf-Klett-Platz, GB).
  - Gleis-/Bahnsteighalle (16 Gleis, 8 Hallenschiffe à 20 m, u −118…42, w −168…−312), Trog + 27 Lichtauge konumları: DOP20 (assets/aerial/ext/tile_3_2/4_2/3_1/4_1.jpg)
    üzerinden ölçüldü (Hough-daire tespiti + elle kontrol). Trog dikdörtgeni ekseni −29,5°, 446,7 × 80,6 m (docs/hbf-fakten.md), konum Lichtaugen'e göre.
  - Zemin: hAt(). DGM1 Trog çukurunu (−8…−11 m, eski kazı hâli) gösteriyor; DOP20'de ise kapalı tavan (Decke) + kubbeler var → tavan sabit −4,3 m'de modellendi.
  - v3 (Aralık 2026): dış görünüş Eren'in foto referansına göre (docs/hbf-foto-referans.md; 118, 1008, 113, 66, 655, 656, 1016, 1006).
    Taş dokusu canvas (drawAshlar: sıra ~0,55 m, blok 1,1–2,2 m, ince derz, gri-bej). Küp = LoD2 öne çıkan gövde u 7,4…31,9 × w ≤11,6, üst 22,5.
    S21 giriş kabuğunun yeri DOP20'den (tile_3_2_hi) ölçüldü: ağız hattı ~u 43…75 / w −60, uç w −77.
 ANNAHME (fotoğraftan tahmin ya da veri yok):
  - Kemer: genişlik 12 m, tepe ZB+22,5; kama taşı ve kilit taşı kabartmasının ölçüleri; dikme/saçak/kapı ölçüleri.
  - Küp omuzları (u 0…7,4 ve 31,9…39,4) üstü ZB+18,5: 118/1008'de küpten belirgin alçak; LoD2 çatısı burada 22,3 (bilerek sapma).
  - Doğu kanat (u 39,4…53) üstü ZB+19; pencere ritmi (1008'den göz kararı).
  - Kolonad aks 4,3 m, derinlik 4 m, çelik destekler; batı küpü kemeri 8,8 m, tonoz derinliği ~10 m.
  - Turm pencere/balkon/saat kotları 113+118+1016'dan oranla; 4 yüzde saat; arka yüzler fotoğrafsız.
  - S21 kabuğunun tam biçimi ve yüksekliği (9,5 m), iskele yerleri.
  - Kopfbahnhof: hol yok; her peronda kendi saçağı (yeşil çelik, cam perde; uç bölüm açık gri). Saçak kesiti, kolon aralığı, mobilya/kabin yerleri, LCD metni Annahme.
  - L-bloğu (Südflügel) düz çatı 9,6 m; LoD2 eğik çatı poligonları (11,5…25,7) düz çatıya sadeleştirildi.
  - Bauzaun hatları, vinç konumları (şantiye tarafı), konteynerler.
  - Bahnsteig kotu +1,7 m (DGM1 platosu), ray üstü +0,95; baş duvarı ile Trog arasında dolgu/istinat duvarı.
  - Klett-Passage cam saçak girişleri DOP20'den konumlandı, merdiven yönleri Annahme.
  - Zahlen unbekannt: Schalterhalle-Innenraum, Querbahnsteig, Gleisvorfeld-Stand (gösterilmedi).
 YOK (bilerek): DB/Mercedes/SSB/ZÜBLIN logoları ve afişler; cephede yazı yok.
 YÖNTEM: ext chunk (ext_world.js) LoD2 duvar/çatı üçgenleri bu 4 bina için sıfır alana indirilir (chunk her yeniden yüklendiğinde tekrar),
  oyuncu çarpışması (extInBld) LoD2 footprint'inde kalır, kamera çarpışması için görünmez vekil mesh EXT_WORLD.rayMeshes'e eklenir.
 PERFORMANS: tek seferde (kare başına bir adım) kurulur; ≤14 draw call (4 InstancedMesh dahil); ≤130k üçgen (HBF.tris).
 Dışa açılan: HBF_ENTRANCES (aşağıda), HBF (debug/yardımcılar).
===================================================================================================== */

/* ---- çerçeve: yerel (u,w) ↔ harita (x,y) ---- */
const HBF_FRAME=(()=>{const L=Math.hypot(0.8573,-0.5149),ux=0.8573/L,uy=-0.5149/L;
 return {ox:58.9,oy:597.2,ux,uy,nx:uy,ny:-ux,ang:Math.atan2(uy,ux)};})();   // w ekseni (nx,ny): ön cepheden dışa (GB)
const hbfToWorld=(u,w)=>[HBF_FRAME.ox+HBF_FRAME.ux*u+HBF_FRAME.nx*w,HBF_FRAME.oy+HBF_FRAME.uy*u+HBF_FRAME.ny*w];
const hbfToLocal=(x,y)=>{const dx=x-HBF_FRAME.ox,dy=y-HBF_FRAME.oy;return [dx*HBF_FRAME.ux+dy*HBF_FRAME.uy,dx*HBF_FRAME.nx+dy*HBF_FRAME.ny];};

/* ---- Girişler (oynanis/yer altı ajanı kullanır; UBAHN_OPENINGS tarzı) ----
 id, x,y = harita m; heading = rad (harita xy'de atan2(dy,dx)): merdivenin/rampanın İNİŞ yönü (yüzeyden içeri);
 kind: 'treppe' (Klett-Passage'a cam saçaklı merdiven) | 'halle' (Bonatzbau Schalterhalle seviye giriş) | 'steg' (Gleis'e yürüyüş köprüsü başı) | 'bahnsteig'
 l,w = ağız boyutu (m), level = hedef seviye (−1 Klett-Passage, 0 zemin, +1 Gleisebene)
 DOP20'den (assets/aerial/ext) ölçülen konumlar; merdiven yönü ve ağız boyutu ANNAHME. */
const HBF_ENTRANCES=(()=>{const P=(u,w)=>hbfToWorld(u,w),hd=(du,dw)=>{const f=HBF_FRAME;return Math.atan2(f.uy*du+f.ny*dw,f.ux*du+f.nx*dw);};
 const mk=(id,u,w,hu,hw,kind,l,wd,level,name)=>{const p=P(u,w);return {id,x:+p[0].toFixed(1),y:+p[1].toFixed(1),heading:+hd(hu,hw).toFixed(3),kind,l,w:wd,level,name};};
 return [
  mk('klett-sued',-32,57,0,-1,'treppe',18,7,-1,'Klett-Passage Süd (Glasdach vor dem Bahnhof)'),
  mk('klett-nord',-52,18,0,1,'treppe',6,22,-1,'Klett-Passage Nord (Glasdach am Bonatzbau)'),
  mk('klett-ost',49,50,0,-1,'treppe',9,6,-1,'Klett-Passage Ost (Eckzugang)'),
  mk('halle-haupt',22,12.1,0,-1,'halle',11,2.6,0,'Große Schalterhalle (Haupteingang, Bonatzbau)'),
  mk('prov-eingang',-51,9,0,-1,'halle',10,6,0,'Provisorischer Eingang (Sanierung)'),
  mk('steg-gleis',62,2,0.55,-1,'steg',5,5,1,'Fußgängersteg zu den Gleisen (Baustelle)')
 ];})();
const HBF={ready:false,tris:0,ms:0,steps:[],frame:HBF_FRAME,toWorld:hbfToWorld,toLocal:hbfToLocal,entrances:HBF_ENTRANCES,
 fences:[],           // Bauzaun polylines [{id,pts:[[x,y]..],h}] — çarpışma için oynanis kullanabilir (şu an yalnız görsel)
 trog:null,           // {cx,cy,ang,len,wid,deckZ} Stuttgart-21 Trog (tavan) dikdörtgeni
 lichtaugen:[],       // [{x,y,r,flat}]
 hidden:[],           // gizlenen LoD2 binaları [{chunk,index,name}]
 meshes:{},stats:{}};

(function(){
'use strict';
if(typeof THREE==='undefined'||typeof scene==='undefined'||typeof hAt!=='function'||typeof EXT_WORLD==='undefined'||!EXT_WORLD.on)return;
if(/[?&]nohbf/.test(location.search))return;
const PI=Math.PI,F=HBF_FRAME,{ux:UX,uy:UY,nx:NX,ny:NY}=F;
const fract=v=>v-Math.floor(v),rnd=i=>fract(Math.sin(i*12.9898+78.233)*43758.5453);
const hex=h=>{const v=parseInt(h.slice(1),16);return [(v>>16&255)/255,(v>>8&255)/255,(v&255)/255];};
const mul=(c,k)=>[c[0]*k,c[1]*k,c[2]*k];
const W3=(u,w,z)=>[F.ox+UX*u+NX*w,F.oy+UY*u+NY*w,z];
const LD=(du,dw,dz)=>[UX*du+NX*dw,UY*du+NY*dw,dz];
const G=(u,w)=>{const p=hbfToWorld(u,w);return hAt(p[0],p[1]);};
const ZB=-3.65;                         // LoD2 taban (b.z) — Bonatzbau Arnulf-Klett-Platz seviyesi

/* ---------- 1) Birleştirici (harita koordinatı: x,y,z=yukarı → Three (x,z,−y)) ---------- */
function Acc(wid){this.p=[];this.n=[];this.c=[];this.uv=[];this.wid=wid?[]:null;this.cid=0;}   // wid: pencere kimliği (gece ışığı: NIGHT.windowGlow idAttr)
Acc.prototype.tri=function(a,b,c,ca,cb,cc,uvs){
 const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
 let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const l=Math.hypot(nx,ny,nz);if(l<1e-10)return;nx/=l;ny/=l;nz/=l;
 const Pt=[a,b,c],C=[ca,cb||ca,cc||ca];
 let hx,hy,hz,dx,dy,dz;
 if(Math.abs(nz)<0.7){const q=Math.hypot(nx,ny)||1;hx=-ny/q;hy=nx/q;hz=0;dx=0;dy=0;dz=1;}else{hx=1;hy=0;hz=0;dx=0;dy=1;dz=0;}
 for(let k=0;k<3;k++){const p=Pt[k];this.p.push(p[0],p[2],-p[1]);this.n.push(nx,nz,-ny);this.c.push(C[k][0],C[k][1],C[k][2]);if(this.wid)this.wid.push(this.cid);
  if(uvs)this.uv.push(uvs[k][0],uvs[k][1]);else this.uv.push(p[0]*hx+p[1]*hy+p[2]*hz,p[0]*dx+p[1]*dy+p[2]*dz);}};
Acc.prototype.quad=function(a,b,c,d,cs,out,uv){const C=Array.isArray(cs[0])?cs:[cs,cs,cs,cs];
 const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
 const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
 if(out&&nx*out[0]+ny*out[1]+nz*out[2]<0){this.tri(a,c,b,C[0],C[2],C[1],uv&&[uv[0],uv[2],uv[1]]);this.tri(a,d,c,C[0],C[3],C[2],uv&&[uv[0],uv[3],uv[2]]);}
 else{this.tri(a,b,c,C[0],C[1],C[2],uv&&[uv[0],uv[1],uv[2]]);this.tri(a,c,d,C[0],C[2],C[3],uv&&[uv[0],uv[2],uv[3]]);}};
Acc.prototype.count=function(){return this.p.length/9;};
Acc.prototype.build=function(mat,cast,recv){if(!this.p.length)return null;
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));
 g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(this.uv,2));if(this.wid)g.setAttribute('aWid',new THREE.Float32BufferAttribute(this.wid,1));g.computeBoundingSphere();
 const m=new THREE.Mesh(g,mat);m.castShadow=!!cast;m.receiveShadow=!!recv;scene.add(m);HBF.tris+=this.count();return m;};
// yerel (u,w,z) sarmalayıcılar
const Q=(ac,a,b,c,d,col,out,uv)=>ac.quad(W3(a[0],a[1],a[2]),W3(b[0],b[1],b[2]),W3(c[0],c[1],c[2]),W3(d[0],d[1],d[2]),col,out&&LD(out[0],out[1],out[2]),uv);
const T3=(ac,a,b,c,col,out)=>{const A=W3(a[0],a[1],a[2]),B=W3(b[0],b[1],b[2]),C=W3(c[0],c[1],c[2]);
 const ux=B[0]-A[0],uy=B[1]-A[1],uz=B[2]-A[2],vx=C[0]-A[0],vy=C[1]-A[1],vz=C[2]-A[2];const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const o=LD(out[0],out[1],out[2]);
 if(nx*o[0]+ny*o[1]+nz*o[2]<0)ac.tri(A,C,B,col,col,col);else ac.tri(A,B,C,col,col,col);};
// eksen hizalı yerel kutu
function boxL(ac,u0,u1,w0,w1,z0,z1,col,o){o=o||{};
 Q(ac,[u0,w1,z0],[u1,w1,z0],[u1,w1,z1],[u0,w1,z1],col,[0,1,0]);
 if(!o.noBack)Q(ac,[u1,w0,z0],[u0,w0,z0],[u0,w0,z1],[u1,w0,z1],col,[0,-1,0]);
 if(!o.noL)Q(ac,[u0,w0,z0],[u0,w1,z0],[u0,w1,z1],[u0,w0,z1],col,[-1,0,0]);
 if(!o.noR)Q(ac,[u1,w1,z0],[u1,w0,z0],[u1,w0,z1],[u1,w1,z1],col,[1,0,0]);
 if(!o.noTop)Q(ac,[u0,w0,z1],[u0,w1,z1],[u1,w1,z1],[u1,w0,z1],o.top||col,[0,0,1]);
 if(o.bot)Q(ac,[u0,w1,z0],[u0,w0,z0],[u1,w0,z0],[u1,w1,z0],mul(col,.6),[0,0,-1]);}
// duvar boyunca kutu: a→b doğrultusu, o dış normal (yerel 2D), d0..d1 dışa ofset
function segBox(ac,a,b,o,d0,d1,z0,z1,col,opt){const L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.01)return;const du=(b[0]-a[0])/L,dw=(b[1]-a[1])/L;
 const p=(t,d)=>[a[0]+du*t+o[0]*d,a[1]+dw*t+o[1]*d];const A=p(0,d0),B=p(L,d0),C=p(L,d1),D=p(0,d1);opt=opt||{};
 Q(ac,[C[0],C[1],z0],[D[0],D[1],z0],[D[0],D[1],z1],[C[0],C[1],z1],col,[o[0],o[1],0]);
 if(!opt.noTop)Q(ac,[A[0],A[1],z1],[B[0],B[1],z1],[C[0],C[1],z1],[D[0],D[1],z1],opt.top||col,[0,0,1]);
 if(!opt.noBot)Q(ac,[A[0],A[1],z0],[D[0],D[1],z0],[C[0],C[1],z0],[B[0],B[1],z0],mul(col,.6),[0,0,-1]);
 if(!opt.noBack)Q(ac,[A[0],A[1],z0],[B[0],B[1],z0],[B[0],B[1],z1],[A[0],A[1],z1],col,[-o[0],-o[1],0]);
 if(!opt.noEnds){Q(ac,[A[0],A[1],z0],[A[0],A[1],z1],[D[0],D[1],z1],[D[0],D[1],z0],col,[-du,-dw,0]);Q(ac,[B[0],B[1],z0],[C[0],C[1],z0],[C[0],C[1],z1],[B[0],B[1],z1],col,[du,dw,0]);}}
// dünya koordinatında ince çubuk (dört yüzlü prizma, uç kapağı yok)
function bar(ac,p,q,t,col){const dx=q[0]-p[0],dy=q[1]-p[1],dz=q[2]-p[2],L=Math.hypot(dx,dy,dz);if(L<1e-4)return;const d=[dx/L,dy/L,dz/L];
 let e=Math.abs(d[2])>.9?[1,0,0]:[0,0,1];let e1=[d[1]*e[2]-d[2]*e[1],d[2]*e[0]-d[0]*e[2],d[0]*e[1]-d[1]*e[0]];const l1=Math.hypot(...e1);e1=e1.map(v=>v/l1*t);
 let e2=[d[1]*e1[2]-d[2]*e1[1],d[2]*e1[0]-d[0]*e1[2],d[0]*e1[1]-d[1]*e1[0]];const l2=Math.hypot(...e2);e2=e2.map(v=>v/l2*t);
 const c=(base,s1,s2)=>[base[0]+e1[0]*s1+e2[0]*s2,base[1]+e1[1]*s1+e2[1]*s2,base[2]+e1[2]*s1+e2[2]*s2];
 const k=[[1,1],[-1,1],[-1,-1],[1,-1]];
 for(let i=0;i<4;i++){const j=(i+1)%4;const a=c(p,k[i][0],k[i][1]),b=c(p,k[j][0],k[j][1]),cc=c(q,k[j][0],k[j][1]),dd=c(q,k[i][0],k[i][1]);
  const mid=[(k[i][0]+k[j][0])/2,(k[i][1]+k[j][1])/2];const out=[e1[0]*mid[0]+e2[0]*mid[1],e1[1]*mid[0]+e2[1]*mid[1],e1[2]*mid[0]+e2[2]*mid[1]];
  ac.quad(a,b,cc,dd,col,out);}}
const barL=(ac,p,q,t,col)=>bar(ac,W3(p[0],p[1],p[2]),W3(q[0],q[1],q[2]),t,col);
// yerel dikey prizma (dışbükey çokgen), yan yüzler merkezden dışa
function prismL(ac,pts,z0,z1,col,o){o=o||{};let cx=0,cw=0;for(const p of pts){cx+=p[0];cw+=p[1];}cx/=pts.length;cw/=pts.length;const n=pts.length;
 for(let i=0;i<n;i++){const a=pts[i],b=pts[(i+1)%n];const mx=(a[0]+b[0])/2-cx,mw=(a[1]+b[1])/2-cw;Q(ac,[a[0],a[1],z0],[b[0],b[1],z0],[b[0],b[1],z1],[a[0],a[1],z1],col,[mx,mw,0]);}
 if(!o.noTop)for(let i=1;i<n-1;i++)T3(ac,[pts[0][0],pts[0][1],z1],[pts[i][0],pts[i][1],z1],[pts[i+1][0],pts[i+1][1],z1],o.top||col,[0,0,1]);
 if(o.bot)for(let i=1;i<n-1;i++)T3(ac,[pts[0][0],pts[0][1],z0],[pts[i][0],pts[i][1],z0],[pts[i+1][0],pts[i+1][1],z0],mul(col,.6),[0,0,-1]);}
// dünya dönel gövde (profil [[r,z]…] alttan üste), merkez (x,y), seg kenar
function lathe(ac,cx,cy,prof,seg,col,cfn){for(let s=0;s<seg;s++){const a0=s/seg*PI*2,a1=(s+1)/seg*PI*2,c0=Math.cos(a0),s0=Math.sin(a0),c1=Math.cos(a1),s1=Math.sin(a1);
  for(let i=0;i<prof.length-1;i++){const [r0,z0]=prof[i],[r1,z1]=prof[i+1];const col2=cfn?cfn(i,s):col;
   const A=[cx+c0*r0,cy+s0*r0,z0],B=[cx+c1*r0,cy+s1*r0,z0],C=[cx+c1*r1,cy+s1*r1,z1],D=[cx+c0*r1,cy+s0*r1,z1];
   const am=(a0+a1)/2,dr=r1-r0,dz=z1-z0;const l=Math.hypot(dr,dz)||1;const out=[Math.cos(am)*dz/l,Math.sin(am)*dz/l,-dr/l];
   if(r0<1e-4){ac.tri(A,C,D,col2,col2,col2);const nn=out;void nn;}else ac.quad(A,B,C,D,col2,out);}}}

/* ---------- 2) Dokular ---------- */
function ctex(w,h,draw,rep,srgb){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);
 t.wrapS=t.wrapT=THREE.RepeatWrapping;if(srgb!==false)t.encoding=THREE.sRGBEncoding;t.anisotropy=4;if(rep)t.repeat.set(rep[0],rep[1]);return t;}
const TXC=ctex(256,256,(g,w,h)=>{ // Sichtbeton: Brettschalung + gözenek
 g.fillStyle='#8f8d88';g.fillRect(0,0,w,h);
 for(let r=0;r<8;r++){const v=128+Math.floor((rnd(r*3.3)-.5)*26);g.fillStyle=`rgb(${v+8},${v+6},${v})`;g.fillRect(0,r*32,w,31);g.fillStyle='rgba(40,38,34,.35)';g.fillRect(0,r*32+31,w,1.5);
  for(let k=0;k<2;k++){g.fillStyle='rgba(50,48,44,.18)';g.fillRect(Math.floor(rnd(r*7+k)*w),r*32,1,32);}}
 for(let i=0;i<1400;i++){const v=Math.floor(rnd(i*1.7)*70+70);g.fillStyle=`rgba(${v},${v},${v-4},.28)`;g.fillRect(Math.floor(rnd(i*2.3+5)*w),Math.floor(rnd(i*3.1+9)*h),1+(i%3===0?1:0),1);}
 for(let i=0;i<30;i++){g.fillStyle='rgba(30,28,26,.35)';g.beginPath();g.arc(rnd(i*4.1)*w,rnd(i*5.3+2)*h,1+rnd(i)*1.2,0,6.3);g.fill();}},[1/3.2,1/3.2]);
// Muschelkalk-Quader: 6,4 m × 6,4 m kachel, nahtlos. Sıra ~0,42 m, blok 0,55–1,35 m, koyu derz, kaba kırık yüz, blok blok ton (118: güneşte #8F7752–#A08560; 1008: #8E8878).
let FLAT_UV=[0.1,0.1];   // bir bloğun iç noktası (dünya m) — kama taşları için derzsiz doku bölgesi
function drawAshlar(g,W,H,bump){
 const PPM=W/6.4,CH=[.38,.42,.47,.40,.44,.36,.49];
 let hs=[],sum=0,r=0;while(sum<6.4-.2){const h=CH[Math.floor(rnd(r*5.1+3)*CH.length)];hs.push(h);sum+=h;r++;}
 const k=6.4/sum;hs=hs.map(h=>h*k*PPM);
 g.fillStyle=bump?'#606060':'#726b5e';g.fillRect(0,0,W,H);
 let y=0;
 for(let row=0;row<hs.length;row++){const h=hs[row];
  let ws=[],ssum=0,q=0;while(ssum<6.4-.4){const w=.55+rnd(row*13.7+q*3.1+7)*.8;ws.push(w);ssum+=w;q++;}
  const kk=6.4/ssum;ws=ws.map(w=>w*kk*PPM);let x=rnd(row*2.9+1)*ws[0];
  for(let b=0;b<ws.length;b++){const bw=ws[b],id=row*31+b;
   for(const off of [0,-W]){const bx=x+off;if(bx>W||bx+bw<0)continue;
    const j=1.25*PPM/100,x0=bx+j,y0=y+j,ww=bw-2*j,hh=h-2*j;
    const tone=(rnd(id*1.7+.3)-.5)*24,warm=(rnd(id*2.9+1)-.5)*8,dark=rnd(id*4.1+2)<.12?-11:0;
    g.save();g.beginPath();g.rect(x0,y0,ww,hh);g.clip();
    // kırık yüz: blok içinde düzensiz çokgen fasetler
    const facet=(i,fill)=>{const px=x0+rnd(id*9+i*1.3)*ww,py=y0+rnd(id*5+i*2.1+4)*hh,R=(.05+rnd(id+i*3.7)*.13)*PPM;g.fillStyle=fill;g.beginPath();
     for(let v=0;v<5;v++){const an=v*1.257+rnd(id*2+i+v)*.9,rr=R*(.5+rnd(i*7+v+id));const X=px+Math.cos(an)*rr,Y=py+Math.sin(an)*rr*.6;v?g.lineTo(X,Y):g.moveTo(X,Y);}g.fill();};
    if(bump){const v=150+Math.floor((rnd(id*.77)-.5)*50);g.fillStyle=`rgb(${v},${v},${v})`;g.fillRect(x0,y0,ww,hh);
     for(let i=0;i<16;i++){const d=rnd(i*3.3+id)<.5?70:235;facet(i,`rgba(${d},${d},${d},.55)`);}
    }else{
     g.fillStyle=`rgb(${146+tone+warm+dark},${139+tone+warm*.3+dark},${126+tone-warm*.6+dark})`;g.fillRect(x0,y0,ww,hh);
     for(let i=0;i<14;i++)facet(i,rnd(i*7.7+id)<.55?'rgba(62,56,46,.10)':'rgba(220,212,194,.10)');
     for(let i=0;i<Math.floor(ww*hh/160);i++){g.fillStyle=rnd(i*5.7+id)<.6?'rgba(52,46,38,.13)':'rgba(226,220,204,.11)';g.fillRect(x0+rnd(id*3+i*1.9)*ww,y0+rnd(id*7+i*2.7)*hh,2+rnd(i)*3,2);}
     g.fillStyle='rgba(235,222,190,.22)';g.fillRect(x0,y0,ww,3);g.fillStyle='rgba(34,28,18,.24)';g.fillRect(x0,y0+hh-6,ww,6);g.fillRect(x0+ww-3,y0,3,hh);}
    g.restore();
   }
   if(!bump&&row===2&&b===0){FLAT_UV=[(((x+bw/2)%W+W)%W)/PPM,6.4-(y+h/2)/PPM];}
   x+=bw;}
  y+=h;}}
const TXS=ctex(1024,1024,(g,w,h)=>drawAshlar(g,w,h,false),[1/6.4,1/6.4]);
const TXSB=ctex(512,512,(g,w,h)=>drawAshlar(g,w,h,true),[1/6.4,1/6.4],false);
// Bauzaun / Gerüstplane atlası (512×256): sol yarı = çit (alfa delikli), sağ yarı = iskele branda
const TXF=ctex(512,256,(g,w,h)=>{g.clearRect(0,0,w,h);
 // çit paneli (0..256): alt %42 yeşil-gri örtü, üstü tel kafes, çerçeve
 g.fillStyle='#56655d';g.fillRect(0,110,256,146);for(let i=0;i<8;i++){g.fillStyle='rgba(255,255,255,.07)';g.fillRect(i*32,110,2,146);g.fillStyle='rgba(0,0,0,.12)';g.fillRect(i*32+16,110,1,146);}
 g.strokeStyle='#8a9096';g.lineWidth=2;for(let x=0;x<=256;x+=16){g.beginPath();g.moveTo(x,6);g.lineTo(x,110);g.stroke();}for(let y=6;y<=110;y+=16){g.beginPath();g.moveTo(0,y);g.lineTo(256,y);g.stroke();}
 g.fillStyle='#4c5258';g.fillRect(0,0,256,7);g.fillRect(0,106,256,6);g.fillRect(0,0,5,256);g.fillRect(251,0,5,256);g.fillStyle='#3e4349';g.fillRect(0,248,256,8);
 // branda (256..512): açık gri-mavi, kat çizgileri
 g.fillStyle='#b6c0c8';g.fillRect(256,0,256,256);for(let y=0;y<256;y+=64){g.fillStyle='rgba(60,70,80,.25)';g.fillRect(256,y,256,3);}
 for(let x=0;x<256;x+=64){g.fillStyle='rgba(255,255,255,.18)';g.fillRect(256+x,0,2,256);}
 g.fillStyle='rgba(70,90,110,.18)';for(let i=0;i<5;i++)g.fillRect(256+rnd(i*3.7)*230,rnd(i*1.9)*200,20+rnd(i)*40,50+rnd(i*2.2)*70);
},[1,1]);TXF.wrapS=TXF.wrapT=THREE.ClampToEdgeWrapping;TXF.anisotropy=4;
// Dekal atlası (512×512): kule kadranı (118/113), peron saati (0000), LCD tabela (1021, genel metin), "Warteraum", sarı uyarı üçgeni, peron numaraları 1…16
const TXD=ctex(512,512,(g,w,h)=>{const tau=6.2832;
 const disc=(cx,cy,r,col)=>{g.fillStyle=col;g.beginPath();g.arc(cx,cy,r,0,tau);g.fill();};
 const ray=(cx,cy,a,r0,r1,lw,col)=>{g.strokeStyle=col;g.lineWidth=lw;g.beginPath();g.moveTo(cx+Math.sin(a)*r0,cy-Math.cos(a)*r0);g.lineTo(cx+Math.sin(a)*r1,cy-Math.cos(a)*r1);g.stroke();};
 const hands=(c,cy,col,k)=>{g.lineCap='round';ray(c,cy,(10+10/60)/12*tau,-14*k,60*k,11*k,col);ray(c,cy,10/60*tau,-18*k,98*k,7*k,col);g.lineCap='butt';};
 disc(128,128,128,'#8d7a55');disc(128,128,119,'#3a3228');disc(128,128,114,'#c24c28');disc(128,128,78,'#1c2126');
 for(let i=0;i<60;i++){if(i%5)ray(128,128,i/60*tau,104,111,2.5,'#e8d9b8');else ray(128,128,i/60*tau,84,111,i%15?8:12,'#f1e8d0');}
 hands(128,128,'#efe6cc',1);disc(128,128,10,'#c9a85a');
 disc(384,128,128,'#2f4a5c');disc(384,128,112,'#f4f1e6');for(let i=0;i<60;i++)ray(384,128,i/60*tau,i%5?98:82,106,i%5?3:9,'#16181a');hands(384,128,'#16181a',1);disc(384,128,8,'#16181a');
 g.textBaseline='middle';
 g.fillStyle='#14237a';g.fillRect(0,256,512,128);g.fillStyle='#eef1ff';g.font='bold 30px Arial';g.textAlign='center';g.fillText('Vorsicht Zugverkehr',256,283);
 g.textAlign='left';g.font='22px Arial';g.fillText('13:23   FLX 10   Ankunft von Berlin Hbf',24,330);g.fillText('13:38   ICE 573  Ankunft von Kiel Hbf',24,362);g.fillRect(16,307,480,2);
 g.fillStyle='#868b90';g.fillRect(0,384,320,64);g.fillStyle='#f4f5f6';g.font='bold 46px Arial';g.textAlign='center';g.fillText('Warteraum',160,418);
 g.fillStyle='#8a8a86';g.fillRect(320,384,64,64);g.fillStyle='#f2b81c';g.beginPath();g.moveTo(352,387);g.lineTo(382,442);g.lineTo(322,442);g.fill();g.strokeStyle='#15171a';g.lineWidth=4;g.stroke();g.fillStyle='#15171a';g.fillRect(343,418,14,18);g.fillRect(361,412,5,24);
 for(let i=0;i<16;i++){g.fillStyle='#18256e';g.fillRect(i*32,448,32,64);g.fillStyle='#fff';g.font='bold '+(i>8?26:36)+'px Arial';g.fillText(String(i+1),i*32+16,482);}
},[1,1]);TXD.wrapS=TXD.wrapT=THREE.ClampToEdgeWrapping;
const atl=(x,y,w,h)=>{const u0=(x+.5)/512,u1=(x+w-.5)/512,v0=1-(y+h-.5)/512,v1=1-(y+.5)/512;return [[u0,v0],[u1,v0],[u1,v1],[u0,v1]];};
const DEC={lcd:atl(0,256,512,128),wait:atl(0,384,320,64),warn:atl(320,384,64,64),num:i=>atl(i*32,448,32,64)};
const uvRect=(u0,v0,u1,v1)=>[[u0,v0],[u1,v0],[u1,v1],[u0,v1]];   // sol-alt, sağ-alt, sağ-üst, sol-üst (v yukarı)
const FEN={fence:uvRect(0.002,0,0.498,1),tarp:uvRect(0.502,0,0.998,1)};

/* ---------- 3) Renk paleti ---------- */
const C={ // sRGB hex; stone* = doku üstüne tint çarpanı (doku zaten #A4A099 civarı)
 stone:[1.0,.99,.97],stoneL:[1.09,1.08,1.06],stoneD:[.82,.82,.81],
 glass:hex('#1d2631'),glassB:hex('#2b3846'),frame:hex('#4a4d52'),
 roofDark:hex('#4a4c4f'),zinc:hex('#8d9296'),zincD:hex('#6d7277'),
 conc:[1.0,1.0,1.0],steel:hex('#6b6f74'),steelL:hex('#a1a5a9'),rail:hex('#74716c'),ballast:hex('#6d6963'),
 platf:hex('#8a8883'),platfE:hex('#d8cf6a'),deck:hex('#928f88'),crane:hex('#d79a2b'),craneW:hex('#d8dadc'),
 cont1:hex('#d6d9dc'),cont2:hex('#3d6a9c'),cont3:hex('#9aa0a6'),white:hex('#e9e9e6')};
const vary=(c,i,k)=>{const v=1+(rnd(i)-.5)*(k||.1);return [c[0]*v,c[1]*v,c[2]*v];};

/* ---------- 4) Cephe üreticisi ---------- */
const shade=(z,g0)=>.84+.16*Math.min(1,Math.max(0,(z-g0)/6));
// duvar a→b (yerel 2D), o = dış normal, z0..z1 mutlak. sp: {bay, rd, lit, arch, rows:[{z0,z1,ww,wy0,wy1,nb,mull:{h,v},glass,lit,arch,sill}], col}
// Pencere = gerçek yuva (recess rd): 4 söve yüzü, arka cam (S.win: gece pencere ışığı kimliği / S.glow: hep ışıklı), çerçeve + Sprossen, taş denizlik.
// Taş dolgu parçaları aşağıdan yukarı hafif koyulaşma (is/yağmur sıçraması) ile renklendirilir.
let WIDN=0;
function wall(S,a,b,o,z0,z1,sp,seed){
 const L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<0.4)return;const du=(b[0]-a[0])/L,dw=(b[1]-a[1])/L,out=[o[0],o[1],0];
 const P=(t,z,d)=>[a[0]+du*t+o[0]*(d||0),a[1]+dw*t+o[1]*(d||0),z];
 const n=Math.max(1,Math.round(L/(sp.bay||4))),rd0=sp.rd||0.4,st=S.stone;seed=seed||0;
 const sc=sp.col||C.stone;let zc=z0;
 const sq=(t0,t1,za,zb,k)=>{if(t1-t0<.02||zb-za<.02)return;const base=vary(sc,seed*13+k+Math.floor(t0*3)+Math.floor(za*5),sp.nv!=null?sp.nv:.04);
  const gz=z=>mul(base,shade(z,sp.g0!=null?sp.g0:z0));const ca=gz(za),cb=gz(zb);
  Q(st,P(t0,za),P(t1,za),P(t1,zb),P(t0,zb),[ca,ca,cb,cb],out);};
 const rows=(sp.rows||[]).slice().sort((p,q)=>p.z0-q.z0);let ri=0;
 for(const r of rows){const rz0=Math.max(z0,z0+r.z0),rz1=Math.min(z1,z0+r.z1);if(rz1<=rz0+.2){continue;}
  if(rz0>zc)sq(0,L,zc,rz0,ri);
  const wz0=Math.max(rz0,z0+r.wy0),wz1=Math.min(rz1,z0+r.wy1),hw=r.ww/2,nb=r.nb||n,bw=L/nb,rd=r.rd||rd0;let prev=0;
  const lit=r.lit!=null?r.lit:sp.lit,gl=lit?S.glow:S.win,arch=r.arch!=null?r.arch:sp.arch;
  const xs=r.xs||Array.from({length:nb},(_,i)=>(i+.5)*bw);
  for(let i=0;i<xs.length;i++){const c=xs[i],x0=c-hw,x1=c+hw;
   if(wz1-wz0<.3||x1-x0<.3||x0<0.05||x1>L-0.05){continue;}
   sq(prev,x0,rz0,rz1,ri*7+i);
   sq(x0,x1,rz0,wz0,ri*5+i);sq(x0,x1,wz1,rz1,ri*3+i);   // sill / lintel
   // yuva (recess): cam arka yüz + 4 söve
   const g=lit?(r.glass||hex('#3a2f24')):(rnd(seed*31+ri*17+i)<.18?(r.glassB||C.glassB):(r.glass||C.glass));
   if(!lit)gl.cid=++WIDN;
   const gy=wz1-wz0;const gc2=mul(g,1.0);
   if(!r.open)Q(gl,P(x0,wz0,-rd),P(x1,wz0,-rd),P(x1,wz1,-rd),P(x0,wz1,-rd),[gc2,gc2,mul(g,1.5),mul(g,1.5)],out);
   const sh=mul(sc,.74);
   Q(st,P(x0,wz0,0),P(x0,wz0,-rd),P(x0,wz1,-rd),P(x0,wz1,0),sh,[du,dw,0]);
   Q(st,P(x1,wz0,-rd),P(x1,wz0,0),P(x1,wz1,0),P(x1,wz1,-rd),mul(sc,.66),[-du,-dw,0]);
   Q(st,P(x0,wz1,0),P(x0,wz1,-rd),P(x1,wz1,-rd),P(x1,wz1,0),mul(sc,.55),[0,0,-1]);
   Q(st,P(x0,wz0,-rd),P(x0,wz0,0),P(x1,wz0,0),P(x1,wz0,-rd),mul(sc,1.1),[0,0,1]);
   if(r.sill!==false)segBox(S.stone,P(x0-.14,wz0-.16,.0),P(x1+.14,wz0-.16,0),o,0,.16,wz0-.16,wz0,mul(sc,1.12),{noBack:1,noBot:1});
   // Fensterrahmen (außen, dunkel) + Sprossen: Annahme dreiteilige Kastenfenster (historisch Doppelfenster mit je drei Sprossen)
   const mf=C.frame,fz=-rd+.03,fb=.07;
   if(!r.noframe&&!r.open){Q(S.plain,P(x0,wz0,fz),P(x1,wz0,fz),P(x1,wz0+fb,fz),P(x0,wz0+fb,fz),mf,out);Q(S.plain,P(x0,wz1-fb,fz),P(x1,wz1-fb,fz),P(x1,wz1,fz),P(x0,wz1,fz),mf,out);
    Q(S.plain,P(x0,wz0,fz),P(x0+fb,wz0,fz),P(x0+fb,wz1,fz),P(x0,wz1,fz),mf,out);Q(S.plain,P(x1-fb,wz0,fz),P(x1,wz0,fz),P(x1,wz1,fz),P(x1-fb,wz1,fz),mf,out);}
   if(r.mull&&!r.open){for(let m=1;m<=r.mull.h;m++){const zz=wz0+(wz1-wz0)*m/(r.mull.h+1);Q(S.plain,P(x0,zz-.05,fz+.02),P(x1,zz-.05,fz+.02),P(x1,zz+.05,fz+.02),P(x0,zz+.05,fz+.02),mf,out);}
    for(let m=1;m<=(r.mull.v||0);m++){const tt=x0+(x1-x0)*m/(r.mull.v+1);Q(S.plain,P(tt-.035,wz0,fz+.02),P(tt+.035,wz0,fz+.02),P(tt+.035,wz1,fz+.02),P(tt-.035,wz1,fz+.02),mf,out);}}
   // Architrav: Pfeilerstreifen + Sturz (vorspringend), nur wo arch gesetzt
   if(arch){const aw=.3;segBox(S.stone,P(x0-aw,wz0-.1,0),P(x0,wz0-.1,0),o,0,.12,wz0-.1,wz1+.35,mul(sc,1.06),{noBack:1,noBot:1});segBox(S.stone,P(x1,wz0-.1,0),P(x1+aw,wz0-.1,0),o,0,.12,wz0-.1,wz1+.35,mul(sc,1.06),{noBack:1,noBot:1});
    segBox(S.stone,P(x0-aw,wz1,0),P(x1+aw,wz1,0),o,0,.2,wz1,wz1+.35,mul(sc,1.12),{noBack:1,noBot:1});}
   if(r.fins){const fw=.42;for(const [t0,t1] of [[x0-fw,x0],[x1,x1+fw]])segBox(S.plain,P(t0,wz0-.25,0),P(t1,wz0-.25,0),o,0,.2,wz0-.25,wz1+.25,r.fins,{noBack:1,noBot:1});}
   prev=x1;void gy;}
  sq(prev,L,rz0,rz1,ri*11+99);zc=rz1;ri++;}
 if(zc<z1)sq(0,L,zc,z1,ri+50);}
// kat dizisi üreteci: H yükseklik, kat yüksekliği fh, ilk kat z, pencere ölçüsü
function floors(H,fh,ww,wh,z0,sillH,extra){const r=[];const n=Math.max(1,Math.round((H-z0)/fh));const f=(H-z0)/n;
 for(let i=0;i<n;i++){const a=z0+i*f;r.push(Object.assign({z0:a,z1:a+f,ww,wy0:a+sillH,wy1:a+sillH+wh},extra||{}));}return r;}
// korniş: üç kademeli Kranzgesims (alt gölge profili, taşan üst plaka) — duvar boyunca
function cornice(S,a,b,o,z,h,proj){segBox(S.stone,a,b,o,0,proj*.45,z-.55,z-.2,mul(C.stoneD,.95),{noBack:1,noBot:1,noEnds:0});segBox(S.stone,a,b,o,0,proj*.75,z-.2,z+h*.55,mul(C.stoneL,.94),{noBack:1,noBot:0});segBox(S.stone,a,b,o,0,proj,z+h*.55,z+h,C.stoneL,{noBack:1,noEnds:0});}
// Sockel (Bossen, dunkler) + Gurtgesims (Geschossbänder)
function plinth(S,a,b,o,z0,h,pr){segBox(S.stone,a,b,o,0,pr||.16,z0,z0+h,mul(C.stoneD,.78),{noBack:1,noBot:1,noEnds:0});segBox(S.stone,a,b,o,0,(pr||.16)+.06,z0+h,z0+h+.14,mul(C.stoneD,.9),{noBack:1,noBot:1});}
function belts(S,a,b,o,zs,col){for(const z of zs)segBox(S.stone,a,b,o,0,.1,z,z+.16,col||mul(C.stoneL,.96),{noBack:1,noBot:1,noEnds:0});}
function parapetRect(S,u0,u1,w0,w1,z,h,t,skip){const col=C.stoneD;const s=skip||{};
 if(!s.f)segBox(S.stone,[u0,w1],[u1,w1],[0,1],-t,0,z,z+h,col,{noBot:1});
 if(!s.b)segBox(S.stone,[u0,w0],[u1,w0],[0,-1],-t,0,z,z+h,col,{noBot:1});
 if(!s.l)segBox(S.stone,[u0,w0],[u0,w1],[-1,0],-t,0,z,z+h,col,{noBot:1});
 if(!s.r)segBox(S.stone,[u1,w0],[u1,w1],[1,0],-t,0,z,z+h,col,{noBot:1});}

/* ---------- 5) Zemin yüksekliği örnekleri (araziye oturma) ---------- */
function minG(a,b,k){let m=1e9;const n=Math.max(2,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/6));for(let i=0;i<=n;i++){const t=i/n;m=Math.min(m,G(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t));}return m;}
// duvar altı kaideyi araziye kadar uzat (taban LoD2 z'si ile hAt farkını kapatır)
function foot(S,a,b,o,zTop){const lo=Math.min(ZB,minG(a,b)-.25);if(lo<ZB-.05)segBox(S.stone,a,b,o,0,.05,lo,ZB+.6,mul(C.stoneD,.85),{noTop:1,noBot:1,noBack:1,noEnds:1});}

/* ---------- 5b) Yuvarlak kemer (gerçek delik): kemer üstü duvar + söve/intrados + radyal kama taşları ----------
 Duvarın yan parçaları (u < uc−r ve u > uc+r) wall() ile kurulur; burası yalnız [uc−r, uc+r] açıklığı. Yüz +w yönüne bakar. */
function archFront(S,a){const {uc,w,zs,r,zb,zTop,depth,ringT,nv,g0}=a,N=48,st=S.stone,col=C.stone;
 const P=(th,rr)=>[uc+Math.cos(th)*rr,zs+Math.sin(th)*rr];
 for(let i=0;i<N;i++){const t0=PI-PI*i/N,t1=PI-PI*(i+1)/N,A=P(t0,r),B=P(t1,r);
  const cA=mul(col,shade(A[1],g0)),cB=mul(col,shade(B[1],g0)),cT=mul(col,shade(zTop,g0));
  Q(st,[A[0],w,A[1]],[B[0],w,B[1]],[B[0],w,zTop],[A[0],w,zTop],[cA,cB,cT,cT],[0,1,0]);
  const tm=(t0+t1)/2,k=mul(col,.62-.14*Math.sin(tm));
  Q(st,[A[0],w,A[1]],[A[0],w-depth,A[1]],[B[0],w-depth,B[1]],[B[0],w,B[1]],k,[-Math.cos(tm),0,-Math.sin(tm)]);}
 for(const [u,d] of [[uc-r,1],[uc+r,-1]])Q(st,[u,w,zb],[u,w-depth,zb],[u,w-depth,zs],[u,w,zs],mul(col,.66),[d,0,0]);
 // kama taşları: koyu derz tabanı + taşlar (doku: tek bloğun derzsiz içi)
 const [fu,fv]=FLAT_UV,uv=[[fu-.16,fv-.09],[fu+.16,fv-.09],[fu+.16,fv+.09],[fu-.16,fv+.09]];
 const joint=mul(col,.45);
 for(let k=0;k<nv;k++){const t0=PI-PI*k/nv,t1=PI-PI*(k+1)/nv,g=.016/r;
  const I0=P(t0,r),I1=P(t1,r),O0=P(t0,r+ringT),O1=P(t1,r+ringT);
  Q(st,[I0[0],w+.03,I0[1]],[I1[0],w+.03,I1[1]],[O1[0],w+.03,O1[1]],[O0[0],w+.03,O0[1]],joint,[0,1,0],uv);
  const a0=P(t0-g,r),a1=P(t1+g,r),b0=P(t0-g,r+ringT-.04),b1=P(t1+g,r+ringT-.04),tc=mul(C.stone,(.91+.2*rnd(k*3.7+r))*shade(a0[1],g0));
  Q(st,[a0[0],w+.11,a0[1]],[a1[0],w+.11,a1[1]],[b1[0],w+.11,b1[1]],[b0[0],w+.11,b0[1]],tc,[0,1,0],uv);
  const tm=(t0+t1)/2;Q(st,[b0[0],w,b0[1]],[b0[0],w+.11,b0[1]],[b1[0],w+.11,b1[1]],[b1[0],w,b1[1]],mul(tc,.7),[Math.cos(tm),0,Math.sin(tm)],uv);}
 // kemer ayaklarında yassı kenar taşı (söve)
 for(const [u0,u1] of [[uc-r-.55,uc-r],[uc+r,uc+r+.55]])Q(st,[u0,w+.05,zb],[u1,w+.05,zb],[u1,w+.05,zs],[u0,w+.05,zs],mul(C.stoneL,.93),[0,1,0]);}

/* ---------- 6) BONATZBAU ---------- */
function stepBonatz(S){
 const st=S.stone,pl=S.plain,ZTM=21.9,ZR=22.25,ZSE=19.07,ZSR=22.07,ZL=9.6,ZW=16.75,ZT=52.4;
 /* --- 6.1 Batı kanadı (L-Flügel): u −104…0, w −41,4…0, üst 9,6 — ön yüz yüksek dörtgen payeli KOLONAD (66) --- */
 {const U0=-104,U1=0,W0=-41.4,W1=0,zA=ZB+9.0,zB=ZB+11.0,DEP=4.2,n=24,bay=(U1-U0)/n,pw=1.9;
  const dk=mul(C.stone,.42);
  for(let i=0;i<=n;i++){const u=Math.min(U1-pw,Math.max(U0,U0+i*bay-pw/2));
   boxL(st,u,u+pw,W1-pw,W1,ZB-.4,zA,mul(C.stone,.72+.1*rnd(i*2.3)),{noTop:1,noBack:0});
   boxL(st,u-.14,u+pw+.14,W1-pw-.14,W1+.14,zA-.4,zA,C.stoneD,{noTop:1,bot:1});}
  Q(st,[U0,W1-DEP,ZB-.4],[U1,W1-DEP,ZB-.4],[U1,W1-DEP,zA],[U0,W1-DEP,zA],dk,[0,1,0]);
  for(let i=0;i<n;i++){const c=U0+(i+.5)*bay;Q(S.dg,[c-1.1,W1-DEP+.05,ZB],[c+1.1,W1-DEP+.05,ZB],[c+1.1,W1-DEP+.05,ZB+6.4],[c-1.1,W1-DEP+.05,ZB+6.4],hex('#0e1114'),[0,1,0]);}
  // açıklıkların içinde iç iskele (66)
  {const sc=hex('#6c7177'),w=W1-2.3;for(let i=1;i<n;i+=3){const a=U0+i*bay+pw/2+.1,b=a+bay-pw-.2;for(const u of [a,(a+b)/2,b])barL(S.plain,[u,w,ZB],[u,w,zA],.04,sc);
    for(let z=ZB+2;z<zA;z+=2){barL(S.plain,[a,w,z],[b,w,z],.04,sc);barL(S.plain,[a,w,z-2],[b,w,z],.025,sc);}Q(S.plain,[a,w-.5,ZB+4],[b,w-.5,ZB+4],[b,w+.3,ZB+4],[a,w+.3,ZB+4],hex('#6e5c42'),[0,0,1]);}}
  Q(st,[U0,W1-DEP,zA],[U1,W1-DEP,zA],[U1,W1+.1,zA],[U0,W1+.1,zA],mul(C.stone,.5),[0,0,-1]);
  Q(S.conc,[U0,W1-DEP,ZB+.06],[U1,W1-DEP,ZB+.06],[U1,W1,ZB+.06],[U0,W1,ZB+.06],[.7,.7,.7],[0,0,1]);
  // ağır taş kuşak + üstünde küçük kare delikli duvar
  boxL(st,U0,U1,W1-1.2,W1+.25,zA,zB,mul(C.stone,.8),{noBack:1,noL:1,noR:1,noTop:1});
  segBox(st,[U0,W1],[U1,W1],[0,1],0,.45,zB-.3,zB,C.stoneL,{noBack:1});
  wall(S,[U0,W1],[U1,W1],[0,1],zB,ZL,{bay,rd:.55,nv:.03,g0:ZB,col:mul(C.stone,.84),rows:[{z0:0,z1:2.25,ww:1.0,wy0:.55,wy1:1.55,noframe:true,sill:false,glass:hex('#07090b'),lit:false}]},1);
  segBox(st,[U0,W1],[U1,W1],[0,1],0,.3,ZL-.2,ZL+.15,C.stoneL,{noBack:1});
  Q(pl,[U0,W0,ZL],[U0,W1,ZL],[U1,W1,ZL],[U1,W0,ZL],C.roofDark,[0,0,1]);
  // çelik destek iskeleti (66: cepheye bağlı koyu kirişler — ölçüler Annahme)
  {const sc=hex('#3f4349');for(let i=2;i<n-1;i+=2){const u=U0+i*bay;boxL(S.plain,u-.14,u+.14,W1+.45,W1+.75,ZB+8.2,ZL+1.3,sc,{bot:1});barL(S.plain,[u,W1+.6,ZL+1.2],[u,W1-2.5,ZL],.07,sc);}
   for(const z of [zB+.3,ZL+1.0])barL(S.plain,[U0+2*bay,W1+.6,z],[U0+(n-2)*bay,W1+.6,z],.12,sc);}
  // iç teras/çatı üstü: 2 uzun çatı penceresi (DOP20'de iki uzun aydınlık bandı)
  for(const wb of [-12,-27]){boxL(S.conc,U0+5,U1-5,wb-3.2,wb+3.2,ZL,ZL+.5,C.conc,{noBot:1});Q(S.tg,[U0+6,wb-2.6,ZL+.52],[U1-6,wb-2.6,ZL+.52],[U1-6,wb+2.6,ZL+.52],[U0+6,wb+2.6,ZL+.52],hex('#8fa3b0'),[0,0,1]);}
 }
 /* --- 6.2 West-Block: u −137,7…−104, w −41,5…0, üst 16,75 + batı ucu küpü (655/656): açık kemer, içi tuğla tonoz --- */
 {const U0=-137.7,U1=-104,W0=-41.5,W1=-0.2,K0=-120.7,K1=-103.9,KW=3.8;
  const spW={bay:4.2,rd:.4,rows:floors(ZW-ZB,5.1,1.2,2.6,0.9,1.1)};
  wall(S,[U0,W1],[K0,W1],[0,1],ZB,ZW,spW,2);foot(S,[U0,W1],[K0,W1],[0,1]);
  wall(S,[U0,W0],[U0,W1],[-1,0],ZB,ZW,spW,3);foot(S,[U0,W0],[U0,W1],[-1,0]);
  wall(S,[U0,W0],[U1,W0],[0,-1],ZB,ZW,spW,4);
  cornice(S,[U0,W1],[K0,W1],[0,1],ZW-.7,.7,.5);plinth(S,[U0,W1],[K0,W1],[0,1],ZB,1.1,.16);plinth(S,[U0,W0],[U0,W1],[-1,0],ZB,1.1,.16);
  Q(pl,[U0,W0,ZW],[U0,W1,ZW],[U1,W1,ZW],[U1,W0,ZW],C.roofDark,[0,0,1]);parapetRect(S,U0,U1,W0,W1,ZW,.8,.4,{r:1,f:1});
  const uc=(K0+K1)/2,r=4.4,zs=ZB+13.0,side=(uc-r)-K0;
  const small=x=>({bay:8,rd:.3,nv:.02,g0:ZB,rows:[0,1,2,3,4].map(i=>({z0:3.2+i*3.1,z1:6.3+i*3.1,ww:.8,wy0:4.1+i*3.1,wy1:5.2+i*3.1,xs:[x],sill:true}))});
  wall(S,[K0,KW],[uc-r,KW],[0,1],ZB,ZW,small(side-2.0),31);wall(S,[uc+r,KW],[K1,KW],[0,1],ZB,ZW,small(2.0),32);
  archFront(S,{uc,w:KW,zs,r,zb:ZB-.3,zTop:ZW,depth:1.0,ringT:1.0,nv:45,g0:ZB});
  wall(S,[K0,W1],[K0,KW],[-1,0],ZB,ZW,{bay:4,nv:.02,rows:[]},33);wall(S,[K1,KW],[K1,W1],[1,0],ZB,ZW,{bay:4,nv:.02,rows:[]},34);
  foot(S,[K0,KW],[uc-r,KW],[0,1]);foot(S,[uc+r,KW],[K1,KW],[0,1]);
  segBox(st,[K0,KW],[K1,KW],[0,1],0,.35,ZW-.45,ZW,C.stoneL,{noBack:1});segBox(pl,[K0,KW],[K1,KW],[0,1],-.1,.45,ZW,ZW+.14,C.zincD,{});
  Q(pl,[K0,W1,ZW],[K0,KW,ZW],[K1,KW,ZW],[K1,W1,ZW],C.roofDark,[0,0,1]);
  brickVault(S,uc,r,zs,KW-1.0,-6.2);
 }
 /* --- 6.3 Hauptbau + Große Schalterhalle küpü (118): penceresiz taş küp + tek dev yuvarlak kemer --- */
 {const U0=0,U1=53,UH=39.4,W0=-41.3,W1=0,K0=7.4,K1=31.9,KW=11.6,UC=(K0+K1)/2,R=6.0,zs=ZB+16.5,zc=ZB+4.9,ZSH=ZB+18.5,ZEW=ZB+19.0;
  // yan cephe ritmi (1008): iki sıra dar-uzun pencere + açık renk dikey paye, üstte küçük kareler
  const fin=hex('#b9b3a4');
  const side=(H,bay)=>({bay,rd:.45,rows:[{z0:0,z1:7.4,ww:1.15,wy0:1.7,wy1:6.9,fins:fin,sill:false,mull:{h:2,v:0}},{z0:7.4,z1:14.2,ww:1.15,wy0:8.0,wy1:13.6,fins:fin,sill:false,mull:{h:2,v:0}},{z0:14.2,z1:H,ww:.95,wy0:H-2.9,wy1:H-1.8}]});
  // ana salon gövdesi
  wall(S,[U0,W1],[K0,W1],[0,1],ZSH,ZTM,{bay:3.7,rows:[],g0:ZB},6);wall(S,[K1,W1],[UH,W1],[0,1],ZSH,ZTM,{bay:3.7,rows:[],g0:ZB},7);
  wall(S,[U0,W0],[U0,W1],[-1,0],ZL,ZTM,{bay:4.4,rd:.45,rows:[{z0:0,z1:12.3,ww:1.1,wy0:2.0,wy1:7.5,sill:false,fins:fin}]},9);
  wall(S,[UH,W1],[UH,W0],[1,0],ZEW,ZTM,{bay:4.4,g0:ZB,rows:[]},8);
  Q(pl,[U0,W0,ZTM],[U0,W1,ZTM],[UH,W1,ZTM],[UH,W0,ZTM],C.roofDark,[0,0,1]);parapetRect(S,U0,UH,W0,W1,ZTM,.6,.45,{b:1});
  // doğu kanadı (Turm'a doğru, küpten alçak)
  wall(S,[UH,W1],[U1,W1],[0,1],ZB,ZEW,side(ZEW-ZB,3.4),10);wall(S,[U1,W1],[U1,W0],[1,0],ZB,ZEW,side(ZEW-ZB,4.1),11);
  foot(S,[UH,W1],[U1,W1],[0,1]);foot(S,[U1,W1],[U1,W0],[1,0]);
  for(const [a,b,o] of [[[UH,W1],[U1,W1],[0,1]],[[U1,W1],[U1,W0],[1,0]]]){cornice(S,a,b,o,ZEW-.6,.6,.45);plinth(S,a,b,o,ZB,1.0,.16);}
  Q(pl,[UH,W0,ZEW],[UH,W1,ZEW],[U1,W1,ZEW],[U1,W0,ZEW],C.roofDark,[0,0,1]);
  // omuzlar (küpün iki yanı, kademeli alçak)
  for(const [a0,a1,sd] of [[U0,K0,-1],[K1,UH,1]]){const WS=9.5,sp=side(ZSH-ZB,3.6);
   wall(S,[a0,WS],[a1,WS],[0,1],ZB,ZSH,sp,12+sd);foot(S,[a0,WS],[a1,WS],[0,1]);plinth(S,[a0,WS],[a1,WS],[0,1],ZB,1.0,.16);cornice(S,[a0,WS],[a1,WS],[0,1],ZSH-.6,.6,.4);
   const e=sd<0?a0:a1;wall(S,sd<0?[e,W1]:[e,WS],sd<0?[e,WS]:[e,W1],[sd,0],ZB,ZSH,sp,15+sd);foot(S,sd<0?[e,W1]:[e,WS],sd<0?[e,WS]:[e,W1],[sd,0]);
   Q(pl,[a0,W1,ZSH],[a0,WS,ZSH],[a1,WS,ZSH],[a1,W1,ZSH],C.roofDark,[0,0,1]);}
  // KÜP: giriş katı (üç geniş kapı grubu, içerisi ışıklı)
  wall(S,[K0,KW],[K1,KW],[0,1],ZB,zc,{bay:8,rd:1.2,nv:.02,g0:ZB,rows:[{z0:0,z1:zc-ZB,ww:4.5,wy0:.12,wy1:3.75,xs:[UC-K0-5.6,UC-K0,UC-K0+5.6],open:true,sill:false}]},13);
  // küp yan parçaları (kemerin iki yanı) — penceresiz
  const blank={bay:9,nv:.02,g0:ZB,rows:[]};
  wall(S,[K0,KW],[UC-R,KW],[0,1],zc,ZR,blank,14);wall(S,[UC+R,KW],[K1,KW],[0,1],zc,ZR,blank,15);
  archFront(S,{uc:UC,w:KW,zs,r:R,zb:zc,zTop:ZR,depth:1.15,ringT:1.3,nv:61,g0:ZB});
  // küp yanları: yalnız üstte 3 küçük kare pencere (1008)
  const sideK={bay:5,rd:.35,nv:.02,g0:ZB,rows:[{z0:18.5,z1:23,ww:.9,wy0:19.6,wy1:20.9,xs:[2.6,5.8,9.0]}]};
  wall(S,[K0,W1],[K0,KW],[-1,0],ZB,ZR,sideK,16);wall(S,[K1,KW],[K1,W1],[1,0],ZB,ZR,sideK,17);
  wall(S,[K1,W1],[K0,W1],[0,-1],ZTM,ZR,{bay:9,nv:.02,g0:ZB,rows:[]},18);
  foot(S,[K0,KW],[K1,KW],[0,1]);
  for(const [a,b,o] of [[[K0,KW],[K1,KW],[0,1]],[[K0,W1],[K0,KW],[-1,0]],[[K1,KW],[K1,W1],[1,0]]]){segBox(st,a,b,o,0,.22,ZR-1.05,ZR-.75,C.stoneD,{noBack:1});segBox(st,a,b,o,0,.38,ZR-.75,ZR-.5,C.stoneL,{noBack:1});}
  Q(pl,[K0,W1,ZR],[K0,KW,ZR],[K1,KW,ZR],[K1,W1,ZR],C.roofDark,[0,0,1]);parapetRect(S,K0,K1,W1,KW,ZR,.25,.4,{b:1});
  // kemer camı + 13 açık renk dikme (gerçek derinlik), neredeyse yatay bölmesiz
  {const gw=KW-1.15,N=48,g0c=hex('#1a2127'),g1c=hex('#2a3640'),H=zs+R-zc,top=u=>zs+Math.sqrt(Math.max(0,R*R-(u-UC)*(u-UC)));
   for(let i=0;i<N;i++){const a0=UC-R*Math.cos(PI*i/N),a1=UC-R*Math.cos(PI*(i+1)/N),h0=top(a0),h1=top(a1);
    Q(S.glow,[a0,gw,zc],[a1,gw,zc],[a1,gw,h1],[a0,gw,h0],[g0c,g0c,mul(g1c,1+(h1-zc)/H*.3),mul(g1c,1+(h0-zc)/H*.3)],[0,1,0]);}
   const mc=hex('#b4b1a6');
   for(let i=1;i<=13;i++){const u=UC-R+2*R*i/14,h=top(u);boxL(S.plain,u-.11,u+.11,gw,gw+.45,zc,h-.02,mc,{noBack:1,noTop:1});}
   for(let z=zc+1.9;z<zs+R-1;z+=1.9){const half=z<=zs?R:Math.sqrt(R*R-(z-zs)*(z-zs));barL(S.plain,[UC-half,gw+.05,z],[UC+half,gw+.05,z],.028,hex('#60666a'));}
   for(let i=0;i<48;i++){const t0=PI*i/48,t1=PI*(i+1)/48,rr=R-.12;barL(S.plain,[UC+Math.cos(t0)*rr,gw+.18,zs+Math.sin(t0)*rr],[UC+Math.cos(t1)*rr,gw+.18,zs+Math.sin(t1)*rr],.1,hex('#8b887f'));}}
  // kilit taşı kabartması (118: kanatlı amblem — soyut)
  {const z=zs+R+.55,f=KW+.12,c=mul(C.stoneL,1.06);
   boxL(st,UC-.42,UC+.42,KW,f+.28,z,z+1.35,c,{noBack:1});boxL(st,UC-.22,UC+.22,KW,f+.42,z+1.25,z+1.75,c,{noBack:1});
   for(const d of [-1,1])for(let k=0;k<3;k++){const zz=z+1.15-k*.3,len=2.1-k*.45;
    T3(st,[UC+d*.4,f+.12,zz+.08],[UC+d*(.4+len),f+.12,zz+.3],[UC+d*.4,f+.12,zz-.24],mul(c,1-k*.07),[0,1,0]);}}
  // saçak (küp eninin ~%80'i) + altında ışık şeridi
  {const a0=UC-9.8,a1=UC+9.8,wf=KW+3.0,z=ZB+4.3,mc=hex('#555a5f');
   boxL(pl,a0,a1,KW,wf,z,z+.34,mc,{noBack:1,bot:1,top:hex('#6b6e70')});
   boxL(pl,a0-.05,a1+.05,wf,wf+.12,z-.05,z+.45,hex('#8e9296'),{noBack:1,bot:1});
   for(let u=a0+.8;u<a1;u+=1.5)barL(pl,[u,KW+.1,z+.62],[u,wf-.1,z+.36],.035,hex('#777b7f'));
   for(let u=a0+2;u<=a1-2;u+=5.2){barL(pl,[u,wf-.3,z+.34],[u,KW+.05,z+2.0],.04,C.steel);}
   barL(pl,[a0,wf-.05,z+.95],[a1,wf-.05,z+.95],.05,C.steelL);for(let u=a0;u<=a1;u+=2.8)barL(pl,[u,wf-.05,z+.34],[u,wf-.05,z+.95],.035,C.steelL);
   for(let u=a0+1.2;u<a1-2;u+=3.4)Q(S.lamp,[u,KW+.6,z-.01],[u+2.2,KW+.6,z-.01],[u+2.2,KW+.95,z-.01],[u,KW+.95,z-.01],hex('#fff0cc'),[0,0,-1]);}
  // Verbindungsbau zum Turm: u 39,8…53, w −43,7…−41,2 (LoD2 roof 17,4→13,8)
  boxL(st,39.8,53,-43.7,-41.2,ZB,13.8,C.stone,{noBack:1});}
 /* --- 6.4 Querbau (LoD2 #11): u −128,6…39,9, w −61,5…−41,2 ; Satteldach Traufe 19,07 First 22,07 --- */
 {const U0=-128.6,U1=39.9,W0=-61.5,W1=-41.2,WM=(W0+W1)/2;
  const spQ={bay:3.7,rd:.4,rows:floors(ZSE-ZB,4.5,1.6,2.6,0.9,.9)};
  wall(S,[U0,W0],[U1,W0],[0,-1],ZB,ZSE,spQ,16);foot(S,[U0,W0],[U1,W0],[0,-1]);
  wall(S,[U0,W1],[U0,W0],[-1,0],ZB,ZSE,spQ,17);foot(S,[U0,W1],[U0,W0],[-1,0]);
  wall(S,[U0,W1],[-104,W1],[0,1],ZW,ZSE,{bay:3.7,rows:[]},18);
  wall(S,[-104,W1],[U1-0,W1],[0,1],ZL,ZSE,{bay:3.7,rd:.4,rows:floors(ZSE-ZL,4.45,1.6,2.5,.9,.9)},19);
  plinth(S,[U0,W0],[U1,W0],[0,-1],ZB,1.1,.16);belts(S,[U0,W0],[U1,W0],[0,-1],[ZB+4.5,ZB+9,ZB+13.5,ZB+18]);
  segBox(S.stone,[U0,W0],[U1,W0],[0,-1],0,.5,ZSE-.8,ZSE,C.stoneL,{noBack:1});segBox(S.stone,[U0,W1],[U1,W1],[0,1],0,.5,ZSE-.8,ZSE,C.stoneL,{noBack:1});
  // Giebel (batı + doğu ucu)
  T3(st,[U0,W0,ZSE],[U0,W1,ZSE],[U0,WM,ZSR],mul(C.stone,.95),[-1,0,0]);
  // çatı: iki eğik zinc yüzey
  Q(pl,[U0-.2,W0-.5,ZSE-.15],[U1,W0-.5,ZSE-.15],[U1,WM,ZSR],[U0-.2,WM,ZSR],C.zinc,[0,-.4,1]);
  Q(pl,[U0-.2,W1+.5,ZSE-.15],[U0-.2,WM,ZSR],[U1,WM,ZSR],[U1,W1+.5,ZSE-.15],C.zinc,[0,.4,1]);
  Q(pl,[U0-.2,WM-.2,ZSR+.15],[U1,WM-.2,ZSR+.15],[U1,WM+.2,ZSR+.15],[U0-.2,WM+.2,ZSR+.15],C.zincD,[0,0,1]);
  for(let k=0;k<9;k++){const uu=U0+12+k*17.5;boxL(S.conc,uu,uu+2.2,WM-1.8-(k%2)*5,WM-1.8-(k%2)*5+2.2,ZSE+1.3,ZSE+2.9,C.conc,{noBot:1});}   // Lüfter/Schlote (rastgele)
  // doğu ucu u=39.9: tabanda Turm'a bitişik; dış kısım
  wall(S,[U1,W1],[U1,-43.7],[1,0],ZB,ZSE,{bay:3,rows:[]},20);wall(S,[U1,-58.3],[U1,W0],[1,0],ZB,ZSE,{bay:3,rows:[]},21);}
 /* --- 6.5 Uhrenturm: u 39,8…54,6 × w −58,3…−43,7, üst 52,4 (LoD2 56,0 m). Örtüsüz taş gövde (113/118/1016) --- */
 {const U0=39.8,U1=54.6,W0=-58.3,W1=-43.7,T=ZT,H=T-.9-ZB;
  const rel=z=>z-ZB,glass=hex('#141a20');
  const faces=[[[U0,W1],[U1,W1],[0,1]],[[U1,W1],[U1,W0],[1,0]],[[U1,W0],[U0,W0],[0,-1]],[[U0,W0],[U0,W1],[-1,0]]];
  faces.forEach(([a,b,o],fi)=>{const L=Math.hypot(b[0]-a[0],b[1]-a[1]),m=L/2,rows=[];
   const five=(zc,h,pitch,ww,sill)=>rows.push({z0:rel(zc-h/2)-.3,z1:rel(zc+h/2)+.3,ww,wy0:rel(zc-h/2),wy1:rel(zc+h/2),xs:[-2,-1,0,1,2].map(k=>m+k*pitch),glass,sill,rd:.4});
   for(const d of [19.8,25.7,31.6,37.5,43.4])five(T-d,1.4,.98,.66,true);
   for(const d of [16.2,22.7,28.6,34.5,40.4,47.5])rows.push({z0:rel(T-d)-.6,z1:rel(T-d)+.6,ww:.26,wy0:rel(T-d)-.4,wy1:rel(T-d)+.4,xs:[1.7,L-1.7],noframe:true,sill:false,glass,rd:.35});
   five(T-6.1,4.5,.86,.52,false);
   wall(S,a,b,o,ZB,T-.9,{bay:5,nv:.025,g0:ZB,rows},22+fi);foot(S,a,b,o);plinth(S,a,b,o,ZB,1.2,.18);
   segBox(st,a,b,o,0,.3,T-2.2,T-1.85,C.stoneL,{noBack:1});segBox(st,a,b,o,0,.4,T-1.15,T-.9,C.stoneL,{noBack:1});
   const tu=(b[0]-a[0])/L,tw=(b[1]-a[1])/L,P=(t,z,d)=>[a[0]+tu*t+o[0]*d,a[1]+tw*t+o[1]*d,z];
   // 5'li grupların üstünde hafif hafifletme kemeri (1016)
   for(const d of [19.8,25.7,31.6,37.5]){const zz=T-d+1.0;for(let k=0;k<12;k++){const t0=PI*k/12,t1=PI*(k+1)/12-.02;
     Q(st,P(m-Math.cos(t0)*2.6,zz+Math.sin(t0)*1.5,.04),P(m-Math.cos(t1)*2.6,zz+Math.sin(t1)*1.5,.04),P(m-Math.cos(t1)*3.0,zz+Math.sin(t1)*1.95,.04),P(m-Math.cos(t0)*3.0,zz+Math.sin(t0)*1.95,.04),mul(C.stone,k%2?.86:.94),[o[0],o[1],0]);}}
   // balkon (5 dar pencerenin altında) + konsollar + korkuluk
   {const zb=T-9.45;segBox(st,P(m-2.9,zb,0),P(m+2.9,zb,0),o,0,.95,zb,zb+.32,C.stoneL,{noBack:1});
    for(let k=0;k<6;k++){const t=m-2.6+k*1.04;segBox(st,P(t-.16,zb,0),P(t+.16,zb,0),o,0,.6,zb-.6,zb,C.stoneD,{noBack:1,noTop:1});}
    const rc=hex('#2e3236');barL(pl,P(m-2.85,zb+1.35,.9),P(m+2.85,zb+1.35,.9),.05,rc);for(let t=-2.85;t<=2.86;t+=.475)barL(pl,P(m+t,zb+.32,.9),P(m+t,zb+1.35,.9),.025,rc);}
   // saat Ø 5,5 m: koyu kadran + turuncu-kırmızı halka
   {const zk=T-13.0,r=2.75,N=40,pos=(t,rr,d)=>P(m+Math.cos(t)*rr,zk+Math.sin(t)*rr,d);
    for(let k=0;k<N;k++){const t0=k/N*PI*2,t1=(k+1)/N*PI*2;const c=pos(0,0,.12),A=pos(t0,r,.12),B=pos(t1,r,.12);
     const A3=W3(...c),B3=W3(...A),C3=W3(...B),uv=[[.25,.75],[.25+Math.cos(t0)*.25,.75+Math.sin(t0)*.25],[.25+Math.cos(t1)*.25,.75+Math.sin(t1)*.25]];
     const ux=B3[0]-A3[0],uy=B3[1]-A3[1],uz=B3[2]-A3[2],vx=C3[0]-A3[0],vy=C3[1]-A3[1],vz=C3[2]-A3[2],o3=LD(o[0],o[1],0),w1=[1,1,1];
     if((uy*vz-uz*vy)*o3[0]+(uz*vx-ux*vz)*o3[1]<0)S.decal.tri(A3,C3,B3,w1,w1,w1,[uv[0],uv[2],uv[1]]);else S.decal.tri(A3,B3,C3,w1,w1,w1,uv);
     Q(st,pos(t0,r,.16),pos(t1,r,.16),pos(t1,r+.3,.16),pos(t0,r+.3,.16),C.stoneL,[o[0],o[1],0]);}}
  });
  // düz tepe: taş korkuluk + ince metal parmaklık (yıldız yok)
  parapetRect(S,U0,U1,W0,W1,T-.9,.9,.45);
  Q(pl,[U0,W0,T-.9],[U0,W1,T-.9],[U1,W1,T-.9],[U1,W0,T-.9],C.roofDark,[0,0,1]);
  {const c=[[U0+.5,W0+.5],[U1-.5,W0+.5],[U1-.5,W1-.5],[U0+.5,W1-.5]];for(let i=0;i<4;i++){const a=c[i],b=c[(i+1)%4];barL(pl,[a[0],a[1],T+1.1],[b[0],b[1],T+1.1],.06,C.steel);for(let k=0;k<8;k++){const u=a[0]+(b[0]-a[0])*k/8,w=a[1]+(b[1]-a[1])*k/8;barL(pl,[u,w,T],[u,w,T+1.1],.035,C.steel);}}}}
 /* --- 6.6 Batı kanadı önündeki düz çatılı geçici saçak (DOP20: beyaz çatı u −61…−41, w 2…15; 66) --- */
 {boxL(S.plain,-61,-41,2,15,ZB+3.5,ZB+3.9,hex('#c9ccd0'),{top:hex('#eceff1'),bot:1});for(let u=-60.5;u<=-41.4;u+=4.75)for(const w of [2.6,14.4])boxL(S.plain,u-.1,u+.1,w-.1,w+.1,G(u,w)-.3,ZB+3.5,C.steel,{noTop:1});}
}
/* batı küpünün içi (656): tuğla duvar + beşik tonoz + iç içe iki tuğla kemer + ahşap lamel. Tuğla = taş dokusu 4× sık + kırmızı tint */
function brickVault(S,uc,r,zs,wF,wB){const st=S.stone,N=32,z0=ZB-.3;
 const brick=[.95,.55,.40];
 const bq=(a,b,c,d,k,out)=>{const uv=[a,b,c,d].map(p=>[(Math.abs(out[0])>.5?p[1]:p[0])*4,(Math.abs(out[2])>.7?p[1]:p[2])*4]);Q(st,a,b,c,d,mul(brick,k),out,uv);};
 const P=(t,rr)=>[uc+Math.cos(t)*rr,zs+Math.sin(t)*rr];
 for(const [u,d] of [[uc-r,1],[uc+r,-1]])bq([u,wF,z0],[u,wB,z0],[u,wB,zs],[u,wF,zs],.8,[d,0,0]);
 for(let i=0;i<N;i++){const t0=PI*i/N,t1=PI*(i+1)/N,A=P(t0,r),B=P(t1,r),tm=(t0+t1)/2;
  bq([A[0],wF,A[1]],[B[0],wF,B[1]],[B[0],wB,B[1]],[A[0],wB,A[1]],.55,[-Math.cos(tm),0,-Math.sin(tm)]);
  bq([A[0],wB,zs],[B[0],wB,zs],[B[0],wB,B[1]],[A[0],wB,A[1]],.62,[0,1,0]);}
 bq([uc-r,wB,z0],[uc+r,wB,z0],[uc+r,wB,zs],[uc-r,wB,zs],.7,[0,1,0]);
 // iç kemerler
 for(const [w,ri,k] of [[wF-2.6,r-.55,1.0],[wF-5.2,r-1.05,.85]]){
  for(const [u0,u1] of [[uc-r,uc-ri],[uc+ri,uc+r]])bq([u0,w,z0],[u1,w,z0],[u1,w,zs],[u0,w,zs],k,[0,1,0]);
  for(const [u,d] of [[uc-ri,1],[uc+ri,-1]])bq([u,w,z0],[u,w-.6,z0],[u,w-.6,zs],[u,w,zs],k*.7,[d,0,0]);
  for(let i=0;i<N;i++){const t0=PI*i/N,t1=PI*(i+1)/N,A=P(t0,ri),B=P(t1,ri),C0=P(t0,r),D=P(t1,r),tm=(t0+t1)/2;
   bq([A[0],w,A[1]],[B[0],w,B[1]],[D[0],w,D[1]],[C0[0],w,C0[1]],k,[0,1,0]);
   bq([A[0],w,A[1]],[B[0],w,B[1]],[B[0],w-.6,B[1]],[A[0],w-.6,A[1]],k*.6,[-Math.cos(tm),0,-Math.sin(tm)]);}}
 // ahşap lamel tavan (kemerler arasında)
 for(const [wa,wb,zz] of [[wF,wF-2.5,zs+r*.82],[wF-3.3,wF-5.1,zs+r*.68]]){const half=Math.sqrt(Math.max(0,r*r-(zz-zs)*(zz-zs)));
  Q(S.plain,[uc-half,wa,zz+.12],[uc+half,wa,zz+.12],[uc+half,wb,zz+.12],[uc-half,wb,zz+.12],hex('#3a2a1a'),[0,0,-1]);
  for(let u=uc-half+.2;u<uc+half;u+=.42)boxL(S.plain,u-.07,u+.07,wb,wa,zz-.02,zz+.1,hex('#8a6a44'),{noTop:1,bot:1});}
 // arka duvar: küçük pencereler + kapılar + merdiven
 for(const [du,z,w2,h] of [[0,ZB+9.2,1.1,1.0],[-1.9,ZB+6.6,1.0,.9],[1.9,ZB+6.6,1.0,.9],[-1.1,ZB+2.0,1.6,2.6],[1.1,ZB+2.0,1.6,2.6]])Q(S.dg,[uc+du-w2/2,wB+.05,z],[uc+du+w2/2,wB+.05,z],[uc+du+w2/2,wB+.05,z+h],[uc+du-w2/2,wB+.05,z+h],hex('#2a3238'),[0,1,0]);
 for(let i=0;i<9;i++)boxL(S.conc,uc-.6,uc+2.8,wB,wB+4.2-i*.45,ZB+i*.22-.05,ZB+(i+1)*.22,[.8,.8,.8],{noBack:1,noTop:0});
 Q(S.conc,[uc-r,wB,ZB+.04],[uc+r,wB,ZB+.04],[uc+r,wF+1,ZB+.04],[uc-r,wF+1,ZB+.04],[.6,.6,.6],[0,0,1]);}

/* ---------- 7) İskele (Sanierung): kule SW/SE yüzleri + Hauptbau ön yan ---------- */
function stepScaffold(S){
 const pl=S.plain,fn=S.fence,steel=hex('#8d9196'),plank=hex('#7a6a52');
 // Fassadengerüst (Sanierung, ANNAHME: Lage/Höhe). Ständer alle 2,5 m, Riegel alle 2 m, Belag + Bordbrett alle 4 m, Diagonalen, Planenfelder nur teilweise (Lücken = offene Felder).
 const scaf=(a,b,o,z0,z1,off,tarpFrom,seed)=>{const L=Math.hypot(b[0]-a[0],b[1]-a[1]);const du=(b[0]-a[0])/L,dw=(b[1]-a[1])/L;const n=Math.max(1,Math.round(L/2.5)),bw=L/n;
  const P=(t,z,d)=>[a[0]+du*t+o[0]*d,a[1]+dw*t+o[1]*d,z];
  for(let i=0;i<=n;i++){barL(pl,P(i*bw,z0,off),P(i*bw,z1,off),.05,steel);barL(pl,P(i*bw,z0,off+1.0),P(i*bw,z1,off+1.0),.04,steel);}
  for(let z=z0+2;z<=z1;z+=2){barL(pl,P(0,z,off),P(L,z,off),.04,steel);barL(pl,P(0,z,off+1.0),P(L,z,off+1.0),.035,steel);
   for(let i=0;i<=n;i+=2)barL(pl,P(i*bw,z,off),P(i*bw,z,off+1.0),.03,steel);
   if(Math.round((z-z0)/2)%2===0){Q(pl,P(0,z-.05,off-.05),P(L,z-.05,off-.05),P(L,z-.05,off+1.05),P(0,z-.05,off+1.05),plank,[0,0,1]);Q(pl,P(0,z,off-.05),P(L,z,off-.05),P(L,z+.15,off-.05),P(0,z+.15,off-.05),hex('#9a8460'),[o[0],o[1],0]);}
   for(let i=0;i<n;i+=2)barL(pl,P(i*bw,z-2,off+.02),P((i+1)*bw,z,off+.02),.03,steel);}
  // Netz/Plane: pro Feld (2,5 m) und Zone (6 m) deckend mit p=.62, darunter offen
  const zt=tarpFrom!=null?tarpFrom:z0+4;
  for(let i=0;i<n;i++)for(let z=zt;z<z1-.5;z+=6){if(rnd(seed*17+i*3.1+z*.7)<.38)continue;const zz1=Math.min(z1,z+6);Q(fn,P(i*bw,z,off+.12),P((i+1)*bw,z,off+.12),P((i+1)*bw,zz1,off+.12),P(i*bw,zz1,off+.12),[1,1,1],[o[0],o[1],0],FEN.tarp);}
 };
 // Turm: yalnız altta kısmi iskele (Juni 2026, 1016); Ostflanke ve Westblock küçük parçalar — Annahmen
 scaf([54.6,-43.7],[54.6,-58.3],[1,0],ZB,ZB+14,1.1,99,2);scaf([54.6,-58.3],[47,-58.3],[0,-1],ZB,ZB+18,.5,99,5);
 scaf([53,-41.3],[53,-30],[1,0],ZB,ZB+16,1.1,ZB+5,3);
 scaf([-137.7,-.2],[-121.5,-.2],[0,1],ZB,ZB+14,1.1,ZB+4,4);
}

/* ---------- 8) Kopfbahnhof: 8 ada peron, her birinde kendi alçak saçağı; rayların üstü AÇIK (1022, 310, 0000, 0001). Hol yok. ----------
 Peron/ray konumları: DOP20 (16 ray, 20 m aks). Saçak kesiti, kolon aralığı, mobilya yerleri: fotoğraftan tahmin (ANNAHME).
 wA = tampon tarafı; yeşil çelik ana bölüm w −184…−312, açık gri sade uç bölüm (Warteraum) −312…−400, sonrası açık peron. */
const HALL={u0:-118,mod:20,n:8,w0:-168,w1:-312,wEnd:-430,PT:2.7};   // PT: peron üstü (ray 1,95; DGM1 platosu 1,7)
function stepHall(S){
 const cs=S.conc,pl=S.plain,tg=S.tg,PT=HALL.PT,u0=HALL.u0,wA=HALL.w0,wB=HALL.w1,wE=HALL.wEnd,u1=u0+HALL.mod*HALL.n;
 const zr=PT-.76,wC=-184,wD=-400;
 const green=hex('#4f6b5e'),greenD=hex('#3f584c'),grey=hex('#9aa0a2'),greyL=hex('#c3c6c4'),panel=hex('#cdb993'),panelY=hex('#a8935f'),sleeper=hex('#4a4238'),weed=hex('#5d6b35');
 const flat=(a,b,wa,wb,z,col)=>Q(pl,[a,wa,z],[b,wa,z],[b,wb,z],[a,wb,z],col,[0,0,1]);
 const box=(a,b,wa,wb,z0,z1,col,o)=>boxL(pl,a,b,wb,wa,z0,z1,col,o);                 // wa > wb (tampon → dışarı)
 // dolgu/istinat duvarı: Trog ↔ Gleiskopf (zemin −4,5 → +1,7); Annahme
 {const lo=Math.min(G(u0,wA+1),G(0,wA+1),G(u1,wA+1))-1.0;boxL(cs,u0-12,u1+6,wA-2.2,wA+.6,lo,PT-.1,C.conc,{noTop:0,noBack:1});
  boxL(cs,u0-12,u1+6,wA-34,wA-2,Math.min(lo,-4.6),zr-.3,hex('#9a968c'),{noBack:1,noL:0,top:C.ballast});}
 // ray yatağı (çakıl, ton değişimli) + travers + ray + tampon
 for(let k=0;k<=HALL.n;k++){const ub=u0+k*20,a=k===0?ub-.5:ub-4.5,b=k===HALL.n?ub+.5:ub+4.5;
  for(let w=wA-2,j=0;w>wE;w-=13,j++)flat(a,b,w,Math.max(wE,w-13),zr-.1,vary(C.ballast,k*31+j,.16));
  const tr=k===0?[ub+2.25]:k===HALL.n?[ub-2.25]:[ub-2.25,ub+2.25];
  for(const tu of tr){for(let w=wA-3.2;w>wB+40;w-=.75)flat(tu-1.3,tu+1.3,w,w-.27,zr-.07,sleeper);
   for(const d of [-.7175,.7175])boxL(pl,tu+d-.035,tu+d+.035,wE,wA-2.6,zr-.1,zr+.08,C.rail,{noBot:1,noBack:1,noL:1,noR:1,top:hex('#9a9893')});
   for(const d of [-.75,.75]){box(tu+d-.09,tu+d+.09,wA-2.7,wA-3.0,zr-.1,zr+1.0,hex('#4b4f54'));barL(pl,[tu+d,wA-3,zr+.9],[tu+d,wA-4.4,zr],.07,hex('#4b4f54'));}
   box(tu-1.05,tu+1.05,wA-2.95,wA-3.2,zr+.75,zr+1.1,hex('#5c6066'));box(tu-.2,tu+.2,wA-3.19,wA-3.24,zr+.82,zr+1.04,hex('#9d2e25'),{noTop:1});}
  if(k>0&&k<HALL.n)for(let i=0;i<20;i++){const w=wA-6-rnd(k*71+i*3.1)*150,u=ub+(rnd(k*13+i*7.7)-.5)*7,r=.12+rnd(i*2.2+k)*.22;T3(pl,[u-r,w,zr-.06],[u+r,w+r*.6,zr-.06],[u,w-r*.3,zr+r],vary(weed,i+k*40,.3),[0,1,0]);}
 }
 // saçak yardımcıları: kelebek kesit (ortada alçak, ray kenarında yüksek)
 const zc=PT+4.7,ze=PT+5.9,HW=6.5,zAt=d=>zc+(ze-zc)*Math.abs(d)/HW;
 const plats=[];
 for(let k=0;k<HALL.n;k++){const a=u0+k*20+4.5,b=a+11,um=a+5.5;plats.push(um);
  // peron gövdesi, asfalt yamaları, bordür, oluklu Leitstreifen
  Q(cs,[a,wE,PT-1.4],[a,wA-2,PT-1.4],[a,wA-2,PT],[a,wE,PT],[.55,.52,.48],[-1,0,0]);Q(cs,[b,wA-2,PT-1.4],[b,wE,PT-1.4],[b,wE,PT],[b,wA-2,PT],[.55,.52,.48],[1,0,0]);
  Q(cs,[a,wA-2,PT-1.4],[b,wA-2,PT-1.4],[b,wA-2,PT],[a,wA-2,PT],[.7,.68,.64],[0,1,0]);
  const asp=hex('#85827c'),ix=[a+.6,a+1.4,um,b-1.4,b-.6];
  for(let j=0,w=wA-2;w>wE;j++){const wn=Math.max(wE,w-6.5);for(let i=0;i<ix.length-1;i++)flat(ix[i],ix[i+1],w,wn,PT,vary(asp,k*97+j*5+i,.13));w=wn;}
  for(const [e0,e1,s0,s1] of [[a,a+.6,a+.8,a+1.1],[b-.6,b,b-1.1,b-.8]]){for(let j=0,w=wA-2;w>wE;j++){const wn=Math.max(wE,w-3);flat(e0,e1,w,wn+.04,PT+.004,vary(hex('#8f8c85'),k*53+j,.12));flat(e0,e1,wn+.04,wn,PT+.004,hex('#4c4a46'));w=wn;}
   flat(s0,s1,wA-2,wE,PT+.008,hex('#c2bca8'));for(const f of [.3,.62])flat(s0+f*.3-.018,s0+f*.3+.018,wA-2,wE,PT+.011,hex('#8d887a'));}
  /* ana bölüm: yeşil çelik */
  for(const sd of [-1,1]){const ue=um+sd*HW;
   Q(pl,[um,wC,zc],[um,wB,zc],[ue,wB,ze],[ue,wC,ze],panel,[0,0,-1]);                              // alt yüz (karton/ahşap renkli panel)
   Q(pl,[um,wC,zc+.16],[um,wB,zc+.16],[ue,wB,ze+.16],[ue,wC,ze+.16],hex('#5f6466'),[0,0,1]);       // üst yüz
   for(let w=wC-1.6;w>wB;w-=3.2)Q(pl,[um+sd*.3,w,zAt(.3)-.004],[um+sd*.3,w-.09,zAt(.3)-.004],[ue,w-.09,ze-.004],[ue,w,ze-.004],vary(panel,w,.0).map(v=>v*.72),[0,0,-1]);   // panel derzi
   box(ue-.09,ue+.09,wC,wB,ze-.12,ze+.2,green,{bot:1});                                             // saçak kenar kirişi
   // cam perde: yeşil çerçeve + sık dikme; üstünde sarımsı oluklu panel
   Q(tg,[ue,wC,ze-1.75],[ue,wB,ze-1.75],[ue,wB,ze-.12],[ue,wC,ze-.12],hex('#c9d6d2'),[sd,0,0]);
   box(ue-.05,ue+.05,wC,wB,ze-1.82,ze-1.72,green,{bot:1});
   for(let w=wC;w>=wB;w-=.8)Q(pl,[ue+sd*.03,w,ze-1.75],[ue+sd*.03,w-.07,ze-1.75],[ue+sd*.03,w-.07,ze-.1],[ue+sd*.03,w,ze-.1],green,[sd,0,0]),Q(pl,[ue-sd*.03,w,ze-1.75],[ue-sd*.03,w-.07,ze-1.75],[ue-sd*.03,w-.07,ze-.1],[ue-sd*.03,w,ze-.1],green,[-sd,0,0]);
   for(let w=wC,j=0;w>wB;w-=.8,j++){const wn=Math.max(wB,w-.8),c=mul(panelY,j%2?.86:1.02);Q(pl,[ue,w,ze+.2],[ue,wn,ze+.2],[ue,wn,ze+.85],[ue,w,ze+.85],c,[sd,0,0]);Q(pl,[ue-sd*.02,wn,ze+.2],[ue-sd*.02,w,ze+.2],[ue-sd*.02,w,ze+.85],[ue-sd*.02,wn,ze+.85],c,[-sd,0,0]);}
   box(ue-.07,ue+.07,wC,wB,ze+.85,ze+.95,greenD,{bot:1});
   // boyuna çift sıra floresan
   for(let w=wC-2;w>wB+2;w-=3.4){const u=um+sd*2.3,z=zAt(2.3)-.16;Q(S.lamp,[u-.09,w,z],[u+.09,w,z],[u+.09,w-1.5,z],[u-.09,w-1.5,z],hex('#f4f7ee'),[0,0,-1]);box(u-.13,u+.13,w+.02,w-1.52,z+.005,z+.09,greyL);}}
  // enine yeşil kirişler + boyuna orta kiriş + tek sıra dörtgen kolon
  for(let w=wC-.2;w>wB;w-=6.4)for(const sd of [-1,1])barL(pl,[um,w,zc-.14],[um+sd*HW,w,ze-.14],.13,green);
  box(um-.16,um+.16,wC,wB,zc-.3,zc-.02,green,{bot:1});
  for(let w=wC-3.4;w>wB;w-=10.6){box(um-.25,um+.25,w+.25,w-.25,PT,zc-.28,hex('#5b6f5f'),{noTop:1});box(um-.33,um+.33,w+.33,w-.33,PT,PT+.22,hex('#7d7c74'));}
  /* uç bölüm: sade açık gri */
  const zg=PT+4.3;box(um-5.2,um+5.2,wB,wD,zg+.05,zg+.3,greyL,{bot:0,top:hex('#70757a')});
  Q(pl,[um-5.2,wB,zg+.05],[um-5.2,wD,zg+.05],[um+5.2,wD,zg+.05],[um+5.2,wB,zg+.05],hex('#dcdeda'),[0,0,-1]);
  for(const d of [-5.1,0,5.1])box(um+d-.12,um+d+.12,wB,wD,zg-.22,zg+.06,grey,{bot:1});
  for(let w=wB-1.4;w>wD;w-=2.9)box(um-5.2,um+5.2,w,w-.14,zg-.14,zg+.05,greyL,{bot:1});
  for(let w=wB-6;w>wD;w-=11.5)box(um-.17,um+.17,w+.17,w-.17,PT,zg-.2,grey,{noTop:1});
  for(let w=wB-3;w>wD+3;w-=4.6){const u=um+2.4;Q(S.lamp,[u-.1,w,zg-.2],[u+.1,w,zg-.2],[u+.1,w-1.4,zg-.2],[u-.1,w-1.4,zg-.2],hex('#f4f7ee'),[0,0,-1]);}
  // tabelalar: LCD (iki yön), peron numaraları, uyarı üçgeni
  const sign=(u,w,z,wd,ht,uv)=>{Q(S.decal,[u-wd/2,w+.08,z],[u+wd/2,w+.08,z],[u+wd/2,w+.08,z+ht],[u-wd/2,w+.08,z+ht],[1,1,1],[0,1,0],uv);Q(S.decal,[u+wd/2,w-.08,z],[u-wd/2,w-.08,z],[u-wd/2,w-.08,z+ht],[u+wd/2,w-.08,z+ht],[1,1,1],[0,-1,0],uv);};
  for(const w of [wC-4.5,-262]){box(um-1.55,um+1.55,w+.07,w-.07,PT+2.95,PT+3.85,hex('#1b2150'),{bot:1});sign(um,w,PT+3.02,2.95,.75,DEC.lcd);for(const d of [-1.2,1.2])barL(pl,[um+d,w,PT+3.85],[um+d,w,zc-.1],.03,C.steel);
   for(const [d,n] of [[-3.3,2*k+1],[3.3,2*k+2]]){sign(um+d,w,PT+3.6,.45,.8,DEC.num(n-1));barL(pl,[um+d,w,PT+4.4],[um+d,w,zAt(d)],.025,C.steel);}}
  for(const w of [-226,-330]){barL(pl,[um+1.6,w,PT],[um+1.6,w,PT+2.9],.055,hex('#6f857a'));sign(um+1.6,w,PT+2.05,.62,.56,DEC.warn);}
 }
 // raylar üstünden iki saçağı bağlayan yeşil kirişler
 for(let k=0;k+1<HALL.n;k++){const a=plats[k]+HW,b=plats[k+1]-HW;for(let w=wC-3.4;w>wB;w-=10.6)box(a,b,w+.14,w-.14,ze-.1,ze+.22,green,{bot:1});}
 // uzun yan yapı (DOP20: u −134…−124, w −172…−420; beyaz çatı) — Annahme H 8 m
 boxL(cs,-134,-124,-420,-172,PT-1.2,PT+8,hex('#c9c7c0'),{noBot:1,top:hex('#d8dadb')});
 if(typeof STREET_LIGHTS!=='undefined'){for(const um of plats)for(let w=wC-8;w>wD;w-=26){const p=hbfToWorld(um,w);STREET_LIGHTS.push({x:p[0],y:p[1],z:PT+4.2,type:'white',i:.8});}
  if(typeof NIGHT!=='undefined'&&NIGHT.rebuildLights)NIGHT.rebuildLights();}
 HBF.platforms=plats.map(um=>({u:um,w0:wA-2,w1:wE,z:PT}));
 hallFurniture(S,plats);
}
/* peron mobilyası: tekrarlananlar InstancedMesh (bank, küre çöp kutusu, saat gövdesi, Warteraum kabini); kadran/yazılar ortak dekal mesh'inde */
function hallFurniture(S,plats){
 const PT=HALL.PT,part=()=>new Acc(),lbox=(ac,x0,x1,y0,y1,z0,z1,col,o)=>{o=o||{};const q=(a,b,c,d,n)=>ac.quad(a,b,c,d,col,n);
  q([x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1],[0,1,0]);q([x1,y0,z0],[x0,y0,z0],[x0,y0,z1],[x1,y0,z1],[0,-1,0]);q([x0,y0,z0],[x0,y1,z0],[x0,y1,z1],[x0,y0,z1],[-1,0,0]);q([x1,y1,z0],[x1,y0,z0],[x1,y0,z1],[x1,y1,z1],[1,0,0]);
  if(!o.noTop)q([x0,y0,z1],[x0,y1,z1],[x1,y1,z1],[x1,y0,z1],[0,0,1]);};
 // yerel eksen: x = u yönü, y = −w yönü (peron boyunca)
 const bench=part(),wood=hex('#9a6a38'),leg=hex('#5b6468');
 for(let i=0;i<3;i++)lbox(bench,-.05+i*.17,.09+i*.17,-1.1,1.1,.42,.47,vary(wood,i,.12));
 for(let i=0;i<2;i++)lbox(bench,-.17,-.11,-1.1,1.1,.62+i*.2,.77+i*.2,vary(wood,i+5,.12));
 for(const y of [-.85,.85]){lbox(bench,-.19,-.11,y-.04,y+.04,0,1.0,leg);lbox(bench,-.11,.44,y-.04,y+.04,.34,.42,leg);lbox(bench,.36,.43,y-.04,y+.04,0,.34,leg);}
 const bin=part();{const N=12,prof=[[.22,0],[.42,.14],[.52,.42],[.48,.68],[.34,.86],[.001,.93]],c=hex('#3d4246');
  for(let k=0;k<N;k++){const a0=k/N*PI*2,a1=(k+1)/N*PI*2;for(let i=0;i<prof.length-1;i++){const [r0,z0]=prof[i],[r1,z1]=prof[i+1];
   bin.quad([Math.cos(a0)*r0,Math.sin(a0)*r0,z0],[Math.cos(a1)*r0,Math.sin(a1)*r0,z0],[Math.cos(a1)*r1,Math.sin(a1)*r1,z1],[Math.cos(a0)*r1,Math.sin(a0)*r1,z1],i===3?mul(c,1.7):c,[Math.cos((a0+a1)/2),Math.sin((a0+a1)/2),.4]);}}}
 const clock=part(),R=.43,N=20;   // kadran düzlemi y = sabit (tampon tarafına ve dışarı bakar)
 lbox(clock,-.05,.05,-.05,.05,0,3.5,hex('#6f857a'));lbox(clock,.04,.22,-.03,.03,3.0,3.06,hex('#6f857a'));
 for(let k=0;k<N;k++){const a0=k/N*PI*2,a1=(k+1)/N*PI*2,P=(a,y,r)=>[.62+Math.cos(a)*(r||R),y,3.02+Math.sin(a)*(r||R)],c=hex('#2f4a5c');
  clock.quad(P(a0,-.13),P(a1,-.13),P(a1,.13),P(a0,.13),c,[Math.cos((a0+a1)/2),0,Math.sin((a0+a1)/2)]);}
 const cab=part(),g=hex('#8b9095'),gd=hex('#6d7277'),gl=hex('#cfdfe4');   // Warteraum 3,4 × 9 m, ön (tampon) yüz y = 0, dışa doğru +y
 lbox(cab,-1.7,1.7,0,9,2.45,3.05,g);lbox(cab,-1.75,1.75,-.05,9.05,3.05,3.14,gd);lbox(cab,-1.7,1.7,0,9,0,.18,gd);
 for(const x of [-1.7,-.62,.58,1.62])lbox(cab,x,x+.08,0,.08,.18,2.45,g);for(const x of [-1.7,1.62])for(let y=1.45;y<=9;y+=1.5)lbox(cab,x,x+.08,y-.08,y,.18,2.45,g);
 lbox(cab,-1.7,1.7,8.9,9,.18,2.45,g);for(let y=1.2;y<8.5;y+=1.6)lbox(cab,-.9,.9,y,y+.45,.45,.55,hex('#8a2f2a'));
 const sets={bench:{ac:bench,at:[]},bin:{ac:bin,at:[]},clock:{ac:clock,at:[]},cabin:{ac:cab,at:[]}};
 plats.forEach((um,k)=>{
  for(const w of [-205,-262,-372]){sets.bench.at.push([um-1.05,w,0],[um+1.05,w,PI]);}
  for(const w of [-219,-276,-356])sets.bin.at.push([um+(k%2?1.5:-1.5),w,0]);
  for(const w of [-232,-318]){const u=um-1.9;sets.clock.at.push([u,w,0]);
   for(const [d,sd] of [[.14,1],[-.14,-1]]){const cu=u+.62,r=.39,z=PT+3.02;for(let k=0;k<16;k++){const a0=k/16*PI*2,a1=(k+1)/16*PI*2,A=W3(cu,w+d,z),B=W3(cu+Math.cos(a0)*r*sd,w+d,z+Math.sin(a0)*r),D=W3(cu+Math.cos(a1)*r*sd,w+d,z+Math.sin(a1)*r),uc=.75,vc=.75,h=.22,w1=[1,1,1];
     S.decal.tri(A,D,B,w1,w1,w1,[[uc,vc],[uc+Math.cos(a1)*h,vc+Math.sin(a1)*h],[uc+Math.cos(a0)*h,vc+Math.sin(a0)*h]]);}}}
  const cw=-332;sets.cabin.at.push([um+.9,cw,0]);const cu=um+.9;
  Q(S.decal,[cu-1.6,cw+.02,PT+2.5],[cu+1.0,cw+.02,PT+2.5],[cu+1.0,cw+.02,PT+3.0],[cu-1.6,cw+.02,PT+3.0],[1,1,1],[0,1,0],DEC.wait);
  for(const [x0,x1] of [[-1.62,-.62],[-.54,.58],[.66,1.62]])Q(S.glow,[cu+x0,cw-.06,PT+.2],[cu+x1,cw-.06,PT+.2],[cu+x1,cw-.06,PT+2.45],[cu+x0,cw-.06,PT+2.45],hex('#6f8791'),[0,1,0]);
  for(const sd of [-1,1])for(let y=0;y<6;y++){const w0=cw-y*1.5-.1,x=cu+sd*1.66;Q(S.glow,[x,w0,PT+.2],[x,w0-1.25,PT+.2],[x,w0-1.25,PT+2.45],[x,w0,PT+2.45],hex('#6f8791'),[sd,0,0]);}
 });
 SXI=sets;}
let SXI=null;
function buildInstances(mat){
 const M=new THREE.Matrix4(),q=new THREE.Quaternion(),one=new THREE.Vector3(1,1,1),p=new THREE.Vector3(),Y=new THREE.Vector3(0,1,0);
 for(const k in SXI){const {ac,at}=SXI[k];const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(ac.p,3));geo.setAttribute('normal',new THREE.Float32BufferAttribute(ac.n,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(ac.c,3));
  const m=new THREE.InstancedMesh(geo,mat,at.length);
  at.forEach(([u,w,rot],i)=>{const P=hbfToWorld(u,w);p.set(P[0],HALL.PT,-P[1]);q.setFromAxisAngle(Y,HBF_FRAME.ang+rot);M.compose(p,q,one);m.setMatrixAt(i,M);});
  m.instanceMatrix.needsUpdate=true;m.castShadow=m.receiveShadow=true;m.frustumCulled=false;   // r128: instance'lar için bounding sphere yok
  scene.add(m);HBF.meshes['i_'+k]=m;HBF.tris+=ac.count()*at.length;HBF.stats['i_'+k]=Math.round(ac.count()*at.length);}
 SXI=null;}

/* ---------- 9) Stuttgart 21 — Trog tavanı, Lichtaugen, çit, vinç ---------- */
// DOP20'den ölçülen Lichtauge merkezleri (harita xy). 27 adet: 23 standart (Ø21) + 4 düz (Ø17,5). DOP20'de ek bir 24. standart kubbe (307,572) görünüyor;
// resmi sayıya (23) uymak için atlandı (ANNAHME: ya DOP20 kubbesi ya sayı farklı).
const LA_STD=[[40,774],[59,744],[93,746],[41,714],[77,714],[111,717],[147,718],[95,685],[129,686],[163,688],[199,689],[147,656],[183,658],[217,658],[254,659],[179,628],[200,628],[237,628],[270,630],[305,631],[254,598],[288,600],[323,601]];
const LA_FLAT=[[-12,803],[-29,772],[6,775],[-11,742]];
const LA_OVAL={x:20,y:746,a:22,b:14};
function stepTrog(S){
 const cs=S.conc,pl=S.plain,tg=S.tg;
 const a=-29.45*PI/180,dx=Math.cos(a),dy=Math.sin(a),nx=-dy,ny=dx;                 // Trog ekseni
 const cx=152.57+dx*-6.8+nx*-2.3,cy=682.64+dy*-6.8+ny*-2.3,LEN=446.7,WID=80.6,ZD=-4.3;
 HBF.trog={cx:+cx.toFixed(1),cy:+cy.toFixed(1),ang:a,len:LEN,wid:WID,deckZ:ZD};
 const Pt=(s,t,z)=>[cx+dx*s+nx*t,cy+dy*s+ny*t,z];                                   // s boyuna, t enine
 // tavan levhası (gravel/beton) + kenar bordür + iç tarafa inen yan duvar (araziye gömülü)
 const hl=LEN/2,hw=WID/2,col=C.deck;
 // tavan: ızgara parçaları (araziyi tam kapatmak için 4 şerit), dikdörtgen
 pl.quad(Pt(-hl,-hw,ZD),Pt(hl,-hw,ZD),Pt(hl,hw,ZD),Pt(-hl,hw,ZD),[col,col,col,col],[0,0,1]);
 for(const [s0,s1,t0,t1,o] of [[-hl,hl,-hw,-hw,[nx*-1,ny*-1,0]],[-hl,hl,hw,hw,[nx,ny,0]],[-hl,-hl,-hw,hw,[-dx,-dy,0]],[hl,hl,-hw,hw,[dx,dy,0]]]){
  // bordür 0,7 m yüksek, 0,6 kalın; yan duvar aşağı −9 m
  const A=Pt(s0,t0,ZD),B=Pt(s1,t1,ZD),Bt=Pt(s1,t1,ZD+.7),At=Pt(s0,t0,ZD+.7),Bl=Pt(s1,t1,ZD-9),Al=Pt(s0,t0,ZD-9);
  cs.quad(At,Bt,B,A,C.conc,o);cs.quad(A,B,Bl,Al,mul(C.conc,.85),o);
  cs.quad(At,Bt,[Bt[0]-o[0]*.6,Bt[1]-o[1]*.6,Bt[2]],[At[0]-o[0]*.6,At[1]-o[1]*.6,At[2]],C.conc,[0,0,1]);}
 // Lichtaugen
 const dome=(x,y,R,flat)=>{const z0=ZD,pr=flat?null:[[R,z0],[R,z0+1.05],[R-1.5,z0+1.05],[R-1.55,z0+1.4],[R*.62,z0+2.75],[R*.3,z0+3.55],[1.1,z0+3.95],[0,z0+4.05]];
  const cc=[1.35,1.35,1.32],ring=[1.2,1.2,1.18],sh=[1.5,1.5,1.48];
  if(flat){ // düz Lichtauge: beton halka 0,7 m + cam disk + çelik ızgara
   lathe(cs,x,y,[[R,z0],[R,z0+.75],[R-1.2,z0+.75],[R-1.2,z0+.55]],20,ring);
   lathe(tg,x,y,[[R-1.2,z0+.55],[R*.4,z0+.6],[0,z0+.62]],20,hex('#6f8794'));
   for(let k=0;k<6;k++){const aa=k/6*PI;bar(pl,[x+Math.cos(aa)*(R-1.2),y+Math.sin(aa)*(R-1.2),z0+.66],[x-Math.cos(aa)*(R-1.2),y-Math.sin(aa)*(R-1.2),z0+.66],.07,C.steel);}
  }else{
   lathe(cs,x,y,pr.slice(0,3),24,ring);
   lathe(cs,x,y,pr.slice(2),24,cc,(i,s)=>((s%2)?mul(sh,.94):sh));
   for(let k=0;k<12;k++){const aa=(k+.5)/12*PI*2,ca=Math.cos(aa),sa=Math.sin(aa);
    bar(pl,[x+ca*(R-1.5),y+sa*(R-1.5),z0+1.42],[x+ca*(R*.62),y+sa*(R*.62),z0+2.78],.08,hex('#5f6368'));bar(pl,[x+ca*(R*.62),y+sa*(R*.62),z0+2.78],[x+ca*1.1,y+sa*1.1,z0+3.97],.08,hex('#5f6368'));}
   // iki halka: orta (rim at 0,62R) + üst
   for(let k=0;k<24;k++){const a0=k/24*PI*2,a1=(k+1)/24*PI*2;bar(pl,[x+Math.cos(a0)*R*.62,y+Math.sin(a0)*R*.62,z0+2.8],[x+Math.cos(a1)*R*.62,y+Math.sin(a1)*R*.62,z0+2.8],.07,hex('#5f6368'));}}};
 const LA=[];
 for(const p of LA_STD){dome(p[0],p[1],10.5,false);LA.push({x:p[0],y:p[1],r:10.5,flat:false});}
 for(const p of LA_FLAT){dome(p[0],p[1],8.75,true);LA.push({x:p[0],y:p[1],r:8.75,flat:true});}
 HBF.lichtaugen=LA;
 // oval cam çatı (DOP20: elips ≈ 44×28, eksen Trog yönünde) — Annahme: alçak elipsoid cam
 {const o=LA_OVAL,seg=28,rings=4;for(let r=0;r<rings;r++){const k0=1-r/rings,k1=1-(r+1)/rings;const z0=ZD+.4+Math.sin((r/rings)*PI/2)*3.2,z1=ZD+.4+Math.sin(((r+1)/rings)*PI/2)*3.2;
   for(let s=0;s<seg;s++){const t0=s/seg*PI*2,t1=(s+1)/seg*PI*2;
    const pp=(t,k,z)=>[o.x+(Math.cos(t)*o.a*k)*dx+(Math.sin(t)*o.b*k)*nx,o.y+(Math.cos(t)*o.a*k)*dy+(Math.sin(t)*o.b*k)*ny,z];
    const tm=(t0+t1)/2,out=[Math.cos(tm)*dx+Math.sin(tm)*nx,Math.cos(tm)*dy+Math.sin(tm)*ny,.8];
    tg.quad(pp(t0,k0,z0),pp(t1,k0,z0),pp(t1,k1,z1),pp(t0,k1,z1),hex('#7e97a4'),out);}}
  for(let s=0;s<seg;s++){const t0=s/seg*PI*2,t1=(s+1)/seg*PI*2;const pp=(t,z)=>[o.x+(Math.cos(t)*o.a)*dx+(Math.sin(t)*o.b)*nx,o.y+(Math.cos(t)*o.a)*dy+(Math.sin(t)*o.b)*ny,z];
   cs.quad(pp(t0,ZD),pp(t1,ZD),pp(t1,ZD+.5),pp(t0,ZD+.5),C.conc,[Math.cos((t0+t1)/2)*dx+Math.sin((t0+t1)/2)*nx,Math.cos((t0+t1)/2)*dy+Math.sin((t0+t1)/2)*ny,0]);}}
 // vinçler (Annahme konum: tavan kenarı, DOP20 vinç gölgeleri)
 const crane=(x,y,H,jib,yaw)=>{const z0=ZD,t=.12,mw=.65,steelc=C.crane,w=C.craneW;
  const cr=(sx,sy,z)=>[x+sx,y+sy,z];
  for(const [sx,sy] of [[-mw,-mw],[mw,-mw],[mw,mw],[-mw,mw]])bar(pl,cr(sx,sy,z0),cr(sx,sy,z0+H),t*.6,steelc);
  for(let z=z0;z<z0+H;z+=3){const k=[[-mw,-mw],[mw,-mw],[mw,mw],[-mw,mw]];for(let i=0;i<4;i++){const j=(i+1)%4;bar(pl,cr(k[i][0],k[i][1],z),cr(k[j][0],k[j][1],z+(i%2?3:0)),.045,steelc);bar(pl,cr(k[i][0],k[i][1],z),cr(k[j][0],k[j][1],z),.04,steelc);}}
  const ca=Math.cos(yaw),sa=Math.sin(yaw),jb=(s,z,t2)=>[x+ca*s-sa*(t2||0),y+sa*s+ca*(t2||0),z];
  const zt=z0+H;
  // ters ağırlık kolu + jib: üç boru kafes
  for(const s of [-.9,.9]){bar(pl,jb(-14,zt+.1,s),jb(jib,zt+.1,s*.3),.07,steelc);}
  bar(pl,jb(-14,zt+1.6,0),jb(jib,zt+.1,0),.06,steelc);bar(pl,jb(-14,zt+1.6,0),jb(-14,zt+.1,0),.05,steelc);
  for(let s=-12;s<jib;s+=3)bar(pl,jb(s,zt+.1,.7*(1-s/jib)),jb(s+3,zt+1.5,0),.04,steelc);
  const top=jb(0,zt+7,0);bar(pl,top,jb(jib,zt+.1,0),.04,w);bar(pl,top,jb(-14,zt+.1,0),.04,w);bar(pl,jb(0,zt,0),top,.12,steelc);
  // karşı ağırlık + kabin + kanca halatı
  const cwp=jb(-12.5,zt-.6,0);for(let i=0;i<3;i++)bar(pl,[cwp[0]+ca*i*.9,cwp[1]+sa*i*.9,cwp[2]],[cwp[0]+ca*i*.9,cwp[1]+sa*i*.9,cwp[2]+1.6],.55,hex('#6e7276'));
  const cb=jb(1.2,zt-1.0,1.2);bar(pl,[cb[0],cb[1],cb[2]],[cb[0],cb[1],cb[2]+1.8],.6,w);
  const hk=jb(jib*.7,zt,0);bar(pl,hk,[hk[0],hk[1],hk[2]-Math.min(H-3,22)],.018,hex('#2a2a2a'));};
 // konumlar Hbf (u,w): hepsi w<0 (Bonatzbau şantiyesi / Trog tarafı) — Arnulf-Klett-Platz yolu ve kaldırım boş
 const cr=[[-63,-36,52,48,-.65],[78,-40,58,50,2.5],[196,-60,48,44,.4],[-70,-110,50,46,1.2]];
 for(const [u,w,H,jib,yaw] of cr){const p=hbfToWorld(u,w);crane(p[0],p[1],H,jib,yaw);}
 // konteynerler (Baustelleneinrichtung, Annahme)
 {let k=0;for(const [s,t] of [[-60,-30],[-48,-30],[-36,-31],[96,-33],[108,-33],[-190,-12],[150,34]]){const p=Pt(s,t,ZD);const c=[C.cont1,C.cont2,C.cont3][k%3];const ang=a;
   const hx=6,hy=1.3,hz=2.6,ca=Math.cos(ang),sa=Math.sin(ang);
   const cc=[[-hx,-hy],[hx,-hy],[hx,hy],[-hx,hy]].map(q=>[p[0]+ca*q[0]-sa*q[1],p[1]+sa*q[0]+ca*q[1]]);
   for(let i=0;i<4;i++){const j=(i+1)%4,mx=(cc[i][0]+cc[j][0])/2-p[0],my=(cc[i][1]+cc[j][1])/2-p[1];pl.quad([cc[i][0],cc[i][1],ZD],[cc[j][0],cc[j][1],ZD],[cc[j][0],cc[j][1],ZD+hz],[cc[i][0],cc[i][1],ZD+hz],c,[mx,my,0]);}
   pl.quad([cc[0][0],cc[0][1],ZD+hz],[cc[1][0],cc[1][1],ZD+hz],[cc[2][0],cc[2][1],ZD+hz],[cc[3][0],cc[3][1],ZD+hz],mul(c,1.08),[0,0,1]);k++;}}
}

/* ---------- 9b) S21 giriş kabuğu (Gitterschale, 1006/1016): üçgen ızgaralı cam-çelik, yüksek ağız → yere inen uç.
 Yer/yön DOP20'den; biçim ve 9,5 m yükseklik Annahme. ---------- */
function stepShell(S){
 const UC=59,WM=-60,A=13,LEN=17,HT=9.5,NS=18,NT=9;
 let z0=1e9;for(const [u,w] of [[UC-A,WM],[UC+A,WM],[UC,WM-LEN],[UC,WM]])z0=Math.min(z0,Math.max(G(u,w),-4.3));
 const P=(i,j)=>{const t=j/NT,th=PI*i/NS,a=A*Math.sqrt(1-.93*t*t),h=HT*(1-Math.pow(t,1.7))*(1-.0*t)+.55;
  return [UC-Math.cos(th)*a,WM-t*LEN,z0+.7+Math.sin(th)*h];};
 const st=hex('#e4e7e8'),gl=hex('#8fb0bd');
 for(let j=0;j<NT;j++)for(let i=0;i<NS;i++){const a=P(i,j),b=P(i+1,j),c=P(i+1,j+1),d=P(i,j+1);
  const out=[(a[0]+c[0])/2-UC,-.3,(a[2]+c[2])/2-z0];
  Q(S.tg,a,b,c,d,gl,out);
  barL(S.plain,a,b,j?.07:.3,st);barL(S.plain,a,d,.07,st);barL(S.plain,(i+j)%2?a:b,(i+j)%2?c:d,.055,st);
  if(i===NS-1)barL(S.plain,b,c,.12,st);if(j===NT-1)barL(S.plain,d,c,.12,st);
  if(i===0){barL(S.plain,a,d,.14,st);}}
 // taban duvarı
 for(let j=0;j<NT;j++)for(const i of [0,NS]){const a=P(i,j),b=P(i,j+1);Q(S.conc,[a[0],a[1],z0-.4],[b[0],b[1],z0-.4],[b[0],b[1],b[2]],[a[0],a[1],a[2]],C.conc,[i?1:-1,0,0]);}
 {const a=P(0,NT),b=P(NS,NT);Q(S.conc,[a[0],a[1],z0-.4],[b[0],b[1],z0-.4],[b[0],b[1],z0+.7],[a[0],a[1],z0+.7],C.conc,[0,-1,0]);}
 // ağızda ince siyah dikmeler (1006)
 for(let k=1;k<6;k++){const u=UC-A+2*A*k/6,h=(HT+.55)*Math.sqrt(1-Math.pow((u-UC)/A,2));boxL(S.plain,u-.12,u+.12,WM-.35,WM-.15,z0,z0+.55+h,hex('#24282c'),{noTop:1});}
 HBF.shell={u:UC,w:WM,width:2*A,len:LEN,h:HT};}

/* ---------- 10) Bauzaun (alfa dokulu şerit) ---------- */
function fenceRun(S,id,pts,h,closed){const fn=S.fence,pl=S.plain;const P=pts.slice();if(closed)P.push(P[0]);
 const run=[];let tot=0;for(let i=0;i<P.length-1;i++){const L=Math.hypot(P[i+1][0]-P[i][0],P[i+1][1]-P[i][1]);const n=Math.max(1,Math.round(L/3.5));for(let k=0;k<n;k++){const t0=k/n,t1=(k+1)/n;
   const x0=P[i][0]+(P[i+1][0]-P[i][0])*t0,y0=P[i][1]+(P[i+1][1]-P[i][1])*t0,x1=P[i][0]+(P[i+1][0]-P[i][0])*t1,y1=P[i][1]+(P[i+1][1]-P[i][1])*t1;
   const g0=hAt(x0,y0),g1=hAt(x1,y1);run.push([x0,y0,g0,x1,y1,g1]);}tot+=L;}
 for(const [x0,y0,g0,x1,y1,g1] of run){const out=[-(y1-y0),x1-x0,0];
  const uv=[[0.002,0],[0.498,0],[0.498,1],[0.002,1]];
  fn.quad([x0,y0,g0-.05],[x1,y1,g1-.05],[x1,y1,g1+h],[x0,y0,g0+h],[1,1,1],out,uv);fn.quad([x1,y1,g1-.05],[x0,y0,g0-.05],[x0,y0,g0+h],[x1,y1,g1+h],[1,1,1],[-out[0],-out[1],0],[[0.498,0],[0.002,0],[0.002,1],[0.498,1]]);
}
 HBF.fences.push({id,pts:pts.map(p=>[+p[0].toFixed(1),+p[1].toFixed(1)]),h,closed:!!closed,len:Math.round(tot)});}
function stepFence(S){
 const T=HBF.trog;if(!T)return;const dx=Math.cos(T.ang),dy=Math.sin(T.ang),nx=-dy,ny=dx,hl=T.len/2+3,hw=T.wid/2+3;
 const Pt=(s,t)=>[T.cx+dx*s+nx*t,T.cy+dy*s+ny*t];
 fenceRun(S,'trog',[Pt(-hl,-hw),Pt(hl,-hw),Pt(hl,hw),Pt(-hl,hw)],2.0,true);
 // Bonatzbau Sanierungs-Zaun (Annahme): ön sol bölüm (provizyon kulübe + iskele çevresi)
 const L=(u,w)=>hbfToWorld(u,w);
 fenceRun(S,'sanierung-vorplatz',[L(-85,2),L(-85,18),L(-34,18),L(-34,2)],2.0,false);
 fenceRun(S,'turm-sperre',[L(58,-40),L(58,-58),L(76,-58),L(76,-40)],2.0,false);
 fenceRun(S,'westkubus',[L(-122,4.5),L(-122,7.5),L(-103,7.5),L(-103,4.5)],2.0,false);
 fenceRun(S,'kolonnade',[L(-104,3),L(-86,3)],2.0,false);fenceRun(S,'kolonnade2',[L(-34,3),L(-2,3)],2.0,false);
}

/* ---------- 11) Platz: Klett-Passage cam saçakları, çıkış levhaları, Steg ---------- */
function stepPlatz(S){
 const pl=S.plain,tg=S.tg,st=S.stone,gl=S.dg;void st;
 // cam saçak: kuzey-güney uzanan 3 nefli iskelet (Annahme: DOP20'de uzun şeritli cam çatı)
 const canopy=(u0,u1,w0,w1,hh,ribAlongW,name)=>{const gz=G((u0+u1)/2,(w0+w1)/2);const z0=gz;const n=Math.max(2,Math.round((ribAlongW?(u1-u0):(w1-w0))/1.6));
  // kenar bordür (korkuluk) + merdiven ağzı karanlık zemin
  boxL(S.conc,u0-.3,u1+.3,w0-.3,w0,z0,z0+.9,C.conc,{noBot:1,noTop:0});boxL(S.conc,u0-.3,u1+.3,w1,w1+.3,z0,z0+.9,C.conc,{noBot:1});boxL(S.conc,u0-.3,u0,w0,w1,z0,z0+.9,C.conc,{noBot:1});boxL(S.conc,u1,u1+.3,w0,w1,z0,z0+.9,C.conc,{noBot:1});
  // çelik çerçeve: pitch çatı (kenarlarda alçak, ortada yüksek)
  const zE=z0+hh,zR=z0+hh+1.6;
  if(ribAlongW){ // nervürler w boyunca, çatı u'da beşik
   for(let i=0;i<=n;i++){const u=u0+(u1-u0)*i/n;const f=Math.abs((u-(u0+u1)/2)/((u1-u0)/2));const zz=zR-(zR-zE)*f;barL(pl,[u,w0,zz],[u,w1,zz],.07,C.steel);if(i%4===0)barL(pl,[u,w0,z0+.9],[u,w0,zz],.1,C.steel),barL(pl,[u,w1,z0+.9],[u,w1,zz],.1,C.steel);}
   Q(tg,[u0,w0,zE],[u0,w1,zE],[(u0+u1)/2,w1,zR],[(u0+u1)/2,w0,zR],hex('#9db4c0'),[-.3,0,1]);Q(tg,[u1,w1,zE],[u1,w0,zE],[(u0+u1)/2,w0,zR],[(u0+u1)/2,w1,zR],hex('#9db4c0'),[.3,0,1]);
  }else{
   for(let i=0;i<=n;i++){const w=w0+(w1-w0)*i/n;const f=Math.abs((w-(w0+w1)/2)/((w1-w0)/2));const zz=zR-(zR-zE)*f;barL(pl,[u0,w,zz],[u1,w,zz],.07,C.steel);if(i%4===0)barL(pl,[u0,w,z0+.9],[u0,w,zz],.1,C.steel),barL(pl,[u1,w,z0+.9],[u1,w,zz],.1,C.steel);}
   Q(tg,[u0,w0,zE],[u1,w0,zE],[u1,(w0+w1)/2,zR],[u0,(w0+w1)/2,zR],hex('#9db4c0'),[0,-.3,1]);Q(tg,[u1,w1,zE],[u0,w1,zE],[u0,(w0+w1)/2,zR],[u1,(w0+w1)/2,zR],hex('#9db4c0'),[0,.3,1]);}
  return {z0,zE,zR};};
 canopy(-52,-11,48.5,66,3.3,true,'sued');                    // DOP20: u −52…−11, w 48…66 (nervürler w boyunca; çatı w'da beşik)
 canopy(-75,-30,15,21.5,3.0,true,'nord');
 // doğu köşe girişi: küçük cam+beton pavyon (DOP20 u 42…56, w 45…54)
 {const z0=G(49,50);boxL(S.conc,42,56,45.5,54,z0,z0+3.3,C.conc,{noBot:1,top:hex('#3b4045')});Q(gl,[43,45.45,z0+.6],[55,45.45,z0+.6],[55,45.45,z0+2.6],[43,45.45,z0+2.6],C.glassB,[0,-1,0]);}
 // "U" levhaları (generic U-Bahn işareti: ubahnSignTex varsa) — ayrı mesh
 // Fernwanderweg tüneli (eski beyaz Steg'in yerine): hbf_halle.js, HBF_GLEISE
}

/* ---------- 12) Orkestrasyon ---------- */
const STEPS=[['bonatz',stepBonatz],['scaffold',stepScaffold],['hall',stepHall],['trog',stepTrog],['shell',stepShell],['fence',stepFence],['platz',stepPlatz]];
let SX=null,built=false,stepI=0,mats=null;
function makeMats(){
 const stoneTex=TXS;stoneTex.anisotropy=8;   // canvas-Muschelkalk (drawAshlar); assets/models/hbf_muschelkalk.jpg nicht mehr benutzt
 const m={
  stone:new THREE.MeshStandardMaterial({vertexColors:true,map:stoneTex,bumpMap:TXSB,bumpScale:.28,roughness:.93,metalness:0}),
  conc:new THREE.MeshStandardMaterial({vertexColors:true,map:TXC,roughness:.95,metalness:0}),
  plain:new THREE.MeshLambertMaterial({vertexColors:true}),
  dg:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.14,metalness:.4}),
  win:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.12,metalness:.45}),          // Fenster: Nachtlicht je Fenster-ID (aWid)
  glow:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.2,metalness:.25,emissive:0x000000}),   // Haupteingang/Schalterhalle: nachts immer hell
  lamp:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.5,metalness:0,emissive:0x000000}),   // Hallenleuchten
  tg:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.1,metalness:.3,transparent:true,opacity:.62,depthWrite:false}),
  decal:new THREE.MeshStandardMaterial({vertexColors:true,map:TXD,roughness:.55,metalness:0,emissive:0x000000}),
  fence:new THREE.MeshLambertMaterial({vertexColors:true,map:TXF,alphaTest:.5,side:THREE.DoubleSide})};
 m.decal.emissiveMap=TXD;
 if(typeof NIGHT!=='undefined'){try{NIGHT.emissiveAtNight(m.decal,0xffffff,.75,'night');NIGHT.emissiveAtNight(m.glow,0xff9a48,.5,'night');NIGHT.emissiveAtNight(m.lamp,0xffe3a8,.9,'night');
  NIGHT.windowGlow(m.win,{idAttr:'aWid',frac:.34,warm:true});
  {const pv=m.win.onBeforeCompile,pk=m.win.customProgramCacheKey.bind(m.win);m.win.onBeforeCompile=function(sh,r){pv.call(this,sh,r);sh.fragmentShader=sh.fragmentShader.replace('vec3(vWgId,7.0,3.0)','vec3(floor(vWgId+0.5),7.0,3.0)');};m.win.customProgramCacheKey=()=>pk()+'|wgr';m.win.needsUpdate=true;}   // ID-Rundung gegen Interpolationsrauschen
 }catch(e){console.warn('hbf nacht',e);}}
 for(const k in m){try{if(typeof NIGHT!=='undefined'&&NIGHT.patchMat)NIGHT.patchMat(m[k]);}catch(e){}}
 return m;}
function finish(){
 const M2=mats,ms=HBF.meshes;
 ms.stone=SX.stone.build(M2.stone,true,true);ms.conc=SX.conc.build(M2.conc,true,true);ms.plain=SX.plain.build(M2.plain,true,true);
 ms.dg=SX.dg.build(M2.dg,false,true);ms.win=SX.win.build(M2.win,false,true);ms.glow=SX.glow.build(M2.glow,false,true);ms.lamp=SX.lamp.build(M2.lamp,false,false);ms.tg=SX.tg.build(M2.tg,false,false);ms.decal=SX.decal.build(M2.decal,false,true);ms.fence=SX.fence.build(M2.fence,false,true);
 if(ms.tg)ms.tg.renderOrder=3;
 for(const k in SX)HBF.stats[k]=Math.round(SX[k].count());
 SX=null;if(SXI)buildInstances(M2.plain);HBF.ready=true;
 console.log('hbf: model hazır —',Math.round(HBF.tris),'üçgen,',Object.values(ms).filter(Boolean).length,'mesh,',Math.round(HBF.ms),'ms');}
function buildStep(){
 if(!SX){mats=makeMats();SX={};for(const k of ['stone','conc','plain','dg','tg','decal','fence','win','glow','lamp'])SX[k]=new Acc(k==='win');}
 const t0=performance.now();const [nm,fn]=STEPS[stepI++];
 try{fn(SX);}catch(e){console.warn('hbf adım hatası',nm,e);}
 HBF.steps.push(nm);HBF.ms+=performance.now()-t0;
 if(stepI>=STEPS.length){finish();built=true;}}

/* ---------- 13) LoD2 gizleme (ext chunk meshleri; chunk yeniden yüklenince tekrarlanır) ---------- */
const TARGET_CH=['3_2','4_2','4_1'];
const isHbfBld=b=>{if(b.n==='Hauptbahnhof 6')return true;   // 2,7 m'lik LoD2 kutusu ray üstüne düşüyor
 if(!b.fp||!b.fp.length||b.h<10)return false;if(!/^Arnulf-Klett-Platz/.test(b.n||''))return false;
 let sx=0,sy=0,n=0;for(const f of b.fp)for(let k=0;k<f.length;k+=2){sx+=f[k];sy+=f[k+1];n++;}const l=hbfToLocal(sx/n,sy/n);return l[0]>-140&&l[0]<60&&l[1]>-66&&l[1]<16;};
const cntT=(f,zo)=>{const pts=[];for(let k=0;k<f.length;k+=3)pts.push(new THREE.Vector3(f[k],f[k+1],f[k+2]+zo));return triangulate(pts).tris.length*3;};
const PROXY=[];                                // chunk id → görünmez vekil mesh (kamera çarpışması)
function makeProxy(C,idx){const P=[];for(const bi of idx){const b=C.d.buildings[bi];for(const list of [b.w,b.r])for(const f of list){const pts=[];for(let k=0;k<f.length;k+=3)pts.push(new THREE.Vector3(f[k],f[k+1],f[k+2]+b.z));
  const {tris}=triangulate(pts);for(const t of tris)for(const i of t)P.push(pts[i].x,pts[i].z,-pts[i].y);}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.computeBoundingSphere();
 const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));m.updateMatrixWorld(true);m.matrixAutoUpdate=false;return m;}
function hideIn(C){
 const L=C.d.buildings,idx=[];for(let i=0;i<L.length;i++)if(isHbfBld(L[i]))idx.push(i);
 if(!idx.length){C.wm.userData.hbfHid=C.rm.userData.hbfHid=true;return;}
 const set=new Set(idx),wp=C.wm.geometry.attributes.position,rp=C.rm.geometry.attributes.position;let wi=0,ri=0;const wr=[],rr=[];
 try{for(let bi=0;bi<L.length;bi++){const b=L[bi],h=set.has(bi);for(const f of b.w){const n=cntT(f,b.z);if(h)wr.push([wi,n]);wi+=n;}for(const f of b.r){const n=cntT(f,b.z);if(h)rr.push([ri,n]);ri+=n;}}}catch(e){wi=-1;}
 const collapse=(attr,list)=>{const a=attr.array;for(const [s,n] of list)for(let i=s+1;i<s+n;i++){a[i*3]=a[s*3];a[i*3+1]=a[s*3+1];a[i*3+2]=a[s*3+2];}attr.needsUpdate=true;};
 if(wi===wp.count&&ri===rp.count){collapse(wp,wr);collapse(rp,rr);}
 else{ // yedek: üçgen sayımı tutmadı → footprint kenarına/içine düşen üçgenleri uzamsal gizle
  console.warn('hbf: LoD2 üçgen sayımı tutmadı, uzamsal gizleme');
  const fps=idx.map(i=>L[i].fp).flat();
  const near=(x,y)=>{for(const f of fps){if(pipX(f,x,y))return true;for(let i=0,j=f.length-2;i<f.length;j=i,i+=2){const ax=f[j],ay=f[j+1],bx=f[i],by=f[i+1],dx=bx-ax,dy=by-ay,t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1)));if(Math.hypot(ax+dx*t-x,ay+dy*t-y)<.8)return true;}}return false;};
  for(const attr of [wp,rp]){const a=attr.array;for(let t=0;t<attr.count;t+=3){const cx=(a[t*3]+a[t*3+3]+a[t*3+6])/3,cy=-(a[t*3+2]+a[t*3+5]+a[t*3+8])/3;
   if(near(cx,cy))for(let k=1;k<3;k++){a[(t+k)*3]=a[t*3];a[(t+k)*3+1]=a[t*3+1];a[(t+k)*3+2]=a[t*3+2];}}attr.needsUpdate=true;}}
 C.wm.userData.hbfHid=C.rm.userData.hbfHid=true;
 if(!PROXY[C.id]&&C.id!=='4_1'){try{PROXY[C.id]=makeProxy(C,idx);}catch(e){console.warn('hbf proxy',e);}}
 for(const i of idx){if(!HBF.hidden.some(h=>h.chunk===C.id&&h.index===i))HBF.hidden.push({chunk:C.id,index:i,name:L[i].n,h:L[i].h});}
 if(typeof LANDMARKS!=='undefined')LANDMARKS.hidden=(LANDMARKS.hidden||[]).concat(['Hbf '+C.id]);}
function pipX(f,x,y){let c=false;for(let i=0,j=f.length-2;i<f.length;j=i,i+=2){const xi=f[i],yi=f[i+1],xj=f[j],yj=f[j+1];if(((yi>y)!==(yj>y))&&(x<(xj-xi)*(y-yi)/(yj-yi)+xi))c=!c;}return c;}

/* ---------- 14) EXT_WORLD kancaları ---------- */
const NEED=['3_2','4_2','3_1','4_1'];
let acc=0;
const _upd=EXT_WORLD.update;
EXT_WORLD.update=function(dt){_upd.apply(this,arguments);
 if(!window.__settings||!__settings.ext)return;
 acc+=dt||0.016;
 // 1) LoD2 gizleme (yeni kurulan chunk meshleri)
 if(acc>0.2||!built){const ch=EXT_WORLD.chunks;for(const id of TARGET_CH){const C=ch.get(id);if(C&&C.wm&&C.rm&&C.d&&C.has&&C.has.bld&&!C.wm.userData.hbfHid){try{hideIn(C);}catch(e){console.warn('hbf gizleme hatası',e);C.wm.userData.hbfHid=C.rm.userData.hbfHid=true;}}}if(acc>0.2)acc=0;}
 // 2) kurulum: gerekli chunk arazileri hazır olunca, kare başına bir adım
 if(!built){const ch=EXT_WORLD.chunks;let ok=true;for(const id of NEED){const C=ch.get(id);if(!C||!C.h){ok=false;break;}}
  if(ok&&(stepI>0||(P&&Math.hypot(P.x-60,P.y-640)<1500)))buildStep();}};
// kamera çarpışması: gizlenen binaların vekil meshleri
const _rm=EXT_WORLD.rayMeshes;
EXT_WORLD.rayMeshes=function(x,y,rad){const out=_rm.apply(this,arguments);if(Math.hypot(x-60,y-650)<rad+150)for(const id in PROXY)if(PROXY[id])out.push(PROXY[id]);return out;};
HBF.rebuildHide=()=>{for(const id of TARGET_CH){const C=EXT_WORLD.chunks.get(id);if(C&&C.wm){C.wm.userData.hbfHid=false;}}};
})();
