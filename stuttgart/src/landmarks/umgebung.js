/* Çevre binaları (landmark ajanı): Schlossplatz çevresindeki LoD2 kutularının yerine detaylı mesh.
 ---------------------------------------------------------------------------------------------------
 Yöntem: plan ve yükseklik DEĞİŞMEZ (data/map.js LoD2 duvar/çatı poligonları). Her duvar poligonundan
   cephe ritmi (kat çizgileri, pencere + söve, korniş, pilastr, zemin kat vitrin/rustika, tabela, tente),
   her çatı poligonundan çatı malzemesi (kiremit/kurşun-bakır/arduvaz/düz) + çatı penceresi + baca üretilir.
 Mevcut LoD2 üçgenleri (walls/roofs, buildings.js) bu binalar için sıfır alana indirilir (schlossplatz.js
   ile aynı sayım yöntemi); kamera çarpışması için gizli LoD2 vekil mesh'i LANDMARKS.colliders'a eklenir.
 Hepsi birleştirilmiş birkaç mesh (≈10 draw call). Gece pencere ışığı: NIGHT.windowGlow.
 Kaynaklar: LoD2 (konum, yükseklik, çatı eğimi), DOP20 (çatı rengi sınıfı: kiremit/bakır/arduvaz).
 Fotoğraf yok: sütun/pencere sayısı, kat sayısı ve renkler TAHMİNDİR (SPEC içindeki 'chk' notları = doğrulanmalı).
 Bkz. docs yok; rapor ana oturuma verildi. */
const UMG={tris:0,hidden:[],built:[],mesh:{}};
(function(){
 if(typeof M==='undefined'||typeof walls==='undefined')return;
 if(/[?&]noumg/.test(location.search))return;
 const B=M.buildings,PI=Math.PI;
 const fract=v=>v-Math.floor(v),rnd=i=>fract(Math.sin(i*12.9898+78.233)*43758.5453);
 const _t0=performance.now();
 const hex=h=>{const v=parseInt(h.slice(1),16);return [(v>>16&255)/255,(v>>8&255)/255,(v&255)/255];};
 const mul=(c,k)=>[Math.min(1,c[0]*k),Math.min(1,c[1]*k),Math.min(1,c[2]*k)];
 const hashS=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return (h>>>0)/4294967296;};

 /* ---------- 1) hangi binalar (SPEC) ---------- */
 // chk: doğrulanmalı notu. kind: cephe/çatı tarzı. Renkler sRGB hex (DOP20 çatı sınıfı + genel bilgi).
 const SPEC=[
  {i:282,id:'Altes Schloss',gr:'rust',gh:4.6,fh:4.3,bay:3.6,wall:'#dccfae',stone:'#d9d0ba',win:{w:.46,h:.62,sill:.95,sur:'stone',ped:0},str:'all',cor:{h:.45,d:.5},
   roof:{m:'tile',c:'#9a5843',dor:{every:5.2,w:1.2,rows:1},chim:3},
   chk:'Renaissance saray; köşe kuleleri LoD2 çatısından; pencere aksı/kat sayısı tahmin'},
  {i:173,id:'Alte Kanzlei',gr:'rust',gh:4.3,fh:4.0,bay:3.3,wall:'#e2c98f',stone:'#e8dcc0',win:{w:.44,h:.6,sill:.9,sur:'stone'},str:'all',cor:{h:.4,d:.45},
   roof:{m:'tile',c:'#a35a43',dor:{every:4.4,w:1.1,rows:1},chim:2},chk:'okr sıva (FAC_KNOWN); kat/pencere sayısı tahmin'},
  {i:272,id:'Prinzenbau',gr:'rust',gh:4.5,fh:4.4,bay:3.5,wall:'#e4d8bd',stone:'#ece3cc',win:{w:.46,h:.62,sill:.95,sur:'stone',ped:1},str:'all',cor:{h:.5,d:.6},pil:{every:3,w:.55},
   roof:{m:'tile',c:'#9d5942',dor:{every:5.0,w:1.2,rows:1},chim:2},chk:'Nette 1715 İtalyan cephe (kaynak: ana oturum); pilastr/alınlık düzeni tahmin'},
  {i:259,id:'Fruchtkasten',gr:'plain',gh:3.2,fh:3.7,bay:3.4,wall:'#cdb98f',stone:'#d8c8a2',win:{w:.36,h:.5,sill:1.0,sur:'plain'},str:'first',cor:{h:.3,d:.3},
   roof:{m:'tile',c:'#9b5b45',dor:{every:3.2,w:.9,rows:2},chim:2},chk:'tahıl ambarı: dik çatı + çok sıralı çatı penceresi; renk/pencere tahmin'},
  {i:288,id:'Königstraße 7',gr:'shop',gh:4.8,fh:3.6,bay:3.2,wall:'#d6c9ad',stone:'#cfc2a4',win:{w:.52,h:.64,sill:.85,sur:'band'},str:'first',cor:{h:.5,d:.55},pil:{every:2,w:.5},
   roof:{m:'slate',c:'#5b5f66',dor:{every:6,w:1.2,rows:1},chim:2},chk:'Schlossplatz kuzey cephe; kimlik doğrulanmalı (Marquardtbau/Königin-Olga-Bau?)'},
  {i:316,id:'Königstraße 7A',gr:'shop',gh:4.6,fh:3.5,bay:3.2,wall:'#d4c8ae',stone:'#cbbf9f',win:{w:.52,h:.64,sill:.85,sur:'band'},str:'first',cor:{h:.45,d:.5},
   roof:{m:'copper',c:'#6f9c88'},chk:'çatı: DOP20 yeşilimsi=bakır'},
  {i:66,id:'Königstraße 9',gr:'shop',gh:4.8,fh:3.6,bay:3.3,wall:'#d5c9ad',stone:'#cabd9d',win:{w:.5,h:.64,sill:.85,sur:'band'},str:'first',cor:{h:.5,d:.55},pil:{every:2,w:.5},
   roof:{m:'copper',c:'#709c89',dor:{every:5.5,w:1.2,rows:1}},chk:'FAC_KNOWN: Königin-Olga-Bau (emin değil)'},
  {i:131,id:'Bolzstraße 2',gr:'shop',gh:4.6,fh:3.5,bay:3.2,wall:'#d8ccb2',stone:'#cfc3a5',win:{w:.52,h:.64,sill:.85,sur:'band'},str:'first',cor:{h:.45,d:.5},
   roof:{m:'copper',c:'#73a08c'},chk:'kuzey blok; çatı bakır sınıfı'},
  {i:195,id:'Landtag',gr:'none',gh:4.6,fh:3.8,bay:3.9,wall:'#bdb8ae',stone:'#c9c5bb',win:{w:.78,h:.74,sill:.55,sur:'grid'},str:'all',cor:{h:.5,d:.6},
   roof:{m:'flat',c:'#8c8a88'},chk:'1961 modernist beton-cam; ızgara aralığı tahmin'},
 ];
 // genel şehir binaları (kimlik doğrulanmadı): LoD2 plan/yükseklik gerçek; cephe tarzı, renk, çatı sınıfı DOP20'den/hash'ten
 const GPAL=[['#d9cdb0','#cfc3a4'],['#e3d6b8','#d6cab0'],['#cfc6b4','#c4bba6'],['#dcd0b6','#d2c6a8'],['#e6dcc6','#d9cfb6']];
 const GEN=(i,id,rm,rc,o)=>{o=o||{};const h=hashS(id+i),pal=GPAL[Math.floor(h*GPAL.length)];
  return Object.assign({i,id,gr:o.gr||'shop',gh:4.6,fh:o.fh||3.5,bay:3.1+h*0.5,wall:pal[0],stone:pal[1],win:{w:.5,h:.64,sill:.85,sur:h<.5?'band':'stone'},str:'first',cor:{h:.45,d:.5},
   roof:{m:rm,c:rc,dor:rm==='tile'||rm==='slate'?{every:5,w:1.15,rows:1}:null,chim:rm==='tile'?2:0},chk:'genel cephe (kimlik doğrulanmadı); plan/yükseklik LoD2, çatı sınıfı DOP20'},o.x||{});};
 SPEC.push(
  GEN(111,'Königstraße 22','slate','#6b6f76'),GEN(340,'Königstraße 20','slate','#6a6c72'),GEN(345,'Königstraße 18','flat','#8a8a88'),
  GEN(347,'Königstraße 16','flat','#8a8988'),GEN(349,'Königstraße 14','slate','#686b70'),
  GEN(24,'Königstraße 15','tile','#9a5c4a'),GEN(215,'Königstraße 17','slate','#686a70'),GEN(286,'Königstraße 11','tile','#9c5e4d'),GEN(240,'Königstraße 30','flat','#8c8b8a'),
  GEN(85,'Bolzstraße 4','tile','#9b5a4c'),GEN(248,'Bolzstraße 6','tile','#985c4f'),GEN(330,'Bolzstraße 8','tile','#9c5f52'),
  {i:270,id:'Stadtpalais (Konrad-Adenauer-Str. 2)',gr:'rust',gh:4.6,fh:4.6,bay:3.6,wall:'#e5dcc2',stone:'#eee6d2',win:{w:.44,h:.62,sill:.95,sur:'stone',ped:1},str:'all',cor:{h:.5,d:.6},pil:{every:3,w:.6},
   roof:{m:'slate',c:'#62666d'},chk:'klasik cephe (FAC_KNOWN: Wilhelmspalais); Freitreppe/çınar sırası/istinat duvarı EKLENMEDİ (konum doğrulanmalı); Schlossplatz sütununa ~400 m'},
  GEN(264,'Dorotheenstraße 2','tile','#9a5c4e',{gr:'rust',gh:4.2,fh:4.0})
 );

 if(window.KOENIG)for(let k=SPEC.length-1;k>=0;k--)if([288,316,240,24,215,340,345,347,349].includes(SPEC[k].i))SPEC.splice(k,1);   // Königstraße: koenigstrasse.js
 /* ---------- 2) yardımcılar ---------- */
 const ringsOf=b=>b.fp||[];
 function pipR(f,x,y){let c=false;for(let i=0,j=f.length-2;i<f.length;j=i,i+=2){const xi=f[i],yi=f[i+1],xj=f[j],yj=f[j+1];if(((yi>y)!==(yj>y))&&(x<(xj-xi)*(y-yi)/(yj-yi)+xi))c=!c;}return c;}
 const BBX=B.map(b=>{let a=1e9,c=-1e9,d=1e9,e=-1e9;for(const f of ringsOf(b))for(let k=0;k<f.length;k+=2){a=Math.min(a,f[k]);c=Math.max(c,f[k]);d=Math.min(d,f[k+1]);e=Math.max(e,f[k+1]);}return [a,c,d,e];});
 const solidOf=(bi,x,y)=>{const bb=BBX[bi];if(x<bb[0]||x>bb[1]||y<bb[2]||y>bb[3])return false;let c=false;for(const f of ringsOf(B[bi]))if(pipR(f,x,y))c=!c;return c;};
 const solidAny=(x,y,skip)=>{for(let i=0;i<B.length;i++){if(i===skip)continue;if(solidOf(i,x,y))return true;}return false;};
 function poly2in(P,u,z){let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>z)!==(b[1]>z)&&u<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c;}return c;}

 /* ---------- 3) dokular (küçük, canvas) ---------- */
 function ctex(w,h,draw,rep){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.encoding=THREE.sRGBEncoding;t.anisotropy=4;t.repeat.set(rep[0],rep[1]);return t;}
 const grain=(g,w,h,base,amp,n)=>{g.fillStyle=base;g.fillRect(0,0,w,h);for(let i=0;i<n;i++){const v=Math.floor(128+(rnd(i*3.1)-.5)*amp);g.fillStyle=`rgba(${v},${v},${v},0.35)`;g.fillRect(Math.floor(rnd(i*1.7+4)*w),Math.floor(rnd(i*2.9+9)*h),1+Math.floor(rnd(i)*2),1+Math.floor(rnd(i+3)*2));}};
 const TX={
  plaster:ctex(128,128,(g,w,h)=>{grain(g,w,h,'#f2f2f2',60,900);},[.5,.5]),
  ashlar:ctex(256,256,(g,w,h)=>{g.fillStyle='#f0f0f0';g.fillRect(0,0,w,h);for(let r=0;r<4;r++){const y=r*64;for(let k=0;k<2;k++){const x=((r&1)?32:0)+k*128;const v=232+Math.floor(rnd(r*7+k)*22);g.fillStyle=`rgb(${v},${v},${v})`;g.fillRect(x%256+2,y+2,124,60);if(x+128>256){g.fillRect(2,y+2,x+124-256,60);}}
    g.fillStyle='rgba(60,55,48,.55)';g.fillRect(0,y,w,3);for(let k=0;k<3;k++){const x=((r&1)?32:0)+k*128;g.fillRect(x%256,y,3,64);}}grain(g,w,h,'rgba(0,0,0,0)',40,500);},[.5,.5]),
  tile:ctex(128,128,(g,w,h)=>{g.fillStyle='#eee';g.fillRect(0,0,w,h);for(let r=0;r<8;r++){const y=r*16,off=(r&1)?8:0;for(let k=0;k<8;k++){const v=215+Math.floor(rnd(r*8+k)*40);g.fillStyle=`rgb(${v},${v-6},${v-10})`;g.fillRect((k*16+off)%128+1,y+1,14,13);}
    g.fillStyle='rgba(30,15,10,.5)';g.fillRect(0,y+14,w,2);}},[1/1.4,1/1.4]),
  slate:ctex(128,128,(g,w,h)=>{g.fillStyle='#e8e8ea';g.fillRect(0,0,w,h);for(let r=0;r<10;r++){const y=r*12.8,off=(r&1)?6:0;for(let k=0;k<10;k++){const v=205+Math.floor(rnd(r*10+k+50)*45);g.fillStyle=`rgb(${v},${v},${v+3})`;g.fillRect((k*12.8+off)%128+1,y+1,11,11);}g.fillStyle='rgba(20,20,25,.45)';g.fillRect(0,y+11,w,2);}},[1/1.2,1/1.2]),
  copper:ctex(64,128,(g,w,h)=>{g.fillStyle='#ececec';g.fillRect(0,0,w,h);for(let k=0;k<2;k++){g.fillStyle='rgba(40,70,60,.55)';g.fillRect(k*32,0,2,h);g.fillStyle='rgba(255,255,255,.35)';g.fillRect(k*32+2,0,1,h);}
    g.fillStyle='rgba(40,70,60,.25)';g.fillRect(0,0,w,2);grain(g,w,h,'rgba(0,0,0,0)',50,200);},[1/.6,1/1.0]),
  flat:ctex(64,64,(g,w,h)=>{grain(g,w,h,'#e6e6e6',90,700);},[.5,.5]),
 };
 // tabela atlası: genel kategori yazıları (gerçek mağaza adı DEĞİL)
 const SIGNS=['CAFÉ','APOTHEKE','MODE','BÜCHER','BÄCKEREI','OPTIK','SCHUHE','BANK'];
 const SIGNCOL=['#2f4a3a','#1f5a3a','#2b2b30','#6a1f26','#7a5a2a','#233a5a','#3a2f2a','#1d3d6b'];
 TX.sign=ctex(1024,128,(g,w,h)=>{SIGNS.forEach((s,k)=>{g.fillStyle=SIGNCOL[k];g.fillRect(k*128,0,128,128);g.fillStyle='#f2ead2';g.font='bold 26px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(s,k*128+64,64);});},[1,1]);
 TX.sign.wrapS=TX.sign.wrapT=THREE.ClampToEdgeWrapping;

 /* ---------- 4) birleştirme biriktiricisi ---------- */
 function Acc(){this.p=[];this.n=[];this.c=[];this.uv=[];this.fr=null;}
 // uç noktalar harita koordinatında [x,y,z] (z yükseklik); Three: (x,z,-y) dönüşümü yazarken
 Acc.prototype.tri=function(a,b,c,ca,cb,cc,uv){
  const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
  let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const l=Math.hypot(nx,ny,nz);if(l<1e-9)return;nx/=l;ny/=l;nz/=l;
  const P=[a,b,c],C=[ca,cb||ca,cc||ca];
  let hx,hy,hz,dx,dy,dz;const f=this.fr;
  if(f){hx=f.h[0];hy=f.h[1];hz=f.h[2];dx=f.d[0];dy=f.d[1];dz=f.d[2];}
  else if(Math.abs(nz)<0.7){const q=Math.hypot(nx,ny)||1;hx=-ny/q;hy=nx/q;hz=0;dx=0;dy=0;dz=1;}
  else{hx=1;hy=0;hz=0;dx=0;dy=1;dz=0;}
  for(let k=0;k<3;k++){const p=P[k];this.p.push(p[0],p[2],-p[1]);this.n.push(nx,nz,-ny);this.c.push(C[k][0],C[k][1],C[k][2]);
   if(uv){this.uv.push(uv[k][0],uv[k][1]);}else this.uv.push(p[0]*hx+p[1]*hy+p[2]*hz,p[0]*dx+p[1]*dy+p[2]*dz);}
 };
 // dörtgen a,b,c,d (çevrimsel); out: yüzün bakacağı yön (harita koordinatı); cs renk ya da 4 renk
 Acc.prototype.quad=function(a,b,c,d,cs,out,uv){const C=Array.isArray(cs[0])?cs:[cs,cs,cs,cs];
  const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
  const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
  if(out&&nx*out[0]+ny*out[1]+nz*out[2]<0){this.tri(a,c,b,C[0],C[2],C[1],uv&&[uv[0],uv[2],uv[1]]);this.tri(a,d,c,C[0],C[3],C[2],uv&&[uv[0],uv[3],uv[2]]);}
  else{this.tri(a,b,c,C[0],C[1],C[2],uv&&[uv[0],uv[1],uv[2]]);this.tri(a,c,d,C[0],C[2],C[3],uv&&[uv[0],uv[2],uv[3]]);}};
 Acc.prototype.triO=function(a,b,c,col,out){const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
  const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;if(nx*out[0]+ny*out[1]+nz*out[2]<0)this.tri(a,c,b,col,col,col);else this.tri(a,b,c,col,col,col);};
 Acc.prototype.mesh=function(mat,cast,recv){if(!this.p.length)return null;
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(this.uv,2));g.computeBoundingSphere();
  const m=new THREE.Mesh(g,mat);m.castShadow=cast;m.receiveShadow=recv;scene.add(m);UMG.tris+=this.p.length/9;return m;};

 const A={plaster:new Acc(),ashlar:new Acc(),trim:new Acc(),glass:new Acc(),tile:new Acc(),slate:new Acc(),copper:new Acc(),flat:new Acc(),sign:new Acc(),awn:new Acc()};

 // duvar yerel çerçevesi: o başlangıç [x,y], t sağa teğet, n dış normal
 function Fr(o,nx,ny){const tx=-ny,ty=nx;return {o,tx,ty,nx,ny,P:(u,d,z)=>[o[0]+tx*u+nx*d,o[1]+ty*u+ny*d,z],out:[nx,ny,0]};}
 // yerel kutu: ön (d1), üst, alt, istenirse yanlar
 function wbox(Ac,F,u0,u1,d0,d1,z0,z1,c,o){o=o||{};const P=F.P;
  const a=P(u0,d1,z0),b=P(u1,d1,z0),cc=P(u1,d1,z1),d=P(u0,d1,z1);
  Ac.quad(a,b,cc,d,c,F.out);
  if(!o.noTop){const e=P(u0,d0,z1),f=P(u1,d0,z1);Ac.quad(d,cc,f,e,o.top||c,[0,0,1]);}
  if(!o.noBot){const a2=P(u0,d0,z0),b2=P(u1,d0,z0);Ac.quad(a2,b2,b,a,mul(c,.8),[0,0,-1]);}
  if(o.sides){const a2=P(u0,d0,z0),d2=P(u0,d0,z1),b2=P(u1,d0,z0),c2=P(u1,d0,z1);Ac.quad(a2,a,d,d2,c,[-F.tx,-F.ty,0]);Ac.quad(b,b2,c2,cc,c,[F.tx,F.ty,0]);}}

 /* ---------- 5) LoD2 gizleme (schlossplatz.js yöntemi: üçgen sayımı, sıfır alana indirme) ---------- */
 const cntTris=(f,zo)=>{const pts=[];for(let k=0;k<f.length;k+=3)pts.push(new THREE.Vector3(f[k],f[k+1],f[k+2]+zo));return triangulate(pts).tris.length*3;};
 function hideLoD2(idx){const set=new Set(idx);
  const wp=walls.geometry.attributes.position,rp=roofs.geometry.attributes.position;let wi=0,ri=0;const wr=[],rr=[];
  for(let bi=0;bi<B.length;bi++){const b=B[bi],h=set.has(bi);for(const f of b.w){const n=cntTris(f,b.z);if(h)wr.push([wi,n]);wi+=n;}for(const f of b.r){const n=cntTris(f,b.z);if(h)rr.push([ri,n]);ri+=n;}}
  const collapse=(attr,list)=>{const a=attr.array;for(const [s,n] of list)for(let i=s+1;i<s+n;i++){a[i*3]=a[s*3];a[i*3+1]=a[s*3+1];a[i*3+2]=a[s*3+2];}attr.needsUpdate=true;};
  if(wi===wp.count&&ri===rp.count){collapse(wp,wr);collapse(rp,rr);return true;}
  console.warn('umgebung: LoD2 üçgen sayımı tutmadı; bina gizlenmedi');return false;}

 // gizlenen LoD2'nin kamera çarpışması için görünmez vekil (walls.raycast'e schlossplatz.js bağlıyor)
 function proxyCollider(idx){const P=[];for(const bi of idx){const b=B[bi];for(const list of [b.w,b.r])for(const f of list){const pts=[];for(let k=0;k<f.length;k+=3)pts.push(new THREE.Vector3(f[k],f[k+1],f[k+2]+b.z));
   const {tris}=triangulate(pts);for(const t of tris)for(const i of t)P.push(pts[i].x,pts[i].z,-pts[i].y);}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.computeBoundingSphere();
  const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));m.updateMatrixWorld(true);
  if(typeof LANDMARKS!=='undefined')LANDMARKS.colliders.push(m);}

 /* ---------- 6) bina üreticisi ---------- */
 const SP_ROT=[0,0,0];
 function buildingE(b){const eaves=new Map();for(const f of b.w){let zmin=1e9;for(let k=2;k<f.length;k+=3)zmin=Math.min(zmin,f[k]);let top=1e9,L=0;
   for(let k=0;k<f.length;k+=3){if(f[k+2]>zmin+0.5)top=Math.min(top,f[k+2]);const k2=(k+3)%f.length;L=Math.max(L,Math.hypot(f[k2]-f[k],f[k2+1]-f[k+1]));}
   if(top<1e9&&zmin<1.5){const key=Math.round(top*2)/2;eaves.set(key,(eaves.get(key)||0)+L);}}
  let E=b.h,best=-1;for(const [k,v] of eaves)if(v>best){best=v;E=k;}return E;}

 function buildOne(S){
  const bi=S.i,b=B[bi],zo=b.z,rg=mulSeed(S);
  const cWall=hex(S.wall),cStone=hex(S.stone),glassC=[.13,.17,.21],frameC=[.93,.92,.88];
  const E=buildingE(b);
  let gh=S.gr==='none'?0.0:S.gh;const fh0=S.fh;
  const cor=S.cor||{h:.4,d:.45};
  let nF=Math.max(1,Math.round((E-gh-cor.h)/fh0));const fh=(E-gh-cor.h)/nF;
  const info={name:S.id,E:+E.toFixed(1),floors:nF+(gh?1:0),fh:+fh.toFixed(2),walls:0,windows:0,dormers:0};
  const bayT=S.bay;
  /* --- duvarlar --- */
  for(const f of b.w){
   const pts=[];for(let k=0;k<f.length;k+=3)pts.push(new THREE.Vector3(f[k],f[k+1],f[k+2]+zo));
   const {n,tris}=triangulate(pts);if(Math.abs(n.z)>0.4)continue;
   let nx=n.x,ny=n.y;const nl=Math.hypot(nx,ny);if(nl<1e-6)continue;nx/=nl;ny/=nl;
   // dış yön: duvar ortasının dışına 0.35 m sondala
   let mx=0,my=0;for(const p of pts){mx+=p.x;my+=p.y;}mx/=pts.length;my/=pts.length;
   const inSelf=solidOf(bi,mx+nx*0.35,my+ny*0.35);
   if(inSelf&&!solidOf(bi,mx-nx*0.35,my-ny*0.35)){nx=-nx;ny=-ny;}   // iki yan da binanın içindeyse (geri çekilmiş üst kat) LoD2 sarımı doğrudur
   const F0=Fr([0,0],nx,ny);
   // u,z koordinatları
   let umin=1e9,umax=-1e9,zmin=1e9,zmax=-1e9;const U=pts.map(p=>{const u=p.x*F0.tx+p.y*F0.ty;umin=Math.min(umin,u);umax=Math.max(umax,u);zmin=Math.min(zmin,p.z);zmax=Math.max(zmax,p.z);return u;});
   const L=umax-umin;
   // o: u=umin noktasındaki duvar çizgisi üzerinde bir nokta
   const dd=mx*nx+my*ny; // duvar düzlemi dış normal ofseti
   const o=[nx*dd+F0.tx*umin,ny*dd+F0.ty*umin];const F=Fr(o,nx,ny);
   const poly=pts.map((p,k)=>[U[k]-umin,p.z]);
   // taban: tüm duvar sıva
   const party=solidAny(mx+nx*0.5,my+ny*0.5,bi);
   info.walls++;
   for(const t of tris){const q=t.map(i=>pts[i]);A.plaster.fr=null;A.plaster.triO([q[0].x,q[0].y,q[0].z],[q[1].x,q[1].y,q[1].z],[q[2].x,q[2].y,q[2].z],cWall,[nx,ny,0]);}
   // (tri sırası: sarım dışa bakacak şekilde)
   if(party||L<1.2)continue;
   const z0=zmin;const g0=hAtSafe(mx,my);
   // eave: duvarın kendi tepe (zmin+0.5 üstü köşelerin en düşüğü)
   let top=1e9;for(const p of pts)if(p.z>zmin+0.5)top=Math.min(top,p.z);if(top===1e9)top=zmax;
   // plint (zemin altına kadar uzat)
   if(z0<zo+1.0){const base=Math.min(z0,g0)-0.5;
    wbox(A.ashlar,F,0,L,0,0.08,base,Math.max(z0,g0)+0.55,cStone,{noBot:true,noTop:false,sides:true});}
   const grTop=z0+(z0<zo+1.0&&gh>0?gh:0);
   // zemin kat: rustika + vitrin
   if(gh>0&&z0<zo+1.0&&top>z0+gh+1.2){
    if(S.gr==='rust'||S.gr==='shop'){const a=F.P(0,0.045,z0),bq=F.P(L,0.045,z0),c=F.P(L,0.045,z0+gh),d=F.P(0,0.045,z0+gh);
     // yalnız poligonun içinde kalan dikdörtgen: gable/basamaklı duvarlarda zarar vermez
     if(poly2in(poly,L*0.5,z0+gh*0.5))A.ashlar.quad(a,bq,c,d,mul(cStone,.96),F.out,[[0,0],[L,0],[L,gh],[0,gh]]);}
   }
   // kat çizgisi kornişleri
   if(S.str){const lines=[];if(gh>0)lines.push(z0+gh);if(S.str==='all')for(let k=1;k<nF;k++)lines.push(z0+gh+k*fh);
    for(const zl of lines){if(zl>top-0.8)continue;if(!(poly2in(poly,L*0.5,zl-0.2)&&poly2in(poly,0.12,zl-0.2)&&poly2in(poly,L-0.12,zl-0.2)))continue;wbox(A.trim,F,-0.05,L+0.05,0,0.14,zl-0.12,zl+0.12,mul(cStone,1.03),{sides:false});}}
   // ana korniş (saçak)
   let tu0=1e9,tu1=-1e9;for(let k=0;k<pts.length;k++)if(pts[k].z>zmin+0.5&&pts[k].z<top+0.15){tu0=Math.min(tu0,U[k]-umin);tu1=Math.max(tu1,U[k]-umin);}
   const flatTop=(tu1-tu0)>=0.9*L;        // üst kenar düz değilse (eğimli/basamaklı) korniş koyma
   if(flatTop&&poly2in(poly,0.12,top-cor.h*0.7)&&poly2in(poly,L-0.12,top-cor.h*0.7)&&poly2in(poly,L*0.5,top-cor.h*0.7)){const ch=cor.h,cd=cor.d;
    wbox(A.trim,F,-cd*0.6,L+cd*0.6,0,cd,top-ch,top-ch*0.35,mul(cStone,1.02),{sides:true});
    wbox(A.trim,F,-cd*0.7,L+cd*0.7,0,cd*0.55,top-ch*0.35,top+0.02,mul(cStone,.98),{sides:true});}
   // pilastr / köşe taş
   if(S.pil&&L>5){const pw=S.pil.w,ev=S.pil.every;const nb=Math.max(1,Math.round(L/bayT));const bw=L/nb;
    for(let k=0;k<=nb;k+=ev){const u=k*bw;const u0=Math.max(0,u-pw/2),u1=Math.min(L,u+pw/2);if(u1-u0<0.2)continue;
     if(!poly2in(poly,Math.min(L-0.05,Math.max(0.05,u)),top-1))continue;
     wbox(A.trim,F,u0,u1,0,0.12,z0+gh,top-cor.h,mul(cStone,1.0),{sides:true,noBot:true});}}
   // pencere ızgarası
   const nb=Math.max(1,Math.round(L/bayT)),bw=L/nb;const W=S.win;
   if(L<1.5)continue;
   const ww0=Math.min(W.w*bw,L*0.6);
   const floorsZ=[];for(let k=0;k<nF;k++)floorsZ.push(z0>zo+1?z0:zo+gh+k*fh);
   // üst kat pencereleri
   const rows=[];
   if(S.gr==='shop'||S.gr==='rust'||S.gr==='plain'){/* zemin kat aşağıda ayrı */}
   for(let k=0;k<nF;k++){const fz=zo+gh+k*fh;rows.push({z:fz,h:fh,ground:false,k});}
   if(gh>0&&S.gr==='plain')rows.unshift({z:zo,h:gh,ground:true,k:-1});
   for(const r of rows){
    const wh=Math.min(W.h*r.h,r.h-0.7),ws=r.z+W.sill*Math.min(1,r.h/3.8);
    const wz0=ws,wz1=ws+wh;
    if(wz1>top-cor.h*0.9)continue;
    for(let j=0;j<nb;j++){
     const uc=(j+0.5)*bw,ww=ww0;
     const u0=uc-ww/2,u1=uc+ww/2;
     // poligon içinde mi (4 köşe)
     if(!(poly2in(poly,u0,wz0)&&poly2in(poly,u1,wz0)&&poly2in(poly,u0,wz1+0.3)&&poly2in(poly,u1,wz1+0.3)))continue;
     winGeom(F,u0,u1,wz0,wz1,W,cStone,frameC,glassC,r,rg,j+r.k*17);info.windows++;
    }
   }
   // zemin kat: vitrin / kapı / tabela
   if(gh>0&&(S.gr==='shop')&&z0<zo+1.0&&top>z0+gh+1.0){
    shopFront(F,L,poly,z0,gh,nb,bw,cStone,rg,bi);}
   else if(gh>0&&(S.gr==='rust')&&z0<zo+1.0&&top>z0+gh+1.0){
    const wh=Math.min(gh*0.52,2.4),wz0=z0+gh*0.28,wz1=wz0+wh;
    for(let j=0;j<nb;j++){const uc=(j+0.5)*bw,ww=Math.min(ww0*0.95,1.2);const u0=uc-ww/2,u1=uc+ww/2;
     if(!(poly2in(poly,u0,wz0)&&poly2in(poly,u1,wz1)))continue;winGeom(F,u0,u1,wz0,wz1,{sur:'stone',w:W.w,h:W.h,sill:W.sill},cStone,frameC,glassC,{h:gh,ground:true},rg,j+3);info.windows++;}}
  }
  /* --- çatılar --- */
  roofs_(b,S,info,rg);
  UMG.built.push(info);
 }
 function mulSeed(S){return {s:hashS(S.id)};}
 function hAtSafe(x,y){return hAt(x,y);}

 // pencere: cam + çerçeve + söve/lento + denizlik
 function winGeom(F,u0,u1,z0,z1,W,cStone,frameC,glassC,row,rg,seed){
  const P=F.P,w=u1-u0,h=z1-z0,fo=F.out;
  const g=A.glass,t=A.trim;
  const shade=0.85+0.3*rnd(seed*1.37+rg.s*50);
  const gc=[glassC[0]*shade,glassC[1]*shade,glassC[2]*shade*1.1];
  if(W.sur==='grid'){ // modernist: beton çerçeve + geniş cam, ince denizlik
   g.quad(P(u0,0.05,z0),P(u1,0.05,z0),P(u1,0.05,z1),P(u0,0.05,z1),[gc,gc,mul(gc,1.8),mul(gc,1.8)],fo,[[0,0],[1,0],[1,1],[0,1]]);
   const bw=0.12;wbox(t,F,u0-bw,u0,0,0.16,z0-bw,z1+bw,mul(cStone,.92),{noTop:true,noBot:true});wbox(t,F,u1,u1+bw,0,0.16,z0-bw,z1+bw,mul(cStone,.92),{noTop:true,noBot:true});
   wbox(t,F,u0-bw,u1+bw,0,0.16,z1,z1+bw,mul(cStone,.92),{});wbox(t,F,u0-bw,u1+bw,0,0.16,z0-bw,z0,mul(cStone,.92),{});
   wbox(t,F,(u0+u1)/2-0.03,(u0+u1)/2+0.03,0,0.1,z0,z1,[.22,.22,.24],{noTop:true,noBot:true});return;}
  g.quad(P(u0,0.04,z0),P(u1,0.04,z0),P(u1,0.04,z1),P(u0,0.04,z1),[gc,gc,mul(gc,1.9),mul(gc,1.9)],fo,[[0,0],[1,0],[1,1],[0,1]]);
  const fw=0.07,dp=0.09;
  const fr=W.sur==='plain'?mul(frameC,.9):frameC;
  // çerçeve (4 çubuk ön yüz) + orta kayıt + kayıt (transom)
  wbox(t,F,u0,u1,0,dp,z0,z0+fw,fr,{noBot:true});wbox(t,F,u0,u1,0,dp,z1-fw,z1,fr,{noBot:true});
  wbox(t,F,u0,u0+fw,0,dp,z0,z1,fr,{noTop:true,noBot:true});wbox(t,F,u1-fw,u1,0,dp,z0,z1,fr,{noTop:true,noBot:true});
  if(w>0.9){const um=(u0+u1)/2;wbox(t,F,um-0.03,um+0.03,0,dp,z0,z1,fr,{noTop:true,noBot:true});}
  wbox(t,F,u0,u1,0,dp,z0+h*0.68,z0+h*0.68+0.05,fr,{noTop:true,noBot:true});
  if(W.sur==='stone'||W.sur==='band'){
   const sw=W.sur==='band'?0.12:0.22,sc=mul(cStone,1.04);
   wbox(t,F,u0-sw,u1+sw,0,0.1,z1,z1+sw*1.1,sc,{sides:true});                    // lento
   if(W.sur==='stone'){wbox(t,F,u0-sw,u0,0,0.1,z0,z1,sc,{noTop:true,noBot:true});wbox(t,F,u1,u1+sw,0,0.1,z0,z1,sc,{noTop:true,noBot:true});}
   wbox(t,F,u0-sw*1.2,u1+sw*1.2,0,0.2,z0-0.11,z0,sc,{sides:true});               // denizlik
   if(W.ped&&row&&!row.ground&&row.k===0){ // piano nobile: üçgen alınlık
    const a=F.P(u0-sw*1.2,0.1,z1+sw*1.1),b=F.P(u1+sw*1.2,0.1,z1+sw*1.1),c=F.P((u0+u1)/2,0.1,z1+sw*1.1+(w+sw*2.4)*0.2);
    t.triO(a,b,c,sc,F.out);}
  } else {
   wbox(t,F,u0-0.08,u1+0.08,0,0.14,z0-0.09,z0,mul(cStone,.95),{sides:true});     // sade denizlik
  }
 }

 // zemin kat vitrinleri: cam + dikme + tabela bandı + tente
 function shopFront(F,L,poly,z0,gh,nb,bw,cStone,rg,bi){
  const P=F.P,t=A.trim,g=A.glass;
  const vz0=z0+0.55,vz1=z0+gh-1.15;
  for(let j=0;j<nb;j++){const uc=(j+0.5)*bw;const kind=rnd(j*3.3+rg.s*91+bi);
   const pw=bw*0.12;const u0=uc-bw/2+pw,u1=uc+bw/2-pw;
   if(!(poly2in(poly,u0,vz0)&&poly2in(poly,u1,vz1+1)))continue;
   const door=kind<0.18;
   const gc=[.14,.17,.19];
   g.quad(P(u0,0.05,vz0),P(u1,0.05,vz0),P(u1,0.05,vz1),P(u0,0.05,vz1),[mul(gc,.8),mul(gc,.8),mul(gc,2.2),mul(gc,2.2)],F.out,[[0,0],[1,0],[1,1],[0,1]]);
   const fc=door?[.25,.22,.2]:[.18,.18,.19];
   wbox(t,F,u0,u1,0,0.1,vz0-0.12,vz0+0.04,fc,{noBot:true});wbox(t,F,u0,u1,0,0.1,vz1,vz1+0.08,fc,{noBot:true});
   wbox(t,F,u0,u0+0.07,0,0.1,vz0,vz1,fc,{noTop:true,noBot:true});wbox(t,F,u1-0.07,u1,0,0.1,vz0,vz1,fc,{noTop:true,noBot:true});
   if(bw>2.4){const um=(u0+u1)/2;wbox(t,F,um-0.03,um+0.03,0,0.1,vz0,vz1,fc,{noTop:true,noBot:true});}
   // tabela
   if(kind>0.35){const k=Math.floor(rnd(j*7.1+bi*3)*8);const su0=u0+0.05,su1=u1-0.05;const sz0=vz1+0.2,sz1=sz0+0.62;
    if(poly2in(poly,su0,sz1+0.4)&&poly2in(poly,su1,sz1+0.4)){const a=P(su0,0.12,sz0),b=P(su1,0.12,sz0),c=P(su1,0.12,sz1),d=P(su0,0.12,sz1);
     A.sign.quad(a,b,c,d,[1,1,1],F.out,[[k/8,0],[(k+1)/8,0],[(k+1)/8,1],[k/8,1]]);}}
   // tente
   if(kind>0.55&&kind<0.8&&bw>2.6){const ac=[[.75,.2,.18],[.15,.3,.2],[.82,.78,.7],[.2,.3,.45]][Math.floor(rnd(j*1.9+bi)*4)];
    const tz=vz1+0.85,ub0=u0,ub1=u1;
    const stripes=4,sw=(ub1-ub0)/stripes;for(let s=0;s<stripes;s++){const cc=(s&1)?mul(ac,1.35):mul(ac,.8);
     const a=P(ub0+s*sw,0.1,tz),b=P(ub0+(s+1)*sw,0.1,tz),c=P(ub0+(s+1)*sw,1.1,tz-0.5),d=P(ub0+s*sw,1.1,tz-0.5);A.awn.quad(a,b,c,d,cc,[F.nx*0.4,F.ny*0.4,1]);
     const e=P(ub0+s*sw,1.1,tz-0.5),f=P(ub0+(s+1)*sw,1.1,tz-0.5),h2=P(ub0+(s+1)*sw,1.1,tz-0.78),i2=P(ub0+s*sw,1.1,tz-0.78);A.awn.quad(e,f,h2,i2,cc,F.out);}}
  }
 }

 /* --- çatılar --- */
 function roofs_(b,S,info,rg){
  const zo=b.z,R=S.roof,cR=hex(R.c);let chimLeft=R.chim||0,dorSeed=0;
  for(const f of b.r){
   const pts=[];for(let k=0;k<f.length;k+=3)pts.push(new THREE.Vector3(f[k],f[k+1],f[k+2]+zo));
   const {n,tris}=triangulate(pts);let nn=n.clone();if(nn.z<0)nn.negate();
   const pitch=Math.acos(Math.min(1,nn.z))*180/PI;
   let mat=R.m;const flat=pitch<9;
   if(flat)mat='flat';else if(R.m==='flat')mat='slate';
   const Ac=A[mat];
   // yüz çerçevesi (metrik UV): h yatay teğet, d yokuş yukarı
   let hx=-nn.y,hy=nn.x;const hl=Math.hypot(hx,hy)||1;hx/=hl;hy/=hl;
   let dX=-nn.x*nn.z,dY=-nn.y*nn.z,dZ=1-nn.z*nn.z;const dl=Math.hypot(dX,dY,dZ)||1;dX/=dl;dY/=dl;dZ/=dl;
   if(flat){Ac.fr={h:[1,0,0],d:[0,1,0]};}else Ac.fr={h:[hx,hy,0],d:[dX,dY,dZ]};
   const v=0.9+0.2*rnd(info.walls*3.7+pts[0].x*0.31+pts[0].y*0.17);
   const cc=mul(flat&&R.m!=='flat'?[.55,.54,.52]:cR,v);
   for(const t of tris){const q=t.map(i=>[pts[i].x,pts[i].y,pts[i].z]);
    // yukarı bakan sarım
    const ux=q[1][0]-q[0][0],uy=q[1][1]-q[0][1],vx=q[2][0]-q[0][0],vy=q[2][1]-q[0][1];
    if(ux*vy-uy*vx>=0)Ac.tri(q[0],q[1],q[2],cc);else Ac.tri(q[0],q[2],q[1],cc);}
   Ac.fr=null;
   if(flat){
    // düz çatı: çevre atik/korkuluk (yalnız büyük düz çatılar, tek renk)
    continue;}
   if(pitch<28)continue;
   // saçak = en alçak kenar; yüz yerel (u,s) düzlemi
   let o=pts[0];for(const p of pts)if(p.z<o.z)o=p;
   const P2=pts.map(p=>{const dx=p.x-o.x,dy=p.y-o.y,dz=p.z-o.z;return [dx*hx+dy*hy,dx*dX+dy*dY+dz*dZ];});
   let umin=1e9,umax=-1e9,smax=-1e9;for(const p of P2){umin=Math.min(umin,p[0]);umax=Math.max(umax,p[0]);smax=Math.max(smax,p[1]);}
   const wface=umax-umin;
   // çatı penceresi
   if(R.dor&&pitch>=32&&pitch<=72&&wface>3.0&&smax>3.2&&info.dormers<80){
    const D=R.dor;const nU=Math.max(1,Math.floor(wface/D.every));const stepU=wface/nU;
    for(let row=0;row<(D.rows||1);row++){
     const s=(D.rows>1?(0.30+row*0.32):0.38)*smax;
     for(let j=0;j<nU;j++){const u=umin+(j+0.5)*stepU;
      if(!(poly2in(P2,u-D.w/2-0.2,s-0.4)&&poly2in(P2,u+D.w/2+0.2,s-0.4)&&poly2in(P2,u-D.w/2-0.2,s+1.8)&&poly2in(P2,u+D.w/2+0.2,s+1.8)))continue;
      const pt=[o.x+hx*u+dX*s,o.y+hy*u+dY*s,o.z+dZ*s];
      dormer(pt,[hx,hy],[nn.x,nn.y],pitch,D.w,cR,S,rg,mat);info.dormers++;}}}
   // baca: yüzün tepe çizgisine yakın
   if(chimLeft>0&&wface>4&&smax>2.5&&rnd(info.walls*7.7+pts[0].x*0.13)<0.5){
    const s=smax*0.8,u=umin+wface*(0.2+0.6*rnd(pts[0].y*0.37));
    if(poly2in(P2,u,s)&&poly2in(P2,u+0.9,s)&&poly2in(P2,u,s+0.1)){const cx=o.x+hx*u+dX*s,cy=o.y+hy*u+dY*s,cz=o.z+dZ*s;
     chimney(cx,cy,cz,hx,hy);chimLeft--;}}
  }
 }
 function chimney(cx,cy,cz,hx,hy){const t=A.trim,c=[.62,.38,.3],cap=[.55,.55,.52];const w=0.45,H=2.0;
  const tx=hx,ty=hy,nx=-hy,ny=hx;const Pp=(a,b,z)=>[cx+tx*a+nx*b,cy+ty*a+ny*b,z];
  const z0=cz-1.2,z1=cz+H;
  for(const [a0,a1,b0,b1,out] of [[-w,w,w,w,[nx,ny,0]],[-w,w,-w,-w,[-nx,-ny,0]],[w,w,-w,w,[tx,ty,0]],[-w,-w,-w,w,[-tx,-ty,0]]]){
   t.quad(Pp(a0,b0,z0),Pp(a1,b1,z0),Pp(a1,b1,z1),Pp(a0,b0,z1),c,out);}
  t.quad(Pp(-w-.08,-w-.08,z1),Pp(w+.08,-w-.08,z1),Pp(w+.08,w+.08,z1),Pp(-w-.08,w+.08,z1),cap,[0,0,1]);
  t.quad(Pp(-w-.08,-w-.08,z1-.15),Pp(w+.08,-w-.08,z1-.15),Pp(w+.08,-w-.08,z1+.06),Pp(-w-.08,-w-.08,z1+.06),cap,[-nx,-ny,0]);}

 // çatı penceresi (kafes çatılı), yüz noktası pt (çatı yüzeyinde), h teğet, dn çatının yatay aşağı yönü
 function dormer(pt,h,dn,pitch,w,cR,S,rg,mat){
  let dl=Math.hypot(dn[0],dn[1])||1;const ox=dn[0]/dl,oy=dn[1]/dl; // aşağı yön (dışa)
  const tp=Math.tan(pitch*PI/180);const f=0.45;                    // ön yüz, pt'den f kadar aşağı
  const zf0=pt[2]-f*tp,Fx=pt[0]+ox*f,Fy=pt[1]+oy*f;
  const hw=1.15,rise=w*0.42;const zf1=zf0+hw,zr=zf1+rise;
  const xe=(zf1-zf0)/tp,xb=(zr-zf0)/tp;
  const hx=h[0],hy=h[1];
  const D=(u,x,z)=>[Fx-ox*x+hx*u,Fy-oy*x+hy*u,z];
  const wc=hex(S.wall),st=hex(S.stone),rc=mul(cR,.92);
  const hu=w/2;
  const Pl=A.plaster,Tr=A.trim,Rf=A[mat==='flat'?'tile':mat];
  // ön duvar (sıva) + pencere
  Pl.fr=null;
  Pl.quad(D(-hu,0,zf0),D(hu,0,zf0),D(hu,0,zf1),D(-hu,0,zf1),wc,[ox,oy,0]);
  Pl.triO(D(-hu,0,zf1),D(hu,0,zf1),D(0,0,zr),wc,[ox,oy,0]);
  // yan yanaklar
  for(const sg of [-1,1]){const u=sg*hu;
   Pl.triO(D(u,0,zf0),D(u,0,zf1),D(u,xe,zf1),wc,[hx*sg,hy*sg,0]);}
  // cam + çerçeve
  const gw=w*0.64,gz0=zf0+0.2,gz1=zf1-0.1;
  const gc=[.14,.17,.2];A.glass.quad(D(-gw/2,0.03,gz0),D(gw/2,0.03,gz0),D(gw/2,0.03,gz1),D(-gw/2,0.03,gz1),[gc,gc,mul(gc,1.9),mul(gc,1.9)],[ox,oy,0],[[0,0],[1,0],[1,1],[0,1]]);
  const fr=[.94,.93,.9],ff=0.06;
  for(const [a,b,c,d] of [[-gw/2,gw/2,gz0,gz0+ff],[-gw/2,gw/2,gz1-ff,gz1],[-gw/2,-gw/2+ff,gz0,gz1],[gw/2-ff,gw/2,gz0,gz1]])
   Tr.quad(D(a,0.07,c),D(b,0.07,c),D(b,0.07,d),D(a,0.07,d),fr,[ox,oy,0]);
  Tr.quad(D(-hu-0.05,0.04,zf0-0.03),D(hu+0.05,0.04,zf0-0.03),D(hu+0.05,0.04,zf0+0.12),D(-hu-0.05,0.04,zf0+0.12),mul(st,1.0),[ox,oy,0]);
  // çatı yüzleri (iki yan, hafif saçak taşması)
  Rf.fr={h:[1,0,0],d:[0,1,0]};
  for(const sg of [-1,1]){const u=sg*(hu+0.12);
   Rf.quad(D(u,-0.14,zf1-0.06),D(0,-0.14,zr+0.04),D(0,xb,zr),D(sg*hu,xe,zf1),rc,[0,0,1]);}
  Rf.fr=null;
 }

 /* ---------- 7) çalıştır ---------- */
 UMG.gizle=hideLoD2;UMG.vekil=proxyCollider;   // kulturmeile.js de kullanır
 if(window.KULTUR&&!/[?&]nokultur/.test(location.search))for(let k=SPEC.length-1;k>=0;k--)if([270].includes(SPEC[k].i))SPEC.splice(k,1);
 const idx=SPEC.map(s=>s.i);
 const ok=hideLoD2(idx);
 if(!ok)return;
 for(const S of SPEC){try{buildOne(S);}catch(e){console.warn('umgebung',S.id,e);}}
 proxyCollider(idx);
 // malzemeler
 const mkStd=(tex,rough,ds)=>new THREE.MeshStandardMaterial({vertexColors:true,map:tex,roughness:rough,metalness:0,side:ds?THREE.DoubleSide:THREE.FrontSide});
 const mats={
  plaster:mkStd(TX.plaster,.92),ashlar:mkStd(TX.ashlar,.9),trim:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8,metalness:0}),
  tile:mkStd(TX.tile,.85,1),slate:mkStd(TX.slate,.7,1),copper:mkStd(TX.copper,.55,1),flat:mkStd(TX.flat,.95,1),
  awn:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.9,side:THREE.DoubleSide}),
 };
 mats.copper.metalness=.25;
 const gm=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.12,metalness:.35});
 const sg=new THREE.MeshStandardMaterial({vertexColors:true,map:TX.sign,roughness:.5,emissive:0x000000});
 if(typeof NIGHT!=='undefined'){NIGHT.windowGlow(gm,{cell:[3.4,3.8],frac:0.32});sg.emissiveMap=TX.sign;NIGHT.emissiveAtNight(sg,0xffffff,0.8,'night');}
 for(const k of ['plaster','ashlar','trim','tile','slate','copper','flat','awn'])UMG.mesh[k]=A[k].mesh(mats[k],true,true);
 UMG.mesh.glass=A.glass.mesh(gm,false,true);UMG.mesh.sign=A.sign.mesh(sg,false,true);
 UMG.hidden=SPEC.map(s=>s.id);if(typeof LANDMARKS!=='undefined')LANDMARKS.hidden=(LANDMARKS.hidden||[]).concat(UMG.hidden);
 UMG.spec=SPEC;
 UMG.ms=Math.round(performance.now()-_t0);console.log('umgebung:',UMG.built.length,'bina,',Math.round(UMG.tris),'üçgen,',UMG.ms,'ms');
})();
