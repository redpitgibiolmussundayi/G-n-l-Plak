// Stuttgart Open World — Stadtbahn yeraltı istasyonları: Schlossplatz + Charlottenplatz (landmark)
// Not: Dosyalar klasik <script> olarak sırayla yüklenir; üst seviye const/let'ler ortak (global) kapsamdadır.
// Yükleme sırası: schlossplatz.js'ten SONRA (UBAHN_OPENINGS, UBAHN_DFI, CHARLOTTENPLATZ gerekir).
/* =====================================================================================================
 KAYNAKLAR / ÖLÇÜLER
 - Konumlar: OSM stop_position (Schlossplatz ≈(−152,116), Charlottenplatz ≈(137.5,−215.3)), yüzey girişleri UBAHN_OPENINGS
   (DOP20), Waisenhaus rampası (CHARLOTTENPLATZ.ramp, DGM1). Kotlar: girişlerin derin uç kotu (hAt − depth), rampa ucu kotu.
 - Hatlar/DFI: UBAHN_DFI (Eren'in fotoğrafı f915aa02). Talquerlinie hedefleri genel bilgi (dakikalar örnek).
 - Mimari plan internette YOK. Aşağıdakiler 1970'ler SSB yeraltı durağı tipine göre VARSAYIMDIR:
   yan peronlar (raylar ortada), peron 80 m, peron üst kotu = ray + 0.90 m, ray aralığı 3.50 m, peron genişliği 4.5 m,
   dağıtım katı (Verteilebene) peronların üstünde, yürüyen merdiven 30°, basamak 0.174 × 0.30 m,
   Schlossplatz ekseni 59° (Königstraße / Königsbau cephesi boyunca), Charlottenplatz: U5..U15 ekseni −50° (Planie → Charlottenstraße),
   Talquerlinie (U1 U2 U4 U14) ekseni 40° (B14'e ~paralel; gerçek eksen 47° olabilir), bir kat aşağıda, dik kesişir.
   Charlottenplatz peronu stop_position'dan KB'ya (u −76…4) kaydırıldı: B14 karayolu tünelinin (CHARLOTTENPLATZ.b14) içine girmesin diye.
 - Işık: güneş yok; aydınlatma köşe renklerine "pişirildi" (MeshBasic, sis/gölge/güneşten bağımsız).
 - VVS-Plan (docs/referans/uSchloss-1.png, Dez. 2026) Abgleich Schlossplatz: Gleise SSW→NNO ✓ (59°), 'Bolzstraße'-Ausgang ✓ (schlossplatz.js), Königsbau-Süd-Ausgang ✓, Mittelausgang (Treppe) NEU
   (Annahme: Königsbau-Passage dahinter nicht modelliert → Glastür zu), WC ✓. Plan zeigt offenen Vorplatz mit mehreren Treppen/Rolltreppen (je 2 Rolltreppen am Königsbau) → hier je 1 Rolltreppe + Treppe (Oberfläche: schlossplatz.js, nicht angepasst).
   GTFS-Haltepunkte (−151,5/127,2) / (−147,5/126,2) liegen ≈ +10,5 m (NNO) und +3,4 m (links) von der nach OSM gebauten Halle, aber innerhalb des 80-m-Bahnsteigs; Gleisabstand 3,9 m (GTFS) ≈ 3,5 m (hier).
   Zughaltepunkt in BAHNHOEFE.schlossplatz = GTFS-Mitte. Atlas: 1024×2048 (unten: hbf_untergrund.js).
 OYNANIŞ API: UBAHN_STATION.floorH(x,y,z) · .blocked(x,y,z) (true/false/null) · .isInside(x,y,z)
===================================================================================================== */
const UBAHN_STATION=(function(){const _t0=performance.now();
 const D2R=Math.PI/180;
 const lin=h=>{const c=new THREE.Color(h);c.convertSRGBToLinear();return [c.r,c.g,c.b];};
 const mul=(c,k)=>[c[0]*k,c[1]*k,c[2]*k];
 function Fr(ox,oy,deg){const a=deg*D2R,c=Math.cos(a),s=Math.sin(a);
  return {ox,oy,c,s,deg,W:(u,v)=>[ox+u*c-v*s,oy+u*s+v*c],L:(x,y)=>{const dx=x-ox,dy=y-oy;return [dx*c+dy*s,-dx*s+dy*c];},N:(nu,nv)=>[nu*c-nv*s,nu*s+nv*c]};}

 /* ---------- renkler (sRGB → lineer) ---------- */
 const C={
  tile:lin(0xd8d2c2),tile2:lin(0xcfc8b6),joint:lin(0x8f8a7e),band:lin(0x3d5a78),conc:lin(0xa8a59d),concD:lin(0x6f6c66),
  floor:lin(0xa3a099),floor2:lin(0x99958d),edge:lin(0xd9d6cf),white:lin(0xf2f0ea),yel:lin(0xf2c200),tact:lin(0xbdb9b0),
  bed:lin(0x5d5a55),bedD:lin(0x3e3c39),rail:lin(0x8d8f92),railTop:lin(0xc8cacc),steel:lin(0xb7bcc2),rub:lin(0x141414),
  esc:lin(0x3a3b3d),escStep:lin(0x5b5d60),gran:lin(0x8e8d89),gran2:lin(0x7b7a76),dark:lin(0x0c0c0d),wire:lin(0x2a2622),
  blue:lin(0x0b5ea8),bench:lin(0x9aa0a6),bin:lin(0x6c7278),ticket:lin(0xd9dadb),ticketY:lin(0xf2c200),
  trainY:lin(0xffd23a),trainW:lin(0xeeeeea),trainG:lin(0x9ea2a6),trainB:lin(0x121314),glass:lin(0x1c2228),
  lamp:[2.6,2.5,2.25],lampDim:[1.4,1.35,1.2],red:lin(0xc8202a)};

 /* ---------- yazı atlası (tek 1024×2048 canvas, tüm tabelalar) ---------- */
 const AT={};
 const atlas=(()=>{const cv=document.createElement('canvas');cv.width=1024;cv.height=2048;const x=cv.getContext('2d');   // 1024×2048: oben Schlossplatz/Charlottenplatz (y<1024), unten Hbf-Untergrund (y≥1024)
  const reg=(k,X,Y,w,h,fn)=>{x.save();x.translate(X,Y);fn(x,w,h);x.restore();AT[k]=[X/1024,1-(Y+h)/2048,(X+w)/1024,1-Y/2048];};
  const nameSign=(t)=>(x,w,h)=>{x.fillStyle='#123a68';x.fillRect(0,0,w,h);x.fillStyle='#ffffff';x.fillRect(0,h-6,w,6);
   x.fillStyle='#0b5ea8';x.fillRect(12,14,h-28,h-28);x.strokeStyle='#fff';x.lineWidth=3;x.strokeRect(15,17,h-34,h-34);
   x.fillStyle='#fff';x.font='bold 54px Arial, Helvetica, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('U',12+(h-28)/2,h/2+3);
   x.textAlign='left';x.font='bold 56px Arial, Helvetica, sans-serif';x.fillText(t,h+8,h/2+2);};
  reg('nSP',0,0,512,96,nameSign('Schlossplatz'));reg('nCP',512,0,512,96,nameSign('Charlottenplatz'));
  const dfi=(rows)=>(x,w,h)=>{x.fillStyle='#050505';x.fillRect(0,0,w,h);x.font='bold 25px "Courier New", monospace';x.textBaseline='middle';
   rows.forEach((r,i)=>{const y=17+i*31;x.fillStyle='#ffc21a';x.textAlign='left';x.fillText(r.line,10,y);x.fillText(r.dest,82,y);x.textAlign='right';x.fillText(r.min+' Min',w-10,y);});};
  const DF=(typeof UBAHN_DFI!=='undefined')?UBAHN_DFI:{left:[],right:[]};
  reg('dL',0,96,512,128,dfi(DF.left));reg('dR',512,96,512,128,dfi(DF.right));
  // Talquerlinie hedefleri: genel bilgi, dakikalar ÖRNEK (EMİN DEĞİL)
  reg('dNE',0,224,512,128,dfi([{line:'U1',dest:'Fellbach',min:2},{line:'U14',dest:'Remseck',min:4},{line:'U2',dest:'Neugereut',min:6},{line:'U4',dest:'Untertürkheim',min:9}]));
  reg('dSW',512,224,512,128,dfi([{line:'U1',dest:'Vaihingen',min:1},{line:'U4',dest:'Hölderlinplatz',min:5},{line:'U2',dest:'Botnang',min:7},{line:'U14',dest:'Heslach',min:10}]));
  reg('wc',0,352,128,96,(x,w,h)=>{x.fillStyle='#f4f3ee';x.fillRect(0,0,w,h);x.fillStyle='#1a1a1a';x.font='bold 46px Arial';x.textAlign='center';x.textBaseline='middle';x.fillText('WC',w/2,h/2+2);});
  const exitS=(t)=>(x,w,h)=>{x.fillStyle='#f2c200';x.fillRect(0,0,w,h);x.fillStyle='#111';x.font='bold 30px Arial';x.textBaseline='middle';x.textAlign='left';x.fillText('↑ '+t,14,h/2+1);};
  reg('exSP',128,352,384,48,exitS('Ausgang Schlossplatz / Königstr.'));reg('exB',128,400,384,48,exitS('Ausgang Bolzstraße'));
  reg('exCP',512,352,384,48,exitS('Ausgang Charlottenplatz'));reg('exKB',0,1700,384,48,exitS('Ausgang Königsbau-Passage'));reg('dSperr2',0,1750,256,32,(x,w,h)=>{x.fillStyle='#2c3238';x.fillRect(0,0,w,h);x.fillStyle='#fff';x.font='bold 19px Arial, Helvetica, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('Zugang gesperrt',w/2,h/2+1);});reg('gl',512,400,384,48,exitS('Gleis 1  ↓ Gleis 2'));
  reg('tm',896,352,128,192,(x,w,h)=>{x.fillStyle='#d9dadb';x.fillRect(0,0,w,h);x.fillStyle='#f2c200';x.fillRect(0,0,w,26);x.fillStyle='#111';x.font='bold 16px Arial';x.fillText('Fahrkarten',8,18);   // neutral (kein VVS-Logo)
   x.fillStyle='#1d2d44';x.fillRect(14,38,w-28,62);x.fillStyle='#7fb2e8';x.fillRect(20,44,w-40,12);x.fillRect(20,62,w-60,8);x.fillRect(20,76,w-50,8);
   x.fillStyle='#555';for(let i=0;i<3;i++)for(let j=0;j<3;j++)x.fillRect(22+j*28,112+i*18,22,12);x.fillStyle='#222';x.fillRect(34,172,60,8);});
  const poster=(bg,fn)=>(x,w,h)=>{x.fillStyle=bg;x.fillRect(0,0,w,h);fn(x,w,h);x.strokeStyle='#d0d0d0';x.lineWidth=8;x.strokeRect(4,4,w-8,h-8);};
  reg('p1',0,448,192,256,poster('#f7f6f2',(x,w,h)=>{x.lineWidth=5;['#e3000f','#0068b4','#f39200','#009a44','#a2195b','#ffd400'].forEach((c,i)=>{x.strokeStyle=c;x.beginPath();x.moveTo(20,40+i*30);x.bezierCurveTo(70,60+i*20,110,170-i*10,170,200-i*25);x.stroke();});
   x.fillStyle='#111';x.font='bold 18px Arial';x.fillText('Liniennetz',16,236);}));
  reg('p2',192,448,192,256,poster('#0b5ea8',(x,w,h)=>{x.fillStyle='#fff';x.font='bold 30px Arial';x.fillText('Stadt-',18,70);x.fillText('bahn',18,104);x.font='16px Arial';x.fillText('Fahrplanänderung',18,150);x.fillText('ab Januar',18,172);}));
  reg('p3',384,448,192,256,poster('#2b2b2b',(x,w,h)=>{x.fillStyle='#f2c200';x.fillRect(0,150,w,60);x.fillStyle='#fff';x.font='bold 26px Arial';x.fillText('Kultur',18,60);x.fillText('in Stuttgart',18,94);x.fillStyle='#111';x.font='bold 20px Arial';x.fillText('StadtPalais',18,188);}));
  reg('dest',576,448,256,48,(x,w,h)=>{x.fillStyle='#070707';x.fillRect(0,0,w,h);x.fillStyle='#ffb000';x.font='bold 30px "Courier New", monospace';x.textBaseline='middle';x.fillText('U15 Heumaden',8,h/2+1);});
  reg('dest2',576,496,256,48,(x,w,h)=>{x.fillStyle='#070707';x.fillRect(0,0,w,h);x.fillStyle='#ffb000';x.font='bold 30px "Courier New", monospace';x.textBaseline='middle';x.fillText('U1  Fellbach',8,h/2+1);});
  const t=new THREE.CanvasTexture(cv);t.encoding=THREE.sRGBEncoding;t.anisotropy=4;return t;})();
 const texMat=new THREE.MeshBasicMaterial({map:atlas,toneMapped:false,fog:false,side:THREE.DoubleSide});
 const opMat=new THREE.MeshBasicMaterial({vertexColors:true,fog:false});
 const glMat=new THREE.MeshBasicMaterial({vertexColors:true,fog:false,transparent:true,opacity:0.22,depthWrite:false,side:THREE.DoubleSide});

 /* ---------- birleştirici: quad'lar toplanır, ışık sonradan köşelere pişirilir ---------- */
 function Bld(){this.Q=[];this.T=[];this.G=[];this.lights=[];this.cam=[];this.zones=[];this.obs=[];this.camZ=[];this.amb=0.55;}
 // yalnız kamera/yeraltı modu için hacim (yüzey giriş kuyrukları, rampa dibi): h(u) zemin, c(u) tavan
 Bld.prototype.camZone=function(F,u0,u1,v0,v1,h,c){this.camZ.push({F,u0,u1,v0,v1,h:typeof h==='number'?(()=>h):h,c:typeof c==='number'?(()=>c):c});};
 const P3=(F,u,v,z)=>{const w=F.W(u,v);return [w[0],w[1],z];};
 Bld.prototype.light=function(F,u,v,z,I){const w=F.W(u,v);this.lights.push(w[0],w[1],z,I);};
 Bld.prototype.lineLight=function(F,u0,u1,v,z,I,st=2.4){for(let u=Math.min(u0,u1)+st/2;u<Math.max(u0,u1);u+=st)this.light(F,u,v,z,I);};
 // quad: a,b,c,d yerel [u,v,z] (sıralı çevre); n yerel normal [nu,nv,nz]; o: {em:ışık yayar, sub:alt bölme boyu, cam:kamera engeli}
 Bld.prototype.q=function(F,a,b,c,d,col,n,o){const nn=F.N(n[0],n[1]);this.Q.push({p:[P3(F,...a),P3(F,...b),P3(F,...c),P3(F,...d)],n:[nn[0],nn[1],n[2]],col,o:o?(o.tex?{...o,F}:o):{}});};
 Bld.prototype.box=function(F,u0,u1,v0,v1,z0,z1,col,o){o=o||{};const s=o.skip||'';
  if(!s.includes('t'))this.q(F,[u0,v0,z1],[u1,v0,z1],[u1,v1,z1],[u0,v1,z1],o.top||col,[0,0,1],o);
  if(!s.includes('b'))this.q(F,[u0,v0,z0],[u1,v0,z0],[u1,v1,z0],[u0,v1,z0],col,[0,0,-1],o);
  if(!s.includes('s'))this.q(F,[u0,v0,z0],[u1,v0,z0],[u1,v0,z1],[u0,v0,z1],col,[0,-1,0],o);
  if(!s.includes('n'))this.q(F,[u0,v1,z0],[u1,v1,z0],[u1,v1,z1],[u0,v1,z1],col,[0,1,0],o);
  if(!s.includes('w'))this.q(F,[u0,v0,z0],[u0,v1,z0],[u0,v1,z1],[u0,v0,z1],col,[-1,0,0],o);
  if(!s.includes('e'))this.q(F,[u1,v0,z0],[u1,v1,z0],[u1,v1,z1],[u1,v0,z1],col,[1,0,0],o);};
 // eğik kutu: u boyunca (ua,za)→(ub,zb) çizgisinin altında th kalınlık, v0..v1
 Bld.prototype.slab=function(F,ua,za,ub,zb,th,v0,v1,col,o){const t=[[ua,za],[ub,zb]],nz=Math.sign(ub-ua)||1,dl=Math.hypot(ub-ua,zb-za),nu=-(zb-za)/dl*nz,nzz=Math.abs(ub-ua)/dl;
  this.q(F,[ua,v0,za],[ub,v0,zb],[ub,v1,zb],[ua,v1,za],col,[nu,0,nzz],o);this.q(F,[ua,v0,za-th],[ub,v0,zb-th],[ub,v1,zb-th],[ua,v1,za-th],col,[-nu,0,-nzz],o);
  for(const [v,s] of [[v0,-1],[v1,1]])this.q(F,[ua,v,za-th],[ub,v,zb-th],[ub,v,zb],[ua,v,za],col,[0,s,0],o);};
 Bld.prototype.tq=function(F,a,b,c,d,key){this.T.push({p:[P3(F,...a),P3(F,...b),P3(F,...c),P3(F,...d)],uv:(this.AT||AT)[key]});};   // this.AT/this.texMat: kendi tabela atlası (opsiyonel)
 // dikey tabela: merkez (u,v,z), yüz normali yönü (nu,nv), genişlik w, yükseklik h; çift yüzlü (DoubleSide)
 Bld.prototype.sign=function(F,u,v,z,nu,nv,w,h,key,frame){const tu=-nv,tv=nu,hw=w/2;
  const e=0.045;this.tq(F,[u-tu*hw+nu*e,v-tv*hw+nv*e,z-h/2],[u+tu*hw+nu*e,v+tv*hw+nv*e,z-h/2],[u+tu*hw+nu*e,v+tv*hw+nv*e,z+h/2],[u-tu*hw+nu*e,v-tv*hw+nv*e,z+h/2],key);
  if(frame!==false){const a=Math.abs(nu)>0.5;a?this.box(F,u-0.03,u+0.03,v-hw-0.04,v+hw+0.04,z-h/2-0.04,z+h/2+0.04,C.dark):this.box(F,u-hw-0.04,u+hw+0.04,v-0.03,v+0.03,z-h/2-0.04,z+h/2+0.04,C.dark);}};
 // alan (yürünebilir bölge): F çerçevesinde dikdörtgen, h(u,v) kot fonksiyonu, holes: hariç dikdörtgenler, exit: dışarı (yüzey sistemine) geçiş
 Bld.prototype.zone=function(F,u0,u1,v0,v1,h,o){o=o||{};const hf=typeof h==='number'?(()=>h):h;this.zones.push({F,u0,u1,v0,v1,h:hf,holes:o.holes||[],exit:!!o.exit,c:o.c!=null?(()=>o.c):(u,v)=>hf(u,v)+(o.ch||2.6)});};
 Bld.prototype.ob=function(F,u0,u1,v0,v1,z0,z1){this.obs.push({F,u0,u1,v0,v1,z0,z1});};

 // ışık pişirme; this.gain/this.cap/this.fall opsiyonel (varsayılanlar eski görünümle aynı)
 Bld.prototype.bake=function(x,y,z,nx,ny,nz){const L=this.lights,g=this.gain||1.45,fall=this.fall||0.14;let s=this.amb*(0.78+0.22*nz);
  for(let i=0;i<L.length;i+=4){const dx=L[i]-x,dy=L[i+1]-y;if(dx>13||dx<-13||dy>13||dy<-13)continue;const dz=L[i+2]-z,d2=dx*dx+dy*dy+dz*dz;if(d2>169)continue;
   const d=Math.sqrt(d2)+1e-4,ndl=(dx*nx+dy*ny+dz*nz)/d;if(ndl<=-0.1)continue;s+=g*L[i+3]*(0.2+0.8*Math.max(0,ndl))/(1+d2*fall);}
  return Math.min(this.cap||2.0,s);};
 Bld.prototype.finish=function(group){
  const bake=this.bake.bind(this),TX={},ig=this.enc?1/2.2:1;   // this.enc: köşe rengi sRGB olarak yazılır (core.js shader'ı tekrar çözer); this.opMat: kendi malzemesi   // TX: o.tex (malzeme) başına doku kovası
  const pos=[],col=[],gp=[],gc=[];
  const lerp3=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
  for(const Q of this.Q){let [a,b,c,d]=Q.p;const n=Q.n;
   const e1=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],e2=[d[0]-a[0],d[1]-a[1],d[2]-a[2]];
   const cr=[e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0]];
   if(cr[0]*n[0]+cr[1]*n[1]+cr[2]*n[2]<0){const t=b;b=d;d=t;}
   const o=Q.o,glass=o.glass,tx=o.tex?(TX[o.tex.uuid]||(TX[o.tex.uuid]={mat:o.tex,p:[],c:[],uv:[]})):null,P=tx?tx.p:glass?gp:pos,Cc=tx?tx.c:glass?gc:col;
   const sub=o.em||glass||o.sub===0?1e9:(o.sub||2.2);
   const nu=Math.max(1,Math.min(40,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])/sub))),nv=Math.max(1,Math.min(40,Math.ceil(Math.hypot(d[0]-a[0],d[1]-a[1],d[2]-a[2])/sub)));
   const V=[],K=[];
   for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const p=lerp3(lerp3(a,b,i/nu),lerp3(d,c,i/nu),j/nv);V.push(p);
    const k=o.em||glass?1:bake(p[0],p[1],p[2],n[0],n[1],n[2]);K.push(ig===1?[Q.col[0]*k,Q.col[1]*k,Q.col[2]*k]:[Math.pow(Q.col[0]*k,ig),Math.pow(Q.col[1]*k,ig),Math.pow(Q.col[2]*k,ig)]);}
   for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const i0=j*(nu+1)+i,i1=i0+1,i2=i0+nu+2,i3=i0+nu+1;
    for(const t of [i0,i1,i2,i0,i2,i3]){const p=V[t];P.push(p[0],p[2],-p[1]);Cc.push(...K[t]);
     if(tx){const [su,sv,ou,ov]=o.uv||[1,1,0,0];let a0,b0;   // doku koordinatı: yatay yüzde yerel (u,v), duvarda (boy, z), metre/tekrar = o.uv
      if(Math.abs(n[2])>0.5){const q=o.F.L(p[0],p[1]);a0=q[0];b0=q[1];}else{a0=-p[0]*n[1]+p[1]*n[0];b0=p[2];}
      tx.uv.push((a0-(ou||0))/su,(b0-(ov||0))/sv);}}}}
  const mk=(p,c,mat,ro)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.computeBoundingSphere();
   const m=new THREE.Mesh(g,mat);m.renderOrder=ro;m.userData.noAO=false;group.add(m);return m;};
  this.mesh=mk(pos,col,this.opMat||opMat,3);if(gp.length)mk(gp,gc,glMat,4);
  let txTris=0;for(const k in TX){const t=TX[k],m=mk(t.p,t.c,t.mat,3);m.geometry.setAttribute('uv',new THREE.Float32BufferAttribute(t.uv,2));txTris+=t.p.length/9;}
  {const p=[],uv=[];for(const T of this.T){const [a,b,c,d]=T.p,[u0,v0,u1,v1]=T.uv,U=[[u0,v0],[u1,v0],[u1,v1],[u0,v1]];
    for(const k of [0,1,2,0,2,3]){const q=T.p[k];p.push(q[0],q[2],-q[1]);uv.push(...U[k]);}}
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeBoundingSphere();
   const m=new THREE.Mesh(g,this.texMat||texMat);m.renderOrder=3;group.add(m);}
  this.tris=(pos.length+gp.length)/9+this.T.length*2+txTris;
  this.Q=null;this.T=null;};

 /* ================= ortak parçalar ================= */
 const RISE=0.174,TREAD=0.30;
 // Yan peronlu hol: F çerçevesinde u0..u1, raylar v=±1.75, peron kenarı |v|=VB, arka duvar |v|=VW
 const VB=3.15,VW=7.65,TC=1.75,GAUGE=1.435;
 function hall(B,F,o){const {u0,u1,zP,zC}=o,zR=zP-0.9,doors=o.doors||[],holes=o.holes||[];
  // peron zemini (iki peron) + kenar şeritleri
  for(const s of [-1,1]){const va=s*VB,vb=s*VW,lo=Math.min(va,vb),hi=Math.max(va,vb);
   B.q(F,[u0,lo,zP],[u1,lo,zP],[u1,hi,zP],[u0,hi,zP],C.floor,[0,0,1],{sub:2.0});
   const e0=s*VB,e1=s*(VB+0.12),t0=s*(VB+0.45),t1=s*(VB+0.95);
   B.box(F,u0,u1,Math.min(e0,e1),Math.max(e0,e1),zP,zP+0.006,C.white,{sub:0,skip:'b'});                                  // beyaz kenar taşı
   B.box(F,u0,u1,Math.min(s*(VB+0.12),s*(VB+0.3)),Math.max(s*(VB+0.12),s*(VB+0.3)),zP,zP+0.005,C.yel,{sub:0,skip:'b'});   // sarı güvenlik şeridi (VARSAYIM)
   B.box(F,u0,u1,Math.min(t0,t1),Math.max(t0,t1),zP,zP+0.004,C.tact,{sub:0,skip:'b'});                                   // taktil şerit
   for(let k=0;k<4;k++){const r=s*(VB+0.52+k*0.12);B.box(F,u0,u1,Math.min(r,r+s*0.04),Math.max(r,r+s*0.04),zP,zP+0.012,C.edge,{sub:0,skip:'b'});} // kabartmalı çizgiler
   // peron ön yüzü (ray yatağına bakan)
   B.q(F,[u0,va,zR-0.25],[u1,va,zR-0.25],[u1,va,zP],[u0,va,zP],C.concD,[0,-s,0],{sub:3});
   // arka duvar: karo paneller + derz, kapılar
   const gaps=doors.filter(d=>d.s===s).map(d=>[d.u0,d.u1,d.zt||zP+2.6]);
   wallRun(B,F,'v',vb,-s,u0,u1,zP,zC,gaps);
   // duvar bandı + isim panoları + posterler + banklar
   B.box(F,u0,u1,Math.min(vb,vb-s*0.02),Math.max(vb,vb-s*0.02),zP+2.75,zP+2.95,C.band,{sub:3,skip:'tb'});
   for(let u=u0+10;u<u1-5;u+=20){if(gaps.some(g=>u>g[0]-3&&u<g[1]+3))continue;
    B.sign(F,u,vb-s*0.04,zP+2.1,0,-s,3.4,0.64,o.name,false);
    for(const [du,k] of [[-4.5,'p1'],[4.5,'p2'],[8,'p3']]){const uu=u+du;if(uu>u1-2||gaps.some(g=>uu>g[0]-1.5&&uu<g[1]+1.5))continue;B.sign(F,uu,vb-s*0.04,zP+1.55,0,-s,1.2,1.6,k);}
    for(const du of [-8.5,1.8]){const uu=u+du;if(gaps.some(g=>uu>g[0]-2.5&&uu<g[1]+2.5)||uu<u0+2)continue;bench(B,F,uu,vb-s*0.45,zP,s);B.ob(F,uu-1.0,uu+1.0,Math.min(vb,vb-s*0.9),Math.max(vb,vb-s*0.9),zP-0.5,zP+0.5);}
    const ub=u+6;if(!gaps.some(g=>ub>g[0]-1&&ub<g[1]+1)){B.box(F,ub-0.2,ub+0.2,Math.min(vb-s*0.05,vb-s*0.4),Math.max(vb-s*0.05,vb-s*0.4),zP,zP+0.85,C.bin);B.ob(F,ub-0.3,ub+0.3,Math.min(vb,vb-s*0.5),Math.max(vb,vb-s*0.5),zP-0.5,zP+0.5);}}
   // ışık bandı (peron üstü, tavandan asılı kanal)
   const vl=s*5.3;B.box(F,u0+1,u1-1,vl-0.12,vl+0.12,zC-0.55,zC-0.45,C.lamp,{em:1,skip:'t'});B.box(F,u0+1,u1-1,vl-0.16,vl+0.16,zC-0.45,zC-0.35,C.steel,{skip:'b'});
   for(let u=u0+4;u<u1;u+=8)B.box(F,u-0.02,u+0.02,vl-0.02,vl+0.02,zC-0.35,zC,C.steel,{sub:0});
   B.lineLight(F,u0+1,u1-1,vl,zC-0.6,0.42);
   // asılı istasyon adı tabelaları + DFI
   for(let u=u0+15;u<u1-5;u+=25){B.sign(F,u,s*5.9,zC-1.0,0,-s,2.6,0.5,o.name);for(const du of [-1,1])B.box(F,u+du-0.02,u+du+0.02,s*5.9-0.02,s*5.9+0.02,zC-0.75,zC,C.steel,{sub:0});}
   for(const u of o.dfiU||[]){const z=zC-1.05;B.box(F,u-0.1,u+0.1,s*4.4-1.32,s*4.4+1.32,z-0.36,z+0.36,C.dark);B.sign(F,u-0.11,s*4.4,z,-1,0,2.5,0.62,s>0?o.dfiA:o.dfiB,false);B.sign(F,u+0.11,s*4.4,z,1,0,2.5,0.62,s>0?o.dfiA:o.dfiB,false);
    B.box(F,u-0.02,u+0.02,s*4.4-0.02,s*4.4+0.02,z+0.36,zC,C.steel,{sub:0});}
   B.zone(F,u0,u1,lo,hi,zP,{holes:o.pHoles||[],c:zC-0.55});}
  // ray yatağı: beton (balastsız), drenaj kanalı, raylar, travers blokları, katener
  B.q(F,[u0,-VB,zR-0.25],[u1,-VB,zR-0.25],[u1,VB,zR-0.25],[u0,VB,zR-0.25],C.bed,[0,0,1],{sub:3});
  B.box(F,u0,u1,-0.25,0.25,zR-0.27,zR-0.255,C.bedD,{sub:0,skip:'b'});
  for(const tc of [-TC,TC]){B.box(F,u0,u1,tc-0.95,tc+0.95,zR-0.25,zR-0.17,C.bed,{sub:3,skip:'b'});
   for(const g of [-GAUGE/2-0.035,GAUGE/2+0.035]){B.box(F,u0,u1,tc+g-0.035,tc+g+0.035,zR-0.17,zR,C.rail,{sub:0,skip:'b',top:C.railTop});}
   for(let u=u0+0.4;u<u1;u+=0.75)for(const g of [-GAUGE/2-0.035,GAUGE/2+0.035])B.box(F,u-0.14,u+0.14,tc+g-0.17,tc+g+0.17,zR-0.17,zR-0.13,C.concD,{sub:0,skip:'b'});
   B.box(F,u0,u1,tc-0.006,tc+0.006,zR+4.55,zR+4.58,C.wire,{sub:0});                                              // kontak teli
   for(let u=u0+3;u<u1;u+=12)B.box(F,u-0.02,u+0.02,tc-0.02,tc+0.02,zR+4.58,zC,C.wire,{sub:0});}
  B.zone(F,u0,u1,-VB,VB,zR,{c:zC-0.55});
  // tavan: beton + kirişler (delikler hariç)
  for(const r of rectMinus([u0,u1,-VW,VW],holes))B.q(F,[r[0],r[2],zC],[r[1],r[2],zC],[r[1],r[3],zC],[r[0],r[3],zC],C.conc,[0,0,-1],{cam:1});
  for(let u=u0+2.5;u<u1;u+=5){if(holes.some(h=>u>h[0]-0.4&&u<h[1]+0.4))continue;B.box(F,u-0.2,u+0.2,-VW,VW,zC-0.55,zC,C.concD,{skip:'t'});}
  for(const s of [-1,1])B.box(F,u0,u1,Math.min(s*(VW-0.3),s*VW),Math.max(s*(VW-0.3),s*VW),zC-0.55,zC,C.concD,{skip:'t'});
  // uç duvarlar (peron uçları) — tünel ağzı ray yatağının üstünde açık
  for(const [u,sg] of [[u0,1],[u1,-1]]){for(const s of [-1,1])B.q(F,[u,s*VB,zR-0.25],[u,s*VW,zR-0.25],[u,s*VW,zC],[u,s*VB,zC],C.tile2,[sg,0,0],{cam:1});
   B.q(F,[u,-VB,zR+5.2],[u,VB,zR+5.2],[u,VB,zC],[u,-VB,zC],C.conc,[sg,0,0],{cam:1});
   for(const s of [-1,1]){B.box(F,Math.min(u,u+sg*0.6),Math.max(u,u+sg*0.6),Math.min(s*VB,s*(VB+0.05)),Math.max(s*VB,s*(VB+0.05)),zP,zP+1.0,C.steel,{sub:0});
    B.ob(F,Math.min(u,u+sg*0.8),Math.max(u,u+sg*0.8),Math.min(s*VB,s*VW),Math.max(s*VB,s*VW),zP-0.5,zP+2);}}
  return zR;}
 // duvar dizisi: sabit v (ax='v', sabit değer c) boyunca u0..u1, yüz normali ns; gaps=[[a,b,zTop]] kapılar
 function wallRun(B,F,ax,c,ns,a0,a1,z0,z1,gaps,col,opt){gaps=(gaps||[]).slice().sort((p,q)=>p[0]-q[0]);
  const P=(a,z)=>ax==='v'?[a,c,z]:[c,a,z],N=ax==='v'?[0,ns,0]:[ns,0,0];
  const piece=(a,b,za,zb,cc)=>{if(b-a<1e-3||zb-za<1e-3)return;B.q(F,P(a,za),P(b,za),P(b,zb),P(a,zb),cc,N,{cam:1,sub:2.4,...opt});};
  const panels=(a,b,za,zb)=>{for(let x=a;x<b-1e-3;){const e=Math.min(b,Math.floor(x/1.25+1)*1.25);const k=Math.floor(x/1.25)&1;piece(x,e,za,zb,col||(k?C.tile:C.tile2));
    if(!col&&e<b-0.01){const off=ax==='v'?[0,ns*0.006]:[ns*0.006,0];const Pj=(aa,z)=>{const p=P(aa,z);return [p[0]+off[0],p[1]+off[1],z];};B.q(F,Pj(e-0.015,za),Pj(e+0.015,za),Pj(e+0.015,zb),Pj(e-0.015,zb),C.joint,N,{sub:0});}x=e;}};
  let x=a0;for(const [ga,gb,gt] of gaps){panels(x,Math.max(x,ga),z0,z1);piece(ga,gb,gt,z1,C.tile2);x=Math.max(x,gb);}panels(x,a1,z0,z1);}
 function rectMinus(r,holes){const us=[r[0],r[1]],vs=[r[2],r[3]];for(const h of holes){if(h[0]>r[0]&&h[0]<r[1])us.push(h[0]);if(h[1]>r[0]&&h[1]<r[1])us.push(h[1]);if(h[2]>r[2]&&h[2]<r[3])vs.push(h[2]);if(h[3]>r[2]&&h[3]<r[3])vs.push(h[3]);}
  us.sort((a,b)=>a-b);vs.sort((a,b)=>a-b);const out=[];
  for(let i=0;i<us.length-1;i++){const a=us[i],b=us[i+1];if(b-a<1e-4)continue;let run=null;
   for(let j=0;j<vs.length-1;j++){const c=vs[j],d=vs[j+1];if(d-c<1e-4)continue;const mu=(a+b)/2,mv=(c+d)/2,inH=holes.some(h=>mu>h[0]&&mu<h[1]&&mv>h[2]&&mv<h[3]);
    if(inH){if(run){out.push(run);run=null;}}else{if(run&&Math.abs(run[3]-c)<1e-4)run[3]=d;else{if(run)out.push(run);run=[a,b,c,d];}}}if(run)out.push(run);}
  return out;}
 function bench(B,F,u,v,z,s){B.box(F,u-0.9,u+0.9,v-0.22,v+0.22,z+0.42,z+0.47,C.bench,{sub:0});B.box(F,u-0.9,u+0.9,v+s*0.2-0.03,v+s*0.2+0.03,z+0.47,z+0.85,C.bench,{sub:0});
  for(const du of [-0.7,0.7])B.box(F,u+du-0.03,u+du+0.03,v-0.2,v+0.2,z,z+0.42,C.steel,{sub:0});}
 // basit tünel: yol (u,v) noktaları boyunca dikdörtgen kesit, iki hat; uçta siyah kapak
 function tunnel(B,F,pts,zR,hw,dir){const H=5.2;let prev=null;
  for(let i=0;i<pts.length;i++){const [u,v]=pts[i],[un,vn]=pts[Math.min(i+1,pts.length-1)],[up,vp]=pts[Math.max(i-1,0)];const tu=un-up,tv=vn-vp,tl=Math.hypot(tu,tv),nu=-tv/tl,nv=tu/tl;
   const cs={L:[u+nu*hw,v+nv*hw],R:[u-nu*hw,v-nv*hw],t:[u+nu*TC,v+nv*TC],r:[u-nu*TC,v-nv*TC],n:[nu,nv],c:[u,v]};
   if(prev){const a=prev,b=cs;
    B.q(F,[...a.L,zR-0.25],[...b.L,zR-0.25],[...b.R,zR-0.25],[...a.R,zR-0.25],C.bed,[0,0,1],{sub:3});
    B.q(F,[...a.L,zR+H],[...b.L,zR+H],[...b.R,zR+H],[...a.R,zR+H],C.conc,[0,0,-1],{cam:1,sub:3});
    B.q(F,[...a.L,zR-0.25],[...b.L,zR-0.25],[...b.L,zR+H],[...a.L,zR+H],C.conc,[-a.n[0],-a.n[1],0],{cam:1,sub:3});
    B.q(F,[...a.R,zR-0.25],[...b.R,zR-0.25],[...b.R,zR+H],[...a.R,zR+H],C.conc,[a.n[0],a.n[1],0],{cam:1,sub:3});
    for(const k of ['t','r'])for(const g of [-GAUGE/2,GAUGE/2]){const A=[a[k][0]+a.n[0]*g,a[k][1]+a.n[1]*g],Bb=[b[k][0]+b.n[0]*g,b[k][1]+b.n[1]*g];
     B.q(F,[A[0]-a.n[0]*0.035,A[1]-a.n[1]*0.035,zR],[Bb[0]-b.n[0]*0.035,Bb[1]-b.n[1]*0.035,zR],[Bb[0]+b.n[0]*0.035,Bb[1]+b.n[1]*0.035,zR],[A[0]+a.n[0]*0.035,A[1]+a.n[1]*0.035,zR],C.railTop,[0,0,1],{sub:0});}
    for(const k of ['t','r'])B.q(F,[a[k][0]-a.n[0]*0.006,a[k][1]-a.n[1]*0.006,zR+4.56],[b[k][0]-b.n[0]*0.006,b[k][1]-b.n[1]*0.006,zR+4.56],[b[k][0]+b.n[0]*0.006,b[k][1]+b.n[1]*0.006,zR+4.56],[a[k][0]+a.n[0]*0.006,a[k][1]+a.n[1]*0.006,zR+4.56],C.wire,[0,0,-1],{sub:0});}
   if(i%2===0&&i>0)B.box(F,u+nu*(hw-0.05)-0.15,u+nu*(hw-0.05)+0.15,v+nv*(hw-0.05)-0.15,v+nv*(hw-0.05)+0.15,zR+2.2,zR+2.32,C.lampDim,{em:1,sub:0});
   if(i>0)B.light(F,u,v,zR+2.5,0.05);
   prev=cs;}
  const e=prev;B.q(F,[...e.L,zR-0.25],[...e.R,zR-0.25],[...e.R,zR+H],[...e.L,zR+H],C.dark,[-dir[0],-dir[1],0],{em:1,cam:1});}
 function arc(u0,v0,deg0,len,turnDeg,n){const pts=[[u0,v0]];let a=deg0*D2R,u=u0,v=v0;const st=len/n,da=turnDeg*D2R/n;for(let i=0;i<n;i++){a+=da/2;u+=Math.cos(a)*st;v+=Math.sin(a)*st;a+=da/2;pts.push([u,v]);}return pts;}
 // merdiven seti: u boyunca uTop→uBot, v aralığı [va,vb]; yürüyen merdiven va tarafında (1.1 m), sabit merdiven geri kalanında
 function stairs(B,F,o){const {uTop,uBot,va,vb,zTop,zBot}=o,dir=Math.sign(uBot-uTop),run=Math.abs(uBot-uTop),drop=zTop-zBot,ev=va<vb?[va,va+1.1]:[va-1.1,va],sv=va<vb?[va+1.2,vb]:[vb,va-1.2];
  const H=(u)=>zTop-Math.max(0,Math.min(1,(u-uTop)/(uBot-uTop)))*drop;
  const n=o.n||Math.max(4,Math.round(drop/RISE)),r=drop/n,tr=run/n;
  // sabit merdiven (granit basamak + burun şeridi)
  for(let i=0;i<n;i++){const a=uTop+dir*i*tr,b=a+dir*tr,z=zTop-(i+1)*r;B.box(F,Math.min(a,b),Math.max(a,b),sv[0],sv[1],z-0.02,z+0.0,i&1?C.gran:C.gran2,{sub:0,skip:'bsn'});
   B.q(F,[a,sv[0],z],[a,sv[1],z],[a,sv[1],z+r],[a,sv[0],z+r],i&1?C.gran:C.gran2,[-dir,0,0],{sub:0});
   B.box(F,a+dir*0.0,a+dir*0.05,Math.min(sv[0],sv[1])+0.05,Math.max(sv[0],sv[1])-0.05,z+r,z+r+0.004,C.tact,{sub:0,skip:'b'});}
  B.slab(F,uTop,zTop,uBot,zBot,0.35,Math.min(...sv),Math.max(...sv),C.concD,{sub:2});
  // yürüyen merdiven: basamak profili, balustrad (paslanmaz), siyah tutamak
  const em=(ev[0]+ev[1])/2,s0=uTop+dir*1.2,s1=uBot-dir*1.2,ne=Math.round(Math.abs(s1-s0)/0.4),dr=drop/ne;
  B.box(F,Math.min(uTop,s0),Math.max(uTop,s0),ev[0],ev[1],zTop-0.02,zTop,C.steel,{sub:0,skip:'b'});
  B.box(F,Math.min(uBot,s1),Math.max(uBot,s1),ev[0],ev[1],zBot-0.02,zBot,C.steel,{sub:0,skip:'b'});
  for(let i=0;i<ne;i++){const a=s0+dir*i*Math.abs(s1-s0)/ne,b=a+dir*Math.abs(s1-s0)/ne,z=zTop-(i+1)*dr;
   B.box(F,Math.min(a,b),Math.max(a,b),em-0.5,em+0.5,z-0.02,z,C.escStep,{sub:0,skip:'bsn'});B.q(F,[a,em-0.5,z],[a,em+0.5,z],[a,em+0.5,z+dr],[a,em-0.5,z+dr],C.esc,[-dir,0,0],{sub:0});
   B.box(F,Math.min(a,b),Math.max(a,b),em-0.5,em-0.45,z,z+0.004,C.yel,{sub:0,skip:'b'});B.box(F,Math.min(a,b),Math.max(a,b),em+0.45,em+0.5,z,z+0.004,C.yel,{sub:0,skip:'b'});}
  for(const sv2 of [ev[0]+0.02,ev[1]-0.02]){B.slab(F,s0,zTop+0.95,s1,zBot+0.95,0.95,sv2-0.03,sv2+0.03,C.steel,{});
   B.box(F,Math.min(uTop,s0),Math.max(uTop,s0),sv2-0.03,sv2+0.03,zTop,zTop+0.95,C.steel,{sub:0});B.box(F,Math.min(uBot,s1),Math.max(uBot,s1),sv2-0.03,sv2+0.03,zBot,zBot+0.95,C.steel,{sub:0});
   B.slab(F,s0,zTop+1.03,s1,zBot+1.03,0.08,sv2-0.045,sv2+0.045,C.rub,{});B.box(F,Math.min(uTop,s0),Math.max(uTop,s0),sv2-0.045,sv2+0.045,zTop+0.95,zTop+1.03,C.rub,{sub:0});
   B.box(F,Math.min(uBot,s1),Math.max(uBot,s1),sv2-0.045,sv2+0.045,zBot+0.95,zBot+1.03,C.rub,{sub:0});}
  B.slab(F,s0,zTop-0.3,s1,zBot-0.3,0.7,ev[0],ev[1],C.steel,{sub:2});
  // dış yan paneller (merdiven bloğunun iki uzun kenarı, alt kota kadar)
  const lo=Math.min(va,vb)-0.05,hi=Math.max(va,vb)+0.05;
  for(const [v,s] of [[lo,-1],[hi,1]]){B.q(F,[uTop,v,zTop+0.05],[uBot,v,zBot+0.05],[uBot,v,o.encl!=null?o.encl:zBot+1.1],[uTop,v,o.encl!=null?o.encl:zTop+1.1],C.tile2,[0,s,0],{sub:2.4,cam:o.encl!=null?1:0});
   if(o.encl!=null)B.q(F,[uTop,v,zTop-0.3],[uBot,v,zBot-0.3],[uBot,v,o.encl],[uTop,v,o.encl],C.tile,[0,-s,0],{sub:2.4});   // kuyu içi
   B.q(F,[uTop,v,zTop-0.3],[uBot,v,zBot-0.3],[uBot,v,zBot],[uTop,v,zBot],C.tile,[0,s,0],{sub:2.4});}
  // el tırabzanı (sabit merdiven, duvar tarafı)
  const hv=va<vb?vb-0.08:vb+0.08;B.slab(F,uTop,zTop+0.92,uBot,zBot+0.92,0.05,hv-0.025,hv+0.025,C.steel,{});
  B.zone(F,Math.min(uTop,uBot),Math.max(uTop,uBot),Math.min(va,vb),Math.max(va,vb),(u)=>H(u),o.encl!=null?{c:o.encl}:{ch:2.4});
  // merdivenin altı peron kotunda geçilmez
  const ua=uBot-dir*1.4;B.ob(F,Math.min(ua,uTop),Math.max(ua,uTop),Math.min(va,vb)-0.15,Math.max(va,vb)+0.15,zBot-0.5,zBot+0.25);
  return H;}
 // dağıtım katı / koridor odası: zemin + tavan + duvarlar (kapı boşluklarıyla), ışık şeritleri
 function room(B,F,o){const {u0,u1,v0,v1,z,zc}=o,holes=o.holes||[],doors=o.doors||{};
  for(const r of rectMinus([u0,u1,v0,v1],holes))B.q(F,[r[0],r[2],z],[r[1],r[2],z],[r[1],r[3],z],[r[0],r[3],z],o.floor||C.floor2,[0,0,1],{sub:2.0,...o.floorOpt});
  B.q(F,[u0,v0,zc],[u1,v0,zc],[u1,v1,zc],[u0,v1,zc],o.ceil||C.conc,[0,0,-1],{cam:1,sub:2.4});
  // delik kenarları (döşeme kalınlığı)
  for(const h of holes){const zb=o.slabBot!=null?o.slabBot:z-0.6;
   B.q(F,[h[0],h[2],zb],[h[1],h[2],zb],[h[1],h[2],z],[h[0],h[2],z],C.concD,[0,1,0],{});B.q(F,[h[0],h[3],zb],[h[1],h[3],zb],[h[1],h[3],z],[h[0],h[3],z],C.concD,[0,-1,0],{});
   B.q(F,[h[0],h[2],zb],[h[0],h[3],zb],[h[0],h[3],z],[h[0],h[2],z],C.concD,[1,0,0],{});B.q(F,[h[1],h[2],zb],[h[1],h[3],zb],[h[1],h[3],z],[h[1],h[2],z],C.concD,[-1,0,0],{});}
  const W=(side,c,ns,a0,a1)=>{if(doors[side]===false)return;wallRun(B,F,side==='s'||side==='n'?'v':'u',c,ns,a0,a1,z,zc,(doors[side]||[]).map(d=>[d[0],d[1],d[2]!=null?d[2]:z+2.7]),o.wall,o.wallOpt);};
  W('s',v0,1,u0,u1);W('n',v1,-1,u0,u1);W('w',u0,1,v0,v1);W('e',u1,-1,v0,v1);
  // süpürgelik
  for(const [a,b,c,d] of [[u0,u1,v0,v0+0.03],[u0,u1,v1-0.03,v1]])B.box(F,a,b,c,d,z,z+0.1,C.concD,{sub:0,skip:'b'});
  // ışık şeritleri (u yönünde)
  for(const vl of o.lightsV||[]){B.box(F,u0+0.8,u1-0.8,vl-0.1,vl+0.1,zc-0.06,zc-0.01,C.lamp,{em:1,skip:'t'});B.lineLight(F,u0+0.8,u1-0.8,vl,zc-0.3,0.34);}
  B.zone(F,u0,u1,v0,v1,z,{holes:holes.map(h=>[h[0]-0.05,h[1]+0.05,h[2]-0.05,h[3]+0.05]),exit:o.exit,c:zc});}
 // delik korkuluğu (cam + paslanmaz küpeşte), 3 kenar (giriş ucu açık): openEnd = 'w'|'e'
 function holeRail(B,F,h,z,openEnd){const segs=[[h[0],h[2],h[1],h[2]],[h[0],h[3],h[1],h[3]]];if(openEnd!=='w')segs.push([h[0],h[2],h[0],h[3]]);if(openEnd!=='e')segs.push([h[1],h[2],h[1],h[3]]);
  for(const [a,b,c,d] of segs){B.box(F,Math.min(a,c)-0.03,Math.max(a,c)+0.03,Math.min(b,d)-0.03,Math.max(b,d)+0.03,z+1.0,z+1.06,C.steel,{sub:0});
   B.box(F,Math.min(a,c)-0.01,Math.max(a,c)+0.01,Math.min(b,d)-0.01,Math.max(b,d)+0.01,z+0.05,z+0.98,C.white,{glass:1,sub:0});
   B.ob(F,Math.min(a,c)-0.05,Math.max(a,c)+0.05,Math.min(b,d)-0.05,Math.max(b,d)+0.05,z-0.5,z+0.5);}}
 function column(B,F,u,v,z0,z1){B.box(F,u-0.3,u+0.3,v-0.3,v+0.3,z0,z1,C.tile,{skip:'tb'});B.box(F,u-0.32,u+0.32,v-0.32,v+0.32,z0,z0+0.12,C.concD,{sub:0,skip:'b'});B.ob(F,u-0.32,u+0.32,v-0.32,v+0.32,z0-0.5,z0+0.5);}
 function ticketMachine(B,F,u,v,z,nv){B.box(F,u-0.42,u+0.42,v-0.3,v+0.3,z,z+1.75,C.ticket);B.box(F,u-0.42,u+0.42,v-0.3,v+0.3,z+1.75,z+1.85,C.ticketY,{sub:0});
  B.sign(F,u,v+nv*0.3,z+1.0,0,nv,0.8,1.2,'tm',false);B.ob(F,u-0.5,u+0.5,v-0.4,v+0.4,z-0.5,z+0.5);}
 // SSB DT8 (iki parçalı, ~38.8 m, sarı) — oranlar genel bilgiye göre, ayrıntılar VARSAYIM
 function dt8(B,F,uF,v,zR,dir,destKey){const W2=1.325,cars=[[0,19.2],[19.6,38.8]],z0=zR+0.55,zF=zR+1.0,zW0=zR+1.85,zW1=zR+2.95,zT=zR+3.45;
  const U=(s)=>uF-dir*s;
  for(const [a,b] of cars){const ua=U(a),ub=U(b),lo=Math.min(ua,ub),hi=Math.max(ua,ub),nose=(a===0?(dir>0?'e':'w'):(dir>0?'w':'e'));
   const cut=1.4,l0=nose==='w'?lo+cut:lo,h0=nose==='e'?hi-cut:hi;
   B.box(F,l0,h0,v-W2,v+W2,z0,zF,C.trainG,{sub:3,skip:'tb'});B.box(F,l0,h0,v-W2,v+W2,zF,zW0,C.trainY,{sub:3,skip:'tb'});
   B.box(F,l0,h0,v-W2-0.005,v+W2+0.005,zW0,zW1,C.glass,{sub:3,skip:'tbwe'});B.box(F,l0,h0,v-W2,v+W2,zW0,zW1,C.trainY,{sub:3,skip:'tbsn'});
   B.box(F,l0,h0,v-W2,v+W2,zW1,zT,C.trainY,{sub:3,skip:'b',top:C.trainG});B.box(F,l0,h0,v-W2-0.006,v+W2+0.006,zF+0.05,zF+0.17,C.trainW,{sub:3,skip:'tbwe'});
   // kapılar (her yanda 2 çift kanat)
   for(const f of [0.27,0.73]){const uc=lo+(hi-lo)*f;for(const s of [-1,1]){const vv=v+s*(W2+0.008);B.q(F,[uc-0.65,vv,zF+0.02],[uc+0.65,vv,zF+0.02],[uc+0.65,vv,zW1],[uc-0.65,vv,zW1],mul(C.trainY,0.8),[0,s,0],{sub:0});
     B.q(F,[uc-0.55,vv+s*0.002,zW0-0.4],[uc+0.55,vv+s*0.002,zW0-0.4],[uc+0.55,vv+s*0.002,zW1-0.1],[uc-0.55,vv+s*0.002,zW1-0.1],C.glass,[0,s,0],{sub:0});
     B.q(F,[uc-0.015,vv+s*0.004,zF+0.02],[uc+0.015,vv+s*0.004,zF+0.02],[uc+0.015,vv+s*0.004,zW1],[uc-0.015,vv+s*0.004,zW1],C.trainB,[0,s,0],{sub:0});}}
   // burun: eğimli siyah ön cam + sarı alt + farlar
   if(a===0){const ue=nose==='e'?hi:lo,ui=nose==='e'?h0:l0,sg=nose==='e'?1:-1;
    B.box(F,Math.min(ui,ue-sg*0.25),Math.max(ui,ue-sg*0.25),v-W2+0.08,v+W2-0.08,z0,zW0,C.trainY,{sub:0,skip:'tb'});
    B.q(F,[ue-sg*0.25,v-W2+0.08,zW0],[ue-sg*0.25,v+W2-0.08,zW0],[ui,v+W2-0.15,zT],[ui,v-W2+0.15,zT],C.trainB,[sg,0,0.6],{sub:0});
    for(const s of [-1,1])B.q(F,[ui,v+s*W2,zW0],[ue-sg*0.25,v+s*(W2-0.08),zW0],[ui,v+s*(W2-0.15),zT],[ui,v+s*W2,zT],C.trainB,[0,s,0],{sub:0});
    for(const s of [-0.85,0.85])B.box(F,Math.min(ue-sg*0.27,ue-sg*0.22),Math.max(ue-sg*0.27,ue-sg*0.22),v+s-0.12,v+s+0.12,zF+0.15,zF+0.3,[2.2,2.1,1.9],{em:1,sub:0});
    B.box(F,Math.min(ue-sg*0.3,ue-sg*0.26),Math.max(ue-sg*0.3,ue-sg*0.26),v-W2+0.1,v+W2-0.1,z0,zF-0.05,C.trainB,{sub:0});
    const du=ui+sg*0.35;B.tq(F,[du+sg*0.02,v-0.7*sg,zT-0.42],[du+sg*0.02,v+0.7*sg,zT-0.42],[du+sg*0.02,v+0.7*sg,zT-0.12],[du+sg*0.02,v-0.7*sg,zT-0.12],destKey);}
   else{const ue=nose==='e'?hi:lo,ui=nose==='e'?h0:l0,sg=nose==='e'?1:-1;B.box(F,Math.min(ui,ue),Math.max(ui,ue),v-W2+0.1,v+W2-0.1,z0,zT-0.1,C.trainY,{sub:0});
    B.box(F,Math.min(ue,ue-sg*0.05),Math.max(ue,ue-sg*0.05),v-0.9,v+0.9,zW0,zW1,C.trainB,{sub:0});}
   // bojiler
   for(const f of [0.12,0.88])B.box(F,lo+(hi-lo)*f-1.1,lo+(hi-lo)*f+1.1,v-1.0,v+1.0,zR+0.1,z0,C.trainB,{sub:0,skip:'b'});}
  // körük + pantograf
  const um=U(19.4);B.box(F,um-0.2,um+0.2,v-1.15,v+1.15,z0+0.1,zT-0.1,C.trainB,{sub:0});
  const up=U(9.6);B.box(F,up-0.6,up+0.6,v-0.5,v+0.5,zT,zT+0.25,C.trainB,{sub:0});
  for(const s of [-1,1]){B.slab(F,up-0.9,zT+0.3,up,zT+0.95,0.04,v+s*0.4-0.02,v+s*0.4+0.02,C.trainB,{});B.slab(F,up,zT+0.95,up+0.4,zR+4.55,0.04,v+s*0.4-0.02,v+s*0.4+0.02,C.trainB,{});}
  B.box(F,up+0.25,up+0.55,v-0.8,v+0.8,zR+4.5,zR+4.55,C.trainB,{sub:0});
  }

 /* ================= SCHLOSSPLATZ ================= */
 const stations=[];
 function opInfo(id){const O=(typeof UBAHN_OPENINGS!=='undefined'?UBAHN_OPENINGS:[]).find(o=>o.id===id);if(!O)return null;
  const F=Fr(O.cx,O.cy,O.rot/D2R);return {O,F,zf:hAt(O.cx,O.cy)-O.depth,tail:O.l/2+5.5,W:O.w};}
 {const B=new Bld(),F=Fr(-152,116,59),G=new THREE.Group();G.name='ubahn-schlossplatz';
  const ob=opInfo('bolzstrasse'),ok=opInfo('koenigsbau-sued');
  const zM=ob?ob.zf:-3.6,zMC=zM+3.0,zP=zM-5.4,zHC=zM-0.6;
  // Bolzstraße girişinin derin ucu → istasyon çerçevesi
  const bEnd=ob?F.L(...ob.F.W(ob.tail,0)):[23,4],kEnd=ok?F.L(...ok.F.W(ok.tail,0)):[-36.3,24.3],zK=ok?ok.zf:zM+1.5;
  const MU0=kEnd[0]-1.5,MU1=bEnd[0]-0.4,MV0=-8.5,MV1=9.0,MID0=6.5,MID1=12.5;   // MID0..MID1 = Königsbau-Mittelausgang (Treppe, +v-Wand)
  // merdiven delikleri (dağıtım katı döşemesi + peron holü tavanı)
  const run=Math.round(5.4/RISE)*TREAD;   // 31 × 0.30 = 9.3 m
  const SA={uTop:-3,uBot:-3-run,va:4.85,vb:7.6},SB={uTop:3,uBot:3+run,va:-4.85,vb:-7.6};
  const hA=[SA.uBot+run*0.42,SA.uTop,4.75,7.65],hB=[SB.uTop,SB.uTop+run*0.58,-7.65,-4.75];
  room(B,F,{u0:MU0,u1:MU1,v0:MV0,v1:MV1,z:zM,zc:zMC,holes:[hA,hB],slabBot:zHC,lightsV:[-5.5,0,5.5],
   doors:{e:[[bEnd[1]-3.2,bEnd[1]+3.2,zMC-0.01]],n:[[kEnd[0]+1.6,kEnd[0]+7.6],[MID0,MID1,zMC-0.2]]}});
  holeRail(B,F,hA,zM,'e');holeRail(B,F,hB,zM,'w');
  for(let u=MU0+6;u<MU1-2;u+=7.5)if(!(u>hA[0]-1&&u<hB[1]+1))column(B,F,u,0,zM,zMC);
  // bilet makineleri, WC kapısı, yönlendirme
  for(const u of [8,9.1,10.2])ticketMachine(B,F,u,MV0+0.35,zM,1);
  B.box(F,MU0+4,MU0+5.2,MV0,MV0+0.05,zM,zM+2.2,lin(0x5a6470),{sub:0});B.box(F,MU0+5.3,MU0+6.5,MV0,MV0+0.05,zM,zM+2.2,lin(0x5a6470),{sub:0});B.sign(F,MU0+5.25,MV0+0.08,zM+2.95,0,1,0.6,0.45,'wc');
  B.sign(F,(MU0+MU1)/2-6,MV1-0.06,zM+2.2,0,-1,3.6,0.45,'exSP',false);B.sign(F,MU1-0.06,bEnd[1],zMC-0.25,-1,0,3.2,0.4,'exB');
  B.sign(F,-1,4.0,zMC-0.5,-1,0,3.2,0.4,'gl');B.sign(F,1,-4.0,zMC-0.5,1,0,3.2,0.4,'gl');
  for(const [u,k] of [[MU0+10,'p1'],[MU0+12,'p3'],[MU1-8,'p2']])B.sign(F,u,MV1-0.05,zM+1.5,0,-1,1.2,1.6,k);
  // Bolzstraße bağlantısı (giriş kuyruğu ile çakışan 1 m) — exit
  B.zone(F,MU1-0.5,bEnd[0]+0.6,bEnd[1]-2.6,bEnd[1]+2.6,zM,{exit:true,c:zM+3});
  for(const oi of [ob,ok])if(oi)B.camZone(oi.F,oi.O.l/2-0.6,oi.tail+0.2,-oi.W/2+0.1,oi.W/2-0.1,oi.zf,oi.zf+3);
  // Königsbau güney bağlantısı: kuyruk → koridor (zK) → basamaklar → dağıtım katı
  {const ku=kEnd[0],kv=kEnd[1],sv0=MV1+2.4,sv1=sv0+(zK-zM)/RISE*TREAD;
   room(B,F,{u0:ku+0.5,u1:ku+7.6,v0:kv-3,v1:kv+3,z:zK,zc:zK+3.0,lightsV:[kv],doors:{w:[[kv-3,kv+3,zK+3.0]],s:[[ku+1.6,ku+7.6,zK+3.0]]},exit:false});
   B.zone(F,ku-0.9,ku+0.6,kv-2.6,kv+2.6,zK,{exit:true,c:zK+3});
   // koridor (v yönünde) + basamaklar
   const cu0=ku+1.6,cu1=ku+7.6;
   B.zone(F,cu0,cu1,sv1,kv-3,zK,{c:zK+3});B.zone(F,cu0,cu1,MV1-0.2,sv0,zM,{c:zK+3});
   B.zone(F,cu0,cu1,sv0,sv1,(u,v)=>zM+(v-sv0)/(sv1-sv0)*(zK-zM),{c:zK+3});
   const nS=Math.round((zK-zM)/RISE);for(let i=0;i<nS;i++){const va=sv0+i*(sv1-sv0)/nS,vb=va+(sv1-sv0)/nS,z=zM+(i+1)*(zK-zM)/nS;B.box(F,cu0,cu1,va,vb,zM,z,i&1?C.gran:C.gran2,{sub:0,skip:'bwe'});}
   B.q(F,[cu0,MV1,zM],[cu1,MV1,zM],[cu1,sv0,zM],[cu0,sv0,zM],C.floor2,[0,0,1],{});B.q(F,[cu0,sv1,zK],[cu1,sv1,zK],[cu1,kv-3,zK],[cu0,kv-3,zK],C.floor2,[0,0,1],{});
   for(const [u,s] of [[cu0,1],[cu1,-1]])B.q(F,[u,MV1,zM-0.5],[u,kv-3,zM-0.5],[u,kv-3,zK+3.0],[u,MV1,zK+3.0],C.tile,[s,0,0],{cam:1,sub:2.4});
   B.q(F,[cu0,MV1,zK+3.0],[cu1,MV1,zK+3.0],[cu1,kv-3,zK+3.0],[cu0,kv-3,zK+3.0],C.conc,[0,0,-1],{cam:1});
   B.q(F,[cu0,MV1,zMC],[cu1,MV1,zMC],[cu1,MV1,zK+3.0],[cu0,MV1,zK+3.0],C.tile2,[0,1,0],{cam:1});
   B.box(F,(cu0+cu1)/2-0.1,(cu0+cu1)/2+0.1,MV1+0.8,kv-3.8,zK+2.94,zK+2.99,C.lamp,{em:1,skip:'t'});
   for(let v=MV1+1;v<kv-3;v+=2.4)B.light(F,(cu0+cu1)/2,v,zK+2.7,0.35);
   B.sign(F,(cu0+cu1)/2,kv-3.05,zK+2.6,0,-1,3.4,0.42,'exSP');}
  // Königsbau-Mittelausgang (VVS-Plan/Fakten: „Königsbau Mittelausgang (Treppe)"): Treppe von der Verteilerebene nach oben (+v, Richtung Königsbau) zu einer Glastür.
  // ANNAHME: Lage (u 6,5…12,5), Treppenhöhe 4,4 m, 25 Stufen; die Königsbau-Passage dahinter ist NICHT modelliert → Tür geschlossen (Zugang gesperrt).
  {const FC=Fr(...F.W((MID0+MID1)/2,MV1),59+90),hw=(MID1-MID0)/2,nSt=25,rise=4.4/nSt,tr=0.30,run=nSt*tr,zTop=zM+4.4,uD=run+3.0;   // FC: u → F.+v, v → F.−u
   const zS=(u)=>zM+Math.max(0,Math.min(1,u/run))*4.4;
   for(let i=0;i<nSt;i++){const a=i*tr,z=zM+(i+1)*rise;B.box(FC,a,a+tr,-hw,hw,zM,z,i&1?C.gran:C.gran2,{sub:0,skip:'bsne'});}
   B.q(FC,[0,-hw,zM],[0,hw,zM],[0,hw,zM+rise],[0,-hw,zM+rise],C.gran,[-1,0,0],{sub:0});
   B.q(FC,[run,-hw,zTop],[uD,-hw,zTop],[uD,hw,zTop],[run,hw,zTop],C.floor2,[0,0,1],{});
   for(const [v,sg] of [[-hw,1],[hw,-1]]){B.q(FC,[0,v,zM-0.5],[uD,v,zM-0.5],[uD,v,zTop+2.7],[0,v,zM+2.9],C.tile,[0,sg,0],{cam:1,sub:2.4});
    const hv=v+sg*0.1;B.slab(FC,0.2,zM+0.95,run,zTop+0.95,0.05,hv-0.025,hv+0.025,C.steel,{});}
   B.q(FC,[0,-hw,zM+2.9],[run,-hw,zTop+2.7],[run,hw,zTop+2.7],[0,hw,zM+2.9],C.conc,[0,0,-1],{cam:1});
   B.q(FC,[run,-hw,zTop+2.7],[uD,-hw,zTop+2.7],[uD,hw,zTop+2.7],[run,hw,zTop+2.7],C.conc,[0,0,-1],{cam:1});
   // Glastür (geschlossen) + Rahmen + Schild
   B.q(FC,[uD,-hw,zTop],[uD,hw,zTop],[uD,hw,zTop+2.7],[uD,-hw,zTop+2.7],C.tile2,[-1,0,0],{cam:1});
   B.box(FC,uD-0.1,uD,-hw+0.5,hw-0.5,zTop,zTop+2.4,C.dark,{sub:0});B.box(FC,uD-0.16,uD-0.1,-hw+0.6,hw-0.6,zTop+0.1,zTop+2.3,mul(C.glass,1.6),{sub:0,skip:'bsne'});
   B.sign(FC,uD-0.14,0,zTop+2.55,-1,0,2.6,0.34,'dSperr2',false);
   for(let k=0;k<4;k++)B.light(FC,1.2+k*2.4,0,Math.min(zM+2.9+k*1.5,zTop+2.4)-0.3,0.55);B.light(FC,run+1.5,0,zTop+2.3,0.6);
   B.zone(FC,-0.4,run,-hw+0.1,hw-0.1,zS,{ch:2.5});B.zone(FC,run-0.3,uD-0.3,-hw+0.1,hw-0.1,zTop,{ch:2.6});
   B.ob(FC,uD-0.8,uD+0.1,-hw,hw,zTop-0.5,zTop+3);}
  B.sign(F,(MID0+MID1)/2,MV1-0.06,zMC-0.45,0,-1,3.6,0.45,'exKB',false);
  // peron holü + merdivenler
  hall(B,F,{u0:-40,u1:40,zP,zC:zHC,name:'nSP',holes:[hA,hB],dfiU:[-20,20],dfiA:'dL',dfiB:'dR'});
  stairs(B,F,{...SA,zTop:zM,zBot:zP});stairs(B,F,{...SB,zTop:zM,zBot:zP});
  // tüneller: Hbf yönü (KD, hafif sola), Charlottenplatz yönü (GB → GD'ye kıvrılır, Planie altı)
  const zR=zP-0.9;
  tunnel(B,F,arc(40,0,0,36,-8,6),zR,3.6,[1,0]);tunnel(B,F,arc(-40,0,180,42,28,7),zR,3.6,[-1,0]);
  // peronda bekleyen DT8: Charlottenplatz yönü (+v hattı, −u'ya gidiyor)
  dt8(B,F,-37.5,TC,zR,-1,'dest');
  B.finish(G);scene.add(G);
  stations.push({name:'Schlossplatz',B,G,F,c:F.W(-5,8),r:70,lv:{zM,zP,zK,bEnd,kEnd}});}

 /* ================= CHARLOTTENPLATZ ================= */
 {const B=new Bld(),F=Fr(137.5,-215.3,-50),G=new THREE.Group();G.name='ubahn-charlottenplatz';
  const CP=(typeof CHARLOTTENPLATZ!=='undefined')?CHARLOTTENPLATZ.ramp:null;
  const RF=CP?Fr(CP.ox,CP.oy,CP.ang):null;
  // rampa derin ucu kotu: schlossplatz.js rpFloor ile aynı formül (rim(s0) − %6.5)
  const zC=CP?(1.8+0.034*CP.s0)-0.065*(CP.s1-CP.s0):-1.6;
  const rEnd=CP?F.L(...RF.W(CP.s1+0.4,0)):[-28.4,-14.3];
  const zCC=zC+3.0,zPA=zC-5.4,zHA=zC-0.6,zRA=zPA-0.9,zPB=zPA-6.6,zHB=zRA-0.65,Ub=-20;
  const MU0=rEnd[0]+2.6,MU1=4,MV0=-18.5,MV1=7.8;
  const run=Math.round(5.4/RISE)*TREAD,run2=Math.round(6.6/RISE)*TREAD;
  const SA={uTop:2,uBot:2-run,va:4.85,vb:7.6},SB={uTop:2,uBot:2-run,va:-4.85,vb:-7.6};
  const hA=[SA.uBot+run*0.42,SA.uTop,4.75,7.65],hB=[SB.uBot+run*0.42,SB.uTop,-7.65,-4.75];
  room(B,F,{u0:MU0,u1:MU1,v0:MV0,v1:MV1,z:zC,zc:zCC,holes:[hA,hB],slabBot:zHA,lightsV:[-14,-7,0,5.5],doors:{w:[[rEnd[1]-2.4,rEnd[1]+2.4]]}});
  holeRail(B,F,hA,zC,'e');holeRail(B,F,hB,zC,'e');
  for(let u=MU0+5;u<MU1-1;u+=7)for(const v of [-11,-1.5])if(!(v>-8&&u>hA[0]-1))column(B,F,u,v,zC,zCC);
  for(const u of [MU0+8,MU0+9.1,MU0+10.2])ticketMachine(B,F,u,MV0+0.35,zC,1);
  B.sign(F,MU0+0.06,rEnd[1],zC+3.1-0.35,1,0,3.4,0.4,'exCP');B.sign(F,MU1-0.06,-1,zC+2.2,-1,0,3.4,0.6,'nCP',false);
  for(const [u,k] of [[MU0+14,'p1'],[MU0+16,'p3'],[MU0+18,'p2']])B.sign(F,u,MV0+0.05,zC+1.5,0,1,1.2,1.6,k);
  // rampa bağlantısı (rampa çerçevesinde; cam kapı hattı s1)
  if(RF){const s1=CP.s1,w=CP.w/2;
   for(const [d,sg] of [[-w,1],[w,-1]])B.q(RF,[s1,d,zC-0.3],[s1+3.6,d,zC-0.3],[s1+3.6,d,zC+2.72],[s1,d,zC+2.72],C.tile,[0,sg,0],{cam:1});
   B.q(RF,[s1,-w,zC],[s1+3.6,-w,zC],[s1+3.6,w,zC],[s1,w,zC],C.floor2,[0,0,1],{});B.q(RF,[s1,-w,zC+2.72],[s1+3.6,-w,zC+2.72],[s1+3.6,w,zC+2.72],[s1,w,zC+2.72],C.conc,[0,0,-1],{cam:1});
   B.box(RF,s1+0.6,s1+3.0,-0.1,0.1,zC+2.66,zC+2.71,C.lamp,{em:1,skip:'t'});B.light(RF,s1+1.8,0,zC+2.4,0.4);
   B.camZone(RF,s1-14,s1,-w+0.1,w-0.1,s=>zC+0.065*(s1-s),s=>zC+9);
   B.zone(RF,s1-0.05,s1+4.2,-w+0.05,w-0.05,zC,{c:zC+2.72});B.zone(RF,s1-0.7,s1-0.05,-w+0.05,w-0.05,zC,{exit:true,c:zC+2.6});}
  // U5..U15 hol (Ebene −1 olarak verilen) + merdivenler
  const dA=[{s:1,u0:Ub+3.2,u1:Ub+6.6},{s:-1,u0:Ub-6.6,u1:Ub-3.2}];
  hall(B,F,{u0:-76,u1:4,zP:zPA,zC:zHA,name:'nCP',holes:[hA,hB],dfiU:[-45,-5],dfiA:'dR',dfiB:'dL',doors:dA});
  stairs(B,F,{...SA,zTop:zC,zBot:zPA});stairs(B,F,{...SB,zTop:zC,zBot:zPA});
  // A → B (Talquerlinie) merdiven kuyuları: arka duvar kapısından dik, B peronuna iner
  for(const d of dA){const s=d.s,va=s>0?d.u0+0.15:d.u1-0.15,vb=s>0?d.u1-0.15:d.u0+0.15;
   // F çerçevesinde u ekseni boyunca değil v boyunca iniyor → döndürülmüş çerçeve: u' = s*v, v' = -s*u
   const FS=Fr(...F.W(0,0),-50+(s>0?90:-90));const uT=VW,uB=VW+run2;
   const a=-s*d.u0,b=-s*d.u1;   // FS'de v'
   stairs(B,FS,{uTop:uT,uBot:uB,va:s>0?Math.max(a,b)-0.15:Math.min(a,b)+0.15,vb:s>0?Math.min(a,b)+0.15:Math.max(a,b)-0.15,zTop:zPA,zBot:zPB,encl:zHA});
   const lo=Math.min(a,b)-0.2,hi=Math.max(a,b)+0.2;
   B.q(FS,[uT,lo,zHA],[uB+0.5,lo,zHA],[uB+0.5,hi,zHA],[uT,hi,zHA],C.conc,[0,0,-1],{cam:1});
   B.q(FS,[uB+0.5,lo,zHB],[uB+0.5,hi,zHB],[uB+0.5,hi,zHA],[uB+0.5,lo,zHA],C.tile,[-1,0,0],{cam:1});
   B.zone(FS,uT-0.3,uT+0.6,lo+0.2,hi-0.2,zPA,{ch:2.4});
   for(let k=1;k<4;k++)B.light(FS,uT+k*run2/4,(lo+hi)/2,zPA-k*1.6+2.6,0.45);
   B.box(FS,uT+0.5,uB-0.5,(lo+hi)/2-0.08,(lo+hi)/2+0.08,zHA-0.05,zHA,C.lamp,{em:1,skip:'t'});}
  // Talquerlinie holü (U1 U2 U4 U14): çerçeve B, A'nın v ekseni boyunca, u_A = Ub'de
  const FB=Fr(...F.W(Ub,0),-50+90);
  const zRB=hall(B,FB,{u0:-40,u1:40,zP:zPB,zC:zHB,name:'nCP',dfiU:[-25,25],dfiA:'dSW',dfiB:'dNE',
   holes:[[VW,VW+run2+0.6,-6.8,-3.0],[-VW-run2-0.6,-VW,3.0,6.8]]});
  // Charlottenplatz tünelleri
  tunnel(B,F,arc(4,0,0,24,6,4),zRA,3.6,[1,0]);tunnel(B,F,arc(-76,0,180,30,-6,5),zRA,3.6,[-1,0]);
  tunnel(B,FB,arc(40,0,0,26,-4,4),zRB,3.6,[1,0]);tunnel(B,FB,arc(-40,0,180,26,4,4),zRB,3.6,[-1,0]);
  // Talquerlinie peronunda DT8 (U1 Fellbach, KD'ya)
  dt8(B,FB,38.5,-TC,zRB,1,'dest2');
  B.finish(G);scene.add(G);
  stations.push({name:'Charlottenplatz',B,G,F,c:F.W(-25,0),r:80,lv:{zC,zPA,zPB,rEnd,FB}});}

 /* ================= oynanış API ================= */
 const allZones=[],allObs=[],camZones=[];for(const S of stations){allZones.push(...S.B.zones);allObs.push(...S.B.obs);camZones.push(...S.B.camZ);}
 const near=(x,y)=>stations.some(S=>Math.abs(x-S.c[0])<S.r+45&&Math.abs(y-S.c[1])<S.r+45);
 function zoneAt(x,y,z){let best=null,bh=-1e9;
  for(const Z of allZones){const [u,v]=Z.F.L(x,y);if(u<Z.u0||u>Z.u1||v<Z.v0||v>Z.v1)continue;
   if(Z.holes.some(h=>u>h[0]&&u<h[1]&&v>h[2]&&v<h[3]))continue;const h=Z.h(u,v);
   if(h<=z+0.75&&h>=z-1.3&&h>bh){bh=h;best=Z;}}
  return best?{Z:best,h:bh}:null;}
 function floorH(x,y,z){if(!near(x,y))return null;const r=zoneAt(x,y,z);return r?r.h:null;}
 function obstacle(x,y,z,r){for(const O of allObs){const [u,v]=O.F.L(x,y);if(u>O.u0-r&&u<O.u1+r&&v>O.v0-r&&v<O.v1+r&&z>O.z0&&z<O.z1)return true;}return false;}
 // true = engel, false = serbest (istasyon içi), null = istasyonla ilgisi yok (normal çarpışma)
 function blocked(x,y,z){if(!near(x,y))return null;const cur=(typeof P!=='undefined')?zoneAt(P.x,P.y,z):null,nx=zoneAt(x,y,z);
  if(!nx){if(!cur)return null;return cur.Z.exit?null:true;}
  if(nx.Z.exit&&!cur)return null;
  if(Math.abs(nx.h-z)>0.75)return true;
  if(obstacle(x,y,z,0.3))return true;
  if(!nx.Z.exit)for(const [dx,dy] of BODY){const q=zoneAt(x+dx,y+dy,z);if(!q||Math.abs(q.h-nx.h)>0.75)return true;}   // gövde yarıçapı: duvara/kenara 0.3 m'den fazla yaklaşma
  return false;}
 const BODY=[[0.3,0],[-0.3,0],[0,0.3],[0,-0.3],[0.21,0.21],[-0.21,0.21],[0.21,-0.21],[-0.21,-0.21]];
 function inCamZone(x,y,z,m){for(const Z of camZones){const [u,v]=Z.F.L(x,y);if(u<Z.u0||u>Z.u1||v<Z.v0||v>Z.v1)continue;if(z>=Z.h(u,v)-0.3&&z<=Z.c(u,v)-m)return true;}return false;}
 function isInside(x,y,z){if(!near(x,y))return false;return zoneAt(x,y,z)!==null||inCamZone(x,y,z+0.1,0);}

 /* ---------- yeraltı modu + kamera (scene.onBeforeRender; camera.js'e dokunmadan) ---------- */
 const _t=new THREE.Vector3(),_d=new THREE.Vector3();let under=false,skyWas=true,masks=[];const hidW={};
 const prev=scene.onBeforeRender;
 scene.onBeforeRender=function(r,s,cam){if(prev)prev.apply(this,arguments);
  if(typeof P==='undefined'||typeof hero==='undefined'||cam!==camera)return;
  const hz=hero.position.y,inside=isInside(P.x,P.y,hz);
  const yolda=!inside&&(window.TUNEL&&TUNEL.ici||typeof CHARLOTTENPLATZ!=='undefined'&&CHARLOTTENPLATZ.tupte&&!!CHARLOTTENPLATZ.tupte(P.x,P.y,hz));   // araba tünelinde: istasyon duvarları yolu kesmesin
  for(const S of stations){const d=Math.hypot(P.x-S.c[0],P.y-S.c[1]);S.G.visible=!yolda&&(S.vis?S.vis(inside,d,hz):(inside||d<S.r+60));}   // S.vis: optionale Sichtbarkeitsregel (hbf_untergrund.js)
  // yeraltı modu: gökyüzü + arazi mesh'i gizlenir (arazinin rampa çevresinde aşağı indirilmiş kısmı istasyon hacmine taşıyor; yeraltından görünmesin)
  if(inside!==under){under=inside;if(typeof skyDome!=='undefined'){if(inside){skyWas=skyDome.visible;skyDome.visible=false;}else skyDome.visible=skyWas;}
   for(const [k,o] of [['ground',typeof ground!=='undefined'?ground:null],['outer',typeof outer!=='undefined'?outer:null]]){if(!o)continue;   // arazi + harita dışı düzlem (−7.5 m; peron holünü keser)
    if(inside){hidW[k]=o.visible;o.visible=false;}else if(k in hidW)o.visible=hidW[k];}
   // yüzey giriş boşluklarının stencil maskeleri alttan da çiziliyor ve derinliği siliyor → yeraltındayken kapat
   if(inside){masks=[];scene.traverse(o=>{if(o.isMesh&&o.material&&o.material.stencilWrite&&o.visible&&!o.userData.ubStation){masks.push(o);o.visible=false;}});}
   else{for(const m of masks)m.visible=true;masks=[];}}
  if(!inside)return;
  // kamera: hedeften kameraya doğru 0.25 m adımlarla ilerle; istasyon hacminden (alan + tavan) çıktığı ilk noktanın 0.45 m gerisinde dur
  _t.set(P.x,hz+1.5,-P.y);_d.copy(cam.position).sub(_t);const len=_d.length();if(len<1e-3)return;_d.multiplyScalar(1/len);
  let ok=len;for(let t=0.25;t<=len+1e-6;t+=0.25){const x=_t.x+_d.x*t,y=-(_t.z+_d.z*t),z=_t.y+_d.y*t;if(!camOK(x,y,z)){ok=t;break;}}
  let t=ok<len?ok-0.45:len;
  // yakın düzlem 0.5 m: kameranın çevresi (±0.5 m yatay) de hacim içinde olsun
  for(;t>0.3;t-=0.25){const x=_t.x+_d.x*t,y=-(_t.z+_d.z*t),z=_t.y+_d.y*t;if(camOK(x+0.5,y,z)&&camOK(x-0.5,y,z)&&camOK(x,y+0.5,z)&&camOK(x,y-0.5,z))break;}
  t=Math.max(0.3,t);if(t<len-1e-3){cam.position.copy(_t).addScaledVector(_d,t);cam.lookAt(_t);cam.updateMatrixWorld();}};
 function camOK(x,y,z){for(const Z of allZones){const [u,v]=Z.F.L(x,y);if(u<Z.u0||u>Z.u1||v<Z.v0||v>Z.v1)continue;const h=Z.h(u,v);
   if(z>=h-0.2&&z<=Z.c(u,v)-0.5)return true;}return inCamZone(x,y,z,0.5);}

 /* ---------- BAHNHOEFE (Schlossplatz + Charlottenplatz): Gleis-/Bahnsteiggeometrie für bahnverkehr.js ----------
  Format (alle Koordinaten lokale Meter, z wie hAt: 0 = 245,6 m NN):
   BAHNHOEFE[id]={name, zRail, zPlatform, rails:[{id, pts:[[x,y,z],…] (Gleisachse in Fahrtrichtung, erster Punkt = Tunnelende/Kappe, letzter = Tunnelende/Kappe),
     dir:[dx,dy] (mittlere Fahrtrichtung im Bahnhof), stopS (Strecke ab pts[0] bis zur Haltposition), stop:[x,y,z], platform:id, doorSide:'left'|'right'}],
    platforms:[{id, kind:'side'|'island', corners:[[x,y]×4], z, a:[x,y,z], b:[x,y,z] (Bahnsteigenden), length}]}
  Rechtsverkehr: Fahrt in +u → Gleis bei −v. Haltposition = Bahnsteigmitte (VVS-GTFS-Haltepunkte liegen in Bahnsteigmitte, Annahme). */
 const BH=window.BAHNHOEFE=window.BAHNHOEFE||{};
 function lanePts(F,pts,side,zR){return pts.map((p,i)=>{const a=pts[Math.max(i-1,0)],b=pts[Math.min(i+1,pts.length-1)],tu=b[0]-a[0],tv=b[1]-a[1],tl=Math.hypot(tu,tv)||1,w=F.W(p[0]-tv/tl*TC*side,p[1]+tu/tl*TC*side);return [w[0],w[1],zR];});}
 function polyLen(P){let l=0;for(let i=1;i<P.length;i++)l+=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]);return l;}
 // Halle (Seitenbahnsteige): F-Rahmen, Hallenenden u0..u1, Tunnelbögen A (u0-Seite) und B (u1-Seite), zP = Bahnsteigoberkante
 function hallRails(F,u0,u1,zP,arcA,arcB,routesPlus,routesMinus,stopU){const zR=zP-0.9,out={rails:[],platforms:[]};
  const toMinus=lanePts(F,arcA,+1,zR).reverse().concat(lanePts(F,arcB,-1,zR));   // −v-Gleis: Fahrt +u
  const toPlus=lanePts(F,arcB,+1,zR).reverse().concat(lanePts(F,arcA,-1,zR));     // +v-Gleis: Fahrt −u
  const mk=(id,pts,routes,doorSide,platform)=>{const a=pts[0],b=pts[pts.length-1],d=Math.hypot(b[0]-a[0],b[1]-a[1])||1,
    mid=stopU!=null?stopU:(u0+u1)/2;
    // Haltposition: Bahnsteigmitte (u=mid) auf der Achse
    let stopS=0,stop=pts[0];{let l=0;for(let i=1;i<pts.length;i++){const A=F.L(pts[i-1][0],pts[i-1][1]),Bq=F.L(pts[i][0],pts[i][1]);const lo=Math.min(A[0],Bq[0]),hi=Math.max(A[0],Bq[0]);
      if(mid>=lo&&mid<=hi&&hi>lo){const t=(mid-A[0])/(Bq[0]-A[0]);stop=[pts[i-1][0]+(pts[i][0]-pts[i-1][0])*t,pts[i-1][1]+(pts[i][1]-pts[i-1][1])*t,zR];stopS=l+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1])*t;break;}
      l+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);}}
    return {id,pts,dir:[(b[0]-a[0])/d,(b[1]-a[1])/d],stopS,stop,len:polyLen(pts),platform,doorSide,routes};};
  out.rails.push(mk('minus',toMinus,routesMinus||[],'right','P'+(1)));out.rails.push(mk('plus',toPlus,routesPlus||[],'right','P'+(2)));
  for(const sg of [-1,1]){const lo=Math.min(sg*VB,sg*VW),hi=Math.max(sg*VB,sg*VW);const cs=[F.W(u0,lo),F.W(u1,lo),F.W(u1,hi),F.W(u0,hi)];
   out.platforms.push({id:'P'+(sg<0?1:2),kind:'side',corners:cs,z:zP,a:[...F.W(u0,sg*(VB+VW)/2),zP],b:[...F.W(u1,sg*(VB+VW)/2),zP],length:u1-u0});}
  return out;}
 {const S=stations.find(x=>x.name==='Schlossplatz');if(S){const F=S.F,zP=S.lv.zP,GT=[[-151.5,127.2],[-147.5,126.2]],gu=GT.map(p=>F.L(p[0],p[1])),stopU=(gu[0][0]+gu[1][0])/2,   // VVS-GTFS-Haltepunkte (6022:1:1 / 6022:1:2); Halle selbst nach OSM-stop_position (−152,116) gebaut → GTFS-Mitte liegt ≈ +10,5 m (NNO) davon, noch innerhalb des 80-m-Bahnsteigs
    H=hallRails(F,-40,40,zP,arc(-40,0,180,42,28,7),arc(40,0,0,36,-8,6),['U5','U6','U7','U12','U15'],['U5','U6','U7','U12','U15'],stopU);
   H.gtfs={stops:GT,localU:gu.map(g=>+g[0].toFixed(1)),localV:gu.map(g=>+g[1].toFixed(1)),note:'Haltposition (stopS/stop) = GTFS-Mitte projiziert auf die Gleisachse'};H.name='Schlossplatz';H.zRail=zP-0.9;H.zPlatform=zP;H.note='Bahnsteig 80 m, Seitenbahnsteige (Annahme); rails[minus] = Fahrt Richtung Hauptbahnhof (NNO), rails[plus] = Richtung Charlottenplatz';
   H.rails[0].toward='Hauptbahnhof';H.rails[1].toward='Charlottenplatz';BH.schlossplatz=H;}
  const C=stations.find(x=>x.name==='Charlottenplatz');if(C){const F=C.F,FB=C.lv.FB;
   const A=hallRails(F,-76,4,C.lv.zPA,arc(-76,0,180,30,-6,5),arc(4,0,0,24,6,4),['U5','U6','U7','U12','U15'],['U5','U6','U7','U12','U15']);
   const Bh=hallRails(FB,-40,40,C.lv.zPB,arc(-40,0,180,26,4,4),arc(40,0,0,26,-4,4),['U1','U2','U4','U14'],['U1','U2','U4','U14']);
   A.rails.forEach(r=>r.id='A-'+r.id);Bh.rails.forEach(r=>r.id='B-'+r.id);A.platforms.forEach(p=>p.id='A-'+p.id);Bh.platforms.forEach(p=>p.id='B-'+p.id);
   A.rails.forEach(r=>r.platform='A-'+r.platform);Bh.rails.forEach(r=>r.platform='B-'+r.platform);
   BH.charlottenplatz={name:'Charlottenplatz',halls:{A:{zRail:C.lv.zPA-0.9,zPlatform:C.lv.zPA,note:'U5/U6/U7/U12/U15 (Ebene −1)'},B:{zRail:C.lv.zPB-0.9,zPlatform:C.lv.zPB,note:'Talquerlinie U1/U2/U4/U14 (Ebene −2)'}},
    zRail:C.lv.zPA-0.9,zPlatform:C.lv.zPA,rails:[...A.rails.map(r=>({...r,hall:'A'})),...Bh.rails.map(r=>({...r,hall:'B'}))],platforms:[...A.platforms.map(p=>({...p,hall:'A'})),...Bh.platforms.map(p=>({...p,hall:'B'}))]};}}

 /* ---------- Erweiterung: weitere Untergrund-Stationen (hbf_untergrund.js) einhängen ---------- */
 // S = {name,B (Bld, finish() schon gerufen),G (Group, scene'e eklenmiş),F,c:[x,y],r,lv?,vis?(inside,d,z)}
 function register(S){stations.push(S);allZones.push(...S.B.zones);allObs.push(...S.B.obs);camZones.push(...S.B.camZ);}
 const kit={C,lin,mul,Fr,Bld,AT,atlas,RISE,TREAD,VB,VW,TC,GAUGE,hall,wallRun,rectMinus,bench,tunnel,arc,stairs,room,holeRail,column,ticketMachine,dt8};

 const tris=stations.reduce((a,S)=>a+S.B.tris,0);
 console.info('U-Bahn istasyonları: '+stations.map(S=>S.name+' '+Math.round(S.B.tris/1000)+'k üçgen').join(', ')+' · '+Math.round(performance.now()-_t0)+' ms');
 return {floorH,blocked,isInside,stations,tris,register,kit,zoneAt,obstacle,BODY,get underground(){return under;}};
})();
