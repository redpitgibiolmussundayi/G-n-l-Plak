// Stuttgart Open World — Jubiläumssäule, çeşmeler
// Not: Dosyalar klasik <script> olarak sırayla yüklenir; üst seviye const/let'ler ortak (global) kapsamdadır.
/* ---------- landmarks ---------- */
const stone=new THREE.MeshStandardMaterial({color:0xe2d7bd,roughness:.85}),stoneD=new THREE.MeshStandardMaterial({color:0xc9bc9d,roughness:.9});
const bronze=new THREE.MeshStandardMaterial({color:0x6d6a52,roughness:.5,metalness:.4});
function add(g,mat,x,y,z,sh=true){const o=new THREE.Mesh(g,mat);o.position.set(x,z+hAt(x,y),-y);o.castShadow=sh;o.receiveShadow=true;scene.add(o);return o;}
// Jubiläumssäule ve iki Schlossplatz çeşmesi: dosya sonundaki "SCHLOSSPLATZ DETAY" bölümünde (eski basit modeller kaldırıldı).
const waterMat=new THREE.MeshStandardMaterial({color:0x4f93b4,roughness:.15,metalness:.1,transparent:true,opacity:.92});
const jets=[];
// Lamba noktaları (motor gece ışık haritası için): {x,y,h: ışık kaynağının MUTLAK yüksekliği,type:'sodium'|'led'|'globe'|'warm'|'white'}
const STREET_LIGHTS=[];
// Diğer engeller (oynanış isterse): daireler [x,y,r]
const SP_COLLIDERS=[];
function fountain(x,y,r){add(new THREE.CylinderGeometry(r,r+0.2,0.7,40),stoneD,x,y,0.35);add(new THREE.CylinderGeometry(r-0.6,r-0.6,0.72,40),waterMat,x,y,0.37,false);
 add(new THREE.CylinderGeometry(0.5,0.8,1.8,12),stone,x,y,1.3);add(new THREE.CylinderGeometry(r*0.32,0.35,0.5,24),stoneD,x,y,2.3);
 const g=new THREE.BufferGeometry(),N=260,pos=new Float32Array(N*3),seed=new Float32Array(N);for(let i=0;i<N;i++)seed[i]=Math.random();g.setAttribute('position',new THREE.BufferAttribute(pos,3));
 const pts=new THREE.Points(g,new THREE.PointsMaterial({color:0xe6f6ff,size:0.18,transparent:true,opacity:.85}));scene.add(pts);jets.push({x,y,r,g,seed,N,b:hAt(x,y),pm:pts.material});}
{const f=M.landmarks.ehrenhofFountain;fountain(f[0],f[1],f[2]);}
function updJets(t){if(typeof SP_WATER!=='undefined'&&SP_WATER.ready){for(const m of SP_WATER.mats)if(m.uniforms&&m.uniforms.uT)m.uniforms.uT.value=t;}
 const nt=(typeof NIGHT!=='undefined')?NIGHT.U.uNight.value:0;   // gece: jet damlaları beyaz parlamasın
 for(const j of jets){if(j.pm)j.pm.color.setRGB(0.79-0.66*nt,0.92-0.78*nt,1.0-0.86*nt);const a=j.g.attributes.position.array;for(let i=0;i<j.N;i++){const ph=(t*0.55+j.seed[i])%1,ang=j.seed[i]*40,sp=0.6+j.seed[(i*7)%j.N]*0.9;
  const d=ph*sp*j.r*0.55,hgt=2.5+ph*6.5-ph*ph*7.8;a[i*3]=j.x+Math.cos(ang)*d;a[i*3+1]=j.b+Math.max(0.4,hgt);a[i*3+2]=-(j.y+Math.sin(ang)*d);}j.g.attributes.position.needsUpdate=true;}}

/* ---------- Stadtbahn (U) Schlossplatz: yer üstü merdiven girişleri ----------
 Ölçü kaynağı: DOP20 havadan fotoğraf (assets/aerial/ground.jpg, 20 cm/px), elle + dikdörtgen uydurma ile ölçüldü.
 cx,cy = boşluğun merkezi; l = uzun kenar, w = kısa kenar (iç açıklık, metre);
 rot = uzun eksen açısı (radyan, +x'ten saat yönü tersine), İNİŞ yönünü gösterir (giriş ucu → derin uç).
 Oynanış/çarpışma için: nokta (x,y) boşluğun içinde mi →
   u=(x-cx)*cos(rot)+(y-cy)*sin(rot), v=-(x-cx)*sin(rot)+(y-cy)*cos(rot); |u|<l/2 && |v|<w/2.
 Giriş ucu u=-l/2 (açık, korkuluksuz), derin uç u=+l/2 (zemin −depth m, geçiş ağzı).
 Emin olunmayanlar: iniş yönü (gölgelerden çıkarıldı), yürüyen merdivenin hangi tarafta olduğu, derinlik (~4.5 m varsayım). */
// SSB DFI ekran metni (Eren'in fotoğrafı f915aa02, 2026 akşamı; dakika değerleri o anki fotoğraftan — sabit). Oyun/hikâye değiştirebilir.
const UBAHN_DFI={
 left:[{line:'U15',dest:'Heumaden',min:2},{line:'U6',dest:'Flughafen/Messe',min:3},{line:'U7',dest:'Ostfildern',min:7},{line:'U12',dest:'D\u00fcrrlewang',min:8}],
 right:[{line:'U15',dest:'Stammheim',min:3},{line:'U6',dest:'Gerlingen',min:5},{line:'U7',dest:'M\u00f6nchfeld',min:8},{line:'U12',dest:'Remseck',min:10}]};
const UBAHN_OPENINGS=[
 {id:'bolzstrasse',cx:-139.0,cy:147.0,l:9.6,w:6.0,rot:(64+180)*Math.PI/180,depth:4.5,station:true}, // Königsbau kuzey ucu, güneybatıya (SSW) iniyor
 {id:'koenigsbau-sued',cx:-196.8,cy:88.3,l:10.0,w:6.0,rot:60*Math.PI/180,depth:4.5,station:true}    // Königsbau güney tarafı, kuzeydoğuya (NNE) iniyor
];
// SSB "U" tabela dokusu (mavi kare, beyaz U) — Schlossplatz ve Charlottenplatz girişleri paylaşır
let _ubahnSignTex=null;
function ubahnSignTex(){if(_ubahnSignTex)return _ubahnSignTex;
 const cv=document.createElement('canvas');cv.width=cv.height=128;const x=cv.getContext('2d');
 x.fillStyle='#0b5ea8';x.fillRect(0,0,128,128);x.strokeStyle='#ffffff';x.lineWidth=5;x.strokeRect(6,6,116,116);
 x.fillStyle='#ffffff';x.font='bold 100px Arial, Helvetica, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('U',64,70);
 const tex=new THREE.CanvasTexture(cv);tex.encoding=THREE.sRGBEncoding;tex.anisotropy=4;return _ubahnSignTex=tex;}
{
 // --- küçük birleştirici: renkli üçgenleri tek BufferGeometry'de toplar (mesh sayısı düşük kalsın) ---
 function Acc(){this.p=[];this.n=[];this.c=[];}
 Acc.prototype.add=function(g,mtx,hex){g=g.index?g.toNonIndexed():g;g.applyMatrix4(mtx);const col=new THREE.Color(hex),pa=g.attributes.position.array,na=g.attributes.normal.array;
  for(let i=0;i<pa.length;i++){this.p.push(pa[i]);this.n.push(na[i]);}
  // sahte ortam kapanması: derine indikçe koyulaşır (çukurun içi güneşi tam almaz); tünelde ekstra koyu
  for(let i=0;i<pa.length/3;i++){let k=1;if(this.ao){const d=Math.max(0,Math.min(1,(this.h0-pa[i*3+1])/this.D));k=1-0.5*d;if(this.tun)k*=0.55;}this.c.push(col.r*k,col.g*k,col.b*k);}};
 Acc.prototype.geo=function(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));return g;};
 const inner=new Acc(),outerA=new Acc(),glass=new Acc(),lights=new Acc(),maskP=[];
 // Renkler
 const C_WALL=0xc4c1b8,C_GRAN=0x8e8d89,C_GRAN2=0x7b7a76,C_FLOOR=0x77746e,C_ESC=0x3b3c3e,C_STEEL=0xb9bec4,C_RUB=0x1b1b1b,C_CURB=0xcfcbc1,C_TUN=0x9c998f,C_TUNC=0x56544f,C_BACK=0x2a2a2c,C_POST=0x4a4f55;
 const tmp=new THREE.Matrix4(),rotM=new THREE.Matrix4(),T=new THREE.Matrix4();
 for(const O of UBAHN_OPENINGS){
  const {cx,cy,l:L,w:W,rot,depth:D}=O,cr=Math.cos(rot),sr=Math.sin(rot);
  const toW=(u,v)=>[cx+u*cr-v*sr,cy+u*sr+v*cr];
  const gh=(u,v)=>{const p=toW(u,v);return hAt(p[0],p[1]);};
  const h0=gh(0,0);let hmax=-1e9;for(let u=-L/2;u<=L/2+1e-6;u+=L/8)for(let v=-W/2;v<=W/2+1e-6;v+=W/4)hmax=Math.max(hmax,gh(u,v)-h0);
  let he=0;for(let v=-W/2;v<=W/2+1e-6;v+=W/4)he+=gh(-L/2,v)-h0;he/=5;          // giriş kenarındaki zemin
  // yerel (u,v,z) → three: (u, z, -v); sonra rot ile döndür, merkeze taşı
  const base=new THREE.Matrix4().makeRotationY(rot).setPosition(cx,h0,-cy);
  inner.ao=true;inner.h0=h0;inner.D=D;inner.tun=false;
  // kutu: u0..u1, v0..v1, z0..z1 (yerel)
  const box=(acc,u0,u1,v0,v1,z0,z1,hex)=>{const g=new THREE.BoxGeometry(u1-u0,z1-z0,v1-v0);T.makeTranslation((u0+u1)/2,(z0+z1)/2,-(v0+v1)/2);tmp.multiplyMatrices(base,T);acc.add(g,tmp,hex);};
  // eğik kutu: (u0,z0)→(u1,z1) çizgisi boyunca, kalınlık th (çizginin altına), v0..v1
  const slant=(acc,u0,z0,u1,z1,th,v0,v1,hex)=>{const len=Math.hypot(u1-u0,z1-z0),a=Math.atan2(z1-z0,u1-u0);const g=new THREE.BoxGeometry(len,th,v1-v0);g.translate(0,-th/2,0);
   rotM.makeRotationZ(a);T.makeTranslation((u0+u1)/2,(z0+z1)/2,-(v0+v1)/2).multiply(rotM);tmp.multiplyMatrices(base,T);acc.add(g,tmp,hex);};
  const cyl=(acc,u,v,z0,z1,r,hex,seg=6)=>{const g=new THREE.CylinderGeometry(r,r,z1-z0,seg);T.makeTranslation(u,(z0+z1)/2,-v);tmp.multiplyMatrices(base,T);acc.add(g,tmp,hex);};
  const rail=(acc,u0,z0,u1,z1,v,r,hex)=>{const len=Math.hypot(u1-u0,z1-z0),a=Math.atan2(z1-z0,u1-u0);const g=new THREE.CylinderGeometry(r,r,len,6);g.rotateZ(Math.PI/2);
   rotM.makeRotationZ(a);T.makeTranslation((u0+u1)/2,(z0+z1)/2,-v).multiply(rotM);tmp.multiplyMatrices(base,T);acc.add(g,tmp,hex);};
  // yürüyen merdiven hangi tarafta: fotoğrafta iki girişte de kuzeybatı (NW) kenarında koyu bant var → o taraf
  const es=Math.sign(-sr*-0.71+cr*0.71)||1;          // sol vektör (−sin,cos) · NW
  const escIn=W/2-1.65;                                // yürüyen merdiven bandının iç sınırı (|v|)
  const wt=0.3,zb=-D-0.4,top=hmax+0.03;
  /* --- iç: duvarlar --- */
  box(inner,-L/2-0.3,L/2+0.3,W/2,W/2+wt,zb,top,C_WALL);box(inner,-L/2-0.3,L/2+0.3,-W/2-wt,-W/2,zb,top,C_WALL);
  box(inner,-L/2-wt,-L/2,-W/2,W/2,zb,he-0.6,C_WALL);                               // giriş ucu (yer altı, görünmez)
  // derin uç: geçiş ağzı (portal) üstünde lento
  const PH=3.0;box(inner,L/2,L/2+0.35,-W/2,W/2,-D+PH,top,C_WALL);
  /* --- sabit merdiven (granit) --- */
  const n=28,t=0.30,r=(he+D)/n,v0=es>0?-W/2:-escIn+0.0,v1=es>0?escIn:W/2;
  for(let i=0;i<n;i++)box(inner,-L/2+i*t,-L/2+(i+1)*t,v0,v1,zb,he-i*r,i%2?C_GRAN:C_GRAN2);
  box(inner,-L/2+n*t,L/2+6,-W/2,W/2,zb,-D,C_FLOOR);                                 // alt zemin + tünel zemini
  // basamak burun çizgileri (açık şerit) – sadece birkaç tane ağır olmasın diye her basamakta ince şerit
  for(let i=1;i<n;i++)box(inner,-L/2+i*t,-L/2+i*t+0.05,v0+0.05,v1-0.05,he-i*r,he-i*r+0.006,0xb5b3ad);
  /* --- yürüyen merdiven --- */
  const ev0=es>0?escIn:-W/2,ev1=es>0?W/2:-escIn,em=(ev0+ev1)/2;
  const s0=-L/2+1.0,s1=s0+(he+D)/Math.tan(Math.PI/6);
  box(inner,-L/2,s0,ev0,ev1,zb,he,C_GRAN2);                                         // üst iniş plakası
  box(inner,-L/2,s0-0.15,em-0.5,em+0.5,he,he+0.01,C_STEEL);                         // tarak plakası
  slant(inner,s0,he,s1,-D,1.2,em-0.5,em+0.5,C_ESC);                                 // basamak bandı
  box(inner,s1,L/2+1.2,em-0.5,em+0.5,zb,-D+0.01,C_ESC);
  for(const sv of [em-0.6,em+0.6]){                                                  // korkuluklar (balustrad) + lastik tutamak
   slant(inner,s0,he+0.95,s1,-D+0.95,0.95,sv-0.06,sv+0.06,C_STEEL);
   box(inner,s0-0.6,s0,sv-0.06,sv+0.06,he,he+0.95,C_STEEL);box(inner,s1,L/2+1.2,sv-0.06,sv+0.06,-D,-D+0.95,C_STEEL);
   rail(inner,s0,he+1.0,s1,-D+1.0,sv,0.05,C_RUB);rail(inner,s0-0.6,he+1.0,s0,he+1.0,sv,0.05,C_RUB);rail(inner,s1,-D+1.0,L/2+1.2,-D+1.0,sv,0.05,C_RUB);}
  // merdiven el tırabzanları (duvar tarafı + orta)
  const sv2=es>0?-W/2+0.08:W/2-0.08;rail(inner,-L/2,he+0.9,-L/2+n*t,-D+0.9,sv2,0.025,C_STEEL);
  /* --- tünel / Verteilebene ağzı --- */
  inner.tun=true;box(inner,L/2+0.35,L/2+6,-W/2,W/2,-D-0.02,-D+0.005,C_FLOOR);
  box(inner,L/2,L/2+6,-W/2,-W/2+0.01,-D,-D+PH,C_TUN);box(inner,L/2,L/2+6,W/2-0.01,W/2,-D,-D+PH,C_TUN);
  box(inner,L/2,L/2+6,-W/2,W/2,-D+PH,-D+PH+0.2,C_TUNC);if(!O.station)box(inner,L/2+5.6,L/2+6,-W/2,W/2,-D,-D+PH,C_BACK);   // station:true → ubahn_stations.js dağıtım katına açılır
  for(let k=0;k<3;k++)box(lights,L/2+0.8+k*1.7,L/2+1.6+k*1.7,-0.15,0.15,-D+PH-0.03,-D+PH-0.01,0xfff6e0); // tavan ışık şeritleri
  box(lights,L/2+0.4,L/2+0.42,-W/2+0.5,W/2-0.5,-D+PH+0.05,-D+PH+0.3,0x0b5ea8);     // portal üstünde mavi bant (SSB)
  inner.tun=false;
  /* --- yer üstü: bordür + korkuluk (3 kenar; giriş ucu açık) --- */
  const cw=0.35,ch=0.22,hr=1.1;
  const sides=[[-L/2,L/2+cw,W/2,W/2+cw],[-L/2,L/2+cw,-W/2-cw,-W/2],[L/2,L/2+cw,-W/2-cw,W/2+cw]];
  for(const [a0,a1,b0,b1] of sides){let lo=1e9,hi=-1e9;for(let k=0;k<=8;k++){const h=gh(a0+(a1-a0)*k/8,b0+(b1-b0)*k/8)-h0;lo=Math.min(lo,h);hi=Math.max(hi,h);}
   box(outerA,a0,a1,b0,b1,lo-0.3,Math.max(hi,top)+ch,C_CURB);}
  const ct=top+ch;
  const runs=[[[-L/2+0.1,W/2+cw/2],[L/2+cw/2,W/2+cw/2]],[[L/2+cw/2,W/2+cw/2],[L/2+cw/2,-W/2-cw/2]],[[L/2+cw/2,-W/2-cw/2],[-L/2+0.1,-W/2-cw/2]]];
  for(const [[ua,va],[ub,vb]] of runs){const len=Math.hypot(ub-ua,vb-va),m=Math.ceil(len/1.6);
   for(let k=0;k<=m;k++){const u=ua+(ub-ua)*k/m,v=va+(vb-va)*k/m;cyl(outerA,u,v,ct,hr+ct-ch,0.035,C_STEEL);}
   // üst küpeşte (paslanmaz) + alt kuşak
   const a=Math.atan2(vb-va,ub-ua);for(const zz of [hr+ct-ch,ct+0.08]){const g=new THREE.CylinderGeometry(zz>ct+0.1?0.03:0.015,zz>ct+0.1?0.03:0.015,len,6);g.rotateZ(Math.PI/2);g.rotateY(a);
    T.makeTranslation((ua+ub)/2,zz,-(va+vb)/2);tmp.multiplyMatrices(base,T);outerA.add(g,tmp,C_STEEL);}
   // cam paneller (Eren'in gece fotoğrafı f915aa02: direkler arasında ayrı buzlu cam levhalar, üstte yuvarlak paslanmaz tutamak)
   const pw=len/m;for(let k=0;k<m;k++){const g=new THREE.BoxGeometry(pw-0.1,hr-ch-0.24,0.012);g.rotateY(a);const f=(k+0.5)/m;
    T.makeTranslation(ua+(ub-ua)*f,ct+0.12+(hr-ch-0.24)/2,-(va+(vb-va)*f));tmp.multiplyMatrices(base,T);glass.add(g,tmp,0xe6eeee);
    // panel tutucu kıskaçlar (her panelde 2 üst + 2 alt)
    for(const e of [-1,1])for(const zz of [ct+0.16,hr+ct-ch-0.14]){const q=new THREE.BoxGeometry(0.05,0.05,0.04);q.rotateY(a);const ff=f+e*(pw/2-0.12)/len;
     T.makeTranslation(ua+(ub-ua)*ff,zz,-(va+(vb-va)*ff));tmp.multiplyMatrices(base,T);outerA.add(q,tmp,C_STEEL);}}}
  /* --- U tabelası (stel): giriş ucunun önünde, merdiven tarafında. Tam yeri bilinmiyor → varsayım --- */
  {const su=-L/2-1.2,sv=-es*(W/2+cw+0.6),sp=toW(su,sv),sh=hAt(sp[0],sp[1])-h0;
   box(outerA,su-0.1,su+0.1,sv-0.1,sv+0.1,sh-0.2,sh+3.0,C_POST);
   O.sign={u:su,v:sv,z:sh+3.0,base};}
  /* --- SSB DFI (dinamik yolcu bilgi ekranı) + WC tabelası: yalnız Königsbau güney girişi (Eren'in fotoğrafı f915aa02).
     Ekran: girişin bina (KB) tarafında, derin uca yakın tek ince direk; iki yüzlü. Konum fotoğraftan kabaca (±1.5 m), EMİN DEĞİL. --- */
  if(O.id==='koenigsbau-sued'){const du=L/2-1.4,dv=W/2+cw+1.1,dp=toW(du,dv),dz=hAt(dp[0],dp[1])-h0;
   cyl(outerA,du,dv,dz-0.1,dz+2.75,0.06,0x9da3a8,10);                                     // direk (galvaniz)
   box(outerA,du-0.08,du+0.08,dv-0.08,dv+0.08,dz-0.02,dz+0.03,0x5a5f63);                  // taban plakası
   box(outerA,du-0.09,du+0.09,dv-1.7,dv+1.7,dz+2.72,dz+3.42,0x141516);                    // ekran kasası (siyah, 3.4 × 0.7 m)
   box(outerA,du-0.11,du+0.11,dv-1.72,dv+1.72,dz+3.40,dz+3.46,0x26282a);                  // üst kapak
   O.dfi={u:du,v:dv,z:dz+3.07,base};
   O.wc={u:L/2-0.03,z:-D+PH+0.9,base};}
  /* --- stencil maskesi: boşluğun dikdörtgeni, araziyi takip eden ızgara, +2 cm --- */
  const nu=Math.ceil(L/1.0),nv=Math.ceil(W/1.0),q=[];
  for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const u=-L/2+L*i/nu,v=-W/2+W*j/nv,p=toW(u,v);q.push([p[0],hAt(p[0],p[1])+0.02,-p[1]]);}
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=q[j*(nu+1)+i],b=q[j*(nu+1)+i+1],c=q[(j+1)*(nu+1)+i],d=q[(j+1)*(nu+1)+i+1];maskP.push(...a,...b,...d,...a,...d,...c);}
 }
 /* --- mesh'ler --- */
 const mk=(acc,mat,ro,cast)=>{const g=acc.geo();const m=new THREE.Mesh(g,mat);m.renderOrder=ro;m.castShadow=cast;m.receiveShadow=true;m.frustumCulled=true;g.computeBoundingSphere();scene.add(m);return m;};
 const innerMesh=mk(inner,new THREE.MeshLambertMaterial({vertexColors:true}),3,true);
 innerMesh.receiveShadow=true;
 mk(lights,new THREE.MeshBasicMaterial({vertexColors:true}),3,false);
 mk(outerA,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.55,metalness:.15}),0,true);
 const gm=mk(glass,new THREE.MeshStandardMaterial({vertexColors:true,transparent:true,opacity:.28,roughness:.1,metalness:.1,depthWrite:false}),0,false);gm.receiveShadow=false;
 // stencil maskeleri
 const mg=new THREE.BufferGeometry();mg.setAttribute('position',new THREE.Float32BufferAttribute(maskP,3));mg.computeBoundingSphere();
 const maskA=new THREE.Mesh(mg,new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false,depthTest:true,
  stencilWrite:true,stencilRef:1,stencilFunc:THREE.AlwaysStencilFunc,stencilZPass:THREE.ReplaceStencilOp,stencilFail:THREE.KeepStencilOp,stencilZFail:THREE.KeepStencilOp}));
 maskA.renderOrder=1;scene.add(maskA);
 const maskB=new THREE.Mesh(mg,new THREE.ShaderMaterial({vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);gl_Position.z=gl_Position.w*0.9999;}',
  fragmentShader:'void main(){gl_FragColor=vec4(0.16,0.16,0.17,1.0);}',depthFunc:THREE.AlwaysDepth,depthTest:true,depthWrite:true,
  stencilWrite:true,stencilRef:1,stencilFunc:THREE.EqualStencilFunc,stencilFail:THREE.KeepStencilOp,stencilZFail:THREE.KeepStencilOp,stencilZPass:THREE.KeepStencilOp}));
 maskB.renderOrder=2;scene.add(maskB);
 /* --- U tabelası paneli (mavi kare, beyaz U) --- */
 const tex=ubahnSignTex();
 const sAcc=[];
 for(const O of UBAHN_OPENINGS){const s=O.sign;const g=new THREE.BoxGeometry(0.08,0.7,0.7);
  // panel yüzü giriş yönüne (u ekseni) bakar; iki yüzde de U
  T.makeTranslation(s.u,s.z+0.35,-s.v);tmp.multiplyMatrices(s.base,T);g.applyMatrix4(tmp);sAcc.push(g);delete O.sign;}
 // iki panel tek mesh
 {const p=[],nn=[],uv=[];for(const g0 of sAcc){const g=g0.toNonIndexed();p.push(...g.attributes.position.array);nn.push(...g.attributes.normal.array);uv.push(...g.attributes.uv.array);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nn,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({roughness:0.6,map:tex}));m.castShadow=true;scene.add(m);}
 /* --- DFI ekran yüzleri + WC ışıklı tabela (canvas; LED sarısı kendinden ışıklı) --- */
 for(const O of UBAHN_OPENINGS){
  if(O.dfi){const f=O.dfi,cv=document.createElement('canvas');cv.width=1024;cv.height=200;const x=cv.getContext('2d');
   x.fillStyle='#050505';x.fillRect(0,0,1024,200);x.font='bold 34px "Courier New", monospace';x.textBaseline='middle';
   const cols=[UBAHN_DFI.left,UBAHN_DFI.right];
   cols.forEach((rows,ci)=>{const x0=ci*512+18;rows.forEach((r,ri)=>{const y=30+ri*46;x.fillStyle='#ffc21a';x.textAlign='left';x.fillText(r.line,x0,y);x.fillText(r.dest,x0+82,y);x.textAlign='right';x.fillText(r.min+' Min',x0+476,y);});});
   x.fillStyle='#1d1d1d';x.fillRect(510,8,4,184);
   const t=new THREE.CanvasTexture(cv);t.encoding=THREE.sRGBEncoding;t.anisotropy=4;
   const mat=new THREE.MeshBasicMaterial({map:t,toneMapped:false});
   for(const sg of [-1,1]){const g=new THREE.PlaneGeometry(3.3,0.62);g.rotateY(sg>0?Math.PI/2:-Math.PI/2);
    T.makeTranslation(f.u+sg*0.095,f.z,-f.v);tmp.multiplyMatrices(f.base,T);g.applyMatrix4(tmp);const m=new THREE.Mesh(g,mat);scene.add(m);}
   delete O.dfi;}
  if(O.wc){const f=O.wc,cv=document.createElement('canvas');cv.width=256;cv.height=192;const x=cv.getContext('2d');
   x.fillStyle='#f4f3ee';x.fillRect(0,0,256,192);x.strokeStyle='#bdbab0';x.lineWidth=6;x.strokeRect(3,3,250,186);
   x.fillStyle='#1a1a1a';x.font='bold 64px Arial, Helvetica, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('WC \u2193',128,78);
   x.font='22px Arial, Helvetica, sans-serif';x.fillText('in der Unterf\u00fchrung',128,150);
   const t=new THREE.CanvasTexture(cv);t.encoding=THREE.sRGBEncoding;
   const mat=new THREE.MeshStandardMaterial({map:t,emissive:0xffffff,emissiveMap:t,emissiveIntensity:0.55,roughness:.4});
   if(typeof NIGHT!=='undefined')NIGHT.emissiveAtNight(mat,0xffffff,1.1,'night');
   const g=new THREE.BoxGeometry(0.08,0.75,1.0);T.makeTranslation(f.u-0.04,f.z,0);tmp.multiplyMatrices(f.base,T);g.applyMatrix4(tmp);
   const m=new THREE.Mesh(g,mat);scene.add(m);delete O.wc;}}
}


/* ---------- Königsbau önü: podyum + basamaklar, kolonad (sütunlu galeri), kafe terasları, şezlonglar ----------
 Çerçeve: LoD2 "Königstraße 28" doğu (meydan) cephesi. O=(−179.4,141.9) cephe köşesi, u = cephe boyunca (59°, kuzeye +),
 d = cepheden meydana doğru dik uzaklık (m). Cephe hattı LoD2'de d≈0 (u −65.4…+42.3).
 ÖLÇÜ KAYNAKLARI
 - Podyum: DGM1 (hAt) d 0.5…5.4 boyunca; üst yüz u boyunca doğrusal uydurma (güney ~3.1 → kuzey ~2.3, %0.8 eğim).
 - Basamaklar: podyum kenarı d=5.4 (DOP20'de açık podyum şeridinin bittiği yer). Basamak 0.15 × 0.36 m (varsayım, standart).
   Her basamak hattı tek parça; cadde kuzeye doğru alçaldığı için alt basamaklar güneyde caddeye gömülerek biter.
 - Kolonad: LoD2'de yok. DOP20 profili (cepheye dik, 20 cm/px): saçak gölgesi d≈−0.5, açık teras döşemesi d 0…2.5,
   koyu korkuluk bandı d 2.6…3.4, korniş üstü d 3.6…4.0  → sütun ekseni d=3.0, korniş ucu d≈4.05.
   Cephe boyunca DOP20: teras(korkuluklu) u −66…−42 | çatılı risalit −41.7…−28.3 | teras −28…+4.3 | risalit +4.4…+17.7 | teras +18…+42.
   Risalitlerin üstünde korkuluk yok → Eren'in fotoğrafına göre dentilli ÜÇGEN ALINLIK + beşik çatı (eğim 20°, EMİN DEĞİL).
   Risalit sütunları Korint başlıklı, ara bölümler İyon; gövdeler derzli tambur (fotoğraf f915aa02).
 - Sütun sayısı/aralığı: gerçek Königsbau ön cephesinde ~26 İyon sütun; burada 108 m'ye 26 aralık (≈4.13 m), uçlarda köşe payeleri.
   Sütun boyu 8.6 m (kaide+gövde+başlık), Ø0.94 m (İyon 1:9 oranı); saçak 1.96 m. Bina saçağı LoD2'de ~19.6 m → kolonad yaklaşık yarı yükseklik.
   Bu yükseklikler fotoğraf/plan ölçüsü DEĞİL, oran tahmini — Eren'in cepheden düz fotoğrafı gelirse düzeltilmeli.
 - Kafe düzeni: DOP20'den (şemsiye blokları, masa sıraları, saksı sıraları, şezlonglar). */
const KB_FRONT={ox:-179.4,oy:141.9,ang:59*Math.PI/180,u0:-66,u1:42.6,dTop:5.4,tread:0.36,rise:0.15,pa:0,pb:0,nSteps:0,
 dc:3.0,colH:8.6,entH:1.96,cols:[]};
// Basamak-farkında zemin yüksekliği (oynanış da kullanabilir): Königsbau önündeyse podyum/basamak üstü, değilse hAt
function kbStepH(x,y){const K=KB_FRONT,c=Math.cos(K.ang),s=Math.sin(K.ang),dx=x-K.ox,dy=y-K.oy,u=dx*c+dy*s,d=dx*s-dy*c;
 if(u<K.u0||u>K.u1||d<-0.5||d>K.dTop+K.nSteps*K.tread)return hAt(x,y);
 const P=K.pa+K.pb*u;if(d<=K.dTop)return P;const j=Math.floor((d-K.dTop)/K.tread)+1;return Math.max(P-j*K.rise,hAt(x,y));}
{
 const K=KB_FRONT,c=Math.cos(K.ang),s=Math.sin(K.ang);
 const UD=(u,d)=>[K.ox+u*c+d*s,K.oy+u*s-d*c];               // (u,d) → dünya (x,y)
 const hUD=(u,d)=>{const p=UD(u,d);return hAt(p[0],p[1]);};
 const fract=v=>v-Math.floor(v);
 const jit=i=>fract(Math.sin(i*12.9898+4.1)*43758.5453);      // 0…1, deterministik
 const vnoise=(a)=>{const i=Math.floor(a),f=a-i,w=f*f*(3-2*f);return jit(i)*(1-w)+jit(i+1)*w;};
 const stoneVar=(x,y,z)=>0.93+0.07*vnoise(x*0.37+z*0.21)+0.05*vnoise(y*0.9+x*0.13+17)-0.03;  // yumuşak leke varyasyonu

 /* ===== 1) podyum yüzeyi: doğrusal uydurma + basamak gömülme kontrolü ===== */
 const US=[];for(let u=K.u0;u<=K.u1+1e-6;u+=1)US.push(Math.min(u,K.u1));
 const hp=US.map(u=>{let m=-1e9;for(const d of [0.5,1,2,3,4,5,5.4])m=Math.max(m,hUD(u,d));return m;});
 {let su=0,sh=0,suu=0,suh=0;US.forEach((u,i)=>{su+=u;sh+=hp[i];suu+=u*u;suh+=u*hp[i];});const n=US.length;
  K.pb=(n*suh-su*sh)/(n*suu-su*su);K.pa=-1e9;US.forEach((u,i)=>{K.pa=Math.max(K.pa,hp[i]-K.pb*u+0.02);});}
 const Pu=u=>K.pa+K.pb*u;
 // basamak j (1..): üst = P−j·r, basış d ∈ [dTop+(j−1)t, dTop+j·t]. Basamak "var": ön kenarda en az 4 cm rıht görünür.
 // Arazi (DGM) basış yüzeyini delerse podyumu bütünüyle kaldır (hatlar sürekli kalsın diye tek sabit pay).
 for(let it=0;it<4;it++){let lift=0;
  for(const u of US)for(let j=1;j<=16;j++){const top=Pu(u)-j*K.rise,dB=K.dTop+(j-1)*K.tread,dF=dB+K.tread;
   if(top<hUD(u,dF)+0.04)continue;                                   // gömülü, yok
   if(top-hUD(u,dF)<K.rise*1.2)continue;                             // en alttaki (cadde ile birleşen) basamak: kısmen gömülebilir
   lift=Math.max(lift,hUD(u,dB+0.03)-top+0.02);}
  if(lift<=0.005)break;K.pa+=lift;}
 const stepRuns=[];                                                  // [j, uStart, uEnd]
 for(let j=1;j<=16;j++){let run=null;
  for(const u of US){const ex=Pu(u)-j*K.rise>hUD(u,K.dTop+j*K.tread)+0.04;
   if(ex){if(!run)run=[j,Math.max(K.u0,u-1),u];else run[2]=u;}else if(run&&u-run[2]>2.5){stepRuns.push(run);run=null;}}
  if(run)stepRuns.push(run);}
 for(const r of stepRuns){r[2]=Math.min(K.u1,r[2]+0.5);K.nSteps=Math.max(K.nSteps,r[0]);}
 // (u,d) basamak bandında mı? (mobilya basamağa konmasın)
 const onSteps=(u,d)=>{if(d<K.dTop-0.1)return false;let n=0;for(const [j,a,b] of stepRuns)if(u>=a-0.3&&u<=b+0.3)n=Math.max(n,j);return d<K.dTop+n*K.tread+0.25;};

 /* ===== birleştirici (tek mesh, vertex color) ===== */
 const P=[],N=[],C=[];
 const V=new THREE.Vector3(),Vn=new THREE.Vector3();
 const W=(u,d,z)=>{const p=UD(u,d);return [p[0],z,-p[1]];};       // (u,d,mutlak z) → three
 const pushTri=(a,b,cc,col,shade)=>{const ab=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],ac=[cc[0]-a[0],cc[1]-a[1],cc[2]-a[2]];
  let nx=ab[1]*ac[2]-ab[2]*ac[1],ny=ab[2]*ac[0]-ab[0]*ac[2],nz=ab[0]*ac[1]-ab[1]*ac[0];const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;
  for(const v of [a,b,cc]){P.push(v[0],v[1],v[2]);N.push(nx,ny,nz);const k=shade?shade(v):1;C.push(col.r*k,col.g*k,col.b*k);}};
 // dörtgen; 'out' = istenen dış normal (three), sarım ona göre çevrilir
 const quad=(a,b,cc,dd,hex,out,shade)=>{const col=hex.isColor?hex:new THREE.Color(hex);
  const ab=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],ac=[cc[0]-a[0],cc[1]-a[1],cc[2]-a[2]];
  const nx=ab[1]*ac[2]-ab[2]*ac[1],ny=ab[2]*ac[0]-ab[0]*ac[2],nz=ab[0]*ac[1]-ab[1]*ac[0];
  if(out&&nx*out[0]+ny*out[1]+nz*out[2]<0){pushTri(a,cc,b,col,shade);pushTri(a,dd,cc,col,shade);}else{pushTri(a,b,cc,col,shade);pushTri(a,cc,dd,col,shade);}};
 const sv=v=>stoneVar(v[0],v[1],v[2]);
 // dış normal (u,d,z yerel) → three
 const nW=(nu,nd,nz)=>[nu*c+nd*s,nz,-(nu*s-nd*c)];
 // PROFİL SÜPÜRME: kapalı poligon [[d,z,hex],...] (z = P(u)'ya göre), u0→u1 boyunca; chunk ile renk varyasyonu; uçlar kapaklı
 const sweep=(prof,ua,ub,opt={})=>{const ch=opt.block||opt.chunk||2.5,n=Math.max(1,Math.ceil((ub-ua)/ch)),zf=opt.flat!=null?(()=>opt.flat):Pu;let sh=opt.noVar?null:sv;
  // poligon yönü (d,z düzleminde işaretli alan)
  let A=0;for(let i=0;i<prof.length;i++){const p=prof[i],q=prof[(i+1)%prof.length];A+=p[0]*q[1]-q[0]*p[1];}const ccw=A>0;
  for(let k=0;k<n;k++){const a=ua+(ub-ua)*k/n,b=ua+(ub-ua)*(k+1)/n;
   if(opt.block){const f=0.9+0.14*jit(k*7.3+(opt.seed||0));sh=v=>sv(v)*f;}                 // taş blok başına ton farkı
   for(let i=0;i<prof.length;i++){const p=prof[i],q=prof[(i+1)%prof.length];if(p[2]===null)continue;
    const ed=q[0]-p[0],ez=q[1]-p[1];const on=ccw?[ez,-ed]:[-ez,ed];       // dış normal (d,z)
    quad(W(a,p[0],zf(a)+p[1]),W(b,p[0],zf(b)+p[1]),W(b,q[0],zf(b)+q[1]),W(a,q[0],zf(a)+q[1]),p[2],nW(0,on[0],on[1]),sh);}}
  if(opt.caps!==false){const cont=prof.map(p=>new THREE.Vector2(p[0],p[1]));const tri=THREE.ShapeUtils.triangulateShape(cont,[]);const hx=opt.capHex||prof[0][2]||0xcccccc,col=new THREE.Color(hx);
   for(const [uu,sg] of [[ua,-1],[ub,1]]){const z0=zf(uu),out=nW(sg,0,0);
    for(const t of tri){const a=W(uu,prof[t[0]][0],z0+prof[t[0]][1]),b=W(uu,prof[t[1]][0],z0+prof[t[1]][1]),cc=W(uu,prof[t[2]][0],z0+prof[t[2]][1]);
     const ab=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],ac=[cc[0]-a[0],cc[1]-a[1],cc[2]-a[2]];const nn=[ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0]];
     if(nn[0]*out[0]+nn[1]*out[1]+nn[2]*out[2]<0)pushTri(a,cc,b,col,sv);else pushTri(a,b,cc,col,sv);}}}};
 // yerel eksenli kutu (u0..u1, d0..d1, z0..z1 P'ye göre; P kutunun orta u'sundan)
 const boxL=(u0,u1,d0,d1,z0,z1,hex,opt={})=>sweep([[d0,z0,hex],[d1,z0,hex],[d1,z1,hex],[d0,z1,hex]],u0,u1,Object.assign({chunk:99},opt,{flat:opt.abs?undefined:Pu((u0+u1)/2)}));

 /* --- renkler --- */
 const GR_TOP=0xa8a49b,GR_NOSE=0xb7b3a9,GR_RISE=0x938f87,GR_JOINT=0x4d4b47;    // granit (Königsbau kumtaşından daha gri)
 const SST=0xd3c4a3,SST_L=0xddd0b2,SST_D=0xbcae8f,SST_SH=0xa89a7e,ROOF=0x6f7276;  // açık kumtaşı

 /* ===== 2) podyum + basamaklar ===== */
 const BOT=-1.2;                                                     // P'ye göre gömülü taban
 sweep([[-0.6,BOT,GR_RISE],[K.dTop,BOT,GR_RISE],[K.dTop,-K.rise,GR_JOINT],[K.dTop,-K.rise+0.018,GR_RISE],[K.dTop,-0.022,GR_NOSE],[K.dTop-0.022,0,GR_TOP],[-0.6,0,GR_TOP]],K.u0,K.u1,{block:1.2,seed:3});
 for(const [j,ua,ub] of stepRuns){const dB=K.dTop+(j-1)*K.tread,dF=K.dTop+j*K.tread,zt=-j*K.rise,zb=Math.min(BOT,zt-1.5);
  // basış + 2 cm pah + rıht + alt derz (bir sonraki basamakla birleşme çizgisi)
  sweep([[dB,zb,GR_RISE],[dF,zb,GR_RISE],[dF,zt-K.rise,GR_JOINT],[dF,zt-K.rise+0.018,GR_RISE],[dF,zt-0.022,GR_NOSE],[dF-0.022,zt,GR_TOP],[dB,zt,GR_TOP]],ua,ub,{block:1.2,seed:j*13});
  // dikey taş derzleri (rıhtta) ve basıştaki enine derzler: blok sınırlarında (~1.2 m)
  const nb=Math.max(1,Math.ceil((ub-ua)/1.2));for(let k=1;k<nb;k++){const u=ua+(ub-ua)*k/nb,zt2=Pu(u)+zt;
   quad(W(u-0.008,dF+0.002,zt2-K.rise+0.01),W(u+0.008,dF+0.002,zt2-K.rise+0.01),W(u+0.008,dF+0.002,zt2-0.02),W(u-0.008,dF+0.002,zt2-0.02),GR_JOINT,nW(0,1,0));
   quad(W(u-0.008,dB+0.03,zt2+0.002),W(u+0.008,dB+0.03,zt2+0.002),W(u+0.008,dF-0.03,zt2+0.002),W(u-0.008,dF-0.03,zt2+0.002),GR_JOINT,[0,1,0]);}}
 // podyum üstü plak derzleri (1.2 × 0.9 m)
 for(let d=0.3;d<K.dTop-0.1;d+=0.9)for(let u=K.u0;u<K.u1-0.1;u+=6){const ub=Math.min(K.u1,u+6);
  quad(W(u,d-0.008,Pu(u)+0.002),W(ub,d-0.008,Pu(ub)+0.002),W(ub,d+0.008,Pu(ub)+0.002),W(u,d+0.008,Pu(u)+0.002),0x8f8b84,[0,1,0]);}
 {const nb=Math.ceil((K.u1-K.u0)/1.2);for(let k=1;k<nb;k++){const u=K.u0+(K.u1-K.u0)*k/nb,z=Pu(u)+0.002;quad(W(u-0.008,-0.3,z),W(u+0.008,-0.3,z),W(u+0.008,K.dTop-0.05,z),W(u-0.008,K.dTop-0.05,z),0x8f8b84,[0,1,0]);}}

 /* ===== 3) kolonad ===== */
 const dc=K.dc,E0=K.colH,ET=E0+K.entH;                               // P'ye göre yükseklikler
 const risal=[[-41.7,-28.3],[4.4,17.7]],inRis=u=>risal.some(r=>u>r[0]-0.3&&u<r[1]+0.3);
 const uA=K.u0+0.65,uB=K.u1-0.65,NI=26,sp=(uB-uA)/NI;
 for(let i=0;i<=NI;i++)K.cols.push(uA+i*sp);                         // i=0 ve NI köşe payeleri, diğerleri sütun
 // saçak (arşitrav 3 fasya + friz + diş sırası yatağı + korniş) — tavan dahil
 const ent=[[0,E0+0.62,SST_SH],[dc-0.45,E0+0.62,SST_SH],[dc-0.45,E0,SST_D],[dc+0.42,E0,SST_D],[dc+0.42,E0+0.22,SST_D],[dc+0.45,E0+0.22,SST],[dc+0.45,E0+0.44,SST],
  [dc+0.48,E0+0.44,SST],[dc+0.48,E0+0.64,SST_L],[dc+0.55,E0+0.70,SST_L],[dc+0.55,E0+0.76,SST_D],[dc+0.46,E0+0.78,SST],[dc+0.46,E0+1.36,SST],[dc+0.52,E0+1.40,SST_D],
  [dc+0.60,E0+1.47,SST_D],[dc+0.62,E0+1.50,SST_SH],[dc+0.96,E0+1.56,SST_D],[dc+0.98,E0+1.60,SST_L],[dc+0.98,E0+1.76,SST_L],[dc+1.03,E0+1.80,SST_L],[dc+1.07,E0+1.90,SST_L],
  [dc+1.07,ET,0xc9bea8],[0,ET,SST_D]];
 sweep(ent,K.u0,K.u1,{chunk:2});
 // diş sırası (dentil): friz üstü, 0.16 genişlik / 0.26 aralık
 for(let u=K.u0+0.15;u<K.u1-0.1;u+=0.26)boxL(u,u+0.15,dc+0.46,dc+0.62,1.40+E0-0.0,1.50+E0,SST_D,{caps:true,noVar:false});
 // tavan kirişleri (her sütun ekseninde, duvardan arşitrava)
 for(const u of K.cols)boxL(u-0.32,u+0.32,0,dc-0.45,E0+0.18,E0+0.62,SST_SH);
 // cam: ayrı, ışıksız mesh; üstte gökyüzü yansıması (açık), altta koyu iç mekân; bazı vitrinler sıcak iç ışıklı
 const GP=[],GC=[];const gTop=new THREE.Color(0x56626b),gBot=new THREE.Color(0x1a1e21),gWarm=new THREE.Color(0x3f3326),gMid=new THREE.Color(0x3a4146);
 const glassQ=(u0,u1,d,z0,z1,warm)=>{const zc0=Pu((u0+u1)/2);const v=[W(u0,d,zc0+z0),W(u1,d,zc0+z0),W(u1,d,zc0+z1),W(u0,d,zc0+z1)];
  const cb=warm?gWarm:gBot,ct=gTop,cm=gMid;const cs=[cb,cb,ct,ct];for(const t of [[0,1,2],[0,2,3]])for(const k of t){GP.push(...v[k]);const cc=cs[k];GC.push(cc.r,cc.g,cc.b);}};
 const DW=0.17,boxW=(u0,u1,d0,d1,z0,z1,hx,o)=>boxL(u0,u1,d0+0.12,d1+0.12,z0,z1,hx,o);   // LoD2 cephesi d≈0±0.15 → kaplama 12 cm önde
 // arka duvar: kolonad içi kumtaşı kaplama (LoD2 cephe dokusunu örter) + duvar payeleri + vitrinler + asma kat pencereleri
 sweep([[0.0,-0.05,SST_D],[DW,-0.05,SST_D],[DW,E0+0.62,SST_D],[0.0,E0+0.62,SST_D]],K.u0,K.u1,{chunk:2,caps:false});
 boxW(K.u0,K.u1,0.05,0.12,-0.02,0.35,SST_SH);                         // duvar dibi süpürgelik
 for(let i=0;i<=NI;i++){const u=K.cols[i];boxW(u-0.42,u+0.42,0.05,0.2,0,E0+0.18,SST);       // duvar payesi (antae)
  boxW(u-0.5,u+0.5,0.05,0.26,E0-0.25,E0+0.18,SST_L);}                                        // paye başlığı
 const GLASS=0x2b2f33,GLASS2=0x3b4247,FRAME=0x3a342c,SIGN=0x2a2622;
 for(let i=0;i<NI;i++){const ua=K.cols[i]+0.42,ub=K.cols[i+1]-0.42,um=(ua+ub)/2,w=ub-ua;
  // vitrin (dükkân cephesi): bronz çerçeve, cam, kayıt; girişler şaşırtmalı
  boxW(ua+0.12,ub-0.12,0.05,0.10,0.12,4.35,FRAME);                                            // çerçeve zemini
  glassQ(ua+0.2,ub-0.2,0.115+0.12,0.3,4.25,jit(i*7+1)<0.45);                                    // cam (aydınlatmasız, degrade)
  boxW(ua+0.2,ub-0.2,0.10,0.14,3.35,3.43,FRAME);                                              // yatay kayıt
  if(i%3===1)boxW(um-0.7,um+0.7,0.10,0.13,0.12,3.35,0x2a2724,{noVar:true});                   // giriş kapısı çerçevesi
  else for(const k of [1,2])boxW(ua+w*k/3-0.03,ua+w*k/3+0.03,0.10,0.14,0.3,3.35,FRAME);      // dikey kayıtlar
  boxW(ua+0.05,ub-0.05,0.05,0.12,4.35,4.75,SIGN);                                             // tabela bandı
  // asma kat penceresi
  boxW(um-0.95,um+0.95,0.05,0.16,5.15,5.27,SST_L);                                            // denizlik
  boxW(um-0.85,um+0.85,0.05,0.09,5.27,7.55,SST_D);                                            // pervaz
  glassQ(um-0.72,um+0.72,0.10+0.12,5.35,7.45,false);
  boxW(um-0.03,um+0.03,0.09,0.12,5.35,7.45,0xe8e2d4,{noVar:true});boxW(um-0.72,um+0.72,0.09,0.12,6.65,6.71,0xe8e2d4,{noVar:true});}
 // köşe payeleri (uçlar)
 for(const u of [uA,uB]){boxL(u-0.6,u+0.6,dc-0.6,dc+0.6,0,0.55,SST_D);boxL(u-0.55,u+0.55,dc-0.55,dc+0.55,0.55,E0-0.3,SST);boxL(u-0.62,u+0.62,dc-0.62,dc+0.62,E0-0.3,E0,SST_L);}
 // üst teras: korkuluk (kaide + küpeşte + sütun eksenlerinde postamentler) — risalitlerde yerine atika
 const dB=dc+0.1,ZB=ET;
 const balSegs=[];{let a=K.u0;for(const r of risal){balSegs.push([a,r[0]]);a=r[1];}balSegs.push([a,K.u1]);}
 const balusters=[];
 for(const [a,b] of balSegs){
  sweep([[dB-0.27,ZB,SST_D],[dB+0.27,ZB,SST_D],[dB+0.27,ZB+0.16,SST],[dB+0.22,ZB+0.2,SST_L],[dB-0.22,ZB+0.2,SST_L],[dB-0.27,ZB+0.16,SST]],a,b,{chunk:2});
  sweep([[dB-0.25,ZB+0.8,SST_D],[dB+0.25,ZB+0.8,SST_D],[dB+0.27,ZB+0.86,SST_L],[dB+0.24,ZB+0.95,SST_L],[dB-0.24,ZB+0.95,SST_L],[dB-0.27,ZB+0.86,SST_L]],a,b,{chunk:2});
  const pins=K.cols.filter(u=>u>a+0.2&&u<b-0.2).concat([a+0.35,b-0.35]).sort((x,y)=>x-y);
  for(const u of pins){boxL(u-0.32,u+0.32,dB-0.32,dB+0.32,ZB+0.2,ZB+1.0,SST);boxL(u-0.37,u+0.37,dB-0.37,dB+0.37,ZB+1.0,ZB+1.1,SST_L);}
  for(let k=0;k<pins.length-1;k++){const u0=pins[k]+0.32,u1=pins[k+1]-0.32,n=Math.max(1,Math.round((u1-u0)/0.3));
   for(let m=0;m<n;m++)balusters.push(u0+(m+0.5)*(u1-u0)/n);}}
 // (u,z) düzleminde kapalı çokgeni d0→d1 boyunca uzat (z mutlak değil: zc'ye göre). Alınlık/kaset gibi cepheye dik uzanan parçalar için.
 const extUZ=(poly,d0,d1,zc,hex,capHex)=>{let A=0;for(let i=0;i<poly.length;i++){const p=poly[i],q=poly[(i+1)%poly.length];A+=p[0]*q[1]-q[0]*p[1];}const ccw=A>0;
  for(let i=0;i<poly.length;i++){const p=poly[i],q=poly[(i+1)%poly.length],eu=q[0]-p[0],ez=q[1]-p[1],on=ccw?[ez,-eu]:[-ez,eu];
   quad(W(p[0],d0,zc+p[1]),W(q[0],d0,zc+q[1]),W(q[0],d1,zc+q[1]),W(p[0],d1,zc+p[1]),hex,nW(on[0],0,on[1]),sv);}
  const tri=THREE.ShapeUtils.triangulateShape(poly.map(p=>new THREE.Vector2(p[0],p[1])),[]),col=new THREE.Color(capHex||hex);
  for(const [dd,sg] of [[d0,-1],[d1,1]]){const out=nW(0,sg,0);for(const t of tri){const a=W(poly[t[0]][0],dd,zc+poly[t[0]][1]),b=W(poly[t[1]][0],dd,zc+poly[t[1]][1]),cc=W(poly[t[2]][0],dd,zc+poly[t[2]][1]);
   const ab=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],ac=[cc[0]-a[0],cc[1]-a[1],cc[2]-a[2]],nn=[ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0]];
   if(nn[0]*out[0]+nn[1]*out[1]+nn[2]*out[2]<0)pushTri(a,cc,b,col,sv);else pushTri(a,b,cc,col,sv);}}};
 /* risalit ALINLIKLARI (Eren'in fotoğrafı f915aa02 / 74e3aec6): korniş üstünde üçgen alınlık, eğik kornişin altında diş sırası (dentil),
    arkada risalit derinliğince beşik çatı. Eğim 20° — fotoğraftan perspektifle kabaca (klasik alınlık 15–22°); EMİN DEĞİL (±3°). */
 const PED_A=20*Math.PI/180;
 for(const [a,b] of risal){const uc=(a+b)/2,hw=(b-a)/2+0.15,H=hw*Math.tan(PED_A),zc=Pu(uc),df=dc+1.07;
  const L=u=>ET+(hw-Math.abs(u-uc))*Math.tan(PED_A);                 // eğik kornişin alt çizgisi
  extUZ([[uc-hw+0.25,ET],[uc+hw-0.25,ET],[uc,L(uc)-0.05]],0,dc+0.42,zc,SST);                               // timpan (arka kütle + ön yüz)
  extUZ([[uc-hw+0.6,ET+0.02],[uc+hw-0.6,ET+0.02],[uc,L(uc)-0.55]],dc+0.42,dc+0.45,zc,SST_D);              // timpan ön yüzünde hafif çerçeve içi (gölgeli alan)
  for(const sg of [-1,1]){const u0=uc+sg*(hw+0.08),u1=uc;const S=[[u0,L(u0)-0.02],[u1,L(u1)-0.02],[u1,L(u1)+0.42],[u0,L(u0)+0.42]];
   const SS=sg<0?S:[S[1],S[0],S[3],S[2]];
   extUZ(SS,dc+0.4,df+0.02,zc,SST_L);                                                                      // eğik korniş (geison)
   const B2=[[u0,L(u0)-0.24],[u1,L(u1)-0.24],[u1,L(u1)-0.02],[u0,L(u0)-0.02]];extUZ(sg<0?B2:[B2[1],B2[0],B2[3],B2[2]],dc+0.4,dc+0.62,zc,SST_D); // diş yatağı
   // diş sırası: eğik kornişin altında 0.14 m bloklar, 0.26 m aralık (yatay saçaktaki dişlerle aynı ölçü)
   for(let t=0.2;t<hw-0.1;t+=0.26){const ua=uc+sg*(hw-t),ub=ua+sg*0.14,lo=Math.min(L(ua),L(ub))-0.22,hi=Math.min(L(ua),L(ub))-0.03;
    extUZ([[Math.min(ua,ub),lo],[Math.max(ua,ub),lo],[Math.max(ua,ub),hi],[Math.min(ua,ub),hi]],dc+0.62,dc+0.74,zc,SST);}
   // çatı (gri sac, beşik): eğik kornişin üstünden binaya
   const R=[[u0-sg*0.05,L(u0)+0.42],[u1,L(u1)+0.42],[u1,L(u1)+0.52],[u0-sg*0.05,L(u0)+0.52]];extUZ(sg<0?R:[R[1],R[0],R[3],R[2]],-0.3,df+0.06,zc,ROOF);}
  // alınlık uçlarında ve tepesinde akroter kaidesi (fotoğrafta tepe ucu kütlesi var; heykel/akroter görünmüyor)
  extUZ([[uc-0.35,L(uc)+0.3],[uc+0.35,L(uc)+0.3],[uc+0.35,L(uc)+0.78],[uc-0.35,L(uc)+0.78]],dc+0.3,df,zc,SST);}
 /* KOLONAD TAVANI: kaset düzeni — sütun eksenlerindeki ana kirişlere ek olarak ortada boyuna kiriş + açıklık ortasında ara kiriş,
    kaset içi koyu (fotoğrafta tavan ızgara gibi görünüyor; kaset sayısı EMİN DEĞİL, 2×2/açıklık alındı) */
 {const zS=E0+0.62,dm=(dc-0.45)/2;
  boxL(K.u0,K.u1,dm-0.15,dm+0.15,E0+0.36,E0+0.62,SST_SH,{caps:false});
  for(let i=0;i<NI;i++){const um=(K.cols[i]+K.cols[i+1])/2;boxL(um-0.15,um+0.15,0.15,dc-0.45,E0+0.36,E0+0.62,SST_SH);
   for(const [ua,ub] of [[K.cols[i]+0.32,um-0.15],[um+0.15,K.cols[i+1]-0.32]])for(const [da,db] of [[0.2,dm-0.15],[dm+0.15,dc-0.45]]){
    const z=Pu((ua+ub)/2)+zS-0.006;quad(W(ua+0.1,da+0.1,z),W(ub-0.1,da+0.1,z),W(ub-0.1,db-0.1,z),W(ua+0.1,db-0.1,z),0x8a7e67,[0,-1,0]);}}}
 {const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));
  g.computeBoundingSphere();const m=new THREE.Mesh(g,new THREE.MeshLambertMaterial({vertexColors:true}));m.castShadow=true;m.receiveShadow=true;scene.add(m);P.length=N.length=C.length=0;
  const gg=new THREE.BufferGeometry();gg.setAttribute('position',new THREE.Float32BufferAttribute(GP,3));gg.setAttribute('color',new THREE.Float32BufferAttribute(GC,3));gg.computeBoundingSphere();
  scene.add(new THREE.Mesh(gg,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide})));}

 /* ===== instancing yardımcıları ===== */
 const q=new THREE.Quaternion(),Y=new THREE.Vector3(0,1,0),pos=new THREE.Vector3(),scl=new THREE.Vector3(),M4=new THREE.Matrix4(),tc=new THREE.Color();
 const gUD=(u,d)=>{const p=UD(u,d);return kbStepH(p[0],p[1]);};
 const inst=(list,geo,mat,cast=true)=>{if(!list.length)return null;const anyCol=list.some(it=>it.col!=null);const im=new THREE.InstancedMesh(geo,mat,list.length);
  list.forEach((it,i)=>{const p=UD(it.u,it.d);q.setFromAxisAngle(Y,K.ang+(it.rot||0));pos.set(p[0],(it.z!=null?it.z:gUD(it.u,it.d)),-p[1]);scl.set(it.sx||1,it.sy||1,it.sz||1);M4.compose(pos,q,scl);im.setMatrixAt(i,M4);
   if(anyCol)im.setColorAt(i,tc.set(it.col!=null?it.col:0xffffff));});
  if(im.instanceColor)im.instanceColor.needsUpdate=true;im.castShadow=cast;im.receiveShadow=true;{let mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9];const e=M4.elements;for(let i=0;i<list.length;i++){im.getMatrixAt(i,M4);for(let k=0;k<3;k++){mn[k]=Math.min(mn[k],e[12+k]);mx[k]=Math.max(mx[k],e[12+k]);}}
   if(!geo.boundingSphere)geo.computeBoundingSphere();const cen=new THREE.Vector3((mn[0]+mx[0])/2,(mn[1]+mx[1])/2,(mn[2]+mx[2])/2);geo.boundingSphere=new THREE.Sphere(cen,Math.hypot(mx[0]-mn[0],mx[1]-mn[1],mx[2]-mn[2])/2+geo.boundingSphere.radius+5);}scene.add(im);return im;};
 // parça listesi → tek BufferGeometry (vertex color; renk fonksiyonu da olabilir: f(x,y,z)→hex/Color)
 const build=(parts)=>{const p=[],n=[],cl=[],col=new THREE.Color();for(const [g0,hx] of parts){const g=g0.index?g0.toNonIndexed():g0;if(!g.attributes.normal)g.computeVertexNormals();const pa=g.attributes.position.array;
   p.push(...pa);n.push(...g.attributes.normal.array);for(let i=0;i<pa.length;i+=3){if(typeof hx==='function')col.copy(hx(pa[i],pa[i+1],pa[i+2],i/3));else col.set(hx);cl.push(col.r,col.g,col.b);}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(cl,3));g.computeBoundingSphere();return g;};
 const B=(w,h,dd,x,y,z)=>{const g=new THREE.BoxGeometry(w,h,dd);g.translate(x,y,z);return g;};
 const Cy=(r0,r1,h,x,y,z,seg=8,open=false)=>{const g=new THREE.CylinderGeometry(r0,r1,h,seg,1,open);g.translate(x,y,z);return g;};
 const lathe=(pts,seg)=>new THREE.LatheGeometry(pts.map(([r,y])=>new THREE.Vector2(r,y)),seg);
 const vc=new THREE.MeshLambertMaterial({vertexColors:true});
 const vc2=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});

 /* --- İyon sütun (~420 üçgen): plint, attik kaide, entazisli gövde, ekinus, volütler, abaküs --- */
 const sstC=new THREE.Color(SST),sstA=(x,y,z)=>{const k=(0.9+0.1*Math.min(1,y/2.5))*(0.97+0.05*vnoise(y*1.7+x*3+z*2));return tc.copy(sstC).multiplyScalar(k);};
 // gövde: derzli kumtaşı tamburlar (Eren'in fotoğrafı: yatay derzler, tamburlar arası hafif ton farkı). Tambur boyu ~0.72 m (fotoğraftan sayım, EMİN DEĞİL)
 const DRUM=0.72;
 const shaftPts=(y0,y1,rf)=>{const pts=[[rf(y0),y0]];for(let y=y0+DRUM;y<y1-0.2;y+=DRUM)pts.push([rf(y-0.02),y-0.02],[rf(y)-0.012,y],[rf(y+0.02),y+0.02]);pts.push([rf(y1),y1]);return pts;};
 const drumCol=(y0)=>(x,y,z)=>{const j=Math.round((y-y0)/DRUM),jy=y0+j*DRUM;if(j>0&&Math.abs(y-jy)<0.004)return tc.setHex(0x8c7f66);
  const k=Math.floor((y-y0)/DRUM),f=0.93+0.1*jit(k*5.7+Math.round(x*7)%3*0)+0.0;return sstA(x,y,z).multiplyScalar(f);};
 const entz=y=>(y<3.0?0.475:y<5.2?0.475-0.02*(y-3)/2.2:0.455-(0.455-0.42)*(y-5.2)/(E0-0.62-5.2));   // entazis
 const basePart=[[B(1.12,0.2,1.12,0,0.1,0),sstA],[lathe([[0.0,0.2],[0.55,0.2],[0.56,0.27],[0.52,0.33],[0.48,0.35],[0.47,0.41],[0.51,0.43],[0.50,0.48],[0.47,0.5],[0,0.5]],12),sstA]];
 const colGeo=(()=>{const H=E0,parts=[...basePart];
  parts.push([lathe(shaftPts(0.5,H-0.62,entz).concat([[0.40,H-0.56]]),12),drumCol(0.5)]);
  parts.push([lathe([[0.40,H-0.56],[0.44,H-0.54],[0.44,H-0.49],[0.41,H-0.47],[0.47,H-0.36],[0.5,H-0.28],[0,H-0.28]],12),sstA]);
  for(const sx of [-1,1]){const v=Cy(0.2,0.2,0.92,0,0,0,10);v.rotateX(Math.PI/2);v.translate(sx*0.43,H-0.36,0);parts.push([v,sstA]);
   const w=Cy(0.17,0.17,0.94,0,0,0,8);w.rotateX(Math.PI/2);w.translate(sx*0.43,H-0.36,0);parts.push([w,()=>tc.set(SST_D)]);}  // volüt göbeği (biraz içeride, koyu)
  parts.push([B(0.86,0.16,0.9,0,H-0.24,0),sstA]);
  parts.push([B(1.0,0.12,1.0,0,H-0.06,0),sstA]);
  return build(parts);})();
 /* KORİNT başlık (risalit sütunları; fotoğrafta yapraklı başlık): çan + iki sıra akantus yaprağı (8+8, dışa kıvrık uçlu),
    köşe volütleri (helis), içbükey kenarlı abaküs + orta çiçek. Başlık boyu ≈1.15 × alt çap → 1.05 m. Yaprak sayısı klasik düzenden. */
 const colGeoC=(()=>{const H=E0,hc=1.05,yb=H-hc,parts=[...basePart];
  parts.push([lathe(shaftPts(0.5,yb-0.06,entz).concat([[0.425,yb-0.06],[0.445,yb-0.03],[0.445,yb],[0.41,yb]]),12),drumCol(0.5)]);
  parts.push([lathe([[0.0,yb],[0.40,yb],[0.41,yb+0.3],[0.45,yb+0.65],[0.52,yb+0.86],[0,yb+0.86]],12),sstA]);               // çan (kalathos)
  const LEAF=0xe1d3b2,LEAFD=0xb6a684;
  const leaf=(ang,y0,h,r0,w)=>{const g=new THREE.PlaneGeometry(w,h,2,3);const pa=g.attributes.position;
   for(let i=0;i<pa.count;i++){const x=pa.getX(i),y=pa.getY(i)+h/2,t=y/h;const out=0.05+0.1*t*t+(t>0.75?0.16*(t-0.75)/0.25:0);const bend=-0.06*Math.abs(x)/w*2;   // yaprak dışa açılır, ucu öne kıvrılır
    pa.setXYZ(i,x*(1-0.35*t),y-(t>0.8?0.06*(t-0.8)/0.2:0),r0+out+bend);}
   g.translate(0,y0,0);g.rotateY(ang);g.computeVertexNormals();return [g,(x,y,z)=>tc.setHex(y>y0+h*0.75?LEAF:y<y0+h*0.25?LEAFD:0xd2c3a0)];};
  for(let k=0;k<8;k++){parts.push(leaf(k*Math.PI/4+Math.PI/8,yb+0.02,0.42,0.39,0.3));parts.push(leaf(k*Math.PI/4,yb+0.3,0.42,0.42,0.32));}
  // köşe volütleri (abaküs köşelerinin altında, çapraz yönde) + ortada küçük helisler
  for(let k=0;k<4;k++){const a=k*Math.PI/2+Math.PI/4,v=Cy(0.085,0.085,0.1,0,0,0,8);v.rotateX(Math.PI/2);v.rotateY(-a);v.translate(Math.cos(a)*0.6,yb+0.8,Math.sin(a)*0.6);parts.push([v,sstA]);
   const st=B(0.07,0.32,0.07,0,0,0);st.rotateZ(0.5);st.rotateY(-a+Math.PI/2);st.translate(Math.cos(a)*0.5,yb+0.68,Math.sin(a)*0.5);parts.push([st,LEAFD]);}
  // abaküs: içbükey kenarlı (8 köşeli lathe ile kaba yaklaşım) + çiçek
  {const g=new THREE.CylinderGeometry(0.74,0.66,0.13,8,1);g.rotateY(Math.PI/8);g.translate(0,yb+0.925,0);parts.push([g,sstA]);}
  for(let k=0;k<4;k++){const a=k*Math.PI/2,f=new THREE.SphereGeometry(0.07,6,4);f.translate(Math.cos(a)*0.55,yb+0.92,Math.sin(a)*0.55);parts.push([f,LEAF]);}
  parts.push([B(1.04,0.06,1.04,0,H-0.03,0),sstA]);
  return build(parts);})();
 const colU=K.cols.slice(1,-1);
 inst(colU.filter(u=>!inRis(u)).map(u=>({u,d:dc,z:Pu(u),rot:0})),colGeo,vc);
 inst(colU.filter(u=>inRis(u)).map(u=>({u,d:dc,z:Pu(u),rot:0})),colGeoC,vc2);
 /* --- korkuluk babası (baluster, vazo profili, 8 dilim) --- */
 const balGeo=build([[lathe([[0.075,0],[0.075,0.06],[0.055,0.08],[0.085,0.2],[0.105,0.3],[0.07,0.44],[0.045,0.5],[0.075,0.54],[0.075,0.6]],8),sstA]]);
 inst(balusters.map(u=>({u,d:dB,z:Pu(u)+ZB+0.2})),balGeo,vc);

 /* --- kafe mobilyası --- */
 // kare şemsiye (1×1 birim, ölçekle 3–4 m): 8 kaburga, kaburgalar arası kumaş çöküntüsü, 20 cm valans, alt payandalar
 const FAB=0xf1ede4,FAB_D=0xe2ddd2;
 const canopy=(rim,e,h)=>{const v=[],cl=[],apex=[0,e+h,0];const nR=rim.length;
  const col=new THREE.Color(),pt=(p,hx)=>{v.push(p[0],p[1],p[2]);col.set(hx);cl.push(col.r,col.g,col.b);};
  const sag=(a,b,k)=>[(a[0]+b[0])/2,(a[1]+b[1])/2-k,(a[2]+b[2])/2];
  for(let i=0;i<nR;i+=2){const a=rim[i],qq=rim[(i+1)%nR],b=rim[(i+2)%nR];
   const m=[apex[0]*0.35+(a[0]+b[0])*0.325,apex[1]*0.35+(a[1]+b[1])*0.325-0.07,apex[2]*0.35+(a[2]+b[2])*0.325];
   const qs=[qq[0],qq[1]-0.04,qq[2]];
   for(const [x,y,z] of [[apex,a,m],[a,qs,m],[qs,b,m],[b,apex,m]]){pt(x,FAB);pt(y,FAB);pt(z,FAB_D);}
   // valans (iki parça)
   for(const [p0,p1] of [[a,qs],[qs,b]]){const p0b=[p0[0],p0[1]-0.2,p0[2]],p1b=[p1[0],p1[1]-0.2,p1[2]];pt(p0,FAB);pt(p1,FAB);pt(p1b,FAB_D);pt(p0,FAB);pt(p1b,FAB_D);pt(p0b,FAB_D);}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setAttribute('color',new THREE.Float32BufferAttribute(cl,3));g.computeVertexNormals();return g;};
 const EH=2.35,UH=0.42;
 const sqRim=[];for(let i=0;i<16;i++){const t=i/16*4,side=Math.floor(t),f=t-side;const P4=[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]],a=P4[side],b=P4[(side+1)%4];
  sqRim.push([a[0]+(b[0]-a[0])*f,EH,a[1]+(b[1]-a[1])*f]);}
 // kaburga düğümleri (köşe/orta) hafif yukarıda kalır, aralar çöker — tek/çift indeksler zaten öyle kurgulandı
 const sqCanopy=canopy(sqRim.map((p,i)=>i%2?p:[p[0],p[1]+(i%4===0?0:0.03),p[2]]),EH,UH);
 const rdRim=[];for(let i=0;i<16;i++){const a=i/16*Math.PI*2;rdRim.push([Math.cos(a),2.3,Math.sin(a)]);}
 const rdCanopy=canopy(rdRim,2.3,0.38);
 const fabric=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
 // direk + payandalar + beton çapraz ayak (≈120 üçgen)
 const poleGeo=(top)=>build([[Cy(0.03,0.03,top,0,top/2,0,8,true),0xcfcfca],[Cy(0.045,0.045,0.12,0,top-0.02,0,8),0xbdbdb8],
  ...[0,1,2,3].map(k=>{const a=k*Math.PI/2+Math.PI/4,L=0.55,g=Cy(0.012,0.012,L,0,0,0,4,true);g.translate(0,L/2,0);g.rotateZ(-1.05);g.rotateY(a);g.translate(0,top-0.95,0);return [g,0xcfcfca];}),
  [B(0.85,0.07,0.22,0,0.035,0),0x8c8a85],[B(0.22,0.07,0.85,0,0.035,0),0x8c8a85],[B(0.4,0.09,0.4,0,0.06,0),0x96948f],[Cy(0.07,0.09,0.25,0,0.2,0,8),0x77756f]]);
 const poleSq=poleGeo(EH+UH),poleRd=poleGeo(2.3+0.38);
 // yuvarlak bistro masası Ø0.70, ince tabla, tek ayak, çapraz taban (~110 üçgen)
 const tableRd=build([[Cy(0.35,0.35,0.025,0,0.735,0,16),0xe6e3dc],[Cy(0.345,0.345,0.012,0,0.717,0,16,true),0x9b978f],[Cy(0.025,0.025,0.7,0,0.36,0,6,true),0x2b2b2b],
  [Cy(0.06,0.08,0.05,0,0.03,0,6),0x2b2b2b],[B(0.52,0.025,0.045,0,0.013,0),0x2b2b2b],[B(0.045,0.025,0.52,0,0.013,0),0x2b2b2b]]);
 // kare masa 0.65 (ahşap tabla) (~70 üçgen)
 const tableSq=build([[B(0.65,0.028,0.65,0,0.736,0),(x,y,z)=>tc.setHex(0x7a5f45).multiplyScalar(0.92+0.12*vnoise(x*23+3))],[Cy(0.025,0.025,0.7,0,0.36,0,6,true),0x2b2b2b],
  [B(0.5,0.025,0.045,0,0.013,0),0x2b2b2b],[B(0.045,0.025,0.5,0,0.013,0),0x2b2b2b]]);
 // bistro sandalyesi: ince metal bacaklar (hafif açılı), örgü (rattan) oturak, kavisli sırt + üst boru (~160 üçgen)
 const RAT=0xa98552,RAT2=0x7e6038,FR=0x2c2925;
 const weave=(x,y,z)=>tc.setHex((Math.floor((x+1)*28)+Math.floor((z+1)*28)+Math.floor(y*28))%2?RAT:RAT2);
 const chairGeo=(()=>{const parts=[];
  const leg=(x0,z0,x1,z1,y0,y1)=>{const L=Math.hypot(x1-x0,y1-y0,z1-z0),g=Cy(0.011,0.011,L,0,0,0,4,true);g.translate(0,L/2,0);
   const dir=new THREE.Vector3(x1-x0,y1-y0,z1-z0).normalize();g.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),dir)));g.translate(x0,y0,z0);return [g,FR];};
  parts.push(leg(0.22,0.23,0.19,0.19,0,0.45),leg(-0.22,0.23,-0.19,0.19,0,0.45),leg(0.21,-0.24,0.18,-0.16,0,0.45),leg(-0.21,-0.24,-0.18,-0.16,0,0.45));
  parts.push(leg(0.18,-0.16,0.2,-0.21,0.45,0.86),leg(-0.18,-0.16,-0.2,-0.21,0.45,0.86));        // arka dikmeler sırta uzanır
  const seat=Cy(0.235,0.225,0.04,0,0.465,0,10);seat.scale(1,1,0.92);parts.push([seat,weave]);
  parts.push([Cy(0.012,0.012,0.4,0,0,0,4,true).rotateZ(Math.PI/2).translate(0,0.2,0.19),FR]);                   // ön bağlantı çubuğu
  const back=new THREE.CylinderGeometry(0.25,0.25,0.3,8,2,true,Math.PI-1.05,2.1);back.rotateX(-0.1);back.translate(0,0.69,0.02);parts.push([back,weave]);
  const rail=new THREE.TorusGeometry(0.255,0.014,3,8,2.1);rail.rotateX(Math.PI/2);rail.rotateY(Math.PI/2+1.05);rail.translate(0,0.855,0.0);parts.push([rail,FR]);
  return build(parts);})();
 // saksı + şimşir çalı (düzensiz üst yüzey): 2 varyant (~130 üçgen)
 const hedgeGeo=(seed)=>{const g=new THREE.BoxGeometry(0.92,0.55,0.42,7,3,3);const pa=g.attributes.position;
  for(let i=0;i<pa.count;i++){let x=pa.getX(i),y=pa.getY(i),z=pa.getZ(i);const top=y>0;
   const r=Math.hypot(x/0.46,y/0.275,z/0.21)||1;const k=0.55+0.45/r;x*=k;z*=k;if(top)y=y*k;  // köşeleri yuvarla
   const nz=0.07*(vnoise(x*9+y*5+seed)+vnoise(z*11+x*4+seed*3)-1)+0.05*(jit(i*3+seed)-0.5)+(top?0.07*(vnoise(x*6+seed*7)-0.5):0);
   pa.setXYZ(i,x*(1+nz),y+(top?nz*1.2:0)+0.78,z*(1+nz));}
  const gn=g.toNonIndexed();gn.computeVertexNormals();
  return build([[B(1.0,0.5,0.46,0,0.25,0),0x4a4c4f],[B(1.04,0.05,0.5,0,0.505,0),0x5a5c60],[B(0.9,0.04,0.36,0,0.53,0),0x3a2e22],
   [gn,(x,y,z,i)=>tc.setHex(jit(i*5+seed)<0.3?0x3a4f27:0x47602f).multiplyScalar(0.62+0.4*Math.max(0,Math.min(1,(y-0.5)/0.55))+0.22*(jit(i+seed*31)-0.5))]]);};
 const hedgeA=hedgeGeo(1),hedgeB=hedgeGeo(5);

 /* ölçülen düzen (u,d metre, cephe çerçevesi) + hafif düzensizlik */
 const umb=[],rnd=[],poles=[],polesR=[],tRd=[],tSq=[],chairs=[],planA=[],planB=[],dcs=[];
 let ci=0;const J=(a)=>(jit(ci++)-0.5)*2*a;                            // ±a
 const seatAt=(u,d,ang,dist,tint)=>{if(jit(ci++)<0.07)return;if(onSteps(u+Math.sin(ang)*dist,d+Math.cos(ang)*dist))return;          // birkaç sandalye eksik (toplanmış/başka masada)
  const pull=jit(ci++)<0.2?0.18+jit(ci++)*0.2:0;const a=ang+J(0.2),r=dist+pull+J(0.04);
  // sandalye önü (+z yerel) masaya baksın: masa yönü = −(sin a, cos a)
  chairs.push({u:u+Math.sin(a)*r,d:d+Math.cos(a)*r,rot:a+Math.PI+J(0.35),col:tint});};
 const tableRound=(u,d,n,tint)=>{if(onSteps(u,d-0.4))return;const r0=J(3);tRd.push({u:u+J(0.06),d:d+J(0.06),rot:r0});const off=jit(ci++)*Math.PI*2;
  for(let k=0;k<n;k++)seatAt(u,d,off+k*Math.PI*2/n,0.6,tint);};
 const table2=(u,d,tint)=>{if(onSteps(u,d-0.4))return;const rr=J(0.12);tSq.push({u:u+J(0.05),d:d+J(0.05),rot:rr});for(const a of [0,Math.PI])seatAt(u,d,a+rr,0.58,tint);};
 // kare şemsiye blokları [u0,u1,d0,d1,nu,nd,sandalye tonu]  (fotoğraf ölçüsü)
 const blocks=[[-20.73,-13.4,7.33,15.07,2,2,0xffffff],[-11.27,-2.93,7.17,15.4,2,2,0xd8d2c8],[-1.17,7.4,7.0,15.4,2,2,0xffffff],[23.2,42.4,9.0,17.0,5,2,0x8d8a86]];
 for(const [a0,a1,b0,b1,nu,nd,tint] of blocks){const su=(a1-a0)/nu,sd=(b1-b0)/nd;
  for(let i=0;i<nu;i++)for(let j=0;j<nd;j++){const u=a0+su*(i+0.5),d=b0+sd*(j+0.5),z=gUD(u,d);
   umb.push({u,d,z,sx:su-0.1,sz:sd-0.1,rot:J(0.015)});poles.push({u,d,z});
   // şemsiye altında 2 masa (fotoğrafta bloklar ~4 m; tek masa gerçekçi değil)
   const n2=su>3.2?2:1;for(let m=0;m<n2;m++){const uu=u+(n2>1?(m-0.5)*1.75:0)+J(0.15),dd=d+(m%2?0.5:-0.5)*(n2>1?1:0)+J(0.2);tableRound(uu,dd,jit(ci++)<0.5?3:4,tint);}}}
 // yeşil, hafif eğik duran küçük kare şemsiye (fotoğrafta podyum kenarında)
 {const u=-17.33,d=5.0,z=gUD(u,d);umb.push({u,d,z,sx:2.7,sz:2.7,rot:0.35,col:0xb5d3a2});poles.push({u,d,z,rot:0.35,sy:0.97});}
 // yuvarlak beyaz şemsiyeler (Ø≈2.0 m)
 for(const [u,d] of [[-21.1,16.1],[-18.33,15.93],[-15.6,16.83],[-12.83,16.0]]){const z=gUD(u,d);rnd.push({u,d,z,rot:J(1)});polesR.push({u,d,z});table2(u,d,0xffffff);}
 // şemsiyesiz masa sıraları (fotoğrafta koyu masa+sandalye lekeleri)
 for(const u of [-28.0,-25.8,-23.7])for(const d of [8.0,9.6,11.2,12.8,14.2])table2(u+J(0.12),d+J(0.1),0x8d8a86);
 for(const u of [17.8,19.8,21.6])for(const d of [8.6,10.4,12.2,14.0,15.8])table2(u+J(0.12),d+J(0.1),0xffffff);
 for(const u of [23.6,26.4,29.8,32.0,35.6,39.4,41.2])table2(u+J(0.1),7.9+J(0.08),0x8d8a86);              // D bloğunun önündeki sıra
 // saksı (çit) sıraları: [u, d0, d1] — 1 m'lik saksılar uç uca
 let pi=0;for(const [u,d0,d1] of [[-29.8,5.9,14.0],[-22.1,6.6,14.7],[-12.33,6.0,15.0],[7.9,8.0,15.2],[16.2,7.0,16.6],[22.75,7.6,16.6],[43.0,9.0,16.6]])
  for(let d=d0+0.55;d<d1;d+=1.04){if(onSteps(u,d-0.5))continue;const it={u:u+J(0.02),d,rot:Math.PI/2+(jit(pi*3)<0.5?0:Math.PI)+J(0.02),sy:0.92+jit(pi*5)*0.16};(pi++%2?planA:planB).push(it);}
 // şezlonglar (Liegestuhl): park kenarında iki sıra, güneşe/parka (+d) bakıyor
 for(const u of [-56.25,-54.75,-53.1,-51.25,-49.25,-45.75,-43.9,-42.1,-40.25,-38.6,-37.0])dcs.push({u,d:28.0,col:0x6f9a5a});
 for(const u of [-56.25,-54.0,-51.6,-49.1,-45.5,-42.9,-40.5,-38.5,-36.25])dcs.push({u,d:31.6,col:0xeee8d8});
 for(const u of [-38.75,-36.4])dcs.push({u,d:34.0,col:0xeee8d8});
 dcs.forEach((o,i)=>{o.rot=(jit(i+7)-0.5)*0.5;});
 const dcFrame=build([[B(0.04,0.04,1.35,-0.27,0.32,0),0x9a7650],[B(0.04,0.04,1.35,0.27,0.32,0),0x9a7650],
  ...[[-.27,.55],[.27,.55],[-.27,-.45],[.27,-.45]].map(([x,z])=>[B(0.035,0.34,0.035,x,0.17,z),0x9a7650])]);
 const dcFab=(()=>{const g=new THREE.PlaneGeometry(0.52,1.25,1,4);const pa=g.attributes.position;for(let i=0;i<pa.count;i++)pa.setZ(i,-0.06*(1-Math.pow(pa.getY(i)/0.625,2)));  // kumaş sarkması
  g.computeVertexNormals();g.rotateX(-Math.PI/2);g.rotateX(0.75);g.translate(0,0.55,0.1);return g;})();
 inst(umb,sqCanopy,fabric);
 inst(rnd,rdCanopy,fabric.clone());
 inst(poles,poleSq,vc);inst(polesR,poleRd,vc);
 inst(tRd,tableRd,vc);inst(tSq,tableSq,vc);
 inst(chairs,chairGeo,vc2);
 inst(planA,hedgeA,vc);inst(planB,hedgeB,vc);
 inst(dcs.map(o=>({u:o.u,d:o.d,rot:o.rot})),dcFrame,vc);
 inst(dcs,dcFab,new THREE.MeshLambertMaterial({color:0xffffff,side:THREE.DoubleSide}));
}


/* =====================================================================================================
 ÖZEL BİNALAR: Neues Schloss, Kunstmuseum, Kunstgebäude
 - Bu üç binanın LoD2 üçgenleri, buildings.js'in birleşik walls/roofs mesh'lerinde sıfır alana indirilir (gizlenir);
   yerlerine burada kurulan modeller gelir. Kamera çarpışması kaybolmasın diye walls.raycast'e
   basit vekil (proxy) prizmalar eklenir (LANDMARKS.colliders). Oyuncu çarpışması (collision.js) LoD2 footprint'i kullanır, değişmedi.
 - Plan ve yükseklik LoD2'den (data/map.js); pencere aks aralığı DOP20'den (çatı korkuluğu kaideleri ≈3.1 m arayla).
 - Renkler sRGB hex.
===================================================================================================== */
const LANDMARKS={colliders:[],hidden:[],stats:{}};
{
 const SPECIAL=['Schloßplatz 4','Kleiner Schloßplatz 1','Schloßplatz 2'];
 const BLD={};for(const b of M.buildings)if(SPECIAL.includes(b.n))BLD[b.n]=b;

 /* ---------- 1) LoD2 üçgenlerini gizle (sayım buildings.js ile aynı sırada) ---------- */
 {const cnt=(f,zo)=>{const pts=[];for(let k=0;k<f.length;k+=3)pts.push(new THREE.Vector3(f[k],f[k+1],f[k+2]+zo));return triangulate(pts).tris.length*3;};
  const wp=walls.geometry.attributes.position,rp=roofs.geometry.attributes.position;
  let wi=0,ri=0;const wr=[],rr=[];
  for(const b of M.buildings){const h=SPECIAL.includes(b.n);for(const f of b.w){const n=cnt(f,b.z);if(h)wr.push([wi,n]);wi+=n;}for(const f of b.r){const n=cnt(f,b.z);if(h)rr.push([ri,n]);ri+=n;}}
  const collapse=(attr,list)=>{const a=attr.array;for(const [s,n] of list)for(let i=s+1;i<s+n;i++){a[i*3]=a[s*3];a[i*3+1]=a[s*3+1];a[i*3+2]=a[s*3+2];}attr.needsUpdate=true;};
  if(wi===wp.count&&ri===rp.count){collapse(wp,wr);collapse(rp,rr);LANDMARKS.hidden=SPECIAL.slice();}
  else{ // yedek: sayım tutmazsa (buildings.js değişmişse) footprint içi/kenarındaki üçgenleri uzamsal olarak gizle
   console.warn('landmark: LoD2 üçgen sayımı tutmadı, uzamsal gizleme kullanılıyor');
   const fps=SPECIAL.map(n=>BLD[n].fp).flat();
   const near=(x,y)=>{for(const f of fps){if(pip(f,x,y))return true;for(let i=0,j=f.length-2;i<f.length;j=i,i+=2){const ax=f[j],ay=f[j+1],bx=f[i],by=f[i+1],dx=bx-ax,dy=by-ay,t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1)));if(Math.hypot(ax+dx*t-x,ay+dy*t-y)<0.3)return true;}}return false;};
   for(const attr of [wp,rp]){const a=attr.array;for(let t=0;t<attr.count;t+=3){const cx=(a[t*3]+a[t*3+3]+a[t*3+6])/3,cy=-(a[t*3+2]+a[t*3+5]+a[t*3+8])/3;
    if(near(cx,cy))for(let k=1;k<3;k++){a[(t+k)*3]=a[t*3];a[(t+k)*3+1]=a[t*3+1];a[(t+k)*3+2]=a[t*3+2];}}attr.needsUpdate=true;}}
  // kamera çarpışması: walls.raycast vekil prizmaları da dener (main.js değişmeden)
  const _rc=walls.raycast;walls.raycast=function(r,o){_rc.call(this,r,o);for(const m of LANDMARKS.colliders)m.raycast(r,o);};}

 /* ---------- 2) ortak yardımcılar ---------- */
 const fract=v=>v-Math.floor(v),jit=i=>fract(Math.sin(i*12.9898+78.233)*43758.5453);
 const TC=new THREE.Color();
 function Acc(){this.p=[];this.n=[];this.c=[];}
 Acc.prototype.tri=function(a,b,c,ca,cb,cc){const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
  let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const l=Math.hypot(nx,ny,nz);if(l<1e-9)return;nx/=l;ny/=l;nz/=l;
  this.p.push(...a,...b,...c);this.n.push(nx,ny,nz,nx,ny,nz,nx,ny,nz);this.c.push(ca.r,ca.g,ca.b,cb.r,cb.g,cb.b,cc.r,cc.g,cc.b);};
 const col=h=>h&&h.isColor?h:new THREE.Color(h);
 // dörtgen (a,b,c,d çevrimsel); out verilirse yüz o yöne bakar. cs: tek renk ya da 4 renk
 Acc.prototype.quad=function(a,b,c,d,cs,out){const C4=Array.isArray(cs)?cs.map(col):[col(cs),col(cs),col(cs),col(cs)];
  if(out){const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
   if(nx*out[0]+ny*out[1]+nz*out[2]<0){this.tri(a,c,b,C4[0],C4[2],C4[1]);this.tri(a,d,c,C4[0],C4[3],C4[2]);return;}}
  this.tri(a,b,c,C4[0],C4[1],C4[2]);this.tri(a,c,d,C4[0],C4[2],C4[3]);};
 // hazır THREE geometrisi ekle (matris + renk ya da renk fonksiyonu f(x,y,z)→Color)
 Acc.prototype.geo=function(g,m,hx){g=g.index?g.toNonIndexed():g.clone();if(m)g.applyMatrix4(m);const pa=g.attributes.position.array;
  for(let i=0;i<pa.length;i+=9){const a=[pa[i],pa[i+1],pa[i+2]],b=[pa[i+3],pa[i+4],pa[i+5]],c=[pa[i+6],pa[i+7],pa[i+8]];
   const f=v=>typeof hx==='function'?hx(v[0],v[1],v[2]).clone():col(hx);this.tri(a,b,c,f(a),f(b),f(c));}};
 Acc.prototype.build=function(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));
  if(this.uv){const p=this.p,nn=this.n,uv=new Float32Array(p.length/3*2);for(let i=0,j=0;i<p.length;i+=3,j+=2){const nx=nn[i],ny=nn[i+1],nz=nn[i+2];
    if(Math.abs(ny)<0.7){const l=Math.hypot(nx,nz)||1;uv[j]=(p[i]*(-nz)+p[i+2]*nx)/l;uv[j+1]=p[i+1];}else{uv[j]=p[i];uv[j+1]=p[i+2];}}
   g.setAttribute('uv',new THREE.BufferAttribute(uv,2));}
  g.computeBoundingSphere();return g;};
 Acc.prototype.mesh=function(mat,cast=true,recv=true){if(!this.p.length)return null;const m=new THREE.Mesh(this.build(),mat);m.castShadow=cast;m.receiveShadow=recv;scene.add(m);LANDMARKS.stats.tris=(LANDMARKS.stats.tris||0)+this.p.length/9;LANDMARKS.stats['m'+Object.keys(LANDMARKS.stats).length]=this.p.length/9;this.p=[];this.n=[];this.c=[];return m;};
 // yerel çerçeve: a→b doğrultusu u, dış normal d (yönün solu), z mutlak yükseklik. Three: (x, z, -y)
 function Fr(a,b){const dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy),tx=dx/L,ty=dy/L;
  return {a,b,L,tx,ty,nx:-ty,ny:tx,P:(u,d,z)=>[a[0]+tx*u-ty*d,z,-(a[1]+ty*u+tx*d)],W:(u,d)=>[a[0]+tx*u-ty*d,a[1]+ty*u+tx*d],O:(du,dd,dz)=>[tx*du-ty*dd,dz,-(ty*du+tx*dd)]};}
 // yerel kutu (arka ve alt yüz isteğe bağlı)
 function box(A,F,u0,u1,d0,d1,z0,z1,c,o={}){const P=F.P;
  const a=P(u0,d1,z0),b=P(u1,d1,z0),cc=P(u1,d1,z1),d=P(u0,d1,z1),a2=P(u0,d0,z0),b2=P(u1,d0,z0),c2=P(u1,d0,z1),d2=P(u0,d0,z1);
  A.quad(a,b,cc,d,c,F.O(0,1,0));if(!o.noTop)A.quad(d,cc,c2,d2,o.top||c,[0,1,0]);if(!o.noSide){A.quad(a2,a,d,d2,c,F.O(-1,0,0));A.quad(b,b2,c2,cc,c,F.O(1,0,0));}
  if(o.bottom)A.quad(a,a2,b2,b,c,[0,-1,0]);if(o.back)A.quad(b2,a2,d2,c2,c,F.O(0,-1,0));}
 // eğik kutu: (ua,za)→(ub,zb) çizgisinin üstünde th kalınlık
 function slant(A,F,ua,za,ub,zb,th,d0,d1,c){const P=F.P;const a=P(ua,d1,za),b=P(ub,d1,zb),cc=P(ub,d1,zb+th),d=P(ua,d1,za+th),c2=P(ub,d0,zb+th),d2=P(ua,d0,za+th),a2=P(ua,d0,za),b2=P(ub,d0,zb);
  A.quad(a,b,cc,d,c,F.O(0,1,0));A.quad(d,cc,c2,d2,c,[-(zb-za)*F.tx,1,(zb-za)*F.ty]);A.quad(a,a2,b2,b,c,[0,-1,0]);}
 // kapalı çevre boyunca profil süpürme (köşelerde gönye). pts: [x,y] saat yönünde (dış = sol). prof: [[d,z,renk],...]
 function ringMiters(pts){const n=pts.length,N=[],Mt=[];for(let i=0;i<n;i++){const a=pts[i],b=pts[(i+1)%n],L=Math.hypot(b[0]-a[0],b[1]-a[1]);N.push([-(b[1]-a[1])/L,(b[0]-a[0])/L]);}
  for(let i=0;i<n;i++){const p=N[(i+n-1)%n],q=N[i],k=1+p[0]*q[0]+p[1]*q[1];Mt.push([(p[0]+q[0])/Math.max(k,0.2),(p[1]+q[1])/Math.max(k,0.2)]);}return {N,Mt};}
 function sweepRing(A,pts,prof,closeProf=false){const n=pts.length,{N,Mt}=ringMiters(pts);
  const V=(i,d,z)=>{const p=pts[i%n],m=Mt[i%n];return [p[0]+m[0]*d,z,-(p[1]+m[1]*d)];};
  const K=closeProf?prof.length:prof.length-1;
  for(let i=0;i<n;i++)for(let k=0;k<K;k++){const p=prof[k],q=prof[(k+1)%prof.length];const od=q[1]-p[1],oz=-(q[0]-p[0]);const nn=N[i];
   A.quad(V(i,p[0],p[1]),V(i+1,p[0],p[1]),V(i+1,q[0],q[1]),V(i,q[0],q[1]),p[2],[nn[0]*od,oz,-nn[1]*od]);}}
 // düz çatı/teras plakası (poligon, z sabit)
 function slab(A,pts,z,c,up=true){const tri=THREE.ShapeUtils.triangulateShape(pts.map(p=>new THREE.Vector2(p[0],p[1])),[]);
  for(const t of tri){const v=t.map(i=>[pts[i][0],z,-pts[i][1]]);A.quad(v[0],v[1],v[2],v[2],c,[0,up?1:-1,0]);}}
 function signedArea(pts){let s=0;for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length];s+=a[0]*b[1]-b[0]*a[1];}return s/2;}
 const cw=pts=>signedArea(pts)>0?pts.slice().reverse():pts;
 // vekil prizma (kamera çarpışması için; sahneye eklenmez)
 function collider(pts,z0,z1){const A=new Acc(),w=new THREE.Color(1,1,1);const n=pts.length;
  for(let i=0;i<n;i++){const a=pts[i],b=pts[(i+1)%n];A.quad([a[0],z0,-a[1]],[b[0],z0,-b[1]],[b[0],z1,-b[1]],[a[0],z1,-a[1]],w);}
  slab(A,pts,z1,w);const m=new THREE.Mesh(A.build(),new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));m.updateMatrixWorld(true);LANDMARKS.colliders.push(m);}
 const lathe=(pts,seg)=>new THREE.LatheGeometry(pts.map(([r,y])=>new THREE.Vector2(r,y)),seg);
 // instanced yerleştirme: list [{x,y,z,rot,s}] (rot: y ekseni, three)
 function inst(geo,mat,list,cast=true){if(!list.length)return null;const im=new THREE.InstancedMesh(geo,mat,list.length);const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),Y=new THREE.Vector3(0,1,0),p=new THREE.Vector3(),s=new THREE.Vector3();
  let mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9];
  list.forEach((it,i)=>{q.setFromAxisAngle(Y,it.rot||0);p.set(it.x,it.z,-it.y);const k=it.s||1;s.set(k,k,k);m4.compose(p,q,s);im.setMatrixAt(i,m4);const v=[it.x,it.z,-it.y];for(let j=0;j<3;j++){mn[j]=Math.min(mn[j],v[j]);mx[j]=Math.max(mx[j],v[j]);}});
  if(!geo.boundingSphere)geo.computeBoundingSphere();geo.boundingSphere=new THREE.Sphere(new THREE.Vector3((mn[0]+mx[0])/2,(mn[1]+mx[1])/2,(mn[2]+mx[2])/2),Math.hypot(mx[0]-mn[0],mx[1]-mn[1],mx[2]-mn[2])/2+geo.boundingSphere.radius+2);
  im.castShadow=cast;im.receiveShadow=true;scene.add(im);const nt=list.length*(geo.attributes.position.count/3);LANDMARKS.stats.tris=(LANDMARKS.stats.tris||0)+nt;LANDMARKS.stats['i'+list.length+'x'+geo.attributes.position.count/3]=nt;return im;}
 const geoCol=(parts)=>{const A=new Acc();for(const [g,h,m] of parts)A.geo(g,m||null,h);return A.build();};
 const rotOut=(nx,ny)=>Math.atan2(nx,-ny);     // yerel +z'yi dünya (nx,ny) yönüne çevirir
 const MAT={
  stone:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.88,metalness:0}),
  glass:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.16,metalness:.05}),
  roof:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.62,metalness:.08,side:THREE.DoubleSide}),
  gold:new THREE.MeshStandardMaterial({color:0xd9ad4c,roughness:.3,metalness:.55,emissive:0x2a1c04}),
 };
 // taş derz dokusu (dünya-ölçekli UV: 1 tekrar = W×H m)
 function jointTex(W,H,rows,cols,base,joint,seed){const cv=document.createElement('canvas');cv.width=cv.height=256;const x=cv.getContext('2d');x.fillStyle=base;x.fillRect(0,0,256,256);
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){const k=jit(seed+r*17+c*5);x.fillStyle=`rgba(${k<0.5?255:90},${k<0.5?250:80},${k<0.5?240:60},${0.03+0.07*jit(seed+r*3+c*11)})`;const off=(r%2)*0.5;x.fillRect(((c+off)/cols*256)%256,r/rows*256,256/cols,256/rows);}
  for(let i=0;i<1500;i++){x.fillStyle=`rgba(80,70,50,${Math.random()*0.05})`;x.fillRect(Math.random()*256,Math.random()*256,2,2);}
  x.fillStyle=joint;for(let r=0;r<rows;r++){x.fillRect(0,r/rows*256,256,2);const off=(r%2)*0.5;for(let c=0;c<cols;c++)x.fillRect(((c+off)/cols*256)%256,r/rows*256,2,256/rows);}
  const t=new THREE.CanvasTexture(cv);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(1/W,1/H);t.anisotropy=maxAniso;t.encoding=THREE.sRGBEncoding;return t;}
 LANDMARKS.lib={jointTex,Acc,Fr,box,slant,sweepRing,slab,cw,collider,inst,geoCol,lathe,MAT,jit,rotOut,signedArea};

 /* ======================= 3) NEUES SCHLOSS (Schloßplatz 4) =======================
  KAYNAKLAR / ÖLÇÜLER
  - Dış hat: LoD2 footprint birleşimi (16 parça), Douglas-Peucker 0.9 m; avlu cephelerindeki ±0.5 m'lik LoD2 "dişleri" düzlendi.
    Avlu ön sundurması (porch) hattan çıkarıldı, ayrı modellendi (LoD2: 13.6 × 7.2 m, yükseklik 8.7 m).
  - Saçak (E): LoD2 zemin duvarlarının üst kotlarının medyanı (LoD2'de 15.5…16.9 m arası dağınık; sarayın saçağı düz kabul edildi).
  - Pencere aksı ≈3.1 m: DOP20'de avlu tarafı çatı korkuluğu kaideleri ve çatı pencereleri (dormer) aralığından.
  - Kat kotları (zemin kat, kuşak silmesi, Beletage, üst kat, saçaklık): oran tahmini; saçak yüksekliğine ölçeklenir. EMİN DEĞİL.
  - Orta paviyon (avlu): LoD2'de 3.6 m çıkıntılı, pahlı köşeli; üstünde kubbe (LoD2 28.6 m) → tepede taç. Bahçe tarafı orta paviyonu 11 m çıkıntılı.
 */
 {const b=BLD['Schloßplatz 4'];
  const OUT=cw([[-57.21,-23.14],[-41.06,12.04],[36.71,-23.72],[40.9,-23.3],[43.22,-20.67],[55.44,6.32],[53.65,10.86],[59.13,23.33],[63.73,24.96],[74.17,47.5],[76.59,54.6],[73.89,58.5],
   [-4.82,93.31],[11.06,128.44],[28.13,120.9],[20.58,104.38],[21.36,102.81],[45.24,91.87],[48.87,93.26],[55.23,88.72],[59.45,88.49],[60.94,84.98],[85.16,74.04],[86.71,74.72],[94.12,91.52],[111.05,83.87],
   [98.86,56.93],[95.85,58.51],[86.69,38.15],[89.99,36.87],[79.53,14.35],[89.81,9.81],[83.98,-3.08],[74.01,1.59],[63.91,-20.97],[60.71,-19.42],[51.52,-39.69],[54.88,-41.07],[42.92,-67.84],[25.66,-60.4],
   [33.49,-43.15],[11.45,-32.92],[9.44,-34.6],[6.83,-34.49],[5.13,-38.63],[-9.16,-32.3],[-10.33,-31.71],[-8.21,-27.7],[-10.07,-25.75],[-9.99,-23.05],[-32.32,-12.97],[-40.4,-30.59]]);
  const RICH=new Set([0,5,6,7,12,13,14,23,24,25,30,31,32,37,38,39,50,51]);   // paviyon/risalit kenarları (kolosal İyon pilastr + heykel)
  const COURT_C=6;                                                          // avlu orta paviyonu ön yüzü
  // saçak kotu: LoD2 zemin duvarı üst kotlarının medyanı
  const tops=[];for(const f of b.w){let mn=1e9,mx=-1e9;for(let k=2;k<f.length;k+=3){mn=Math.min(mn,f[k]);mx=Math.max(mx,f[k]);}if(mn<0.5&&mx<18)tops.push(mx);}
  tops.sort((x,y)=>x-y);const E=b.z+tops[tops.length>>1];
  const g0=0.2;                                                             // Ehrenhof zemini (DGM1 ≈0.1…0.3)
  const s=(E-g0)/14.4,Z=v=>g0+v*s;                                          // tasarım kotu → mutlak
  let zMin=1e9;for(const p of OUT)zMin=Math.min(zMin,hAt(p[0],p[1]));const ZB=zMin-1.0;
  const L={PL:Z(0.65),GF0:Z(1.35),GF1:Z(4.55),SC0:Z(5.0),SC1:Z(5.6),BE0:Z(6.3),BE1:Z(9.6),UP0:Z(10.6),UP1:Z(12.05),EN0:Z(12.6),E};
  LANDMARKS.schloss={E,L,outline:OUT};
  // renkler (sRGB)
  const WALL=0xdcc69c,WALL_GF=0xd6c094,STONE=0xebe1ca,STONE_D=0xcdbf9f,GROOVE=0xab9670,PLINTH=0xb8ab90,FRAME=0xf3f1ea,REVEAL=0xc9b993,TYMP=0xe2d3b0;
  const G_TOP=new THREE.Color(0x6a7a86),G_BOT=new THREE.Color(0x1c2328),G_DOOR=new THREE.Color(0x3b2e22);
  const A=new Acc(),GL=new Acc();
  const wallCol=(c,z)=>{TC.set(c);const k=0.9+0.1*Math.min(1,Math.max(0,(z-ZB-0.5)/3.0));return TC.clone().multiplyScalar(k);}; // zemine yakın hafif kirli
  const dB=0.12;                                                            // korkuluk ekseni (cepheden dışarı)
  const pedestals=[],balusters=[],statues=[],vases=[],balPanels=[];
  const {N:RN,Mt:RM}=ringMiters(OUT);
  // ---- pencere ----
  function win(F,uc,w,z0,z1,o){const u0=uc-w/2,u1=uc+w/2,rd=0.32,P=F.P;
   A.quad(P(u0,0,z0),P(u0,-rd,z0),P(u0,-rd,z1),P(u0,0,z1),REVEAL,F.O(1,0,0));A.quad(P(u1,0,z0),P(u1,-rd,z0),P(u1,-rd,z1),P(u1,0,z1),REVEAL,F.O(-1,0,0));
   A.quad(P(u0,0,z1),P(u1,0,z1),P(u1,-rd,z1),P(u0,-rd,z1),STONE_D,[0,-1,0]);A.quad(P(u0,0,z0),P(u1,0,z0),P(u1,-rd,z0),P(u0,-rd,z0),STONE,[0,1,0]);
   const cb=o.door?G_DOOR:G_BOT;GL.quad(P(u0,-rd,z0),P(u1,-rd,z0),P(u1,-rd,z1),P(u0,-rd,z1),[cb,cb,G_TOP,G_TOP],F.O(0,1,0));
   // doğrama (beyaz): kasa, orta kayıt, vasistas kaydı, yatay lamalar
   const fd=-rd+0.05,ft=0.075;box(A,F,u0,u0+ft,-rd,fd,z0,z1,FRAME,{noTop:true});box(A,F,u1-ft,u1,-rd,fd,z0,z1,FRAME,{noTop:true});
   box(A,F,u0,u1,-rd,fd,z1-ft,z1,FRAME,{noSide:true,noTop:true});box(A,F,u0,u1,-rd,fd,z0,z0+0.1,FRAME,{noSide:true});
   box(A,F,uc-0.035,uc+0.035,-rd,fd,z0,z1,FRAME,{noTop:true});
   const zt=z0+(z1-z0)*(o.door?0.8:0.74);box(A,F,u0,u1,-rd,fd,zt-0.035,zt+0.035,FRAME,{noSide:true});
   const nb=Math.max(1,Math.round((zt-z0)/0.62));for(let k=1;k<nb;k++){const zz=z0+(zt-z0)*k/nb;A.quad(P(u0,fd-0.02,zz-0.017),P(u1,fd-0.02,zz-0.017),P(u1,fd-0.02,zz+0.017),P(u0,fd-0.02,zz+0.017),FRAME,F.O(0,1,0));}
   // söve (Fasche), denizlik, kilit taşı, alınlık
   const sw=o.sw||0.2;box(A,F,u0-sw,u0,0,0.06,z0,z1+sw,STONE);box(A,F,u1,u1+sw,0,0.06,z0,z1+sw,STONE);box(A,F,u0-sw,u1+sw,0,0.06,z1,z1+sw,STONE,{noSide:true});
   if(!o.door)box(A,F,u0-sw-0.08,u1+sw+0.08,0,0.17,z0-0.14,z0,STONE,{bottom:true});
   if(o.apron)box(A,F,u0,u1,0,0.045,o.apron,z0-0.14,STONE_D);
   if(o.key)box(A,F,uc-0.17,uc+0.17,0,0.11,z1-0.05,z1+sw+0.12,STONE);
   const hz=z1+sw;
   if(o.hood==='cor'||o.hood==='tri'||o.hood==='seg'){box(A,F,u0-sw-0.18,u1+sw+0.18,0,0.13,hz,hz+0.12,STONE_D);box(A,F,u0-sw-0.24,u1+sw+0.24,0,0.24,hz+0.12,hz+0.26,STONE,{bottom:true});}
   if(o.hood==='tri'){const W2=w/2+sw+0.3,h=0.62,t0=hz+0.26;
    A.quad(P(uc-W2+0.25,0.06,t0),P(uc+W2-0.25,0.06,t0),P(uc,0.06,t0+h-0.18),P(uc,0.06,t0+h-0.18),TYMP,F.O(0,1,0));
    slant(A,F,uc-W2,t0,uc,t0+h,0.17,0,0.24,STONE);slant(A,F,uc,t0+h,uc+W2,t0,0.17,0,0.24,STONE);}
   if(o.hood==='seg'){const W2=w/2+sw+0.3,h=0.48,t0=hz+0.26,n=6;let prev=null;
    for(let k=0;k<=n;k++){const a=Math.PI*(k/n),uu=uc-Math.cos(a)*W2,zz=t0+Math.sin(a)*h;if(prev){slant(A,F,prev[0],prev[1],uu,zz,0.17,0,0.24,STONE);
     A.quad(P(prev[0],0.06,prev[1]),P(uu,0.06,zz),P(uc,0.06,t0),P(uc,0.06,t0),TYMP,F.O(0,1,0));}prev=[uu,zz];}}}
  // ---- cephe ----
  const n=OUT.length;
  for(let i=0;i<n;i++){const a=OUT[i],bb=OUT[(i+1)%n],F=Fr(a,bb),Lf=F.L,rich=RICH.has(i),P=F.P;
   // aks düzeni
   const m=0.55,us=Lf-2*m;let nb=Lf<2.4?0:Math.max(1,Math.round(us/3.1));const bw=nb?us/nb:0;const bnd=[];for(let k=0;k<=nb;k++)bnd.push(m+k*bw);
   const cen=[];for(let k=0;k<nb;k++)cen.push(m+(k+0.5)*bw);
   const ops=[],wins=[];
   if(nb&&bw>=2.0){const ww=Math.min(1.5,bw-1.05),wb=Math.min(1.6,bw-0.95);
    cen.forEach((uc,k)=>{const door=(i===COURT_C);const mid=Math.abs(k-(nb-1)/2)<0.6;
     if(door){ops.push([uc-wb/2,uc+wb/2,g0+0.05,L.GF1]);wins.push([uc,wb,g0+0.05,L.GF1,{door:true,key:true,hood:mid?'cor':null}]);}
     else{ops.push([uc-ww/2,uc+ww/2,L.GF0,L.GF1]);wins.push([uc,ww,L.GF0,L.GF1,{key:true}]);}
     const hood=rich?(nb>=3&&mid?'seg':(k%2?'seg':'tri')):'cor';
     ops.push([uc-wb/2,uc+wb/2,L.BE0,L.BE1]);wins.push([uc,wb,L.BE0,L.BE1,{hood,apron:L.SC1+0.25,door:door}]);
     ops.push([uc-ww/2,uc+ww/2,L.UP0,L.UP1]);wins.push([uc,ww,L.UP0,L.UP1,{sw:0.16}]);});}
   // duvar parçaları (pencere boşlukları dışında), ZB → EN0
   const zs=new Set([ZB,L.SC0,L.EN0]);for(const o of ops){zs.add(o[2]);zs.add(o[3]);}const Zs=[...zs].sort((x,y)=>x-y);
   for(let k=0;k<Zs.length-1;k++){const za=Zs[k],zb=Zs[k+1];if(zb-za<1e-4)continue;const occ=ops.filter(o=>o[2]<zb-1e-4&&o[3]>za+1e-4).map(o=>[o[0],o[1]]).sort((x,y)=>x[0]-y[0]);
    let cur=0;const c0=za<L.SC0?WALL_GF:WALL;for(const [o0,o1] of occ.concat([[Lf,Lf]])){if(o0>cur+1e-4)A.quad(P(cur,0,za),P(o0,0,za),P(o0,0,zb),P(cur,0,zb),[wallCol(c0,za),wallCol(c0,za),wallCol(c0,zb),wallCol(c0,zb)],F.O(0,1,0));cur=Math.max(cur,o1);}}
   // zemin kat bantlı rustika: yatay derzler
   for(let z=L.PL+0.5;z<L.SC0-0.1;z+=0.5){const occ=ops.filter(o=>o[2]<z+0.05&&o[3]>z-0.05).map(o=>[o[0]-0.22,o[1]+0.22]).sort((x,y)=>x[0]-y[0]);let cur=0;
    for(const [o0,o1] of occ.concat([[Lf,Lf]])){if(o0>cur+0.05)A.quad(P(cur,0.004,z-0.025),P(o0,0.004,z-0.025),P(o0,0.004,z+0.025),P(cur,0.004,z+0.025),GROOVE,F.O(0,1,0));cur=Math.max(cur,o1);}}
   for(const w of wins)win(F,...w);
   // pilastr / lizene (aks sınırlarında), köşe payeleri
   for(let k=0;k<=nb;k++){const u=bnd[k];if(nb===0)break;const end=(k===0||k===nb);
    if(rich){const pw=end?0.7:0.82;box(A,F,u-pw/2-0.06,u+pw/2+0.06,0,0.12,L.PL,L.SC0,WALL_GF);
      for(let z=L.PL+0.5;z<L.SC0-0.1;z+=0.5)A.quad(P(u-pw/2-0.06,0.124,z-0.025),P(u+pw/2+0.06,0.124,z-0.025),P(u+pw/2+0.06,0.124,z+0.025),P(u-pw/2-0.06,0.124,z+0.025),GROOVE,F.O(0,1,0));
      box(A,F,u-pw/2-0.1,u+pw/2+0.1,0,0.24,L.SC1,L.SC1+0.32,STONE);                          // kaide
      box(A,F,u-pw/2,u+pw/2,0,0.17,L.SC1+0.32,L.EN0-0.42,STONE,{noTop:true});                  // gövde
      box(A,F,u-pw/2+0.06,u+pw/2-0.06,0.17,0.19,L.SC1+0.9,L.EN0-0.9,STONE_D,{noTop:true});       // yiv (hafif)
      box(A,F,u-pw/2-0.02,u+pw/2+0.02,0,0.22,L.EN0-0.42,L.EN0-0.3,STONE_D);                    // ekinus
      for(const sg of [-1,1])box(A,F,u+sg*(pw/2-0.06)-0.13,u+sg*(pw/2-0.06)+0.13,0,0.3,L.EN0-0.4,L.EN0-0.1,STONE);   // volütler
      box(A,F,u-pw/2-0.1,u+pw/2+0.1,0,0.27,L.EN0-0.12,L.EN0,STONE);}                           // abaküs
    else{box(A,F,u-0.33,u+0.33,0,0.06,L.SC1,L.EN0,STONE);}}
   // köşe kesme taşları (zemin kat) — uçlarda
   if(Lf>2.4)for(const [ua,ub] of [[0,0.5],[Lf-0.5,Lf]])for(let z=L.PL,k=0;z<L.SC0-0.05;z+=0.5,k++){const e=(k%2)?0.12:0;box(A,F,ua===0?ua:ua-e,ua===0?ub+e:ub,0,0.1,z+0.02,Math.min(L.SC0,z+0.48),STONE_D);}
   // korkuluk kaideleri + heykel/vazo
   for(let k=1;k<nb;k++){const u=bnd[k];const w=F.W(u,dB);pedestals.push({F,u});(rich?statues:vases).push({x:w[0],y:w[1],z:E+1.18,rot:rotOut(F.nx,F.ny),s:0.95+0.1*jit(i*31+k)});}
   const pins=[0.3,...bnd.slice(1,-1),Lf-0.3].filter((v,idx,arr)=>idx===0||v>arr[idx-1]);
   for(let k=0;k<pins.length-1;k++){const ua=pins[k]+(k===0?0.05:0.32),ub=pins[k+1]-(k===pins.length-2?0.05:0.32);if(ub-ua<0.3)continue;const nbl=Math.max(1,Math.round((ub-ua)/0.3));
    balPanels.push({F,ua,ub,n:nbl});}
  }
  // köşe kaideleri (gönye noktasında)
  for(let i=0;i<n;i++){const p=OUT[i],m=RM[i],q=[p[0]+m[0]*dB,p[1]+m[1]*dB];const F=Fr(OUT[i],OUT[(i+1)%n]);const F0=Fr(q,[q[0]+F.tx,q[1]+F.ty]);
   pedestals.push({F:F0,u:0});if(RICH.has(i)||RICH.has((i+n-1)%n))statues.push({x:q[0],y:q[1],z:E+1.18,rot:rotOut(RN[i][0],RN[i][1]),s:1.05});}
  for(const {F,u} of pedestals){box(A,F,u-0.3,u+0.3,dB-0.3,dB+0.3,E,E+1.02,STONE,{back:true});box(A,F,u-0.36,u+0.36,dB-0.36,dB+0.36,E+1.02,E+1.18,STONE_D,{back:true,bottom:true});}
  // süpürmeler: kaide (sokkel), kuşak silmesi, saçaklık (arşitrav+friz+korniş), korkuluk altlığı ve küpeşte
  sweepRing(A,OUT,[[-0.3,ZB,PLINTH],[0.16,ZB,PLINTH],[0.16,L.PL-0.12,PLINTH],[0.1,L.PL,STONE_D],[0,L.PL,STONE_D]]);
  sweepRing(A,OUT,[[0,L.SC0,STONE_D],[0.12,L.SC0,STONE_D],[0.14,L.SC0+0.14,STONE],[0.2,L.SC0+0.2,STONE],[0.2,L.SC1-0.12,STONE],[0.27,L.SC1-0.06,STONE_D],[0.27,L.SC1,STONE],[0,L.SC1,STONE]]);
  const e0=L.EN0,c0=e0+0.92;
  sweepRing(A,OUT,[[0,e0,STONE_D],[0.13,e0,STONE_D],[0.13,e0+0.2,STONE],[0.17,e0+0.22,STONE],[0.17,e0+0.5,STONE],[0.09,e0+0.52,STONE_D],[0.09,c0,WALL],
   [0.2,c0+0.03,STONE_D],[0.26,c0+0.12,STONE],[0.3,c0+0.16,STONE_D],[0.78,E-0.42,STONE_D],[0.8,E-0.36,STONE],[0.88,E-0.3,STONE],[0.92,E-0.22,STONE],[0.92,E,STONE],[-0.2,E,STONE_D]]);
  sweepRing(A,OUT,[[dB-0.27,E,STONE_D],[dB+0.27,E,STONE_D],[dB+0.27,E+0.2,STONE],[dB-0.27,E+0.2,STONE]],true);
  sweepRing(A,OUT,[[dB-0.24,E+0.86,STONE_D],[dB+0.24,E+0.86,STONE_D],[dB+0.27,E+0.92,STONE],[dB+0.27,E+1.02,STONE],[dB-0.27,E+1.02,STONE],[dB-0.27,E+0.92,STONE]],true);
  // çatı tabanı plakası (LoD2 çatısının saçak altını örter)
  slab(A,OUT,E-0.02,0x6b6e70);

  /* --- avlu sundurması (porch): orta paviyon önünde, sütunlu, üstü balkon --- */
  {const F=Fr(OUT[COURT_C],OUT[COURT_C+1]),Lp=F.L,D=7.2,zc=Z(5.15),ze=Z(6.1),zt=Z(7.05);
   const cols=[];for(let k=0;k<6;k++)cols.push([0.75+k*(Lp-1.5)/5,D-0.6]);for(const u of [0.75,Lp-0.75])for(const d of [1.9,4.25])cols.push([u,d]);
   const cg=geoCol([[lathe([[0.5,0],[0.5,0.3],[0.44,0.36],[0.43,0.5],[0.39,0.58],[0.37,zc-g0-0.55],[0.33,zc-g0-0.48],[0.42,zc-g0-0.34],[0.46,zc-g0-0.2],[0,zc-g0-0.2]],10),STONE],
    [new THREE.BoxGeometry(1.0,0.2,1.0).translate(0,zc-g0-0.1,0),STONE]]);
   inst(cg,MAT.stone,cols.map(([u,d])=>{const w=F.W(u,d);return {x:w[0],y:w[1],z:g0};}));
   box(A,F,0,Lp,0,D,zc,ze,STONE,{bottom:true});                          // saçaklık + tavan
   box(A,F,0.2,Lp-0.2,0.2,D-0.2,zc-0.02,zc,STONE_D,{noTop:true,noSide:true,bottom:true});
   box(A,F,-0.1,Lp+0.1,0,D+0.1,ze-0.2,ze,STONE_D,{noTop:true});
   box(A,F,0,Lp,0,D,g0-0.6,g0+0.12,PLINTH);                              // taban basamağı
   // balkon korkuluğu
   for(const [ua,ub,da,db] of [[0,Lp,D-0.3,D],[0,0.3,0,D],[Lp-0.3,Lp,0,D]]){box(A,F,ua,ub,da,db,ze,ze+0.18,STONE_D);box(A,F,ua-0.03,ub+0.03,da-0.03,db+0.03,zt-0.14,zt,STONE,{bottom:true});}
   for(let u=0.5;u<Lp-0.3;u+=0.3){const w=F.W(u,D-0.15);balusters.push({x:w[0],y:w[1],z:ze+0.18,s:(zt-ze-0.32)/0.66});}
   for(const u of [0.15,Lp-0.15])for(let d=0.5;d<D-0.3;d+=0.3){const w=F.W(u,d);balusters.push({x:w[0],y:w[1],z:ze+0.18,s:(zt-ze-0.32)/0.66});}
   // orta paviyonun alnında Württemberg arması (kartuş) + iki destekçi figür
   const cu=Lp/2,cw0=F.W(cu,0.3);
   LANDMARKS.schloss.arms={x:cw0[0],y:cw0[1],z:E+1.1,rot:rotOut(F.nx,F.ny)};
   statues.push({...(()=>{const w=F.W(cu-2.2,dB);return {x:w[0],y:w[1]};})(),z:E+1.18,rot:rotOut(F.nx,F.ny),s:1.25});
   statues.push({...(()=>{const w=F.W(cu+2.2,dB);return {x:w[0],y:w[1]};})(),z:E+1.18,rot:rotOut(F.nx,F.ny),s:1.25});}

  // gece pencere ışıkları: Neues Schloss camına ayrı malzeme (Kunstmuseum/Kunstgebäude aynı MAT.glass'ı paylaşıyor).
  // Hücre = aks 3.1 m × kat ~4.2 m (L kotlarından ortalama); hücreler dünya ızgarasında, cephe eğik olduğu için pencereyle tam hizalı değil.
  {const gm=MAT.glass.clone();if(typeof NIGHT!=='undefined')NIGHT.windowGlow(gm,{cell:[3.1,4.2],frac:0.3});A.mesh(MAT.stone);GL.mesh(gm,false,true);}

  /* --- korkuluk babaları, vazolar, heykeller (instanced) --- */
  const balG=geoCol([[lathe([[0.085,0],[0.085,0.07],[0.06,0.1],[0.1,0.24],[0.115,0.32],[0.07,0.48],[0.05,0.55],[0.085,0.6],[0.085,0.66],[0,0.66]],6),STONE]]);
  inst(balG,MAT.stone,balusters,false);
  // cephe korkulukları: alfa kesimli baba silüeti dokusu (3B baba ~100 üçgen × 2300 adet yerine 2 üçgen/aralık)
  {const cv=document.createElement('canvas');cv.width=64;cv.height=128;const x=cv.getContext('2d');
   const prof=[[0.085,0],[0.085,0.07],[0.06,0.1],[0.1,0.24],[0.115,0.32],[0.07,0.48],[0.05,0.55],[0.085,0.6],[0.085,0.66]];
   const gr=x.createLinearGradient(0,0,64,0);gr.addColorStop(0,'#b5a98f');gr.addColorStop(0.35,'#efe6d2');gr.addColorStop(0.6,'#e6dcc6');gr.addColorStop(1,'#a89c82');
   x.fillStyle=gr;x.beginPath();const sc=64/0.3,H=128;
   prof.forEach(([r,y],i)=>{const px=32+r*sc,py=H-y/0.66*H;i?x.lineTo(px,py):x.moveTo(px,py);});
   for(let i=prof.length-1;i>=0;i--){const [r,y]=prof[i];x.lineTo(32-r*sc,H-y/0.66*H);}x.closePath();x.fill();
   const tex=new THREE.CanvasTexture(cv);tex.encoding=THREE.sRGBEncoding;tex.wrapS=THREE.RepeatWrapping;tex.anisotropy=4;
   const pp=[],nn=[],uv=[];
   for(const {F,ua,ub,n:nb} of balPanels){const a=F.P(ua,dB,E+0.2),b2=F.P(ub,dB,E+0.2),c=F.P(ub,dB,E+0.86),d=F.P(ua,dB,E+0.86),o=F.O(0,1,0);
    pp.push(...a,...b2,...c,...a,...c,...d);for(let k=0;k<6;k++)nn.push(...o);uv.push(0,0,nb,0,nb,1,0,0,nb,1,0,1);}
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pp,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nn,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeBoundingSphere();
   const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({map:tex,alphaTest:0.5,side:THREE.DoubleSide,roughness:.9}));m.castShadow=true;m.receiveShadow=true;m.userData.noAO=true;scene.add(m);}
  const SC=0xe4dccb,SC_D=0xc9bfa8;
  const vaseG=geoCol([[lathe([[0.22,0],[0.22,0.1],[0.12,0.16],[0.1,0.26],[0.26,0.42],[0.32,0.6],[0.3,0.74],[0.36,0.8],[0.34,0.86],[0.12,0.9],[0.14,1.0],[0.06,1.12],[0.0,1.22]],6),SC]]);
  // heykel: kaide üstünde ayakta, dökümlü giysi, bir kol kalkık (kaba siluet, ~180 üçgen)
  const statG=(()=>{const m=new THREE.Matrix4();const parts=[[new THREE.BoxGeometry(0.62,0.14,0.62).translate(0,0.07,0),SC_D],
    [lathe([[0.34,0.14],[0.31,0.5],[0.25,1.0],[0.21,1.35],[0.25,1.55],[0.2,1.7],[0.08,1.78],[0,1.78]],8),SC],
    [new THREE.SphereGeometry(0.13,8,6).translate(0.0,1.9,0.02),SC],
    [new THREE.CylinderGeometry(0.055,0.07,0.75,6).translate(0,0.37,0).applyMatrix4(m.makeRotationZ(-0.5)).translate(0.2,1.62,0.02),SC],
    [new THREE.CylinderGeometry(0.06,0.07,0.6,6).translate(0,-0.3,0).applyMatrix4(m.makeRotationX(-0.5)).translate(-0.22,1.62,0.05),SC],
    [new THREE.BoxGeometry(0.42,0.5,0.14).applyMatrix4(m.makeRotationY(0.3)).translate(-0.12,0.95,0.2),SC_D]];return geoCol(parts);})();
  inst(vaseG,MAT.stone,vases);inst(statG,MAT.stone,statues);

  /* --- çatı: LoD2 çatı yüzleri + çatıdaki ara duvarlar, kendi malzemesiyle (arduaz; kubbe kurşun/bakır grisi) --- */
  {const R=new Acc();const SLATE=new THREE.Color(0x7d828a),SLATE2=new THREE.Color(0x737880),LEAD=new THREE.Color(0x9aa69f),ATTIC=new THREE.Color(WALL);
   const dOut=(x,y)=>{let best=1e9;for(let i=0;i<n;i++){const a=OUT[i],c=OUT[(i+1)%n],dx=c[0]-a[0],dy=c[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy)));best=Math.min(best,Math.hypot(a[0]+dx*t-x,a[1]+dy*t-y));}return best;};
   let apex=[0,0,-1e9];const DOME=[62.4,15.0];
   const face=(f,isWall)=>{const pts=[];for(let k=0;k<f.length;k+=3){let z=f[k+2]+b.z;if(!isWall&&Math.abs(z-E)<1.6&&dOut(f[k],f[k+1])<1.6)z=E;pts.push(new THREE.Vector3(f[k],f[k+1],z));if(z>apex[2])apex=[f[k],f[k+1],z];}
    const {tris}=triangulate(pts);let cx=0,cy=0,zmin=1e9;for(const p of pts){cx+=p.x/pts.length;cy+=p.y/pts.length;zmin=Math.min(zmin,p.z);}
    const dome=Math.hypot(cx-DOME[0],cy-DOME[1])<11&&zmin>E+3;
    let c=isWall?(dOut(cx,cy)<1.2?ATTIC:SLATE2):(dome?LEAD:SLATE);
    const k=0.94+0.1*jit(Math.round(cx*7+cy*13));
    for(const t of tris){const v=t.map(i=>[pts[i].x,pts[i].z,-pts[i].y]);const cc=c.clone().multiplyScalar(k);R.quad(v[0],v[1],v[2],v[2],cc);}};
   for(const f of b.r)face(f,false);
   for(const f of b.w){let mn=1e9,cx=0,cy=0,np=f.length/3;for(let k=0;k<f.length;k+=3){mn=Math.min(mn,f[k+2]);cx+=f[k]/np;cy+=f[k+1]/np;}
    let mx=-1e9;for(let k=2;k<f.length;k+=3)mx=Math.max(mx,f[k]+b.z);
    if(mn>1||(dOut(cx,cy)>1.5&&mx>E+0.5))face(f,true);}
   const rm=R.mesh(MAT.roof);
   LANDMARKS.schloss.apex=apex;
   // çatı pencereleri (dormer): uzun düz kenarlarda her iki aksta bir, saçaktan 1.6 m içeride; yükseklik çatıya ışınla
   const rc=new THREE.Raycaster(),dl=[];const DN=new THREE.Vector3(0,-1,0);
   for(let i=0;i<n;i++){if(RICH.has(i))continue;const F=Fr(OUT[i],OUT[(i+1)%n]);if(F.L<15)continue;const nbx=Math.round((F.L-1.1)/3.1),bw=(F.L-1.1)/nbx;
    for(let k=1;k<nbx-1;k+=2){const u=0.55+(k+0.5)*bw,w=F.W(u,-1.9);rc.set(new THREE.Vector3(w[0],60,-w[1]),DN);const h=rc.intersectObject(rm)[0];if(!h||h.point.y<E+0.6||h.point.y>E+5)continue;
     dl.push({x:w[0],y:w[1],z:h.point.y-0.35,rot:rotOut(F.nx,F.ny)});}}
   const dg=(()=>{const P=[];const Ac=new Acc();const W=0.62,H=1.25,D=1.5;   // yerel: +z dışa
    const q=(a,b,c,d,cl,o)=>Ac.quad(a,b,c,d,cl,o);
    q([-W,0,0],[W,0,0],[W,H,0],[-W,H,0],0xd9d2c2,[0,0,1]);                          // ön (açık söve)
    q([-W+0.12,0.12,0.02],[W-0.12,0.12,0.02],[W-0.12,H-0.08,0.02],[-W+0.12,H-0.08,0.02],0x2a3036,[0,0,1]);   // cam
    for(const sx of [-1,1])q([sx*W,0,0],[sx*W,0,-D],[sx*W,H+0.35,-D],[sx*W,H,0],0x50555c,[sx,0,0]);
    for(const sx of [-1,1])q([0,H+0.45,0.08],[sx*(W+0.1),H-0.02,0.08],[sx*(W+0.1),H-0.02,-D],[0,H+0.45,-D],0x7f8a86,[sx*0.6,1,0]);  // üçgen çatıcık (bakır)
    Ac.tri([-W-0.1,H-0.02,0.08],[W+0.1,H-0.02,0.08],[0,H+0.45,0.08],TC.set(0xcfc6b2).clone(),TC.clone(),TC.clone());
    return Ac.build();})();
   inst(dg,MAT.stone,dl);}

  /* --- taç (kubbe tepesi) ve arma --- */
  {const ap=LANDMARKS.schloss.apex,Ag=new Acc(),gold=0xd9ad4c;const m=new THREE.Matrix4();const T=(g,x,y,z)=>g.translate(x,y,z);
   const cx=ap[0],cy=ap[1],cz=ap[2];
   Ag.geo(T(new THREE.CylinderGeometry(0.55,0.75,0.9,10),cx,cz+0.45,-cy),null,gold);                // kaide
   Ag.geo(T(new THREE.CylinderGeometry(1.05,0.95,0.55,14,1,true),cx,cz+1.2,-cy),null,gold);          // taç bandı
   for(let k=0;k<4;k++){const g=new THREE.TorusGeometry(0.95,0.09,5,10,Math.PI);g.applyMatrix4(m.makeRotationY(k*Math.PI/4));Ag.geo(T(g,cx,cz+1.45,-cy),null,gold);}
   Ag.geo(T(new THREE.SphereGeometry(0.3,10,8),cx,cz+2.62,-cy),null,gold);
   Ag.geo(T(new THREE.BoxGeometry(0.1,0.7,0.1),cx,cz+3.1,-cy),null,gold);Ag.geo(T(new THREE.BoxGeometry(0.45,0.1,0.1),cx,cz+3.2,-cy),null,gold);
   // arma: oval kalkan + üstünde taç (orta paviyon korkuluğunun önünde)
   const a=LANDMARKS.schloss.arms;if(a){const M2=new THREE.Matrix4().makeRotationY(a.rot).setPosition(a.x,a.z,-a.y);
    const As=new Acc();
    const sh=new THREE.CylinderGeometry(1.0,1.0,0.3,16);sh.rotateX(Math.PI/2);sh.scale(0.9,1.25,1);sh.translate(0,1.55,0);As.geo(sh,M2,0xe4dac4);       // kartuş (taş)
    const bx=new THREE.BoxGeometry(2.2,0.35,0.7);bx.translate(0,0.18,0);As.geo(bx,M2,0xd4c8ad);
    for(const sx of [-1,1]){const v=new THREE.CylinderGeometry(0.28,0.28,0.32,10);v.rotateX(Math.PI/2);v.translate(sx*0.85,0.65,0.02);As.geo(v,M2,0xd8ccb2);}  // alt volütler
    As.mesh(MAT.stone);
    const sh2=new THREE.TorusGeometry(0.82,0.05,4,20);sh2.scale(0.9,1.25,1);sh2.translate(0,1.55,0.17);Ag.geo(sh2,M2,gold);                       // altın çerçeve
    const sh3=new THREE.BoxGeometry(0.9,0.12,0.04);for(let k=0;k<3;k++){const g=sh3.clone();g.translate(-0.05*k,1.85-k*0.28,0.18);Ag.geo(g,M2,0x2b2622);}  // üç geyik boynuzu (siyah bant)
    const cr=new THREE.CylinderGeometry(0.42,0.34,0.38,10,1,true);cr.translate(0,2.95,0);Ag.geo(cr,M2,gold);
    const cs=new THREE.SphereGeometry(0.12,6,4);cs.translate(0,3.25,0);Ag.geo(cs,M2,gold);}
   Ag.mesh(MAT.gold);}
  collider(OUT,ZB,E+1.1);
 }

 /* ======================= 4) KUNSTMUSEUM (Kleiner Schloßplatz 1) =======================
  Cam küp (Hascher Jehle, 2005): dışta cam kabuk, içte Solnhofen kalkerinden (açık bej) taş küp.
  - Plan/yükseklik: LoD2 (29.2 × 29.2 m kare, taban 4.08, üst 30.29). Batı kenarında zemin (Kleiner Schlossplatz terası) ≈9.7, doğuda (Königstraße) ≈4.1.
  - Geri çekilmiş zemin kat: Königstraße kotundan 5.0 m, 1.6 m içeride (EMİN DEĞİL: yükseklik/derinlik tahmin).
  - İç küp cam kabuktan 2.6 m içeride (tahmin). Kat bantları 4.2 m arayla, düşey kayıtlar 1.5 m (tahmin; DOP20'de çatı ızgarası ≈ 4 m).
  - Yansıma: envMap yok; camda üstten aşağı gök→koyu degrade + %40 opaklık. */
 {const b=BLD['Kleiner Schloßplatz 1'];const Q=cw(b.fp[0].reduce((a,v,i,arr)=>{if(i%2===0)a.push([arr[i],arr[i+1]]);return a;},[]));
  // eşdoğrusal ara noktaları at → 4 köşe
  const K=[];for(let i=0;i<Q.length;i++){const a=Q[(i+Q.length-1)%Q.length],p=Q[i],c=Q[(i+1)%Q.length];const cr=(p[0]-a[0])*(c[1]-p[1])-(p[1]-a[1])*(c[0]-p[0]);if(Math.abs(cr)>2)K.push(p);}
  const z0=b.z,zT=b.z+26.21,zS=z0+5.0,inset=(pts,d)=>{const {Mt}=ringMiters(pts);return pts.map((p,i)=>[p[0]-Mt[i][0]*d,p[1]-Mt[i][1]*d]);};
  const CORE=inset(K,2.6),GF=inset(K,1.6);
  const A=new Acc();A.uv=true;const Gs=new Acc(),Fm=new Acc();
  const LIME=0xf1ebdc;
  // iç küp (kalker plakalar: doku 1.5 × 0.75 m)
  for(let i=0;i<4;i++){const F=Fr(CORE[i],CORE[(i+1)%4]);box(A,F,0,F.L,-0.5,0,z0-1,zT-0.4,LIME);}
  slab(A,CORE,zT-0.4,0xe6dfcf);
  const coreMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8,map:jointTex(3,1.5,2,2,'#f6f3ec','rgba(120,110,90,.55)',7)});
  // kabuğun alt yüzü (soffit) ve tepe bandı: açık gri
  {const F=[0,1,2,3].map(i=>Fr(K[i],K[(i+1)%4]));
   for(let i=0;i<4;i++){const Fi=F[i];
    Fm.quad(Fi.P(0,0,zS),Fi.P(Fi.L,0,zS),Fi.P(Fi.L-1.6,-1.6,zS),Fi.P(1.6,-1.6,zS),0xbfc3c4,[0,-1,0]);              // soffit
    box(Fm,Fi,0,Fi.L,-0.3,0.05,zS,zS+0.55,0xd9dcdc,{bottom:true});                                               // alt kuşak
    box(Fm,Fi,0,Fi.L,-0.3,0.05,zT-0.9,zT,0xd9dcdc,{});                                                           // tepe kuşağı
    // zemin kat vitrini (geri çekilmiş)
    const G=Fr(GF[i],GF[(i+1)%4]);
    Gs.quad(G.P(0,0,z0-0.5),G.P(G.L,0,z0-0.5),G.P(G.L,0,zS),G.P(0,0,zS),[0x2a3237,0x2a3237,0x55636c,0x55636c],G.O(0,1,0));
    for(let u=0;u<=G.L+0.01;u+=G.L/12)box(Fm,G,u-0.04,u+0.04,0,0.06,z0-0.5,zS,0x3f4447,{noTop:true});
    box(Fm,G,0,G.L,0,0.06,z0+2.9,z0+3.0,0x3f4447,{noSide:true});
    // köşe dikmeleri (kabuk taşıyıcısı, ince çelik)
    {const p=Fi.P(0.25,-0.25,0);box(Fm,Fi,0.05,0.4,-0.4,-0.05,z0-0.5,zS,0x8d9295);}
    // cam kabuk: kat bantları + düşey/yatay kayıtlar
    for(let z=zS+4.2;z<zT-1.5;z+=4.2)box(Fm,Fi,0,Fi.L,0,0.06,z-0.07,z+0.07,0xb4babc,{noSide:true,bottom:true});
    const nv=Math.round(Fi.L/1.5);for(let k=1;k<nv;k++){const u=k*Fi.L/nv;box(Fm,Fi,u-0.035,u+0.035,0,0.05,zS+0.55,zT-0.9,0x6c7478,{noTop:true});}
    for(let z=zS+0.55+1.05;z<zT-1;z+=1.05)Fm.quad(Fi.P(0,0.03,z-0.015),Fi.P(Fi.L,0.03,z-0.015),Fi.P(Fi.L,0.03,z+0.015),Fi.P(0,0.03,z+0.015),0x7b8387,Fi.O(0,1,0));
   }
   // kat döşemeleri (cam arkasında görünen ince plaklar)
   for(let z=zS+4.2;z<zT-1.5;z+=4.2){for(let i=0;i<4;i++){const Fi=F[i];Fm.quad(Fi.P(0,-0.05,z-0.2),Fi.P(Fi.L,-0.05,z-0.2),Fi.P(Fi.L-2.6,-2.6,z-0.2),Fi.P(2.6,-2.6,z-0.2),0x9aa0a2,[0,-1,0]);
}}}
  // gece: iç taş küp içeriden sıcak aydınlık (Eren'in gece fotoğrafı e2f6abf8 — sarımsı-beyaz, derzler görünür)
  coreMat.emissiveMap=coreMat.map;coreMat.emissive=new THREE.Color(0);if(typeof NIGHT!=='undefined')NIGHT.emissiveAtNight(coreMat,0xffb868,0.42,'night');
  A.mesh(coreMat);Fm.mesh(MAT.stone);Gs.mesh(MAT.glass,false,true);
  // cam kabuk (şeffaf): degrade = gök yansıması (üst açık mavi-gri, alt koyu)
  {const C=new Acc(),top=new THREE.Color(0xa9bfce),mid=new THREE.Color(0x7c93a3),bot=new THREE.Color(0x40505a);
   for(let i=0;i<4;i++){const F=Fr(K[i],K[(i+1)%4]);const zm=(zS+zT)/2;
    C.quad(F.P(0,0,zS+0.55),F.P(F.L,0,zS+0.55),F.P(F.L,0,zm),F.P(0,0,zm),[bot,bot,mid,mid],F.O(0,1,0));
    C.quad(F.P(0,0,zm),F.P(F.L,0,zm),F.P(F.L,0,zT-0.9),F.P(0,0,zT-0.9),[mid,mid,top,top],F.O(0,1,0));}
   slab(C,K,zT+0.01,0x9db3c0);
   const m=C.mesh(new THREE.MeshStandardMaterial({vertexColors:true,transparent:true,opacity:.26,roughness:.08,metalness:.1,depthWrite:false}),false,false);m.renderOrder=5;}
  collider(K,z0-1,zT);
 }

 /* ======================= 5) KUNSTGEBÄUDE (Schloßplatz 2) =======================
  Theodor Fischer, 1912–13. Kubbe tepesinde altın geyik (Württemberg arması geyiği).
  - LoD2: 12 köşeli alt kasnak (r≈11.3 m, 6.8→12.7), basık alt kubbe (→18.4), üst kasnak (r≈7.2, 16.5→25.0), üst kubbe (→29.0). Bunlar korunup yeniden boyandı.
  - Meydana (batı-kuzeybatı) bakan kenarda payeli giriş revakı (Pfeilerhalle): paye aralığı ~3.6 m, derinlik 4.5 m — EMİN DEĞİL (fotoğraf yok).
  - Malzeme: açık kumtaşı/kireçtaşı (renk tahmini), kubbeler bakır pası (DOP20'de yeşilimsi), güneybatı kanadı kırmızı kiremit (DOP20). */
 {const b=BLD['Schloßplatz 2'];
  const R=cw([[-37.56,149.37],[-10.69,207.38],[30.27,188.33],[3.22,130.55]]);
  // revak kenarı: meydana bakan (dış normali en çok batıya bakan) kenar
  let fi=0,best=-1e9;for(let i=0;i<4;i++){const F=Fr(R[i],R[(i+1)%4]);const sc=F.nx*-0.69+F.ny*-0.72;if(sc>best){best=sc;fi=i;}}   // Schlossplatz'a bakan kenar
  const FH=Fr(R[fi],R[(fi+1)%4]);
  const A=new Acc();A.uv=true;const Rf=new Acc(),Gl=new Acc();
  const SAND=0xd8c7a6,SAND_D=0xbfae8c,COPPER=new THREE.Color(0x6fa08e),COPPER2=new THREE.Color(0x5f8f7f),TILE=new THREE.Color(0xa65a3f),FLAT=new THREE.Color(0x8f8d86),METAL=new THREE.Color(0x9ea7a6);
  const DC=[0.9,178.2];
  const onEdge=(cx,cy)=>{for(let i=0;i<4;i++){const F=Fr(R[i],R[(i+1)%4]);const dx=cx-F.a[0],dy=cy-F.a[1],u=dx*F.tx+dy*F.ty,d=dx*F.nx+dy*F.ny;if(u>-0.5&&u<F.L+0.5&&Math.abs(d)<0.6)return i;}return -1;};
  const tri3=(f,zo,cfn,acc)=>{const pts=[];for(let k=0;k<f.length;k+=3)pts.push(new THREE.Vector3(f[k],f[k+1],f[k+2]+zo));const {tris}=triangulate(pts);let cx=0,cy=0,zmn=1e9,zmx=-1e9;for(const p of pts){cx+=p.x/pts.length;cy+=p.y/pts.length;zmn=Math.min(zmn,p.z);zmx=Math.max(zmx,p.z);}
   const c=cfn(cx,cy,zmn-zo,zmx-zo);if(!c)return;for(const t of tris){const v=t.map(i=>[pts[i].x,pts[i].z,-pts[i].y]);acc.quad(v[0],v[1],v[2],v[2],c);}};
  // çatılar
  for(const f of b.r)tri3(f,b.z,(cx,cy,zmn,zmx)=>{const r=Math.hypot(cx-DC[0],cy-DC[1]);if(r<12&&zmn>=12.5)return (zmx>24?COPPER:COPPER2).clone().multiplyScalar(0.95+0.1*jit(cx*3+cy));
   const dSW=(()=>{const F=FH;return Math.abs((cx-F.a[0])*F.nx+(cy-F.a[1])*F.ny);})();
   if(zmx-zmn<0.2)return FLAT;return zmx<14.5&&dSW<12?TILE:METAL;},Rf);
  // duvarlar: revak kenarındakiler hariç kumtaşı; kubbe kasnakları da
  const wallTops=[];
  for(const f of b.w){let cx=0,cy=0,np=f.length/3;for(let k=0;k<f.length;k+=3){cx+=f[k]/np;cy+=f[k+1]/np;}const e=onEdge(cx,cy);if(e===fi)continue;
   tri3(f,b.z,()=>new THREE.Color(SAND),A);if(e>=0){let mn=1e9,mx=-1e9,pp=[];for(let k=0;k<f.length;k+=3){mn=Math.min(mn,f[k+2]);if(f[k+2]>mx-0.01){}mx=Math.max(mx,f[k+2]);pp.push([f[k],f[k+1]]);}
    if(mn<0.5)wallTops.push({e,pp,top:b.z+mx});}}
  // dış duvar üst silmesi + kaide
  for(const w of wallTops){let a=w.pp[0],c=w.pp[0],dm=0;for(const p of w.pp)for(const q of w.pp){const d=Math.hypot(p[0]-q[0],p[1]-q[1]);if(d>dm){dm=d;a=p;c=q;}}
   if(dm<1)continue;const Fx=Fr(R[w.e],R[(w.e+1)%4]);const ua=(a[0]-Fx.a[0])*Fx.tx+(a[1]-Fx.a[1])*Fx.ty,ub=(c[0]-Fx.a[0])*Fx.tx+(c[1]-Fx.a[1])*Fx.ty;const u0=Math.min(ua,ub),u1=Math.max(ua,ub);
   box(A,Fx,u0,u1,0,0.35,w.top-0.55,w.top,SAND_D,{bottom:true});box(A,Fx,u0,u1,0,0.15,w.top-1.0,w.top-0.55,SAND);
   let gmin=1e9;for(let u=u0;u<=u1;u+=2){const p=Fx.W(u,0.5);gmin=Math.min(gmin,hAt(p[0],p[1]));}box(A,Fx,u0,u1,0,0.15,gmin-0.6,gmin+0.6,SAND_D);}
  // kubbe kasnağı pencereleri (alt: 12 yüzde yüksek kemersiz pencere; üst: dar yarıklar)
  for(const [r,za,zb,w] of [[11.1,b.z+8.2,b.z+11.6,2.2],[7.0,b.z+18.0,b.z+23.6,1.2]]){for(let k=0;k<12;k++){const a0=k/12*Math.PI*2+Math.PI/12,a1=(k+1)/12*Math.PI*2+Math.PI/12;
    const p0=[DC[0]+Math.cos(a0)*r,DC[1]+Math.sin(a0)*r],p1=[DC[0]+Math.cos(a1)*r,DC[1]+Math.sin(a1)*r];const F=Fr(p1,p0);const uc=F.L/2;
    Gl.quad(F.P(uc-w/2,0.12,za),F.P(uc+w/2,0.12,za),F.P(uc+w/2,0.12,zb),F.P(uc-w/2,0.12,zb),[0x1e2428,0x1e2428,0x4e5c66,0x4e5c66],F.O(0,1,0));
    box(A,F,uc-w/2-0.25,uc+w/2+0.25,0,0.2,zb,zb+0.35,SAND_D,{bottom:true});}}
  // revak (Pfeilerhalle)
  {const F=FH,Lh=F.L,Dh=4.5;const tl=wallTops.filter(w=>w.e===fi).map(w=>w.top);let zt=b.z+9.8;
   {const t2=[];for(const f of b.w){let cx=0,cy=0,mn=1e9,mx=-1e9,np=f.length/3;for(let k=0;k<f.length;k+=3){cx+=f[k]/np;cy+=f[k+1]/np;mn=Math.min(mn,f[k+2]);mx=Math.max(mx,f[k+2]);}if(mn<0.5&&onEdge(cx,cy)===fi)t2.push(mx);}if(t2.length){t2.sort((x,y)=>x-y);zt=b.z+t2[t2.length>>1];}}
   const zc=zt-1.7;
   let gm=1e9;for(let u=0;u<=Lh;u+=2){const p=F.W(u,1);gm=Math.min(gm,hAt(p[0],p[1]));}const gz=gm;
   const piers=[];const n=Math.round((Lh-5)/3.6);for(let k=0;k<=n;k++)piers.push(2.5+k*(Lh-5)/n);
   box(A,F,0,2.5,-Dh,0,gz-0.8,zt,SAND,{back:true});box(A,F,Lh-2.5,Lh,-Dh,0,gz-0.8,zt,SAND,{back:true});            // uç payeler
   for(const u of piers.slice(1,-1)){box(A,F,u-0.5,u+0.5,-1.1,0,gz,zc,SAND,{back:true});box(A,F,u-0.55,u+0.55,-1.0,0.08,gz-0.5,gz+0.45,SAND_D);box(A,F,u-0.55,u+0.55,-1.0,0.08,zc-0.35,zc,SAND_D,{noTop:true});}
   box(A,F,0,Lh,-Dh,0.1,zc,zt,SAND,{bottom:true});box(A,F,-0.1,Lh+0.1,0,0.4,zt-0.5,zt,SAND_D,{bottom:true});       // saçaklık
   A.quad(F.P(2.5,-Dh,zc-0.01),F.P(Lh-2.5,-Dh,zc-0.01),F.P(Lh-2.5,0,zc-0.01),F.P(2.5,0,zc-0.01),0x8a7f6c,[0,-1,0]);   // tavan
   A.quad(F.P(2.5,-Dh,gz-0.6),F.P(Lh-2.5,-Dh,gz-0.6),F.P(Lh-2.5,-Dh,zc),F.P(2.5,-Dh,zc),0x8f846f,F.O(0,1,0));       // arka duvar (gölgede)
   A.quad(F.P(2.5,-Dh,gz+0.02),F.P(Lh-2.5,-Dh,gz+0.02),F.P(Lh-2.5,0,gz+0.02),F.P(2.5,0,gz+0.02),0xb3ab9c,[0,1,0]);    // döşeme
   for(let k=0;k<piers.length-1;k++){const uc=(piers[k]+piers[k+1])/2;if(k%3===1){Gl.quad(F.P(uc-1.1,-Dh+0.02,gz),F.P(uc+1.1,-Dh+0.02,gz),F.P(uc+1.1,-Dh+0.02,gz+3.6),F.P(uc-1.1,-Dh+0.02,gz+3.6),[0x2c2620,0x2c2620,0x4a4038,0x4a4038],F.O(0,1,0));}
    else Gl.quad(F.P(uc-0.8,-Dh+0.02,gz+1.2),F.P(uc+0.8,-Dh+0.02,gz+1.2),F.P(uc+0.8,-Dh+0.02,gz+4.6),F.P(uc-0.8,-Dh+0.02,gz+4.6),[0x20272b,0x20272b,0x4d5a62,0x4d5a62],F.O(0,1,0));}
   // "KUNSTGEBÄUDE" yazı bandı yerine koyu şerit (yazının gerçek yeri bilinmiyor → yalnız sade friz)
  }
  A.mesh(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.85,side:THREE.DoubleSide,map:jointTex(2.4,1.2,3,2,'#f7f3ea','rgba(110,95,70,.5)',3)}));   // iki yüz: LoD2 duvar sarımı karışık
  Rf.mesh(MAT.roof);Gl.mesh(MAT.glass,false,true);
  // altın geyik (üst kubbe tepesinde): gövde, boyun, baş, bacaklar, boynuzlar — kaba siluet
  {let ap=[DC[0],DC[1],-1e9];for(const f of b.r)for(let k=0;k<f.length;k+=3)if(f[k+2]+b.z>ap[2])ap=[f[k],f[k+1],f[k+2]+b.z];
   const Ag=new Acc(),m=new THREE.Matrix4(),G=0xd9ad4c;const base=new THREE.Matrix4().makeRotationY(rotOut(FH.nx,FH.ny)+Math.PI/2).setPosition(ap[0],ap[2],-ap[1]);
   const add=(g,M2)=>{if(M2)g.applyMatrix4(M2);Ag.geo(g,base,G);};
   add(new THREE.CylinderGeometry(0.25,0.45,1.2,8).translate(0,0.6,0));                                                     // kaide/küre altlığı
   add(new THREE.SphereGeometry(0.45,10,6).translate(0,1.3,0));
   const body=new THREE.SphereGeometry(0.5,10,8);body.scale(1.6,0.85,0.7);body.translate(0,2.75,0);add(body);
   for(const [x,z] of [[-0.55,-0.2],[-0.55,0.2],[0.6,-0.2],[0.6,0.2]])add(new THREE.CylinderGeometry(0.06,0.09,1.1,5).translate(x,1.95,z));
   add(new THREE.CylinderGeometry(0.16,0.26,0.9,7).applyMatrix4(m.makeRotationZ(-0.7)).translate(0.95,3.25,0));                 // boyun
   const hd=new THREE.SphereGeometry(0.22,8,6);hd.scale(1.5,0.9,0.9);hd.translate(1.35,3.65,0);add(hd);
   for(const sz of [-1,1]){const an=new THREE.CylinderGeometry(0.035,0.05,1.0,4);an.translate(0,0.5,0);an.applyMatrix4(m.makeRotationX(sz*0.45));an.translate(1.25,3.8,sz*0.1);add(an);
    for(let k=0;k<3;k++){const t=new THREE.CylinderGeometry(0.025,0.035,0.4,4);t.translate(0,0.2,0);t.applyMatrix4(m.makeRotationZ(0.7));t.applyMatrix4(m.makeRotationX(sz*0.5));t.translate(1.25,4.0+k*0.25,sz*(0.25+k*0.12));add(t);}}
   add(new THREE.ConeGeometry(0.1,0.3,5).applyMatrix4(m.makeRotationZ(1.2)).translate(-0.85,2.95,0));                          // kuyruk
   Ag.mesh(MAT.gold);}
  collider(R,b.z-1,b.z+9);
 }
}

/* ======================= PLANIETUNNEL doğu ağzı (B27, Neues Schloss güney kanadı ile Altes Schloss arası) =======================
 ÖLÇÜ KAYNAKLARI
 - Konum/yön: DOP20. Ağız çizgisi ≈ (−47,−46.5)…(−55,−61); kuzey istinat duvarı (−47,−46.5)→(5,−68) → eksen −22.5°.
 - Rampa derinliği/boyu: DGM1. Ağızda yol ≈ −4.3 (Schlossplatz=0), u≈88 m'de yüzeye çıkıyor. Duvarlar arası ≈16.3 m.
 - GÖRÜNÜŞ: Eren'in Apple Look Around fotoğrafları (Friedrichstraße, batıya bakış, 4 kare):
   tek beton portal kirişi + üstünde düz budanmış çit ve ince korkuluk; iki ağız arasında refüj ucundan portala yükselen eğimli kanat duvar;
   ana yön tabelası (S-West/Kultur-+Kongresszentrum/Liederhalle ↰ | Heilbronn [A] / Ludwigsburg [27] ↑) kirişte, bizim ağzın üstünde;
   refüj çimli + bordürlü, üstünde çift kollu sokak lambaları ve otopark yönlendirme tabelası (P City-Ring (West));
   refüj ucunda ve sağ ağız yanında trafik ışığı + "bei Rot Tunnel gesperrt"; yerde "B27", şerit değiştirme ve düz oklar;
   şerit ayırıcı kesik, ağıza yakın ve içeride çift düz çizgi; istinat duvarları açık gri-bej plak kaplama + üstte niş sırası + sarmaşık;
   kuzey duvar dibinde çalı şeridi; tünel içinde iki sıra sarımsı lamba. Asfalt açık gri.
 - Ölçüler fotoğraftan oranla tahmin (EMİN DEĞİL, ±%20): tabela 6.0×1.75 m, kanat duvar boyu 5.5 m, refüj 2.3 m, plak 0.625×1.0 m,
   niş 1.0×0.55 m, lamba direği 10 m, otopark tabelası 1.45×1.8 m (alt kenar 2.4 m), şerit çizgisi 0.12 m, kesik 3 m / 6 m.
 - EMİN DEĞİL: tünel içi tavan yüksekliği (4.8 m), çatalın yeri (ağızdan 80 m varsayım; fotoğraflarda görünmüyor), iç tabela yeri,
   ağız yüzünün eğikliği (burada dik), sol (çıkış) ağzının şerit işaretleri.
 Teknik: arazi mesh'i rampa/ağız çevresinde görüntü için aşağı indirilir (hAt değişmez), üstüne zemin malzemesiyle kapak şeritleri.
 Dokular canvas ile prosedürel (≈4.6 MB GPU, mipmap dahil). Tekrar: makro gürültü (iki ölçek, dünya koordinatı) + panel başına ton. */
const PLANIE_TUNNEL={ox:-50,oy:-53.5,ang:-22.5*Math.PI/180,dS:-8.3,dN:8.0,uEnd:86,uFork:-80};
{
 const {jit}=LANDMARKS.lib;const T=PLANIE_TUNNEL;
 const tx=Math.cos(T.ang),ty=Math.sin(T.ang),nx=-ty,ny=tx;
 const W=(u,d)=>[T.ox+tx*u+nx*d,T.oy+ty*u+ny*d];
 const P=(u,d,z)=>{const w=W(u,d);return [w[0],z,-w[1]];};
 const F={P,W,O:(du,dd,dz)=>[tx*du+nx*dd,dz,-(ty*du+ny*dd)]};
 const hUD=(u,d)=>{const w=W(u,d);return hAt(w[0],w[1]);};
 // yüzey (duvar üstü) kotu ve yol profili
 const rimN=u=>hUD(u,12),rimS=u=>hUD(u,-12);
 const raw=u=>{const v=[-6,-3,0,3,6].map(d=>hUD(u,d)).sort((a,b)=>a-b);return v[2];};
 const ZR=[];for(let u=0;u<=T.uEnd+4;u++){let s=0,n=0;for(let k=-3;k<=3;k++){const uu=Math.max(0,u+k);s+=raw(uu);n++;}ZR.push(s/n);}
 for(let i=1;i<ZR.length;i++)ZR[i]=Math.max(ZR[i],ZR[i-1]);                       // doğuya doğru monoton yükselen
 const zr=u=>{if(u<=0)return ZR[0]+0.03*u;const i=Math.min(ZR.length-2,Math.floor(u)),f=u-i;return ZR[i]*(1-f)+ZR[i+1]*f;};
 const rim=(u,d)=>{const a=rimS(u),b=rimN(u);return a+(b-a)*(d-T.dS)/(T.dN-T.dS);};
 T.roadZ=zr;
 const CH=4.8,UT=-150,MID0=-0.95,MID1=0.65;
 // refüj ve şerit çizgileri (d): kuzey = bizim yön (batıya/içeri), güney = çıkış
 const RF0=-1.3,RF1=1.0,LN_N=[1.2,4.1,7.0],LN_S=[-1.5,-4.4,-7.3],CB_N=7.2,CB_S=-7.5,LW=5.5;
 // OYNANIŞ İÇİN: rampa/tünel yolu yüzey kotu (yerel m). Rampa+tünel bandı dışında null. u<−60 (tünelin derini) dahil edilmez.
 // Refüj ve duvar dibindeki kaldırım şeritleri +13 cm (bordür). collision/main groundH bunu hAt yerine kullanabilir.
 T.surfaceH=(x,y)=>{const rx=x-T.ox,ry=y-T.oy,u=rx*tx+ry*ty,d=rx*nx+ry*ny;if(u<-60||u>T.uEnd||d<T.dS||d>T.dN)return null;
  const z=zr(Math.min(u,T.uEnd));return z+((u>LW&&d>RF0&&d<RF1)||d>CB_N||d<CB_S?0.13:0);};
 const zc=zr(0)+CH,ztop=zc+0.5;   // fotoğraf: ince kiriş (≈0.5 m), üstünde ≈1.3 m çit
 let seed=20261206;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647,R=(a,b)=>a+(b-a)*rnd();

 /* ---------------- prosedürel dokular ---------------- */
 const ANI=Math.min(8,maxAniso);
 const mkCv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
 const toTex=(c,ws,wt,srgb=true)=>{const t=new THREE.CanvasTexture(c);t.wrapS=ws?THREE.RepeatWrapping:THREE.ClampToEdgeWrapping;t.wrapT=wt?THREE.RepeatWrapping:THREE.ClampToEdgeWrapping;
  t.anisotropy=ANI;if(srgb)t.encoding=THREE.sRGBEncoding;return t;};
 // yumuşak leke (metre koordinatında; ww/wh>0 ise o eksende sarmalı kopya)
 const soft=(x,X,Y,r,rgb,a,ww,wh)=>{for(const ox of ww?[-ww,0,ww]:[0])for(const oy of wh?[-wh,0,wh]:[0]){const cx=X+ox,cy=Y+oy;
  const g=x.createRadialGradient(cx,cy,0,cx,cy,r);g.addColorStop(0,`rgba(${rgb},${a})`);g.addColorStop(1,`rgba(${rgb},0)`);x.fillStyle=g;x.fillRect(cx-r,cy-r,2*r,2*r);}};
 // piksel gürültüsü: agrega taneleri (açık) ve gözenekler (koyu)
 const grain=(x,w,h,amp,stone,pit)=>{const id=x.getImageData(0,0,w,h),d=id.data;for(let i=0;i<d.length;i+=4){let v=(rnd()-0.5)*amp;const r=rnd();
  if(r<stone)v+=R(16,50);else if(r<stone+pit)v-=R(14,38);d[i]+=v;d[i+1]+=v;d[i+2]+=v*0.96;}x.putImageData(id,0,0);};
 const wobble=(x,pts,lw,col)=>{x.strokeStyle=col;x.lineWidth=lw;x.lineJoin='round';x.beginPath();x.moveTo(pts[0][0],pts[0][1]);for(const p of pts)x.lineTo(p[0],p[1]);x.stroke();};
 const walk=(x0,y0,dx,dy,n,jt)=>{const o=[[x0,y0]];let X=x0,Y=y0;for(let i=0;i<n;i++){X+=dx+R(-jt,jt);Y+=dy+R(-jt,jt);o.push([X,Y]);}return o;};
 const SFONT='"Bahnschrift SemiBold",Bahnschrift,"DIN 1451 Mittelschrift","DIN Alternate","Roboto Condensed","Arial Narrow","Liberation Sans Narrow",Arial,sans-serif';

 // ASFALT: bir taşıt yolu yarısı (8.15 m enine × 18 m boyuna). x = dış kenar(0)…eksen(8.15), y = yol boyu (sarmalı). Çizgiler ayrı (boya şeritleri).
 const AW=8.15,AL=18;
 const asphTex=(()=>{const c=mkCv(512,256),x=c.getContext('2d');x.setTransform(512/AW,0,0,256/AL,0,0);
  x.fillStyle='#6d6d6a';x.fillRect(0,0,AW,AL);
  for(let i=0;i<300;i++)soft(x,R(0,AW),R(0,AL),R(0.3,2.4),rnd()<0.5?'62,62,62':'150,149,144',R(0.04,0.1),0,AL);
  // tekerlek izleri: şerit ortaları 2.45 / 5.35 m (dış kenardan); izler ±0.85 m açık, ortada koyu damla bandı
  for(const lc of [2.45,5.35]){for(const o of [-0.85,0.85]){const g=x.createLinearGradient(lc+o-0.45,0,lc+o+0.45,0);g.addColorStop(0,'rgba(170,170,165,0)');g.addColorStop(0.5,'rgba(170,170,165,0.14)');g.addColorStop(1,'rgba(170,170,165,0)');x.fillStyle=g;x.fillRect(lc+o-0.45,0,0.9,AL);}
   const g=x.createLinearGradient(lc-0.4,0,lc+0.4,0);g.addColorStop(0,'rgba(40,40,36,0)');g.addColorStop(0.5,'rgba(40,40,36,0.15)');g.addColorStop(1,'rgba(40,40,36,0)');x.fillStyle=g;x.fillRect(lc-0.4,0,0.8,AL);
   for(let k=0;k<35;k++)soft(x,lc+R(-0.28,0.28),R(0,AL),R(0.04,0.2),'30,29,26',R(0.1,0.25),0,AL);}
  // bordür dibinde ve refüj kenarında toz/kir
  {let g=x.createLinearGradient(0.7,0,1.6,0);g.addColorStop(0,'rgba(105,96,80,0.45)');g.addColorStop(1,'rgba(105,96,80,0)');x.fillStyle=g;x.fillRect(0,0,1.6,AL);
   g=x.createLinearGradient(7.05,0,6.3,0);g.addColorStop(0,'rgba(105,96,80,0.38)');g.addColorStop(1,'rgba(105,96,80,0)');x.fillStyle=g;x.fillRect(6.3,0,AW-6.3,AL);
   for(let k=0;k<60;k++)soft(x,rnd()<0.6?R(0.7,1.3):R(6.5,7.1),R(0,AL),R(0.05,0.3),rnd()<0.7?'110,100,82':'60,58,52',R(0.12,0.3),0,AL);}
  for(let k=0;k<2;k++){const w=R(0.6,1.4),l=R(0.8,2.2),px=R(1.2,AW-w-1.3),py=R(0,AL);
   for(const oy of [-AL,0,AL]){x.fillStyle='rgba(88,88,86,0.45)';x.fillRect(px,py+oy,w,l);x.strokeStyle='rgba(30,30,30,0.45)';x.lineWidth=0.03;x.strokeRect(px,py+oy,w,l);}}
  for(const oy of [-AL,0,AL]){x.save();x.translate(0,oy);
   wobble(x,walk(3.75,R(0,6),R(-0.01,0.01),0.3,40,0.05),0.035,'rgba(25,25,25,0.7)');
   for(let k=0;k<3;k++){const y=R(0,AL);wobble(x,walk(R(1,2),y,0.28,R(-0.02,0.02),20,0.06),0.03,'rgba(25,25,25,0.6)');}
   for(let k=0;k<16;k++)wobble(x,walk(R(0,AW),R(0,AL),R(-0.1,0.1),R(-0.1,0.1),8,0.09),0.012,'rgba(35,35,35,0.5)');
   x.restore();}
  for(let k=0;k<60;k++)soft(x,R(0,AW),R(0,AL),R(0.5,2),'140,132,116',R(0.03,0.07),0,AL);
  grain(x,512,256,30,0.02,0.02);
  return toTex(c,false,true);})();

 // BETON (istinat duvarı): 2.5 m × 6 m, y=0 duvar tepesi (akıntılar oradan başlar)
 const CW=2.5,CV=6;
 const concTex=(()=>{const c=mkCv(256,512),x=c.getContext('2d');x.setTransform(256/CW,0,0,512/CV,0,0);
  x.fillStyle='#bcb9b1';x.fillRect(0,0,CW,CV);
  for(const [y0,y1] of [[0,2.5],[2.5,5],[5,6]]){x.fillStyle=`rgba(${rnd()<0.5?'88,86,80':'210,208,200'},${R(0.03,0.08)})`;x.fillRect(0,y0,CW,y1-y0);}
  for(let i=0;i<260;i++)soft(x,R(0,CW),R(0,CV),R(0.08,0.7),rnd()<0.5?'82,80,74':'208,206,198',R(0.03,0.1),CW,0);
  // kalıp yağı/beton dökme izleri: hafif yatay bulut bantları
  for(let i=0;i<10;i++){const y=R(0,CV),g=x.createLinearGradient(0,y-0.15,0,y+0.15);g.addColorStop(0,'rgba(90,88,80,0)');g.addColorStop(0.5,`rgba(90,88,80,${R(0.03,0.07)})`);g.addColorStop(1,'rgba(90,88,80,0)');x.fillStyle=g;x.fillRect(0,y-0.15,CW,0.3);}
  // dikey yağmur/kir akıntıları (tepeden), kireç (açık) ve pas (kahve) izleri
  for(let i=0;i<140;i++){const X=R(0,CW),y0=rnd()<0.75?0:R(0,3),len=R(0.3,rnd()<0.35?5.6:2.0),w=R(0.008,0.05),a=R(0.05,0.2),r=rnd(),col=r<0.78?'58,56,50':(r<0.92?'228,227,218':'120,94,64');
   for(const ox of [-CW,0,CW]){const g=x.createLinearGradient(0,y0,0,y0+len);g.addColorStop(0,`rgba(${col},${a})`);g.addColorStop(1,`rgba(${col},0)`);x.fillStyle=g;
    x.beginPath();x.moveTo(X+ox-w,y0);x.lineTo(X+ox+w,y0);x.lineTo(X+ox+w*0.35+R(-0.02,0.02),y0+len);x.lineTo(X+ox-w*0.35,y0+len);x.fill();}}
  // kalıp bağlantı delikleri (ankraj) + altında pas izi
  for(const X of [0.42,1.25,2.08])for(let Y=0.55;Y<CV;Y+=0.85){const g=x.createLinearGradient(0,Y,0,Y+R(0.2,0.7));g.addColorStop(0,'rgba(110,86,60,0.18)');g.addColorStop(1,'rgba(110,86,60,0)');x.fillStyle=g;x.fillRect(X-0.012,Y,0.024,0.7);
   x.fillStyle='rgba(150,148,142,1)';x.beginPath();x.arc(X,Y,0.024,0,7);x.fill();x.fillStyle='rgba(52,50,46,0.95)';x.beginPath();x.arc(X,Y,0.013,0,7);x.fill();}
  // panel derzleri: dikey (kenarda) ve yatay (2.5 m'de); derzin yanında ince açık sırt
  x.fillStyle='rgba(60,58,52,0.75)';x.fillRect(0,0,0.014,CV);x.fillRect(CW-0.006,0,0.006,CV);x.fillStyle='rgba(225,224,216,0.35)';x.fillRect(0.014,0,0.01,CV);
  for(const Y of [2.5,5.0]){x.fillStyle='rgba(60,58,52,0.6)';x.fillRect(0,Y,CW,0.012);x.fillStyle='rgba(225,224,216,0.3)';x.fillRect(0,Y+0.012,CW,0.008);}
  grain(x,256,512,20,0.004,0.035);
  return toTex(c,true,false);})();

 // TÜNEL DUVAR PANELİ (alt 3.5 m, açık renk boya/panel): 2.5 m × 3.5 m, alt kenar = yol
 const panelTex=(()=>{const c=mkCv(128,128),x=c.getContext('2d');x.setTransform(128/2.5,0,0,128/3.5,0,0);
  x.fillStyle='#cfc8b0';x.fillRect(0,0,2.5,3.5);
  for(let i=0;i<60;i++)soft(x,R(0,2.5),R(0,3.5),R(0.1,0.6),rnd()<0.6?'120,118,110':'240,240,236',R(0.03,0.08),2.5,0);
  const g=x.createLinearGradient(0,1.9,0,3.5);g.addColorStop(0,'rgba(70,66,58,0)');g.addColorStop(0.7,'rgba(70,66,58,0.35)');g.addColorStop(1,'rgba(52,50,44,0.65)');x.fillStyle=g;x.fillRect(0,1.9,2.5,1.6);
  for(let i=0;i<30;i++){const X=R(0,2.5),l=R(0.2,1.2);const gg=x.createLinearGradient(0,3.5-l,0,3.5);gg.addColorStop(0,'rgba(60,56,50,0)');gg.addColorStop(1,'rgba(60,56,50,0.3)');x.fillStyle=gg;x.fillRect(X,3.5-l,R(0.02,0.08),l);}
  x.fillStyle='rgba(70,70,66,0.8)';x.fillRect(0,0,0.025,3.5);x.fillRect(0,1.75,2.5,0.02);
  grain(x,128,128,10,0.002,0.01);
  return toTex(c,true,false);})();

 // makro gürültü (tekrarı kırmak için, dünya koordinatında iki ölçekte örneklenir; doğrusal değer)
 const macroTex=(()=>{const c=mkCv(128,128),x=c.getContext('2d');x.fillStyle='#808080';x.fillRect(0,0,128,128);
  for(let i=0;i<220;i++)soft(x,R(0,128),R(0,128),R(4,26),rnd()<0.5?'20,20,20':'235,235,235',R(0.06,0.16),128,128);
  const t=toTex(c,true,true,false);t.anisotropy=1;return t;})();

 // ÇIKARTMA ATLASI 512×256: sarmaşık, rögar, ızgara, yama, yağ lekesi, grafiti silme boyası, grafiti gölgesi, bitüm derz
 const CELL={ivy:[0,0,64,256],man:[64,0,128,128],grate:[64,128,128,128],patch:[192,0,128,128],stain:[192,128,128,128],buff:[320,0,128,128],ghost:[320,128,128,128],seal:[448,0,64,256]};
 const atlasTex=(()=>{const c=mkCv(512,256),x=c.getContext('2d');x.clearRect(0,0,512,256);
  // sarmaşık (kış: çıplak kahverengi dallar, yer yer yeşil yaprak) — 1.5 m × 4 m
  {const br=(X,Y,a,len,w,dep)=>{if(dep>6||len<4)return;const X2=X+Math.sin(a)*len,Y2=Y-Math.cos(a)*len;x.strokeStyle=`rgba(${R(70,95)|0},${R(55,70)|0},${R(40,50)|0},${R(0.65,0.9)})`;x.lineWidth=w;x.lineCap='round';
    x.beginPath();x.moveTo(X,Y);x.quadraticCurveTo((X+X2)/2+R(-4,4),(Y+Y2)/2,X2,Y2);x.stroke();if(rnd()<0.35){x.fillStyle=`rgba(${R(50,80)|0},${R(95,120)|0},${R(35,50)|0},0.8)`;x.beginPath();x.arc(X2,Y2,R(1.5,3.5),0,7);x.fill();}
    const n=rnd()<0.6?2:1;for(let k=0;k<n;k++)br(X2,Y2,a+R(-0.7,0.7),len*R(0.6,0.85),Math.max(0.6,w*0.7),dep+1);};
   for(let k=0;k<4;k++)br(R(10,54),256,R(-0.25,0.25),R(40,70),R(2,3.5),0);}
  // rögar kapağı (dökme demir, Ø ~0.65 m; hücre 0.8 m)
  {const cx=128,cy=64;x.fillStyle='rgba(34,34,34,0.3)';x.beginPath();x.arc(cx,cy,60,0,7);x.fill();
   x.fillStyle='#56534e';x.beginPath();x.arc(cx,cy,54,0,7);x.fill();x.fillStyle='#45423e';x.beginPath();x.arc(cx,cy,48,0,7);x.fill();
   x.strokeStyle='rgba(30,28,26,0.8)';x.lineWidth=2;x.beginPath();x.arc(cx,cy,48,0,7);x.stroke();
   for(let gx=-44;gx<=44;gx+=8)for(let gy=-44;gy<=44;gy+=8)if(gx*gx+gy*gy<42*42){x.fillStyle=(gx+gy)%16?'#5d5a54':'#38352f';x.fillRect(cx+gx-2.5,cy+gy-2.5,5,5);}
   for(let r=14;r<48;r+=12){x.strokeStyle='rgba(95,92,86,0.6)';x.lineWidth=1.5;x.beginPath();x.arc(cx,cy,r,0,7);x.stroke();}
   for(let k=0;k<10;k++)soft(x,cx+R(-35,35),cy+R(-35,35),R(4,14),'120,76,40',R(0.15,0.35));
   soft(x,cx,cy,40,'150,150,145',0.12);}
  // yağmur ızgarası (Straßenablauf 0.5×0.5; hücre 0.6 m)
  {const ox=64+12,oy=128+12;x.fillStyle='rgba(32,30,28,0.55)';x.fillRect(ox-6,oy-6,116,116);x.fillStyle='#57544f';x.fillRect(ox,oy,104,104);x.fillStyle='#121212';
   for(let k=0;k<9;k++)x.fillRect(ox+8+k*10.5,oy+8,6,88);x.fillStyle='rgba(120,80,45,0.35)';for(let k=0;k<8;k++)x.fillRect(ox+R(0,100),oy+R(0,100),R(3,10),R(3,10));
   soft(x,ox+52,oy+90,40,'90,80,60',0.35);}
  // yama (düzensiz, koyu yeni asfalt, bitüm kenarlı)
  {x.fillStyle='rgba(80,80,80,0.42)';x.strokeStyle='rgba(30,30,30,0.5)';x.lineWidth=2;x.beginPath();const n=28;let rr=50;for(let k=0;k<n;k++){const a=k/n*6.283;rr=Math.max(38,Math.min(60,rr+R(-5,5)));const r=rr;x.lineTo(256+Math.cos(a)*r,64+Math.sin(a)*r);}x.closePath();x.fill();x.stroke();
   for(let k=0;k<400;k++){x.fillStyle=`rgba(${rnd()<0.5?'90,90,88':'20,20,20'},0.5)`;x.fillRect(256+R(-40,40),64+R(-40,40),1,1);}}
  // yağ lekesi
  for(let k=0;k<7;k++)soft(x,256+R(-25,25),192+R(-25,25),R(12,40),'10,10,8',R(0.18,0.4));
  // grafiti silme boyası (farklı tonda gri dikdörtgen, rulo izleri)
  {x.fillStyle='rgba(160,158,151,0.6)';x.shadowColor='rgba(160,158,151,0.6)';x.shadowBlur=8;x.fillRect(334,16,100,96);x.shadowBlur=0;
   for(let k=0;k<10;k++){x.fillStyle=`rgba(${rnd()<0.5?'138,136,130':'164,162,156'},${R(0.08,0.2)})`;x.fillRect(334+R(0,90),16,R(6,16),96);}
   x.fillStyle='rgba(170,90,140,0.12)';x.fillRect(338,90,40,18);}
  // grafiti gölgesi (yazısız soluk renk izleri)
  {x.filter='blur(2px)';x.lineCap='round';for(const [col,a] of [['70,110,170',0.28],['190,70,90',0.22],['40,40,40',0.25]]){x.strokeStyle=`rgba(${col},${a})`;x.lineWidth=R(7,12);x.beginPath();x.moveTo(330,R(150,230));
    for(let k=0;k<5;k++)x.quadraticCurveTo(330+k*22+R(0,20),R(140,245),340+k*22+R(0,20),R(150,235));x.stroke();}x.filter='none';}
  // bitüm derz dolgusu (uzun, kıvrımlı)
  {const pts=walk(480,0,0,8,32,3);x.strokeStyle='rgba(10,10,10,0.85)';x.lineWidth=7;x.lineJoin='round';x.beginPath();pts.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.stroke();
   x.strokeStyle='rgba(70,70,70,0.4)';x.lineWidth=2;x.stroke();}
  const t=toTex(c,false,false);return t;})();
 const cuv=k=>{const [x,y,w,h]=CELL[k];return [[x/512,1-(y+h)/256],[(x+w)/512,1-(y+h)/256],[(x+w)/512,1-y/256],[x/512,1-y/256]];};

 // ANA YÖN TABELASI (fotoğraf 1'den oranlanmış yerleşim): sarı RAL 1023 zemin, siyah kenar; sol beyaz iç panel S-West / Kultur- + / Kongresszentrum /
 // Liederhalle (+ sembol), sola dönen ok; sağda mavi kutuda Heilbronn (otoyol sembolü), Ludwigsburg, boş beyaz alan, sarı "27" kutusu, büyük düz ok
 const SW=768,SH=226;
 const mainSignTex=(()=>{const c=mkCv(SW,SH),x=c.getContext('2d');
  const rr=(X,Y,w,h,r)=>{x.beginPath();x.moveTo(X+r,Y);x.arcTo(X+w,Y,X+w,Y+h,r);x.arcTo(X+w,Y+h,X,Y+h,r);x.arcTo(X,Y+h,X,Y,r);x.arcTo(X,Y,X+w,Y,r);x.closePath();};
  const fit=(t,px,maxw,wt=600)=>{x.font=`${wt} ${px}px ${SFONT}`;const m=x.measureText(t).width;return m>maxw?maxw/m:1;};
  const txt=(t,X,Y,px,maxw,col,wt)=>{const k=fit(t,px,maxw,wt);x.save();x.translate(X,Y);x.scale(k,1);x.fillStyle=col;x.textBaseline='middle';x.fillText(t,0,0);x.restore();};
  x.fillStyle='#f2bd0d';x.fillRect(0,0,SW,SH);
  for(let k=0;k<40;k++)soft(x,R(0,SW),R(0,SH),R(10,60),rnd()<0.5?'150,120,40':'255,230,120',R(0.03,0.06));
  x.strokeStyle='#111';x.lineWidth=5;rr(8,8,SW-16,SH-16,14);x.stroke();
  // sol beyaz panel
  x.fillStyle='#f4f4f0';rr(31,45,270,156,6);x.fill();
  txt('S-West',98,72,36,190,'#111',600);txt('Kultur- +',98,106,28,190,'#111',600);txt('Kongresszentrum',98,141,28,194,'#111',600);txt('Liederhalle',98,176,28,190,'#111',600);
  // Liederhalle sembolü (mavi-yeşil, stilize)
  x.fillStyle='#2468b0';x.beginPath();x.ellipse(60,140,17,9,-0.5,0,7);x.fill();x.fillStyle='#2aa198';x.beginPath();x.ellipse(70,155,15,8,-0.3,0,7);x.fill();
  // sola dönen ok ↰
  x.strokeStyle='#111';x.lineWidth=8;x.lineCap='butt';x.beginPath();x.moveTo(362,190);x.lineTo(362,118);x.quadraticCurveTo(362,96,340,96);x.lineTo(334,96);x.stroke();
  x.fillStyle='#111';x.beginPath();x.moveTo(314,96);x.lineTo(338,80);x.lineTo(338,112);x.closePath();x.fill();
  // Heilbronn (mavi kutu, otoyol sembolü)
  x.fillStyle='#1d4f9c';rr(436,50,221,36,4);x.fill();
  x.fillStyle='#fff';rr(444,55,24,26,3);x.fill();x.fillStyle='#1d4f9c';x.fillRect(447,62,18,4);x.beginPath();x.moveTo(450,80);x.lineTo(454,68);x.lineTo(458,68);x.lineTo(462,80);x.fill();x.fillStyle='#fff';x.fillRect(455,70,2,9);
  txt('Heilbronn',478,69,27,170,'#fff',600);
  txt('Ludwigsburg',443,121,28,210,'#111',600);
  x.fillStyle='#f6f6f2';x.fillRect(482,155,117,40);x.strokeStyle='#888';x.lineWidth=1.5;x.strokeRect(482,155,117,40);
  // "27" Bundesstraße kutusu
  x.fillStyle='#f6c200';x.fillRect(676,28,61,31);x.strokeStyle='#111';x.lineWidth=3;x.strokeRect(677.5,29.5,58,28);txt('27',690,44,26,40,'#111',700);
  // büyük düz ok
  x.fillStyle='#111';x.fillRect(703,112,11,90);x.beginPath();x.moveTo(708,74);x.lineTo(728,116);x.lineTo(688,116);x.closePath();x.fill();
  const g=x.createLinearGradient(0,150,0,SH);g.addColorStop(0,'rgba(90,80,50,0)');g.addColorStop(1,'rgba(90,80,50,0.12)');x.fillStyle=g;x.fillRect(0,0,SW,SH);
  return toTex(c,false,false);})();

 // OTOPARK YÖNLENDİRME (256×320, 1.45×1.8 m) + "bei Rot / Tunnel / gesperrt" (x 256…384, 0.6×0.75 m) tek kanvasta
 const PKW=384,PKH=320;
 const pkTex=(()=>{const c=mkCv(PKW,PKH),x=c.getContext('2d');x.fillStyle='#5f6568';x.fillRect(0,0,256,PKH);
  const rr=(X,Y,w,h,r)=>{x.beginPath();x.moveTo(X+r,Y);x.arcTo(X+w,Y,X+w,Y+h,r);x.arcTo(X+w,Y+h,X,Y+h,r);x.arcTo(X,Y+h,X,Y,r);x.arcTo(X,Y,X+w,Y,r);x.closePath();};
  const txt=(t,X,Y,px,maxw,col,wt=600)=>{x.font=`${wt} ${px}px ${SFONT}`;const k=Math.min(1,maxw/x.measureText(t).width);x.save();x.translate(X,Y);x.scale(k,1);x.fillStyle=col;x.textBaseline='middle';x.fillText(t,0,0);x.restore();};
  x.fillStyle='#1f4e9c';rr(3,3,250,58,5);x.fill();txt('P',12,33,52,40,'#fff',700);txt('City-Ring (West)',56,34,24,190,'#fff');
  const arrow=(cx,cy,dir)=>{x.save();x.translate(cx,cy);x.rotate(dir);x.fillStyle='#111';x.fillRect(-3,-4,6,20);x.beginPath();x.moveTo(0,-16);x.lineTo(11,-2);x.lineTo(-11,-2);x.closePath();x.fill();x.restore();};
  const rows=[['Königstraße',Math.PI/4],['Universitätsviertel',-Math.PI/4],['weitere',-Math.PI/4]];
  rows.forEach(([t,a],i)=>{const y=68+i*60;x.fillStyle='#f2f3f1';rr(3,y,250,54,4);x.fill();x.strokeStyle='#333';x.lineWidth=2;rr(4,y+1,248,52,4);x.stroke();
   if(i<2){txt(t,12,y+27,i?15:20,128,'#222');x.fillStyle='#0b0d0c';x.fillRect(146,y+11,58,32);txt('950',151,y+28,27,48,'#86f04a',700);}
   else{txt(t,96,y+27,20,80,'#222');x.fillStyle='#1f4e9c';x.fillRect(176,y+15,24,24);txt('P',181,y+28,20,16,'#fff',700);}
   arrow(228,y+27,a);});
  x.fillStyle='#8d9194';rr(3,250,250,64,4);x.fill();
  // bei Rot Tunnel gesperrt
  x.fillStyle='#f5f5f2';x.fillRect(256,0,128,160);x.strokeStyle='#111';x.lineWidth=4;x.strokeRect(262,6,116,148);
  x.font=`600 30px ${SFONT}`;x.textBaseline='middle';x.fillStyle='#111';x.fillText('bei',270,40);x.fillStyle='#c4161c';x.fillText('Rot',318,40);
  txt('Tunnel',270,82,30,100,'#111');txt('gesperrt',270,122,30,102,'#111');
  return toTex(c,false,false);})();
 const pkUV=(x0,y0,x1,y1)=>[[x0/PKW,1-y1/PKH],[x1/PKW,1-y1/PKH],[x1/PKW,1-y0/PKH],[x0/PKW,1-y0/PKH]];

 // BOYA (şerit çizgisi): 32×256, enine 1 tekrar, boyuna 4 m'de bir; aşınmış, kenarları yumuşak
 const paintTex=(()=>{const c=mkCv(32,256),x=c.getContext('2d');x.fillStyle='rgba(234,233,224,0.93)';x.fillRect(3,0,26,256);x.fillStyle='rgba(234,233,224,0.45)';x.fillRect(1,0,2,256);x.fillRect(29,0,2,256);
  x.globalCompositeOperation='destination-out';for(let k=0;k<700;k++){x.fillStyle=`rgba(0,0,0,${R(0.15,0.6)})`;x.fillRect(R(0,32),R(0,256),1,R(1,3));}
  for(let k=0;k<5;k++){const y=R(0,256),g=x.createLinearGradient(0,y-30,0,y+30);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(0.5,'rgba(0,0,0,0.3)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,y-30,32,60);}
  x.globalCompositeOperation='source-over';return toTex(c,false,true);})();
 // YER İŞARETLERİ 256×256: B27 (128×256 → 2.4×6 m), şerit değiştirme oku (64×256 → 1.25×5 m), düz ok (64×256)
 const MK={b27:[0,0,128,256],lca:[128,0,64,256],str:[192,0,64,256]};
 const marksTex=(()=>{const c=mkCv(256,256),x=c.getContext('2d');const PC='rgba(234,233,224,0.94)';x.fillStyle=PC;
  x.save();x.font=`600 40px ${SFONT}`;const w=x.measureText('B27').width;x.translate(64,254);x.scale(120/w,8.4);x.textAlign='center';x.fillText('B27',0,0);x.restore();
  // şerit değiştirme oku: kuyruk sol alt, baş sağ üst
  {const ox=128,t=[ox+16,252],h=[ox+42,70],dx=h[0]-t[0],dy=h[1]-t[1],L=Math.hypot(dx,dy),ux=dx/L,uy=dy/L,px=-uy,py=ux;
   x.beginPath();x.moveTo(t[0]+px*5,t[1]+py*5);x.lineTo(h[0]+px*5,h[1]+py*5);x.lineTo(h[0]+px*16,h[1]+py*16);x.lineTo(h[0]+ux*62,h[1]+uy*62);x.lineTo(h[0]-px*16,h[1]-py*16);x.lineTo(h[0]-px*5,h[1]-py*5);x.lineTo(t[0]-px*5,t[1]-py*5);x.closePath();x.fill();}
  // düz ok
  {const ox=192+32;x.fillRect(ox-6,70,12,184);x.beginPath();x.moveTo(ox,4);x.lineTo(ox+17,74);x.lineTo(ox-17,74);x.closePath();x.fill();}
  x.globalCompositeOperation='destination-out';for(let k=0;k<3000;k++){x.fillStyle=`rgba(0,0,0,${R(0.15,0.6)})`;x.fillRect(R(0,256),R(0,256),1,R(1,2));}
  x.globalCompositeOperation='source-over';return toTex(c,false,false);})();
 const mkuv=(k,flip)=>{const [x,y,w,h]=MK[k];const a=[[x/256,1-(y+h)/256],[(x+w)/256,1-(y+h)/256],[(x+w)/256,1-y/256],[x/256,1-y/256]];return flip?[a[1],a[0],a[3],a[2]]:a;};

 // DUVAR KAPLAMASI: açık gri-bej plaklar 0.625×1.0 m; doku 2.5×3 m (üst kenar = duvar tepesi, dikeyde tekrar)
 const CLW=2.5,CLH=3;
 const cladTex=(()=>{const c=mkCv(256,256),x=c.getContext('2d');x.setTransform(256/CLW,0,0,256/CLH,0,0);
  x.fillStyle='#c6c2b7';x.fillRect(0,0,CLW,CLH);
  for(let i=0;i<4;i++)for(let j=0;j<3;j++){const t=R(-1,1);x.fillStyle=t>0?`rgba(228,225,215,${t*0.3})`:`rgba(112,108,98,${-t*0.25})`;x.fillRect(i*0.625,j,0.625,1);
   for(let k=0;k<5;k++)soft(x,i*0.625+R(0,0.625),j+R(0,1),R(0.05,0.28),rnd()<0.5?'100,96,86':'232,230,222',R(0.04,0.1));
   for(let k=0;k<3;k++){const X=i*0.625+R(0.02,0.6),l=R(0.1,0.7),g=x.createLinearGradient(0,j,0,j+l);g.addColorStop(0,'rgba(80,76,66,0.16)');g.addColorStop(1,'rgba(80,76,66,0)');x.fillStyle=g;x.fillRect(X,j,R(0.01,0.04),l);}}
  x.fillStyle='rgba(82,79,70,0.85)';for(let i=0;i<=4;i++)x.fillRect(i*0.625-0.007,0,0.014,CLH);for(let j=0;j<=3;j++)x.fillRect(0,j-0.008,CLW,0.016);
  x.fillStyle='rgba(240,238,230,0.35)';for(let i=0;i<4;i++)x.fillRect(i*0.625+0.008,0,0.008,CLH);for(let j=0;j<3;j++)x.fillRect(0,j+0.009,CLW,0.008);
  grain(x,256,256,16,0.004,0.03);
  return toTex(c,true,true);})();
 // ÇİM / ÇİT YAPRAĞI 128×128 (≈1.5 m)
 const grassTex=(()=>{const c=mkCv(128,128),x=c.getContext('2d');x.fillStyle='#5f7d35';x.fillRect(0,0,128,128);
  for(let i=0;i<30;i++)soft(x,R(0,128),R(0,128),R(5,20),rnd()<0.5?'40,55,20':'130,150,70',R(0.1,0.2),128,128);
  for(let k=0;k<1400;k++){const X=R(0,128),Y=R(0,128),r=rnd();x.strokeStyle=r<0.4?'rgba(40,62,22,0.7)':r<0.8?'rgba(120,150,60,0.6)':'rgba(175,168,95,0.5)';x.lineWidth=1;x.beginPath();x.moveTo(X,Y);x.lineTo(X+R(-2,2),Y+R(-5,-2));x.stroke();}
  return toTex(c,true,true);})();

 // ACİL DURUM İŞARETLERİ 256×64: kaçış yolu (yeşil), acil telefon (mavi), yangın söndürücü (kırmızı)
 const emTex=(()=>{const c=mkCv(256,64),x=c.getContext('2d');
  x.fillStyle='#0a8a43';x.fillRect(0,0,128,64);x.fillStyle='#fff';x.strokeStyle='#fff';x.lineWidth=5;x.lineCap='round';
  x.beginPath();x.arc(30,14,5,0,7);x.fill();x.beginPath();x.moveTo(28,22);x.lineTo(22,40);x.lineTo(32,52);x.moveTo(22,40);x.lineTo(12,54);x.moveTo(27,26);x.lineTo(38,34);x.moveTo(26,26);x.lineTo(14,30);x.stroke();
  x.fillRect(46,6,4,52);x.beginPath();x.moveTo(120,32);x.lineTo(98,16);x.lineTo(98,26);x.lineTo(62,26);x.lineTo(62,38);x.lineTo(98,38);x.lineTo(98,48);x.closePath();x.fill();
  x.fillStyle='#1f5aa6';x.fillRect(128,0,64,64);x.fillStyle='#fff';x.fillRect(136,8,48,48);x.fillStyle='#1f5aa6';
  x.beginPath();x.moveTo(146,22);x.quadraticCurveTo(160,14,174,22);x.lineTo(170,28);x.lineTo(150,28);x.closePath();x.fill();x.fillRect(150,32,20,16);
  x.fillStyle='#c8102e';x.fillRect(192,0,64,64);x.fillStyle='#fff';x.fillRect(216,18,14,36);x.fillRect(220,10,6,8);x.fillRect(226,12,12,4);
  return toTex(c,false,false);})();
 const emUV=k=>{const a=[[0,0.5],[0.5,0.75],[0.75,1]][k];return [[a[0],0],[a[1],0],[a[1],1],[a[0],1]];};

 /* ---------------- malzemeler ---------------- */
 const lin=h=>new THREE.Color(h).convertSRGBToLinear();
 // makro varyasyon + "tünel lambası" (vertex rengine bağlı öz ışıma) yaması
 const patch=(mat,mk,lamp)=>{const U={uMk:{value:mk},uLamp:{value:lamp},tMacro:{value:macroTex}};
  mat.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U);
   sh.vertexShader='varying vec3 vWPt;\n'+sh.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvWPt=(modelMatrix*vec4(transformed,1.0)).xyz;');
   sh.fragmentShader='uniform sampler2D tMacro;uniform float uMk,uLamp;varying vec3 vWPt;\n'+sh.fragmentShader
    .replace('#include <color_fragment>','#include <color_fragment>\n{float m=texture2D(tMacro,vWPt.xz*0.029+vec2(0.0,vWPt.y*0.023)).r*0.62+texture2D(tMacro,vWPt.zx*0.117+vec2(vWPt.y*0.083,0.0)).r*0.38;diffuseColor.rgb*=1.0+(m-0.5)*2.4*uMk;}')
    .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*uLamp*vec3(1.0,0.84,0.58);');};
  mat.customProgramCacheKey=()=>'planieP';return mat;};
 const std=o=>new THREE.MeshStandardMaterial(Object.assign({vertexColors:true,metalness:0},o));
 const LAMP=0.55;
 const MT={
  roadO:patch(std({map:asphTex,roughness:0.9}),0.42,0), roadI:patch(std({map:asphTex,roughness:0.85}),0.35,LAMP),
  concO:patch(std({map:concTex,roughness:0.95}),0.38,0), concI:patch(std({map:concTex,roughness:0.95,side:THREE.DoubleSide}),0.3,LAMP),
  panel:patch(std({map:panelTex,roughness:0.55,side:THREE.DoubleSide}),0.22,LAMP),
  metal:std({roughness:0.55,metalness:0.1}),metalInst:new THREE.MeshStandardMaterial({roughness:0.55,metalness:0.1}), metalI:patch(std({roughness:0.55,metalness:0.2}),0,LAMP*0.8),
  decO:patch(std({map:atlasTex,roughness:0.85,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}),0.2,0),
  decI:patch(std({map:atlasTex,roughness:0.85,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}),0.2,LAMP),
  grass:std({roughness:1,side:THREE.DoubleSide}),
  turf:patch(std({map:grassTex,roughness:1}),0.35,0),
  clad:patch(std({map:cladTex,roughness:0.8}),0.3,0),
  paintO:patch(std({map:paintTex,roughness:0.7,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}),0.15,0),
  paintI:patch(std({map:paintTex,roughness:0.7,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}),0.15,LAMP),
  marksO:patch(std({map:marksTex,roughness:0.7,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-3}),0.15,0),
  marksI:patch(std({map:marksTex,roughness:0.7,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-3}),0.15,LAMP),
  lamp:new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false}),
  blk:new THREE.MeshBasicMaterial({vertexColors:true}),
  em:new THREE.MeshBasicMaterial({map:emTex}),
 };
 const signMat=t=>new THREE.MeshStandardMaterial({map:t,emissiveMap:t,emissive:new THREE.Color(0.22,0.22,0.22),roughness:0.42,metalness:0});
 const MSG=signMat(mainSignTex),MPK=new THREE.MeshStandardMaterial({map:pkTex,emissiveMap:pkTex,emissive:new THREE.Color(0.18,0.18,0.18),roughness:0.45,vertexColors:true});

 /* ---------------- geometri toplayıcı (konum, düz normal, renk, uv) ---------------- */
 const _c=new THREE.Color();
 const toC=v=>typeof v==='number'?(v<=4?[v,v,v]:(_c.setHex(v).convertSRGBToLinear(),[_c.r,_c.g,_c.b])):(v.isColor?[v.r,v.g,v.b]:v);
 function GB(){this.p=[];this.n=[];this.c=[];this.t=[];}
 GB.prototype.tri=function(a,b,c,ca,cb,cc,ta,tb,tc){const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
  let nx_=uy*vz-uz*vy,ny_=uz*vx-ux*vz,nz_=ux*vy-uy*vx;const l=Math.hypot(nx_,ny_,nz_);if(l<1e-9)return;nx_/=l;ny_/=l;nz_/=l;
  this.p.push(...a,...b,...c);for(let k=0;k<3;k++)this.n.push(nx_,ny_,nz_);this.c.push(...ca,...cb,...cc);this.t.push(...ta,...tb,...tc);};
 GB.prototype.quad=function(a,b,c,d,cs,ts,out){const C=Array.isArray(cs)&&cs.length===4?cs.map(toC):(k=>[k,k,k,k])(toC(cs));const Q=ts||[[0,0],[1,0],[1,1],[0,1]];
  if(out){const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
   if((uy*vz-uz*vy)*out[0]+(uz*vx-ux*vz)*out[1]+(ux*vy-uy*vx)*out[2]<0){this.tri(a,c,b,C[0],C[2],C[1],Q[0],Q[2],Q[1]);this.tri(a,d,c,C[0],C[3],C[2],Q[0],Q[3],Q[2]);return;}}
  this.tri(a,b,c,C[0],C[1],C[2],Q[0],Q[1],Q[2]);this.tri(a,c,d,C[0],C[2],C[3],Q[0],Q[2],Q[3]);};
 // yerel THREE geometrisi: x→u, y→z, z→−d (sağ el korunur)
 GB.prototype.geo=function(g,fr,u0,d0,z0,colFn){g=g.index?g.toNonIndexed():g;const a=g.attributes.position.array,Z=[0,0];
  for(let i=0;i<a.length;i+=9){const v=[],cs=[];for(let k=0;k<3;k++){const X=a[i+k*3],Y=a[i+k*3+1],Zz=a[i+k*3+2];v.push(fr.P(u0+X,d0-Zz,z0+Y));cs.push(toC(colFn(X,Y,Zz)));}
   this.tri(v[0],v[1],v[2],cs[0],cs[1],cs[2],Z,Z,Z);}};
 GB.prototype.mesh=function(mat,cast=true,recv=true,ro=3){if(!this.p.length)return null;const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(this.t,2));g.computeBoundingSphere();
  const m=new THREE.Mesh(g,mat);m.castShadow=cast;m.receiveShadow=recv;m.renderOrder=ro;scene.add(m);
  LANDMARKS.stats.tris=(LANDMARKS.stats.tris||0)+this.p.length/9;LANDMARKS.stats.tunnelTris=(LANDMARKS.stats.tunnelTris||0)+this.p.length/9;this.p=[];this.n=[];this.c=[];this.t=[];return m;};
 // kutu (çerçeve fr içinde), uv: beton için dünya ölçekli
 const bx=(G,fr,u0,u1,d0,d1,z0,z1,col,o={})=>{const p=fr.P,cl=Array.isArray(col)?col:[col,col,col,col],ct=o.top===undefined?col:o.top;
  const uvU=(a,b,za,zb)=>[[a/CW,1-(z1-za)/CV],[b/CW,1-(z1-za)/CV],[b/CW,1-(z1-zb)/CV],[a/CW,1-(z1-zb)/CV]];
  G.quad(p(u0,d1,z0),p(u1,d1,z0),p(u1,d1,z1),p(u0,d1,z1),cl,uvU(u0,u1,z0,z1),fr.O(0,1,0));
  G.quad(p(u0,d0,z0),p(u1,d0,z0),p(u1,d0,z1),p(u0,d0,z1),cl,uvU(u0,u1,z0,z1),fr.O(0,-1,0));
  if(!o.noEnds){G.quad(p(u1,d0,z0),p(u1,d1,z0),p(u1,d1,z1),p(u1,d0,z1),cl,uvU(d0,d1,z0,z1),fr.O(1,0,0));G.quad(p(u0,d0,z0),p(u0,d1,z0),p(u0,d1,z1),p(u0,d0,z1),cl,uvU(d0,d1,z0,z1),fr.O(-1,0,0));}
  if(!o.noTop)G.quad(p(u0,d0,z1),p(u1,d0,z1),p(u1,d1,z1),p(u0,d1,z1),ct,[[u0/CW,d0/CW],[u1/CW,d0/CW],[u1/CW,d1/CW],[u0/CW,d1/CW]],[0,1,0]);
  if(o.bottom)G.quad(p(u0,d0,z0),p(u1,d0,z0),p(u1,d1,z0),p(u0,d1,z0),col,null,[0,-1,0]);};

 // gün ışığı + lamba (tünel içi, pişmiş): ağızdan içeri hızla azalan gün ışığı, giriş bölgesinde yoğun lamba, derinde hafif kararma
 const Lin=u=>{if(u>=0)return 1;const day=Math.exp(u/6.5),lamp=u>-28?0.42:0.3,fade=1-0.55*Math.min(1,Math.max(0,(-u-30)/110));return Math.min(1,0.32+0.68*day+lamp*(1-day))*fade;};

 const KO=new GB(),TF=new GB(),PO=new GB(),PIn=new GB(),MKO=new GB(),MKI=new GB(),SG=new GB(),RO=new GB(),RI=new GB(),CO=new GB(),CI=new GB(),PI=new GB(),MO=new GB(),MI=new GB(),DO=new GB(),DI=new GB(),LP=new GB(),BK=new GB(),GR=new GB(),EM=new GB();
 const tvS=d=>(d-T.dS)/AW,tvN=d=>(T.dN-d)/AW;
 const UP=[0,1,0];

 /* --- rampa yolu (iki taşıt yolu yarısı, doku yarıya göre) --- */
 for(let u=0;u<T.uEnd+2.5;u+=2){const u1=Math.min(T.uEnd+2.5,u+2),z0=zr(Math.min(u,T.uEnd)),z1=zr(Math.min(u1,T.uEnd));
  for(const [a,b,tv] of [[T.dS,-0.15,tvS],[-0.15,T.dN,tvN]])
   RO.quad(P(u,a,z0),P(u1,a,z1),P(u1,b,z1),P(u,b,z0),1,[[tv(a),u/AL],[tv(a),u1/AL],[tv(b),u1/AL],[tv(b),u/AL]],UP);}

 /* --- istinat duvarları: plak kaplama (fotoğraf), üstte niş sırası, sarmaşık, başlık --- */
 const railRuns=[];
 for(const [d,sg,side] of [[T.dS,1,0],[T.dN,-1,1]]){let run=[];
  for(let u=0;u<T.uEnd;u+=2.5){const u1=Math.min(T.uEnd,u+2.5),z0=zr(u),z1=zr(u1),r0=rim(u,d)+0.15,r1=rim(u1,d)+0.15;
   if(r0-z0<0.3&&r1-z1<0.3){if(run.length>1)railRuns.push(run);run=[];continue;}
   const pid=Math.round(u/2.5)*2+side,tone=0.95+0.08*jit(pid*7.13),green=jit(pid*5.77)>0.75;
   const LV=[-0.3,0,0.3,1.2,2.6],DC=[0.55,0.62,0.78,0.94,1.0];
   const gt=new THREE.Color(0.85,0.93,0.78);
   const vcol=k=>{let c=k<DC.length?DC[k]:1;c*=tone;if(green&&k<=3){const s_=k<=2?1:0.5;return [c*(1-s_+s_*gt.r),c*(1-s_+s_*gt.g),c*(1-s_+s_*gt.b)];}return c;};
   const ta=r0-0.25,tb=r1-0.25,lvA=[...LV.map(l=>Math.min(z0+l,ta)),ta],lvB=[...LV.map(l=>Math.min(z1+l,tb)),tb];
   const cvv=(z,r)=>1-(r-z)/CLH;
   for(let k=0;k<lvA.length-1;k++)
    KO.quad(P(u,d,lvA[k]),P(u1,d,lvB[k]),P(u1,d,lvB[k+1]),P(u,d,lvA[k+1]),[vcol(k),vcol(k),vcol(k+1),vcol(k+1)],
     [[u/CLW,cvv(lvA[k],r0)],[u1/CLW,cvv(lvB[k],r1)],[u1/CLW,cvv(lvB[k+1],r1)],[u/CLW,cvv(lvA[k+1],r0)]],F.O(0,sg,0));
   // başlık
   const di=d+sg*0.05,dq=d+sg*0.02,dO=d-sg*0.45,cv=(z,r)=>1-(r-z)/CV;
   CO.quad(P(u,d,ta),P(u1,d,tb),P(u1,di,tb),P(u,di,ta),0.55*tone,[[u/CW,0.9],[u1/CW,0.9],[u1/CW,0.91],[u/CW,0.91]],[0,-1,0]);
   CO.quad(P(u,di,ta),P(u1,di,tb),P(u1,di,r1-0.03),P(u,di,r0-0.03),1.04*tone,[[u/CW,cv(ta,r0)],[u1/CW,cv(tb,r1)],[u1/CW,cv(r1-0.03,r1)],[u/CW,cv(r0-0.03,r0)]],F.O(0,sg,0));
   CO.quad(P(u,di,r0-0.03),P(u1,di,r1-0.03),P(u1,dq,r1),P(u,dq,r0),1.0*tone,[[u/CW,0.99],[u1/CW,0.99],[u1/CW,1],[u/CW,1]],F.O(0,sg,1));
   CO.quad(P(u,dq,r0),P(u1,dq,r1),P(u1,dO,r1),P(u,dO,r0),[0.8*tone,0.8*tone,0.72*tone,0.72*tone],[[u/CW,0.3],[u1/CW,0.3],[u1/CW,0.48],[u/CW,0.48]],UP);
   CO.quad(P(u,dO,r0),P(u1,dO,r1),P(u1,dO,r1-0.3),P(u,dO,r0-0.3),0.7*tone,[[u/CW,1],[u1/CW,1],[u1/CW,0.95],[u/CW,0.95]],F.O(0,-sg,0));
   if(!run.length)run.push([u,d-sg*0.22,r0]);run.push([u1,d-sg*0.22,r1]);
   // niş sırası (üstte, 1.0×0.55 m, 1.25 m aralık): koyu iç yüz + açık eşik (girinti etkisi)
   const hgt=Math.min(ta-z0,tb-z1);
   if(hgt>2.0)for(const nc of [u+0.625,u+1.875]){if(nc>u1)continue;const zt=Math.min(ta,tb)-0.15,zb_=zt-0.45,dd=d+sg*0.006,hw=0.42;
    CO.quad(P(nc-hw,dd,zb_),P(nc+hw,dd,zb_),P(nc+hw,dd,zt),P(nc-hw,dd,zt),[0.42,0.42,0.2,0.2],null,F.O(0,sg,0));
    CO.quad(P(nc-hw,dd,zt-0.06),P(nc+hw,dd,zt-0.06),P(nc+hw,dd+sg*0.002,zt),P(nc-hw,dd+sg*0.002,zt),0.12,null,F.O(0,sg,0));
    CO.quad(P(nc-hw,dd,zb_),P(nc+hw,dd,zb_),P(nc+hw,d+sg*0.05,zb_+0.012),P(nc-hw,d+sg*0.05,zb_+0.012),0.95,null,UP);}
   // sarmaşık (çıplak dallar)
   if(hgt>1.6&&(side===0||jit(pid*4.3)>0.35)){const n=side===0?3+Math.floor(jit(pid*8.1)*3):1+Math.floor(jit(pid*8.1)*3);for(let k=0;k<n;k++){const uc=u+R(0.3,2.2),w=R(1.2,2.2),h=Math.min(hgt-0.2,R(2.0,4.0)),zb0=zr(uc)+R(0.1,0.4),uv=cuv('ivy'),dd=d+sg*(0.012+k*0.002);
     DO.quad(P(uc-w/2,dd,zb0),P(uc+w/2,dd,zb0),P(uc+w/2,dd,zb0+h),P(uc-w/2,dd,zb0+h),1,rnd()<0.5?uv:[uv[1],uv[0],uv[3],uv[2]],F.O(0,sg,0));}}
  }
  if(run.length>1)railRuns.push(run);}

 /* --- korkuluk (galvaniz çelik: dikme 2.5 m, el tutamağı, alt kuşak, dikey dolgu çubukları) --- */
 const POSTS=[],BARS=[];
 const railing=(pts)=>{for(let i=0;i<pts.length-1;i++){const A=pts[i],B=pts[i+1],L=Math.hypot(B[0]-A[0],B[1]-A[1]),px=-(B[1]-A[1])/L,py=(B[0]-A[0])/L;
   const V=(p,o,h)=>[p[0]+px*o,p[2]+h,-(p[1]+py*o)];
   for(const [h,th,w] of [[1.06,0.05,0.055],[0.12,0.04,0.045]]){const a0=V(A,-w/2,h),a1=V(A,w/2,h),b0=V(B,-w/2,h),b1=V(B,w/2,h),a2=V(A,-w/2,h+th),a3=V(A,w/2,h+th),b2=V(B,-w/2,h+th),b3=V(B,w/2,h+th);
    MO.quad(a2,b2,b3,a3,0.55,null,UP);MO.quad(a0,b0,b1,a1,0.38,null,[0,-1,0]);MO.quad(a0,b0,b2,a2,0.48,null,[-px,0,py]);MO.quad(a1,b1,b3,a3,0.48,null,[px,0,-py]);}
   POSTS.push([A[0],A[1],A[2]]);if(i===pts.length-2)POSTS.push([B[0],B[1],B[2]]);
   const n=Math.max(1,Math.round(L/0.13));for(let k=0;k<n;k++){const t=(k+0.5)/n;BARS.push([A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t,A[2]+(B[2]-A[2])*t]);}}};
 for(const run of railRuns)railing(run.map(([u,d,z])=>{const w=W(u,d);return [w[0],w[1],z];}));

 /* --- kenar: kuzeyde bordür + çalı şeridi, güneyde bordür + beton şerit --- */
 const bushes=[];
 for(const [dc,sg,dw,north] of [[CB_N,-1,T.dN,true],[CB_S,1,T.dS,false]]){const dt=dc-sg*0.16;
  for(let b=0;b<T.uEnd;b+=1){const b1=Math.min(T.uEnd,b+1)-0.012,za=zr(b),zb=zr(b1),k=0.74+0.14*jit(b*3.7+(north?1:0));
   CO.quad(P(b,dc,za+0.14),P(b1,dc,zb+0.14),P(b1,dt,zb+0.14),P(b,dt,za+0.14),k,[[b/CW,0.2],[b1/CW,0.2],[b1/CW,0.26],[b/CW,0.26]],UP);
   CO.quad(P(b,dc,za-0.03),P(b1,dc,zb-0.03),P(b1,dc,zb+0.14),P(b,dc,za+0.14),k*0.8,[[b/CW,0.1],[b1/CW,0.1],[b1/CW,0.13],[b/CW,0.13]],F.O(0,sg,0));
   if(north)TF.quad(P(b,dt,za+0.13),P(b1+0.012,dt,zb+0.13),P(b1+0.012,dw,zb+0.13),P(b,dw,za+0.13),[0.55,0.55,0.45,0.45],[[b/1.5,dt/1.5],[(b1+0.012)/1.5,dt/1.5],[(b1+0.012)/1.5,dw/1.5],[b/1.5,dw/1.5]],UP);
   else CO.quad(P(b,dt,za+0.13),P(b1+0.012,dt,zb+0.13),P(b1+0.012,dw,zb+0.13),P(b,dw,za+0.13),0.8,[[b/CW,0.5],[b1/CW,0.5],[b1/CW,0.6],[b/CW,0.6]],UP);}
  if(north)for(let b=0.5;b<T.uEnd-1;b+=R(0.7,1.1))if(jit(b*1.7)>0.1)bushes.push([b,R(dt+sg*0.2,dw-sg*0.3),R(0.28,0.42)]);}
 {const ico=new THREE.IcosahedronGeometry(1,1);for(const [b,dd,r] of bushes){const z=zr(b)+0.13+r*0.55,k=R(0.9,1.4),g=ico.clone();const pa=g.attributes.position;
   for(let i=0;i<pa.count;i++){const f=1+0.18*Math.sin(pa.getX(i)*5+b)+0.12*Math.sin(pa.getY(i)*7+dd);pa.setXYZ(i,pa.getX(i)*f,pa.getY(i)*f,pa.getZ(i)*f);}
   g.scale(r*R(1.1,1.6),r*R(0.8,1.05),r);const tri0=TF.p.length;TF.geo(g,F,b,dd,z,(X,Y)=>Y>0?k*0.62:k*0.38);
   for(let i=tri0/3;i<TF.p.length/3;i++){TF.t[i*2]=TF.p[i*3]/1.1;TF.t[i*2+1]=(TF.p[i*3+1]+TF.p[i*3+2])/1.1;}}}

 /* --- refüj: çimli, iki yanda bordür (portal ağzından rampa sonuna) --- */
 for(let u=0;u<T.uEnd;u+=1){const u1=Math.min(T.uEnd,u+1)-0.012,za=zr(u),zb=zr(u1),k=0.76+0.14*jit(u*5.3);
  TF.quad(P(u,RF0+0.16,za+0.13),P(u1+0.012,RF0+0.16,zb+0.13),P(u1+0.012,RF1-0.16,zb+0.13),P(u,RF1-0.16,za+0.13),[0.95,0.95,0.95,0.95].map(v=>v*R(0.85,1.05)),[[u/1.5,RF0/1.5],[(u1+0.012)/1.5,RF0/1.5],[(u1+0.012)/1.5,RF1/1.5],[u/1.5,RF1/1.5]],UP);
  for(const [dd,sg] of [[RF0,-1],[RF1,1]]){const di=dd-sg*0.16;
   CO.quad(P(u,dd,za+0.14),P(u1,dd,zb+0.14),P(u1,di,zb+0.14),P(u,di,za+0.14),k,[[u/CW,0.2],[u1/CW,0.2],[u1/CW,0.26],[u/CW,0.26]],UP);
   CO.quad(P(u,dd,za-0.03),P(u1,dd,zb-0.03),P(u1,dd,zb+0.14),P(u,dd,za+0.14),k*0.8,[[u/CW,0.1],[u1/CW,0.1],[u1/CW,0.13],[u/CW,0.13]],F.O(0,sg,0));}}
 // çimde çiçek/ot tutamları
 for(let k=0;k<90;k++){const u=R(LW+0.5,T.uEnd-2),d=R(RF0+0.25,RF1-0.25),z=zr(u)+0.13,h=R(0.04,0.09),c=rnd()<0.35?lin(0xe8cf3a):lin(0x7a9a3e).multiplyScalar(R(0.8,1.2)),C=[c.r,c.g,c.b],Z=[0,0];
  GR.tri(P(u,d-0.02,z),P(u,d+0.02,z),P(u+R(-0.02,0.02),d,z+h),C,C,C,Z,Z,Z);}

 /* --- yol çıkartmaları: oklar, rögarlar, ızgaralar, yamalar, bitüm derzler, yağ lekeleri --- */
 const roadDecal=(G,fr,k,uc,dc,L,Wd,rot,col,lift=0.008)=>{const c=Math.cos(rot),s=Math.sin(rot),pt=(a,b)=>{const u=uc+a*c-b*s,d=dc+a*s+b*c;return fr.P(u,d,zr(Math.min(u,T.uEnd))+lift);};
  G.quad(pt(-L/2,-Wd/2),pt(-L/2,Wd/2),pt(L/2,Wd/2),pt(L/2,-Wd/2),col,cuv(k),UP);};
const LANES=[[1.2,4.1],[4.1,7.0],[-4.4,-1.5],[-7.3,-4.4]],lnC=k=>(LANES[k][0]+LANES[k][1])/2;
 for(const [u,k] of [[11,0],[47,2],[71,1],[33,3],[62,0]]){const d=lnC(k)+R(-0.4,0.4);roadDecal(DO,F,'patch',u,d,R(1.6,2.4),R(1.6,2.2),R(0,1),1);roadDecal(DO,F,'man',u,d,0.8,0.8,R(0,3),1,0.011);}
 for(let k=0;k<8;k++){const L=LANES[k%4],u=R(4,T.uEnd-4),d=R(L[0]+0.4,L[1]-0.4);roadDecal(DO,F,'patch',u,d,R(1.2,3.5),R(0.8,2.0),R(-0.15,0.15),R(0.7,1));}
 for(let u=6;u<T.uEnd;u+=20){roadDecal(DO,F,'grate',u,CB_N-0.32,0.6,0.6,0,1);roadDecal(DO,F,'grate',u+9,CB_S+0.32,0.6,0.6,0,1);}
 for(let k=0;k<9;k++){const L=LANES[k%4],u=R(3,T.uEnd-6),d=R(L[0]+0.3,L[1]-0.3);roadDecal(DO,F,'seal',u,d,R(3,7),0.32,R(-0.4,0.4)+(rnd()<0.4?Math.PI/2:0),1);}
 for(let k=0;k<10;k++){const u=R(2,T.uEnd-4),d=lnC(k%4)+R(-0.2,0.2);roadDecal(DO,F,'stain',u,d,R(0.6,1.4),R(0.5,1.0),R(0,3),1);}

 /* --- şerit çizgileri (boya şeritleri) ve yer işaretleri --- */
 const stripe=(u0,u1,d,w)=>{const a=Math.min(u0,u1),b=Math.max(u0,u1);for(let u=a;u<b-1e-6;u+=2){const e=Math.min(b,u+2),G=e<=0.01?PIn:PO,la=Lin(u),lb=Lin(e);
   G.quad(P(u,d-w/2,zr(u)+0.006),P(e,d-w/2,zr(e)+0.006),P(e,d+w/2,zr(e)+0.006),P(u,d+w/2,zr(u)+0.006),[la,lb,lb,la],[[0,u/4],[0,e/4],[1,e/4],[1,u/4]],UP);}};
 const dashed=(u0,u1,d,on=3,off=6)=>{for(let u=u1;u>u0;u-=on+off)stripe(Math.max(u0,u-on),u,d,0.12);};
 // kuzey (bizim yön): kenar çizgileri tünelde çatala kadar; ayırıcı ağızdan 30 m önce ve içeride çift düz, öncesi kesik
 stripe(T.uFork+2,T.uEnd,LN_N[0],0.12);stripe(T.uFork+2,T.uEnd,LN_N[2],0.12);
 dashed(30,T.uEnd,LN_N[1]);stripe(T.uFork+2,30,LN_N[1]-0.12,0.12);stripe(T.uFork+2,30,LN_N[1]+0.12,0.12);
 // güney (çıkış): kenar + kesik ayırıcı
 stripe(-60,T.uEnd,LN_S[0],0.12);stripe(-60,T.uEnd,LN_S[2],0.12);dashed(-60,T.uEnd,LN_S[1]);
 const mark=(k,uc,dc,L,Wd,flip)=>{const G=uc<0?MKI:MKO,l=Lin(uc),uv=mkuv(k,flip);const pt=(a,b)=>{const u=uc-a,d=dc-b;return P(u,d,zr(Math.min(u,T.uEnd))+0.007);};
  G.quad(pt(-L/2,-Wd/2),pt(-L/2,Wd/2),pt(L/2,Wd/2),pt(L/2,-Wd/2),l,uv,UP);};   // tepe −u (sürüş yönü); flip: tuval sağı = sürücünün sağı
 mark('b27',43,lnC(1),7,2.4,true);mark('b27',-9,lnC(1),7,2.4,true);
 mark('lca',43,lnC(0),5,1.25,true);mark('lca',19,lnC(0),5,1.25,true);mark('str',20,lnC(1),5,1.25,true);
 mark('lca',11,LN_N[0]+0.7,2,0.5,true);mark('lca',11,LN_N[2]-0.7,2,0.5,false);

 /* --- PORTAL: beton alın kirişi (alt ön kenar pahlı), orta duvar alnı, üstte çimli kapak ve sarkan çim --- */
 {const u0=-0.8,d0=T.dS-0.6,d1=T.dN+0.6,ch=0.06,pu=(d,z)=>[d/CW,1-(ztop-z)/CV];
  // alın yüzü: yatay şeritlerle (altta kir), dikeyde 2.5 m panellerle (ton farkı)
  for(let d=d0;d<d1-1e-6;d+=2.5){const e=Math.min(d1,d+2.5),tn=0.92+0.12*jit(d*4.1+11),zs=[zc+ch,zc+0.8,ztop-0.5,ztop],cs=[0.78,0.92,1,0.86];
   for(let k=0;k<3;k++)CO.quad(P(0,d,zs[k]),P(0,e,zs[k]),P(0,e,zs[k+1]),P(0,d,zs[k+1]),[cs[k]*tn,cs[k]*tn,cs[k+1]*tn,cs[k+1]*tn],[pu(d,zs[k]),pu(e,zs[k]),pu(e,zs[k+1]),pu(d,zs[k+1])],F.O(1,0,0));
   CO.quad(P(-ch,d,zc),P(-ch,e,zc),P(0,e,zc+ch),P(0,d,zc+ch),0.7*tn,[pu(d,zc),pu(e,zc),pu(e,zc+ch),pu(d,zc+ch)],F.O(1,0,-1));
   CO.quad(P(u0,d,zc),P(u0,e,zc),P(-ch,e,zc),P(-ch,d,zc),0.42,null,[0,-1,0]);}
  for(const [d,s] of [[d0,-1],[d1,1]])CO.quad(P(u0,d,zc),P(0,d,zc),P(0,d,ztop),P(u0,d,ztop),0.85,null,F.O(0,s,0));
  // orta duvar alnı (pahlı dikey kenarlar)
  {const z0=zr(0)-0.05;CO.quad(P(0,MID0+ch,z0),P(0,MID1-ch,z0),P(0,MID1-ch,zc),P(0,MID0+ch,zc),[0.62,0.62,0.95,0.95],[[MID0/CW,1-(zc-z0)/CV],[MID1/CW,1-(zc-z0)/CV],[MID1/CW,1],[MID0/CW,1]],F.O(1,0,0));
   for(const [a,b,s] of [[MID0,MID0+ch,-1],[MID1-ch,MID1,1]])CO.quad(P(s<0?-ch:0,a,z0),P(s<0?0:-ch,b,z0),P(s<0?0:-ch,b,zc),P(s<0?-ch:0,a,zc),[0.6,0.6,0.9,0.9],null,F.O(1,s,0));}
  // ÇİT: kiriş üstünde düz budanmış yoğun çit (≈1.1 m yüksek, 1 m derin), yüzeyi hafif dalgalı
  {const H=1.3,ua=-1.1,ub=-0.08,nz=(a,b)=>0.05*Math.sin(a*7.1+b*3.3)+0.04*Math.sin(a*2.3-b*5.7)+R(-0.025,0.025);
   const col=(z)=>{const c=new THREE.Color(1,1,1).multiplyScalar(R(0.5,0.78)*(0.75+0.35*(z-ztop)/H));return [c.r*0.95,c.g,c.b*0.8];};
   const st=0.25;for(let d=d0;d<d1-1e-6;d+=st){const e=Math.min(d1,d+st);
    for(let z=ztop;z<ztop+H-1e-6;z+=st){const z1=Math.min(ztop+H,z+st);
     TF.quad(P(ub+nz(d,z),d,z),P(ub+nz(e,z),e,z),P(ub+nz(e,z1),e,z1),P(ub+nz(d,z1),d,z1),[col(z),col(z),col(z1),col(z1)],[[d/1.2,z/1.2],[e/1.2,z/1.2],[e/1.2,z1/1.2],[d/1.2,z1/1.2]],F.O(1,0,0));}
    for(let u=ub;u>ua+1e-6;u-=st){const u1=Math.max(ua,u-st),zt=ztop+H;
     TF.quad(P(u,d,zt+nz(u,d)),P(u1,d,zt+nz(u1,d)),P(u1,e,zt+nz(u1,e)),P(u,e,zt+nz(u,e)),[col(zt),col(zt),col(zt),col(zt)],[[u/1.2,d/1.2],[u1/1.2,d/1.2],[u1/1.2,e/1.2],[u/1.2,e/1.2]],UP);}}
   for(const [d,s_] of [[d0,-1],[d1,1]])TF.quad(P(ub,d,ztop),P(ua,d,ztop),P(ua,d,ztop+H),P(ub,d,ztop+H),[col(ztop),col(ztop),col(ztop+H),col(ztop+H)],[[0,0],[0.8,0],[0.8,0.9],[0,0.9]],F.O(0,s_,0));}
  // çitin arkasında ince çelik korkuluk (çitin üstünden görünür)
  railing([[...W(-1.3,d0+0.1),ztop+0.3],[...W(-1.3,d1-0.1),ztop+0.3]]);
  // KANAT DUVAR: refüj ucundan portal kirişinin altına yükselen eğimli beton duvar (iki ağız arasında)
  {const k0=-0.5,k1=0.2,zb_=u=>zr(u)+0.13,zt=u=>zc+(zr(LW)+0.55-zc)*(u/LW);
   for(let u=0;u<LW-1e-6;u+=0.5){const e=Math.min(LW,u+0.5),ta=zt(u),tb=zt(e),tn=0.95+0.05*jit(u*3);
    for(const [dd,s_] of [[k0,-1],[k1,1]])CO.quad(P(u,dd,zb_(u)),P(e,dd,zb_(e)),P(e,dd,tb),P(u,dd,ta),[0.75*tn,0.75*tn,0.98*tn,0.98*tn],[[u/CW,1-(ta-zb_(u))/CV],[e/CW,1-(tb-zb_(e))/CV],[e/CW,1],[u/CW,1]],F.O(0,s_,0));
    CO.quad(P(u,k0,ta),P(e,k0,tb),P(e,k1,tb),P(u,k1,ta),0.9*tn,[[u/CW,0.97],[e/CW,0.97],[e/CW,1],[u/CW,1]],[tx*(zc-zt(LW))/LW,1,-ty*(zc-zt(LW))/LW]);}
   CO.quad(P(LW,k0,zb_(LW)),P(LW,k1,zb_(LW)),P(LW,k1,zt(LW)),P(LW,k0,zt(LW)),0.8,null,F.O(1,0,0));}
  // TRAFİK IŞIKLARI + "bei Rot Tunnel gesperrt": refüj ucunda (kanadın önü) ve sağ ağzın sağında
  const signal=(uc,dc)=>{const z=zr(uc)+0.13,m=new THREE.Matrix4();
   MO.geo(new THREE.CylinderGeometry(0.055,0.06,3.6,8),F,uc,dc,z+1.8,()=>0.3);
   bx(MO,F,uc-0.12,uc+0.12,dc-0.15,dc+0.15,z+2.75,z+3.65,0.03,{bottom:true});
   for(let k=0;k<3;k++){const zz=z+3.5-k*0.3,c=[[0.25,0.02,0.02],[0.22,0.15,0.02],[0.02,0.18,0.06]][k];MO.geo(new THREE.CircleGeometry(0.1,10).rotateY(Math.PI/2),F,uc+0.125,dc,zz,()=>c);
    bx(MO,F,uc+0.12,uc+0.28,dc-0.12,dc+0.12,zz+0.1,zz+0.12,0.03,{bottom:true});}
   const w=0.6,h=0.75,zs=z+1.85,uv=pkUV(256,0,384,160);
   SG.quad(P(uc+0.07,dc-w/2,zs),P(uc+0.07,dc+w/2,zs),P(uc+0.07,dc+w/2,zs+h),P(uc+0.07,dc-w/2,zs+h),1,uv,F.O(1,0,0));
   MO.quad(P(uc+0.06,dc-w/2,zs),P(uc+0.06,dc+w/2,zs),P(uc+0.06,dc+w/2,zs+h),P(uc+0.06,dc-w/2,zs+h),0.35,null,F.O(-1,0,0));};
  signal(LW+0.9,0.55);signal(1.6,CB_N+0.45);
  // akıntı izleri: alın yüzünde ek koyu şeritler (çim saçağının altından)
  for(let k=0;k<30;k++){const d=R(d0+0.3,d1-0.3),len=Math.max(0.4,ztop-zc-0.05)*R(0.5,1),w=R(0.03,0.1),uv=cuv('stain');
   DO.quad(P(0.012,d-w/2,ztop-len),P(0.012,d+w/2,ztop-len),P(0.012,d+w/2,ztop-0.02),P(0.012,d-w/2,ztop-0.02),[0.9,0.9,0.6,0.6],[[uv[0][0]+0.045,uv[0][1]+0.04],[uv[1][0]-0.04,uv[1][1]+0.04],[uv[2][0]-0.04,uv[2][1]],[uv[3][0]+0.04,uv[3][1]]],F.O(1,0,0));}
 }

 /* --- TÜNEL İÇİ --- */
 const tube=(fr,u0,u1,d0,d1,o={})=>{const pf=fr.P,lc=(d0+d1)/2;
  for(let u=u0;u>u1+1e-6;u-=2.5){const ua=u,ub=Math.max(u1,u-2.5),za=zr(ua),zb=zr(ub),ca=za+CH,cb=zb+CH,la=Lin(ua),lb=Lin(ub),pid=Math.round(-u/2.5);
   RI.quad(pf(ua,d0,za),pf(ub,d0,zb),pf(ub,d1,zb),pf(ua,d1,za),[la,lb,lb,la],(tv=>[[tv(d0),ua/AL],[tv(d0),ub/AL],[tv(d1),ub/AL],[tv(d1),ua/AL]])(o.tvS?tvS:tvN),UP);
   CI.quad(pf(ua,d0,ca),pf(ub,d0,cb),pf(ub,d1,cb),pf(ua,d1,ca),[la*0.32,lb*0.32,lb*0.32,la*0.32],[[ua/CW,d0/CV],[ub/CW,d0/CV],[ub/CW,d1/CV],[ua/CW,d1/CV]],[0,-1,0]);
   for(const [d,sg,skip,kerb] of [[d0,1,o.noL,o.kerbL],[d1,-1,o.noR,o.kerbR]]){if(skip)continue;const tn=0.95+0.08*jit(pid*3.1+d),zk=kerb?0.2:0;
    PI.quad(pf(ua,d,za),pf(ub,d,zb),pf(ub,d,zb+3.5),pf(ua,d,za+3.5),[la*tn,lb*tn,lb*tn,la*tn],[[0,0],[1,0],[1,1],[0,1]],fr.O(0,sg,0));
    CI.quad(pf(ua,d,za+3.5),pf(ub,d,zb+3.5),pf(ub,d,cb),pf(ua,d,ca),[la*0.5,lb*0.5,lb*0.42,la*0.42],[[ua/CW,1-(CH-3.5)/CV],[ub/CW,1-(CH-3.5)/CV],[ub/CW,1],[ua/CW,1]],fr.O(0,sg,0));
    PI.quad(pf(ua,d+sg*0.006,za+3.48),pf(ub,d+sg*0.006,zb+3.48),pf(ub,d+sg*0.006,zb+3.56),pf(ua,d+sg*0.006,za+3.56),[la*0.35,lb*0.35,lb*0.35,la*0.35],[[0,0.5],[1,0.5],[1,0.5],[0,0.5]],fr.O(0,sg,0));
    if(kerb){const dk=d+sg*0.45;CI.quad(pf(ua,d,za+zk),pf(ub,d,zb+zk),pf(ub,dk,zb+zk),pf(ua,dk,za+zk),[la*0.75,lb*0.75,lb*0.75,la*0.75],[[ua/CW,0.3],[ub/CW,0.3],[ub/CW,0.4],[ua/CW,0.4]],UP);
     CI.quad(pf(ua,dk,za-0.02),pf(ub,dk,zb-0.02),pf(ub,dk,zb+zk),pf(ua,dk,za+zk),[la*0.6,lb*0.6,lb*0.6,la*0.6],[[ua/CW,0.1],[ub/CW,0.1],[ub/CW,0.14],[ua/CW,0.14]],fr.O(0,sg,0));}}
   // yağ lekesi (şerit ortasında)
   if(jit(pid*7.7+d0)>0.55)roadDecal(DI,fr,'stain',ua-1.2,lc+R(-1.8,1.8),R(0.6,1.3),R(0.5,0.9),R(0,3),la*0.9);}
  // lambalar: giriş bölgesinde 3 sıra sık, sonra tek sıra sürekli bant
  for(let u=u0-0.4;u>u1+1;u-=1.75){const rows=[d0+0.75,d1-0.75],cz=zr(u)+CH;
   for(const dd of rows){const a=u,b=u-1.5;
    MI.quad(pf(a,dd-0.17,cz-0.1),pf(b,dd-0.17,cz-0.1),pf(b,dd-0.17,cz),pf(a,dd-0.17,cz),0.06,null,fr.O(0,-1,0));MI.quad(pf(a,dd+0.17,cz-0.1),pf(b,dd+0.17,cz-0.1),pf(b,dd+0.17,cz),pf(a,dd+0.17,cz),0.06,null,fr.O(0,1,0));
    MI.quad(pf(a,dd-0.17,cz-0.1),pf(a,dd+0.17,cz-0.1),pf(a,dd+0.17,cz),pf(a,dd-0.17,cz),0.06,null,fr.O(1,0,0));
    LP.quad(pf(a-0.04,dd-0.13,cz-0.102),pf(b+0.04,dd-0.13,cz-0.102),pf(b+0.04,dd+0.13,cz-0.102),pf(a-0.04,dd+0.13,cz-0.102),[1.0,0.74,0.38],null,[0,-1,0]);}}
  // tüp sonu: derinlikte koyu (simsiyah değil)
  if(!o.noCap){const ze=zr(u1);BK.quad(pf(u1,d0,ze-0.5),pf(u1,d1,ze-0.5),pf(u1,d1,ze+CH+0.5),pf(u1,d0,ze+CH+0.5),[0.012,0.012,0.006,0.006],null,fr.O(1,0,0));}};
 tube(F,0,UT,T.dS,MID0,{tvS:true,kerbL:true});                                    // doğuya çıkan tüp (güney)
 tube(F,0,T.uFork,MID1,T.dN,{kerbR:true,noCap:true});                                         // batıya giden tüp, çatala kadar
 tube(F,T.uFork,UT,MID1,4.15,{});                                                  // sol kol: Stuttgart-West (düz)
 const ra=0.245,c2=Math.cos(ra),s2=Math.sin(ra),o2=W(T.uFork,4.15);
 const tx2=tx*c2+nx*s2,ty2=ty*c2+ny*s2,nx2=-ty2,ny2=tx2;
 const W2=(u,d)=>[o2[0]+tx2*(u-T.uFork)+nx2*(d-4.15),o2[1]+ty2*(u-T.uFork)+ny2*(d-4.15)];
 const F2={W:W2,P:(u,d,z)=>{const w=W2(u,d);return [w[0],z,-w[1]];},O:(du,dd,dz)=>[tx2*du+nx2*dd,dz,-(ty2*du+ny2*dd)]};
 tube(F2,T.uFork,-125,4.15,8.0,{kerbR:true});                                       // sağ kol: Theodor-Heuss-Str. / Hauptbahnhof
 // çatal: sağ kolun dönmesiyle dış duvarda açılan kama boşluğu (zemin, tavan, duvar, bordür)
 {const u0=T.uFork,z=zr(u0),l=Lin(u0),Bu=u0-3.85*s2,Bd=4.15+3.85*c2,A=[u0,4.15],C=[u0,8.0],B=[Bu,Bd],q=(p,h)=>P(p[0],p[1],z+h),tv=d=>tvN(d);
  RI.quad(q(A,0),q(C,0),q(B,0),q(B,0),l,[[tv(4.15),u0/AL],[tv(8),u0/AL],[tv(Bd),Bu/AL],[tv(Bd),Bu/AL]],UP);
  CI.quad(q(A,CH),q(C,CH),q(B,CH),q(B,CH),l*0.32,null,[0,-1,0]);
  const inn=F.O(0,-1,-0);PI.quad(q(C,0),q(B,0),q(B,3.5),q(C,3.5),l,[[0,0],[0.4,0],[0.4,1],[0,1]],inn);CI.quad(q(C,3.5),q(B,3.5),q(B,CH),q(C,CH),l*0.45,null,inn);
  const Ck=[u0,7.55],Bk=[Bu+0.45*s2,Bd-0.45*c2];CI.quad(q(C,0.2),q(B,0.2),q(Bk,0.2),q(Ck,0.2),l*0.75,null,UP);CI.quad(q(Ck,-0.02),q(Bk,-0.02),q(Bk,0.2),q(Ck,0.2),l*0.6,null,inn);}
 // orta duvar üstü kapak (iki tüp arası, görünmez yüzeyleri kapatır)
 CI.quad(P(0,MID0,zc),P(-78,MID0,zr(-78)+CH),P(-78,MID1,zr(-78)+CH),P(0,MID1,zc),0.2,null,UP);
 // jet fanlar: ağızdan ~22 m içeride, her tüpte iki silindir (duvar-tavan köşesine yakın)
 {const fan=new THREE.CylinderGeometry(0.42,0.42,3.4,14,1,true).rotateZ(-Math.PI/2).translate(-1.7,0,0),cap=new THREE.CircleGeometry(0.4,14).rotateY(Math.PI/2),
   ring=new THREE.CylinderGeometry(0.46,0.46,0.12,14,1,true).rotateZ(-Math.PI/2);
  for(const [d0,d1] of [[T.dS,MID0],[MID1,T.dN]])for(const dd of [d0+1.9,d1-1.9]){const u=-45,zz=zr(u)+CH-0.62,l=Lin(u);
   MI.geo(fan,F,u,dd,zz,()=>l*0.75);for(const e of [0,-3.4]){MI.geo(ring,F,u+e,dd,zz,()=>l*0.5);MI.geo(e===0?cap:cap.clone().rotateY(Math.PI),F,u+e+(e===0?0.01:-0.01),dd,zz,()=>0.16);}
   for(const e of [-0.6,-2.8])MI.geo(new THREE.BoxGeometry(0.06,0.2,0.5),F,u+e,dd,zz+0.5,()=>l*0.5);}}
 // acil durum: kaçış yolu işaretleri her 25 m (dış duvar, 1.2 m), güney tüpte acil telefon nişi (turuncu çerçeve — EMİN DEĞİL)
 const emSign=(fr,u,d,sg,z,k,w,h)=>{const a=u+sg*w/2,b=u-sg*w/2;EM.quad(fr.P(a,d+sg*0.02,z),fr.P(b,d+sg*0.02,z),fr.P(b,d+sg*0.02,z+h),fr.P(a,d+sg*0.02,z+h),1,emUV(k),fr.O(0,sg,0));};
 for(let u=-12.5;u>UT;u-=25){emSign(F,u,T.dS,1,zr(u)+1.1,0,0.7,0.35);if(u>T.uFork)emSign(F,u,T.dN,-1,zr(u)+1.1,0,0.7,0.35);else if(u>-125)emSign(F2,u,8.0,-1,zr(u)+1.1,0,0.7,0.35);}
 {const u=-47,d=T.dS,z=zr(u),l=Lin(u);bx(MI,F,u-0.75,u+0.75,d,d+0.04,z+0.2,z+2.5,lin(0xd2691e).multiplyScalar(l),{});
  MI.quad(P(u+0.6,d+0.045,z+0.2),P(u-0.6,d+0.045,z+0.2),P(u-0.6,d+0.045,z+2.35),P(u+0.6,d+0.045,z+2.35),0.05,null,F.O(0,1,0));
  emSign(F,u,d+0.04,1,z+2.65,1,0.45,0.45);emSign(F,u-1.2,d,1,z+1.3,2,0.35,0.35);}
 // çatal burnu: çarpma yastığı (sarı, siyah şevronlu) + beton burun
 {const z=zr(T.uFork),l=Lin(T.uFork);bx(CI,F,T.uFork-1.5,T.uFork,3.85,4.45,z,z+CH,l*0.8,{});
  const yl=lin(0xe8b417).multiplyScalar(0.9);bx(MI,F,T.uFork,T.uFork+2.2,3.72,4.58,z,z+0.95,yl,{top:lin(0x8a8c8e)});for(let k=0;k<5;k++)bx(MI,F,T.uFork+0.15+k*0.42,T.uFork+0.2+k*0.42,3.7,4.6,z+0.05,z+0.97,0.08,{noTop:false});
  for(let k=0;k<4;k++)MI.quad(P(T.uFork+2.205,3.72+k*0.215,z+0.15),P(T.uFork+2.205,3.72+k*0.215+0.1,z+0.15),P(T.uFork+2.205,3.72+k*0.215+0.2,z+0.85),P(T.uFork+2.205,3.72+k*0.215+0.1,z+0.85),0.012,null,F.O(1,0,0));}

 /* --- YÖN TABELALARI: alüminyum çerçeve, arka plaka, takviye profilleri, taşıyıcılar --- */
 const signPanel=(mat,uc,dc,zb,w,h,hang)=>{const g=new THREE.PlaneGeometry(w,h),m=new THREE.Mesh(g,mat),p=P(uc+0.002,dc,zb+h/2);m.position.set(p[0],p[1],p[2]);
  m.rotation.y=Math.atan2(tx,-ty);m.renderOrder=3;m.castShadow=true;m.receiveShadow=true;scene.add(m);
  const l=uc<0?Lin(uc):1,G=uc<0?MI:MO,fc=0.75*l,bc=0.45*l,f=0.035;
  bx(G,F,uc-0.05,uc+0.012,dc-w/2-f,dc-w/2,zb-f,zb+h+f,fc,{});bx(G,F,uc-0.05,uc+0.012,dc+w/2,dc+w/2+f,zb-f,zb+h+f,fc,{});
  bx(G,F,uc-0.05,uc+0.012,dc-w/2,dc+w/2,zb+h,zb+h+f,fc,{});bx(G,F,uc-0.05,uc+0.012,dc-w/2,dc+w/2,zb-f,zb,fc,{bottom:true});
  G.quad(P(uc-0.05,dc-w/2,zb),P(uc-0.05,dc+w/2,zb),P(uc-0.05,dc+w/2,zb+h),P(uc-0.05,dc-w/2,zb+h),bc,null,F.O(-1,0,0));
  for(const hz of [0.25,0.75])bx(G,F,uc-0.13,uc-0.05,dc-w/2+0.05,dc+w/2-0.05,zb+h*hz-0.04,zb+h*hz+0.04,bc,{bottom:true});
  if(hang==='wall')for(const hz of [0.25,0.75])for(const s of [-1,1])bx(G,F,uc-0.25,uc-0.13,dc+s*w*0.3-0.04,dc+s*w*0.3+0.04,zb+h*hz-0.04,zb+h*hz+0.04,bc,{bottom:true});
  if(hang==='ceil'){const cz=zr(uc)+CH;bx(G,F,uc-0.11,uc-0.03,dc-w/2,dc+w/2,cz-0.12,cz,bc,{});for(const s of [-1,1])bx(G,F,uc-0.1,uc-0.06,dc+s*w*0.35-0.02,dc+s*w*0.35+0.02,zb+h,cz-0.12,bc,{});}
  return m;};
 // ana tabela: portal kirişinde, bizim ağzın üstünde (fotoğraf 1: alt kenarı kiriş altına yakın, üstü çite taşar); aynısı içeride çataldan önce
 signPanel(MSG,0.28,3.6,zc+0.05,6.0,1.75,'wall');

 /* --- REFÜJ DONANIMI: çift kollu sokak lambaları, otopark yönlendirme tabelası --- */
 for(const uc of [22,58]){const z=zr(uc)+0.13,dc=-0.15;
  MO.geo(new THREE.CylinderGeometry(0.075,0.13,10,10),F,uc,dc,z+5,()=>0.33);
  for(const s_ of [-1,1]){const arm=new THREE.CylinderGeometry(0.04,0.05,1.7,6).rotateX(Math.PI/2);MO.geo(arm,F,uc,dc+s_*0.85,z+9.95,()=>0.33);
   const lum=new THREE.SphereGeometry(1,12,6);lum.scale(0.36,0.07,0.22);MO.geo(lum,F,uc,dc+s_*1.75,z+9.92,(X,Y)=>Y<0?[0.55,0.55,0.52]:0.3);}}
 {const uc=34,dc=-0.15,z=zr(uc)+0.13,w=1.45,h=1.8,zb_=z+2.4;
  MO.geo(new THREE.CylinderGeometry(0.06,0.06,zb_+h-z-0.1,8),F,uc-0.06,dc,(z+zb_+h-0.1)/2,()=>0.3);
  SG.quad(P(uc,dc-w/2,zb_),P(uc,dc+w/2,zb_),P(uc,dc+w/2,zb_+h),P(uc,dc-w/2,zb_+h),1,pkUV(0,0,256,320),F.O(1,0,0));
  MO.quad(P(uc-0.01,dc-w/2,zb_),P(uc-0.01,dc+w/2,zb_),P(uc-0.01,dc+w/2,zb_+h),P(uc-0.01,dc-w/2,zb_+h),0.3,null,F.O(-1,0,0));}

 /* --- mesh'ler --- */
 RO.mesh(MT.roadO,false,true);RI.mesh(MT.roadI,false,true);CO.mesh(MT.concO,true,true);CI.mesh(MT.concI,true,true);PI.mesh(MT.panel,true,true);
 MO.mesh(MT.metal,true,true);MI.mesh(MT.metalI,true,true);DO.mesh(MT.decO,false,true,4);DI.mesh(MT.decI,false,true,4);
 LP.mesh(MT.lamp,false,false);KO.mesh(MT.clad,true,true);TF.mesh(MT.turf,true,true);PO.mesh(MT.paintO,false,true,4);PIn.mesh(MT.paintI,false,true,4);MKO.mesh(MT.marksO,false,true,4);MKI.mesh(MT.marksI,false,true,4);SG.mesh(MPK,true,true);BK.mesh(MT.blk,false,false);GR.mesh(MT.grass,true,true);EM.mesh(MT.em,false,false);
 {const iM=(geo,list,h0)=>{const im=new THREE.InstancedMesh(geo,MT.metalInst,list.length),m4=new THREE.Matrix4();list.forEach((p,i)=>{m4.makeTranslation(p[0],p[2]+h0,-p[1]);im.setMatrixAt(i,m4);});
   geo.computeBoundingSphere();let cx=0,cy=0,cz=0;for(const p of list){cx+=p[0];cy+=p[2];cz-=p[1];}cx/=list.length;cy/=list.length;cz/=list.length;let r=0;for(const p of list)r=Math.max(r,Math.hypot(p[0]-cx,p[2]-cy,-p[1]-cz));
   geo.boundingSphere=new THREE.Sphere(new THREE.Vector3(cx,cy,cz),r+2);im.castShadow=true;im.receiveShadow=true;scene.add(im);LANDMARKS.stats.tris+=list.length*geo.attributes.position.count/3;LANDMARKS.stats.tunnelTris+=list.length*geo.attributes.position.count/3;
   const col=new THREE.Color(0.48,0.5,0.51);for(let i=0;i<list.length;i++)im.setColorAt(i,col.clone().multiplyScalar(0.85+0.2*jit(i*1.3)));im.instanceColor.needsUpdate=true;return im;};
  const barG=new THREE.BoxGeometry(0.018,0.9,0.018).toNonIndexed();iM(barG,BARS,0.61);iM(new THREE.BoxGeometry(0.05,1.12,0.05).toNonIndexed(),POSTS,0.56);}

 /* --- arazi: rampa ve ağız çevresinde DGM yüzeyi yolun altına indirilir (yalnız görüntü; hAt değişmez),
     üstüne aynı zemin malzemesiyle (DOP20 + detay) "kapak" şeritleri konur: ağız üstü çimli kapak ve duvar dışındaki kenar şeritleri. --- */
 {const ga=ground.geometry.attributes.position,cx=(X0+X1)/2,cy=(Y0+Y1)/2;let nLow=0;
  const xtra=u=>u<T.uFork?(T.uFork-u)*Math.tan(0.245)+1.5:0;   // sağ kol (kuzeye sapan tüp) için ek genişlik
  for(let i=0;i<ga.count;i++){const x=ga.getX(i)+cx,y=ga.getY(i)+cy,rx=x-T.ox,ry=y-T.oy,u=rx*tx+ry*ty,d=rx*nx+ry*ny;
   if(u>=UT-3&&u<=T.uEnd-1&&d>=T.dS-3.2&&d<=T.dN+3.2+xtra(u)){ga.setZ(i,Math.min(ga.getZ(i),zr(Math.min(u,T.uEnd))-0.6));nLow++;}}
  ga.needsUpdate=true;ground.geometry.computeVertexNormals();T.loweredVerts=nLow;
  const pos=[],uv=[];const GWs=X1-X0,GHs=Y1-Y0;
  const lid=(u0,u1,d0,d1,zf,step=1)=>{const D0=typeof d0==='function'?d0:()=>d0,D1=typeof d1==='function'?d1:()=>d1;
   const nu=Math.max(1,Math.round((u1-u0)/step)),nd=Math.max(1,Math.round((D1(u0)-D0(u0))/step)),q=[];
   for(let j=0;j<=nd;j++)for(let i=0;i<=nu;i++){const u=u0+(u1-u0)*i/nu,d=D0(u)+(D1(u)-D0(u))*j/nd,w=W(u,d);q.push([w[0],zf(u,d,hAt(w[0],w[1])),w[1]]);}
   for(let j=0;j<nd;j++)for(let i=0;i<nu;i++)for(const k of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){const v=q[(j+k[1])*(nu+1)+i+k[0]];pos.push(v[0],v[1],-v[2]);uv.push((v[0]-X0)/GWs,(v[2]-Y0)/GHs);}};
  // ağız arkasında hafif yükselen çimli tümsek (portal alnının üst kenarına kadar), batıya ve yanlara doğru araziye iner
  const berm=(u,d)=>ztop-0.01-0.22*Math.max(0,-u-0.9)-0.3*Math.max(0,Math.abs(d-(T.dS+T.dN)/2)-(T.dN-T.dS)/2-0.6);
  const zTop=(u,d,h)=>Math.max(h,zr(u)+CH+0.35,berm(u,d))+0.02;
  lid(-82,0,T.dS-6,u=>T.dN+6+xtra(u),zTop,1.0);
  lid(UT-6,-82,T.dS-6,u=>T.dN+6+xtra(u),zTop,2.0);                                                   // tüplerin derin kısmı (arazi altında; kesit kapanır)                // tünel üstü kapak (ağız üstü çimli kapak dahil)
  lid(0,T.uEnd+1,T.dN,T.dN+6,(u,d,h)=>Math.max(h,rimN(u))+0.02);                                      // kuzey kenar şeridi
  lid(0,T.uEnd+1,T.dS-6,T.dS,(u,d,h)=>Math.max(h,rimS(u))+0.02);                                      // güney kenar şeridi
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  const pa=g.attributes.position.array;for(let t=0;t<pa.length;t+=9){const ax=pa[t+3]-pa[t],az=pa[t+5]-pa[t+2],bx_=pa[t+6]-pa[t],bz=pa[t+8]-pa[t+2];if(az*bx_-ax*bz<0){for(let k=0;k<3;k++){const tmp=pa[t+3+k];pa[t+3+k]=pa[t+6+k];pa[t+6+k]=tmp;}const ua=g.attributes.uv.array,tu=t/9*6;for(let k=0;k<2;k++){const tmp=ua[tu+2+k];ua[tu+2+k]=ua[tu+4+k];ua[tu+4+k]=tmp;}}}
  g.computeVertexNormals();g.computeBoundingSphere();
  const m=new THREE.Mesh(g,groundMat);m.receiveShadow=true;m.castShadow=true;scene.add(m);T.lid=m;}
 // diğer bölümler (CHARLOTTENPLATZ) aynı dokuları/malzemeleri yeniden kullanır
 T.shared={asphTex,concTex,panelTex,macroTex,atlasTex,cuv,paintTex,marksTex,mkuv,cladTex,grassTex,emTex,emUV,MT,GB,bx,lin,patch,std,toC,signMat,SFONT,mkCv,toTex,soft,grain,wobble,walk,CW,CV,AW,AL};
}

/* ======================= CHARLOTTENPLATZ (kavşak yüzeyi + çizgiler, B14 alt geçidi, Stadtbahn rampası ve girişi, sokak mobilyası) =======================
 KAYNAKLAR / ÖLÇÜLER
 - Yol ve ada sınırları: DOP20 (5 px/m) üzerinden elle sayısallaştırıldı (±0.5–1 m; ağaç altında kalan Planie GB bordürü ±2 m).
 - Yol çizgileri: DOP20'den otomatik çıkarıldı (beyaz piksel → bileşen → doğru/nokta/dikdörtgen/ok sınıfı; kesik çizgi parçaları birleştirildi).
   Genişlik sınıfı 0.12 / 0.25 / 0.5 m (DOP20 0.2 m pikselde tam genişlik ölçülemez → Alman normlarına yuvarlandı). Ok TİPİ (düz/sol/sağ) ayırt edilemedi → hepsi düz ok.
   Gölgede kalan çizgilerin bir kısmı eksik; araç tavanından gelen hatalı birkaç iz kalmış olabilir.
 - B14 çukuru (Hauptstätter Str. → Charlottenplatz altı): DGM1 kesitlerinden. Eksen 47°, duvarlar d −14.9 / +11.3, iki taşıt yolu (GD yolu 0.8–1 m yüksekte),
   ağız kenarı DGM'de yay biçimli (u≈29–40 m) → yay biçimli portal alnı. Tünel içi (tavan 5 m, orta duvar, lambalar) VARSAYIM.
 - Stadtbahn rampası (Charlottenstraße ortası): DGM1 (eksen −34.7°, iç genişlik 7.6 m, eğim %6.9), DOP20'de 13 ışık lameli; iki hat, katener VARSAYIM.
 - Waisenhaus doğusundaki rampa: DGM1'de 4.4 m genişlik, %6.5 eğim, güney ucunda 4.7 m derinlik; DOP20'de 4 bölmeli cam saçak. Stadtbahn girişi olduğu EMİN DEĞİL.
 - Çimli adadaki D biçimli yapı (159–171, −164…−174): DOP20'de düz gri üst, DGM'de çukur yok → havalandırma/acil çıkış yapısı varsayıldı (EMİN DEĞİL).
 - Tabela içerikleri (B14/B27/B10 hedefleri) ve direk yerleri EMİN DEĞİL — Eren'in fotoğraflarıyla düzeltilmeli. */
const CHARLOTTENPLATZ_DATA={"road":[34.8,-80.0,64.0,-92.0,80.0,-101.0,92.0,-109.0,102.0,-117.0,110.0,-124.0,118.0,-131.0,127.0,-136.0,136.0,-139.0,141.0,-137.0,146.0,-131.0,150.0,-122.0,153.0,-116.0,155.0,-106.0,198.0,-108.0,198.0,-131.0,192.5,-150.0,188.5,-159.0,184.5,-168.0,180.5,-176.0,176.0,-195.0,169.0,-197.0,164.0,-200.0,161.0,-206.0,161.0,-213.0,164.0,-218.0,172.0,-221.0,178.0,-225.0,176.0,-229.0,170.0,-232.0,167.0,-237.0,170.0,-245.0,176.0,-252.0,183.6,-259.6,245.3,-302.2,241.5,-307.7,193.5,-274.4,188.4,-281.6,236.5,-314.9,231.5,-322.1,182.2,-288.0,174.0,-282.3,168.5,-278.4,143.0,-263.0,136.0,-262.0,126.0,-270.0,121.18,-278.95,120.7,-277.41,120.08,-275.88,120.03,-274.46,120.83,-272.14,120.95,-270.54,120.9,-269.13,121.02,-267.53,120.97,-266.12,120.58,-265.07,120.19,-264.02,119.8,-262.97,119.24,-262.11,118.68,-261.25,117.95,-260.56,117.22,-259.88,116.49,-259.2,115.59,-258.7,114.68,-258.2,113.61,-257.88,112.37,-257.75,111.13,-257.62,109.71,-257.67,108.13,-257.9,106.54,-258.13,104.11,-259.28,103.04,-259.99,102.3,-260.0,98.0,-258.0,86.0,-252.0,70.0,-245.0,45.0,-234.0,35.0,-229.0,35.0,-217.0,60.0,-231.0,86.0,-246.0,93.0,-247.5,100.0,-248.5,106.0,-247.0,110.0,-245.0,112.5,-237.5,114.2,-230.0,115.0,-220.0,116.7,-210.8,118.0,-205.0,118.0,-200.0,114.0,-193.0,109.0,-186.0,104.0,-178.0,96.0,-168.0,90.0,-161.0,83.0,-153.0,78.0,-145.0,73.0,-135.0,67.0,-125.0,60.0,-114.0,50.0,-104.0,28.6,-95.0],"rf":[1,1,1,1,1,1,1,1,1,1,1,1,1,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0],"holes":[{"k":"grass","p":[83.0,-123.0,91.0,-126.0,102.5,-137.5,110.0,-146.0,116.0,-155.0,119.0,-162.0,117.5,-166.5,114.5,-167.5,112.0,-165.0,108.5,-160.0,102.5,-152.5,95.0,-142.5,87.5,-131.0]},{"k":"grass","p":[116.5,-145.0,131.0,-145.0,144.0,-146.5,140.0,-158.0,137.0,-172.0,130.0,-172.0,125.0,-160.0]},{"k":"grass","p":[165.0,-131.0,198.5,-131.0,196.0,-140.0,192.0,-150.0,187.5,-158.75,183.75,-167.5,180.0,-175.0,175.0,-182.5,168.75,-187.5,160.0,-190.6,151.0,-190.0,148.75,-182.5,149.4,-172.5,151.0,-162.5,153.75,-152.5,158.75,-141.0]},{"k":"pave","p":[133.0,-219.0,137.0,-219.0,139.0,-222.5,137.0,-226.0,133.0,-226.0,131.0,-222.5]},{"k":"grass","p":[122.0,-224.0,126.5,-224.0,128.0,-233.0,124.0,-234.0]},{"k":"grass","p":[116.0,-238.0,124.0,-236.5,118.5,-244.0]},{"k":"grass","p":[134.0,-245.5,140.5,-247.0,136.0,-258.0,131.5,-257.0]},{"k":"pave","p":[135.0,-206.5,137.5,-206.5,137.5,-214.0,135.0,-214.0]},{"k":"pave","p":[144.0,-215.0,147.5,-215.0,147.5,-224.0,144.0,-224.0]},{"k":"grass","p":[150.0,-202.5,159.0,-200.5,156.0,-210.0]}],"ml":[[0.12,35.53,-84.63,33.5,-83.71],[-0.25,43.03,-94.07,43.9,-92.14,44.44,-90.84,45.3,-88.9],[0.25,41.73,-90.43,38.93,-89.23],[0.25,64.36,-92.68,63.24,-92.08],[0.25,41.25,-93.58,40.05,-93.15],[0.25,37.73,-94.92,36.36,-94.21],[-0.25,46.65,-95.81,47.36,-94.23,47.52,-93.91,48.92,-90.71],[0.12,35.08,-97.16,32.35,-95.98],[0.12,38.52,-98.65,37.12,-98.04],[0.25,44.22,-101.16,45.27,-98.89],[0.25,70.81,-100.99,69.26,-100.06],[0.25,48.0,-102.75,48.99,-100.45],[0.25,73.35,-102.72,71.75,-101.66],[0.25,75.77,-104.37,74.26,-103.37],[0.25,54.32,-106.06,51.74,-104.82],[0.12,73.11,-106.68,70.59,-104.96],[0.25,78.22,-106.3,76.82,-105.23],[0.25,62.31,-107.29,59.86,-105.56],[0.25,160.05,-107.07,158.42,-106.52],[0.12,64.27,-107.35,63.28,-106.73],[0.25,80.51,-108.03,79.1,-106.97],[0.12,179.89,-109.64,180.58,-107.46],[0.25,59.48,-109.32,57.09,-107.71],[0.25,187.1,-108.89,187.86,-107.76],[0.12,78.08,-110.52,75.48,-108.53],[0.25,82.87,-110.0,81.38,-108.8],[0.12,66.6,-111.41,64.67,-109.33],[0.25,158.16,-110.57,156.71,-109.83],[0.12,70.11,-111.68,67.85,-109.97,67.45,-109.76,66.34,-108.85],[0.25,85.17,-112.03,83.78,-110.74],[-0.12,172.34,-115.22,170.04,-114.16,168.5,-113.48,166.97,-112.76,165.43,-112.09,163.12,-111.07],[0.25,64.0,-113.21,61.9,-111.3],[0.12,82.81,-114.41,80.5,-112.49],[0.25,87.39,-113.93,85.96,-112.69],[0.25,70.38,-116.04,68.57,-113.65],[0.25,158.01,-114.83,158.54,-113.67],[0.25,187.48,-114.27,186.24,-114.49],[0.25,154.86,-115.77,153.63,-115.19],[0.25,67.84,-117.94,66.17,-115.65],[0.25,87.38,-118.41,85.06,-116.35],[0.12,101.32,-116.88,100.54,-116.25],[0.25,77.88,-117.32,78.9,-116.6],[0.25,91.87,-118.1,90.44,-116.83],[0.25,187.73,-118.27,187.94,-117.07],[0.12,73.55,-120.66,72.05,-118.54],[0.25,152.93,-119.25,151.71,-118.64],[0.25,93.93,-120.21,92.59,-118.87],[0.25,187.3,-120.17,186.1,-120.33],[0.25,71.23,-122.95,69.53,-120.48],[0.25,91.87,-122.93,89.45,-120.55],[0.25,75.99,-121.75,75.12,-120.56],[0.25,194.59,-121.89,195.91,-120.91],[0.25,96.02,-122.32,94.75,-121.1],[0.25,91.98,-125.23,90.34,-123.56,88.72,-121.88],[-0.25,171.89,-124.13,170.0,-123.33,168.76,-122.77,166.88,-121.94],[0.12,152.5,-123.3,152.73,-122.11],[-0.12,162.28,-129.09,163.21,-126.98,163.84,-125.57,164.46,-124.17,165.39,-122.05],[0.25,85.41,-123.54,85.82,-122.4],[0.25,161.08,-127.58,162.09,-125.38,163.05,-123.17],[-0.25,167.12,-126.71,168.41,-123.86],[0.12,82.08,-125.91,81.32,-124.49],[0.12,150.07,-125.46,151.09,-124.49],[0.25,95.92,-127.28,93.74,-124.87],[0.12,195.1,-125.89,192.16,-124.75],[0.12,170.64,-126.07,171.05,-125.08],[0.25,75.55,-126.44,74.29,-125.22],[0.25,74.44,-128.01,72.87,-125.52],[-0.25,82.84,-129.34,81.22,-126.75],[0.25,174.91,-128.56,176.02,-127.78],[0.12,168.91,-130.1,169.7,-128.1],[0.25,85.82,-129.18,84.65,-128.48],[0.25,80.32,-131.09,78.75,-128.67],[-0.25,99.84,-131.99,97.86,-129.54],[0.25,77.74,-132.87,76.17,-130.45],[0.25,86.12,-134.29,84.54,-131.88],[0.25,149.67,-135.48,151.59,-133.17],[0.25,75.47,-134.86,74.45,-133.43],[-0.25,83.75,-136.27,82.01,-133.56],[0.25,103.43,-136.75,101.66,-134.33],[0.25,81.13,-138.08,79.55,-135.67],[-0.25,116.72,-138.45,114.5,-137.71,112.27,-137.0],[0.25,126.91,-138.47,125.05,-137.58,123.12,-136.86],[0.25,78.66,-139.72,77.04,-137.21],[0.25,89.69,-139.71,88.01,-137.22],[0.25,145.33,-139.54,147.67,-137.66],[-0.25,139.89,-145.58,140.78,-143.35,141.35,-141.86,141.95,-140.38,142.82,-138.15],[-0.25,132.12,-139.16,130.11,-138.86,128.09,-138.54],[-0.25,87.16,-141.46,85.49,-138.91],[0.25,135.12,-139.06,133.71,-139.16],[0.12,106.93,-141.88,105.12,-139.28],[-0.25,136.69,-145.18,137.57,-142.96,138.12,-141.47,139.03,-139.27],[-0.12,133.08,-144.69,134.04,-142.21,134.95,-139.72],[-0.25,84.47,-143.12,82.71,-140.49],[0.12,114.5,-141.69,113.34,-140.84],[0.12,125.51,-142.48,122.69,-141.32],[0.25,93.01,-144.83,91.32,-142.28],[-0.12,118.84,-144.41,116.06,-142.76],[-0.25,131.28,-143.79,128.3,-143.27],[0.25,90.47,-146.52,88.85,-143.93],[0.12,114.7,-145.7,114.06,-144.52],[0.25,87.8,-148.17,86.02,-145.56],[0.25,116.82,-147.12,115.78,-146.31],[0.25,96.24,-149.74,94.75,-147.47],[0.12,82.19,-151.05,80.81,-148.64],[-0.25,93.84,-151.61,92.1,-148.9],[-0.25,91.15,-153.21,89.37,-150.59],[0.25,99.68,-155.11,98.11,-152.69],[0.25,97.09,-156.71,95.53,-154.28],[0.12,151.58,-157.67,152.51,-154.5],[0.12,120.45,-155.93,119.69,-154.71],[0.25,94.63,-158.55,92.9,-155.9],[0.12,88.13,-157.13,88.93,-156.33],[0.12,121.72,-158.08,120.92,-156.89],[0.12,91.99,-160.25,90.47,-157.52],[0.25,102.24,-158.97,101.37,-157.71],[0.12,100.46,-161.93,98.76,-159.26],[0.25,103.28,-160.4,102.32,-159.47],[-0.25,97.94,-163.67,96.23,-161.15],[0.25,123.27,-162.6,122.47,-161.36],[-0.25,106.33,-165.48,104.63,-162.81],[0.25,103.87,-167.12,102.24,-164.61],[0.25,121.09,-166.9,120.17,-165.26],[0.25,101.52,-169.09,99.74,-166.41],[0.25,120.31,-172.29,119.29,-170.29,118.63,-168.95,117.53,-166.99],[0.25,109.72,-170.69,108.07,-168.12],[0.25,148.34,-170.91,149.24,-168.08],[0.25,140.14,-169.94,140.94,-168.62],[0.25,139.98,-172.54,140.32,-171.32],[0.25,109.39,-175.64,108.15,-173.77,106.9,-171.9,106.69,-171.51,105.56,-169.86],[0.12,103.76,-177.05,102.11,-175.09,100.52,-173.09],[0.25,108.14,-179.28,106.73,-177.0],[0.25,111.24,-181.34,109.99,-179.37,108.74,-177.4],[-0.25,134.95,-185.07,133.67,-182.87,132.86,-181.38,132.04,-179.89,130.84,-177.64,130.71,-177.46,130.05,-176.26],[0.25,137.29,-186.3,136.26,-184.37,135.53,-183.11,134.8,-181.84,134.11,-180.56,133.07,-178.63],[0.25,129.07,-181.52,127.66,-178.92],[0.25,112.78,-180.86,111.82,-179.74],[-0.12,117.02,-185.35,118.4,-181.86],[0.25,174.3,-184.5,175.85,-182.07],[-0.25,116.45,-196.88,117.29,-194.64,117.92,-193.17,118.51,-191.68,119.1,-190.2,119.69,-188.72,120.28,-187.23,120.88,-185.75,121.73,-183.51],[0.25,132.07,-186.83,130.51,-184.09],[0.25,128.08,-186.43,127.3,-184.99],[0.25,137.28,-187.73,136.16,-185.97],[-0.25,118.24,-200.88,119.08,-198.72,119.64,-197.28,120.18,-195.83,120.79,-194.41,121.34,-192.96,121.91,-191.53,122.51,-190.1,123.07,-188.66,123.9,-186.5],[0.25,129.52,-189.1,128.84,-187.52],[-0.25,144.83,-199.34,143.67,-197.43,142.93,-196.13,142.17,-194.85,141.45,-193.54,140.71,-192.25,139.95,-190.96,138.79,-189.04],[0.25,134.92,-192.09,133.54,-189.48],[0.25,147.35,-191.2,147.63,-189.57],[0.25,169.5,-190.7,170.5,-189.7],[0.25,130.92,-191.35,130.22,-190.18],[0.25,123.69,-191.62,122.87,-190.58],[0.25,154.47,-192.01,155.22,-190.56],[0.25,167.47,-193.01,168.61,-191.87],[0.25,146.98,-194.17,147.18,-192.34],[0.25,125.46,-193.8,124.37,-192.62],[0.25,132.52,-194.24,131.83,-193.06],[0.25,170.99,-195.13,172.33,-193.79],[0.25,165.22,-195.16,166.54,-193.99],[0.25,122.22,-195.43,121.36,-194.42],[-0.25,137.89,-197.31,136.42,-194.63],[0.25,127.38,-195.9,126.42,-194.76],[0.25,133.86,-196.69,133.08,-195.26],[0.25,154.71,-195.3,152.97,-196.09],[0.25,146.61,-197.19,146.77,-195.36],[0.25,162.81,-197.14,164.37,-196.02],[0.25,124.16,-197.53,123.1,-196.5],[0.25,151.93,-196.48,150.2,-197.27],[0.12,129.84,-197.78,128.61,-196.81],[0.25,135.19,-199.15,134.42,-197.82],[0.25,161.91,-197.91,160.37,-198.67],[0.25,135.08,-200.53,132.48,-199.34],[0.25,159.37,-199.38,157.82,-200.14],[0.12,140.87,-202.52,139.24,-199.73],[0.25,136.66,-201.66,135.86,-200.23],[-0.25,149.98,-208.37,148.81,-206.4,148.07,-205.07,147.31,-203.74,146.54,-202.43,145.39,-200.45],[0.12,129.45,-201.96,127.71,-200.68],[0.25,124.31,-202.69,123.84,-201.51],[0.12,122.12,-205.09,120.8,-202.25],[0.12,138.08,-204.31,137.26,-202.72],[0.12,134.76,-204.99,132.11,-203.67],[0.12,119.49,-206.5,118.3,-203.9],[0.12,125.86,-205.52,125.1,-204.1],[0.12,131.44,-207.1,131.44,-205.9],[0.12,143.72,-207.69,142.63,-205.82],[0.25,127.3,-208.41,126.49,-206.8],[0.12,152.89,-207.26,151.05,-207.98],[0.25,124.89,-210.71,123.47,-207.91],[0.25,141.1,-209.58,140.25,-208.09],[0.25,131.37,-210.1,131.41,-208.9],[0.12,122.23,-212.13,120.87,-209.32],[0.25,128.65,-210.98,127.86,-209.46],[-0.25,146.73,-213.08,145.21,-210.35],[0.25,156.26,-210.77,154.65,-210.7],[0.25,142.47,-212.14,141.63,-210.64],[0.12,131.34,-213.1,131.42,-211.7],[0.25,129.99,-213.55,129.3,-212.17],[0.25,141.29,-214.49,141.22,-212.89],[0.25,117.6,-214.51,117.22,-213.29],[0.25,127.66,-215.92,126.19,-213.25],[0.25,143.84,-214.57,142.99,-213.16],[0.25,125.1,-217.5,123.62,-214.74],[0.12,156.5,-215.31,155.1,-214.89],[0.25,131.34,-216.15,130.74,-214.93],[0.25,137.39,-218.89,137.62,-215.7],[0.25,119.65,-216.36,118.45,-215.94],[0.25,149.72,-218.49,148.34,-215.88],[0.25,141.19,-219.5,141.26,-217.3],[0.25,132.72,-218.64,132.03,-217.46],[0.25,122.48,-219.15,121.6,-217.57],[0.12,130.23,-220.15,129.12,-218.68],[0.12,37.69,-221.32,35.94,-220.04],[0.25,128.14,-222.79,126.65,-220.13],[0.25,152.28,-222.91,151.12,-220.89],[0.25,43.01,-223.48,40.11,-222.08],[0.25,141.39,-225.15,141.29,-223.15],[0.12,160.53,-225.5,160.39,-224.09],[0.12,173.7,-225.91,170.69,-225.14],[-0.12,131.38,-227.85,129.74,-225.27],[0.25,49.89,-226.51,48.67,-226.13],[0.25,51.5,-226.69,50.3,-226.75],[0.25,128.52,-228.85,127.59,-227.29],[0.12,54.46,-228.47,51.98,-227.8],[0.25,139.69,-230.6,138.66,-228.32],[0.25,175.8,-228.69,174.67,-228.26],[0.12,168.65,-229.92,167.95,-228.48,167.7,-227.9,166.84,-226.34],[-0.25,121.5,-231.09,119.19,-230.16,117.64,-229.56,115.32,-228.64],[0.25,137.06,-231.33,135.44,-228.94],[0.25,122.02,-231.13,122.48,-229.35],[-0.25,142.27,-232.3,141.75,-229.29],[0.12,168.37,-232.86,167.49,-231.06,166.58,-229.26],[0.25,50.26,-230.25,49.22,-229.43],[0.25,130.13,-231.36,129.08,-229.75],[0.12,161.87,-232.52,160.7,-230.5],[0.25,134.77,-233.09,133.86,-231.72],[0.25,141.49,-233.24,140.6,-231.65],[0.12,120.11,-234.27,117.94,-233.37,116.48,-232.79,114.28,-231.94],[0.12,121.87,-232.98,119.89,-232.32],[0.25,131.73,-233.81,130.85,-232.41],[0.25,126.75,-236.91,127.1,-234.12],[0.25,140.31,-236.7,138.73,-234.08],[0.25,66.46,-235.23,65.07,-234.55],[0.25,143.23,-235.78,142.3,-234.42],[0.12,125.81,-236.37,124.49,-234.71],[0.25,133.32,-236.21,132.46,-235.01],[0.12,137.86,-237.93,136.28,-235.51],[0.12,161.29,-237.91,160.46,-236.73],[0.25,144.82,-238.35,143.89,-236.91],[-0.25,133.3,-245.9,131.86,-244.13,130.93,-242.92,130.02,-241.71,129.06,-240.53,128.1,-239.34,126.67,-237.56],[-0.25,137.06,-245.74,135.43,-243.82,134.34,-242.54,133.29,-241.24,132.18,-239.97,130.57,-238.04,130.29,-237.71,128.9,-236.1,127.57,-234.44],[0.25,142.85,-240.53,141.94,-239.16],[0.25,146.46,-240.5,145.43,-239.45],[0.25,70.98,-240.73,69.77,-240.1],[0.25,136.69,-241.43,135.71,-239.97],[0.12,141.1,-243.1,139.7,-240.7],[0.25,138.34,-244.0,137.35,-242.55],[0.25,115.55,-243.24,113.81,-244.01],[0.25,161.7,-244.86,160.5,-243.16],[0.25,76.26,-244.57,74.45,-244.45],[0.25,112.8,-244.49,111.19,-245.3],[0.25,153.02,-246.03,150.49,-244.51],[0.12,157.26,-245.36,156.3,-244.7],[0.25,121.94,-245.01,119.1,-246.1],[0.25,150.04,-245.9,149.27,-244.95],[0.25,139.88,-246.41,139.06,-244.99],[0.25,164.72,-248.28,162.55,-245.86],[0.25,75.86,-247.16,76.27,-245.95],[0.25,143.94,-247.62,143.23,-246.25],[-0.25,158.89,-251.3,158.68,-248.8,158.47,-246.3],[0.25,107.31,-247.18,105.8,-247.99],[-0.25,116.32,-247.33,113.47,-248.62],[0.25,151.76,-248.56,150.86,-247.19],[0.25,163.11,-248.77,161.53,-247.88],[0.25,81.47,-249.78,82.67,-248.7],[-0.25,150.01,-251.36,148.33,-248.81],[0.25,142.49,-250.71,141.47,-249.23],[0.25,161.28,-255.3,161.2,-253.13,161.15,-251.68,161.1,-249.5],[0.25,153.42,-250.94,152.53,-249.7],[0.25,110.8,-249.96,108.95,-250.9],[0.12,122.89,-250.33,121.9,-249.9],[0.25,101.89,-250.14,100.6,-250.97],[0.25,146.74,-251.7,145.81,-250.34],[0.25,124.72,-251.93,123.23,-250.9],[0.25,111.95,-251.77,110.74,-251.37],[0.25,98.24,-252.43,99.36,-251.65],[0.25,144.15,-253.16,143.11,-251.68],[0.25,127.17,-254.2,127.39,-252.8],[-0.25,177.93,-254.86,175.38,-253.07],[0.25,97.01,-253.34,95.81,-253.98],[-0.25,144.51,-260.09,142.91,-258.08,141.86,-256.73,140.8,-255.38,139.23,-253.35],[0.25,153.37,-256.05,151.7,-253.7],[0.12,121.64,-256.04,119.38,-255.04,117.12,-254.06],[0.25,145.9,-255.65,144.91,-254.13],[0.12,161.7,-256.3,159.21,-254.64],[0.12,159.03,-256.7,158.96,-255.1],[0.12,108.16,-255.81,106.27,-256.85,105.9,-257.11,104.54,-257.97],[-0.12,141.05,-260.53,139.27,-257.92],[0.12,161.8,-259.91,161.64,-257.9],[0.25,160.45,-259.1,159.03,-258.0],[0.12,135.53,-259.32,136.12,-258.31],[0.25,149.07,-261.72,147.71,-259.99,146.39,-258.23,146.03,-257.6,144.57,-255.58,143.58,-254.24,142.59,-252.9,141.13,-250.88],[0.12,108.49,-258.47,107.51,-258.73],[0.25,136.02,-260.12,136.84,-258.7],[0.25,156.91,-261.51,158.63,-259.05],[-0.25,163.33,-262.47,162.06,-261.05,160.85,-259.57],[-0.25,155.79,-267.82,157.14,-266.06,158.04,-264.88,158.92,-263.69,159.78,-262.49,161.11,-260.71],[0.25,124.91,-262.96,125.29,-261.54],[0.25,149.91,-262.53,148.1,-262.12],[0.25,189.79,-264.58,188.2,-263.27,186.46,-262.16],[0.12,180.9,-262.77,179.7,-262.77],[0.25,154.26,-265.2,155.25,-263.75],[0.25,182.12,-265.86,179.46,-264.16],[0.25,124.05,-265.79,124.52,-264.41],[-0.25,160.58,-269.15,162.44,-266.46,162.52,-266.26,163.52,-264.81],[0.12,170.27,-267.16,169.28,-266.75],[0.25,174.25,-267.7,172.72,-266.9],[0.25,155.81,-269.01,154.77,-267.54],[0.25,187.12,-269.47,184.47,-267.54],[-0.25,167.25,-270.36,164.89,-268.31],[0.25,154.07,-268.94,152.89,-268.46],[0.12,159.45,-270.87,160.45,-269.46],[0.25,164.67,-272.33,162.3,-270.3],[0.25,193.7,-273.9,191.7,-272.91],[0.25,189.92,-274.13,190.89,-273.21],[0.25,169.43,-276.2,167.01,-274.35],[0.25,181.88,-276.73,179.81,-275.33],[0.25,177.06,-277.55,174.48,-275.73],[0.25,174.47,-279.74,171.84,-277.99],[-0.25,182.09,-281.11,179.51,-279.29],[0.25,187.13,-284.66,184.45,-282.77],[0.12,177.71,-283.69,176.72,-283.06],[0.25,184.41,-286.83,181.89,-285.12],[0.25,192.08,-288.13,189.5,-286.3],[0.25,221.05,-288.98,218.44,-287.19],[0.25,189.54,-290.44,187.87,-289.14],[0.25,197.15,-291.63,194.45,-289.77],[0.12,225.87,-292.34,223.34,-290.64],[0.25,189.33,-291.81,188.07,-291.32],[0.12,192.08,-293.13,189.82,-291.4],[-0.25,194.44,-293.78,191.93,-292.05],[-0.25,202.1,-295.1,199.49,-293.32],[0.25,230.89,-295.91,228.43,-294.21],[0.25,207.05,-298.58,204.43,-296.8],[0.25,235.92,-299.48,233.48,-297.73],[0.12,203.09,-299.51,202.06,-298.55],[0.25,212.08,-302.13,209.49,-300.32],[0.25,240.96,-303.01,238.66,-301.35],[0.25,217.03,-305.59,214.33,-303.66],[0.25,222.03,-309.01,219.32,-307.26],[0.25,219.48,-311.4,218.48,-310.57],[0.25,225.9,-314.68,226.08,-313.48]],"mr":[[36.43,-89.95,2.791,5.26,0.5],[61.56,-103.46,2.743,1.65,0.5],[174.6,-107.53,-3.142,1.6,0.5],[88.94,-115.38,2.436,1.91,0.5],[116.19,-135.47,2.125,5.14,0.5],[147.27,-145.05,-2.494,1.8,0.5],[116.28,-150.89,-3.038,1.41,0.5],[97.12,-166.22,2.056,1.72,0.5],[103.76,-172.47,2.169,2.15,0.5],[148.03,-178.58,1.419,5.07,0.5],[116.41,-178.01,0.856,1.5,0.5],[120.92,-181.68,2.342,2.04,0.5],[175.35,-190.12,0.861,1.48,0.5],[173.69,-192.18,0.87,1.91,0.5],[151.54,-209.21,0.94,1.36,0.5],[120.42,-217.42,1.745,2.44,0.5],[39.23,-220.61,-2.834,2.29,0.5],[161.87,-223.14,-2.958,1.42,0.5],[55.87,-232.95,2.446,1.92,0.5],[154.07,-237.35,1.387,1.26,0.5],[69.72,-239.06,2.717,1.38,0.5],[68.74,-240.89,1.348,1.26,0.5],[139.84,-251.56,1.043,2.88,0.5],[171.98,-252.42,2.479,5.04,0.5],[157.24,-255.76,2.104,1.47,0.5],[155.98,-262.79,0.919,2.2,0.5],[170.44,-268.37,2.882,1.46,0.5],[171.87,-268.87,2.513,1.36,0.5],[170.87,-273.16,2.512,3.36,0.5],[207.96,-277.81,2.542,5.58,0.5],[183.32,-288.07,2.432,2.02,0.5],[217.99,-309.86,-2.739,1.8,0.5]],"md":[[31.7,-92.3,-0.343],[51.3,-99.2,1.131],[50.62,-100.3,-2.381],[189.46,-110.98,0.844],[176.62,-116.06,2.752],[175.94,-117.3,-2.338],[183.23,-117.17,1.196],[183.06,-118.78,-1.06],[104.2,-119.7,2.246],[183.8,-120.1,-1.326],[83.6,-121.1,-0.567],[109.96,-125.64,-0.857],[80.1,-126.4,-3.051],[118.37,-131.9,-2.122],[117.83,-132.77,-1.862],[120.66,-133.18,2.678],[117.63,-133.43,1.279],[144.8,-136.1,-2.554],[148.34,-148.26,2.518],[150.97,-154.03,-1.93],[150.77,-154.57,1.212],[150.43,-155.3,1.144],[122.0,-160.6,-1.689],[126.3,-166.39,-1.13],[95.6,-166.9,1.571],[126.7,-167.23,-1.148],[127.0,-167.9,1.994],[147.9,-185.4,-1.816],[147.7,-186.2,-1.695],[147.6,-187.0,1.446],[176.47,-190.41,-2.111],[115.1,-190.4,-2.011],[114.83,-190.97,1.131],[176.0,-191.2,1.03],[114.5,-191.81,1.196],[158.5,-206.5,-1.107],[154.2,-214.5,2.597],[170.5,-222.6,-1.03],[170.8,-223.1,2.111],[171.38,-223.74,2.307],[157.5,-225.15,-1.075],[157.83,-225.77,2.066],[158.2,-226.4,-0.983],[158.6,-227.0,2.159],[158.97,-227.63,2.096],[49.8,-228.5,0.675],[159.6,-228.8,-0.983],[160.0,-229.4,2.159],[160.4,-230.0,2.159],[56.5,-230.3,1.849],[121.5,-232.03,2.891],[62.06,-235.62,-0.658],[124.6,-239.3,-2.575],[72.4,-239.5,-0.142],[123.5,-240.0,0.567],[75.0,-241.4,1.789],[67.2,-242.5,-1.571],[73.4,-243.4,-2.733],[72.4,-243.83,-2.723],[82.9,-247.7,-1.061],[86.0,-247.5,0.507],[84.47,-248.19,-0.995],[106.6,-249.47,2.838],[157.83,-253.57,0.225],[98.97,-256.97,-2.531],[182.1,-260.0,-0.381],[142.14,-262.18,2.717],[173.06,-262.3,0.977],[151.63,-264.57,1.63],[169.2,-265.33,1.429],[152.3,-265.2,-0.983],[152.7,-265.8,2.159],[173.7,-269.6,2.678],[201.7,-300.1,-1.149],[205.0,-301.7,-1.571],[209.2,-302.7,-2.863],[208.5,-302.9,0.278],[207.8,-303.5,0.709],[209.7,-304.2,-0.014],[226.3,-308.4,2.554],[220.62,-309.88,0.319],[221.9,-309.8,2.839],[220.54,-310.82,-1.774],[220.4,-311.5,1.368],[221.9,-312.4,-1.681],[222.6,-313.0,-0.653],[221.8,-313.3,0.359],[223.17,-313.43,2.489],[222.34,-314.02,-1.974],[222.05,-314.7,1.168],[223.56,-314.96,-1.539]],"ma":[[44.0,-95.59,2.683,4.05],[56.13,-100.64,2.714,6.37],[187.74,-111.22,1.031,4.01],[157.75,-117.12,-0.441,4.6],[92.75,-121.54,2.357,5.01],[158.71,-123.96,-2.094,5.04],[71.49,-126.31,2.175,4.92],[165.31,-126.97,-1.893,5.07],[168.48,-127.95,1.176,4.88],[105.37,-128.31,2.323,5.15],[119.02,-134.75,2.717,6.19],[91.91,-145.84,-0.889,4.91],[113.53,-146.22,2.047,3.69],[89.21,-147.41,-0.99,4.97],[86.64,-149.22,2.164,5.14],[141.57,-160.1,1.166,5.4],[112.62,-172.41,-0.913,4.64],[144.86,-177.9,-1.713,4.9],[124.15,-181.87,-1.236,5.51],[123.14,-184.45,-0.967,3.92],[159.62,-204.64,0.421,4.14],[162.62,-220.77,1.127,3.78],[37.16,-221.82,2.631,4.59],[167.43,-223.91,0.453,4.04],[159.43,-225.58,2.122,4.59],[66.23,-238.06,2.56,6.19],[127.93,-256.95,-1.696,4.17],[174.4,-258.55,-0.569,5.86],[185.44,-266.36,2.624,5.31],[183.42,-268.99,2.615,4.76],[188.51,-276.62,0.948,6.08],[206.31,-280.89,2.623,5.04],[229.82,-297.36,2.626,5.04]],"arc":[-14.9,29.0,-13.5,29.8,-12.0,30.5,-11.0,31.5,-10.0,33.75,-9.0,35.0,-8.0,36.0,-7.0,37.25,-6.0,38.25,-5.0,38.75,-4.0,39.25,-3.0,39.75,-2.0,40.0,-1.0,40.25,0.0,40.25,1.0,40.25,2.0,40.25,3.0,40.0,4.0,39.75,5.0,39.25,6.0,38.5,7.0,37.75,8.0,36.75,9.0,35.5,10.0,34.25,11.0,31.75,11.3,30.5]};
const CHARLOTTENPLATZ={
 // B14 alt geçidi (Hauptstätter Str. çukuru → Charlottenplatz altındaki tünel). Çerçeve: u = tünele doğru (KD), d = sol (KB)
 b14:{ox:90.5,oy:-290,ang:47,U0:-125,dU:5,
  se:[0.86,0.86,0.84,0.79,0.74,0.68,0.6,0.49,0.33,0.15,-0.04,-0.29,-0.56,-0.83,-1.12,-1.42,-1.71,-1.99,-2.27,-2.54,-2.84,-3.13,-3.42,-3.7,-3.98,-4.25,-4.54,-4.82,-5.1,-5.37,-5.64,-5.91],
  nw:[0.48,0.38,0.27,0.17,0.04,-0.1,-0.27,-0.46,-0.65,-0.89,-1.15,-1.36,-1.59,-1.83,-2.1,-2.37,-2.64,-2.89,-3.16,-3.43,-3.71,-4.0,-4.25,-4.52,-4.79,-5.07,-5.35,-5.62,-5.88,-6.12,-6.39,-6.66],
  rS:[0.98,0.96,0.93,0.9,0.87,0.84,0.8,0.81,0.8,0.82,0.85,0.88,0.9,0.93,1.03,1.11,1.21,1.33,1.48,1.67,1.8,1.96,2.11,2.24,2.38,2.52,2.66,2.82,2.97,3.12,3.28,3.45],
  rN:[0.52,0.48,0.48,0.49,0.46,0.48,0.49,0.48,0.46,0.43,0.41,0.41,0.41,0.41,0.41,0.43,0.46,0.51,0.57,0.63,0.68,0.75,0.87,0.99,1.16,1.3,1.47,1.66,1.83,2.01,2.21,2.43],
  deck:[3.97,3.94,3.9,3.86,3.82,3.78,3.72,3.63,3.57,3.5,3.43,3.39,3.38,3.4,3.25,3.21,3.16,3.13,3.11],   // d = −20…16 (2 m), u = 46
  dSE:-14.9,dNW:11.3,div0:-2.2,div1:-1.6,uSE0:-80,uNW0:-128,CH:5.0,uIn:100},
 // Stadtbahn rampası (Charlottenstraße ortası, U5/U6/U7/U12/U15 Olgaeck yönü). u = doğuya (yüzeye), d = kuzey
 sb:{ox:189.6,oy:-277.3,ang:-34.7,dN:4.0,dS:-3.6,u0:3,u1:136,
  floor:[0.05,0.39,0.76,1.11,1.45,1.81,2.14,2.49,2.84,3.18,3.52,3.86,4.22,4.56,4.91,5.24,5.59,5.93,6.27,6.62,6.96,7.29,7.65,8.01,8.33,8.6,8.84,9.07], // u = 5…140
  rim:[5.62,5.73,5.87,6.0,6.14,6.27,6.41,6.56,6.69,6.82,6.97,7.1,7.22,7.36,7.5,7.63,7.76,7.88,8.0,8.14,8.28,8.42,8.55,8.68,8.81,8.94,9.09,9.22,9.36]}, // u = 0…140
 // Waisenhaus doğu cephesi boyunca rampa (Stadtbahn Verteilerebene'ye — EMİN DEĞİL). s = güneye (derine), d = sol
 ramp:{ox:86.5,oy:-167,ang:-58.6,s0:-7,s1:41.5,w:4.4,canopy:[25,41.5]},
 stats:{}
};
{
 const D=CHARLOTTENPLATZ_DATA,C=CHARLOTTENPLATZ,S=PLANIE_TUNNEL.shared,{jit}=LANDMARKS.lib;
 const {GB,MT,bx,lin,cuv,mkuv,patch,std,mkCv,toTex,soft,grain,wobble,walk,SFONT}=S;
 let seed=771207;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647,R=(a,b)=>a+(b-a)*rnd();
 const UP=[0,1,0],T0=performance.now();
 const triStart=LANDMARKS.stats.tris||0;

 /* ---------- arazi: zemin mesh'inin kendi düzlemsel üçgenleriyle aynı yükseklik (bindirme tam oturur) ---------- */
 const DXg=(X1-X0)/(TX-1),DYg=(Y1-Y0)/(TY-1);
 function gH(x,y){const fx=(x-X0)/DXg,fy=(Y1-y)/DYg;const i=Math.max(0,Math.min(TX-2,Math.floor(fx))),j=Math.max(0,Math.min(TY-2,Math.floor(fy)));const u=fx-i,v=fy-j;
  const a=TH[j*TX+i],d=TH[j*TX+i+1],b=TH[(j+1)*TX+i],c=TH[(j+1)*TX+i+1];return u+v<=1?a+u*(d-a)+v*(b-a):c+(1-u)*(b-c)+(1-v)*(d-c);}
 const mkFr=(ox,oy,ang)=>{const a=ang*Math.PI/180,tx=Math.cos(a),ty=Math.sin(a),nx=-ty,ny=tx;const W=(u,d)=>[ox+tx*u+nx*d,oy+ty*u+ny*d];
  return {tx,ty,nx,ny,W,P:(u,d,z)=>{const w=W(u,d);return [w[0],z,-w[1]];},O:(du,dd,dz)=>[tx*du+nx*dd,dz,-(ty*du+ny*dd)],L:(x,y)=>{const rx=x-ox,ry=y-oy;return [rx*tx+ry*ty,rx*nx+ry*ny];}};};
 const tab=(arr,u0,du)=>u=>{const f=(u-u0)/du,i=Math.max(0,Math.min(arr.length-2,Math.floor(f))),k=Math.max(0,Math.min(1,f-i));return arr[i]*(1-k)+arr[i+1]*k;};
 const pip=(p,x,y)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c;}return c;};
 const pairs=f=>{const o=[];for(let i=0;i<f.length;i+=2)o.push([f[i],f[i+1]]);return o;};

 /* ---------- B14 çukuru: çerçeve + yükseklik tabloları ---------- */
 const B=C.b14,FB=mkFr(B.ox,B.oy,B.ang);
 const seT=tab(B.se,B.U0,B.dU),nwT=tab(B.nw,B.U0,B.dU),rST=tab(B.rS,B.U0,B.dU),rNT=tab(B.rN,B.U0,B.dU),deckT=tab(B.deck,-20,2);
 const slope=0.054;   // tünel içinde eğim (DGM'den son 30 m)
 const seF=u=>u<=30?seT(u):seT(30)-slope*(Math.min(u,70)-30),nwF=u=>u<=30?nwT(u):nwT(30)-slope*(Math.min(u,70)-30);
 const ARC=pairs(D.arc);                     // [d,u] GD→KB
 const arcU=d=>{if(d<=ARC[0][0])return ARC[0][1];for(let i=1;i<ARC.length;i++)if(d<=ARC[i][0]){const a=ARC[i-1],b=ARC[i],k=(d-a[0])/(b[0]-a[0]);return a[1]+(b[1]-a[1])*k;}return ARC[ARC.length-1][1];};
 const dNW=u=>u>=-80?B.dNW:B.dNW+(-80-u)*0.04;          // KB duvarı güneyde hafif açılıyor (DGM)
 const inB14=(u,d)=>{if(d>dNW(u)||d<B.dSE)return false;if(u>arcU(d))return false;return d>=B.div0?u>=B.uNW0:u>=B.uSE0;};
 C.acik=(x,y)=>{const [u,d]=FB.L(x,y);return inB14(u,d);};   // B14 açık çukuru (yollar.js burada çizmez)
 const inB14T=(u,d)=>inB14(u,d)||(u<=B.uIn&&d>=B.dSE&&d<=B.dNW&&u>=arcU(d)-0.1);
 // B14 tüpünün içi (oyuncu/araç/kamera): z = ayağın kotu. Dönüş: null | {z: yol kotu, dolu: duvar mı}
 C.tupte=(x,y,z)=>{const [u,d]=FB.L(x,y);if(d<B.dSE-.6||d>B.dNW+.6||u>B.uIn+.4||u<arcU(Math.max(B.dSE,Math.min(B.dNW,d)))-9)return null;const f=(d<(B.div0+B.div1)/2?seF:nwF)(u);if(z>f+4||z<f-2.5)return null;
  let dolu=d<B.dSE+.5||d>B.dNW-.5||d>B.div0-.45&&d<B.div1+.45;if(u>B.uIn-.9){const m=d<(B.div0+B.div1)/2?(B.dSE+B.div0)/2:(B.div1+B.dNW)/2;if(!window.TUNEL_EK||Math.abs(d-m)>4.4)dolu=true;}return {z:f,dolu};};
 const seR=u=>seF(u)+0.04*Math.max(0,Math.min(1,(-70-u)/10));

 /* ---------- Stadtbahn rampası ---------- */
 const SB=C.sb,FS=mkFr(SB.ox,SB.oy,SB.ang);
 const sbFloor=u=>u>=5?tab(SB.floor,5,5)(u):SB.floor[0]+0.069*(u-5);
 const sbRim=tab(SB.rim,0,5);
 const inSB=(u,d)=>u>=SB.u0&&u<=SB.u1&&d<=SB.dN&&d>=SB.dS;
 const inSBT=(u,d)=>u>=-30&&u<=SB.u1&&d<=SB.dN&&d>=SB.dS;

 /* ---------- Waisenhaus rampası ---------- */
 const RP=C.ramp,FR=mkFr(RP.ox,RP.oy,RP.ang),RW=RP.w/2;
 const rpRim=s=>1.8+0.034*s,rpFloor=s=>s<=RP.s0?rpRim(s):rpRim(RP.s0)-0.065*(s-RP.s0);
 const inRP=(s,d)=>s>=RP.s0&&s<=RP.s1&&Math.abs(d)<=RW;

 /* ---------- yüzey yüksekliği: çukur kenarlarında DGM ızgarası "sarkmasın" diye kenar kotu (rim) ---------- */
 function SH(x,y){let h=gH(x,y);
  {const [u,d]=FB.L(x,y);
   if(u>-132&&u<56&&d>B.dSE-8&&d<dNW(u)+8){let r=null;const au=arcU(Math.max(B.dSE,Math.min(B.dNW,d)));
    if(d>=B.dSE-0.5&&d<=B.dNW+0.5&&u>au-0.6)r=u<au+8?deckT(d):null;
    else if(inB14(u,d))r=null;
    else if(d>dNW(u)-0.01)r=rNT(Math.min(u,30));
    else if(d<B.dSE+0.01&&u>B.uSE0-3)r=rST(Math.min(u,30));
    else if(d<B.div1&&u<B.uSE0)r=seT(u);
    if(r!==null&&r>h)h=r;}}
  {const [u,d]=FS.L(x,y);if(u>-5&&u<142&&d<SB.dN+7&&d>SB.dS-7&&!inSB(u,d)){const r=sbRim(Math.max(0,u));if(r>h)h=r;}}
  {const [s,d]=FR.L(x,y);if(s>RP.s0-4&&s<RP.s1+5&&Math.abs(d)<RW+5&&!inRP(s,d)){const r=rpRim(s);if(r>h)h=r;}}
  return h;}
 C.surfaceH=SH;

 /* ---------- zemin mesh'i: çukurlar ve 3 m pay içinde aşağı indir (yalnız görüntü; hAt değişmez) ---------- */
 {const ga=ground.geometry.attributes.position;let n=0;
  const lower=(bb,fn)=>{const i0=Math.max(0,Math.floor((bb[0]-X0)/DXg)),i1=Math.min(TX-1,Math.ceil((bb[1]-X0)/DXg)),j0=Math.max(0,Math.floor((Y1-bb[3])/DYg)),j1=Math.min(TY-1,Math.ceil((Y1-bb[2])/DYg));
   for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const x=X0+i*DXg,y=Y1-j*DYg,z=fn(x,y);if(z!==null){const k=j*TX+i;if(z<ga.getZ(k)){ga.setZ(k,z);n++;}}}};
  const near=(inside,u,d,m)=>{for(const [du,dd] of [[0,0],[m,0],[-m,0],[0,m],[0,-m],[m*0.7,m*0.7],[-m*0.7,m*0.7],[m*0.7,-m*0.7],[-m*0.7,-m*0.7]])if(inside(u+du,d+dd))return true;return false;};
  lower([20,182,-390,-198],(x,y)=>{const [u,d]=FB.L(x,y);if(u<B.uNW0||!near(inB14T,u,d,3.2))return null;const uu=Math.max(B.uNW0,Math.min(u,B.uIn));return Math.min(nwF(uu),seF(uu))-0.9;});
  lower([150,320,-370,-245],(x,y)=>{const [u,d]=FS.L(x,y);if(!near(inSBT,u,d,3.2))return null;return sbFloor(Math.max(-30,Math.min(u,SB.u1)))-0.9;});
  lower([80,115,-210,-158],(x,y)=>{const [s,d]=FR.L(x,y);if(!near(inRP,s,d,3.2))return null;return rpFloor(Math.max(RP.s0,Math.min(s,RP.s1)))-0.9;});
  // elle yapılmış tüpün sonu: indirilmiş arazi hücreleri yeni tüpün (src/world/tuneller.js) içine sarkmasın
  if(window.TUNEL_EK&&ground.userData.delik){const m=Math.floor;for(let u=96.5;u<107;u+=.7)for(let d=B.dSE-4.5;d<B.dNW+4.5;d+=.7){const w=FB.W(u,d);ground.userData.delik.add(m((Y1-w[1])/DYg)*(TX-1)+m((w[0]-X0)/DXg));}}
  ga.needsUpdate=true;ground.geometry.computeVertexNormals();C.stats.loweredVerts=n;}

 /* ---------- prosedürel dokular (kavşak asfaltı: yönsüz, Planie asfaltıyla aynı dil) ---------- */
 const JW=10;   // 10 m karo
 const jAsph=(()=>{const c=mkCv(512,512),x=c.getContext('2d');x.setTransform(512/JW,0,0,512/JW,0,0);
  x.fillStyle='#7f7f7c';x.fillRect(0,0,JW,JW);
  for(let i=0;i<380;i++)soft(x,R(0,JW),R(0,JW),R(0.2,1.4),rnd()<0.5?'70,70,69':'150,149,144',R(0.02,0.06),JW,JW);
  for(let i=0;i<30;i++)soft(x,R(0,JW),R(0,JW),R(0.3,1.0),'50,50,48',R(0.03,0.07),JW,JW);       // lastik/yağ izleri (yumuşak)
  for(const ox of [-JW,0,JW])for(const oy of [-JW,0,JW]){x.save();x.translate(ox,oy);
   for(let k=0;k<14;k++)wobble(x,walk(R(0,JW),R(0,JW),R(-0.1,0.1),R(-0.1,0.1),7,0.09),0.012,'rgba(35,35,35,0.3)');x.restore();}
  for(let k=0;k<80;k++)soft(x,R(0,JW),R(0,JW),R(0.5,2),'140,132,116',R(0.03,0.06),JW,JW);
  grain(x,512,512,30,0.02,0.02);
  const t=toTex(c,true,true);return t;})();
 // kaldırım/ada taşı: dokular ajanının Pflaster dokusu (paylaşılan dosya)
 // (zemin sisteminin zaten yüklediği doku nesnesi paylaşılır → GPU'da ikinci kopya yok)
 const pflTex=(groundMat.userData.gdUniforms&&groundMat.userData.gdUniforms.gdStone.value)||new THREE.TextureLoader().load('assets/textures/pflaster.jpg');pflTex.wrapS=pflTex.wrapT=THREE.RepeatWrapping;pflTex.encoding=THREE.sRGBEncoding;
 const MC={
  road:patch(std({map:jAsph,roughness:0.9,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}),0.2,0),
  pave:patch(std({map:pflTex,roughness:0.85}),0.25,0),
  curb:patch(std({roughness:0.75}),0.35,0),
  glass:new THREE.MeshStandardMaterial({color:0xcfe6ea,roughness:0.08,metalness:0.1,transparent:true,opacity:0.3,depthWrite:false,side:THREE.DoubleSide}),
  glow:new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false}),
 };

 /* ---------- drape birikimcisi: zemin üçgenlerine kırpılmış, yumuşak normalli yüzey ---------- */
 function DA(){this.p=[];this.n=[];this.t=[];this.c=[];}
 DA.prototype.v=function(x,y,z,uv,col){this.p.push(x,z,-y);const e=0.6,hx=(gH(x+e,y)-gH(x-e,y))/(2*e),hy=(gH(x,y+e)-gH(x,y-e))/(2*e),l=Math.hypot(hx,1,hy);
  this.n.push(-hx/l,1/l,hy/l);this.t.push(uv[0],uv[1]);this.c.push(col[0],col[1],col[2]);};
 DA.prototype.mesh=function(mat,cast=false,ro=0,name='da'){if(!this.p.length)return null;C.stats['d_'+name]=this.p.length/9;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));
  g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(this.t,2));g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));g.computeBoundingSphere();
  const m=new THREE.Mesh(g,mat);m.receiveShadow=true;m.castShadow=cast;m.renderOrder=ro;scene.add(m);C.stats.tris=(C.stats.tris||0)+this.p.length/9;return m;};
 // konveks çokgen kırpma (Sutherland–Hodgman), yarım düzlem: (b−a)×(p−a) ≥ 0
 const clipHP=(poly,a,b)=>{const o=[];const side=p=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
  for(let i=0;i<poly.length;i++){const P=poly[i],Q=poly[(i+1)%poly.length],sp=side(P),sq=side(Q);if(sp>=0)o.push(P);if((sp>=0)!==(sq>=0)){const k=sp/(sp-sq);o.push([P[0]+(Q[0]-P[0])*k,P[1]+(Q[1]-P[1])*k]);}}return o;};
 const ccw=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
 // çokgen (+delikler) → zemin ızgarasına göre parçalanmış üçgenler; zf(x,y) yükseklik, uvf(x,y), colf(x,y)
 function drape(A,contour,holes,zf,uvf,colf){const all=[...contour,...holes.flat()];
  const tris=THREE.ShapeUtils.triangulateShape(contour.map(p=>new THREE.Vector2(p[0],p[1])),holes.map(h=>h.map(p=>new THREE.Vector2(p[0],p[1]))));
  for(const t of tris){let T=[all[t[0]],all[t[1]],all[t[2]]];if(ccw(T[0],T[1],T[2])<0)T=[T[0],T[2],T[1]];if(Math.abs(ccw(T[0],T[1],T[2]))<1e-6)continue;
   const xs=T.map(p=>p[0]),ys=T.map(p=>p[1]);const i0=Math.floor((Math.min(...xs)-X0)/DXg),i1=Math.floor((Math.max(...xs)-X0)/DXg),j0=Math.floor((Y1-Math.max(...ys))/DYg),j1=Math.floor((Y1-Math.min(...ys))/DYg);
   for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const xa=X0+i*DXg,xb=xa+DXg,yN=Y1-j*DYg,yS=yN-DYg;
    for(const g of [[[xa,yN],[xa,yS],[xb,yN]],[[xa,yS],[xb,yS],[xb,yN]]]){   // zemin üçgenleri (KB,GB,KD) ve (GB,GD,KD) — PlaneGeometry ile aynı
     let q=T.slice();const gg=ccw(g[0],g[1],g[2])<0?[g[0],g[2],g[1]]:g;
     for(let e=0;e<3&&q.length;e++)q=clipHP(q,gg[e],gg[(e+1)%3]);if(q.length<3)continue;
     let ar=0;for(let k=1;k<q.length-1;k++)ar+=ccw(q[0],q[k],q[k+1]);if(ar<1e-5)continue;
     for(let k=1;k<q.length-1;k++)for(const p of [q[0],q[k],q[k+1]])A.v(p[0],p[1],zf(p[0],p[1]),uvf(p[0],p[1]),colf(p[0],p[1]));}}}}

 /* ---------- veri ---------- */
 const ROAD=pairs(D.road),RF=D.rf;
 const HOLES=D.holes.map(h=>({k:h.k,p:pairs(h.p)}));
 // B14 ağzı açık alanı ROAD'un dış sınırında (ARC). Stadtbahn rampası delik.
 const inRoad=(x,y)=>{if(!pip(ROAD,x,y))return false;for(const h of HOLES)if(pip(h.p,x,y))return false;return true;};
 C.inRoad=inRoad;
 const signedA=p=>{let s=0;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];s+=a[0]*b[1]-b[0]*a[1];}return s/2;};

 /* ---------- 1) YOL YÜZEYİ ---------- */
 const LIFT=0.03,KERB=0.13;
 {const A=new DA();
  const col=(x,y)=>{const k=0.97+0.05*jit(Math.floor(x/3.7)*7.1+Math.floor(y/5.3)*3.3);return [k,k,k*1.01];};   // asfalt şeritleri arasında hafif ton farkı (yama/yenileme)
  drape(A,ROAD,HOLES.map(h=>h.p),(x,y)=>SH(x,y)+LIFT,(x,y)=>[x/JW,y/JW],col);
  A.mesh(MC.road,false,1,'road');}
 // adalar: çim (+13 cm) ya da taş kaplama
 {const G=new DA(),P=new DA();
  for(const h of HOLES){if(h.k==='sb')continue;const A=h.k==='grass'?G:P;
   drape(A,h.p,[],(x,y)=>SH(x,y)+KERB,h.k==='grass'?(x,y)=>[x/1.5,y/1.5]:(x,y)=>[x/4,y/4],h.k==='grass'?(x,y)=>{const k=0.5+0.1*jit(Math.floor(x*1.3)+Math.floor(y*1.7)*31);return [k*1.04,k,k*0.82];}:()=>[0.95,0.95,0.95]);}
  G.mesh(MT.turf,false,0,'grass');P.mesh(MC.pave,false,0,'pave');}

  // büyük adadaki dikim sıraları (DOP20'de ~6 m aralıklı koyu şeritler, yön ≈ 70°): sıra sıra alçak çalılar (tek tek, düzensiz)
 {const isl=HOLES[2].p,ang=70*Math.PI/180,tx=Math.cos(ang),ty=Math.sin(ang),nx=-ty,ny=tx,H=new GB(),ico=new THREE.IcosahedronGeometry(1,1);
  const ok=(x,y)=>pip(isl,x,y)&&pip(isl,x+nx*1.2,y+ny*1.2)&&pip(isl,x-nx*1.2,y-ny*1.2)&&pip(isl,x+tx*1.2,y+ty*1.2)&&pip(isl,x-tx*1.2,y-ty*1.2);
  const F0=mkFr(0,0,0);
  for(let off=-30;off<=30;off+=6)for(let t=-40;t<=40;t+=R(1.5,2.4)){const x=168+tx*t+nx*(off+R(-0.2,0.2)),y=-162+ty*t+ny*(off+R(-0.2,0.2));if(!ok(x,y)||rnd()<0.15)continue;
   const r=R(0.4,0.65),g=ico.clone();{const pa=g.attributes.position;for(let q=0;q<pa.count;q++){const f=1+0.16*Math.sin(pa.getX(q)*5+t)+0.1*Math.sin(pa.getY(q)*7+off);pa.setXYZ(q,pa.getX(q)*f,pa.getY(q)*f,pa.getZ(q)*f);}}g.scale(r*R(1.0,1.5),r*R(0.7,1.0),r*R(0.9,1.3));g.rotateY(R(0,3));const k=R(0.75,1.15),z=SH(x,y)+KERB+r*0.35;
   const t0=H.p.length;H.geo(g,F0,x,y,z,(X,Y)=>Y>0?[0.62*k,0.66*k,0.5*k]:[0.36*k,0.4*k,0.3*k]);for(let q=t0/3;q<H.p.length/3;q++){H.t[q*2]=H.p[q*3]/1.1;H.t[q*2+1]=(H.p[q*3+1]+H.p[q*3+2])/1.1;}}
  H.mesh(MT.turf,true,true);}

 /* ---------- 2) BORDÜRLER (granit, 15 cm, yol tarafında 13 cm yüz; kaldırım tarafında 0.6 m eğimli geçiş) ---------- */
 const KB=new GB();
 {const curbRun=(pts,closed,flags,outSign,apron)=>{const n=pts.length;
   // köşe ortalamalı normal (yoldan dışarı)
   const en=[];for(let i=0;i<n;i++){const a=pts[i],b=pts[(i+1)%n],L=Math.hypot(b[0]-a[0],b[1]-a[1])||1;en.push([(b[1]-a[1])/L*outSign,-(b[0]-a[0])/L*outSign]);}
   const vn=i=>{const p=en[(i-1+n)%n],q=en[i],fp=flags((i-1+n)%n),fq=flags(i);if(fp&&fq){const s=[p[0]+q[0],p[1]+q[1]],k=Math.max(0.35,(1+p[0]*q[0]+p[1]*q[1])/2);const l=Math.hypot(s[0],s[1])||1;return [s[0]/l/Math.sqrt(k),s[1]/l/Math.sqrt(k)];}return fq?q:p;};
   for(let i=0;i<(closed?n:n-1);i++){if(!flags(i))continue;const a=pts[i],b=pts[(i+1)%n],na=vn(i),nb=vn((i+1)%n),L=Math.hypot(b[0]-a[0],b[1]-a[1]),m=Math.max(1,Math.ceil(L/1.2));
    for(let k=0;k<m;k++){const t0=k/m,t1=(k+1)/m,P=(t,o)=>{const nx=na[0]+(nb[0]-na[0])*t,ny=na[1]+(nb[1]-na[1])*t;return [a[0]+(b[0]-a[0])*t+nx*o,a[1]+(b[1]-a[1])*t+ny*o];};
     const p0=P(t0,0),p1=P(t1,0),q0=P(t0,0.15),q1=P(t1,0.15),r0=P(t0,0.5),r1=P(t1,0.5);
     const h0=SH(...p0),h1=SH(...p1),hq0=SH(...q0),hq1=SH(...q1);const tone=0.9+0.12*jit(Math.floor((a[0]+b[0])*7+k*3.1));
     const V=(p,z)=>[p[0],z,-p[1]];const on=[(na[0]+nb[0])/2,(na[1]+nb[1])/2];
     KB.quad(V(p0,h0+LIFT-0.03),V(p1,h1+LIFT-0.03),V(p1,h1+KERB),V(p0,h0+KERB),[0.5*tone,0.5*tone,0.74*tone,0.74*tone],null,[-on[0],0,on[1]]);   // yol tarafı yüzü (alt kirli)
     KB.quad(V(p0,h0+KERB),V(p1,h1+KERB),V(q1,hq1+KERB+0.005),V(q0,hq0+KERB+0.005),0.8*tone,null,UP);                                                      // üst
     if(apron){const hr0=SH(...r0)+0.012,hr1=SH(...r1)+0.012;KB.quad(V(q0,hq0+KERB+0.005),V(q1,hq1+KERB+0.005),V(r1,hr1),V(r0,hr0),[0.52,0.52,0.46,0.46],null,UP);}}}};
  // dış sınır: yol içeride → dışa normal; poligon yönüne göre işaret
  const sO=signedA(ROAD)>0?1:-1;curbRun(ROAD,true,i=>RF[i]===1,sO,true);
  for(const h of HOLES){if(h.k==='sb')continue;const s=signedA(h.p)>0?-1:1;curbRun(h.p,true,()=>true,s,false);}}

 /* ---------- 3) YOL ÇİZGİLERİ (DOP20'den çıkarılmış: şeritler, kesik çizgiler, durma çizgileri, bisiklet geçidi noktaları, oklar) ---------- */
 const PM=new GB(),MK=new GB(),DE=new GB();
 const ML=0.036;
 {const YSB=(a,b)=>window.YOLLAR&&YOLLAR.on&&YOLLAR.seritIc&&YOLLAR.seritIc((a[0]+b[0])/2,(a[1]+b[1])/2);
  const quadLine=(a,b,w,v0)=>{const L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<0.05||YSB(a,b))return v0;const tx=(b[0]-a[0])/L,ty=(b[1]-a[1])/L,nx=-ty*w/2,ny=tx*w/2,m=Math.max(1,Math.ceil(L/2));
   for(let k=0;k<m;k++){const p0=[a[0]+tx*L*k/m,a[1]+ty*L*k/m],p1=[a[0]+tx*L*(k+1)/m,a[1]+ty*L*(k+1)/m],va=v0+L*k/m/4,vb=v0+L*(k+1)/m/4;
    const z0=SH(...p0)+LIFT+0.006,z1=SH(...p1)+LIFT+0.006;
    PM.quad([p0[0]-nx,z0,-(p0[1]-ny)],[p1[0]-nx,z1,-(p1[1]-ny)],[p1[0]+nx,z1,-(p1[1]+ny)],[p0[0]+nx,z0,-(p0[1]+ny)],1,[[0,va],[0,vb],[1,vb],[1,va]],UP);}return v0+L/4;};
  // ölçülmüş paftalarda çizgileri yollar.js çizer (YSB)
  /* TEMİZLEME (Eren'in fotoğrafları 22c163a9 / f13b7d34: kesikli çizgiler düzgün, eşit aralıklı, düz):
     DOP20'den çıkan kısa kesik parçalar (≤4 m) ve tek tek noktalar kümelenir (aynı doğrultu ±10°, doğruya dik sapma ≤0.35 m,
     komşu aralık ≤12 m). En az 3 parçalı kümeler tek bir düz doğruya oturtulur ve ÖLÇÜLEN medyan çizgi boyu / medyan periyotla
     yeniden çizilir; küçük kümeler (gürültü, araç tavanı izleri) atılır. Uzun düz çizgiler ve noktalı Furt çizgileri olduğu gibi kalır. */
  const dashes=[],longs=[];
  for(const l of D.ml){const pts=pairs(l.slice(1));let len=0;for(let i=0;i<pts.length-1;i++)len+=Math.hypot(pts[i+1][0]-pts[i][0],pts[i+1][1]-pts[i][1]);
   if(l[0]<0||len>=4||pts.length>3)longs.push(l);else{const a=pts[0],b=pts[pts.length-1];dashes.push({a,b,w:Math.abs(l[0]),k:'d'});}}
  for(const o of D.md){const [cx,cy,an]=o;dashes.push({a:[cx-Math.cos(an)*0.25,cy-Math.sin(an)*0.25],b:[cx+Math.cos(an)*0.25,cy+Math.sin(an)*0.25],w:0.25,k:'p'});}
  for(const d of dashes){d.c=[(d.a[0]+d.b[0])/2,(d.a[1]+d.b[1])/2];d.L=Math.hypot(d.b[0]-d.a[0],d.b[1]-d.a[1]);let an=Math.atan2(d.b[1]-d.a[1],d.b[0]-d.a[0]);if(an<0)an+=Math.PI;if(an>=Math.PI)an-=Math.PI;d.an=an;d.t=[Math.cos(an),Math.sin(an)];}
  const par=dashes.map((_,i)=>i),fd=i=>par[i]===i?i:(par[i]=fd(par[i]));
  for(let i=0;i<dashes.length;i++)for(let j=i+1;j<dashes.length;j++){const A=dashes[i],Bd=dashes[j];if(A.k!==Bd.k)continue;
   let da=Math.abs(A.an-Bd.an);da=Math.min(da,Math.PI-da);if(da>10*Math.PI/180)continue;
   const dx=Bd.c[0]-A.c[0],dy=Bd.c[1]-A.c[1],al=dx*A.t[0]+dy*A.t[1],pe=Math.abs(-dx*A.t[1]+dy*A.t[0]);
   if(pe>0.35||Math.abs(al)>12)continue;par[fd(i)]=fd(j);}
  const groups={};dashes.forEach((d,i)=>{(groups[fd(i)]=groups[fd(i)]||[]).push(d);});
  let kept=0,dropped=0;const med=a=>{const b=a.slice().sort((x,y)=>x-y);return b[Math.floor(b.length/2)];};
  for(const g of Object.values(groups)){const isDot=g[0].k==='p';if(g.length<(isDot?4:3)){dropped+=g.length;continue;}
   // doğru uydurma: kütle merkezi + ana yön (2×2 kovaryans)
   let mx=0,my=0;for(const d of g){mx+=d.c[0];my+=d.c[1];}mx/=g.length;my/=g.length;let sxx=0,sxy=0,syy=0;
   for(const d of g)for(const p of [d.a,d.b]){const x=p[0]-mx,y=p[1]-my;sxx+=x*x;sxy+=x*y;syy+=y*y;}
   const th=0.5*Math.atan2(2*sxy,sxx-syy),tx=Math.cos(th),ty=Math.sin(th);
   const ss=g.map(d=>(d.c[0]-mx)*tx+(d.c[1]-my)*ty).sort((x,y)=>x-y);
   const Lm=isDot?0.5:Math.max(0.5,med(g.map(d=>d.L))),W=med(g.map(d=>d.w));
   const gaps=[];for(let i=1;i<ss.length;i++){const q=ss[i]-ss[i-1];if(q>Lm*1.05)gaps.push(q);}if(!gaps.length){dropped+=g.length;continue;}
   const per=Math.min(...gaps.filter(q=>q<=med(gaps)*1.2));         // eksik parça boşluklarını periyoda katma
   const s0=ss[0],s1=ss[ss.length-1],n=Math.round((s1-s0)/per);const P=n>0?(s1-s0)/n:per;
   for(let k=0;k<=n;k++){const sc=s0+k*P,ca=[mx+tx*(sc-Lm/2),my+ty*(sc-Lm/2)],cb=[mx+tx*(sc+Lm/2),my+ty*(sc+Lm/2)];
    if(!inRoad((ca[0]+cb[0])/2,(ca[1]+cb[1])/2))continue;quadLine(ca,cb,W,R(0,4));}kept+=g.length;}
  for(const l of longs){const w=Math.abs(l[0]);let v=R(0,4);const pts=pairs(l.slice(1));
   if(l[0]>0){for(let i=0;i<pts.length-1;i++)v=quadLine(pts[i],pts[i+1],w,v);continue;}
   // noktalı Furt çizgisi: uçlardan düz doğru (fotoğrafta düz), 0.5 m çizgi / 0.5 m boşluk
   const a=pts[0],b=pts[pts.length-1],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<1)continue;const tx=(b[0]-a[0])/L,ty=(b[1]-a[1])/L;
   for(let s_=0;s_<L-0.2;s_+=1.0){const s1=Math.min(L,s_+0.5);quadLine([a[0]+tx*s_,a[1]+ty*s_],[a[0]+tx*s1,a[1]+ty*s1],w,R(0,4));}}
  for(const r of D.mr){const [cx,cy,a,L,Wd]=r;if(L<2.4)continue;const tx=Math.cos(a),ty=Math.sin(a);quadLine([cx-tx*L/2,cy-ty*L/2],[cx+tx*L/2,cy+ty*L/2],Wd,R(0,4));}
  C.stats.markClean={kept,dropped};
  // oklar: Planie'nin yer işareti atlası (düz ok); baş yönü fotoğraftaki geniş uçtan
  for(const o of D.ma){if(YSB(o,o))continue;const [cx,cy,a]=o,tx=Math.cos(a),ty=Math.sin(a),nx=-ty,ny=tx,L=5,Wd=1.25,uv=mkuv('str',false);
   const pt=(s,t)=>{const x=cx+tx*s+nx*t,y=cy+ty*s+ny*t;return [x,SH(x,y)+LIFT+0.007,-y];};
   MK.quad(pt(-L/2,Wd/2),pt(-L/2,-Wd/2),pt(L/2,-Wd/2),pt(L/2,Wd/2),1,uv,UP);}
  C.stats.marks={lines:D.ml.length,rects:D.mr.length,dots:D.md.length,arrows:D.ma.length};}

 /* ---------- 4) YIPRANMA ÇIKARTMALARI: rögar, yağmur ızgarası (bordür dibinde), yama, bitüm derz, yağ lekesi ---------- */
 {const dec=(k,x,y,L,Wd,rot,col=1,lift=0.04)=>{const c=Math.cos(rot),s=Math.sin(rot),pt=(a,b)=>{const xx=x+a*c-b*s,yy=y+a*s+b*c;return [xx,SH(xx,yy)+lift,-yy];};
   DE.quad(pt(-L/2,-Wd/2),pt(L/2,-Wd/2),pt(L/2,Wd/2),pt(-L/2,Wd/2),col,cuv(k),UP);};
  const rpt=()=>{for(let t=0;t<200;t++){const x=R(40,240),y=R(-325,-85);if(inRoad(x,y))return [x,y];}return null;};
  for(let k=0;k<12;k++){const p=rpt();if(p){dec('patch',p[0],p[1],R(1.2,3.0),R(0.9,2.0),R(0,3),R(0.45,0.7));}}
  for(let k=0;k<14;k++){const p=rpt();if(p)dec('man',p[0],p[1],0.8,0.8,R(0,3),1,0.043);}
  for(let k=0;k<40;k++){const p=rpt();if(p)dec('seal',p[0],p[1],R(3,8),0.3,R(0,3.14),R(0.7,1));}
  for(let k=0;k<30;k++){const p=rpt();if(p)dec('stain',p[0],p[1],R(0.6,1.5),R(0.5,1.1),R(0,3),1);}
  // ızgaralar: bordür boyunca ~22 m'de bir (dış sınır), bordürden 0.35 m içeride
  {const n=ROAD.length,sO=signedA(ROAD)>0?1:-1;let acc=R(0,15);
   for(let i=0;i<n;i++){if(RF[i]!==1)continue;const a=ROAD[i],b=ROAD[(i+1)%n],L=Math.hypot(b[0]-a[0],b[1]-a[1]);const tx=(b[0]-a[0])/L,ty=(b[1]-a[1])/L,nx=-ty*sO,ny=tx*sO;
    for(let s=acc;s<L;s+=22){const x=a[0]+tx*s-nx*0.35,y=a[1]+ty*s-ny*0.35;if(inRoad(x,y))dec('grate',x,y,0.6,0.6,Math.atan2(ty,tx),1,0.042);acc=s+22-L;}if(acc>L)acc-=L;}}}

 /* ---------- 5) B14 ALT GEÇİDİ (çukur + portal + iki tüp) ---------- */
 const PV=new GB(),CO=new GB(),RO=new GB(),RI=new GB(),PI=new GB(),CI=new GB(),MO=new GB(),MI=new GB(),LP=new GB(),BK=new GB(),TF=new GB(),SG=new GB(),GL=new GB(),LT=new GB();
 const POSTS=[],BARS=[],RBG=new GB();let RB_U=0;
 // dikey çubuklu korkuluk dolgusu: tek dörtgen + alfa-test dokusu (8 çubuk / 1.04 m)
 const barTex=(()=>{const c=mkCv(128,64),x=c.getContext('2d');x.clearRect(0,0,128,64);for(let k=0;k<8;k++){x.fillStyle='rgba(150,154,156,1)';x.fillRect(k*16+6,0,3,64);x.fillStyle='rgba(95,98,100,1)';x.fillRect(k*16+8,0,1,64);}const t=toTex(c,true,false);t.anisotropy=4;return t;})();
 const railing=(pts)=>{for(let i=0;i<pts.length-1;i++){const A=pts[i],Bp=pts[i+1],L=Math.hypot(Bp[0]-A[0],Bp[1]-A[1]);if(L<0.05)continue;const px=-(Bp[1]-A[1])/L,py=(Bp[0]-A[0])/L;
   const V=(p,o,h)=>[p[0]+px*o,p[2]+h,-(p[1]+py*o)];
   for(const [h,th,w] of [[1.06,0.05,0.055],[0.12,0.04,0.045]]){const a0=V(A,-w/2,h),a1=V(A,w/2,h),b0=V(Bp,-w/2,h),b1=V(Bp,w/2,h),a2=V(A,-w/2,h+th),a3=V(A,w/2,h+th),b2=V(Bp,-w/2,h+th),b3=V(Bp,w/2,h+th);
    MO.quad(a2,b2,b3,a3,0.55,null,UP);MO.quad(a0,b0,b1,a1,0.38,null,[0,-1,0]);MO.quad(a0,b0,b2,a2,0.48,null,[-px,0,py]);MO.quad(a1,b1,b3,a3,0.48,null,[px,0,-py]);}
   if(i%2===0||i===pts.length-2)POSTS.push([A[0],A[1],A[2]]);if(i===pts.length-2)POSTS.push([Bp[0],Bp[1],Bp[2]]);
   const c0=RB_U,c1=RB_U+L/1.04;RB_U=c1%64;RBG.quad(V(A,0,0.16),V(Bp,0,0.16),V(Bp,0,1.06),V(A,0,1.06),1,[[c0,0],[c1,0],[c1,1],[c0,1]],[px,0,-py]);}};
 // çelik bariyer (Schutzplanke): direkler + A profili şerit
 const guard=(pts,G)=>{for(let i=0;i<pts.length-1;i++){const A=pts[i],Bp=pts[i+1],L=Math.hypot(Bp[0]-A[0],Bp[1]-A[1]);if(L<0.05)continue;const px=-(Bp[1]-A[1])/L,py=(Bp[0]-A[0])/L;
   const V=(p,o,h)=>[p[0]+px*o,p[2]+h,-(p[1]+py*o)];
   for(const s of [-1,1]){G.quad(V(A,s*0.16,0.45),V(Bp,s*0.16,0.45),V(Bp,s*0.2,0.6),V(A,s*0.2,0.6),0.62,null,[s*px,0.3,-s*py]);G.quad(V(A,s*0.2,0.6),V(Bp,s*0.2,0.6),V(Bp,s*0.16,0.75),V(A,s*0.16,0.75),0.7,null,[s*px,-0.3,-s*py]);}
   G.quad(V(A,-0.16,0.75),V(Bp,-0.16,0.75),V(Bp,0.16,0.75),V(A,0.16,0.75),0.5,null,UP);
   for(const t of [0,0.5])if(t<1){const P0=[A[0]+(Bp[0]-A[0])*t,A[1]+(Bp[1]-A[1])*t,A[2]+(Bp[2]-A[2])*t];G.quad(V(P0,-0.05,0),V(P0,0.05,0),V(P0,0.05,0.7),V(P0,-0.05,0.7),0.35,null,[1,0,0]);}}};
 const CH=B.CH;
 {const F=FB,P=F.P,W=F.W;
  const tvS=d=>(d-B.dSE)/8.15,tvN=d=>(B.dNW-d)/8.15;
  // gün ışığı → tünel içi (pişmiş): ağızdan içeri azalan
  const Lin=u=>{const de=u-arcU(0);if(de<=0)return 1;const day=Math.exp(-de/6.5),lamp=de<28?0.42:0.3,fade=1-0.55*Math.min(1,Math.max(0,(de-30)/50));return Math.min(1,0.32+0.68*day+lamp*(1-day))*fade;};
  /* yol: iki taşıt yolu (asfalt dokusu şerit yönlü) — açık kısım + tünel içi */
  const road=(d0,d1,u0,u1,fl,tv,G,lit)=>{for(let u=u0;u<u1-1e-6;u+=2){const e=Math.min(u1,u+2),za=fl(u),zb=fl(e),la=lit?Lin(u):1,lb=lit?Lin(e):1;
    G.quad(P(u,d0,za),P(e,d0,zb),P(e,d1,zb),P(u,d1,za),[la,lb,lb,la],[[d0/JW,u/JW],[d0/JW,e/JW],[d1/JW,e/JW],[d1/JW,u/JW]],UP);}};
  // açık kısım: ağız yayına kadar (yay altında üçgen parça tüp tarafına kalır)
  road(B.dSE,B.div0,B.uNW0,29,seR,tvS,RO,false);road(B.div1,B.dNW,B.uNW0,29,nwF,tvN,RO,false);
  // yay bölgesi + tünel içi
  road(B.dSE,B.div0,29,B.uIn,seF,tvS,RI,true);road(B.div1,B.dNW,29,B.uIn,nwF,tvN,RI,true);
  // açık kısımda KB yolunun güney ucu (u<−80) için ek genişlik (duvar açılıyor)
  for(let u=B.uNW0;u<-80;u+=2){const e=u+2,za=nwF(u),zb=nwF(e);RO.quad(P(u,B.dNW,za),P(e,B.dNW,zb),P(e,dNW(e),zb),P(u,dNW(u),za),1,[[B.dNW/JW,u/JW],[B.dNW/JW,e/JW],[dNW(e)/JW,e/JW],[dNW(u)/JW,u/JW]],UP);}
  /* istinat duvarları (beton, kalıp izli) + üstte korkuluk */
  const wall=(dFn,sg,u0,u1,rimF,fl,doRail)=>{const run=[];for(let u=u0;u<u1-1e-6;u+=2.5){const e=Math.min(u1,u+2.5),d=dFn(u),de=dFn(e),za=fl(u)-0.05,zb=fl(e)-0.05,ra=rimF(u),rb=rimF(e);
    if(ra-za<0.25&&rb-zb<0.25)continue;const tn=0.93+0.1*jit(u*1.37+sg);
    const cv=(z,r)=>1-(r-z)/6;
    CO.quad(P(u,d,za),P(e,de,zb),P(e,de,rb),P(u,d,ra),[0.62*tn,0.62*tn,1.0*tn,1.0*tn],[[u/2.5,cv(za,ra)],[e/2.5,cv(zb,rb)],[e/2.5,cv(rb,rb)],[u/2.5,cv(ra,ra)]],F.O(0,sg,0));
    // başlık (kap): 0.35 m, 2 cm taşkın
    const dO=d-sg*0.35,deO=de-sg*0.35;CO.quad(P(u,d+sg*0.02,ra+0.12),P(e,de+sg*0.02,rb+0.12),P(e,deO,rb+0.12),P(u,dO,ra+0.12),0.86*tn,[[u/2.5,0.3],[e/2.5,0.3],[e/2.5,0.34],[u/2.5,0.34]],UP);
    CO.quad(P(u,d+sg*0.02,ra-0.02),P(e,de+sg*0.02,rb-0.02),P(e,de+sg*0.02,rb+0.12),P(u,d+sg*0.02,ra+0.12),0.8*tn,[[u/2.5,0.95],[e/2.5,0.95],[e/2.5,1],[u/2.5,1]],F.O(0,sg,0));
    if(!run.length)run.push([...W(u,d-sg*0.2),ra+0.12]);run.push([...W(e,de-sg*0.2),rb+0.12]);}
   if(doRail&&run.length>1)railing(run);};
  wall(()=>B.dSE,1,B.uSE0+2,ARC[0][1],u=>rST(u),seF,true);
  wall(dNW,-1,B.uNW0,ARC[ARC.length-1][1],u=>rNT(u),nwF,true);
  // orta ayırıcı: KB yolu tarafında GD yoluna kadar yükselen duvar (+ çelik bariyer); u<−80'de GD yolu yüzeyde
  {const run=[],uDv=arcU(-1.9);for(let u=B.uNW0;u<uDv-1e-6;u+=2.5){const e=Math.min(uDv,u+2.5),za=nwF(u),zb=nwF(e),ta=Math.max(seF(u),za)+0.15,tb=Math.max(seF(e),zb)+0.15,la=u>29?Lin(u):1,lb=e>29?Lin(e):1;
    const G=u>=29?CI:CO;
    G.quad(P(u,B.div1,za-0.05),P(e,B.div1,zb-0.05),P(e,B.div1,tb),P(u,B.div1,ta),[0.6*la,0.6*lb,0.92*lb,0.92*la],[[u/2.5,0.8],[e/2.5,0.8],[e/2.5,1],[u/2.5,1]],F.O(0,1,0));
    G.quad(P(u,B.div0,seF(u)-0.05),P(e,B.div0,seF(e)-0.05),P(e,B.div0,tb),P(u,B.div0,ta),[0.6*la,0.6*lb,0.92*lb,0.92*la],[[u/2.5,0.9],[e/2.5,0.9],[e/2.5,1],[u/2.5,1]],F.O(0,-1,0));
    G.quad(P(u,B.div0,ta),P(e,B.div0,tb),P(e,B.div1,tb),P(u,B.div1,ta),0.85*la,[[u/2.5,0.2],[e/2.5,0.2],[e/2.5,0.22],[u/2.5,0.22]],UP);
    if(u<29){if(!run.length)run.push([...W(u,(B.div0+B.div1)/2),ta]);run.push([...W(e,(B.div0+B.div1)/2),tb]);}}
   guard(run,MO);}
  /* tünel içi: iki tüp, panel kaplı duvarlar, tavan, lamba şeritleri, dip karanlık */
  const tube=(d0,d1,fl,lw,rw)=>{for(let u=29;u<B.uIn-1e-6;u+=2.5){const ua=u,ub=Math.min(B.uIn,u+2.5);
    // tavan: yayın içinde kalan kısım (u>arc) — parça parça d şeritleri
    for(let d=d0;d<d1-1e-6;d+=1){const e=Math.min(d1,d+1),ma=Math.max(ua,arcU(d)-0.02),mb=Math.max(ua,arcU(e)-0.02);if(ma>=ub&&mb>=ub)continue;
     const a0=Math.min(ma,ub),b0=Math.min(mb,ub),za=fl(a0)+CH,zb=fl(b0)+CH,zc=fl(ub)+CH,la=Lin(a0)*0.32,lb=Lin(ub)*0.32;
     CI.quad(P(a0,d,za),P(ub,d,zc),P(ub,e,zc),P(b0,e,zb),[la,lb,lb,la],[[a0/6,d/6],[ub/6,d/6],[ub/6,e/6],[b0/6,e/6]],[0,-1,0]);}
    const la=Lin(ua),lb=Lin(ub),za=fl(ua),zb=fl(ub);
    for(const [d,sg,on] of [[d0,1,lw],[d1,-1,rw]]){if(!on)continue;const au=arcU(Math.max(B.dSE,Math.min(B.dNW,d)));if(ub<=au)continue;const u0_=Math.max(ua,au),z0_=fl(u0_),l0=Lin(u0_);
     PI.quad(P(u0_,d,z0_),P(ub,d,zb),P(ub,d,zb+3.5),P(u0_,d,z0_+3.5),[l0,lb,lb,l0],[[0,0],[1,0],[1,1],[0,1]],F.O(0,sg,0));
     CI.quad(P(u0_,d,z0_+3.5),P(ub,d,zb+3.5),P(ub,d,zb+CH),P(u0_,d,z0_+CH),[l0*0.5,lb*0.5,lb*0.42,l0*0.42],[[u0_/2.5,0.4],[ub/2.5,0.4],[ub/2.5,0.7],[u0_/2.5,0.7]],F.O(0,sg,0));}}
   // lambalar: iki sıra, girişte sık
   for(let u=arcU((d0+d1)/2)+0.6;u<B.uIn-1;u+=1.75)for(const dd of [d0+1.2,d1-1.2]){const cz=fl(u)+CH,a=u,b=u+1.5;
    MI.quad(P(a,dd-0.17,cz-0.1),P(b,dd-0.17,cz-0.1),P(b,dd-0.17,cz),P(a,dd-0.17,cz),0.06,null,F.O(0,-1,0));MI.quad(P(a,dd+0.17,cz-0.1),P(b,dd+0.17,cz-0.1),P(b,dd+0.17,cz),P(a,dd+0.17,cz),0.06,null,F.O(0,1,0));
    LP.quad(P(a+0.04,dd-0.13,cz-0.102),P(b-0.04,dd-0.13,cz-0.102),P(b-0.04,dd+0.13,cz-0.102),P(a+0.04,dd+0.13,cz-0.102),[1.0,0.74,0.38],null,[0,-1,0]);}
   const ze=fl(B.uIn);if(window.TUNEL_EK){const m=(d0+d1)/2,hw=4.8,l=.42;   // devamı src/world/tuneller.js: dar tüpe geçiş alnı
     for(const [a,b,h0,h1] of [[d0,m-hw,-.1,CH],[m+hw,d1,-.1,CH],[m-hw,m+hw,4.68,CH]])CI.quad(P(B.uIn,a,ze+h0),P(B.uIn,b,ze+h0),P(B.uIn,b,ze+h1),P(B.uIn,a,ze+h1),l,[[a/6,h0/6],[b/6,h0/6],[b/6,h1/6],[a/6,h1/6]],F.O(-1,0,0));}
   else BK.quad(P(B.uIn,d0,ze-0.5),P(B.uIn,d1,ze-0.5),P(B.uIn,d1,ze+CH+0.5),P(B.uIn,d0,ze+CH+0.5),[0.012,0.012,0.006,0.006],null,F.O(-1,0,0));};
  tube(B.dSE,B.div0,seF,true,true);tube(B.div1,B.dNW,nwF,true,true);
  // tünel içinde yan duvarlar yay ile duvar uçları arası (u 29…arc) zaten açık duvarlar; yay ucuna kadar devam
  /* PORTAL: yay boyunca alın duvarı (tavandan güverteye), üstte başlık + korkuluk; alt kenar pahlı */
  {const run=[];const fl=d=>d>=(B.div0+B.div1)/2?nwF:seF;
   for(let i=0;i<ARC.length-1;i++){const [da,ua]=ARC[i],[db,ub]=ARC[i+1];const za=fl(da)(ua)+CH,zb=fl(db)(ub)+CH,ra=deckT(da),rb=deckT(db);
    const tn=0.95+0.06*jit(i*3.3);
    // dış yüz (GB'ye bakar): normal −u yönlü (yayın dışı)
    const out=F.O(-(db-da),(ub-ua),0);const o=[out[0],0,out[2]];const lo=Math.hypot(o[0],o[2]);const oo=[o[0]/lo,0,o[2]/lo];
    CO.quad(P(ua,da,za),P(ub,db,zb),P(ub,db,rb+0.1),P(ua,da,ra+0.1),[0.7*tn,0.7*tn,0.95*tn,0.95*tn],[[ua/2.5+da/2.5,1-(ra-za)/6],[ub/2.5+db/2.5,1-(rb-zb)/6],[ub/2.5+db/2.5,1],[ua/2.5+da/2.5,1]],oo);
    // alt kenar (tavana dönen kalınlık 0.8 m)
    CO.quad(P(ua,da,za),P(ub,db,zb),P(ub+0.8,db,zb),P(ua+0.8,da,za),0.45,null,[0,-1,0]);
    // başlık
    CO.quad(P(ua,da,ra+0.1),P(ub,db,rb+0.1),P(ub+0.4,db,rb+0.1),P(ua+0.4,da,ra+0.1),0.88,null,UP);
    if(!run.length)run.push([...F.W(ua+0.2,da),ra+0.1]);run.push([...F.W(ub+0.2,db),rb+0.1]);}
   railing(run);
   }
  /* yol çizgileri (çukur + tünel): kenar çizgileri, kesik şerit ayırıcı (3 m / 6 m), oklar */
  const strp=(u0,u1,d,w,fl)=>{for(let u=u0;u<u1-1e-6;u+=2){const e=Math.min(u1,u+2),G=u>=29?MI:PM,la=u>=29?Lin(u):1,lb=e>=29?Lin(e):1;
    (u>=29?LT:PM).quad(P(u,d-w/2,fl(u)+0.006),P(e,d-w/2,fl(e)+0.006),P(e,d+w/2,fl(e)+0.006),P(u,d+w/2,fl(u)+0.006),[la,lb,lb,la],[[0,u/4],[0,e/4],[1,e/4],[1,u/4]],UP);}};
  const dash=(u0,u1,d,fl)=>{for(let u=u0;u<u1;u+=9)strp(u,Math.min(u1,u+3),d,0.12,fl);};
  // GD yolu (kuzeye tünele giden, d −14.9…−2.2): kenar 0.5 m içeride; 3 şerit (≈3.9 m)
  strp(B.uSE0,B.uIn,B.dSE+0.5,0.15,seF);strp(B.uSE0,B.uIn,B.div0-0.4,0.15,seF);dash(B.uSE0,B.uIn,B.dSE+0.5+3.9,seF);dash(B.uSE0,B.uIn,B.dSE+0.5+7.8,seF);
  strp(B.uNW0,B.uIn,B.div1+0.4,0.15,nwF);strp(B.uNW0,B.uIn,B.dNW-0.5,0.15,nwF);dash(B.uNW0,B.uIn,B.div1+0.4+3.8,nwF);dash(B.uNW0,B.uIn,B.div1+0.4+7.6,nwF);
  // oklar: GD yolu tünele doğru (+u), KB yolu dışarı (−u)
  const arrow=(uc,dc,fl,dir)=>{const uv=mkuv('str',dir<0),L=5,Wd=1.25,G=uc>=29?LT:MK,l=uc>=29?Lin(uc):1;const pt=(a,b)=>P(uc+dir*a,dc+dir*b,fl(uc+dir*a)+0.007);
   G.quad(pt(-L/2,Wd/2),pt(-L/2,-Wd/2),pt(L/2,-Wd/2),pt(L/2,Wd/2),l,uv,UP);};
  for(const k of [0,1,2]){arrow(-30,B.dSE+0.5+1.95+3.9*k,seF,1);arrow(-60,B.div1+0.4+1.9+3.8*k,nwF,-1);}
  /* yağ izleri + rögar (çukur) */
  for(let k=0;k<14;k++){const u=R(-70,25),d=rnd()<0.5?R(B.dSE+1,B.div0-1):R(B.div1+1,B.dNW-1),fl=d<-1.9?seF:nwF,uv=cuv('stain');const c_=Math.cos(R(0,3)),s_=Math.sin(R(0,3)),L_=R(0.6,1.3),W_=R(0.5,0.9);
   const pt=(a,b)=>P(u+a*c_-b*s_,d+a*s_+b*c_,fl(u+a*c_-b*s_)+0.01);DE.quad(pt(-L_/2,-W_/2),pt(L_/2,-W_/2),pt(L_/2,W_/2),pt(-L_/2,W_/2),1,uv,UP);}
  /* kenar lidleri: duvar dışından 6 m, araziyle aynı malzeme (DOP20) */
  C._lids=[];
  C._lids.push({F,step:2,u0:B.uNW0,u1:ARC[ARC.length-1][1]+0.5,d0:u=>dNW(u),d1:u=>dNW(u)+6,zf:(u,d,h)=>Math.max(h,rNT(Math.min(u,30)))+0.02});
  C._lids.push({F,step:2,u0:B.uSE0-1,u1:ARC[0][1]+0.5,d0:()=>B.dSE-6,d1:()=>B.dSE,zf:(u,d,h)=>Math.max(h,rST(Math.min(u,30)))+0.02});
  C._lids.push({F,u0:29,u1:52,d0:()=>B.dSE-6,d1:()=>B.dNW+6,clip:(u,d)=>u>=arcU(Math.max(B.dSE,Math.min(B.dNW,d)))-0.05,zf:(u,d,h)=>Math.max(h,deckT(d))+0.02,step:1});
  C._lids.push({F,u0:52,u1:B.uIn+(window.TUNEL_EK?10:3.6),d0:()=>B.dSE-(window.TUNEL_EK?7:3.6),d1:()=>B.dNW+(window.TUNEL_EK?7:3.6),zf:(u,d,h)=>h+0.02,step:2});   // tüpün üstü (zemin tüp boyunca indirildi)
  // GD yolu yüzeye çıktığı yerde (u<−80) yol ile KB çukuru arası: ayırıcı üst şeridi
 }

 /* ---------- 6) STADTBAHN RAMPASI (Charlottenstraße): beton tekne, iki hat, ışık geçiş lamelleri, portal, katener ---------- */
 {const F=FS,P=F.P,W=F.W,dc=(SB.dN+SB.dS)/2;
  const fl=sbFloor;
  // teknenin tabanı: balast (koyu gri-kahve) + traversler + raylar
  const BAL=new GB(),BT=new GB();const tracks=[dc-1.8,dc+1.8],WD=SB.dN-SB.dS;
  // balast + beton traversler tek dokuda (enine 7.6 m, boyuna 0.65 m = bir travers aralığı)
  const balTex=(()=>{const c=mkCv(64,512),x=c.getContext('2d');x.fillStyle='#6b665e';x.fillRect(0,0,64,512);
   for(let k=0;k<2600;k++){const v=R(70,150);x.fillStyle=`rgba(${v|0},${(v*0.96)|0},${(v*0.9)|0},${R(0.4,0.9)})`;x.fillRect(R(0,64),R(0,512),R(1,3),R(1,3));}
   for(const t of tracks){const y0=(t-1.2-SB.dS)/WD*512,y1=(t+1.2-SB.dS)/WD*512;x.fillStyle='#8d8a84';x.fillRect(20,y0,26,y1-y0);x.fillStyle='rgba(60,58,54,0.5)';x.fillRect(20,y0,2,y1-y0);x.fillRect(44,y0,2,y1-y0);
    for(let k=0;k<60;k++){x.fillStyle=`rgba(${rnd()<0.5?'70,68,64':'170,168,160'},0.25)`;x.fillRect(R(20,46),R(y0,y1),R(1,3),R(1,4));}
    for(const o of [-0.7175,0.7175]){const yy=(t+o-SB.dS)/WD*512;x.fillStyle='rgba(40,36,32,0.9)';x.fillRect(22,yy-5,22,10);}}
   for(let y=0;y<512;y++)if(rnd()<0.2){x.fillStyle='rgba(120,70,30,0.12)';x.fillRect(0,y,64,1);}   // pas tozu
   const t=toTex(c,true,false);return t;})();
  for(let u=-30;u<SB.u1;u+=3){const e=Math.min(SB.u1,u+3),za=fl(u),zb=fl(e),l=u<SB.u0?Math.max(0.15,Math.exp((u-SB.u0)/8)):1;
   BT.quad(P(u,SB.dS,za+0.12),P(e,SB.dS,zb+0.12),P(e,SB.dN,zb+0.12),P(u,SB.dN,za+0.12),[l,l,l,l],[[u/0.65,0],[e/0.65,0],[e/0.65,1],[u/0.65,1]],UP);}

  // raylar: Ri profili yerine basit 0.07×0.15 kutu (standart açıklık 1.435)
  for(const tc of tracks)for(const off of [-0.7175,0.7175]){const u0=-28,u1=SB.u1-0.3,L=u1-u0,ang=Math.atan2(fl(u1)-fl(u0),L),len=Math.hypot(L,fl(u1)-fl(u0));
   const g=new THREE.BoxGeometry(len,0.15,0.07);g.rotateZ(ang);const um=(u0+u1)/2;BAL.geo(g,F,um,tc+off,fl(um)+0.255,(X,Y)=>Y>0.05?0.72:0.32);}
  BT.mesh(std({map:balTex,roughness:0.95}),false,true);
  {const t0=LANDMARKS.stats.tris||0;BAL.mesh(MT.metal,false,true);C.stats.g_bal=(LANDMARKS.stats.tris||0)-t0;}
  // duvarlar + parapet (beton, 0.9 m) + korkuluk
  for(const [d,sg] of [[SB.dS,1],[SB.dN,-1]]){const run=[];for(let u=SB.u0;u<SB.u1-1e-6;u+=2.5){const e=Math.min(SB.u1,u+2.5),za=fl(u),zb=fl(e),ra=sbRim(u),rb=sbRim(e),tn=0.93+0.1*jit(u*2.1+sg);
    CO.quad(P(u,d,za),P(e,d,zb),P(e,d,rb+0.9),P(u,d,ra+0.9),[0.6*tn,0.6*tn,1*tn,1*tn],[[u/2.5,1-(ra+0.9-za)/6],[e/2.5,1-(rb+0.9-zb)/6],[e/2.5,1],[u/2.5,1]],F.O(0,sg,0));
    CO.quad(P(u,d-sg*0.3,rb+0.9),P(e,d-sg*0.3,rb+0.9),P(e,d-sg*0.3,rb),P(u,d-sg*0.3,ra),0.82*tn,[[u/2.5,0.86],[e/2.5,0.86],[e/2.5,1],[u/2.5,1]],F.O(0,-sg,0));
    CO.quad(P(u,d,ra+0.9),P(e,d,rb+0.9),P(e,d-sg*0.3,rb+0.9),P(u,d-sg*0.3,ra+0.9),0.9*tn,[[u/2.5,0.3],[e/2.5,0.3],[e/2.5,0.33],[u/2.5,0.33]],UP);
    if(!run.length)run.push([...W(u,d-sg*0.15),ra+0.9]);run.push([...W(e,d-sg*0.15),rb+0.9]);}
   railing(run);}
  // portal alnı (u = u0): tavan (taban+5.2) ile parapet üstü arası; tünel içi kısa tüp + karanlık dip
  {const u=SB.u0,zf=fl(u),zc=zf+5.2,zt=sbRim(u)+0.9;
   CO.quad(P(u,SB.dS-0.3,zc),P(u,SB.dN+0.3,zc),P(u,SB.dN+0.3,zt),P(u,SB.dS-0.3,zt),[0.75,0.75,0.95,0.95],[[0,1-(zt-zc)/6],[3,1-(zt-zc)/6],[3,1],[0,1]],F.O(1,0,0));
   CO.quad(P(u,SB.dS,zc),P(u,SB.dN,zc),P(u-0.6,SB.dN,zc),P(u-0.6,SB.dS,zc),0.4,null,[0,-1,0]);
   for(let a=u;a>-30;a-=3){const b=a-3,l=Math.max(0.06,Math.exp((a-u)/7)),l2=Math.max(0.06,Math.exp((b-u)/7));
    for(const [d,sg] of [[SB.dS,1],[SB.dN,-1]])CI.quad(P(a,d,fl(a)),P(b,d,fl(b)),P(b,d,fl(b)+5.2),P(a,d,fl(a)+5.2),[0.6*l,0.6*l2,0.4*l2,0.4*l],[[a/2.5,0.3],[b/2.5,0.3],[b/2.5,1],[a/2.5,1]],F.O(0,sg,0));
    CI.quad(P(a,SB.dS,fl(a)+5.2),P(b,SB.dS,fl(b)+5.2),P(b,SB.dN,fl(b)+5.2),P(a,SB.dN,fl(a)+5.2),[0.25*l,0.25*l2,0.25*l2,0.25*l],null,[0,-1,0]);}
   BK.quad(P(-30,SB.dS,fl(-30)-0.3),P(-30,SB.dN,fl(-30)-0.3),P(-30,SB.dN,fl(-30)+5.5),P(-30,SB.dS,fl(-30)+5.5),0.01,null,F.O(1,0,0));}
  // ışık geçiş lamelleri: u 3…16, ~1 m aralık, 13 adet (DOP20'de sayıldı), beton kiriş 0.3×0.6
  for(let k=0;k<13;k++){const u=SB.u0+0.6+k*1.02,z=sbRim(u)+0.9;bx(CO,F,u-0.15,u+0.15,SB.dS-0.3,SB.dN+0.3,z-0.6,z-0.02,0.82,{bottom:true});}
  // katener: iki hat üstünde temas teli (taban+5.0), her 25 m'de duvardan konsol
  for(const tc of tracks){const u0=SB.u0-2,u1=SB.u1;const g=new THREE.CylinderGeometry(0.012,0.012,1,4);
   for(let u=u0;u<u1-1e-6;u+=5){const e=Math.min(u1,u+5),za=fl(u)+5.0,zb=fl(e)+5.0,L=Math.hypot(e-u,zb-za);const gg=g.clone();gg.scale(1,L,1);gg.rotateZ(-Math.PI/2+Math.atan2(zb-za,e-u));MO.geo(gg,F,(u+e)/2,tc,(za+zb)/2,()=>0.15);}}
  for(let u=SB.u0+10;u<SB.u1-5;u+=25){const z=fl(u)+5.35;bx(MO,F,u-0.05,u+0.05,SB.dS,SB.dN,z,z+0.12,0.3,{bottom:true});
   for(const tc of tracks)bx(MO,F,u-0.02,u+0.02,tc-0.02,tc+0.02,fl(u)+5.0,z,0.25,{});}
  C._lids.push({F,step:2,u0:SB.u0-3,u1:SB.u1+3,d0:()=>SB.dN,d1:()=>SB.dN+6,zf:(u,d,h)=>Math.max(h,sbRim(Math.max(0,u)))+0.02});
  C._lids.push({F,step:2,u0:SB.u0-3,u1:SB.u1+3,d0:()=>SB.dS-6,d1:()=>SB.dS,zf:(u,d,h)=>Math.max(h,sbRim(Math.max(0,u)))+0.02});
  C._lids.push({F,u0:-33.5,u1:SB.u0,d0:()=>SB.dS-3.4,d1:()=>SB.dN+3.4,zf:(u,d,h)=>Math.max(h,u>-6?sbRim(0):h)+0.02,step:1.5});   // tünelin üstü
  C._lids.push({F,u0:SB.u1,u1:SB.u1+3,d0:()=>SB.dS,d1:()=>SB.dN,zf:(u,d,h)=>Math.max(h,sbFloor(SB.u1))+0.02});
 }

 /* ---------- 7) WAISENHAUS RAMPASI (Stadtbahn Verteilerebene girişi — EMİN DEĞİL): granit duvarlar, cam korkuluk, cam saçak, U tabelası ---------- */
 {const F=FR,P=F.P,W=F.W;
  const fl=rpFloor;
  // zemin (granit plak)
  for(let s=RP.s0;s<RP.s1-1e-6;s+=1.5){const e=Math.min(RP.s1,s+1.5),k=0.8+0.08*jit(s*5.1);const q=[P(s,-RW,fl(s)),P(e,-RW,fl(e)),P(e,RW,fl(e)),P(s,RW,fl(s))];
   PV.quad(q[0],q[1],q[2],q[3],k,q.map(v=>[v[0]/4,-v[2]/4]),UP);}
  // duvarlar (açık gri sıva/beton) + üst bordür
  for(const [d,sg] of [[-RW,1],[RW,-1]]){const run=[];for(let s=RP.s0;s<RP.s1-1e-6;s+=2){const e=Math.min(RP.s1,s+2),za=fl(s)-0.05,zb=fl(e)-0.05,ra=rpRim(s)+0.15,rb=rpRim(e)+0.15;
    CO.quad(P(s,d,za),P(e,d,zb),P(e,d,rb),P(s,d,ra),[0.72,0.72,0.98,0.98],[[s/2.5,1-(ra-za)/6],[e/2.5,1-(rb-zb)/6],[e/2.5,1],[s/2.5,1]],F.O(0,sg,0));
    CO.quad(P(s,d,ra),P(e,d,rb),P(e,d-sg*0.3,rb),P(s,d-sg*0.3,ra),0.92,null,UP);
    if(!run.length)run.push([s,d-sg*0.12,ra]);run.push([e,d-sg*0.12,rb]);}
   // paslanmaz küpeşte + cam panel (Schlossplatz girişleriyle aynı dil)
   for(let i=0;i<run.length-1;i++){const [sa,da,za]=run[i],[sb,db,zb]=run[i+1];
    for(const s of [sa])bx(MO,F,s-0.03,s+0.03,da-0.03,da+0.03,za,za+1.05,0.55,{});
    bx(MO,F,sa,sb,da-0.03,da+0.03,(za+zb)/2+1.02,(za+zb)/2+1.08,0.58,{});
    GL.quad(P(sa,da,za+0.08),P(sb,db,zb+0.08),P(sb,db,zb+0.98),P(sa,da,za+0.98),[0.85,0.93,0.95],null,F.O(0,1,0));}}
  // giriş ucunda (kuzey) alçak bordür; derin uçta (güney) cam kapılar
  {const s=RP.s1,z=fl(s);bx(CO,F,s,s+0.4,-RW-0.3,RW+0.3,z+2.72,rpRim(s)+0.15,0.85,{});   // kapı altı açık: ubahn_stations.js Charlottenplatz dağıtım katı
   GL.quad(P(s-0.01,-RW+0.2,z),P(s-0.01,RW-0.2,z),P(s-0.01,RW-0.2,z+2.6),P(s-0.01,-RW+0.2,z+2.6),[0.85,0.93,0.95],null,F.O(-1,0,0));   // şeffaf cam kapı (arkada ubahn_stations.js dağıtım katı)
   for(const dd of [-RW+0.2,-0.02,RW-0.24])bx(MO,F,s-0.06,s-0.01,dd,dd+0.06,z,z+2.6,0.2,{});bx(MO,F,s-0.06,s-0.01,-RW+0.2,RW-0.2,z+2.6,z+2.72,0.2,{});
   LP.quad(P(s-0.02,-RW+0.25,z+3.0),P(s-0.02,RW-0.25,z+3.0),P(s-0.02,RW-0.25,z+3.25),P(s-0.02,-RW+0.25,z+3.25),[0.95,0.97,1.0],null,F.O(-1,0,0));}
  // cam saçak: s 25…41.5, 4 bölme, çelik çerçeve (yerden 2.6 m), hafif eğimli
  {const [c0,c1]=RP.canopy,n=4,hz=s=>rpRim(s)+2.6;
   for(let k=0;k<n;k++){const a=c0+(c1-c0)*k/n,b=c0+(c1-c0)*(k+1)/n;
    GL.quad(P(a,-RW-0.3,hz(a)),P(b,-RW-0.3,hz(b)),P(b,RW+0.3,hz(b)+0.15),P(a,RW+0.3,hz(a)+0.15),[0.8,0.9,0.92],null,UP);
    bx(MO,F,a-0.06,a+0.06,-RW-0.35,RW+0.35,hz(a)-0.12,hz(a)+0.02,0.85,{bottom:true});}
   bx(MO,F,c1-0.06,c1+0.06,-RW-0.35,RW+0.35,hz(c1)-0.12,hz(c1)+0.02,0.85,{bottom:true});
   for(const d of [-RW-0.32,RW+0.32]){bx(MO,F,c0,c1,d-0.05,d+0.05,hz(c0)-0.12,hz(c0)+0.02,0.85,{bottom:true});
    for(const s of [c0+0.2,(c0+c1)/2,c1-0.2])bx(MO,F,s-0.07,s+0.07,d-0.07,d+0.07,rpRim(s)+0.1,hz(s)-0.1,0.85,{});}}
  // U tabelası (stel) giriş ucunda + istasyon adı
  {const s=RP.s0-1.2,d=RW+1.0,z=rpRim(s);bx(MO,F,s-0.09,s+0.09,d-0.09,d+0.09,z,z+3.0,0.27,{});
   C._usign={P:P(s+0.1,d,z+3.35),rot:Math.atan2(F.tx,-F.ty)+Math.PI,F,s,d,z};}
  // tavan lambası (saçak altı)
  for(let s=27;s<41;s+=3.5)LP.quad(P(s,-0.15,rpRim(s)+2.44),P(s+1.2,-0.15,rpRim(s)+2.44),P(s+1.2,0.15,rpRim(s)+2.44),P(s,0.15,rpRim(s)+2.44),[1,0.95,0.85],null,[0,-1,0]);
  // Kapaklar, indirilen zemin üçgenlerinin TAMAMINI örtmeli: indirme payı 3.2 m + ızgara köşegeni ~2.8 m → 6.2 m.
  // (Önceden 4 m idi; aradaki aşağı eğik zemin üçgenleri gece/gündüz testere dişi gibi görünüyordu.)
  const LW_=6.4,zl=(u,d,h)=>Math.max(h,rpRim(Math.max(RP.s0,Math.min(u,RP.s1)))*Math.max(0,1-Math.max(0,Math.abs(d)-RW-1.5)/3)+h*Math.min(1,Math.max(0,Math.abs(d)-RW-1.5)/3))+0.02;
  C._lids.push({F,u0:RP.s0-LW_,u1:RP.s1+LW_,d0:()=>RW,d1:()=>RW+LW_,zf:zl,step:1});
  C._lids.push({F,u0:RP.s0-LW_,u1:RP.s1+LW_,d0:()=>-RW-LW_,d1:()=>-RW,zf:zl,step:1});
  C._lids.push({F,u0:RP.s0-LW_,u1:RP.s0,d0:()=>-RW,d1:()=>RW,zf:(u,d,h)=>Math.max(h,rpRim(RP.s0))+0.02});
  C._lids.push({F,u0:RP.s1,u1:RP.s1+LW_,d0:()=>-RW,d1:()=>RW,zf:(u,d,h)=>Math.max(h,rpRim(RP.s1))+0.02});
 }

 /* ---------- 8) ÇİMLİ ADADAKİ D BİÇİMLİ YAPI (havalandırma / acil çıkış? — EMİN DEĞİL): beton kenar, ızgara üst ---------- */
 {const cx=165,cy=-169.2,F=mkFr(cx,cy,0),P=F.P,h=SH(cx,cy)+KERB;
  const pts=[];for(let k=0;k<=12;k++){const a=Math.PI+Math.PI*k/12;pts.push([5.6*Math.cos(a),-0.5+4.6*Math.sin(a)]);}pts.push([5.6,4.4],[-5.6,4.4]);
  for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length];const ha=SH(cx+a[0],cy+a[1]),hb=SH(cx+b[0],cy+b[1]);
   CO.quad([cx+a[0],ha,-(cy+a[1])],[cx+b[0],hb,-(cy+b[1])],[cx+b[0],h+0.9,-(cy+b[1])],[cx+a[0],h+0.9,-(cy+a[1])],[0.7,0.7,0.95,0.95],[[i,0.7],[i+1,0.7],[i+1,0.85],[i,0.85]],[(a[0]+b[0])/2,0,-(a[1]+b[1])/2]);}
  const tri=THREE.ShapeUtils.triangulateShape(pts.map(p=>new THREE.Vector2(p[0],p[1])),[]);
  for(const t of tri)MO.quad([cx+pts[t[0]][0],h+0.9,-(cy+pts[t[0]][1])],[cx+pts[t[1]][0],h+0.9,-(cy+pts[t[1]][1])],[cx+pts[t[2]][0],h+0.9,-(cy+pts[t[2]][1])],[cx+pts[t[2]][0],h+0.9,-(cy+pts[t[2]][1])],0.28,null,UP);
  for(let x=-5.2;x<=5.2;x+=0.6){const y0=-0.5-4.6*Math.sqrt(Math.max(0,1-(x/5.6)**2))+0.25;bx(MO,F,x-0.03,x+0.03,y0,4.15,h+0.9,h+0.93,0.5,{});}
  LANDMARKS.lib.collider&&LANDMARKS.lib.collider(pts.map(p=>[cx+p[0],cy+p[1]]),h-0.2,h+0.95);}

 /* ---------- 9) SOKAK MOBİLYASI ---------- */
 const curbEdges=[];{const n=ROAD.length,sO=signedA(ROAD)>0?1:-1;for(let i=0;i<n;i++)if(RF[i]===1)curbEdges.push([ROAD[i],ROAD[(i+1)%n],sO]);
  for(const h of HOLES){if(h.k==='sb')continue;const s_=signedA(h.p)>0?-1:1;for(let i=0;i<h.p.length;i++)curbEdges.push([h.p[i],h.p[(i+1)%h.p.length],s_]);}}
 // en yakın bordürün yol dışı tarafına, bordürden off m geride
 const snap=(x,y,off=0.7)=>{let best=[x,y],bd=1e9;for(const [a,b,s_] of curbEdges){const dx=b[0]-a[0],dy=b[1]-a[1],L2=dx*dx+dy*dy;if(L2<1e-6)continue;const t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/L2));const px=a[0]+dx*t,py=a[1]+dy*t,dd=Math.hypot(px-x,py-y);if(dd<bd){bd=dd;const L=Math.sqrt(L2);best=[px+dy/L*s_*off,py-dx/L*s_*off];}}return best;};
 const onIsl=(x,y)=>HOLES.some(h=>h.k!=='sb'&&pip(h.p,x,y));
 const baseZ=(x,y)=>SH(x,y)+(onIsl(x,y)?KERB:0.02);
 const ANTH=0.16;  // antrasit (RAL 7016 benzeri) direk
 // sinyal lambası: 3'lü araç ya da 2'li yaya kafası; dir = kafanın baktığı yön (radyan, dünya); state: 'r','y','g'
 const SL=new GB();
 const lampCol={r:[1.0,0.12,0.06],y:[1.0,0.62,0.05],g:[0.15,1.0,0.45],off:[0.05,0.05,0.05]};
 const head=(x,y,z,dir,n,state,ped)=>{const F=mkFr(x,y,dir*180/Math.PI);const w=ped?0.32:0.34,hh=n*0.33+0.1;
  bx(MO,F,-0.16,0.06,-w/2,w/2,z,z+hh,ANTH*0.5,{bottom:true});                       // gövde
  bx(MO,F,-0.12,-0.1,-w/2-0.12,w/2+0.12,z-0.06,z+hh+0.06,0.05,{bottom:true});        // arka plaka (siyah, beyaz kenarsız)
  for(let k=0;k<n;k++){const zz=z+hh-0.2-k*0.33,s=ped?(k===0?'r':'g'):['r','y','g'][k],on=state===s;
   const c=on?lampCol[s]:[lampCol[s][0]*0.12,lampCol[s][1]*0.12,lampCol[s][2]*0.12];
   const disc=new THREE.CircleGeometry(0.105,12).rotateY(Math.PI/2);(on?SL:MO).geo(disc,F,0.065,0,zz,()=>c);
   bx(MO,F,0.06,0.2,-0.13,0.13,zz+0.11,zz+0.13,0.04,{bottom:true});}};            // siperlik
 const pole=(x,y,h,r=0.06)=>{const g=new THREE.CylinderGeometry(r*0.85,r,h,10);const F=mkFr(x,y,0);MO.geo(g,F,0,0,baseZ(x,y)+h/2-0.05,()=>ANTH);};
 // trafik ışığı direği: araç kafası (yön: gelen trafiğe), isteğe yaya kafası + sarı buton kutusu
 const signal=(x0,y0,dir,state,ped,pedDir,pedState)=>{const [x,y]=snap(x0,y0,0.6),z=baseZ(x,y);pole(x,y,3.6);head(x+Math.cos(dir)*0.12,y+Math.sin(dir)*0.12,z+2.3,dir,3,state,false);
  if(ped!==false){const pd=pedDir===undefined?dir+Math.PI/2:pedDir;head(x+Math.cos(pd)*0.12,y+Math.sin(pd)*0.12,z+1.75,pd,2,pedState||'r',true);
   const F=mkFr(x,y,pd*180/Math.PI);bx(MO,F,0.07,0.18,-0.07,0.07,z+1.0,z+1.25,[0.85,0.62,0.05],{bottom:true});}};
 // ayaklı ana sinyal (Ausleger): 6.3 m direk + kol, kolda 2 kafa şerit üstünde
 const mastSignal=(x0,y0,dir,armLen,state)=>{const [x,y]=snap(x0,y0,0.7),z=baseZ(x,y);pole(x,y,6.6,0.11);const F=mkFr(x,y,dir*180/Math.PI-90);   // u = kol yönü: sürücünün soluna (şeritlerin üstüne)
  const g=new THREE.CylinderGeometry(0.06,0.08,armLen,8).rotateZ(Math.PI/2);MO.geo(g,F,armLen/2,0,z+6.2,()=>ANTH);
  for(const t of [armLen*0.55,armLen*0.95]){const w=F.W(t,0);head(w[0]+Math.cos(dir)*0.1,w[1]+Math.sin(dir)*0.1,z+5.0,dir,3,state,false);bx(MO,F,t-0.03,t+0.03,-0.03,0.03,z+6.0,z+6.2,ANTH,{});}
  head(x+Math.cos(dir)*0.14,y+Math.sin(dir)*0.14,z+2.3,dir,3,state,false);};
 // sokak lambası: çift kollu (refüj) ya da tek kollu (kaldırım; arm yönü yola)
 // Tek kollu: Eren'in fotoğrafları (f13b7d34, 493887bd) — yüksek direk, kısa kol, YASSI dikdörtgen LED kutusu. Çift kollu: refüjlerde.
 const LENS=new GB();
 const streetLamp=(x0,y0,armDir,dbl,h=10,noSnap)=>{const [x,y]=noSnap?[x0,y0]:snap(x0,y0,dbl?-0:0.8),z=baseZ(x,y),F=mkFr(x,y,armDir*180/Math.PI);
  if(!dbl)h=Math.max(h,11);
  MO.geo(new THREE.CylinderGeometry(0.075,0.13,h,10),F,0,0,z+h/2,()=>0.33);
  for(const s_ of dbl?[-1,1]:[1]){const al=dbl?1.7:1.1,arm=new THREE.CylinderGeometry(0.04,0.05,al,6).rotateZ(Math.PI/2);MO.geo(arm,F,s_*al/2,0,z+h-0.05,()=>0.33);
   const hx=s_*(al+(dbl?0.05:0.4));
   if(dbl){const lum=new THREE.SphereGeometry(1,12,6);lum.scale(0.36,0.07,0.22);MO.geo(lum,F,hx,0,z+h-0.08,(X,Y)=>Y<0?[0.55,0.55,0.52]:0.3);}
   else MO.geo(new THREE.BoxGeometry(0.95,0.09,0.36),F,hx,0,z+h-0.04,()=>0.3);                     // yassı LED kutusu
   LENS.geo(new THREE.BoxGeometry(dbl?0.5:0.82,0.012,dbl?0.3:0.28),F,hx,0,z+h-(dbl?0.15:0.09),()=>[1,1,1]);
   const w=F.W(hx,0);STREET_LIGHTS.push({x:w[0],y:w[1],h:z+h-0.1,type:'led',i:0.7});}};
 // yol çevresi bariyer (Absperrgitter, galvaniz): ada uçlarında
 const fence=(a,b)=>{const z0=SH(...a)+KERB,z1=SH(...b)+KERB;railing([[a[0],a[1],z0-0.05],[b[0],b[1],z1-0.05]]);};

 // YERLEŞİM — kaynak: DOP20 (durma çizgileri, ada uçları, direk gölgeleri). Direkler en yakın bordürün arkasına oturtulur; tam yerler EMİN DEĞİL (±1–2 m).
 const deg=a=>a*Math.PI/180;
 // Planie GB yolu (kavşağa GD yönünde giriyor, yön ≈ −57°): sağ kaldırımda kollu ana sinyal, refüj ucunda ikinci
 mastSignal(104.5,-179.5,deg(123),9.0,'r');signal(116.5,-167.5,deg(123),'r',true,deg(213),'g');
 // KA'dan gelen sapak yol (büyük adanın güneyi, GB'ye akıyor; durma çizgisi ≈ (160,−193))
 signal(157,-191.5,deg(30),'r',true,deg(120),'g');mastSignal(176.5,-196.5,deg(30),7.5,'r');
 // KA kuzeye giden yol: ada uçlarında yaya ışıkları
 signal(148.6,-188.5,deg(-100),'g',true,deg(170),'r');signal(144,-147,deg(-80),'g',true,deg(180),'r');
 // Charlottenstraße batıya giden kol (kavşağa giriyor, yön ≈ 145°): kuzey kaldırımda kollu sinyal, rampa duvarı ucunda ikinci
 {const w=FS.W(-14,11.2);mastSignal(w[0],w[1],deg(-34.7),9.5,'g');const w2=FS.W(-1.5,4.9);signal(w2[0],w2[1],deg(-34.7),'g',false);}
 // Charlottenstraße doğuya çıkan kol: güney kaldırımda yaya ışığı
 {const w=FS.W(-12,-13);signal(w[0],w[1],deg(145.3),'r',true,deg(55),'g');}
 // Hauptstätter/Dorotheenstr. tarafı (GB, Waisenhaus güneyi): yaya ışıkları
 signal(100,-249,deg(30),'r',true,deg(-60),'g');signal(88,-247,deg(-150),'r',true,deg(120),'g');
 // merkez sekizgen ada: yüksek aydınlatma direği (DOP20 gölge boyundan ~20 m; EMİN DEĞİL)
 {const x=135,y=-222.5,z=SH(x,y)+KERB,F=mkFr(x,y,0);MO.geo(new THREE.CylinderGeometry(0.16,0.3,20,12),F,0,0,z+10,()=>0.35);
  for(let k=0;k<4;k++){const a=k*Math.PI/2+0.3,ax=Math.cos(a),ay=Math.sin(a);const Fa=mkFr(x,y,a*180/Math.PI);const arm=new THREE.CylinderGeometry(0.05,0.06,2.4,6).rotateZ(Math.PI/2);MO.geo(arm,Fa,1.2,0,z+19.6,()=>0.33);
   const lum=new THREE.SphereGeometry(1,12,6);lum.scale(0.45,0.09,0.28);MO.geo(lum,Fa,2.4,0,z+19.55,(X,Y)=>Y<0?[0.6,0.6,0.56]:0.3);
   LENS.geo(new THREE.BoxGeometry(0.6,0.012,0.36),Fa,2.4,0,z+19.45,()=>[1,1,1]);const w=Fa.W(2.4,0);STREET_LIGHTS.push({x:w[0],y:w[1],h:z+19.4,type:'led',i:0.45});}}
 // küçük adalar: yaya ışıkları
 signal(125,-229,deg(-30),'r',true,deg(60),'g');signal(119.5,-240,deg(150),'r',true,deg(240),'g');signal(136,-252,deg(110),'g',true,deg(200),'r');
 signal(145.7,-219.5,deg(-120),'r',true,deg(150),'g');signal(136.2,-210.5,deg(80),'g',true,deg(170),'r');signal(155.5,-205,deg(-150),'r',true,deg(120),'g');
 // sokak lambaları: refüjlerde çift kollu, kaldırımlarda tek kollu (10 m, Planie ile aynı tip)
 streetLamp(99.5,-140.5,deg(-55+90),true,10,true);streetLamp(110.5,-155.5,deg(-55+90),true,10,true);
 streetLamp(170,-150,deg(115),true,10,true);streetLamp(158,-178,deg(115),true,10,true);
 streetLamp(85,-142,deg(33),false);streetLamp(106,-183,deg(33),false);streetLamp(150,-122,deg(-60),false);streetLamp(186,-160,deg(200),false);
 streetLamp(114,-212,deg(-10),false);streetLamp(112,-238,deg(5),false);streetLamp(70,-247,deg(60),false);streetLamp(55,-226,deg(-120),false);
 {for(const u of [-5,25,55]){const w=FS.W(u,12.2);streetLamp(w[0],w[1],deg(-34.7-90),false,10,true);const w2=FS.W(u+12,-13.8);streetLamp(w2[0],w2[1],deg(-34.7+90),false,10,true);}}
 {for(const u of [-100,-65,-30,0]){const w=FB.W(u,dNW(u)+1.3);streetLamp(w[0],w[1],deg(47-90),false,9,true);const w2=FB.W(u+15,B.dSE-1.3);if(u+15>B.uSE0+2&&u+15<27)streetLamp(w2[0],w2[1],deg(47+90),false,9,true);}}
 // bariyerler (galvaniz yaya yönlendirme): Planie refüj ucu ve büyük ada güney ucu
 fence([114.5,-167.8],[111.7,-165.2]);fence([151.5,-190.4],[156,-190.9]);

 /* ---------- 9b) CHARLOTTENPLATZ EKLERİ (Eren'in fotoğrafları 22c163a9, 493887bd, f13b7d34; konumlar DOP20 kesitinden) ----------
    - U-Bahn cam kulübe girişi: StadtPalais (Konrad-Adenauer-Str. 2) önündeki kaldırımda; DOP20'de ~7 × 4.5 m açık gri çatı + gölgesi,
      merkez ≈(174,−206), uzun eksen ≈64°. Yükseklik ~3 m (gölge boyundan, EMİN DEĞİL).
    - Önünde bilet makinesi / ilan panoları sırası (fotoğraf: 5 beyaz kutu, renkli afişler). Sarı "U" pilonu kulübenin köşesinde.
    - "Stuttgarter Stadtgeschichten" beton steli: kulübenin arkasında (fotoğraf). Yükseklik ~6 m VARSAYIM.
    - Mavi "sağdan geç" (Z 222) + kırmızı-beyaz yönlendirme babası: küçük çimli adanın batı ucunda (fotoğraf; tam yer EMİN DEĞİL).
    - "BUS" şerit yazısı: Konrad-Adenauer-Str. kuzeye giden sağ şerit (bordür yanı), fotoğraftaki gibi. */
 {const KF=mkFr(174,-206,64),KL=7.0,KD=4.4,KH=3.0,kz=SH(174,-206)+0.02;
  const FRM=[0.42,0.44,0.45],GLW=new GB(),POS=new GB();
  // çerçeve: köşe ve ara dikmeler, üst kuşak, çatı plağı (saçaklı), alt opak bant
  for(const u of [-KL/2,-KL/6,KL/6,KL/2])for(const d of [-KD/2,KD/2])bx(MO,KF,u-0.06,u+0.06,d-0.06,d+0.06,kz,kz+KH,FRM,{});
  for(const d of [-KD/2,0,KD/2])bx(MO,KF,-KL/2-0.06,-KL/2+0.06,d-0.06,d+0.06,kz,kz+KH,FRM,{});
  bx(MO,KF,-KL/2-0.35,KL/2+0.35,-KD/2-0.35,KD/2+0.35,kz+KH,kz+KH+0.28,[0.55,0.56,0.57],{bottom:true});            // çatı
  bx(MO,KF,-KL/2,KL/2,-KD/2,KD/2,kz+KH-0.35,kz+KH,0.3,{});                                                        // üst kuşak
  for(const [u0,u1,d0,d1] of [[-KL/2,KL/2,-KD/2-0.02,-KD/2+0.02],[-KL/2,KL/2,KD/2-0.02,KD/2+0.02],[KL/2-0.02,KL/2+0.02,-KD/2,KD/2]])
   bx(MO,KF,u0,u1,d0,d1,kz,kz+0.35,0.38,{});
  // cam: üç yüz (merdiven ağzı batıda, −u ucu açık)
  const P=KF.P;
  GL.quad(P(-KL/2,-KD/2,kz+0.35),P(KL/2,-KD/2,kz+0.35),P(KL/2,-KD/2,kz+KH-0.35),P(-KL/2,-KD/2,kz+KH-0.35),[0.8,0.9,0.92],null,KF.O(0,-1,0));
  GL.quad(P(-KL/2,KD/2,kz+0.35),P(KL/2,KD/2,kz+0.35),P(KL/2,KD/2,kz+KH-0.35),P(-KL/2,KD/2,kz+KH-0.35),[0.8,0.9,0.92],null,KF.O(0,1,0));
  GL.quad(P(KL/2,-KD/2,kz+0.35),P(KL/2,KD/2,kz+0.35),P(KL/2,KD/2,kz+KH-0.35),P(KL/2,-KD/2,kz+KH-0.35),[0.8,0.9,0.92],null,KF.O(1,0,0));
  // iç: koyu zemin + aşağı inen merdiven izlenimi + tavan ışık şeritleri (gece yanık)
  for(let k=0;k<9;k++){const u0=-KL/2+0.6+k*0.62;bx(MO,KF,u0,u0+0.62,-KD/2+0.3,KD/2-0.3,kz-0.4-k*0.17,kz-0.25-k*0.17,0.22,{});}
  bx(MO,KF,-KL/2+0.1,-KL/2+0.6,-KD/2+0.1,KD/2-0.1,kz-0.25,kz,0.25,{});
  for(const d of [-1.2,0,1.2])LENS.geo(new THREE.BoxGeometry(KL-1.2,0.02,0.12),KF,0,d,kz+KH-0.37,()=>[1,0.93,0.8]);
  STREET_LIGHTS.push({x:174,y:-206,h:kz+KH-0.4,type:'white'});
  // bilet makinesi + ilan panoları (yol tarafında, kulübe boyunca)
  const pcv=mkCv(512,128),px_=pcv.getContext('2d');const PC=['#d8282e','#f2f2ee','#1f5fa8','#f0c419','#2e2e2e'];
  for(let i=0;i<4;i++){const x0=i*128;px_.fillStyle='#f4f4f0';px_.fillRect(x0,0,128,128);px_.fillStyle=PC[i];px_.fillRect(x0+10,10,108,70);px_.fillStyle=PC[(i+2)%5];px_.fillRect(x0+18,86,92,10);px_.fillRect(x0+18,102,60,8);
   px_.fillStyle='#ffffff';px_.font='bold 22px Arial';px_.fillText(['SSB','Kultur','StadtPalais','Ticket'][i],x0+16,50);}
  const ptex=toTex(pcv,false,false);
  for(let k=0;k<5;k++){const u=-2.6+k*1.3,d=KD/2+1.1;const isT=k===2;   // +d = yol tarafı (BKB)
   bx(MO,KF,u-0.45,u+0.45,d-0.22,d+0.22,kz,kz+(isT?1.75:2.0),isT?[0.85,0.62,0.05]:[0.78,0.78,0.76],{});
   const v=k%4,zz0=kz+(isT?0.95:0.25),zz1=kz+(isT?1.6:1.9);
   POS.quad(P(u+0.4,d+0.225,zz0),P(u-0.4,d+0.225,zz0),P(u-0.4,d+0.225,zz1),P(u+0.4,d+0.225,zz1),[1,1,1],[[v/4,0],[(v+1)/4,0],[(v+1)/4,1],[v/4,1]],KF.O(0,1,0));}
  {const pm=new THREE.MeshStandardMaterial({map:ptex,vertexColors:true,roughness:0.5,emissive:0x000000,emissiveMap:ptex});if(typeof NIGHT!=='undefined')NIGHT.emissiveAtNight(pm,0xffffff,0.7,'night');POS.mesh(pm,false,true);}
  // sarı U pilonu (kulübenin GD köşesi): sarı ışıklı gövde + tepede mavi U
  {const u=KL/2+0.9,d=KD/2+0.6,w=KF.W(u,d),z=SH(w[0],w[1])+0.02;bx(MO,KF,u-0.18,u+0.18,d-0.12,d+0.12,z,z+3.0,0.3,{});
   const yc=mkCv(64,256),yx=yc.getContext('2d');yx.fillStyle='#f6c400';yx.fillRect(0,0,64,256);yx.fillStyle='#1d1d1b';yx.font='bold 26px Arial';yx.save();yx.translate(40,240);yx.rotate(-Math.PI/2);yx.fillText('Charlottenplatz',0,0);yx.restore();
   const ym=new THREE.MeshStandardMaterial({map:toTex(yc,false,false),emissive:0x000000,emissiveMap:toTex(yc,false,false),roughness:0.5});if(typeof NIGHT!=='undefined')NIGHT.emissiveAtNight(ym,0xffffff,1.0,'night');
   const yg=new THREE.BoxGeometry(0.46,2.2,0.34);const m=new THREE.Mesh(yg,ym);const pp=KF.P(u,d,z+1.55);m.position.set(pp[0],pp[1],pp[2]);m.rotation.y=Math.atan2(KF.ty,KF.tx);scene.add(m);
   const um=new THREE.Mesh(new THREE.BoxGeometry(0.62,0.62,0.62),new THREE.MeshStandardMaterial({roughness:0.6,map:ubahnSignTex()}));const pu=KF.P(u,d,z+3.05);um.position.set(pu[0],pu[1],pu[2]);um.rotation.y=m.rotation.y;scene.add(um);
   SP_COLLIDERS.push([w[0],w[1],0.3]);}
  // StadtPalais steli: beton, dikey yazı
  {const u=1.0,d=-KD/2-3.2,w=KF.W(u,d),z=SH(w[0],w[1])+0.02;bx(CO,KF,u-0.65,u+0.65,d-0.2,d+0.2,z-0.1,z+6.0,[0.78,0.77,0.74],{});
   const sc=mkCv(96,512),sx=sc.getContext('2d');sx.fillStyle='#e9e7e1';sx.fillRect(0,0,96,512);sx.fillStyle='#1b1b1b';sx.fillRect(10,10,76,70);sx.fillStyle='#e9e7e1';sx.font='bold 40px Arial';sx.fillText('S',32,60);
   sx.fillStyle='#1b1b1b';sx.font='bold 28px Arial';sx.save();sx.translate(58,495);sx.rotate(-Math.PI/2);sx.fillText('Stuttgarter',0,0);sx.translate(0,30);sx.fillText('Stadtgeschichten',0,0);sx.restore();
   const sm=new THREE.MeshStandardMaterial({roughness:0.6,map:toTex(sc,false,false)});
   for(const sg of [-1,1]){const g=new THREE.PlaneGeometry(1.1,5.4);const m=new THREE.Mesh(g,sm);const pp=KF.P(u,d+sg*0.205,z+3.0);m.position.set(pp[0],pp[1],pp[2]);m.rotation.y=-Math.atan2(KF.ty,KF.tx)+(sg>0?0:Math.PI)+Math.PI/2*0;
    m.lookAt(pp[0]+KF.nx*sg,pp[1],pp[2]-KF.ny*sg);scene.add(m);}}
  // mavi "sağdan geç" (Zeichen 222) + kırmızı-beyaz Leitbake (küçük çimli adanın batı ucu)
  {const x=151.2,y=-203.2,z=SH(x,y)+KERB,F=mkFr(x,y,200);pole(x,y,2.4,0.04);
   const bc=mkCv(64,256),bxx=bc.getContext('2d');bxx.fillStyle='#ffffff';bxx.fillRect(0,0,64,256);bxx.fillStyle='#d01f1f';for(let k=-2;k<8;k++){bxx.save();bxx.beginPath();bxx.moveTo(0,k*48);bxx.lineTo(64,k*48+40);bxx.lineTo(64,k*48+64);bxx.lineTo(0,k*48+24);bxx.closePath();bxx.fill();bxx.restore();}
   const bm=new THREE.MeshStandardMaterial({roughness:0.6,map:toTex(bc,false,false)});const bg=new THREE.BoxGeometry(0.3,1.0,0.06);const bme=new THREE.Mesh(bg,bm);const bp=F.P(0.06,0,z+0.65);bme.position.set(bp[0],bp[1],bp[2]);bme.rotation.y=Math.atan2(F.tx,-F.ty);scene.add(bme);
   const sc=mkCv(128,128),sx=sc.getContext('2d');sx.fillStyle='#1f5fbf';sx.beginPath();sx.arc(64,64,60,0,Math.PI*2);sx.fill();sx.strokeStyle='#fff';sx.lineWidth=5;sx.beginPath();sx.arc(64,64,57,0,Math.PI*2);sx.stroke();
   sx.fillStyle='#fff';sx.save();sx.translate(64,64);sx.rotate(-Math.PI/4);sx.fillRect(-9,-34,18,44);sx.beginPath();sx.moveTo(-26,8);sx.lineTo(26,8);sx.lineTo(0,38);sx.closePath();sx.fill();sx.restore();
   const st=toTex(sc,false,false);const sm=new THREE.MeshStandardMaterial({roughness:0.6,map:st,transparent:true,alphaTest:0.5,side:THREE.DoubleSide});const sg=new THREE.Mesh(new THREE.PlaneGeometry(0.6,0.6),sm);
   const sp=F.P(0.06,0,z+1.95);sg.position.set(sp[0],sp[1],sp[2]);sg.rotation.y=bme.rotation.y;scene.add(sg);}
  // "BUS" yazısı (şerit ortasında, sürüş yönünde uzatılmış harfler)
  {const bc=mkCv(256,512),bx_=bc.getContext('2d');bx_.clearRect(0,0,256,512);bx_.fillStyle='#ffffff';bx_.font='bold 80px Arial';bx_.textAlign='center';bx_.textBaseline='middle';
   bx_.save();bx_.translate(128,256);bx_.scale(0.95,3.0);bx_.fillText('BUS',0,2);bx_.restore();   // harfler sürüş yönünde ~3 kat uzatılmış (StVO yazı biçimi)
   const bt=toTex(bc,false,false);const bm=new THREE.MeshStandardMaterial({map:bt,transparent:true,alphaTest:0.35,roughness:0.6,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,depthWrite:false});
   const BG=new GB();
   for(const [cx,cy,ang] of [[186.3,-154,68],[180.6,-176,74]]){if(!inRoad(cx,cy))continue;const F=mkFr(cx,cy,ang),L=5.2,Wd=1.6,n=6;
    for(let k=0;k<n;k++){const u0=-L/2+L*k/n,u1=-L/2+L*(k+1)/n,z=(u,d)=>{const w=F.W(u,d);return SH(w[0],w[1])+LIFT+0.012;};
     BG.quad(F.P(u0,-Wd/2,z(u0,-Wd/2)),F.P(u1,-Wd/2,z(u1,-Wd/2)),F.P(u1,Wd/2,z(u1,Wd/2)),F.P(u0,Wd/2,z(u0,Wd/2)),[1,1,1],[[1,k/n],[1,(k+1)/n],[0,(k+1)/n],[0,k/n]],UP);}}
   const m=BG.mesh(bm,false,true,4);}
  // KALDIRIM: kahve-gri beton parke (20×10 cm, araya serpiştirilmiş açık taşlar; fotoğraf 493887bd), dış bordürler boyunca 0.6–4.2 m bant.
  // Kendi drape mesh'i (zemin sistemine dokunulmaz). Çukur/rampa çevresinde (kapak bölgeleri) ve yol içinde çizilmez.
  {const cv=mkCv(512,512),x=cv.getContext('2d');x.fillStyle='#57514c';x.fillRect(0,0,512,512);
   for(let r=0;r<20;r++)for(let c=0;c<10;c++){const off=(r%2)*25.6,X=c*51.2+off,Y=r*25.6,k=rnd();
    const base=k<0.03?[128,124,118]:k<0.25?[104,98,92]:[90+rnd()*12,84+rnd()*10,78+rnd()*9];x.fillStyle=`rgb(${base[0]|0},${base[1]|0},${base[2]|0})`;
    for(const XX of [X,X-512])x.fillRect(XX+1.5,Y+1.5,48,22.5);}
   for(let i=0;i<1500;i++){const v=rnd()<0.5?40:120;x.fillStyle=`rgba(${v},${v-4},${v-8},${rnd()*0.08})`;x.fillRect(rnd()*512,rnd()*512,2,2);}
   const tex=toTex(cv,true,true);tex.anisotropy=4;
   const mat=patch(std({map:tex,roughness:0.88,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}),0.3,0);
   const A=new DA(),sO=signedA(ROAD)>0?1:-1;let nq=0;
   const bad=(x,y)=>{if(inRoad(x,y))return true;const [u,d]=FB.L(x,y);if(u>B.uNW0-8&&u<B.uIn+8&&d>B.dSE-7&&d<B.dNW+7)return true;
    {const [u2,d2]=FS.L(x,y);if(u2>-36&&u2<SB.u1+7&&d2>SB.dS-7&&d2<SB.dN+7)return true;}{const [s2,d3]=FR.L(x,y);if(s2>RP.s0-7&&s2<RP.s1+7&&Math.abs(d3)<RW+7)return true;}
    if(Math.hypot(x-174,y-206)<4.2)return true;return false;};
   for(let i=0;i<ROAD.length;i++){if(RF[i]!==1)continue;const a=ROAD[i],b=ROAD[(i+1)%ROAD.length],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<0.3)continue;
    const tx=(b[0]-a[0])/L,ty=(b[1]-a[1])/L,nx=ty*sO,ny=-tx*sO,m=Math.max(1,Math.ceil(L/2));
    for(let k=0;k<m;k++){const s0=L*k/m,s1=L*(k+1)/m;const Q=[[s0,0.62],[s1,0.62],[s1,4.2],[s0,4.2]].map(([ss,o])=>[a[0]+tx*ss+nx*o,a[1]+ty*ss+ny*o]);
     if(Q.some(q=>bad(q[0],q[1])))continue;let poly=Q;let ar=0;for(let j=0;j<4;j++){const p_=poly[j],q_=poly[(j+1)%4];ar+=p_[0]*q_[1]-q_[0]*p_[1];}if(ar<0)poly=poly.slice().reverse();
     drape(A,poly,[],(xx,yy)=>SH(xx,yy)+0.028,(xx,yy)=>{const rx=xx-a[0],ry=yy-a[1];return [(rx*tx+ry*ty)/2.0,(rx*nx+ry*ny)/2.0];},()=>[1,1,1]);nq++;}}
   A.mesh(mat,false,1,'sidewalk');C.stats.sidewalkQuads=nq;}
  GLW.mesh(MC.glass,false,false);}

 /* ---------- 10) YÖN TABELALARI (sarı zemin, B14/B27 numara kutuları) — içerik EMİN DEĞİL ---------- */
 const SWc=768,SHc=226;
 const dirSign=(rows,boxes)=>{const c=mkCv(SWc,SHc),x=c.getContext('2d');
  const rr=(X,Y,w,h,r)=>{x.beginPath();x.moveTo(X+r,Y);x.arcTo(X+w,Y,X+w,Y+h,r);x.arcTo(X+w,Y+h,X,Y+h,r);x.arcTo(X,Y+h,X,Y,r);x.arcTo(X,Y,X+w,Y,r);x.closePath();};
  const txt=(t,X,Y,px,maxw,col,wt=600)=>{x.font=`${wt} ${px}px ${SFONT}`;const k=Math.min(1,maxw/x.measureText(t).width);x.save();x.translate(X,Y);x.scale(k,1);x.fillStyle=col;x.textBaseline='middle';x.fillText(t,0,0);x.restore();};
  x.fillStyle='#f2bd0d';x.fillRect(0,0,SWc,SHc);for(let k=0;k<40;k++)soft(x,R(0,SWc),R(0,SHc),R(10,60),rnd()<0.5?'150,120,40':'255,230,120',R(0.03,0.06));
  x.strokeStyle='#111';x.lineWidth=5;rr(8,8,SWc-16,SHc-16,14);x.stroke();
  const arrow=(cx,cy,a)=>{x.save();x.translate(cx,cy);x.rotate(a);x.fillStyle='#111';x.fillRect(-6,-10,12,62);x.beginPath();x.moveTo(0,-44);x.lineTo(22,-6);x.lineTo(-22,-6);x.closePath();x.fill();x.restore();};
  const sp=rows.length>2?58:70,y0=rows.length>2?42:52;rows.forEach((r,i)=>{const y=y0+i*sp;arrow(56,y+16,r.a);txt(r.t1,110,y,32,430,'#111');if(r.t2)txt(r.t2,110,y+30,24,430,'#111');
   if(r.b){x.fillStyle='#f6c200';x.fillRect(600,y-14,64,34);x.strokeStyle='#111';x.lineWidth=3;x.strokeRect(601.5,y-12.5,61,31);txt(r.b,612,y+3,26,44,'#111',700);}
   if(r.b2){x.fillStyle='#f6c200';x.fillRect(676,y-14,64,34);x.strokeStyle='#111';x.lineWidth=3;x.strokeRect(677.5,y-12.5,61,31);txt(r.b2,688,y+3,26,44,'#111',700);}});
  const g=x.createLinearGradient(0,150,0,SHc);g.addColorStop(0,'rgba(90,80,50,0)');g.addColorStop(1,'rgba(90,80,50,0.12)');x.fillStyle=g;x.fillRect(0,0,SWc,SHc);
  return toTex(c,false,false);};
 const signs=[];
 // 1) B14 portalı üstü (tünele giren KD yönlü trafik için, portal alnına asılı): Bad Cannstatt / Waiblingen B14, Hauptbahnhof
 {const a=FB.W(37.25-0.35,-7.2),b=FB.W(39.75-0.35,-2.8),c=[(a[0]+b[0])/2,(a[1]+b[1])/2],L=Math.hypot(b[0]-a[0],b[1]-a[1]),t=[(b[0]-a[0])/L,(b[1]-a[1])/L],fd=[-t[1],t[0]];
  signs.push({tex:dirSign([{a:0,t1:'Bad Cannstatt',t2:'Waiblingen',b:'14'},{a:0,t1:'Hauptbahnhof',t2:'Stuttgart-Ost'}]),c,fd,z:seF(38.5)+CH+0.12,w:L,h:1.4,wall:true});}
 // 2) Planie GB yolu, kavşak öncesi (yan tabela, refüj ucunda): Degerloch / Flughafen B27 ↗, Bad Cannstatt B14 ↖
 {const [x,y]=snap(80.5,-149,1.6),z=baseZ(x,y);const F=mkFr(x,y,123);
  for(const dd of [-1.9,1.9]){const w=F.W(0,dd);MO.geo(new THREE.CylinderGeometry(0.06,0.07,4.4,8),mkFr(w[0],w[1],0),0,0,z+2.2,()=>0.55);}
  signs.push({tex:dirSign([{a:deg(35),t1:'Degerloch',t2:'Flughafen / Messe',b:'27'},{a:deg(-35),t1:'Bad Cannstatt',t2:'Esslingen',b:'14',b2:'10'},{a:0,t1:'Charlottenstraße',t2:'Olgaeck'}]),c:F.W(0.09,0),fd:[F.tx,F.ty],z:z+2.4,w:4.6,h:1.95});}
 // 3) Charlottenstraße batı kolu (kavşağa giren): Hauptbahnhof B27 ↑, Böblingen / Leonberg ↙
 {const w=FS.W(-6,12.6),z=SH(w[0],w[1])+KERB,F=mkFr(w[0],w[1],-34.7+180);
  for(const dd of [-1.6,1.6]){const p=F.W(0,dd);MO.geo(new THREE.CylinderGeometry(0.06,0.07,4.2,8),mkFr(p[0],p[1],0),0,0,z+2.1,()=>0.55);}
  signs.push({tex:dirSign([{a:0,t1:'Hauptbahnhof',t2:'Heilbronn / Ludwigsburg',b:'27'},{a:deg(-50),t1:'Böblingen',t2:'Leonberg / Vaihingen',b:'14'}]),c:F.W(-0.09,0),fd:[-F.tx,-F.ty],z:z+2.3,w:4.0,h:1.25});}
 for(const s of signs){const m=new THREE.Mesh(new THREE.PlaneGeometry(s.w,s.h),signMat_(s.tex));m.position.set(s.c[0],s.z+s.h/2,-s.c[1]);
  m.rotation.y=Math.atan2(s.fd[0],-s.fd[1]);m.castShadow=true;m.receiveShadow=true;scene.add(m);
  // arka plaka (alüminyum) + çerçeve; çerçevenin u ekseni = tabelanın bakış yönü
  const F=mkFr(s.c[0],s.c[1],Math.atan2(s.fd[1],s.fd[0])*180/Math.PI);bx(MO,F,-0.07,-0.015,-s.w/2-0.03,s.w/2+0.03,s.z-0.03,s.z+s.h+0.03,0.5,{bottom:true});
  if(s.wall)for(const dd of [-s.w*0.3,s.w*0.3])bx(MO,F,-0.35,-0.07,dd-0.04,dd+0.04,s.z+0.3,s.z+0.38,0.4,{bottom:true});}
 function signMat_(t){return new THREE.MeshStandardMaterial({map:t,emissiveMap:t,emissive:new THREE.Color(0.22,0.22,0.22),roughness:0.42,metalness:0});}

 /* ---------- 11) LİDLER (çukur kenarları, DOP20 zemin malzemesi) ---------- */
 {const pos=[],uv=[];const GWs=X1-X0,GHs=Y1-Y0;
  for(const L of C._lids){const F=L.F,st=L.step||1;const nu=Math.max(1,Math.round((L.u1-L.u0)/st));
   for(let i=0;i<nu;i++){const ua=L.u0+(L.u1-L.u0)*i/nu,ub=L.u0+(L.u1-L.u0)*(i+1)/nu;const da0=L.d0(ua),da1=L.d1(ua),db0=L.d0(ub),db1=L.d1(ub),nd=Math.max(1,Math.round((da1-da0)/st));
    for(let j=0;j<nd;j++){const q=[[ua,da0+(da1-da0)*j/nd],[ub,db0+(db1-db0)*j/nd],[ub,db0+(db1-db0)*(j+1)/nd],[ua,da0+(da1-da0)*(j+1)/nd]];
     if(L.clip&&!q.every(p=>L.clip(p[0],p[1])))continue;
     const v=q.map(([u,d])=>{const w=F.W(u,d);return [w[0],L.zf(u,d,hAt(w[0],w[1])),w[1]];});
     for(const k of [0,1,2,0,2,3]){pos.push(v[k][0],v[k][1],-v[k][2]);uv.push((v[k][0]-X0)/GWs,(v[k][2]-Y0)/GHs);}}}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  const pa=g.attributes.position.array,ua_=g.attributes.uv.array;for(let t=0;t<pa.length;t+=9){const ax=pa[t+3]-pa[t],az=pa[t+5]-pa[t+2],bx_=pa[t+6]-pa[t],bz=pa[t+8]-pa[t+2];
   if(az*bx_-ax*bz<0){for(let k=0;k<3;k++){const tmp=pa[t+3+k];pa[t+3+k]=pa[t+6+k];pa[t+6+k]=tmp;}const tu=t/9*6;for(let k=0;k<2;k++){const tmp=ua_[tu+2+k];ua_[tu+2+k]=ua_[tu+4+k];ua_[tu+4+k]=tmp;}}}
  g.computeVertexNormals();g.computeBoundingSphere();const m=new THREE.Mesh(g,groundMat);m.receiveShadow=true;m.castShadow=true;scene.add(m);C.stats.lidTris=pos.length/9;delete C._lids;}

 /* ---------- U tabelası paneli (Schlossplatz ile aynı doku) + istasyon adı ---------- */
 {const u=C._usign,F=u.F;const tex=ubahnSignTex();
  const g=new THREE.BoxGeometry(0.7,0.7,0.08);const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({roughness:0.6,map:tex}));const p=F.P(u.s,u.d,u.z+3.35);m.position.set(p[0],p[1],p[2]);m.rotation.y=Math.atan2(F.tx,-F.ty)+Math.PI/2;m.castShadow=true;scene.add(m);
  const cv=mkCv(256,48),x=cv.getContext('2d');x.fillStyle='#0b5ea8';x.fillRect(0,0,256,48);x.fillStyle='#fff';x.font=`600 30px ${SFONT}`;x.textBaseline='middle';x.textAlign='center';x.fillText('Charlottenplatz',128,26);
  const t2=toTex(cv,false,false);const m2=new THREE.Mesh(new THREE.BoxGeometry(1.3,0.24,0.05),new THREE.MeshStandardMaterial({roughness:0.6,map:t2}));const p2=F.P(u.s,u.d,u.z+2.82);m2.position.set(p2[0],p2[1],p2[2]);m2.rotation.y=m.rotation.y;scene.add(m2);delete C._usign;}

 /* ---------- mesh'ler ---------- */
 const sum0=LANDMARKS.stats.tris||0;const gm=(G,name,...a)=>{const t0=LANDMARKS.stats.tris||0;const m=G.mesh(...a);C.stats['g_'+name]=(LANDMARKS.stats.tris||0)-t0;return m;};
 gm(KB,'curb',MC.curb,true,true);gm(PM,'paint',MT.paintO,false,true,4);MK.mesh(MT.marksO,false,true,4);gm(DE,'dec',MT.decO,false,true,4);
 gm(RO,'roadO',patch(std({map:jAsph,roughness:0.9}),0.25,0),false,true);gm(RI,'roadI',patch(std({map:jAsph,roughness:0.85}),0.2,0.55),false,true);gm(CO,'conc',MT.concO,true,true);gm(CI,'concI',MT.concI,true,true);PI.mesh(MT.panel,true,true);
 gm(MO,'metal',MT.metal,true,true);gm(MI,'metalI',MT.metalI,true,true);LP.mesh(MT.lamp,false,false);BK.mesh(MT.blk,false,false);LT.mesh(MT.paintI,false,true,4);
 {const lm=new THREE.MeshStandardMaterial({vertexColors:true,color:0xdfe3e6,emissive:0x000000,roughness:0.4});if(typeof NIGHT!=='undefined')NIGHT.emissiveAtNight(lm,0xeef4ff,2.8,'lamps');LENS.mesh(lm,false,false);}
 SL.mesh(MC.glow,false,false);{const m=RBG.mesh(new THREE.MeshStandardMaterial({map:barTex,alphaTest:0.5,side:THREE.DoubleSide,roughness:0.5,metalness:0.3,vertexColors:true}),false,true);}PV.mesh(MC.pave,false,true);
 {const m=GL.mesh(MC.glass,false,false);if(m)m.renderOrder=5;}
 {const m=SG.mesh(new THREE.MeshStandardMaterial({vertexColors:true,color:0x1d2a30,roughness:0.1,metalness:0.3}),false,true);}
 {const iM=(geo,list,h0)=>{if(!list.length)return;const im=new THREE.InstancedMesh(geo,MT.metalInst,list.length),m4=new THREE.Matrix4();list.forEach((p,i)=>{m4.makeTranslation(p[0],p[2]+h0,-p[1]);im.setMatrixAt(i,m4);});
   let cx=0,cy=0,cz=0;for(const p of list){cx+=p[0];cy+=p[2];cz-=p[1];}cx/=list.length;cy/=list.length;cz/=list.length;let r=0;for(const p of list)r=Math.max(r,Math.hypot(p[0]-cx,p[2]-cy,-p[1]-cz));
   geo.computeBoundingSphere();geo.boundingSphere=new THREE.Sphere(new THREE.Vector3(cx,cy,cz),r+2);im.castShadow=true;im.receiveShadow=true;scene.add(im);
   const col=new THREE.Color(0.48,0.5,0.51);for(let i=0;i<list.length;i++)im.setColorAt(i,col.clone().multiplyScalar(0.85+0.2*jit(i*1.7)));im.instanceColor.needsUpdate=true;C.stats.tris=(C.stats.tris||0)+list.length*geo.attributes.position.count/3;};
  iM(new THREE.BoxGeometry(0.018,0.9,0.018).toNonIndexed(),BARS,0.61);iM(new THREE.BoxGeometry(0.05,1.12,0.05).toNonIndexed(),POSTS,0.56);}
 C.stats.tris=(C.stats.tris||0)+((LANDMARKS.stats.tris||0)-triStart);
 C.stats.ms=Math.round(performance.now()-T0);
 if(renderer.shadowMap)renderer.shadowMap.needsUpdate=true;
}


/* =====================================================================================================
 SCHLOSSPLATZ DETAY (landmark): Musikpavillon, iki çeşme, Jubiläumssäule, banklar/çöp kutuları,
 çim bordürleri + çiçek tarhları, babalar, fenerler, rögar/ızgara.
 ÖLÇÜ KAYNAKLARI
 - Konumlar/planlar: DOP20 (assets/aerial/ground.jpg, 20 cm/px). Çim/tarh sınırları, bank adayları DOP20'den
   otomatik çıkarıldı (assets/models/tools/make_schlossplatz_layout.py → SP_LAYOUT).
   Çeşme havuzu kenar halkası daire uydurma: r=6.95 m, merkezler (−74.32,109.39) ve (−99.52,53.28).
   (M.landmarks'taki merkezlerden 1–1.6 m farklı; collision.js ROUND hâlâ eskisini kullanıyor.)
   Säule çevre platformu (kare, 15.6 m, −22.7° dönük) merkezi (−87.3,81.4).
   Pavyon: sekizgen çatı Ø≈8 m, merkez (−154.3,111.5), merdivenler DOP20'de ESE ve WNW yüzlerinde (−25° / 155°).
 - Yükseklikler: Eren'in fotoğraflarından oranla (Säule toplam ≈30 m kabulüyle). Pavyon yükseklikleri
   fotoğraf oranı + yüz genişliği (DOP20) → TAHMİN (±%15).
 - Renkler: fotoğraflardan örneklenen sRGB değerler (güneşli yüzeyler biraz koyulaştırılarak albedoya çevrildi).
===================================================================================================== */
const SP_LAYOUT={"curbs":[[-116.24,7.5,-116.46,7.08,-116.59,6.61,-116.61,6.07,-116.54,5.46,-116.43,4.82,-116.5,4.22,-116.74,3.65,-117.16,3.12,-117.68,2.6,-118.06,1.99,-118.3,1.3,-118.4,0.51,-118.38,-0.28,-118.27,-0.87,-117.94,-1.35,-117.42,-1.38,-116.79,-1.24,-116.3,-1.07,-115.76,-0.84,-115.2,-0.66,-114.63,-0.59,-114.05,-0.61,-113.45,-0.74,-112.82,-0.84,-112.16,-0.88,-111.45,-0.86,-110.71,-0.78,-109.79,-0.83,-109.25,-0.94,-108.65,-1.11,-107.99,-1.32,-107.28,-1.59,-106.51,-1.91,-105.69,-2.29,-104.93,-2.64,-104.25,-2.98,-103.64,-3.3,-103.11,-3.6,-102.64,-3.88,-102.25,-4.14,-101.67,-4.61,-101.26,-5.05,-100.96,-5.48,-100.77,-5.9,-100.68,-6.52,-100.71,-7.01,-100.8,-7.58,-100.95,-8.23,-101.17,-8.92,-101.46,-9.59,-101.83,-10.23,-102.27,-10.85,-102.77,-11.43,-103.26,-11.94,-103.73,-12.37,-104.19,-12.73,-104.6,-13.02,-104.97,-13.44,-104.97,-13.96,-104.25,-14.47,-103.57,-14.84,-102.68,-15.31,-101.58,-15.85,-100.28,-16.48,-98.76,-17.2,-97.04,-18.0,-95.51,-18.7,-94.17,-19.3,-93.02,-19.8,-92.07,-20.2,-91.32,-20.5,-90.76,-20.7,-90.21,-20.8,-89.61,-20.71,-89.15,-20.57,-88.64,-20.36,-88.07,-20.15,-87.44,-20.07,-86.75,-20.13,-86.0,-20.33,-85.23,-20.6,-84.57,-20.78,-84.02,-20.85,-83.41,-20.78,-83.02,-20.53,-82.56,-20.08,-82.03,-19.43,-81.75,-19.03,-81.45,-18.58,-81.18,-18.15,-80.94,-17.76,-80.56,-17.06,-80.31,-16.47,-80.17,-15.99,-80.22,-15.41,-80.44,-14.65,-80.63,-14.21,-80.86,-13.72,-81.14,-13.19,-81.46,-12.61,-81.78,-12.0,-82.07,-11.36,-82.36,-10.68,-82.64,-9.97,-82.9,-9.22,-83.15,-8.44,-83.39,-7.62,-83.61,-6.78,-83.91,-5.99,-84.28,-5.26,-84.72,-4.6,-85.23,-4.0,-85.82,-3.46,-86.47,-2.99,-87.2,-2.58,-88.0,-2.23,-88.76,-1.91,-89.47,-1.64,-90.14,-1.4,-90.76,-1.2,-91.34,-1.04,-91.88,-0.91,-92.38,-0.83,-92.82,-0.78,-93.29,-0.7,-93.77,-0.59,-94.27,-0.46,-94.78,-0.29,-95.31,-0.1,-95.85,0.12,-96.41,0.36,-96.99,0.64,-97.52,0.88,-98.02,1.08,-98.49,1.26,-99.3,1.5,-99.96,1.6,-100.5,1.61,-101.01,1.67,-101.47,1.79,-101.9,1.95,-102.31,2.17,-102.76,2.5,-103.24,2.92,-103.76,3.45,-104.32,4.03,-104.94,4.56,-105.6,5.02,-106.31,5.41,-107.06,5.74,-107.77,5.96,-108.47,6.09,-109.14,6.11,-109.8,6.11,-110.53,6.29,-111.32,6.67,-111.74,6.92,-112.17,7.22,-112.62,7.57,-113.04,7.87,-113.43,8.12,-114.11,8.44,-114.67,8.56,-115.29,8.37,-115.81,8.01],[-191.26,37.56,-191.74,36.64,-192.13,35.79,-192.45,35.01,-192.69,34.31,-192.86,33.69,-192.94,33.14,-192.95,32.66,-192.72,31.94,-192.12,31.26,-191.68,30.91,-191.12,30.54,-190.47,30.17,-189.72,29.79,-188.88,29.4,-187.93,29.0,-187.04,28.62,-186.23,28.26,-185.49,27.91,-184.81,27.59,-184.21,27.28,-183.67,26.99,-183.2,26.72,-182.8,26.47,-182.1,26.08,-181.54,25.82,-180.96,25.69,-180.49,25.59,-180.4,25.12,-180.14,24.51,-179.74,23.95,-179.18,23.29,-178.82,22.91,-178.5,22.58,-177.93,22.05,-177.45,21.69,-176.93,21.49,-176.34,21.15,-175.85,20.71,-175.26,20.09,-174.94,19.71,-174.54,19.3,-174.06,18.85,-173.51,18.36,-172.89,17.84,-172.19,17.27,-171.41,16.67,-170.56,16.04,-169.64,15.36,-168.28,14.52,-166.48,13.52,-164.26,12.34,-161.59,11.01,-158.5,9.5,-154.97,7.83,-151.0,6.0,-146.6,4.0,-142.73,2.25,-139.39,0.74,-136.59,-0.52,-134.31,-1.53,-132.57,-2.3,-131.36,-2.82,-130.68,-3.09,-130.22,-3.12,-129.77,-3.0,-129.32,-2.75,-128.82,-1.98,-128.46,-1.31,-128.04,-0.44,-127.54,0.61,-126.98,1.85,-126.35,3.29,-125.65,4.91,-125.04,6.37,-124.52,7.65,-124.09,8.76,-123.76,9.69,-123.51,10.46,-123.35,11.05,-123.31,11.72,-123.45,12.22,-123.69,12.72,-124.05,13.22,-124.52,13.72,-125.03,14.15,-125.56,14.47,-126.09,14.7,-126.64,14.82,-127.28,15.02,-128.05,15.34,-128.48,15.54,-128.94,15.78,-129.44,16.05,-129.96,16.35,-130.46,16.62,-130.94,16.85,-131.39,17.04,-131.81,17.21,-132.59,17.43,-133.26,17.51,-134.04,17.71,-134.5,17.89,-135.0,18.11,-135.54,18.39,-136.13,18.71,-136.76,19.09,-137.44,19.51,-138.08,19.9,-138.7,20.25,-139.29,20.56,-139.86,20.84,-140.39,21.07,-140.9,21.27,-141.38,21.44,-141.82,21.56,-142.63,21.84,-143.31,22.16,-143.87,22.51,-144.3,22.9,-144.81,23.23,-145.64,23.68,-146.77,24.27,-148.22,24.98,-149.99,25.82,-152.06,26.79,-154.45,27.89,-157.15,29.11,-159.57,30.21,-161.72,31.17,-163.6,32.0,-165.2,32.7,-166.53,33.27,-167.57,33.71,-168.35,34.01,-168.85,34.19,-169.33,34.34,-169.78,34.48,-170.22,34.6,-171.02,34.78,-171.74,34.89,-172.43,34.99,-173.26,35.31,-173.74,35.54,-174.25,35.83,-174.8,36.18,-175.39,36.57,-176.01,37.02,-176.59,37.42,-177.11,37.77,-177.59,38.07,-178.01,38.32,-178.71,38.67,-179.21,38.82,-179.72,38.99,-180.3,39.24,-180.96,39.58,-181.69,40.01,-182.37,40.39,-182.97,40.66,-183.48,40.84,-184.1,40.95,-184.7,41.17,-185.1,41.39,-185.5,41.67,-185.9,41.92,-186.5,42.14,-187.1,42.2,-187.72,42.07,-188.15,41.87,-188.59,41.59,-189.07,41.14,-189.36,40.78,-189.68,40.32,-190.03,39.77,-190.41,39.13,-190.82,38.39],[-101.51,37.25,-101.24,36.81,-100.75,36.42,-100.27,36.12,-99.92,35.82,-99.73,35.33,-99.96,34.81,-100.11,34.34,-99.79,33.85,-99.37,33.64,-98.69,33.38,-98.26,33.22,-97.75,33.06,-97.18,32.89,-96.55,32.7,-95.85,32.5,-95.15,32.28,-94.45,32.04,-93.75,31.79,-93.05,31.51,-92.35,31.22,-91.65,30.91,-90.95,30.57,-90.25,30.22,-89.61,29.93,-89.03,29.69,-88.51,29.51,-88.04,29.39,-87.3,29.31,-86.79,29.45,-86.28,29.54,-85.7,29.47,-85.04,29.26,-84.31,28.9,-83.63,28.59,-83.03,28.41,-82.52,28.36,-81.88,28.44,-81.41,28.37,-80.87,28.16,-80.26,27.81,-79.59,27.37,-78.85,26.97,-78.03,26.6,-77.59,26.43,-77.14,26.27,-76.66,26.12,-75.88,25.84,-75.32,25.59,-74.91,25.25,-74.59,24.79,-74.2,24.51,-73.66,24.19,-73.03,23.86,-72.47,23.62,-71.99,23.47,-71.41,23.4,-70.83,23.64,-70.4,24.01,-69.92,24.54,-69.46,25.17,-69.11,25.74,-68.89,26.25,-68.8,26.7,-68.87,27.21,-69.21,28.14,-69.49,28.76,-69.83,29.49,-70.24,30.33,-70.72,31.27,-71.28,32.32,-71.76,33.28,-72.19,34.13,-72.55,34.89,-72.85,35.56,-73.09,36.12,-73.26,36.59,-73.42,37.24,-73.56,37.73,-73.75,38.15,-74.12,38.64,-74.5,39.0,-74.65,39.45,-74.51,39.89,-74.54,40.51,-74.76,41.26,-74.99,41.78,-75.3,42.46,-75.7,43.29,-76.19,44.29,-76.76,45.45,-77.42,46.76,-78.17,48.24,-78.89,49.52,-79.57,50.6,-80.22,51.48,-80.83,52.17,-81.41,52.66,-81.95,52.95,-82.46,53.05,-82.94,52.95,-83.69,52.62,-84.18,52.11,-84.41,51.43,-84.38,50.57,-84.35,49.82,-84.42,49.24,-84.72,48.74,-85.15,48.48,-85.48,48.15,-85.74,47.72,-85.87,47.24,-85.86,46.69,-85.79,46.06,-86.0,45.44,-86.46,44.64,-86.79,44.18,-87.17,43.67,-87.62,43.12,-88.05,42.62,-88.46,42.16,-88.84,41.74,-89.21,41.36,-89.55,41.03,-90.16,40.5,-90.75,40.1,-91.47,39.68,-91.88,39.47,-92.33,39.25,-92.81,39.03,-93.32,38.81,-93.88,38.59,-94.44,38.39,-95.01,38.23,-95.6,38.1,-96.2,38.0,-96.81,37.93,-97.44,37.89,-98.07,37.89,-98.72,37.91,-99.3,37.93,-99.81,37.93,-100.61,37.92,-101.12,37.87,-101.49,37.59],[-63.69,65.07,-64.11,64.53,-64.53,63.99,-64.95,63.48,-65.37,62.99,-65.78,62.51,-66.19,62.06,-66.6,61.62,-67.0,61.2,-67.4,60.8,-67.82,60.4,-68.28,60.0,-68.75,59.6,-69.25,59.2,-69.78,58.8,-70.32,58.4,-70.9,58.0,-71.5,57.6,-72.03,57.23,-72.5,56.88,-72.91,56.57,-73.52,56.02,-73.86,55.59,-73.93,54.83,-73.71,53.93,-73.52,53.37,-73.27,52.72,-72.97,52.0,-72.62,51.2,-72.3,50.49,-72.0,49.88,-71.72,49.36,-71.47,48.94,-71.05,48.37,-70.6,48.11,-70.35,47.74,-70.45,47.16,-70.41,46.57,-70.27,46.1,-70.04,45.56,-69.79,45.11,-69.41,44.66,-68.92,44.45,-68.46,44.13,-68.15,43.72,-67.89,43.2,-67.68,42.56,-67.57,42.07,-67.43,41.57,-67.22,41.04,-66.95,40.51,-66.61,39.96,-66.34,39.41,-66.16,38.86,-66.09,38.31,-66.11,37.76,-65.97,36.89,-65.79,36.3,-65.56,35.6,-65.25,34.79,-64.88,33.88,-64.45,32.86,-63.95,31.74,-63.49,30.74,-63.07,29.88,-62.69,29.15,-62.36,28.55,-62.06,28.08,-61.59,27.54,-61.0,27.41,-60.49,27.47,-59.9,27.67,-59.22,27.99,-58.52,28.57,-58.16,28.98,-57.79,29.47,-57.43,30.03,-57.06,30.68,-56.69,31.4,-56.31,32.2,-55.99,32.93,-55.71,33.58,-55.49,34.17,-55.31,34.68,-55.19,35.12,-55.09,35.79,-55.11,36.26,-55.0,36.82,-54.77,37.47,-54.41,38.2,-54.19,38.6,-53.96,39.04,-53.73,39.51,-53.49,40.02,-53.26,40.57,-53.02,41.16,-52.77,41.79,-52.52,42.45,-52.27,43.15,-52.02,43.79,-51.77,44.37,-51.52,44.89,-51.27,45.36,-51.02,45.76,-50.52,46.39,-50.02,46.88,-49.52,47.55,-49.27,47.95,-49.02,48.39,-48.77,48.88,-48.52,49.41,-48.27,49.99,-48.05,50.52,-47.86,51.01,-47.69,51.45,-47.45,52.21,-47.31,52.79,-47.31,53.25,-47.47,53.76,-47.82,54.32,-48.34,54.94,-48.66,55.26,-49.17,55.84,-49.49,56.31,-49.62,56.84,-49.5,57.36,-49.47,57.96,-49.47,58.76,-49.49,59.24,-49.51,59.76,-49.73,60.31,-50.14,60.87,-50.75,61.45,-51.55,62.05,-52.54,62.67,-53.73,63.31,-55.11,63.96,-56.69,64.64,-58.12,65.16,-59.41,65.53,-60.55,65.74,-61.55,65.81,-62.41,65.72,-63.12,65.47],[-160.51,63.85,-160.21,63.41,-159.62,63.02,-159.05,62.72,-158.51,62.5,-158.04,62.38,-157.47,62.38,-156.72,62.33,-156.28,62.18,-155.72,61.97,-155.07,61.69,-154.32,61.35,-153.47,60.94,-152.53,60.46,-151.64,60.03,-150.82,59.64,-150.07,59.3,-149.38,59.0,-148.76,58.74,-148.2,58.53,-147.71,58.36,-146.9,58.12,-146.26,57.9,-145.77,57.71,-145.35,57.46,-145.04,57.04,-144.78,56.48,-144.28,56.13,-143.49,55.69,-142.99,55.44,-142.41,55.16,-141.88,54.92,-141.39,54.72,-140.95,54.56,-140.19,54.35,-139.61,54.29,-139.09,54.29,-138.28,54.11,-137.77,53.94,-137.18,53.73,-136.53,53.48,-135.8,53.17,-135.0,52.82,-134.23,52.47,-133.49,52.12,-132.79,51.76,-132.11,51.39,-131.47,51.03,-130.86,50.66,-130.27,50.29,-129.72,49.91,-129.16,49.56,-128.58,49.23,-127.98,48.92,-127.37,48.63,-126.74,48.37,-126.1,48.12,-125.44,47.9,-124.76,47.7,-124.17,47.51,-123.66,47.34,-123.22,47.17,-122.61,46.89,-122.29,46.55,-122.03,46.15,-121.67,45.85,-121.34,45.52,-121.41,44.95,-121.77,44.44,-121.77,43.97,-121.32,43.56,-120.77,43.32,-119.99,43.08,-119.51,42.97,-118.98,42.86,-118.39,42.75,-117.75,42.65,-117.05,42.55,-116.39,42.49,-115.77,42.46,-115.19,42.47,-114.66,42.52,-114.16,42.61,-113.7,42.74,-112.91,43.1,-112.31,43.47,-111.91,43.81,-111.69,44.24,-111.94,44.72,-112.39,45.05,-112.81,45.25,-113.26,45.54,-113.71,45.96,-114.16,46.51,-114.61,47.17,-114.99,47.88,-115.26,48.57,-115.44,49.27,-115.51,49.97,-115.52,50.57,-115.46,51.03,-115.25,51.46,-114.89,51.88,-114.68,52.38,-114.56,53.02,-114.69,53.53,-115.1,53.86,-115.63,54.11,-115.97,54.41,-116.12,54.9,-115.99,55.39,-115.67,55.99,-115.47,56.45,-115.66,56.98,-116.23,57.57,-116.66,57.89,-117.19,58.22,-117.81,58.57,-118.39,58.92,-118.91,59.26,-119.39,59.59,-119.81,59.91,-120.19,60.23,-120.51,60.54,-121.01,61.15,-121.48,61.67,-121.97,62.1,-122.49,62.42,-123.04,62.65,-123.53,62.92,-123.95,63.27,-124.29,63.71,-124.56,64.24,-124.83,64.71,-125.12,65.09,-125.61,65.46,-126.15,65.74,-126.52,66.03,-126.9,66.38,-127.3,66.81,-127.77,67.13,-128.35,67.28,-129.02,67.24,-129.8,67.04,-130.62,66.84,-131.46,66.72,-132.33,66.68,-133.22,66.71,-134.06,66.83,-134.81,67.03,-135.47,67.32,-136.04,67.7,-136.5,68.09,-136.86,68.47,-137.18,69.01,-137.42,69.51,-137.94,69.92,-138.45,70.15,-139.03,70.32,-139.54,70.34,-140.16,70.13,-140.64,69.66,-141.2,69.3,-141.64,69.16,-142.12,69.09,-142.57,68.98,-143.09,68.68,-143.45,68.21,-143.79,67.76,-144.18,67.42,-144.65,67.21,-145.32,67.15,-145.9,67.21,-146.57,67.34,-147.3,67.38,-148.07,67.29,-148.87,67.07,-149.71,66.7,-150.52,66.38,-151.26,66.15,-151.93,66.03,-152.55,66.0,-153.24,65.92,-154.06,65.75,-154.52,65.62,-155.01,65.47,-155.53,65.3,-156.07,65.1,-156.57,64.93,-157.03,64.79,-157.78,64.61,-158.32,64.56,-158.83,64.66,-159.31,64.67,-159.81,64.54,-160.26,64.3],[-124.85,73.92,-124.64,73.45,-124.26,72.92,-123.79,72.62,-123.27,72.38,-122.94,72.06,-122.63,71.62,-122.32,71.05,-121.97,70.45,-121.54,69.85,-121.03,69.25,-120.45,68.65,-120.12,68.33,-119.76,68.0,-119.36,67.66,-118.94,67.29,-118.48,66.92,-117.99,66.52,-117.47,66.11,-116.92,65.69,-116.41,65.3,-115.94,64.96,-115.5,64.66,-115.1,64.39,-114.41,63.99,-113.88,63.75,-113.37,63.8,-112.84,64.19,-112.31,64.92,-112.04,65.41,-111.76,65.99,-111.5,66.5,-111.25,66.95,-111.01,67.34,-110.57,67.92,-110.19,68.26,-109.63,68.67,-109.22,69.23,-108.77,70.03,-108.52,70.53,-108.27,71.07,-108.05,71.6,-107.84,72.1,-107.66,72.57,-107.49,73.03,-107.23,73.85,-107.06,74.57,-107.11,75.29,-107.42,76.04,-107.67,76.42,-107.99,76.81,-108.38,77.2,-108.82,77.6,-109.24,77.95,-109.61,78.26,-110.25,78.73,-110.74,79.02,-111.24,79.12,-111.8,79.06,-112.24,78.93,-112.72,78.75,-113.16,78.54,-113.65,78.2,-113.94,77.84,-114.39,77.56,-114.9,77.57,-115.35,77.65,-115.98,77.61,-116.8,77.45,-117.28,77.33,-117.81,77.19,-118.39,77.01,-118.9,76.84,-119.35,76.68,-120.06,76.38,-120.52,76.09,-120.83,75.72,-121.19,75.4,-121.7,75.14,-122.27,74.97,-122.76,74.97,-123.3,75.19,-123.76,75.25,-124.3,75.14,-124.79,74.85,-124.94,74.36],[-30.09,96.81,-30.51,96.99,-31.09,97.07,-31.83,97.07,-32.72,96.99,-33.77,96.81,-34.98,96.55,-36.34,96.2,-37.86,95.76,-39.54,95.24,-41.02,94.76,-42.32,94.33,-43.44,93.94,-44.36,93.61,-45.1,93.32,-45.65,93.07,-46.19,92.72,-46.71,92.42,-47.24,92.35,-47.79,92.45,-48.28,92.44,-48.88,92.35,-49.6,92.16,-50.36,91.91,-50.96,91.66,-51.39,91.41,-51.74,91.04,-52.04,90.7,-52.45,90.42,-53.02,90.18,-53.69,90.02,-54.6,89.84,-55.15,89.75,-55.76,89.65,-56.44,89.55,-57.04,89.45,-57.56,89.35,-58.01,89.25,-58.69,89.05,-59.14,88.75,-59.25,88.21,-59.23,87.64,-59.14,86.91,-59.0,86.01,-58.94,85.47,-58.89,84.88,-58.86,84.22,-58.83,83.52,-58.81,82.76,-58.8,81.94,-58.8,81.06,-58.82,80.21,-58.85,79.37,-58.89,78.55,-58.96,77.75,-59.03,76.97,-59.13,76.21,-59.24,75.46,-59.36,74.74,-59.46,74.1,-59.54,73.54,-59.59,73.07,-59.61,72.38,-59.38,71.94,-58.85,71.97,-58.32,71.94,-57.96,71.59,-57.58,71.19,-57.19,70.92,-56.67,70.61,-56.02,70.24,-55.24,69.83,-54.33,69.38,-53.29,68.88,-52.11,68.32,-51.01,67.89,-49.97,67.56,-49.0,67.35,-48.1,67.25,-47.27,67.26,-46.51,67.39,-45.81,67.62,-45.19,67.97,-44.59,68.29,-44.01,68.57,-43.46,68.82,-42.94,69.03,-42.44,69.21,-41.96,69.35,-41.51,69.46,-40.54,69.98,-39.87,70.8,-39.08,71.99,-38.17,73.56,-37.13,75.49,-35.98,77.8,-34.7,80.47,-33.3,83.52,-32.08,86.22,-31.03,88.57,-30.17,90.57,-29.48,92.22,-28.97,93.52,-28.64,94.47,-28.49,95.07,-28.59,95.57,-28.89,96.02,-29.39,96.43],[-135.26,100.69,-136.14,101.11,-136.94,101.48,-137.66,101.8,-138.31,102.07,-138.89,102.28,-139.39,102.44,-140.16,102.6,-140.69,102.61,-141.15,102.66,-141.69,102.8,-142.17,103.1,-142.4,103.55,-142.89,104.08,-143.62,104.48,-144.11,104.71,-144.68,104.96,-145.32,105.24,-145.91,105.46,-146.44,105.63,-146.9,105.74,-147.64,105.82,-148.12,105.67,-148.51,105.36,-149.23,104.98,-149.72,104.77,-150.29,104.54,-150.95,104.3,-151.69,104.04,-152.51,103.76,-153.28,103.53,-153.98,103.34,-154.63,103.2,-155.22,103.1,-155.75,103.04,-156.22,103.03,-156.97,103.14,-157.65,103.35,-158.28,103.66,-158.88,104.05,-159.44,104.52,-159.92,104.93,-160.32,105.21,-160.75,105.4,-161.34,104.7,-161.73,103.99,-162.22,103.06,-162.8,101.88,-163.48,100.48,-164.26,98.84,-165.14,96.96,-165.92,95.25,-166.62,93.69,-167.22,92.29,-167.73,91.06,-168.15,89.98,-168.48,89.06,-168.72,88.3,-168.88,87.7,-169.04,87.14,-169.23,86.61,-169.44,86.12,-169.66,85.67,-169.91,85.26,-170.17,84.89,-170.75,84.25,-171.27,83.62,-171.67,82.96,-171.96,82.25,-172.14,81.51,-172.26,81.07,-172.43,80.55,-172.64,79.96,-172.91,79.29,-173.22,78.56,-173.57,77.75,-173.97,76.88,-174.43,75.92,-174.82,75.07,-175.16,74.32,-175.44,73.67,-175.66,73.12,-175.83,72.67,-176.0,72.07,-175.88,71.6,-175.59,71.23,-175.15,70.83,-174.54,70.39,-173.99,69.94,-173.58,69.49,-173.31,69.04,-173.18,68.59,-172.91,68.04,-172.48,67.7,-171.89,67.54,-171.43,67.54,-170.91,67.61,-170.35,67.75,-169.8,67.95,-169.35,68.25,-169.53,68.75,-169.62,69.2,-169.36,69.67,-168.91,69.91,-168.24,70.0,-167.7,70.01,-167.21,70.07,-166.78,70.19,-166.21,70.45,-165.75,70.59,-165.14,70.66,-164.38,70.66,-163.46,70.57,-162.97,70.56,-162.45,70.57,-161.91,70.61,-161.34,70.69,-160.76,70.79,-160.15,70.93,-159.53,71.1,-158.88,71.3,-158.28,71.49,-157.74,71.68,-157.26,71.86,-156.84,72.04,-156.16,72.37,-155.7,72.67,-155.23,72.93,-154.68,73.12,-154.04,73.25,-153.31,73.31,-152.52,73.44,-151.66,73.66,-151.2,73.81,-150.73,73.99,-150.25,74.19,-149.75,74.41,-149.27,74.61,-148.82,74.79,-148.4,74.94,-147.62,75.16,-146.95,75.29,-146.36,75.35,-145.79,75.48,-145.24,75.67,-144.72,75.92,-144.25,76.2,-143.69,76.42,-143.17,76.34,-142.61,76.31,-141.99,76.42,-141.55,76.63,-141.12,76.97,-140.7,77.45,-140.3,78.06,-139.97,78.67,-139.75,79.24,-139.62,79.75,-139.6,80.21,-139.49,80.79,-139.21,81.23,-138.78,81.56,-138.42,81.94,-138.14,82.41,-137.88,82.89,-137.5,83.23,-137.01,83.42,-136.41,83.72,-135.95,84.05,-135.44,84.47,-134.92,84.98,-134.52,85.49,-134.26,86.02,-134.11,86.56,-134.05,87.1,-133.96,87.57,-133.74,88.16,-133.48,88.65,-133.43,89.32,-133.54,89.9,-133.76,90.57,-133.92,91.17,-133.95,91.63,-133.76,92.06,-133.39,92.46,-133.35,92.92,-133.45,93.5,-133.34,94.13,-133.13,94.57,-132.81,95.01,-132.53,95.54,-132.33,96.16,-132.22,96.89,-132.2,97.71,-132.53,98.56,-132.86,98.99,-133.29,99.41,-133.84,99.84,-134.5,100.26],[-114.76,109.89,-115.29,109.9,-115.75,109.74,-116.13,109.43,-116.44,108.95,-116.7,108.38,-117.01,107.94,-117.38,107.62,-117.79,107.42,-118.24,107.3,-118.72,107.09,-119.23,106.8,-119.76,106.41,-120.34,105.91,-120.66,105.59,-121.01,105.21,-121.39,104.79,-121.79,104.31,-122.21,103.79,-122.66,103.21,-123.14,102.59,-123.56,101.98,-123.93,101.4,-124.24,100.84,-124.51,100.31,-124.72,99.79,-124.87,99.3,-124.97,98.82,-125.02,98.38,-125.23,97.58,-125.57,96.92,-126.05,96.4,-126.66,96.01,-127.13,95.63,-127.37,95.22,-127.37,94.77,-127.12,94.27,-126.95,93.74,-126.93,93.15,-127.08,92.51,-127.39,91.82,-127.68,91.06,-127.9,90.21,-127.98,89.75,-128.04,89.27,-128.09,88.76,-128.11,88.24,-128.11,87.76,-128.04,86.92,-127.86,86.27,-127.59,85.79,-127.26,85.42,-127.0,84.99,-126.82,84.5,-126.71,83.95,-126.66,83.38,-126.57,82.94,-126.41,82.51,-125.88,82.37,-125.18,82.49,-124.72,82.59,-124.17,82.73,-123.55,82.9,-122.85,83.1,-122.2,83.27,-121.61,83.4,-121.07,83.49,-120.58,83.56,-119.77,83.58,-119.16,83.46,-118.51,83.42,-117.72,83.54,-117.27,83.65,-116.79,83.8,-116.27,83.99,-115.72,84.21,-115.22,84.54,-114.76,84.98,-114.34,85.52,-113.96,86.17,-113.63,86.93,-113.34,87.79,-113.1,88.76,-112.9,89.84,-112.65,90.85,-112.36,91.8,-112.02,92.69,-111.63,93.51,-111.2,94.27,-110.72,94.97,-110.19,95.61,-109.61,96.19,-109.12,96.73,-108.71,97.23,-108.38,97.71,-108.12,98.14,-107.87,98.92,-107.94,99.55,-108.11,100.07,-108.41,100.63,-108.76,100.94,-109.14,101.43,-109.4,101.86,-109.7,102.39,-110.04,103.05,-110.43,103.82,-110.86,104.7,-111.34,105.7,-111.77,106.58,-112.15,107.35,-112.48,108.01,-112.77,108.54,-113.01,108.97,-113.35,109.46,-113.88,109.72,-114.51,109.86],[-105.69,113.21,-105.71,112.74,-105.64,112.2,-105.46,111.58,-105.19,110.89,-104.87,110.16,-104.66,109.54,-104.56,109.01,-104.62,108.41,-104.57,107.81,-104.29,106.87,-104.08,106.27,-103.81,105.59,-103.49,104.82,-103.11,103.97,-102.77,103.22,-102.47,102.57,-102.19,102.01,-101.96,101.54,-101.58,100.91,-101.18,100.59,-100.62,100.44,-99.77,100.29,-99.24,100.21,-98.64,100.14,-97.96,100.06,-97.31,100.14,-96.67,100.37,-96.05,100.76,-95.45,101.29,-94.87,101.98,-94.31,102.83,-93.76,103.82,-93.24,104.97,-92.79,105.99,-92.41,106.88,-92.11,107.64,-91.89,108.26,-91.74,108.76,-91.66,109.35,-91.83,109.86,-91.73,110.44,-91.55,110.92,-91.4,111.39,-91.28,111.99,-91.31,112.47,-91.72,112.94,-92.28,113.27,-93.06,113.61,-93.54,113.79,-94.08,113.95,-94.68,114.09,-95.36,114.22,-96.09,114.33,-96.9,114.43,-97.77,114.51,-98.7,114.57,-99.7,114.62,-100.61,114.66,-101.44,114.67,-102.17,114.66,-102.82,114.64,-103.39,114.59,-103.86,114.53,-104.55,114.35,-105.05,114.1,-105.41,113.79],[-62.8,119.05,-62.67,118.56,-62.34,118.02,-62.01,117.59,-61.67,117.2,-61.18,116.79,-60.72,116.57,-60.24,116.01,-59.88,115.29,-59.69,114.83,-59.5,114.3,-59.3,113.7,-59.13,113.09,-58.98,112.48,-58.87,111.86,-58.78,111.24,-58.72,110.61,-58.69,109.97,-58.69,109.32,-58.71,108.67,-58.75,108.1,-58.8,107.59,-58.94,106.79,-59.12,106.28,-59.47,105.97,-59.75,105.45,-59.8,104.9,-59.91,104.32,-60.19,103.77,-60.47,103.41,-60.77,102.89,-60.85,102.36,-60.78,101.81,-60.98,101.34,-61.42,100.76,-62.09,100.09,-62.51,99.71,-62.86,99.33,-63.12,98.95,-63.4,98.18,-63.36,97.4,-62.99,96.6,-62.45,95.97,-61.81,95.56,-61.05,95.38,-60.17,95.42,-59.52,95.54,-58.67,95.73,-57.62,95.99,-56.38,96.31,-54.92,96.71,-53.27,97.17,-51.42,97.7,-49.38,98.3,-47.53,98.85,-45.9,99.34,-44.48,99.78,-43.27,100.17,-42.27,100.5,-41.47,100.78,-40.89,101.01,-40.13,101.46,-39.75,101.83,-39.37,102.29,-38.98,102.86,-38.59,103.52,-38.2,104.27,-37.8,105.12,-37.4,106.07,-37.05,106.92,-36.76,107.66,-36.52,108.29,-36.33,108.81,-36.12,109.54,-36.26,110.07,-36.71,110.44,-37.16,110.72,-37.68,111.02,-38.07,111.32,-38.43,111.77,-38.57,112.21,-38.92,112.52,-39.56,112.69,-40.08,112.75,-40.66,112.94,-41.02,113.36,-41.34,113.79,-41.7,114.13,-42.16,114.5,-42.75,114.88,-43.51,115.19,-43.94,115.31,-44.42,115.42,-44.94,115.51,-45.5,115.57,-46.1,115.62,-46.75,115.74,-47.45,115.93,-48.2,116.19,-49.0,116.51,-49.85,116.91,-50.75,117.37,-51.7,117.9,-52.7,118.5,-53.63,119.03,-54.48,119.5,-55.27,119.91,-55.98,120.24,-56.62,120.52,-57.19,120.72,-57.69,120.86,-58.52,120.99,-59.27,121.03,-59.96,120.98,-60.56,120.85,-61.09,120.65,-61.55,120.43,-62.09,120.08,-62.47,119.72,-62.75,119.26],[-131.91,146.54,-132.66,146.3,-133.41,145.73,-133.79,145.32,-134.16,144.82,-134.54,144.24,-134.91,143.57,-135.29,142.82,-135.63,142.15,-135.94,141.56,-136.22,141.04,-136.47,140.61,-136.88,139.97,-137.33,139.52,-137.78,139.34,-138.4,139.2,-139.18,139.11,-139.62,139.09,-140.38,139.09,-140.96,139.18,-141.46,139.44,-141.78,139.82,-142.15,140.09,-142.64,140.38,-143.26,140.68,-143.84,140.9,-144.31,141.03,-144.84,141.03,-145.21,140.63,-145.57,139.99,-146.05,139.06,-146.65,137.84,-147.37,136.32,-148.21,134.51,-149.16,132.4,-150.24,130.0,-151.18,127.88,-151.98,126.04,-152.66,124.49,-153.19,123.21,-153.6,122.22,-153.87,121.51,-154.0,121.07,-153.78,120.51,-153.21,120.16,-152.65,119.95,-152.12,119.81,-151.53,119.73,-151.01,119.83,-150.38,119.59,-149.76,119.21,-149.0,118.65,-148.62,118.29,-148.26,117.87,-147.91,117.39,-147.59,116.86,-147.28,116.26,-146.99,115.6,-146.72,114.89,-146.47,114.11,-146.23,113.41,-145.98,112.78,-145.74,112.22,-145.51,111.73,-145.27,111.32,-144.81,110.7,-144.39,110.31,-144.08,109.97,-143.83,109.56,-143.2,108.92,-142.6,108.6,-141.8,108.2,-140.8,107.72,-139.6,107.17,-138.2,106.55,-136.6,105.85,-135.18,105.24,-133.94,104.72,-132.89,104.29,-132.01,103.96,-131.32,103.71,-130.81,103.55,-130.32,103.51,-129.8,103.72,-129.39,103.97,-128.93,104.3,-128.44,104.71,-128.04,105.17,-127.71,105.69,-127.45,106.25,-127.21,106.86,-126.81,107.51,-126.24,108.19,-125.9,108.55,-125.51,108.91,-125.09,109.29,-124.68,109.67,-124.3,110.06,-123.94,110.45,-123.61,110.85,-123.29,111.26,-123.0,111.67,-122.72,112.09,-122.47,112.51,-122.26,112.93,-122.07,113.34,-121.79,114.15,-121.63,114.93,-121.6,115.69,-121.63,116.33,-121.69,116.84,-121.86,117.35,-122.05,117.81,-121.94,118.41,-121.75,118.94,-121.67,119.46,-121.71,119.99,-121.66,120.49,-121.4,120.97,-120.98,121.45,-120.71,121.86,-120.47,122.35,-120.25,122.94,-120.07,123.58,-119.94,124.18,-119.88,124.75,-119.89,125.27,-119.94,125.76,-120.07,126.4,-120.26,126.92,-120.52,127.34,-120.85,127.64,-121.27,127.82,-121.74,128.24,-122.07,128.73,-122.41,129.4,-122.74,130.19,-123.0,130.93,-123.18,131.61,-123.29,132.25,-123.4,132.92,-123.54,133.37,-123.74,133.88,-124.01,134.47,-124.33,135.13,-124.71,135.86,-125.15,136.66,-125.65,137.54,-126.12,138.39,-126.56,139.21,-126.96,140.01,-127.34,140.79,-127.68,141.54,-127.99,142.26,-128.27,142.96,-128.52,143.64,-128.76,144.24,-128.99,144.77,-129.2,145.23,-129.59,145.93,-129.93,146.35,-130.46,146.58,-130.96,146.63,-131.57,146.59],[-121.91,145.47,-121.49,144.53,-121.09,143.67,-120.72,142.91,-120.38,142.24,-120.07,141.66,-119.78,141.18,-119.53,140.79,-119.1,140.3,-118.75,139.87,-118.46,139.41,-118.23,138.9,-118.06,138.36,-117.89,137.86,-117.7,137.42,-117.36,136.88,-117.02,136.4,-116.8,135.83,-116.69,135.19,-116.53,134.6,-116.24,133.82,-116.05,133.36,-115.82,132.85,-115.55,132.3,-115.25,131.7,-114.98,131.14,-114.74,130.61,-114.54,130.12,-114.36,129.68,-114.11,128.89,-113.97,128.25,-113.83,127.73,-113.62,127.33,-113.19,126.94,-112.62,126.74,-111.95,126.63,-111.44,126.6,-110.88,126.57,-110.26,126.45,-109.6,126.22,-108.89,125.9,-108.13,125.46,-107.73,125.17,-107.33,124.84,-106.92,124.46,-106.5,124.04,-106.07,123.58,-105.62,123.07,-105.17,122.52,-104.67,122.04,-104.12,121.63,-103.51,121.29,-102.84,121.01,-102.13,120.81,-101.36,120.67,-100.54,120.6,-99.66,120.6,-98.75,120.56,-97.8,120.49,-96.81,120.38,-95.79,120.22,-94.72,120.04,-93.62,119.81,-92.49,119.55,-91.31,119.25,-90.27,119.01,-89.36,118.82,-88.57,118.69,-87.92,118.61,-87.41,118.59,-86.76,118.72,-86.35,119.15,-85.82,119.48,-85.19,119.74,-84.73,119.99,-84.26,120.38,-83.77,120.91,-83.28,121.57,-82.77,122.16,-82.24,122.6,-81.71,122.89,-81.16,123.02,-80.64,123.14,-80.16,123.29,-79.71,123.46,-79.3,123.65,-78.79,123.97,-78.43,124.32,-78.06,124.71,-77.61,124.67,-76.99,124.32,-76.42,124.14,-75.71,124.1,-74.85,124.21,-74.36,124.32,-73.84,124.47,-73.38,124.62,-72.66,124.91,-72.2,125.18,-72.14,125.74,-72.86,126.24,-73.44,126.56,-74.16,126.94,-75.02,127.36,-76.03,127.84,-77.17,128.36,-78.2,128.82,-79.1,129.2,-79.88,129.51,-80.53,129.74,-81.05,129.91,-81.72,130.02,-82.31,129.98,-82.91,130.12,-83.69,130.4,-84.15,130.59,-84.65,130.81,-85.09,131.02,-85.81,131.41,-86.31,131.75,-86.62,132.16,-86.98,132.56,-87.39,132.83,-87.94,133.12,-88.57,133.4,-89.16,133.57,-89.7,133.65,-90.19,133.62,-90.82,133.52,-91.3,133.56,-91.74,133.82,-92.01,134.21,-92.16,134.68,-92.57,135.14,-93.1,135.45,-93.53,135.59,-93.99,135.66,-94.5,135.66,-95.04,135.57,-95.5,135.57,-95.99,135.79,-96.22,136.3,-96.47,136.71,-96.92,137.13,-97.57,137.57,-97.97,137.79,-98.42,138.01,-99.17,138.42,-99.69,138.76,-100.09,139.15,-100.02,139.62,-99.64,139.94,-99.43,140.36,-99.75,140.73,-100.18,140.92,-100.57,140.57,-100.62,140.12,-100.93,139.68,-101.59,139.68,-102.31,139.93,-103.34,140.32,-104.66,140.88,-106.29,141.57,-108.21,142.43,-110.44,143.43,-112.96,144.57,-115.2,145.58,-117.14,146.45,-118.79,147.18,-120.16,147.77,-121.23,148.22,-122.01,148.52,-122.5,148.69,-122.87,148.4,-122.72,147.59,-122.53,147.01,-122.26,146.3]],"beds":[-123.13,148.38,-122.45,148.75,-122.11,148.39,-123.48,147.82,-122.43,148.02,-122.11,148.12,-121.54,148.03,-120.8,147.97,-122.32,147.24,-121.93,147.13,-121.56,147.59,-120.74,147.66,-120.46,147.39,-119.62,147.17,-121.93,146.79,-120.2,146.94,-119.87,146.97,-118.89,146.97,-118.47,147.08,-118.22,146.39,-117.93,145.99,-117.19,146.01,-116.52,146.06,-117.43,145.58,-116.6,145.39,-116.08,145.55,-115.65,145.66,-116.1,145.2,-115.22,145.07,-114.53,144.95,-114.14,144.92,-114.1,144.6,-113.63,144.55,-113.05,144.63,-112.74,143.96,-112.3,143.91,-111.59,143.71,-112.01,143.01,-110.95,142.97,-110.56,143.4,-110.17,142.96,-110.57,142.78,-109.78,142.52,-109.36,142.67,-108.85,142.75,-109.66,141.79,-108.82,141.97,-108.3,141.86,-107.87,142.07,-108.46,141.61,-107.34,141.31,-107.04,141.39,-106.19,141.49,-145.35,140.7,-144.88,140.79,-144.05,140.57,-143.8,140.56,-106.68,140.66,-105.63,141.0,-105.25,140.62,-104.87,140.73,-100.24,140.79,-99.67,140.95,-145.57,140.28,-144.98,140.29,-143.95,140.16,-143.69,140.33,-142.75,140.23,-142.13,140.19,-105.19,139.98,-104.46,140.15,-104.04,139.99,-103.45,139.96,-100.64,140.24,-99.79,139.95,-99.34,140.03,-145.3,139.48,-144.73,139.34,-144.29,139.66,-143.77,139.85,-143.16,139.37,-142.21,139.82,-141.74,139.61,-103.95,139.51,-103.51,139.34,-102.82,139.53,-102.12,139.78,-101.25,139.65,-100.25,139.42,-145.87,139.22,-145.17,138.83,-144.59,138.99,-143.97,139.25,-143.86,139.27,-102.94,139.14,-102.37,138.96,-101.86,138.95,-101.19,138.9,-100.67,139.11,-145.75,138.38,-145.23,138.31,-144.74,138.57,-144.16,138.66,-100.83,138.14,-100.2,138.65,-99.89,138.5,-146.82,137.73,-145.83,137.9,-145.2,137.63,-145.01,137.65,-143.99,137.97,-99.76,137.72,-99.14,138.03,-98.51,137.73,-97.82,137.63,-146.7,137.08,-145.79,136.98,-145.59,137.47,-144.72,137.36,-144.16,136.95,-98.67,137.34,-98.02,137.11,-97.62,137.27,-97.01,137.11,-147.01,136.67,-146.67,136.58,-146.16,136.74,-145.5,136.62,-145.03,136.46,-97.36,136.71,-97.04,136.45,-96.41,136.81,-147.41,136.23,-146.37,136.13,-146.11,135.81,-145.33,136.18,-147.84,135.19,-147.27,135.28,-146.83,135.27,-145.85,135.22,-145.3,135.47,-94.64,135.39,-93.66,135.57,-93.33,135.38,-147.66,134.58,-147.41,134.98,-146.43,134.72,-145.88,134.52,-94.15,134.61,-93.64,134.86,-93.12,134.98,-92.45,134.66,-91.88,134.83,-148.47,134.24,-148.06,134.01,-147.18,134.26,-146.57,134.08,-146.07,134.01,-92.37,134.26,-148.6,133.45,-147.52,133.8,-147.08,133.42,-146.36,133.81,-89.83,133.33,-89.21,133.78,-148.96,133.03,-148.26,133.17,-147.57,133.16,-147.05,133.24,-89.61,133.26,-89.1,133.11,-88.28,133.03,-88.05,132.72,-148.78,132.17,-148.54,132.46,-147.95,132.61,-147.46,132.4,-88.01,132.58,-87.0,132.41,-149.18,131.7,-148.53,131.78,-147.92,131.79,-147.13,131.78,-149.66,131.04,-148.79,131.38,-148.6,131.42,-147.53,130.95,-149.75,130.34,-149.16,130.6,-148.4,130.37,-148.06,130.7,-150.14,130.24,-149.75,130.02,-148.79,129.85,-148.22,129.85,-81.08,129.8,-150.1,129.27,-149.71,129.59,-148.86,129.59,-148.17,129.35,-81.3,129.16,-80.79,129.39,-80.23,129.14,-79.36,129.23,-150.92,128.63,-150.09,128.72,-149.35,128.84,-149.05,128.69,-148.21,128.89,-114.1,128.96,-113.57,128.65,-113.24,128.67,-112.67,128.54,-80.02,128.85,-79.28,128.79,-78.67,129.03,-78.16,128.77,-150.56,128.46,-150.23,128.13,-149.57,128.44,-148.95,128.36,-114.37,127.99,-113.77,128.23,-112.86,128.08,-112.37,128.03,-111.82,128.13,-111.02,128.1,-78.72,128.25,-78.17,128.26,-77.46,128.27,-77.02,128.06,-76.4,128.29,-151.22,127.67,-150.61,127.44,-150.23,127.48,-149.86,127.66,-148.8,127.56,-121.37,127.51,-120.7,127.55,-113.64,127.78,-113.12,127.72,-112.44,127.32,-111.88,127.63,-111.27,127.55,-110.35,127.38,-110.07,127.73,-109.18,127.6,-108.7,127.84,-76.79,127.7,-76.4,127.77,-75.84,127.42,-75.02,127.61,-151.25,127.02,-150.87,126.97,-150.37,127.1,-149.48,126.85,-149.25,126.87,-121.22,127.03,-121.05,126.9,-113.14,126.92,-112.47,126.92,-111.94,127.01,-111.19,126.93,-110.77,126.74,-110.12,127.11,-109.54,127.24,-108.84,126.85,-108.08,127.17,-76.0,127.1,-75.05,127.01,-74.36,126.91,-73.93,126.85,-151.86,126.49,-151.54,126.43,-150.81,126.6,-150.23,126.32,-149.8,126.6,-121.58,126.52,-120.54,126.67,-120.38,126.59,-110.01,126.67,-109.42,126.59,-108.93,126.24,-108.38,126.33,-107.65,126.45,-106.82,126.59,-106.16,126.18,-105.71,126.65,-74.51,126.34,-73.85,126.56,-73.15,126.18,-73.02,126.5,-152.26,125.61,-151.17,125.53,-150.74,125.71,-150.1,125.76,-149.35,125.74,-121.49,125.79,-121.07,125.67,-120.09,125.84,-108.6,125.66,-108.29,126.04,-107.81,125.98,-107.11,125.83,-106.16,125.92,-105.58,125.7,-105.0,125.85,-74.88,125.64,-74.14,126.0,-73.23,125.7,-72.96,125.93,-71.95,125.93,-151.89,125.41,-151.22,125.41,-150.79,125.46,-150.17,125.01,-122.23,125.33,-121.25,125.14,-120.9,125.13,-120.23,125.0,-107.72,125.06,-106.92,125.07,-106.47,125.07,-105.69,125.26,-105.47,124.94,-104.48,125.37,-75.07,125.32,-74.62,125.0,-74.03,125.32,-73.51,125.44,-72.96,125.33,-72.38,125.44,-152.62,124.76,-151.87,124.36,-151.53,124.56,-150.8,124.84,-150.41,124.38,-122.01,124.43,-121.64,124.55,-120.6,124.39,-120.48,124.59,-106.47,124.45,-106.04,124.73,-105.02,124.62,-104.63,124.34,-104.1,124.86,-77.06,124.79,-76.63,124.56,-75.55,124.56,-75.12,124.7,-74.56,124.46,-73.95,124.43,-73.37,124.77,-72.75,124.61,-152.79,123.93,-151.82,124.2,-151.37,123.87,-150.85,124.13,-122.67,123.98,-121.9,123.97,-121.62,123.82,-120.56,124.22,-120.34,124.18,-105.6,123.77,-105.46,124.09,-104.77,124.02,-103.76,124.24,-80.78,124.01,-79.99,123.86,-79.43,124.2,-78.88,123.73,-76.26,124.21,-75.63,124.11,-153.04,123.67,-152.39,123.59,-152.02,123.31,-151.4,123.59,-151.0,123.52,-122.85,123.56,-122.21,123.42,-121.48,123.35,-120.92,123.66,-120.29,123.26,-105.94,123.45,-105.06,123.45,-104.38,123.17,-104.11,123.27,-103.54,123.6,-81.83,123.34,-80.96,123.6,-80.48,123.41,-80.21,123.14,-153.09,123.01,-152.37,123.02,-152.23,122.89,-151.15,123.06,-122.97,122.74,-122.84,122.76,-122.02,122.76,-121.27,122.7,-120.52,122.99,-120.02,122.85,-105.04,122.58,-104.32,122.93,-104.03,122.55,-103.15,122.87,-102.55,122.85,-83.07,122.66,-153.82,122.23,-153.26,122.24,-152.8,122.45,-151.86,122.16,-123.1,122.03,-122.75,122.35,-122.12,122.31,-121.25,122.27,-120.9,122.12,-104.78,122.42,-103.89,122.06,-103.51,122.12,-103.06,122.25,-99.16,122.34,-98.68,122.14,-84.15,122.39,-83.48,122.44,-82.74,122.37,-153.94,121.77,-152.92,121.72,-152.54,121.33,-151.75,121.86,-123.19,121.54,-122.49,121.69,-122.1,121.88,-121.66,121.57,-121.04,121.77,-104.69,121.84,-104.26,121.36,-103.44,121.77,-102.68,121.87,-102.34,121.34,-101.38,121.52,-101.23,121.7,-100.66,121.76,-100.07,121.81,-99.13,121.82,-98.79,121.37,-98.09,121.69,-97.63,121.43,-96.7,121.57,-96.13,121.82,-95.73,121.55,-94.75,121.42,-94.32,121.59,-94.07,121.38,-85.04,121.81,-84.09,121.43,-83.44,121.63,-153.98,121.26,-153.0,120.73,-152.74,120.79,-152.05,121.11,-123.2,121.28,-122.63,121.17,-121.88,121.0,-121.19,120.78,-104.1,121.12,-103.15,121.0,-103.03,121.25,-101.93,120.96,-101.85,120.99,-101.0,121.04,-100.15,120.75,-100.01,121.2,-99.25,120.81,-98.53,120.87,-97.96,121.16,-97.22,121.27,-96.69,121.17,-96.22,120.73,-95.58,121.25,-95.04,120.91,-94.65,121.14,-94.07,120.98,-93.27,121.0,-92.71,120.91,-92.18,120.77,-85.14,121.0,-84.82,120.8,-84.32,120.83,-83.72,120.88,-60.29,120.94,-59.36,121.25,-58.83,120.98,-58.47,121.08,-154.04,120.54,-153.13,120.63,-152.51,120.14,-151.73,120.18,-123.03,120.58,-122.34,120.57,-121.79,120.19,-100.93,120.39,-100.57,120.39,-96.32,120.61,-95.81,120.23,-94.76,120.6,-94.67,120.53,-94.0,120.57,-93.15,120.44,-92.64,120.56,-91.91,120.52,-91.46,120.42,-90.57,120.54,-86.48,120.51,-85.78,120.46,-85.4,120.19,-84.7,120.63,-84.4,120.13,-61.66,120.51,-60.54,120.67,-60.39,120.56,-59.83,120.42,-58.95,120.5,-58.62,120.23,-57.63,120.37,-57.4,120.38,-56.53,120.44,-55.8,120.46,-151.99,120.02,-151.36,119.65,-123.67,119.94,-122.92,119.68,-122.64,119.85,-121.84,119.98,-93.12,119.68,-92.59,119.59,-92.02,119.82,-91.52,119.57,-90.9,119.69,-90.25,119.56,-89.35,120.06,-88.72,119.74,-88.64,119.8,-88.05,119.77,-87.38,119.87,-86.71,119.74,-85.82,119.56,-85.5,119.76,-85.08,119.87,-61.74,120.01,-61.19,119.71,-60.92,119.64,-60.32,119.58,-59.83,120.01,-58.86,119.83,-58.6,119.79,-57.91,119.77,-57.06,119.6,-56.85,119.75,-55.73,119.82,-55.25,120.03,-54.59,119.75,-123.58,119.04,-122.99,119.45,-122.48,119.37,-122.13,119.3,-90.75,119.13,-89.96,119.47,-89.77,119.28,-88.82,119.17,-88.39,119.05,-87.71,119.32,-87.43,119.22,-86.39,119.15,-62.85,119.23,-62.06,119.15,-61.35,118.95,-60.89,119.25,-60.14,118.98,-59.48,119.22,-58.82,119.21,-58.14,119.32,-58.01,119.01,-57.31,119.01,-56.54,119.19,-56.23,119.04,-55.64,118.94,-54.59,119.31,-54.41,118.98,-123.81,118.81,-123.2,118.74,-122.65,118.52,-121.77,118.43,-89.19,118.61,-88.4,118.33,-88.03,118.59,-86.97,118.66,-62.73,118.57,-62.1,118.36,-61.63,118.76,-61.03,118.48,-60.32,118.38,-59.38,118.36,-59.14,118.88,-58.46,118.34,-57.65,118.85,-57.09,118.37,-56.34,118.48,-55.8,118.41,-55.48,118.82,-54.67,118.8,-54.26,118.32,-53.57,118.59,-123.55,118.12,-122.92,117.77,-122.68,118.1,-62.21,117.77,-61.58,118.27,-60.58,117.95,-60.1,117.87,-58.06,118.23,-57.2,118.25,-56.6,117.87,-55.91,117.93,-55.65,118.15,-54.58,118.21,-54.18,118.25,-53.35,118.18,-53.05,117.97,-52.28,117.76,-123.67,117.49,-123.44,117.28,-122.34,117.67,-121.85,117.58,-61.42,117.39,-60.74,117.13,-55.9,117.46,-55.28,117.42,-54.85,117.48,-54.2,117.52,-53.74,117.6,-53.03,117.52,-52.21,117.21,-51.89,117.33,-50.97,117.48,-123.77,116.83,-123.12,116.54,-122.8,116.54,-121.91,116.63,-61.32,116.59,-60.9,116.68,-55.53,116.8,-54.7,116.97,-54.45,116.64,-53.43,116.71,-53.1,116.71,-52.63,116.71,-51.76,116.73,-51.23,116.95,-50.47,116.82,-49.86,116.88,-124.03,116.18,-123.13,115.96,-122.38,116.45,-121.85,116.33,-54.69,116.27,-54.3,116.21,-53.58,116.09,-52.92,116.1,-52.46,116.1,-51.89,116.14,-51.22,116.16,-50.87,116.2,-50.16,116.26,-49.64,116.11,-48.58,116.28,-124.62,115.53,-124.01,115.38,-123.41,115.68,-122.6,115.81,-122.1,115.73,-54.08,115.33,-53.68,115.44,-53.2,115.56,-52.44,115.72,-51.62,115.46,-51.4,115.72,-50.42,115.32,-49.94,115.39,-49.13,115.47,-48.72,115.76,-48.27,115.53,-47.36,115.71,-47.06,115.87,-46.29,115.63,-45.63,115.75,-45.11,115.5,-44.62,115.77,-124.45,114.86,-123.97,115.23,-123.22,115.15,-122.43,114.82,-121.75,114.81,-52.32,115.18,-51.62,114.87,-51.06,114.89,-50.42,115.11,-49.9,114.99,-49.49,115.1,-48.99,115.0,-48.27,115.04,-47.4,114.9,-46.9,114.73,-46.56,115.0,-46.03,115.06,-44.95,115.23,-44.46,114.8,-43.99,114.83,-43.43,115.08,-42.8,115.17,-124.51,114.51,-123.53,114.49,-123.35,114.15,-122.8,114.14,-121.8,114.32,-56.04,114.57,-55.62,114.62,-54.88,114.45,-50.96,114.38,-50.33,114.28,-50.2,114.37,-49.59,114.66,-48.55,114.49,-48.37,114.62,-47.51,114.42,-47.27,114.28,-46.54,114.24,-45.81,114.38,-45.22,114.3,-44.33,114.23,-44.24,114.4,-43.55,114.62,-42.97,114.54,-41.94,114.26,-124.8,113.69,-124.5,113.86,-123.83,113.92,-123.24,113.65,-122.84,113.93,-122.01,113.7,-56.52,113.67,-56.22,113.98,-55.51,113.92,-54.66,113.52,-54.1,114.06,-50.11,113.63,-49.16,113.75,-48.88,113.88,-48.13,113.6,-47.69,113.97,-47.28,114.0,-46.2,113.73,-45.53,114.04,-45.28,113.63,-44.51,114.04,-44.06,113.72,-43.29,113.83,-42.97,113.54,-42.22,113.68,-41.58,114.03,-125.15,113.44,-124.57,113.37,-123.85,113.3,-123.28,113.02,-122.87,113.42,-121.83,113.18,-56.63,113.33,-55.98,113.36,-54.6,113.02,-54.3,113.47,-48.58,113.31,-48.11,113.0,-47.43,113.0,-47.01,113.01,-46.42,113.33,-45.81,113.29,-45.05,113.01,-44.8,113.39,-44.07,113.22,-43.14,112.95,-42.54,113.07,-42.1,113.33,-41.67,113.48,-40.81,113.33,-125.84,112.7,-125.1,112.47,-124.68,112.75,-123.58,112.4,-123.13,112.57,-122.76,112.39,-56.45,112.59,-56.19,112.76,-54.87,112.69,-54.45,112.65,-44.03,112.72,-43.46,112.69,-42.87,112.53,-42.2,112.77,-41.43,112.59,-41.02,112.48,-40.26,112.4,-39.63,112.51,-39.08,112.79,-38.49,112.74,-126.34,112.21,-125.66,112.27,-124.91,111.86,-124.25,112.21,-123.72,111.81,-123.46,112.17,-56.73,112.02,-56.18,111.98,-55.49,111.91,-54.78,111.9,-54.34,111.88,-43.27,111.88,-43.04,111.75,-42.16,112.13,-41.64,111.99,-40.99,112.14,-40.53,112.08,-39.64,112.04,-39.46,112.03,-38.77,112.27,-125.93,111.52,-125.58,111.48,-125.25,111.18,-124.16,111.58,-123.85,111.47,-123.39,111.31,-43.24,111.25,-42.7,111.67,-42.35,111.39,-41.49,111.46,-41.03,111.21,-40.67,111.53,-39.92,111.12,-39.35,111.65,-38.65,111.32,-126.99,110.61,-126.37,110.69,-125.79,110.59,-125.17,110.67,-124.21,110.94,-124.03,110.75,-44.0,110.81,-43.24,110.82,-42.8,110.81,-42.23,110.85,-41.79,110.91,-41.13,110.94,-40.24,111.02,-39.96,110.79,-39.3,110.95,-38.67,110.8,-37.9,110.54,-37.2,110.84,-127.43,110.25,-126.95,109.95,-126.44,110.37,-125.51,110.15,-125.12,109.96,-124.45,110.15,-44.23,109.98,-43.62,110.26,-41.38,109.95,-40.77,110.02,-40.55,110.46,-39.83,110.44,-38.94,110.48,-38.7,110.37,-38.27,110.2,-37.64,109.98,-36.69,110.27,-36.01,110.03,-128.1,109.41,-127.16,109.53,-126.88,109.38,-125.95,109.69,-125.83,109.39,-43.91,109.75,-43.36,109.71,-41.97,109.69,-41.77,109.86,-41.09,109.33,-38.16,109.62,-37.14,109.88,-36.91,109.42,-36.43,109.36,-143.41,109.2,-142.95,108.97,-142.29,109.11,-141.86,109.15,-128.72,109.18,-127.77,108.78,-127.48,108.89,-126.81,109.12,-126.28,108.74,-125.69,108.96,-91.75,109.11,-91.23,109.22,-43.87,108.83,-43.21,108.73,-42.68,108.73,-42.32,108.99,-41.76,109.23,-37.43,108.88,-36.64,109.27,-35.95,109.14,-142.52,108.21,-141.58,108.27,-141.29,108.42,-140.41,108.48,-139.83,108.24,-128.62,108.18,-128.06,108.26,-127.32,108.49,-126.78,108.34,-126.18,108.62,-92.32,108.14,-92.26,108.15,-42.78,108.61,-37.22,108.44,-36.68,108.22,-140.58,108.05,-139.82,107.69,-139.17,107.93,-138.64,107.59,-129.28,107.85,-128.69,108.08,-128.15,107.89,-127.62,107.65,-126.84,107.76,-104.72,107.88,-103.86,107.82,-92.55,107.84,-91.97,107.58,-37.53,107.79,-36.7,108.03,-139.14,107.2,-138.94,107.05,-138.02,107.13,-137.37,107.43,-129.78,107.06,-128.97,107.12,-128.54,107.26,-127.96,107.17,-127.17,107.02,-103.87,106.96,-103.64,107.05,-93.22,107.06,-92.71,107.22,-37.82,107.46,-37.52,107.21,-36.6,107.33,-138.02,106.74,-137.71,106.57,-136.91,106.39,-136.19,106.74,-129.66,106.52,-129.26,106.45,-128.38,106.61,-127.77,106.81,-104.19,106.45,-103.51,106.55,-93.2,106.8,-92.46,106.46,-38.2,106.73,-37.23,106.37,-147.59,106.0,-147.27,106.03,-137.18,106.0,-136.55,106.19,-135.87,106.24,-135.22,105.89,-130.32,105.73,-129.58,105.93,-128.98,106.03,-128.43,106.12,-127.99,105.73,-103.94,106.0,-103.24,106.11,-102.61,106.27,-93.35,106.18,-38.74,105.75,-38.27,106.11,-37.36,105.89,-160.85,105.47,-160.56,105.2,-148.01,105.64,-147.35,105.4,-146.35,105.27,-145.96,105.39,-145.29,105.33,-135.89,105.63,-135.37,105.24,-134.52,105.23,-134.26,105.18,-131.07,105.16,-130.35,105.37,-129.62,105.33,-129.1,105.59,-128.54,105.48,-128.24,105.61,-103.41,105.53,-102.65,105.61,-94.07,105.12,-93.3,105.39,-59.76,105.56,-59.05,105.24,-38.86,105.21,-37.73,105.37,-161.68,104.95,-161.18,104.9,-160.2,105.08,-159.64,104.71,-146.27,105.04,-145.27,104.7,-144.9,104.6,-144.36,104.84,-134.22,104.72,-133.63,104.98,-132.65,104.8,-132.11,104.67,-131.54,104.97,-130.89,105.02,-130.53,104.83,-130.02,105.02,-129.11,104.66,-128.67,104.86,-103.56,104.79,-102.75,104.56,-94.06,104.57,-92.93,104.89,-59.47,104.62,-58.92,104.92,-39.13,104.59,-38.82,104.81,-38.27,104.61,-161.44,104.45,-160.86,104.09,-160.61,104.19,-159.69,104.29,-159.2,103.93,-144.12,104.2,-143.84,104.41,-142.8,104.06,-132.61,104.16,-132.16,104.18,-131.47,104.3,-131.0,104.22,-130.31,104.36,-130.07,104.43,-129.38,104.0,-94.28,104.06,-93.83,104.42,-59.62,104.0,-58.99,104.13,-58.47,104.4,-39.13,104.21,-38.69,104.34,-161.49,103.7,-160.96,103.73,-160.26,103.67,-159.81,103.36,-142.88,103.47,-142.49,103.41,-131.66,103.33,-130.78,103.51,-130.21,103.58,-129.67,103.81,-102.53,103.43,-102.4,103.74,-94.36,103.45,-60.4,103.34,-59.69,103.32,-58.86,103.61,-39.28,103.83,-38.83,103.53,-162.05,102.77,-161.68,102.75,-161.11,102.75,-160.17,103.19,-102.0,102.89,-94.89,102.81,-94.38,103.0,-60.87,102.8,-59.98,103.19,-59.45,103.13,-39.98,103.17,-39.16,103.12,-162.34,102.62,-161.7,102.25,-161.27,102.41,-160.34,102.65,-140.12,102.17,-139.12,102.2,-138.98,102.25,-102.23,102.58,-101.61,102.16,-100.79,102.46,-95.24,102.18,-94.13,102.39,-60.95,102.38,-60.09,102.41,-40.48,102.54,-39.91,102.65,-39.34,102.15,-163.08,101.67,-162.04,101.85,-161.55,101.96,-160.91,101.68,-139.27,101.8,-138.54,101.59,-138.16,101.7,-137.73,101.55,-101.52,101.58,-101.12,101.53,-100.62,101.78,-100.02,101.97,-99.05,102.04,-98.67,101.97,-97.8,102.03,-97.49,101.6,-96.7,101.69,-95.92,102.07,-95.51,101.66,-94.86,101.68,-41.84,102.03,-40.85,101.74,-40.53,102.07,-39.78,102.03,-39.06,101.89,-162.63,101.43,-162.2,101.42,-161.44,101.17,-161.15,100.94,-138.1,101.29,-137.4,101.27,-136.75,101.31,-136.13,101.45,-101.47,101.32,-101.04,101.12,-100.65,101.35,-100.02,101.07,-99.36,101.2,-98.7,101.35,-97.76,101.2,-97.32,101.09,-96.62,101.33,-96.44,101.22,-95.78,101.47,-94.76,101.13,-44.05,101.4,-43.25,101.18,-42.98,100.93,-41.95,100.96,-41.42,101.18,-41.11,101.12,-40.6,101.13,-163.64,100.87,-162.68,100.69,-162.09,100.44,-161.41,100.54,-160.81,100.51,-136.76,100.38,-136.66,100.73,-135.86,100.74,-135.38,100.39,-109.07,100.78,-108.05,100.75,-101.14,100.34,-100.25,100.63,-100.0,100.73,-98.93,100.44,-98.84,100.48,-98.07,100.48,-97.51,100.81,-97.07,100.71,-96.0,100.38,-95.5,100.46,-45.97,100.68,-44.98,100.33,-44.63,100.45,-43.76,100.32,-43.51,100.51,-42.86,100.62,-42.22,100.72,-41.87,100.45,-163.29,99.81,-162.99,100.15,-162.15,99.76,-161.62,100.17,-135.15,99.74,-134.39,99.78,-134.05,100.13,-108.59,99.84,-108.0,100.06,-98.12,100.15,-97.19,99.77,-96.87,99.79,-96.27,100.03,-95.56,100.16,-62.73,100.13,-62.13,99.99,-48.42,99.84,-47.78,100.03,-46.92,100.2,-46.45,99.96,-45.77,99.78,-45.04,100.21,-44.41,99.97,-43.9,100.19,-164.02,99.29,-163.23,99.23,-162.96,99.21,-162.16,99.31,-134.4,99.45,-133.77,99.19,-133.23,99.47,-132.78,99.58,-108.65,99.18,-108.39,99.26,-63.09,99.66,-62.37,99.41,-62.13,99.66,-49.84,99.49,-49.39,99.57,-48.74,99.46,-48.03,99.31,-47.48,99.54,-47.24,99.19,-46.16,99.32,-45.56,99.28,-163.94,98.85,-163.48,98.81,-162.96,98.84,-162.2,99.06,-134.06,98.92,-133.32,98.63,-132.74,98.71,-132.14,98.94,-109.47,98.61,-108.55,98.98,-108.47,98.54,-107.4,98.74,-63.62,98.75,-62.97,98.94,-62.63,98.7,-62.16,98.68,-61.53,98.68,-51.63,98.84,-50.93,98.73,-50.46,99.07,-50.22,98.68,-49.15,98.73,-48.57,99.05,-47.98,98.59,-163.93,98.24,-163.29,98.34,-162.71,98.09,-162.18,98.33,-134.28,98.37,-133.21,98.36,-133.04,98.34,-109.99,98.15,-109.19,98.0,-108.54,97.98,-108.23,98.4,-107.34,98.35,-63.73,98.33,-63.02,98.37,-62.64,98.36,-61.8,98.13,-61.33,98.3,-54.38,98.0,-53.45,98.07,-52.72,98.17,-52.58,98.14,-51.92,98.19,-51.22,98.16,-50.36,98.03,-50.05,98.02,-164.4,97.45,-163.97,97.38,-163.4,97.82,-162.93,97.51,-134.07,97.64,-133.45,97.77,-133.03,97.85,-110.5,97.7,-110.02,97.36,-109.33,97.43,-108.65,97.35,-64.04,97.66,-62.95,97.62,-62.35,97.78,-62.25,97.38,-61.45,97.6,-60.56,97.76,-55.74,97.66,-55.54,97.75,-54.79,97.62,-53.98,97.85,-53.86,97.79,-52.94,97.44,-52.41,97.54,-31.92,97.87,-31.54,97.32,-164.69,96.75,-164.0,97.16,-163.68,97.16,-162.9,97.03,-134.03,96.97,-133.41,97.26,-132.93,96.74,-111.46,96.87,-110.61,96.88,-110.09,97.07,-109.39,96.77,-63.3,97.23,-62.86,96.79,-62.1,97.21,-61.35,96.81,-60.74,97.2,-60.25,97.13,-58.07,96.74,-57.22,97.2,-56.38,96.73,-55.82,97.14,-55.57,96.99,-54.75,96.79,-53.94,96.77,-33.89,96.95,-33.41,96.99,-32.84,97.22,-32.21,97.11,-31.51,96.89,-31.04,97.22,-30.11,96.9,-165.08,96.28,-164.51,96.37,-163.86,96.63,-163.56,96.26,-162.97,96.38,-134.13,96.44,-133.21,96.31,-132.83,96.53,-132.03,96.31,-111.83,96.19,-111.09,96.13,-110.51,96.18,-109.97,96.28,-62.41,96.63,-62.01,96.34,-61.65,96.24,-60.68,96.16,-60.27,96.42,-59.37,96.45,-58.81,96.44,-58.49,96.52,-57.96,96.44,-57.39,96.22,-56.33,96.63,-35.85,96.68,-34.76,96.64,-34.3,96.51,-33.97,96.54,-33.09,96.67,-32.4,96.36,-32.15,96.56,-31.31,96.33,-30.9,96.49,-30.22,96.17,-29.58,96.21,-28.92,96.37,-165.21,95.7,-164.6,95.67,-164.18,95.9,-163.19,95.86,-162.61,95.55,-134.56,96.02,-133.86,95.71,-133.52,95.6,-132.81,96.05,-132.44,95.95,-127.34,95.62,-127.02,96.07,-126.13,95.85,-112.43,95.62,-111.57,95.54,-111.04,96.08,-110.8,95.75,-62.35,96.03,-61.99,95.86,-61.45,95.93,-60.93,95.95,-60.42,95.77,-59.63,95.68,-58.92,95.55,-58.49,95.59,-37.46,95.71,-36.63,95.86,-36.23,95.73,-35.82,95.78,-35.23,95.95,-34.33,95.54,-30.52,95.93,-30.4,95.79,-29.63,95.87,-28.85,95.68,-28.37,95.73,-165.75,95.1,-164.96,94.95,-164.33,95.0,-164.22,95.23,-163.24,95.32,-162.74,95.45,-134.77,95.26,-134.24,95.24,-133.55,95.0,-132.9,95.27,-127.23,95.17,-127.05,95.36,-126.14,95.37,-112.54,95.13,-111.8,95.33,-111.17,95.13,-62.26,95.33,-61.51,94.99,-61.05,95.29,-39.37,95.09,-38.43,95.45,-37.8,95.09,-37.56,94.97,-36.92,95.04,-36.44,95.22,-29.6,94.98,-28.81,95.17,-28.65,95.24,-165.87,94.32,-165.1,94.65,-164.68,94.45,-164.23,94.42,-163.3,94.64,-134.48,94.66,-134.2,94.65,-133.65,94.83,-127.43,94.42,-126.97,94.6,-125.93,94.42,-112.77,94.5,-112.35,94.55,-111.74,94.62,-41.68,94.75,-41.24,94.67,-40.25,94.57,-39.99,94.42,-39.46,94.36,-38.51,94.57,-38.05,94.42,-29.88,94.87,-28.99,94.71,-28.46,94.58,-166.06,93.73,-165.1,94.22,-164.47,93.98,-163.9,93.87,-163.12,94.21,-134.32,94.01,-134.17,94.07,-126.88,93.78,-114.19,94.24,-113.48,94.0,-112.82,94.25,-112.2,93.78,-112.08,94.01,-43.61,93.98,-43.03,93.78,-42.38,93.91,-41.51,94.1,-41.16,93.77,-29.86,94.14,-29.1,93.95,-166.47,93.62,-165.76,93.27,-165.09,93.41,-164.71,93.67,-163.98,93.33,-135.23,93.14,-134.77,93.22,-133.88,93.18,-113.96,93.55,-113.36,93.45,-112.9,93.15,-112.35,93.35,-45.44,93.35,-44.74,93.46,-44.07,93.13,-43.32,93.27,-42.98,93.51,-29.39,93.61,-28.75,93.44,-166.46,92.79,-165.83,92.82,-165.24,92.69,-164.73,92.99,-135.24,93.03,-134.63,92.8,-133.84,93.02,-133.46,92.64,-114.89,92.61,-114.08,93.06,-113.66,92.65,-112.99,92.7,-112.13,92.7,-45.77,92.61,-45.24,93.07,-44.73,92.75,-43.75,92.74,-30.32,92.52,-29.66,92.95,-28.97,92.89,-167.22,92.08,-166.29,91.94,-166.0,91.97,-165.03,92.34,-135.21,92.13,-134.7,92.42,-133.81,92.39,-133.41,92.23,-114.57,92.17,-114.24,91.93,-113.68,92.07,-113.15,92.06,-112.26,92.02,-49.41,92.36,-48.73,91.97,-48.31,92.47,-47.78,91.96,-46.08,92.45,-45.42,91.98,-30.27,92.09,-29.48,92.24,-166.87,91.62,-166.38,91.71,-166.08,91.55,-165.33,91.73,-134.99,91.68,-134.82,91.53,-114.78,91.85,-114.28,91.54,-113.72,91.33,-112.83,91.6,-50.97,91.86,-50.75,91.37,-50.0,91.78,-49.36,91.47,-48.74,91.85,-48.46,91.65,-47.87,91.83,-46.92,91.63,-46.63,91.39,-45.87,91.39,-30.74,91.53,-30.24,91.5,-29.74,91.74,-167.39,91.17,-167.06,90.86,-166.5,91.08,-165.57,91.16,-165.34,90.78,-135.33,91.09,-134.39,91.1,-133.72,90.82,-114.61,91.15,-114.36,90.86,-113.42,91.15,-113.16,91.14,-52.0,91.04,-51.2,90.93,-50.85,91.17,-47.81,91.13,-47.18,90.76,-46.47,91.2,-41.51,90.74,-40.84,90.92,-30.87,91.05,-30.31,90.83,-168.03,90.41,-167.4,90.31,-166.9,90.53,-166.54,90.55,-165.57,90.23,-134.98,90.22,-134.43,90.44,-133.85,90.59,-114.71,90.66,-113.94,90.19,-113.79,90.25,-112.82,90.66,-42.16,90.44,-41.53,90.18,-40.88,90.56,-40.37,90.37,-40.07,90.61,-31.48,90.58,-30.95,90.3,-29.94,90.42,-168.12,89.65,-167.5,89.71,-167.28,89.59,-166.59,89.98,-165.79,89.75,-135.66,89.92,-134.95,89.73,-134.41,89.81,-134.24,90.07,-133.32,89.84,-114.83,89.9,-114.38,89.81,-113.74,89.58,-113.18,89.54,-42.6,89.87,-42.05,89.75,-40.42,89.63,-39.61,89.97,-31.17,90.06,-31.08,89.81,-168.31,89.24,-167.61,89.22,-166.77,88.97,-166.49,89.32,-165.71,89.37,-135.86,89.08,-135.48,89.05,-134.47,89.26,-134.14,89.18,-133.51,89.02,-114.75,89.31,-114.03,89.14,-113.81,89.25,-113.01,88.95,-58.5,89.23,-57.53,89.24,-57.02,89.43,-42.86,89.38,-41.98,89.17,-40.56,89.43,-39.84,89.43,-31.41,89.07,-30.91,89.39,-168.88,88.79,-168.01,88.83,-167.47,88.69,-166.87,88.45,-166.6,88.46,-135.55,88.56,-135.12,88.7,-134.78,88.46,-133.82,88.76,-133.62,88.68,-114.73,88.68,-113.94,88.44,-113.37,88.54,-58.86,88.35,-58.66,88.56,-57.98,88.43,-57.35,88.46,-42.89,88.52,-42.1,88.37,-40.79,88.63,-40.29,88.78,-40.03,88.48,-31.77,88.46,-31.39,88.53,-168.67,87.96,-168.28,87.8,-167.67,87.77,-166.83,87.84,-166.21,87.73,-135.53,88.0,-135.27,87.87,-134.34,87.93,-134.27,88.26,-114.82,87.84,-113.98,88.07,-113.59,87.99,-59.23,88.28,-58.39,88.0,-57.6,88.18,-57.0,88.13,-42.18,87.88,-41.8,87.75,-40.74,87.74,-40.68,87.92,-31.9,87.79,-31.57,88.21,-168.63,87.53,-168.44,87.63,-167.52,87.38,-166.86,87.23,-136.68,87.16,-135.59,87.16,-135.05,87.47,-134.74,87.17,-134.04,87.41,-114.69,87.29,-114.09,87.33,-113.6,87.25,-59.06,87.53,-58.17,87.21,-57.68,87.59,-57.45,87.16,-32.35,87.53,-31.93,87.67,-169.46,86.69,-168.88,86.63,-167.97,87.0,-167.49,86.87,-167.18,86.88,-137.01,86.58,-136.25,87.08,-136.05,86.52,-135.17,86.74,-134.68,86.61,-115.37,86.75,-114.94,86.65,-114.36,87.0,-113.55,86.61,-59.12,86.91,-58.6,86.74,-57.65,87.01,-57.18,86.78,-32.82,86.78,-32.13,86.97,-169.13,86.43,-168.89,86.13,-168.25,86.47,-167.39,86.35,-167.05,85.97,-166.14,85.97,-137.65,86.06,-136.8,86.37,-136.14,86.42,-135.71,86.35,-135.36,86.4,-134.35,86.41,-115.17,86.39,-114.9,86.36,-113.93,86.43,-113.4,86.31,-58.75,86.06,-58.53,86.19,-57.99,86.25,-57.47,86.1,-33.15,86.33,-32.87,85.95,-169.61,85.7,-169.07,85.67,-168.26,85.58,-167.7,85.74,-166.84,85.72,-166.49,85.6,-138.33,85.47,-137.83,85.7,-137.04,85.74,-136.21,85.68,-135.84,85.62,-135.02,85.76,-134.42,85.35,-116.13,85.79,-115.24,85.7,-114.95,85.84,-114.14,85.36,-113.39,85.55,-59.03,85.33,-58.31,85.34,-57.69,85.49,-57.09,85.81,-56.74,85.84,-32.96,85.32,-32.54,85.79,-170.21,85.03,-169.46,85.17,-169.03,84.92,-166.84,85.24,-166.51,85.11,-138.78,84.94,-138.25,84.8,-137.66,85.11,-136.85,84.81,-136.19,85.19,-135.97,85.02,-134.94,84.93,-116.53,85.1,-115.73,85.18,-115.37,84.9,-114.63,84.82,-114.26,85.13,-58.13,84.97,-57.92,85.2,-57.03,84.8,-56.56,85.06,-33.71,84.73,-33.16,84.84,-32.39,84.86,-170.61,84.58,-169.89,84.21,-169.14,84.59,-169.02,84.32,-168.02,84.64,-167.54,84.53,-166.72,84.48,-166.63,84.24,-139.51,84.45,-139.01,84.49,-138.41,84.54,-137.56,84.51,-136.91,84.18,-136.36,84.66,-135.54,84.57,-117.89,84.39,-117.13,84.49,-116.63,84.33,-116.02,84.52,-115.45,84.46,-58.52,84.34,-57.79,84.45,-57.08,84.22,-56.52,84.49,-33.56,84.62,-33.03,84.44,-170.66,83.61,-169.91,83.53,-169.19,84.01,-168.8,83.65,-168.43,83.78,-167.32,83.95,-167.21,83.92,-140.09,83.92,-139.44,83.61,-138.79,83.75,-138.42,84.04,-137.35,83.89,-136.75,83.89,-136.32,83.71,-119.83,84.04,-119.03,84.01,-118.51,83.97,-117.9,83.82,-117.31,83.89,-58.41,83.7,-58.06,83.52,-57.24,83.56,-56.88,84.05,-34.02,83.57,-33.25,83.61,-171.69,83.43,-171.28,83.29,-170.63,83.06,-170.23,82.96,-169.41,83.28,-168.69,83.33,-168.08,83.25,-167.61,83.37,-140.77,83.0,-139.96,83.24,-139.25,82.97,-138.99,82.92,-138.47,83.14,-119.13,83.34,-118.4,83.14,-58.44,83.08,-57.55,83.39,-57.35,83.14,-34.45,83.3,-33.8,83.09,-171.57,82.35,-171.02,82.69,-170.39,82.48,-170.18,82.35,-169.54,82.5,-168.69,82.37,-140.51,82.33,-140.25,82.86,-139.57,82.56,-138.84,82.83,-138.37,82.56,-58.45,82.45,-57.82,82.39,-57.06,82.6,-34.48,82.76,-33.92,82.68,-171.88,82.18,-171.22,82.22,-170.39,81.97,-170.23,82.1,-169.54,82.19,-140.61,82.18,-140.2,81.89,-139.44,81.9,-138.82,82.0,-58.51,82.04,-57.81,82.09,-57.02,82.14,-56.76,82.09,-34.84,81.81,-34.36,82.08,-171.72,81.22,-171.34,81.31,-170.48,81.46,-170.2,81.34,-169.56,81.47,-141.18,81.14,-140.8,81.64,-139.98,81.15,-139.65,81.32,-58.66,81.37,-58.01,81.31,-57.28,81.31,-56.74,81.64,-35.18,81.53,-34.59,81.57,-171.78,80.83,-171.02,80.8,-170.58,80.68,-169.8,80.75,-141.46,80.82,-140.86,80.74,-140.24,80.78,-58.6,80.6,-58.03,80.71,-57.09,80.93,-56.55,80.9,-35.73,80.93,-35.27,80.7,-172.64,80.37,-172.03,80.03,-171.18,80.22,-170.55,80.03,-169.93,80.19,-141.9,80.19,-140.93,80.16,-140.61,79.98,-140.25,80.44,-58.24,79.95,-58.05,80.47,-57.47,80.16,-56.8,80.17,-35.51,80.47,-34.79,80.34,-172.37,79.68,-171.89,79.65,-171.48,79.64,-170.73,79.68,-142.59,79.69,-141.69,79.33,-141.37,79.39,-140.54,79.82,-140.27,79.38,-58.55,79.82,-57.71,79.48,-56.98,79.6,-56.71,79.7,-35.77,79.52,-34.75,79.83,-173.06,79.08,-172.64,78.95,-171.53,79.13,-171.07,78.78,-143.13,78.77,-142.26,78.92,-141.97,79.12,-141.42,78.78,-140.43,79.23,-139.98,79.16,-111.65,78.96,-110.95,78.87,-110.82,79.07,-58.36,78.77,-57.87,79.17,-57.32,79.14,-36.39,79.09,-35.74,78.99,-172.78,78.15,-172.59,78.36,-171.7,78.59,-171.18,78.57,-143.08,78.5,-142.22,78.55,-141.78,78.35,-141.3,78.16,-140.69,78.5,-113.49,78.41,-112.87,78.59,-112.6,78.27,-111.86,78.2,-111.35,78.55,-110.4,78.48,-110.22,78.56,-58.25,78.53,-57.77,78.21,-57.14,78.26,-35.93,78.51,-35.39,78.37,-173.77,78.01,-173.1,78.0,-172.25,77.77,-172.06,77.59,-171.15,77.83,-143.2,77.82,-142.17,77.75,-141.82,77.74,-141.17,77.73,-115.57,78.0,-113.27,77.61,-112.68,77.94,-111.75,77.8,-110.98,77.96,-110.82,77.99,-110.0,77.92,-109.42,77.69,-59.1,77.71,-58.67,77.77,-57.57,77.56,-57.16,77.53,-36.95,77.91,-36.23,77.8,-173.42,77.23,-173.25,77.09,-172.56,76.99,-171.96,77.31,-143.2,77.31,-142.34,77.33,-142.05,77.15,-141.07,77.42,-117.24,77.44,-116.87,77.27,-116.12,76.99,-115.67,77.12,-110.47,77.25,-110.0,77.34,-109.54,77.45,-108.57,77.46,-59.2,77.07,-58.42,77.19,-57.92,77.39,-57.03,77.41,-36.91,77.06,-36.31,76.95,-173.78,76.58,-172.98,76.6,-172.25,76.85,-171.77,76.44,-143.25,76.57,-142.43,76.65,-141.78,76.53,-141.09,76.38,-119.51,76.32,-118.91,76.73,-118.6,76.84,-117.93,76.81,-117.1,76.49,-116.54,76.67,-116.02,76.73,-109.77,76.87,-109.5,76.56,-108.98,76.4,-108.21,76.67,-107.84,76.72,-58.95,76.72,-58.65,76.56,-57.91,76.41,-57.09,76.48,-37.18,76.43,-36.9,76.56,-174.34,76.17,-173.76,76.22,-173.15,76.15,-172.3,76.14,-121.05,76.04,-120.37,75.89,-119.76,75.97,-119.18,76.01,-109.79,76.11,-109.38,76.03,-109.04,76.27,-108.01,76.09,-107.5,76.05,-106.81,76.17,-59.01,75.97,-58.24,76.26,-57.88,76.01,-57.15,76.2,-56.58,75.89,-37.27,76.15,-36.83,76.11,-174.26,75.48,-173.35,75.67,-172.75,75.66,-172.64,75.56,-109.52,75.2,-108.61,75.16,-108.26,75.67,-107.53,75.18,-107.22,75.22,-59.28,75.27,-58.4,75.17,-57.59,75.65,-57.2,75.54,-56.63,75.64,-38.08,75.45,-37.68,75.41,-174.58,75.05,-173.95,74.81,-173.76,74.54,-173.01,74.84,-172.47,74.59,-125.21,74.96,-124.52,75.05,-123.61,74.81,-123.14,74.58,-108.8,74.93,-108.18,74.8,-107.71,74.95,-107.08,74.67,-59.79,74.52,-59.15,74.93,-58.61,74.86,-57.87,74.7,-56.98,74.94,-56.43,74.91,-38.05,75.01,-37.18,74.87,-174.69,74.47,-174.09,74.35,-173.63,74.1,-173.18,74.18,-172.21,74.39,-125.02,74.38,-124.6,74.21,-123.82,74.12,-108.0,74.08,-107.69,74.21,-59.5,74.01,-58.9,74.2,-58.61,73.99,-57.92,74.25,-56.98,74.36,-38.37,74.35,-38.23,74.19,-175.23,73.65,-174.61,73.66,-174.02,73.82,-173.72,73.81,-172.87,73.62,-124.31,73.75,-123.67,73.32,-108.44,73.7,-107.39,73.4,-59.39,73.75,-58.96,73.83,-58.44,73.56,-57.94,73.64,-57.27,73.83,-38.84,73.44,-38.28,73.33,-175.18,72.73,-174.64,73.28,-174.42,73.1,-173.78,73.25,-124.17,72.77,-123.65,73.14,-108.0,72.82,-107.7,73.21,-59.8,73.05,-58.81,73.24,-58.44,73.08,-57.58,73.19,-57.11,73.1,-39.12,72.82,-38.42,72.81,-38.12,73.13,-176.21,72.54,-175.61,72.24,-175.05,72.57,-174.04,72.25,-173.33,72.47,-109.05,72.23,-108.32,72.25,-59.87,72.66,-58.95,72.3,-58.37,72.38,-57.75,72.61,-57.44,72.48,-39.17,72.54,-38.78,72.43,-176.05,71.93,-175.16,71.55,-175.05,71.81,-174.35,71.89,-109.06,72.04,-108.46,72.01,-58.92,72.04,-57.58,71.63,-57.33,71.69,-56.35,72.01,-39.17,71.82,-38.71,71.92,-175.63,71.12,-174.97,71.24,-173.96,71.28,-108.9,70.96,-108.15,71.16,-57.96,71.12,-57.27,71.18,-56.66,71.43,-55.79,71.09,-39.54,71.31,-39.32,71.4,-174.91,70.7,-174.38,70.73,-139.52,70.4,-109.43,70.42,-109.05,70.77,-56.35,70.85,-56.24,70.59,-55.52,70.77,-54.74,70.54,-40.57,70.58,-39.83,70.41,-39.44,70.75,-140.56,70.26,-139.81,69.74,-139.5,69.85,-138.94,69.75,-138.36,70.28,-109.64,70.02,-109.06,69.73,-55.33,69.96,-54.73,70.05,-53.98,69.88,-53.64,70.12,-43.6,70.1,-42.88,70.23,-41.96,70.14,-41.58,70.24,-40.97,69.92,-40.64,69.73,-39.99,70.13,-140.47,69.49,-139.79,69.55,-139.5,69.29,-138.6,69.19,-138.32,69.38,-137.65,69.3,-110.15,69.21,-109.28,69.58,-54.3,69.49,-53.36,69.42,-52.93,69.16,-52.46,69.15,-45.32,69.67,-44.82,69.29,-44.07,69.21,-43.38,69.3,-42.88,69.35,-42.09,69.47,-41.61,69.21,-40.76,69.48,-170.84,68.61,-170.03,68.54,-169.25,68.87,-139.8,68.77,-139.28,68.58,-138.76,68.55,-138.26,68.87,-137.52,68.85,-109.88,68.78,-109.26,68.62,-52.96,68.57,-52.24,68.6,-52.07,69.07,-51.12,68.89,-45.59,68.86,-45.06,68.94,-44.53,68.58,-43.8,68.87,-173.01,68.18,-172.49,68.21,-171.54,67.99,-171.3,68.1,-170.35,68.28,-169.8,68.03,-169.18,68.43,-139.16,67.93,-138.94,68.13,-138.43,68.14,-137.48,68.06,-136.8,68.32,-51.42,68.02,-50.87,68.35,-50.15,68.05,-49.43,68.01,-46.31,68.01,-45.64,67.99,-45.33,68.28,-172.33,67.55,-171.64,67.43,-171.31,67.81,-170.46,67.5,-138.92,67.85,-138.47,67.74,-137.73,67.76,-137.25,67.78,-136.48,67.83,-128.16,67.63,-50.41,67.39,-50.05,67.81,-49.53,67.5,-48.85,67.56,-48.07,67.51,-47.4,67.83,-47.11,67.86,-46.39,67.54,-138.34,67.25,-137.62,67.19,-137.17,67.07,-136.15,67.08,-135.68,67.07,-135.25,67.2,-134.18,66.85,-129.84,67.12,-128.93,66.79,-128.73,67.04,-127.96,67.19,-127.44,67.12,-61.83,67.23,-48.52,67.15,-48.29,67.24,-47.37,66.82,-47.24,66.98,-137.66,66.34,-137.09,66.14,-136.56,66.22,-135.93,66.32,-135.24,66.39,-134.59,66.33,-134.24,66.65,-133.14,66.54,-132.88,66.55,-132.12,66.13,-131.65,66.5,-131.08,66.66,-130.63,66.65,-129.9,66.13,-129.4,66.37,-128.76,66.66,-127.81,66.61,-127.6,66.22,-62.74,66.57,-61.75,66.57,-61.21,66.51,-47.56,66.51,-137.09,65.56,-136.17,65.98,-135.07,66.0,-134.71,66.04,-133.92,65.67,-133.26,65.65,-132.86,65.98,-132.48,65.83,-131.36,65.83,-130.94,65.57,-130.2,65.67,-129.75,65.95,-129.06,65.85,-128.48,65.95,-127.75,65.99,-127.24,65.58,-126.99,65.6,-63.12,65.74,-62.74,65.9,-62.15,65.83,-61.32,65.67,-60.68,65.89,-60.29,65.65,-59.33,65.96,-59.05,65.93,-135.53,65.47,-134.98,65.05,-134.69,65.1,-134.07,65.12,-133.44,64.97,-132.82,65.03,-132.16,65.27,-131.34,65.37,-130.77,64.93,-130.2,65.14,-129.73,64.96,-129.24,65.02,-128.45,65.0,-128.03,65.11,-127.63,65.44,-127.02,65.07,-126.28,64.97,-125.84,65.38,-124.81,65.25,-63.96,65.04,-63.35,64.93,-62.73,65.0,-62.01,64.96,-61.51,64.96,-60.91,65.23,-60.13,65.17,-59.5,65.09,-59.13,65.48,-58.27,65.14,-57.76,65.2,-158.96,64.71,-158.37,64.79,-135.09,64.35,-134.79,64.45,-134.13,64.85,-133.44,64.49,-132.92,64.35,-132.48,64.73,-131.69,64.67,-131.11,64.87,-130.56,64.73,-127.9,64.67,-127.28,64.63,-126.89,64.79,-126.35,64.38,-125.63,64.7,-125.16,64.39,-63.69,64.49,-63.03,64.74,-62.47,64.84,-61.91,64.7,-61.31,64.75,-58.48,64.5,-57.55,64.69,-57.39,64.81,-56.5,64.38,-160.67,64.09,-159.99,63.75,-159.41,64.24,-158.45,63.72,-133.85,64.22,-133.45,63.99,-132.58,63.86,-132.45,64.03,-131.44,63.98,-127.31,63.74,-126.53,63.81,-126.16,64.11,-125.79,64.19,-124.92,63.85,-64.2,63.77,-63.92,64.09,-63.37,63.98,-62.35,63.86,-62.04,64.19,-57.01,63.78,-56.45,64.12,-56.06,63.95,-55.17,64.14,-160.44,63.65,-160.08,63.54,-159.03,63.3,-158.61,63.45,-126.33,63.25,-125.61,63.64,-124.93,63.12,-124.64,63.12,-65.22,63.51,-64.13,63.14,-63.98,63.28,-63.14,63.46,-62.44,63.32,-55.55,63.41,-54.68,63.33,-54.18,63.27,-159.4,63.06,-158.86,62.73,-158.04,62.61,-125.94,63.02,-125.67,62.85,-124.97,62.57,-124.34,62.91,-123.71,62.9,-65.57,63.02,-64.96,62.81,-64.32,62.76,-63.76,62.67,-63.41,62.66,-62.53,62.69,-54.26,63.03,-53.36,62.62,-52.73,62.82,-52.18,62.59,-157.97,61.98,-125.42,62.42,-125.21,62.25,-124.38,62.11,-123.76,61.99,-123.03,62.42,-122.69,61.98,-121.86,62.47,-65.53,62.41,-65.0,61.92,-64.64,62.02,-63.81,61.93,-63.0,62.44,-52.92,62.0,-52.52,62.09,-51.94,62.37,-51.29,62.32,-124.74,61.75,-124.44,61.61,-123.69,61.34,-123.14,61.4,-122.81,61.51,-122.18,61.39,-66.15,61.8,-65.4,61.59,-65.01,61.83,-64.17,61.59,-63.6,61.84,-52.3,61.67,-51.78,61.53,-51.02,61.36,-50.79,61.4,-50.21,61.87,-123.91,61.12,-123.05,60.97,-122.66,60.84,-121.76,60.92,-121.31,60.8,-66.92,60.72,-66.38,61.25,-65.42,61.18,-65.09,60.99,-64.62,61.04,-51.28,61.23,-50.54,61.03,-50.19,60.84,-123.25,60.67,-122.39,60.45,-122.23,60.52,-121.54,60.66,-120.89,60.59,-67.56,60.3,-66.99,60.67,-66.38,60.51,-65.79,60.35,-64.79,60.21,-64.42,60.24,-50.44,60.32,-49.83,60.47,-122.46,59.79,-121.87,59.67,-121.64,59.61,-121.06,59.84,-120.15,59.62,-68.25,59.7,-67.49,60.06,-66.89,59.72,-66.43,59.6,-65.86,59.95,-50.7,60.04,-49.76,59.54,-122.37,59.37,-121.81,59.29,-121.52,59.09,-121.03,59.48,-119.96,59.28,-119.43,59.24,-119.23,59.21,-118.58,59.43,-69.47,59.26,-68.74,59.29,-67.74,59.02,-67.28,59.34,-66.66,59.09,-66.18,59.35,-54.96,59.25,-54.33,58.98,-53.62,59.1,-50.38,59.13,-50.19,59.3,-121.76,58.85,-121.56,58.53,-120.6,58.42,-120.07,58.49,-119.67,58.85,-118.92,58.84,-118.23,58.81,-118.07,58.32,-69.99,58.55,-69.45,58.33,-68.87,58.49,-67.81,58.71,-67.68,58.86,-67.05,58.46,-55.38,58.38,-54.73,58.55,-53.77,58.75,-50.33,58.35,-50.03,58.43,-49.28,58.72,-121.57,57.86,-120.54,57.73,-120.28,58.24,-119.7,58.24,-118.73,58.11,-118.21,58.14,-117.54,58.01,-117.01,57.94,-116.45,58.24,-70.63,58.08,-69.59,57.77,-69.08,57.94,-68.85,57.76,-67.91,57.94,-67.21,58.15,-55.93,57.9,-55.26,58.23,-49.87,57.77,-49.33,58.18,-120.57,57.62,-120.35,57.2,-119.55,57.49,-118.83,57.32,-118.61,57.55,-117.63,57.23,-117.44,57.39,-116.48,57.5,-116.24,57.45,-115.16,57.27,-71.76,57.21,-70.91,57.52,-70.53,57.58,-69.85,57.48,-69.32,57.19,-68.45,57.4,-67.74,57.3,-55.75,57.22,-55.32,57.29,-49.85,57.26,-49.19,57.49,-144.88,56.94,-143.96,56.57,-119.03,56.86,-118.61,56.53,-117.7,56.54,-117.13,56.79,-116.46,56.58,-115.81,56.89,-115.4,56.55,-72.2,56.63,-71.59,56.61,-71.24,57.08,-70.63,56.84,-69.87,56.54,-68.92,57.0,-55.21,56.79,-54.61,56.87,-54.05,57.08,-53.62,56.89,-53.14,56.91,-144.25,56.2,-143.59,56.07,-142.82,55.94,-117.71,56.34,-117.16,56.23,-116.75,56.29,-116.15,56.18,-115.64,56.18,-73.45,56.48,-72.93,55.94,-72.16,56.44,-71.56,56.09,-71.2,56.25,-70.56,56.18,-69.62,56.35,-55.0,56.4,-142.94,55.84,-142.39,55.43,-141.65,55.5,-141.47,55.64,-116.74,55.59,-116.19,55.8,-73.75,55.39,-73.63,55.42,-73.04,55.69,-71.92,55.35,-71.62,55.49,-71.07,55.4,-48.9,55.76,-142.0,54.93,-141.17,54.77,-140.8,54.83,-139.75,54.86,-74.22,55.19,-73.63,55.09,-72.65,55.2,-72.23,55.26,-71.5,55.22,-48.64,54.94,-48.37,54.89,-140.68,54.39,-139.97,54.53,-139.45,54.24,-73.8,54.2,-73.36,54.19,-73.0,54.13,-72.45,54.18,-48.64,54.46,-48.04,54.14,-47.79,54.32,-116.28,53.71,-115.65,53.71,-115.06,53.85,-73.19,53.91,-72.54,53.82,-48.38,53.56,-47.79,53.75,-115.75,52.95,-115.37,53.36,-114.8,53.32,-81.9,53.3,-81.37,53.46,-80.46,53.47,-73.36,53.27,-72.72,53.15,-48.21,53.04,-47.56,52.98,-115.95,52.39,-115.2,52.48,-114.9,52.61,-84.44,52.47,-83.52,52.42,-83.23,52.81,-82.32,52.47,-82.04,52.86,-81.3,52.69,-80.85,52.83,-80.17,52.87,-73.6,52.87,-72.87,52.46,-48.11,52.54,-47.62,52.78,-116.25,52.18,-115.15,51.82,-114.76,51.94,-84.06,51.82,-83.74,51.83,-82.92,52.12,-82.52,52.18,-81.77,51.74,-81.04,52.19,-80.81,52.12,-80.19,52.2,-72.67,52.1,-72.16,52.1,-47.93,51.95,-47.8,51.84,-115.52,51.43,-84.32,51.41,-83.71,51.5,-83.19,51.14,-82.56,51.52,-81.85,51.61,-81.35,51.45,-80.55,51.38,-80.07,51.3,-79.26,51.53,-72.95,51.33,-72.25,51.22,-49.07,51.38,-48.28,51.56,-83.99,50.96,-83.44,50.6,-82.74,51.01,-80.79,51.03,-80.1,50.57,-79.32,50.99,-72.42,50.66,-71.53,51.08,-49.95,50.97,-49.52,51.02,-48.52,50.82,-48.13,50.97,-84.27,50.12,-79.86,49.97,-79.54,50.35,-78.85,50.31,-72.02,50.27,-71.67,50.2,-50.56,50.28,-50.28,50.07,-49.62,50.0,-48.94,50.34,-79.38,49.37,-78.87,49.61,-71.65,49.82,-71.12,49.37,-50.35,49.74,-49.76,49.87,-49.28,49.87,-48.84,49.65,-79.44,48.75,-78.88,49.27,-78.42,48.86,-71.81,49.25,-71.17,48.73,-50.63,49.2,-49.91,49.07,-49.37,48.72,-48.69,48.98,-85.12,48.4,-84.83,48.2,-78.54,48.28,-78.28,48.45,-71.28,48.55,-50.44,48.41,-49.8,48.3,-49.36,48.23,-85.4,47.71,-84.81,47.88,-78.65,48.04,-77.93,47.54,-50.41,47.82,-50.03,47.85,-49.42,47.96,-85.83,46.99,-85.4,47.0,-84.92,47.0,-77.93,47.1,-77.34,47.07,-70.29,47.22,-70.05,47.41,-50.42,47.38,-49.9,47.39,-121.86,46.34,-121.33,46.86,-85.87,46.61,-85.2,46.8,-78.32,46.37,-77.41,46.37,-70.39,46.5,-69.56,46.51,-50.83,46.79,-50.28,46.82,-121.66,46.06,-120.73,45.8,-120.25,46.19,-77.37,45.77,-76.73,46.27,-69.75,45.93,-69.18,46.17,-50.36,45.98,-121.06,45.49,-120.07,45.57,-119.45,45.56,-119.04,45.52,-118.61,45.19,-117.89,45.26,-116.98,45.52,-113.88,45.39,-113.15,45.19,-77.79,45.28,-77.27,45.53,-69.97,45.2,-69.14,45.31,-121.03,44.91,-119.98,44.74,-119.46,44.8,-119.17,44.57,-118.53,44.98,-117.72,45.03,-117.05,44.68,-116.67,44.79,-116.01,45.04,-115.64,44.88,-115.08,44.98,-114.28,44.73,-113.59,44.98,-112.85,44.64,-112.31,44.69,-111.94,44.61,-77.55,44.98,-76.9,44.73,-76.36,44.82,-69.05,44.67,-121.95,44.44,-121.55,43.93,-120.85,44.13,-120.41,44.16,-119.54,44.05,-118.74,44.22,-118.5,44.39,-117.89,44.23,-116.94,44.19,-116.5,44.07,-116.27,44.35,-115.38,44.45,-115.0,44.06,-114.1,44.4,-113.81,44.01,-113.02,44.3,-112.28,44.11,-111.52,44.42,-76.85,44.22,-76.54,44.2,-121.67,43.81,-121.02,43.49,-120.08,43.74,-119.71,43.45,-119.06,43.68,-118.15,43.58,-117.78,43.54,-117.46,43.66,-116.44,43.52,-115.78,43.71,-115.41,43.75,-114.98,43.83,-114.37,43.79,-113.63,43.65,-112.85,43.44,-112.38,43.51,-111.82,43.71,-77.0,43.53,-76.15,43.42,-76.04,43.52,-120.43,42.93,-119.4,42.89,-119.21,43.04,-118.57,42.91,-117.68,42.87,-117.28,42.95,-116.76,42.76,-115.75,43.26,-115.36,42.88,-114.95,43.26,-114.48,42.88,-113.87,43.06,-112.83,43.25,-112.28,43.04,-76.46,43.01,-75.88,42.8,-116.5,42.46,-116.21,42.4,-115.12,42.18,-115.04,42.48,-114.22,42.45,-113.82,42.58,-76.38,42.28,-75.68,42.3,-75.1,42.68,-75.96,41.89,-75.34,41.86,-75.86,41.29,-75.47,41.0,-74.94,40.54,-74.73,40.63,-74.97,39.94,-74.49,39.89,-101.33,37.51,-101.22,37.6,-100.16,37.81,-100.05,37.85,-99.44,37.79,-98.45,37.54,-66.07,37.57,-65.68,37.44,-65.18,37.68,-64.45,37.5,-101.45,36.96,-100.94,37.12,-100.35,36.81,-99.83,36.86,-99.2,36.99,-66.14,37.2,-65.76,37.18,-64.98,36.91,-64.28,37.16,-100.49,36.6,-99.71,36.44,-99.33,36.55,-98.35,36.41,-65.32,36.5,-65.16,36.28,-64.17,36.59,-63.6,36.35,-98.97,35.55,-98.64,35.55,-98.18,35.83,-97.43,35.94,-96.81,35.66,-96.42,35.81,-65.59,35.97,-64.92,35.94,-64.36,35.76,-63.66,35.56,-62.96,35.8,-55.53,35.94,-54.64,35.65,-99.04,35.01,-98.56,34.98,-97.91,35.13,-97.21,35.11,-96.65,34.96,-96.26,35.06,-95.71,35.21,-64.79,34.93,-64.15,35.06,-63.6,34.98,-55.94,35.34,-55.67,35.05,-100.25,34.47,-99.76,34.51,-99.08,34.58,-98.51,34.75,-97.98,34.53,-97.36,34.74,-97.01,34.51,-96.42,34.44,-95.78,34.45,-95.08,34.38,-94.55,34.79,-93.7,34.45,-93.28,34.62,-64.91,34.71,-64.46,34.56,-56.11,34.8,-55.17,34.81,-99.53,33.81,-99.23,33.8,-98.84,33.96,-98.08,34.11,-97.18,34.26,-96.6,34.24,-96.1,34.12,-95.58,33.76,-94.83,34.22,-94.51,34.01,-93.68,34.28,-93.0,33.81,-92.34,34.17,-92.16,33.81,-91.39,34.14,-64.67,34.16,-56.5,33.87,-56.08,33.77,-98.59,33.39,-98.06,33.45,-97.48,33.22,-96.83,33.55,-96.24,33.16,-95.52,33.62,-95.05,33.42,-94.67,33.14,-93.57,33.62,-93.17,33.5,-92.76,33.53,-92.25,33.29,-91.47,33.29,-90.62,33.36,-64.49,33.6,-63.72,33.3,-56.44,33.6,-56.25,33.19,-96.74,33.03,-96.08,33.05,-95.53,32.77,-94.88,33.03,-94.17,32.55,-93.53,32.65,-93.31,32.53,-92.54,32.68,-91.91,32.96,-91.2,32.72,-90.96,32.87,-90.4,32.84,-64.13,32.87,-63.86,32.63,-56.83,33.01,-55.86,33.01,-95.54,32.02,-94.96,32.44,-94.56,32.18,-93.55,32.11,-93.09,32.15,-92.7,32.14,-92.27,32.25,-91.23,32.37,-90.72,32.08,-90.39,32.0,-89.74,31.94,-89.09,32.14,-63.55,32.02,-63.21,32.37,-57.14,32.15,-56.84,32.27,-92.96,31.59,-92.78,31.52,-92.03,31.37,-91.41,31.87,-90.99,31.78,-89.95,31.68,-89.68,31.33,-89.16,31.53,-87.55,31.37,-87.39,31.62,-86.74,31.49,-63.94,31.78,-63.33,31.81,-57.08,31.72,-56.66,31.73,-192.27,31.11,-191.68,30.88,-191.18,30.9,-190.49,31.23,-92.21,30.78,-91.66,31.13,-90.6,31.24,-90.36,31.13,-89.41,31.22,-88.75,31.21,-88.36,30.85,-87.77,31.0,-87.23,31.14,-86.32,31.05,-85.92,30.95,-62.94,31.14,-62.79,30.78,-57.79,30.92,-57.13,30.84,-190.81,30.29,-190.68,30.21,-190.06,30.2,-189.48,30.25,-91.32,30.67,-90.66,30.36,-90.41,30.19,-89.55,30.42,-88.75,30.57,-88.58,30.18,-87.99,30.22,-87.36,30.22,-86.65,30.33,-85.94,30.46,-85.39,30.32,-63.4,30.17,-62.42,30.56,-57.95,30.46,-57.05,30.39,-189.9,29.65,-189.37,29.68,-188.46,30.02,-187.96,29.75,-89.34,29.91,-89.02,29.56,-88.61,29.58,-87.88,29.89,-86.92,29.86,-86.74,29.96,-85.89,29.72,-85.55,29.8,-84.92,29.61,-62.68,29.74,-61.77,29.95,-58.15,29.81,-57.72,29.93,-188.49,29.07,-187.95,29.0,-187.42,29.47,-186.57,29.16,-87.74,29.14,-87.46,29.32,-85.03,29.12,-84.0,29.11,-83.42,29.29,-62.86,29.25,-62.19,29.31,-61.55,29.38,-58.29,29.15,-57.62,28.93,-187.55,28.35,-186.65,28.56,-185.94,28.59,-185.86,28.81,-83.7,28.49,-82.96,28.5,-62.27,28.74,-61.37,28.51,-60.84,28.76,-60.31,28.45,-59.48,28.74,-58.75,28.86,-58.55,28.63,-185.43,27.96,-184.9,27.75,-184.47,28.18,-183.85,27.96,-62.2,28.26,-61.27,27.73,-60.56,28.07,-60.23,27.82,-59.33,28.08,-58.75,27.89,-184.6,27.43,-184.08,27.45,-183.19,27.23,-182.69,27.32,-61.31,27.39,-60.74,27.42,-60.14,27.42,-182.97,27.02,-182.4,26.66,-182.27,26.68,-182.08,26.2,-181.39,26.07,-157.41,26.12,-156.96,26.44,-156.11,25.93,-155.84,25.97,-181.46,25.51,-157.53,25.49,-156.84,25.43,-156.32,25.69,-155.53,25.82,-179.93,24.94,-179.34,25.18,-157.28,25.17,-157.03,25.03,-156.22,24.97,-155.62,25.17,-154.9,25.13,-74.72,24.84,-73.9,24.87,-73.16,24.8,-72.96,24.73,-72.19,24.97,-71.72,25.06,-70.97,25.26,-70.28,25.08,-180.09,24.27,-179.53,24.64,-178.96,24.48,-157.28,24.28,-156.8,24.27,-156.4,24.22,-155.34,24.18,-73.83,24.45,-73.16,24.37,-72.96,24.38,-72.0,24.3,-71.41,24.66,-70.74,24.16,-70.4,24.16,-179.78,23.88,-179.19,23.7,-178.17,23.56,-157.04,23.65,-156.17,23.96,-72.58,23.78,-72.46,23.87,-71.5,23.6,-71.17,23.75,-70.63,23.57,-179.27,22.94,-178.36,23.06,-177.71,23.2,-71.63,23.36,-178.52,22.83,-177.93,22.51,-177.17,22.56,-177.78,21.75,-177.0,22.13,-177.17,21.14,-98.73,-5.71,-97.92,-5.69,-97.37,-5.73,-96.87,-5.84,-99.16,-6.11,-98.52,-6.3,-97.77,-6.28,-97.39,-6.12,-96.84,-6.08,-96.13,-6.4,-99.15,-6.63,-98.86,-7.01,-98.11,-6.91,-97.15,-7.05,-96.77,-7.03,-96.25,-7.05,-95.5,-6.57,-99.03,-7.21,-98.32,-7.15,-97.86,-7.21,-97.38,-7.33,-96.59,-7.27,-96.08,-7.65,-95.84,-7.52,-95.23,-7.56,-98.4,-7.8,-97.78,-7.97,-97.51,-8.26,-96.86,-7.84,-96.3,-8.23,-95.33,-7.97,-95.0,-8.05,-97.81,-8.33,-97.23,-8.86,-96.85,-8.57,-95.94,-8.55,-95.67,-8.8],"benches":[[-123.97,149.62,2.292],[-148.84,135.3,2.763],[-149.62,133.77,2.697],[-151.62,129.47,2.697],[-152.75,127.05,2.745],[-153.37,125.61,2.8],[-71.0,124.45,-0.46],[-108.82,124.52,-2.085],[-154.2,123.83,2.704],[-100.83,119.3,-1.624],[-92.33,118.38,-1.832],[-63.7,118.45,-3.02],[-106.7,113.26,3.075],[-113.96,110.91,1.34],[-59.5,111.31,-2.985],[-118.37,108.3,1.944],[-105.8,109.8,-2.775],[-161.62,106.34,2.094],[-61.69,103.13,2.783],[-129.43,102.57,-1.1],[-166.77,94.85,2.763],[-168.07,92.74,2.678],[-169.12,90.71,2.724],[-60.2,86.25,-3.013],[-172.81,83.13,2.966],[-59.7,83.4,-3.133],[-59.8,80.8,-3.142],[-118.2,77.91,1.832],[-60.32,75.24,2.865],[-176.69,72.96,2.844],[-167.87,68.71,-0.564],[-130.49,67.79,1.787],[-134.0,68.0,1.489],[-119.97,66.68,-2.232],[-64.87,65.38,2.553],[-161.5,63.81,3.079],[-111.39,63.54,-0.491],[-115.36,63.2,-2.114],[-121.23,62.82,0.854],[-68.32,61.02,2.35],[-118.36,60.35,1.166],[-70.72,59.34,2.189],[-72.99,57.73,2.159],[-114.21,48.61,0.271],[-86.74,47.78,2.772],[-111.6,45.82,1.046],[-91.46,40.73,2.153],[-67.1,38.9,-2.841],[-102.27,38.14,2.534],[-68.7,24.33,-0.633],[-130.27,-4.3,-1.601],[-92.55,-21.39,-1.955]],"manholes":[[-90.0,71.4],[-87.6,135.2],[-26.6,106.2],[-52.0,65.0],[-77.0,92.8],[-91.2,151.4],[-44.8,31.2],[-124.6,67.0],[-25.6,83.2],[-104.6,21.2],[-83.6,18.8],[-121.6,107.4],[-112.6,120.2],[-92.8,117.6]],"grates":[[-116.64,7.71,-2.053],[-104.01,-12.02,-2.478],[-83.91,-5.01,2.159],[-116.15,8.3,-2.271],[-191.66,37.77,-2.052],[-136.77,-0.93,-0.417],[-143.57,22.84,2.405],[-101.89,37.01,-1.02],[-75.61,25.24,-0.692],[-80.54,52.51,2.44],[-101.94,37.62,-1.63],[-64.05,65.35,-2.232],[-67.85,41.4,-1.194],[-52.35,41.63,1.209],[-160.88,63.6,-0.972],[-121.99,45.53,-0.785],[-123.59,63.55,2.229],[-160.65,64.52,-2.078],[-125.26,73.74,-1.151],[-111.92,64.7,1.067],[-110.65,79.46,2.944],[-125.22,74.98,-1.868],[-29.91,97.22,2.737],[-57.66,89.79,-2.923],[-54.52,68.97,-0.448],[-135.07,101.1,2.696],[-171.65,83.85,-2.116],[-151.52,73.23,0.315],[-134.28,100.65,2.627],[-114.75,110.34,3.123],[-127.37,93.25,-1.801],[-114.91,84.21,0.763],[-113.78,110.16,2.923],[-106.14,113.23,-1.613],[-99.84,99.85,-0.15],[-90.83,112.02,1.633],[-105.82,113.99,-2.021],[-63.23,118.93,-1.311],[-63.77,97.21,-1.138],[-38.27,112.55,2.417],[-132.05,146.97,-2.832],[-148.3,117.16,-1.028],[-121.15,115.71,1.618],[-130.99,147.08,-3.076],[-122.32,145.29,-1.151],[-96.88,119.94,-0.156],[-85.56,131.78,2.544]]};
const SP_POS={column:[-87.3,81.4],colRot:-22.7*Math.PI/180,fountains:[[-74.32,109.39],[-99.52,53.28]],fountainR:6.95};
// Pavyon verisi (oynanış bağlar): zemin yüksekliği pavilionFloorH(x,y), engel pavilionBlocked(x,y,r)
const PAVILION={x:-154.3,y:111.5,rot:-25*Math.PI/180,Ab:3.9,Rc:3.86,floor:0,entr:[0,4],stairW:2.0,tread:0.32,steps:{}};
function pavilionFloorH(x,y){const P=PAVILION,dx=x-P.x,dy=y-P.y;if(dx*dx+dy*dy>64)return hAt(x,y);
 let d=-1e9;for(let k=0;k<8;k++){const a=P.rot+k*Math.PI/4;d=Math.max(d,dx*Math.cos(a)+dy*Math.sin(a));}
 if(d<=P.Ab)return P.floor;
 for(const e of P.entr){const a=P.rot+e*Math.PI/4,s=dx*Math.cos(a)+dy*Math.sin(a),t=-dx*Math.sin(a)+dy*Math.cos(a),st=P.steps[e];
  if(st&&s>P.Ab&&Math.abs(t)<P.stairW/2&&s<P.Ab+st.n*P.tread){const j=Math.ceil((s-P.Ab)/P.tread);return Math.max(P.floor-j*st.rise,hAt(x,y));}}
 return hAt(x,y);}
function pavilionBlocked(x,y,r=0.3){const P=PAVILION,dx=x-P.x,dy=y-P.y;if(dx*dx+dy*dy>49)return false;
 for(const e of P.entr){const a=P.rot+e*Math.PI/4,s=dx*Math.cos(a)+dy*Math.sin(a),t=-dx*Math.sin(a)+dy*Math.cos(a),st=P.steps[e];
  if(st&&s>P.Ab-0.7&&s<P.Ab+st.n*P.tread+0.05){if(Math.abs(t)<P.stairW/2-r*0.5)return false;if(Math.abs(t)<P.stairW/2+0.3+r)return true;}}
 let d=-1e9;for(let k=0;k<8;k++){const a=P.rot+k*Math.PI/4;d=Math.max(d,dx*Math.cos(a)+dy*Math.sin(a));}
 if(d<P.Ab-0.2-r){for(let k=0;k<8;k++){const a=P.rot+(k-0.5)*Math.PI/4;if(Math.hypot(dx-P.Rc*Math.cos(a),dy-P.Rc*Math.sin(a))<0.12+r)return true;}return false;}
 return d<P.Ab+0.05+r;}
// Diğer engeller (oynanış isterse): daireler [x,y,r]
// (SP_COLLIDERS dosya başında tanımlı)
// Lamba noktaları (gece aydınlatması için, motor kullanır): {x,y,h (ışık kaynağının mutlak yüksekliği),type:'globe'|...}
// (STREET_LIGHTS dosya başında tanımlı — Charlottenplatz/Planie blokları da yazıyor)
function spDetailBlocked(x,y,r=0.3){if(pavilionBlocked(x,y,r))return true;for(const c of SP_COLLIDERS)if(Math.abs(x-c[0])<c[2]+r&&Math.abs(y-c[1])<c[2]+r&&Math.hypot(x-c[0],y-c[1])<c[2]+r)return true;return false;}
const SP_WATER={mats:[],t:0};
{
 const T0=performance.now();
 const TAU=Math.PI*2,PI=Math.PI,clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,sst=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
 const fr=v=>v-Math.floor(v),h3=(x,y,z)=>fr(Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453);
 const vn3=(x,y,z)=>{const xi=Math.floor(x),yi=Math.floor(y),zi=Math.floor(z),fx=x-xi,fy=y-yi,fz=z-zi,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy),w=fz*fz*(3-2*fz);
  const L=(a,b,t)=>a+(b-a)*t,c=(i,j,k)=>h3(xi+i,yi+j,zi+k);
  return L(L(L(c(0,0,0),c(1,0,0),u),L(c(0,1,0),c(1,1,0),u),v),L(L(c(0,0,1),c(1,0,1),u),L(c(0,1,1),c(1,1,1),u),v),w);};
 const jit=i=>fr(Math.sin(i*12.9898+4.1)*43758.5453);
 const STATS={};
 /* ---------- birleştirici ---------- */
 const TC=new THREE.Color(),TC2=new THREE.Color();
 function Acc(name){this.name=name;this.p=[];this.n=[];this.c=[];this.u=[];}
 Acc.prototype.add=function(g,m,col){if(g.index)g=g.toNonIndexed();else g=g.clone();if(m)g.applyMatrix4(m);if(!g.attributes.normal)g.computeVertexNormals();
  const pa=g.attributes.position.array,na=g.attributes.normal.array,ua=g.attributes.uv?g.attributes.uv.array:null,fn=typeof col==='function';
  if(!fn)TC2.set(col);
  for(let i=0,n=pa.length/3;i<n;i++){const x=pa[i*3],y=pa[i*3+1],z=pa[i*3+2];this.p.push(x,y,z);this.n.push(na[i*3],na[i*3+1],na[i*3+2]);
   const cc=fn?col(x,y,z,na[i*3],na[i*3+1],na[i*3+2]):TC2;this.c.push(cc.r,cc.g,cc.b);this.u.push(ua?ua[i*2]:0,ua?ua[i*2+1]:0);}
  g.dispose();return this;};
 Acc.prototype.tri=function(a,b,c,col,uv){const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
  let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const l=Math.hypot(nx,ny,nz);if(l<1e-12)return;nx/=l;ny/=l;nz/=l;TC2.set(col);
  for(const [v,k] of [[a,0],[b,1],[c,2]]){this.p.push(v[0],v[1],v[2]);this.n.push(nx,ny,nz);this.c.push(TC2.r,TC2.g,TC2.b);this.u.push(uv?uv[k*2]:0,uv?uv[k*2+1]:0);}};
 Acc.prototype.quad=function(a,b,c,d,col,uv){this.tri(a,b,c,col,uv&&[uv[0],uv[1],uv[2],uv[3],uv[4],uv[5]]);this.tri(a,c,d,col,uv&&[uv[0],uv[1],uv[4],uv[5],uv[6],uv[7]]);};
 Acc.prototype.geo=function(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(this.u,2));g.computeBoundingSphere();return g;};
 Acc.prototype.mesh=function(mat,cast=true,recv=true){if(!this.p.length)return null;const m=new THREE.Mesh(this.geo(),mat);m.castShadow=cast;m.receiveShadow=recv;scene.add(m);
  STATS[this.name]=(STATS[this.name]||0)+this.p.length/9;this.p=[];this.n=[];this.c=[];this.u=[];return m;};
 // three uzayı matrisi: dünya (x,y,z) + y ekseni etrafında dünya yönü (rad, doğudan saat yönü tersi) + ölçek
 const _q=new THREE.Quaternion(),_e=new THREE.Euler(),_s=new THREE.Vector3(),_p=new THREE.Vector3();
 const MT=(x,y,z,rot=0,sx=1,sy=1,sz=1)=>new THREE.Matrix4().compose(_p.set(x,z,-y),_q.setFromEuler(_e.set(0,rot,0)),_s.set(sx,sy,sz));
 const ML=(x,y,z,rx=0,ry=0,rz=0,s=1)=>new THREE.Matrix4().compose(_p.set(x,y,z),_q.setFromEuler(_e.set(rx,ry,rz,'YXZ')),_s.set(s,s,s));   // yerel (three) uzay
 const W=(x,y,z)=>[x,z,-y];
 const flat=g=>{g=g.index?g.toNonIndexed():g;g.computeVertexNormals();return g;};
 const lathe=(prof,seg,phi0=0,phiL=TAU)=>new THREE.LatheGeometry(prof.map(p=>new THREE.Vector2(Math.max(p[0],0.0001),p[1])),seg,phi0,phiL);
 // n kenarlı lathe: profil yarıçapı = kenar ortası (apothem) mesafesi
 const plathe=(prof,n,rot=0)=>flat(lathe(prof.map(p=>[p[0]/Math.cos(PI/n),p[1]]),n,rot+PI/n));
 // a→b arası konik silindir (yerel three uzayı)
 const _up=new THREE.Vector3(0,1,0);
 const limb=(a,b,ra,rb,seg=8,caps=true)=>{const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),d=B.clone().sub(A),L=d.length();
  const g=new THREE.CylinderGeometry(rb,ra,L,seg,1,!caps);g.translate(0,L/2,0);g.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(_up,d.normalize())));g.translate(A.x,A.y,A.z);return g;};
 const ell=(c,r,seg=10,rs=8)=>{const g=new THREE.SphereGeometry(1,seg,rs);g.scale(r[0],r[1],r[2]);if(r[3])g.rotateX(r[3]);if(r[4])g.rotateZ(r[4]);g.translate(c[0],c[1],c[2]);return g;};
 const HEX=h=>new THREE.Color(h);
 /* ---------- malzemeler ---------- */
 const mStone=new THREE.MeshStandardMaterial({vertexColors:true,roughness:0.86,metalness:0});
 const mBronze=new THREE.MeshStandardMaterial({vertexColors:true,roughness:0.5,metalness:0.18});
 const mIron=new THREE.MeshStandardMaterial({vertexColors:true,roughness:0.5,metalness:0.3});
 const mWood=new THREE.MeshStandardMaterial({vertexColors:true,roughness:0.88,metalness:0});
 const mkCv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
 const ctex=(cv,rep=false,srgb=true)=>{const t=new THREE.CanvasTexture(cv);if(srgb)t.encoding=THREE.sRGBEncoding;t.anisotropy=4;if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping;}return t;};
 // patine renk fonksiyonu: yukarı bakan yüzler + gürültü → yeşil patina, alt yüzler koyu
 const patina=(dark,base,green,amt=1,sc=4)=>{const D=HEX(dark),B=HEX(base),G=HEX(green),o=new THREE.Color();
  return (x,y,z,nx,ny,nz)=>{const n=vn3(x*sc,y*sc*1.6,z*sc)*0.65+vn3(x*sc*4,y*sc*4,z*sc*4)*0.35;
   o.copy(D).lerp(B,clamp(0.55+0.45*ny+0.3*(n-0.5),0,1));o.lerp(G,amt*sst(0.38,0.75,n*0.75+0.35*Math.max(ny,0)+0.1*Math.max(-ny,0)));return o;};};
 const stoneFn=(base,v=0.08,sc=1.3)=>{const B=HEX(base),o=new THREE.Color();return (x,y,z)=>{const n=vn3(x*sc,y*sc,z*sc)*0.6+vn3(x*7,y*7,z*7)*0.4;return o.copy(B).multiplyScalar(1-v+2*v*n);};};

 /* ===================== HEYKEL ARAÇLARI (yerel uzay: ayak tabanı 0, yüz +Z, +X = figürün solu) ===================== */
 // kıvrımlı elbise (lathe + açısal kıvrımlar). prof: [[r,y],...], zs: derinlik ölçeği, fold(y)→genlik
 function robe(prof,seg,zs,fold,opt={}){const g=lathe(prof,seg,opt.phi0||0,opt.phiL||TAU);const pa=g.attributes.position;
  for(let i=0;i<pa.count;i++){let x=pa.getX(i),y=pa.getY(i),z=pa.getZ(i);const th=Math.atan2(x,z);const a=fold(y);
   const k=1+a*(0.55*Math.sin(9*th+y*2.1+(opt.ph||0))+0.3*Math.sin(5*th-1.3+y*0.7)+0.15*Math.sin(17*th+y*4))*(opt.frontFlat?(0.5+0.5*Math.cos(th)):1)+(opt.backFlat&&Math.cos(th)<0?-0.0:0);
   x*=k;z*=k*zs;if(opt.lean)x+=opt.lean(y);if(opt.leanZ)z+=opt.leanZ(y);pa.setXYZ(i,x,y,z);}
  g.computeVertexNormals();return g;}
 // ayakta, elbiseli kadın figürü (H≈1.75 birim); arms: {L:[elbow,hand],R:[elbow,hand]} (yerel), detail: 1 normal, 2 yakın plan
 function standingFigure(opt={}){const D=opt.detail||1,P=[];const seg=D>1?44:20,lean=y=>0.035*Math.sin(y*1.6)+(opt.hip||0.02)*sst(0.6,1.0,y)*(1-sst(1.0,1.4,y));
  const prof=[[0.0,0.0],[0.29,0.0],[0.305,0.04],[0.285,0.2],[0.26,0.45],[0.235,0.7],[0.215,0.9],[0.2,0.98],[0.165,1.08],[0.16,1.16],[0.175,1.26],[0.19,1.33],[0.2,1.38],[0.17,1.43],[0.09,1.47],[0.055,1.49],[0,1.49]];
  const fine=D>1?[[0,0]]:null;
  P.push(robe(D>1?prof.flatMap((p,i)=>i<prof.length-1?[p,[(p[0]+prof[i+1][0])/2,(p[1]+prof[i+1][1])/2]]:[p]):prof,seg,0.74,y=>0.11*Math.pow(clamp(1-y/1.15,0,1),1.1)+0.018,{lean}));
  // kemer + göğüs
  P.push(ell([lean(1.12),1.12,0.0],[0.165,0.03,0.125],D>1?16:10,4));
  P.push(ell([lean(1.29)+0.07,1.29,0.085],[0.065,0.06,0.055],D>1?10:6,6),ell([lean(1.29)-0.07,1.29,0.085],[0.065,0.06,0.055],D>1?10:6,6));
  // boyun + baş + saç topuzu + yüz (burun)
  P.push(limb([lean(1.45),1.45,0],[lean(1.45),1.56,0.01],0.05,0.045,8));
  const hx=lean(1.45);P.push(ell([hx,1.64,0.01],[0.088,0.112,0.098],D>1?16:10,D>1?12:8));
  P.push(ell([hx,1.69,-0.04],[0.095,0.08,0.09],D>1?12:8,6));                   // saç kütlesi
  P.push(ell([hx,1.66,-0.105],[0.05,0.045,0.045],8,6));                       // topuz
  P.push(ell([hx,1.625,0.1],[0.016,0.03,0.02],6,4));                          // burun
  if(opt.diadem)P.push(new THREE.TorusGeometry(0.092,0.012,4,16).rotateX(PI/2).rotateX(-0.25).translate(hx,1.71,0.0));
  // kollar
  const sh={L:[hx+0.185,1.4,0.0],R:[hx-0.185,1.4,0.0]};
  for(const s of ['L','R']){const a=opt.arms&&opt.arms[s]||[[sh[s][0]+(s==='L'?0.06:-0.06),1.12,0.04],[sh[s][0]+(s==='L'?0.04:-0.04),0.86,0.12]];
   P.push(ell(sh[s],[0.075,0.07,0.075],D>1?10:6,6));
   P.push(limb(sh[s],a[0],0.06,0.052,D>1?10:7));P.push(ell(a[0],[0.05,0.05,0.05],6,5));P.push(limb(a[0],a[1],0.05,0.035,D>1?10:7));
   // kol yeni (sarkık kumaş): dirsek altına açılan kısa koni
   if(D>1){const e=new THREE.Vector3(...a[0]),hnd=new THREE.Vector3(...a[1]),m=e.clone().lerp(hnd,0.25);P.push(limb(sh[s],[m.x,m.y-0.05,m.z],0.085,0.07,10,false));}
   P.push(ell(a[1],[0.035,0.05,0.025],6,5));}
  return P;}
 // oturan figür (çeşme kaidesi kenarında, ayaklar aşağı sarkık); H≈1.25 birim oturma yüksekliği ~0.95
 function seatedFigure(opt={}){const P=[],tw=opt.twist||0,side=opt.side||1;
  P.push(ell([0,0.1,0],[0.19,0.13,0.17],10,7));                              // kalça
  P.push(robe([[0.0,0.08],[0.17,0.1],[0.165,0.25],[0.145,0.38],[0.17,0.52],[0.18,0.58],[0.13,0.64],[0.05,0.67],[0,0.67]],14,0.72,y=>0.025,{lean:y=>0.04*side*sst(0.1,0.6,y),leanZ:y=>0.05*sst(0.1,0.6,y)}));
  P.push(limb([0.04*side,0.66,0.05],[0.04*side,0.74,0.06],0.05,0.045,7));
  P.push(ell([0.05*side,0.84,0.07],[0.085,0.105,0.095],10,8));P.push(ell([0.05*side,0.88,0.03],[0.093,0.08,0.09],8,6));
  for(const sx of [1,-1]){const hp=[0.1*sx,0.12,0.05],kn=[0.13*sx+tw*0.05,0.16,0.48],ft=[0.15*sx,-0.36,0.56+0.04*sx];
   P.push(limb(hp,kn,0.095,0.07,8));P.push(ell(kn,[0.065,0.065,0.065],6,5));P.push(limb(kn,ft,0.062,0.045,8));P.push(ell([ft[0],ft[1]-0.02,ft[2]+0.06],[0.045,0.035,0.1],6,4));}
  // kucaktaki örtü
  P.push(ell([0,0.2,0.28],[0.24,0.07,0.22],10,6));
  // kollar: biri dize, diğeri yandaki nesneye (balık/testi)
  const sL=[0.18,0.58,0.03],sR=[-0.18,0.58,0.03];
  P.push(ell(sL,[0.07,0.065,0.07],6,5),ell(sR,[0.07,0.065,0.07],6,5));
  P.push(limb(sL,[0.25,0.33,0.15],0.055,0.045,7),limb([0.25,0.33,0.15],[0.16,0.22,0.42],0.045,0.035,7),ell([0.16,0.22,0.44],[0.035,0.03,0.05],5,4));
  P.push(limb(sR,[-0.3,0.36,0.05],0.055,0.045,7),limb([-0.3,0.36,0.05],[-0.36,0.25,0.25],0.045,0.035,7));
  if(opt.obj==='urn'){P.push(lathe([[0,0],[0.08,0.01],[0.13,0.08],[0.12,0.2],[0.06,0.27],[0.07,0.31],[0,0.31]],10).rotateX(-0.6).translate(-0.42,0.08,0.3));}
  else{P.push(ell([-0.42,0.2,0.3],[0.07,0.08,0.3,0.4,0],8,6),ell([-0.42,0.33,0.04],[0.02,0.09,0.08],5,4));}   // balık: gövde + kuyruk
  return P;}
 // oturan aslan (Concordia kaidesi)
 function lion(){const P=[];P.push(ell([0,0.25,-0.1],[0.16,0.17,0.3],10,7));P.push(ell([0,0.42,0.18],[0.17,0.18,0.15],10,7));P.push(ell([0,0.44,0.3],[0.09,0.09,0.1],8,6));
  for(const sx of [1,-1]){P.push(limb([0.09*sx,0.3,0.2],[0.09*sx,0.0,0.27],0.05,0.04,6));P.push(ell([0.11*sx,0.06,-0.28],[0.07,0.08,0.16],6,5));}
  P.push(limb([0,0.18,-0.38],[0.12,0.02,-0.5],0.025,0.02,5));return P;}
 const addParts=(acc,parts,m,col)=>{for(const g of parts){acc.add(g,m,col);g.dispose();}};
 // kanat (yerel: kök 0, uzunluk +Y, kord +X = arkaya, kalınlık Z). Ön kenar dışbükey, arka kenar tüy fistolu; hafif çanak.
 function wingGeo(len,nF=9,chord=0.46,th=0.045){const s=new THREE.Shape();s.moveTo(0,0);s.quadraticCurveTo(-0.07*len,0.6*len,0.04*len,len);
  let prev=[0.04*len,len];for(let i=1;i<=nF;i++){const t=i/nF,u=lerp(0.04,chord,Math.sin(t*PI/2))*len,v=lerp(1.0,0.08,Math.pow(t,0.9))*len;
   const mx=(prev[0]+u)/2+0.035*len*Math.cos(t*1.2),my=(prev[1]+v)/2+0.02*len;s.quadraticCurveTo(mx+0.015*len,my-0.03*len,u,v);prev=[u,v];}
  s.quadraticCurveTo(0.28*len,0.0,0.12*len,-0.02*len);s.lineTo(0,0);
  const g=new THREE.ExtrudeGeometry(s,{depth:th*len,bevelEnabled:true,bevelThickness:0.006*len,bevelSize:0.005*len,bevelSegments:1,curveSegments:4});
  const pa=g.attributes.position;for(let i=0;i<pa.count;i++){const x=pa.getX(i),y=pa.getY(i);pa.setZ(i,pa.getZ(i)-th*len/2+0.2*len*Math.pow(x/len,2)+0.06*len*Math.sin(y/len*PI));}
  g.computeVertexNormals();return g;}
 // iki katmanlı kanat (ana tüyler + örtü tüyleri), yerel figür uzayında; side +1 sol (+X), −1 sağ
 function wingParts(side,len){const P=[];
  const place=(g,lift,back,spread)=>{g.rotateY(PI/2);g.rotateX(-back);g.rotateZ(-spread*side);g.translate(0.1*side,1.33,-0.14);return g;};
  P.push(place(wingGeo(len,9,0.5),0,0.42,0.32));
  const c=wingGeo(len*0.58,6,0.62,0.06);c.translate(0,0.02*len,0);P.push(place(c,0,0.4,0.3).translate(0.025*side,0.0,0.0));
  const c2=wingGeo(len*0.32,4,0.8,0.07);P.push(place(c2,0,0.38,0.28).translate(0.04*side,0,0));
  return P;}
 /* ===================== 1) MUSIKPAVILLON ===================== */
 // LoD2'de pavyon "Königstraße 9/1" adıyla sekizgen kutu olarak var → üçgenlerini sıfır alana indir, footprint'i boşalt
 // (collision.js footprint'i kullanıyor; artık pavyon engeli pavilionBlocked() ile — oynanış bağlamalı)
 {const b=M.buildings.find(b=>b.n==='Königstraße 9/1');if(b){const f=b.fp[0];const pipL=(f,x,y)=>{let c=false;for(let i=0,j=f.length-2;i<f.length;j=i,i+=2){const xi=f[i],yi=f[i+1],xj=f[j],yj=f[j+1];if(((yi>y)!==(yj>y))&&(x<(xj-xi)*(y-yi)/(yj-yi)+xi))c=!c;}return c;};
  const inF=(x,y)=>{if(pipL(f,x,y))return true;for(let i=0;i<f.length;i+=2){const j=(i+2)%f.length,ax=f[i],ay=f[i+1],dx=f[j]-ax,dy=f[j+1]-ay,t=clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1),0,1);if(Math.hypot(ax+dx*t-x,ay+dy*t-y)<0.35)return true;}return false;};
  for(const attr of [walls.geometry.attributes.position,roofs.geometry.attributes.position]){const a=attr.array;for(let t=0;t<attr.count;t+=3){const x=(a[t*3]+a[t*3+3]+a[t*3+6])/3,y=-(a[t*3+2]+a[t*3+5]+a[t*3+8])/3;
   if(Math.abs(x-PAVILION.x)<8&&Math.abs(y-PAVILION.y)<8&&inF(x,y))for(let k=1;k<3;k++){a[(t+k)*3]=a[t*3];a[(t+k)*3+1]=a[t*3+1];a[(t+k)*3+2]=a[t*3+2];}}attr.needsUpdate=true;}
  b.fp=[];b.hiddenBy='landmark/pavyon';}}
 const PV=PAVILION,pvAcc={stone:new Acc('pav_stone'),iron:new Acc('pav_iron'),roof:new Acc('pav_roof'),lace:new Acc('pav_lace')};
 {
  const cx=PV.x,cy=PV.y,R=PV.rot,Q=PI/4;
  let gmax=-1e9;for(let a=0;a<16;a++)for(const rr of [0,2,4.3]){gmax=Math.max(gmax,hAt(cx+rr*Math.cos(a/16*TAU),cy+rr*Math.sin(a/16*TAU)));}
  const F=PV.floor=gmax+0.8;                         // taş kaide 0.8 m (fotoğraf, TAHMİN)
  const Ab=PV.Ab,Rb=Ab/Math.cos(PI/8);                // kaide kenar ortası 3.9 m
  const fN=k=>[Math.cos(R+k*Q),Math.sin(R+k*Q)];      // yüz normali
  const cP=(k,r)=>{const a=R+(k-0.5)*Q;return [cx+r*Math.cos(a),cy+r*Math.sin(a)];};   // k. köşe (yüz k ile k−1 arası)
  const SB=stoneFn(0x8a8178,0.07),SL=stoneFn(0x9a9288,0.06);
  // --- kaide: alt kot (araziye gömülü) → F, üstte 6 cm çıkıntılı kenar taşı
  {const zb=Math.min(...[0,1,2,3,4,5,6,7].map(k=>{const p=cP(k,Rb);return hAt(p[0],p[1]);}))-0.4;
   const g=plathe([[0,zb],[Ab,zb],[Ab,F-0.12],[Ab+0.07,F-0.1],[Ab+0.07,F],[0,F]],8,R);
   pvAcc.stone.add(g,new THREE.Matrix4().makeTranslation(cx,0,-cy),SB);
   // zemin döşemesi (açık taş, 8 dilim derz)
   const fl=plathe([[0,F+0.005],[Ab-0.02,F+0.005]],8,R);pvAcc.stone.add(fl,new THREE.Matrix4().makeTranslation(cx,0,-cy),SL);
   for(let k=0;k<8;k++){const a=R+(k-0.5)*Q,p0=[cx,cy],p1=[cx+Rb*0.99*Math.cos(a),cy+Rb*0.99*Math.sin(a)],n=[-Math.sin(a)*0.012,Math.cos(a)*0.012];
    pvAcc.stone.quad(W(p0[0]-n[0],p0[1]-n[1],F+0.008),W(p1[0]-n[0],p1[1]-n[1],F+0.008),W(p1[0]+n[0],p1[1]+n[1],F+0.008),W(p0[0]+n[0],p0[1]+n[1],F+0.008),0x6e675f);}
   for(const rr of [1.3,2.6])pvAcc.stone.add(plathe([[rr-0.012,F+0.008],[rr+0.012,F+0.008]],8,R),new THREE.Matrix4().makeTranslation(cx,0,-cy),0x6e675f);}
  // --- merdivenler (giriş yüzleri), yan yanak duvarları
  for(const e of PV.entr){const [nx,ny]=fN(e),tx=-ny,ty=nx,hw=PV.stairW/2;
   const foot=hAt(cx+nx*(Ab+2.2),cy+ny*(Ab+2.2));const n=Math.max(2,Math.round((F-foot)/0.155)),rise=(F-foot)/n;PV.steps[e]={n,rise};
   const P=(s,t,z)=>W(cx+nx*s+tx*t,cy+ny*s+ty*t,z);
   const bx=(s0,s1,t0,t1,z0,z1,col)=>{const g=new THREE.BoxGeometry(s1-s0,z1-z0,t1-t0);const sm=(s0+s1)/2,tm=(t0+t1)/2;
    const mm=new THREE.Matrix4().compose(_p.set(cx+nx*sm+tx*tm,(z0+z1)/2,-(cy+ny*sm+ty*tm)),_q.setFromEuler(_e.set(0,Math.atan2(ny,nx),0)),_s.set(1,1,1));pvAcc.stone.add(g,mm,col);};
   for(let j=1;j<=n;j++)bx(Ab-0.02,Ab+j*PV.tread,-hw,hw,foot-0.3,F-j*rise,(x,y,z)=>SL(x,y,z));
   for(const sd of [-1,1])for(let j=0;j<=n;j++){const s0=Ab-0.02+(j?(j-0.5)*PV.tread:0),s1=Ab+(j+0.5)*PV.tread;bx(s0,Math.min(s1,Ab+n*PV.tread+0.1),sd>0?hw:-hw-0.28,sd>0?hw+0.28:-hw,foot-0.3,Math.max(foot+0.12,F+0.1-j*rise),(x,y,z)=>SB(x,y,z));}
  }
  // --- dökme demir: sütunlar, korkuluk, kemerler, saçak
  const IRON=0x55565a,IRON_D=0x3c3d40,IRON_L=0x6a6b6f;
  const ironC=stoneFn(IRON,0.05,3);
  const Rc=PV.Rc,Hc=2.5,Hs=2.5,Hk=0.85;               // sütun başlığına kadar 2.5 m, kemer doğuşu 2.5 m, korkuluk 0.85 m
  const colProf=[[0.13,0],[0.13,0.06],[0.1,0.08],[0.1,0.85],[0.12,0.88],[0.075,0.92],[0.06,0.95],[0.06,Hc-0.35],[0.075,Hc-0.32],[0.06,Hc-0.29],[0.06,Hc-0.18],[0.12,Hc-0.04],[0.15,Hc],[0.15,Hc+0.06],[0,Hc+0.06]];
  const colG=lathe(colProf,10);
  for(let k=0;k<8;k++){const p=cP(k,Rc);pvAcc.iron.add(colG,new THREE.Matrix4().makeTranslation(p[0],F,-p[1]),ironC);}
  // her yüz: kemer (atnalı), saçak bandı (yay şeklinde yükselen), korkuluk (giriş yüzleri hariç), dantel paneller
  const EV=(t)=>3.42+0.36*Math.pow(Math.sin(PI*t),0.9);          // saçak alt kotu (F'ye göre), köşe 3.42 → orta 3.78
  const lace=pvAcc.lace;
  for(let k=0;k<8;k++){const a=cP(k,Rc),b=cP(k+1,Rc),L=Math.hypot(b[0]-a[0],b[1]-a[1]),tx=(b[0]-a[0])/L,ty=(b[1]-a[1])/L,[nx,ny]=fN(k);
   const P=(u,z,d=0)=>W(a[0]+tx*u+nx*d,a[1]+ty*u+ny*d,F+z);
   // kemer: merkez u=L/2, z=Hs, yarıçap rr; açı −12°..192° (atnalı)
   const rr=L/2-0.07,N=20,arc=[];for(let i=0;i<=N;i++){const th=lerp(-0.21,PI+0.21,i/N);arc.push([L/2+rr*Math.cos(th),Hs+rr*Math.sin(th)*1.0]);}
   for(let i=0;i<N;i++){const p=arc[i],q=arc[i+1];const o=[(p[0]-L/2)/rr,(p[1]-Hs)/rr],o2=[(q[0]-L/2)/rr,(q[1]-Hs)/rr],w=0.07;
    for(const d of [0.045,-0.045])pvAcc.iron.quad(P(p[0],p[1],d),P(q[0],q[1],d),P(q[0]+o2[0]*w,q[1]+o2[1]*w,d),P(p[0]+o[0]*w,p[1]+o[1]*w,d),IRON);
    pvAcc.iron.quad(P(p[0],p[1],0.045),P(p[0],p[1],-0.045),P(q[0],q[1],-0.045),P(q[0],q[1],0.045),IRON_D);
    // dantel saçak: kemer içine doğru 0.2 m'lik fistolu şerit (doku bölge A: v 0..0.25)
    const wi=0.2,u0=i/N*6,u1=(i+1)/N*6;
    lace.quad(P(p[0],p[1],0.01),P(q[0],q[1],0.01),P(q[0]-o2[0]*wi,q[1]-o2[1]*wi,0.01),P(p[0]-o[0]*wi,p[1]-o[1]*wi,0.01),0xffffff,[u0,1,u1,1,u1,0.75,u0,0.75]);}
   // köşe (kemer üstü) dantel paneller: kemer ile saçak arası (doku bölge B: v 0.3..0.72)
   {const M=24;for(let i=0;i<M;i++){const u0=i/M*L,u1=(i+1)/M*L;const zA=x=>{const dx=(x-L/2)/rr;return Math.abs(dx)>=1?Hs:Hs+rr*Math.sqrt(1-dx*dx);};
     const z0a=zA(u0)+0.06,z0b=zA(u1)+0.06,z1a=EV(u0/L)*0.0+EV(u0/L),z1b=EV(u1/L);if(z1a-z0a<0.02&&z1b-z0b<0.02)continue;
     const vv=z=>0.3+0.42*clamp((z-Hs)/(3.8-Hs),0,1);
     lace.quad(P(u0,z0a,0),P(u1,z0b,0),P(u1,z1b,0),P(u0,z1a,0),0xffffff,[u0/L*2,vv(z0a)*0.5+0.15+0.0,u1/L*2,vv(z0b)*0.5+0.15,u1/L*2,vv(z1b)*0.5+0.15,u0/L*2,vv(z1a)*0.5+0.15]);}}
   // saçak bandı (yay): EV → EV+0.24, dışa 0.1 çıkıntılı, alt/üst kenar
   {const M=16;for(let i=0;i<M;i++){const t0=i/M,t1=(i+1)/M,u0=lerp(-0.12,L+0.12,t0),u1=lerp(-0.12,L+0.12,t1),e0=EV(t0),e1=EV(t1);
     pvAcc.iron.quad(P(u0,e0,0.12),P(u1,e1,0.12),P(u1,e1+0.26,0.12),P(u0,e0+0.26,0.12),IRON_L);
     pvAcc.iron.quad(P(u0,e0,-0.05),P(u0,e0,0.12),P(u1,e1,0.12),P(u1,e1,-0.05),IRON_D);
     pvAcc.iron.quad(P(u1,e1,-0.05),P(u1,e1+0.26,-0.05),P(u0,e0+0.26,-0.05),P(u0,e0,-0.05),IRON_D);
     pvAcc.iron.quad(P(u0,e0+0.2,0.17),P(u1,e1+0.2,0.17),P(u1,e1+0.27,0.17),P(u0,e0+0.27,0.17),0x8d8e92);}}   // üst profil
   // korkuluk (giriş yüzleri hariç): üst küpeşte, alt kuşak, dantel panel (doku bölge C: v 0.78..1 → burada 0..0.22 alt)
   if(!PV.entr.includes(k)){const ua=0.13,ub=L-0.13;
    pvAcc.iron.add(new THREE.BoxGeometry(ub-ua,0.05,0.07),new THREE.Matrix4().makeRotationY(Math.atan2(-(-ty),tx)).setPosition(...P(L/2,Hk,0)),IRON_D);
    pvAcc.iron.add(new THREE.BoxGeometry(ub-ua,0.05,0.05),new THREE.Matrix4().makeRotationY(Math.atan2(ty,tx)).setPosition(...P(L/2,0.08,0)),IRON_D);
    lace.quad(P(ua,0.1,0),P(ub,0.1,0),P(ub,Hk-0.02,0),P(ua,Hk-0.02,0),0xffffff,[0,0.0,(ub-ua)/0.62,0.0,(ub-ua)/0.62,0.22,0,0.22]);}}
  // köşe kartal/grifon süsleri (saçak köşelerinde, stilize)
  for(let k=0;k<8;k++){const a=R+(k-0.5)*Q,p=cP(k,Rc+0.06);const m=new THREE.Matrix4().compose(_p.set(p[0],F+3.42+0.27,-p[1]),_q.setFromEuler(_e.set(0,a-PI/2,0)),_s.set(1,1,1));
   const parts=[new THREE.BoxGeometry(0.2,0.08,0.2).translate(0,0.04,0),ell([0,0.24,0],[0.07,0.13,0.08],8,6),ell([0,0.4,0.05],[0.05,0.055,0.055],6,5),limb([0,0.4,0.09],[0,0.37,0.15],0.02,0.005,4)];
   for(const sd of [1,-1]){const w=new THREE.CylinderGeometry(0.004,0.06,0.32,4);w.scale(1,1,0.25);w.translate(0,0.16,0);w.rotateZ(-0.5*sd);w.translate(0.05*sd,0.25,-0.02);parts.push(w);}
   addParts(pvAcc.iron,parts,m,IRON);}
  // --- çatı: eğimli etek (her yüzde yay şeklinde saçak) → davul bandı → kaburgalı kubbe → tepe topuzu
  const roof=pvAcc.roof,Re=4.3,Rd=2.45,Zd=4.42,ROOFC=0xd9d9d6,ROOF_S=0xbfc0be;
  // saçak hattı (yay): köşede EV(0)+0.26, ortada EV(0.5)+0.26 ; dış yarıçap Re (köşe)
  for(let k=0;k<8;k++){const ca=R+(k-0.5)*Q,cb=R+(k+0.5)*Q,M=12;
   for(let i=0;i<M;i++){const t0=i/M,t1=(i+1)/M;
    const eP=t=>{const a=[Math.cos(ca),Math.sin(ca)],b=[Math.cos(cb),Math.sin(cb)];return [cx+Re*lerp(a[0],b[0],t),cy+Re*lerp(a[1],b[1],t),F+EV(t)+0.28];};
    const dP=t=>{const a=[Math.cos(ca),Math.sin(ca)],b=[Math.cos(cb),Math.sin(cb)];return [cx+Rd*lerp(a[0],b[0],t),cy+Rd*lerp(a[1],b[1],t),F+Zd];};
    const A=eP(t0),B=eP(t1),C=dP(t1),D=dP(t0);const uv=[t0*8,0,t1*8,0,t1*8,0.5,t0*8,0.5];
    roof.quad(W(...A),W(...B),W(...C),W(...D),ROOFC,uv);
    roof.quad(W(...A),W(...D),W(...C),W(...B),0x74757a);                                         // alt yüz (içeriden görünen koyu tavan)
    // saçak alın kenarı (beyaz şerit)
    roof.quad(W(A[0],A[1],A[2]-0.08),W(B[0],B[1],B[2]-0.08),W(...B),W(...A),0xe8e8e5);}
   // köşe sırtı (hafif kabarık şerit)
   const a=[Math.cos(ca),Math.sin(ca)],n=[-a[1]*0.04,a[0]*0.04],e0=[cx+Re*a[0],cy+Re*a[1],F+EV(0)+0.3],d0=[cx+Rd*a[0],cy+Rd*a[1],F+Zd+0.02];
   roof.quad(W(e0[0]-n[0],e0[1]-n[1],e0[2]),W(e0[0]+n[0],e0[1]+n[1],e0[2]),W(d0[0]+n[0],d0[1]+n[1],d0[2]),W(d0[0]-n[0],d0[1]-n[1],d0[2]),0xeeeeec);}
  // davul bandı + korniş + kubbe (sekizgen, kaburgalı doku) + fener topuzu
  {const m=new THREE.Matrix4().makeTranslation(cx,F,-cy);
   roof.add(plathe([[Rd*Math.cos(PI/8)-0.02,Zd-0.02],[Rd*Math.cos(PI/8),Zd],[Rd*Math.cos(PI/8),Zd+0.34],[Rd*Math.cos(PI/8)+0.1,Zd+0.38],[Rd*Math.cos(PI/8)+0.1,Zd+0.44],[Rd*Math.cos(PI/8)-0.05,Zd+0.46]],8,R),m,(x,y,z,nx,ny)=>TC.set(ny<-0.5?0x9c9d9b:0xe4e4e1));
   const dome=[];const ZD=Zd+0.46,HD=1.6;for(let i=0;i<=10;i++){const t=i/10;dome.push([(Rd*Math.cos(PI/8)-0.05)*Math.pow(Math.cos(t*PI/2),0.75)+0.13*t,ZD+HD*Math.sin(t*PI/2)]);}
   const dg=plathe(dome,8,R);{const pa=dg.attributes.position,uv=new Float32Array(pa.count*2);for(let i=0;i<pa.count;i++){const x=pa.getX(i),z=pa.getZ(i);uv[i*2]=(Math.atan2(z,x)/TAU+1)*48;uv[i*2+1]=0.5+0.5*(pa.getY(i)-ZD)/HD;}dg.setAttribute('uv',new THREE.BufferAttribute(uv,2));}
   roof.add(dg,m,ROOFC);
   roof.add(lathe([[0.2,ZD+HD-0.02],[0.24,ZD+HD+0.05],[0.16,ZD+HD+0.12],[0.2,ZD+HD+0.25],[0.12,ZD+HD+0.38],[0.04,ZD+HD+0.5],[0.0,ZD+HD+0.58]],12),m,0xdedfdc);
   PV.top=F+ZD+HD+0.58;}
  // iç tavan: sekizgen halka kirişler (koyu demir) + merkez göbek
  for(let k=0;k<8;k++){const a=R+(k-0.5)*Q,p=cP(k,Rc);const z0=F+3.42,z1=F+Zd-0.1;const g=limb([p[0],z0,-p[1]],[cx,z1,-cy],0.04,0.04,5,false);pvAcc.iron.add(g,null,IRON_D);}
  pvAcc.iron.add(lathe([[0.3,Zd-0.15],[0.32,Zd-0.08],[0.0,Zd-0.06]],8),new THREE.Matrix4().makeTranslation(cx,F,-cy),IRON_D);
  // iç sütun başı dantel konsolları (sütundan içeri, saçak altına üçgen panel)
  for(let k=0;k<8;k++){const a=R+(k-0.5)*Q,p=cP(k,Rc),ip=cP(k,Rc-0.55);
   lace.quad(W(p[0],p[1],F+Hc+0.06),W(ip[0],ip[1],F+3.4),W(ip[0],ip[1],F+3.42),W(p[0],p[1],F+3.42),0xffffff,[0.1,0.35,0.9,0.68,0.9,0.7,0.1,0.7]);}
 }
 // dantel doku atlası: A (v .75–1) kemer fistolu şerit, B (v .3–.72) köşe süsü, C (v 0–.22) korkuluk
 const laceTex=(()=>{const S=512,c=mkCv(S,S),x=c.getContext('2d');x.fillStyle='#fff';x.strokeStyle='#fff';
  const Y=v=>S*(1-v);
  // A: üstte dolu bant, altta yarım halkalar + damla
  x.fillRect(0,Y(1),S,S*0.06);for(let i=0;i<8;i++){const cx=(i+0.5)*S/8;x.lineWidth=9;x.beginPath();x.arc(cx,Y(1)+S*0.06,S/16-6,0,PI);x.stroke();
   x.beginPath();x.arc(cx,Y(1)+S*0.06+S/16+6,7,0,TAU);x.fill();x.lineWidth=5;x.beginPath();x.moveTo(i*S/8,Y(1)+S*0.05);x.lineTo(i*S/8,Y(1)+S*0.06+S/16+18);x.stroke();}
  // B: çerçeve + iç içe daireler ve kıvrımlar (simetrik)
  {const y0=Y(0.72),y1=Y(0.3),h=y1-y0;x.lineWidth=10;x.strokeRect(5,y0+5,S-10,h-10);
   for(let i=0;i<4;i++){const cx=(i+0.5)*S/4,cy=y0+h/2;x.lineWidth=8;x.beginPath();x.arc(cx,cy,h*0.32,0,TAU);x.stroke();x.lineWidth=6;x.beginPath();x.arc(cx,cy,h*0.16,0,TAU);x.stroke();
    for(let k=0;k<8;k++){const a=k*PI/4;x.beginPath();x.moveTo(cx+Math.cos(a)*h*0.16,cy+Math.sin(a)*h*0.16);x.lineTo(cx+Math.cos(a)*h*0.32,cy+Math.sin(a)*h*0.32);x.stroke();}
    x.lineWidth=7;for(const sd of [-1,1]){x.beginPath();x.arc(cx+sd*S/8,y0+h*0.18,h*0.1,0,TAU);x.stroke();x.beginPath();x.arc(cx+sd*S/8,y1-h*0.18,h*0.1,0,TAU);x.stroke();}}}
  // C: korkuluk — sivri kemerli gotik dizisi + üstte yonca, alt-üst bant
  {const y0=Y(0.22),y1=Y(0),h=y1-y0;x.fillRect(0,y0,S,h*0.1);x.fillRect(0,y1-h*0.1,S,h*0.1);
   for(let i=0;i<4;i++){const l=i*S/4,r=(i+1)*S/4,m=(l+r)/2;x.lineWidth=10;x.beginPath();x.moveTo(l+5,y1);x.lineTo(l+5,y0+h*0.45);x.quadraticCurveTo(l+5,y0+h*0.15,m,y0+h*0.12);x.quadraticCurveTo(r-5,y0+h*0.15,r-5,y0+h*0.45);x.lineTo(r-5,y1);x.stroke();
    x.lineWidth=7;for(const [dx,dy] of [[0,-0.06],[-0.05,0.02],[0.05,0.02]]){x.beginPath();x.arc(m+dx*S/2,y0+h*(0.42+dy),h*0.08,0,TAU);x.stroke();}
    x.beginPath();x.moveTo(m,y0+h*0.55);x.lineTo(m,y1);x.lineWidth=6;x.stroke();}}
  const t=ctex(c,true,true);return t;})();
 const mLace=new THREE.MeshStandardMaterial({color:0x55565a,map:laceTex,alphaTest:0.5,side:THREE.DoubleSide,roughness:0.5,metalness:0.3});
 const laceDepth=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:laceTex,alphaTest:0.5,side:THREE.DoubleSide});
 // çatı dokusu: dikey dikiş çizgileri + yıpranmış boya lekeleri
 const roofTex=(()=>{const c=mkCv(64,256),x=c.getContext('2d');x.fillStyle='#ffffff';x.fillRect(0,0,64,256);
  for(let i=0;i<60;i++){x.fillStyle=`rgba(150,150,148,${0.05+Math.random()*0.12})`;x.fillRect(Math.random()*64,Math.random()*256,2+Math.random()*10,2+Math.random()*16);}
  x.fillStyle='rgba(120,122,124,0.55)';x.fillRect(0,0,3,256);x.fillStyle='rgba(255,255,255,0.8)';x.fillRect(3,0,2,256);return ctex(c,true);})();
 const mRoof=new THREE.MeshStandardMaterial({vertexColors:true,map:roofTex,roughness:0.42,metalness:0.25});
 pvAcc.stone.mesh(mStone);pvAcc.iron.mesh(mIron);pvAcc.roof.mesh(mRoof);
 {const m=pvAcc.lace.mesh(mLace,true,true);if(m)m.customDepthMaterial=laceDepth;}

 /* ===================== 2) ÇEŞMELER ===================== */
 const ftAcc={stone:new Acc('fnt_stone'),bronze:new Acc('fnt_bronze')};
 const fBronze=patina(0x2b2d2e,0x575a55,0x6b8073,0.5,3.5);
 const FW=[];   // su yüzeyleri / akışlar
 const FR=SP_POS.fountainR;
 for(let fi=0;fi<2;fi++){const [fx,fy]=SP_POS.fountains[fi];
  let g0=1e9,g1=-1e9;for(let a=0;a<24;a++){const h=hAt(fx+(FR+0.3)*Math.cos(a/24*TAU),fy+(FR+0.3)*Math.sin(a/24*TAU));g0=Math.min(g0,h);g1=Math.max(g1,h);}
  const Z=g1;                                            // havuz kenarı referansı (en yüksek zemin)
  const m=new THREE.Matrix4().makeTranslation(fx,Z,-fy),rotF=fi*0.4+0.2;
  // havuz kenarı: kumtaşı, yuvarlatılmış üst (kenar üstü zeminden ~0.45 m), iç duvar, taban
  ftAcc.stone.add(lathe([[FR-0.45,-0.35],[FR-0.45,0.36],[FR-0.4,0.43],[FR-0.25,0.46],[FR-0.08,0.44],[FR,0.38],[FR,0.3],[FR+0.04,0.27],[FR+0.04,g0-Z-0.3]].reverse(),64),m,stoneFn(0x857d70,0.07,1.6));
  ftAcc.stone.add(lathe([[0,-0.3],[FR-0.45,-0.3]].reverse(),48),m,0x3a443e);           // havuz tabanı (koyu, yosunlu)
  // orta kaide (sekizgen granit/bronz basamak, suyun içinde) + oturan figürler + vazo + büyük kase + üst gövde + küçük kase
  ftAcc.bronze.add(plathe([[1.95,-0.3],[1.95,0.5],[2.05,0.55],[2.05,0.62],[1.7,0.66],[1.7,0.72],[0,0.72]],8,rotF),m,fBronze);
  const vase=[[0,0.72],[0.95,0.72],[0.95,0.82],[0.75,0.9],[0.62,1.1],[0.7,1.45],[0.72,1.7],[0.6,1.95],[0.44,2.2],[0.38,2.5],[0.45,2.7],[0.42,2.85],[0.34,2.95],[0.4,3.05],[0.55,3.12]];
  const vg=lathe(vase,24);{const pa=vg.attributes.position;for(let i=0;i<pa.count;i++){const x=pa.getX(i),z=pa.getZ(i),y=pa.getY(i),th=Math.atan2(z,x);const k=1+(y>1.1&&y<2.0?0.07*Math.cos(12*th):0);pa.setX(i,x*k);pa.setZ(i,z*k);}vg.computeVertexNormals();}
  ftAcc.bronze.add(vg,m,fBronze);
  // büyük kase (Ø≈5.3 m, ağız kotu 3.9 m): alt yüz yivli, ağız profili, iç
  const B1=2.65,ZB=3.75;
  const bowl=[[0.5,3.05],[0.9,3.12],[1.5,3.28],[2.1,3.45],[2.5,3.6],[B1,ZB],[B1+0.08,ZB+0.04],[B1+0.1,ZB+0.14],[B1-0.02,ZB+0.18],[B1-0.12,ZB+0.12],[2.0,ZB-0.05],[1.0,ZB-0.15],[0.0,ZB-0.17]];
  const bg=lathe(bowl,48);{const pa=bg.attributes.position;for(let i=0;i<pa.count;i++){const x=pa.getX(i),z=pa.getZ(i),y=pa.getY(i),r=Math.hypot(x,z),th=Math.atan2(z,x);if(y<ZB-0.05&&r>0.8&&r<B1+0.01){const k=1+0.035*Math.max(0,Math.cos(24*th))*sst(0.8,1.6,r);pa.setY(i,y-0.06*Math.max(0,Math.cos(24*th))*sst(0.8,2.2,r));pa.setX(i,x*k);pa.setZ(i,z*k);}}bg.computeVertexNormals();}
  ftAcc.bronze.add(bg,m,fBronze);
  // ağız kenarındaki maskaronlar (aslan başı + yaprak süsü), 12 adet; su ağızları
  const NM=12,mouths=[];
  for(let i=0;i<NM;i++){const a=i/NM*TAU+rotF,ca=Math.cos(a),sa=Math.sin(a);const ox=fx+(B1+0.12)*ca,oy=fy+(B1+0.12)*sa;
   const mm=new THREE.Matrix4().compose(_p.set(ox,Z+ZB+0.02,-oy),_q.setFromEuler(_e.set(0,a-PI/2,0)),_s.set(1,1,1));   // yerel +Z = dışa
   addParts(ftAcc.bronze,[ell([0,0,0],[0.13,0.15,0.08],7,5),ell([0,-0.03,0.07],[0.06,0.06,0.05],5,4),ell([0,0.16,-0.01],[0.06,0.12,0.04],5,3),ell([0.11,0.06,-0.01],[0.05,0.1,0.04,0,-0.5],5,3),ell([-0.11,0.06,-0.01],[0.05,0.1,0.04,0,0.5],5,3)],mm,fBronze);
   mouths.push([ox+0.1*ca,oy+0.1*sa,Z+ZB-0.03,ca,sa]);}
  // üst gövde (balüster) + küçük kase (Ø≈1.9, ağız 6.2 m) + tepe memesi
  const B2=0.95,Z2=6.15;
  ftAcc.bronze.add(lathe([[0.32,ZB-0.17],[0.36,ZB+0.05],[0.24,ZB+0.3],[0.2,4.4],[0.3,4.75],[0.32,5.0],[0.2,5.3],[0.16,5.6],[0.24,5.75],[0.45,5.9],[0.75,6.0],[B2,Z2-0.04],[B2+0.05,Z2+0.04],[B2-0.05,Z2+0.08],[0.6,Z2-0.02],[0.0,Z2-0.04]],24),m,fBronze);
  ftAcc.bronze.add(lathe([[0.0,Z2-0.04],[0.12,Z2-0.03],[0.13,Z2+0.12],[0.08,Z2+0.3],[0.05,Z2+0.38],[0,Z2+0.4]],10),m,fBronze);
  // oturan figürler (4 adet, 45° kaydırılmış, dışa bakar) — konu fotoğrafta seçilemiyor (nehir tanrısı/peri?), silüet düzeyinde
  for(let k=0;k<4;k++){const a=rotF+PI/4+k*PI/2,r0=1.62;const fm=new THREE.Matrix4().compose(_p.set(fx+r0*Math.cos(a),Z+0.72,-(fy+r0*Math.sin(a))),_q.setFromEuler(_e.set(0,a-PI/2+PI,0)),_s.setScalar(1.18));
   // yerel +Z dışa bakmalı: three'de rotY=θ, yerel +Z → (sinθ,0,cosθ) three = dünya (sinθ,−cosθ); hedef (cos a, sin a) → θ = a+π/2
   fm.compose(_p.set(fx+r0*Math.cos(a),Z+0.72,-(fy+r0*Math.sin(a))),_q.setFromEuler(_e.set(0,a+PI/2,0)),_s.setScalar(1.18));
   addParts(ftAcc.bronze,seatedFigure({side:k%2?1:-1,obj:k%2?'urn':'fish',twist:k%2?0.4:-0.3}),fm,fBronze);}
  FW.push({x:fx,y:fy,Z,B1,ZB,B2,Z2,mouths,rotF});
  SP_COLLIDERS.push([fx,fy,FR+0.1]);
 }
 ftAcc.stone.mesh(mStone);ftAcc.bronze.mesh(mBronze);

 /* --- su malzemeleri (ucuz shader; çıktı gökyüzü kubbesiyle aynı renk uzayında) --- */
 const fogU=THREE.UniformsUtils.merge([THREE.UniformsLib.fog]);
 const poolMat=new THREE.ShaderMaterial({fog:true,uniforms:Object.assign(fogU,{uT:{value:0},uC:{value:new THREE.Vector2()},uRing:{value:new THREE.Vector3(4.3,1.0,2.65)},
   uDeep:{value:new THREE.Color(0x2b4440)},uShal:{value:new THREE.Color(0x4f6e60)},uZen:{value:SKY_ZENITH},uHor:{value:SKY_HORIZON},uSun:{value:SUN_DIR},uFoam:{value:1}}),
  vertexShader:`varying vec3 vW;\n#include <fog_pars_vertex>\nvoid main(){vec4 w=modelMatrix*vec4(position,1.0);vW=w.xyz;vec4 mvPosition=viewMatrix*w;gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}`,
  fragmentShader:`uniform float uT,uFoam,uNight;uniform vec2 uC;uniform vec3 uRing,uDeep,uShal,uZen,uHor,uSun;varying vec3 vW;
#include <fog_pars_fragment>
float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 q=vW.xz-uC;float r=length(q);vec2 rd=q/max(r,1e-3);
 // dalga eğimi: arka plan sinüsleri + düşen su halkalarından yayılan dalgalar
 vec2 g=vec2(0.0);
 g+=vec2(0.9,0.4)*cos(dot(q,vec2(0.9,0.4))*3.1+uT*1.7)*0.05;g+=vec2(-0.3,1.0)*cos(dot(q,vec2(-0.3,1.0))*4.3+uT*2.3)*0.04;g+=vec2(0.6,-0.8)*cos(dot(q,vec2(0.6,-0.8))*7.0-uT*2.9)*0.025;
 float d1=abs(r-uRing.x);g+=rd*sign(r-uRing.x)*cos(d1*9.0-uT*7.0)*0.18*exp(-d1*0.9);
 float d2=abs(r-uRing.z);g+=rd*sign(r-uRing.z)*cos(d2*11.0-uT*8.0)*0.12*exp(-d2*1.6);
 g+=vec2(vn(q*3.0+uT*0.6)-0.5,vn(q*3.0-uT*0.5+7.0)-0.5)*0.12;
 vec3 n=normalize(vec3(-g.x,1.0,-g.y));
 vec3 V=normalize(cameraPosition-vW);vec3 R=reflect(-V,n);
 float fres=0.03+0.97*pow(1.0-max(dot(n,V),0.0),5.0);
 vec3 sky=mix(uHor,uZen,pow(clamp(R.y,0.0,1.0),0.6));
 float caus=vn(q*2.2+g*6.0+uT*0.3);
 vec3 body=mix(uDeep,uShal,0.35+0.4*caus*smoothstep(1.5,5.5,r))*mix(1.0,0.12,uNight);   // gece: su gövdesi koyulaşır
 vec3 col=mix(body,sky,clamp(fres*1.1+0.06,0.0,1.0));
 col+=vec3(1.0,0.95,0.85)*pow(max(dot(R,uSun),0.0),180.0)*1.6;
 // köpük: akışların düştüğü halkalar
 float fn=vn(vec2(atan(q.y,q.x)*18.0,r*6.0-uT*3.0))*0.6+vn(q*9.0+uT)*0.4;
 float foam=smoothstep(0.55,0.95,exp(-pow((r-uRing.x)/0.35,2.0))*fn*1.6)+smoothstep(0.6,0.95,exp(-pow((r-uRing.z)/0.25,2.0))*fn*1.5)*0.7;
 col=mix(col,mix(vec3(0.93,0.96,0.97),vec3(0.16,0.15,0.13),uNight),clamp(foam*uFoam,0.0,0.85));
 gl_FragColor=vec4(col,1.0);
#include <fog_fragment>
}`});
 // akan su (perde / jet): uv.x çevre, uv.y akış (0 üst → 1 alt). Kayan çizgili gürültü.
 const flowMat=new THREE.ShaderMaterial({fog:true,transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:Object.assign(THREE.UniformsUtils.merge([THREE.UniformsLib.fog]),{uT:{value:0},uA:{value:0.6}}),
  vertexShader:`varying vec2 vUv;varying vec3 vW;varying vec3 vN;\n#include <fog_pars_vertex>\nvoid main(){vUv=uv;vec4 w=modelMatrix*vec4(position,1.0);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);vec4 mvPosition=viewMatrix*w;gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}`,
  fragmentShader:`uniform float uT,uA,uNight;varying vec2 vUv;varying vec3 vW;varying vec3 vN;
#include <fog_pars_fragment>
float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
void main(){float s=vn(vec2(vUv.x*40.0,vUv.y*6.0-uT*5.0))*0.6+vn(vec2(vUv.x*90.0,vUv.y*14.0-uT*9.0))*0.4;
 float edge=smoothstep(0.0,0.06,vUv.y)*(1.0-smoothstep(0.82,1.0,vUv.y)*0.6);
 float brk=smoothstep(0.25,0.75,vUv.y);                       // aşağıda damlalara ayrışır
 float a=uA*edge*mix(0.55+0.45*s,smoothstep(0.35,0.75,s),brk);
 vec3 V=normalize(cameraPosition-vW);float f=pow(1.0-abs(dot(normalize(vN),V)),2.0);
 vec3 col=mix(vec3(0.70,0.80,0.84),vec3(0.95,0.98,1.0),0.5*s+0.5*f);
 col*=mix(vec3(1.0),vec3(0.17,0.15,0.12),uNight);                 // gece: fenerlerin sıcak yansıması kadar, beyaz parlamaz
 gl_FragColor=vec4(col,clamp(a*(0.75+0.5*f)*(1.0-0.35*uNight),0.0,0.95));
#include <fog_fragment>
}`});
 SP_WATER.mats.push(poolMat,flowMat);
 {const flowAcc=new Acc('fnt_flow');
  for(const f of FW){
   // havuz suyu (ayrı mesh: merkez uniform'u farklı)
   const pm=poolMat.clone();pm.uniforms=poolMat.uniforms;   // uniforms paylaşımı yerine her çeşmeye kopya:
   pm.uniforms=THREE.UniformsUtils.clone(poolMat.uniforms);pm.uniforms.uZen.value=SKY_ZENITH;pm.uniforms.uHor.value=SKY_HORIZON;pm.uniforms.uSun.value=SUN_DIR;
   pm.uniforms.uC.value.set(f.x,-f.y);pm.uniforms.uRing.value.set(4.25,1.0,2.05);SP_WATER.mats.push(pm);
   const wg=new THREE.RingGeometry(1.95,FR-0.44,64,3);wg.rotateX(-PI/2);const wm=new THREE.Mesh(wg,pm);wm.position.set(f.x,f.Z+0.3,-f.y);wm.receiveShadow=false;scene.add(wm);STATS.fnt_water=(STATS.fnt_water||0)+wg.index.count/3;
   // kaselerdeki su
   const km=pm.clone();km.uniforms=THREE.UniformsUtils.clone(pm.uniforms);km.uniforms.uZen.value=SKY_ZENITH;km.uniforms.uHor.value=SKY_HORIZON;km.uniforms.uSun.value=SUN_DIR;km.uniforms.uRing.value.set(1.15,1,0.3);km.uniforms.uFoam.value=0.6;SP_WATER.mats.push(km);
   for(const [r0,r1,z] of [[0.36,f.B1-0.08,f.ZB+0.1],[0.13,f.B2-0.04,f.Z2+0.03]]){const g=new THREE.RingGeometry(r0,r1,40,1);g.rotateX(-PI/2);const mm=new THREE.Mesh(g,km);mm.position.set(f.x,f.Z+z,-f.y);scene.add(mm);}
   // 1) küçük kaseden büyük kaseye düşen perde (silindirik, hafif genişleyen)
   {const N=40,M=8,r0=f.B2+0.06,r1=f.B2+0.32,z0=f.Z+f.Z2+0.06,z1=f.Z+f.ZB+0.1;
    for(let i=0;i<N;i++)for(let j=0;j<M;j++){const a0=i/N*TAU,a1=(i+1)/N*TAU,t0=j/M,t1=(j+1)/M;const rr=t=>lerp(r0,r1,Math.pow(t,0.6)),zz=t=>lerp(z0,z1,t*t*0.35+t*0.65);
     const P=(a,t)=>[f.x+rr(t)*Math.cos(a),zz(t),-(f.y+rr(t)*Math.sin(a))];
     flowAcc.quad(P(a0,t0),P(a1,t0),P(a1,t1),P(a0,t1),0xffffff,[i/N,t0,(i+1)/N,t0,(i+1)/N,t1,i/N,t1]);}}
   // 2) maskaron ağızlarından havuza yay çizen jetler (şerit: iki dik düzlem)
   for(const [ox,oy,oz,ca,sa] of f.mouths){const v0=1.25,g=9.81,vz=0.6,M=14;
    const zE=f.Z+0.3;const T=(vz+Math.sqrt(vz*vz+2*g*(oz-zE)))/g;const pts=[];for(let j=0;j<=M;j++){const t=j/M*T;pts.push([ox+ca*v0*t,oy+sa*v0*t,oz+vz*t-0.5*g*t*t]);}
    for(const w of [[-sa,ca,0],[0,0,1]])for(let j=0;j<M;j++){const p=pts[j],q=pts[j+1],wd=lerp(0.035,0.09,j/M);
     const A=[p[0]-w[0]*wd,p[2]-w[2]*wd,-(p[1]-w[1]*wd)],B=[p[0]+w[0]*wd,p[2]+w[2]*wd,-(p[1]+w[1]*wd)],C=[q[0]+w[0]*wd,q[2]+w[2]*wd,-(q[1]+w[1]*wd)],D=[q[0]-w[0]*wd,q[2]-w[2]*wd,-(q[1]-w[1]*wd)];
     flowAcc.quad(A,B,C,D,0xffffff,[0,j/M,1,j/M,1,(j+1)/M,0,(j+1)/M]);}}
   // 3) tepe fıskiyesi: yukarı ince sütun + şemsiye biçimli düşüş (küçük kaseye)
   {const N=20,M=10,z0=f.Z+f.Z2+0.38,H=1.15;
    const prof=t=>{const up=t<0.35;const tt=up?t/0.35:(t-0.35)/0.65;return up?[0.03+0.02*tt,z0+H*Math.sin(tt*PI/2)]:[0.05+0.75*Math.sin(tt*PI/2),z0+H*Math.cos(tt*PI/2*1.0)*1.0-0.42*tt*tt];};
    for(let i=0;i<N;i++)for(let j=0;j<M;j++){const a0=i/N*TAU,a1=(i+1)/N*TAU,t0=j/M,t1=(j+1)/M,p0=prof(t0),p1=prof(t1);
     const P=(a,p)=>[f.x+p[0]*Math.cos(a),p[1],-(f.y+p[0]*Math.sin(a))];
     flowAcc.quad(P(a0,p0),P(a1,p0),P(a1,p1),P(a0,p1),0xffffff,[i/N,t0*0.9,(i+1)/N,t0*0.9,(i+1)/N,t1*0.9,i/N,t1*0.9]);}}
  }
  const m=flowAcc.mesh(flowMat,false,false);if(m)m.renderOrder=6;}
 // gece koyulaşması: tüm su malzemeleri motorun paylaşılan uNight uniform'unu görür (klonlar değer kopyaladığı için sonradan bağlanır)
 {const un=(typeof NIGHT!=='undefined')?NIGHT.U.uNight:{value:0};for(const m of SP_WATER.mats)if(m.uniforms)m.uniforms.uNight=un;}

 /* ===================== 3) JUBILÄUMSSÄULE ===================== */
 const sAcc={stone:new Acc('col_stone'),bronze:new Acc('col_bronze'),relief:new Acc('col_relief'),fig:new Acc('col_fig')};
 const sBronze=patina(0x263632,0x3f6157,0x6c9c88,0.85,3.2);
 const sBronzeD=patina(0x232a28,0x3a4744,0x5b8475,0.5,4);       // başlık: daha koyu (fotoğraf)
 {const [cx,cy]=SP_POS.column,R=SP_POS.colRot;
  let gmax=-1e9;for(let a=0;a<16;a++)for(const rr of [0,4,8]){gmax=Math.max(gmax,hAt(cx+rr*Math.cos(a/16*TAU),cy+rr*Math.sin(a/16*TAU)));}
  const Z=gmax;const m=MT(cx,cy,Z,R);
  const GR=stoneFn(0x8f8b84,0.06,1.1),GRL=stoneFn(0x9c988f,0.05,1.1),GRD=stoneFn(0x7d7a74,0.06,1.1);
  const sq=(prof,col)=>sAcc.stone.add(plathe(prof,4,0),m,col);
  // platform (15.6 m kare, tek alçak basamak) — araziye gömülü
  sq([[7.8,-0.5],[7.8,0.12],[0,0.12]],GRD);
  // alt basamaklar (3) + kaide gövdesi + rölyef bant (girintili) + korniş + üst döşeme
  sq([[4.5,0.0],[4.5,0.37],[4.25,0.37],[4.25,0.62],[4.0,0.62],[4.0,0.87],[3.62,0.87],[3.62,0.95],[3.55,1.0],[3.55,1.9],[3.48,1.92],[3.48,2.95],[3.6,2.98],[3.66,3.05],[3.8,3.12],[3.8,3.25],[3.6,3.3],[3.6,3.7],[0,3.7]],GR);
  // rölyef bantları (bronz, dört yüz): kaide gövdesinde 1.92..2.95, yüze 1 cm önde
  for(let k=0;k<4;k++){const a=R+k*PI/2,nx=Math.cos(a),ny=Math.sin(a),tx=-ny,ty=nx,d=3.49,hw=3.3;
   const P=(t,z)=>W(cx+nx*d+tx*t,cy+ny*d+ty*t,Z+z);sAcc.relief.quad(P(-hw,1.97),P(hw,1.97),P(hw,2.9),P(-hw,2.9),0xffffff,[0,0,1,0,1,1,0,1]);}
  // üst basamaklar (3) — köşelerde figür kaideleri
  sq([[3.25,3.7],[3.25,4.1],[2.85,4.1],[2.85,4.5],[2.45,4.5],[2.45,4.9],[0,4.9]],GRL);
  for(const [sx,sy] of [[1,1],[1,-1],[-1,1],[-1,-1]]){const ux=2.75,ex=Math.cos(R)*sx*ux-Math.sin(R)*sy*ux,ey=Math.sin(R)*sx*ux+Math.cos(R)*sy*ux;
   const mm=MT(cx+ex,cy+ey,Z,R);sAcc.stone.add(plathe([[0.55,3.7],[0.55,4.95],[0.6,5.0],[0.6,5.08],[0,5.08]],4,0),mm,GR);
   // ayakta bronz figür (2.3 m), dışa (köşeden dışarı) bakar
   const fa=Math.atan2(ey,ex);const fm=new THREE.Matrix4().compose(_p.set(cx+ex,Z+5.08,-(cy+ey)),_q.setFromEuler(_e.set(0,fa+PI/2,0)),_s.setScalar(2.3/1.75));
   const v=(sx+2*sy+3)%4;
   const arms=[{L:[[0.26,1.12,0.05],[0.12,1.02,0.2]],R:[[-0.24,1.1,0.06],[-0.1,1.02,0.2]]},{L:[[0.25,1.1,0.0],[0.27,0.85,0.08]],R:[[-0.2,1.18,0.16],[-0.05,1.32,0.18]]},
    {L:[[0.26,1.15,0.1],[0.12,1.25,0.22]],R:[[-0.25,1.08,0.02],[-0.28,0.82,0.06]]},{L:[[0.24,1.12,0.08],[0.06,1.0,0.18]],R:[[-0.26,1.12,0.02],[-0.3,0.9,0.1]]}][v];
   addParts(sAcc.fig,standingFigure({arms,hip:0.03*(v%2?1:-1)}),fm,sBronze);
   if(v===1)sAcc.fig.add(limb([-0.06,0.05,0.2],[-0.06,1.45,0.2],0.015,0.015,5),fm,sBronze);                 // asa
   if(v===2)sAcc.fig.add(new THREE.BoxGeometry(0.22,0.3,0.05).rotateX(-0.3).translate(0.08,1.12,0.24),fm,sBronze);   // tablet/kitap
  }
  // yazıt + bronz yazıt levhası olan gövde (die) 3.9 m, kaide pervazı, korniş
  sq([[2.2,4.9],[2.2,5.08],[2.08,5.15],[1.95,5.25],[1.95,8.0],[2.1,8.05],[2.2,8.15],[2.32,8.3],[2.32,8.45],[1.9,8.5],[0,8.5]],GRL);
  for(const k of [0,2]){const a=R+k*PI/2,nx=Math.cos(a),ny=Math.sin(a),tx=-ny,ty=nx,d=1.96,hw=1.25;
   const P=(t,z)=>W(cx+nx*d+tx*t,cy+ny*d+ty*t,Z+z);sAcc.relief.quad(P(-hw,5.9),P(hw,5.9),P(hw,7.5),P(-hw,7.5),0xffffff,[0,1.02,1,1.02,1,1.98,0,1.98]);}
  // sütun ayağı (torus+plinth) + bronz çelenk + gövde (granit, hafif entasis, 1.3 → 1.1 m) + bilezik
  {const mm=new THREE.Matrix4().makeTranslation(cx,Z,-cy);
   sAcc.stone.add(plathe([[1.1,8.5],[1.1,8.75],[0,8.75]],4,R),mm,GR);
   sAcc.stone.add(lathe([[0.98,8.75],[1.0,8.82],[0.96,8.92],[0.86,8.97],[0.88,9.05],[0.8,9.15],[0.67,9.22],[0.66,9.4],[0,9.4]],32),mm,GR);
   const sh=[];for(let i=0;i<=12;i++){const t=i/12;sh.push([0.655*(1-0.16*t)+0.02*Math.sin(t*PI),9.4+t*14.25]);}
   sAcc.stone.add(lathe([[0,9.4],...sh,[0,23.65]],28),mm,(x,y,z)=>{const n=vn3(x*0.6,y*0.25,z*0.6)*0.5+vn3(x*9,y*3,z*9)*0.5;return TC.set(0x8d8980).multiplyScalar(0.9+0.16*n);});
   // granit blok derzleri (gövde tamburları ~2.4 m)
   for(let i=1;i<6;i++){const zz=9.4+i*2.4,r=0.655*(1-0.16*(zz-9.4)/14.25)+0.022*Math.sin((zz-9.4)/14.25*PI);sAcc.stone.add(lathe([[r+0.003,zz-0.012],[r+0.003,zz+0.012]],28),mm,0x5f5c57);}
   // çelenk: kalın halka + 8 sarkan girland + kurdeleler (bronz)
   sAcc.bronze.add(new THREE.TorusGeometry(0.72,0.11,6,28).rotateX(PI/2).translate(0,9.5,0),mm,sBronze);
   for(let i=0;i<8;i++){const a0=i/8*TAU+R,a1=(i+1)/8*TAU+R;const pts=[];for(let j=0;j<=8;j++){const t=j/8,a=lerp(a0,a1,t),rr=0.8+0.12*Math.sin(t*PI);pts.push(new THREE.Vector3(rr*Math.cos(a),9.45-0.38*Math.sin(t*PI),-rr*Math.sin(a)));}
    sAcc.bronze.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),10,0.075,6,false),mm,sBronze);
    const a=a0;sAcc.bronze.add(ell([0.82*Math.cos(a),9.35,-0.82*Math.sin(a)],[0.05,0.22,0.03],5,4),mm,sBronze);}
   sAcc.stone.add(lathe([[0.57,23.6],[0.6,23.65],[0.6,23.75],[0.56,23.8]],28),mm,GR);
   // KORİNT BAŞLIK (koyu bronz): çan + iki sıra akantus + köşe volütleri + içbükey abak (3.1 m)
   const ZC=23.8;
   sAcc.bronze.add(lathe([[0.56,ZC],[0.6,ZC+0.4],[0.72,ZC+0.9],[0.92,ZC+1.4],[1.15,ZC+1.75],[0,ZC+1.75]],24),mm,sBronzeD);
   for(let row=0;row<2;row++)for(let i=0;i<8;i++){const a=(i+row*0.5)/8*TAU+R,h=row?1.3:0.85,z0=ZC+0.05+row*0.38,rb=row?0.64:0.58;
    const leaf=new THREE.CylinderGeometry(0.03,0.3,h,6,3,false,-1.25,2.5);const pa=leaf.attributes.position;
    for(let j=0;j<pa.count;j++){const y=pa.getY(j)+h/2,t=y/h;pa.setY(j,y);pa.setZ(j,pa.getZ(j)+0.1+0.45*t*t*t);}   // dışa kıvrılan uç
    leaf.computeVertexNormals();leaf.rotateY(PI/2);leaf.translate(rb,z0,0);leaf.rotateY(a);sAcc.bronze.add(leaf,mm,sBronzeD);}
   for(let i=0;i<4;i++){const a=R+PI/4+i*PI/2,ca=Math.cos(a),sa=Math.sin(a);
    sAcc.bronze.add(new THREE.TorusGeometry(0.2,0.08,6,12,PI*1.6).rotateY(PI/2).rotateY(a).translate(1.22*ca,ZC+1.55,-1.22*sa),mm,sBronzeD);
    sAcc.bronze.add(limb([0.75*ca,ZC+1.15,-0.75*sa],[1.2*ca,ZC+1.55,-1.2*sa],0.07,0.09,6),mm,sBronzeD);}
   // abak: köşeleri uzayan içbükey kare (2 katman)
   {const sh=new THREE.Shape();const N=24,pts=[];for(let i=0;i<4;i++){for(let j=0;j<N;j++){const t=j/N;const c0=[Math.cos(PI/4+i*PI/2),Math.sin(PI/4+i*PI/2)],c1=[Math.cos(PI/4+(i+1)*PI/2),Math.sin(PI/4+(i+1)*PI/2)];
      const R0=1.95,px=lerp(c0[0],c1[0],t)*R0,py=lerp(c0[1],c1[1],t)*R0,cut=0.16*Math.sin(t*PI);const mx=(c0[0]+c1[0])/2,my=(c0[1]+c1[1])/2,ml=Math.hypot(mx,my);pts.push(new THREE.Vector2(px-mx/ml*cut,py-my/ml*cut));}}
     sh.setFromPoints(pts);const eg=new THREE.ExtrudeGeometry(sh,{depth:0.32,bevelEnabled:false,curveSegments:2});eg.rotateX(-PI/2);eg.rotateY(R);eg.translate(0,ZC+1.75,0);sAcc.bronze.add(eg,mm,sBronzeD);
     const eg2=eg.clone();eg2.scale(0.93,0.5,0.93);eg2.translate(0,(ZC+2.07)*(1-0.5),0);sAcc.bronze.add(eg2,mm,sBronzeD);}
   // heykel kaidesi (yuvarlak bronz kaide) + 4 aslan
   const ZS=ZC+2.23;sAcc.bronze.add(lathe([[0.95,ZS],[0.95,ZS+0.12],[0.8,ZS+0.2],[0.72,ZS+0.45],[0.8,ZS+0.52],[0,ZS+0.52]],24),mm,sBronze);
   for(let i=0;i<4;i++){const a=R+PI/4+i*PI/2,lm=new THREE.Matrix4().compose(_p.set(cx+0.72*Math.cos(a),Z+ZS+0.12,-(cy+0.72*Math.sin(a))),_q.setFromEuler(_e.set(0,a+PI/2,0)),_s.setScalar(1.05));addParts(sAcc.fig,lion(),lm,sBronze);}
   // CONCORDIA (≈3.3 m): kanatlar yukarı-geriye açık, sol kol öne uzanmış (çelenk), sağ kol aşağıda (palmiye dalı)
   {const ZF=ZS+0.52,sc=3.3/1.75;const face=R+PI;         // yüz: Neues Schloss'a değil Königsbau'ya mı? fotoğraflarda belirsiz → Königstraße/Königsbau yönü (TAHMİN)
    const cm=new THREE.Matrix4().compose(_p.set(cx,Z+ZF,-cy),_q.setFromEuler(_e.set(0,face+PI/2,0)),_s.setScalar(sc));
    const arms={L:[[0.33,1.3,0.12],[0.5,1.36,0.4]],R:[[-0.25,1.12,0.06],[-0.27,0.88,0.14]]};
    const parts=standingFigure({detail:2,arms,hip:0.035,diadem:true});
    // pelerin (arkadan omuzlardan dizlere, kıvrımlı)
    parts.push(robe([[0.215,0.35],[0.245,0.6],[0.25,0.9],[0.24,1.15],[0.235,1.3],[0.215,1.42]],28,0.78,y=>0.08*clamp(1-y/1.4,0,1)+0.02,{phi0:PI*0.55,phiL:PI*0.9,ph:1.3}));
    // önde çapraz kumaş kuşağı + diz kıvrımı (kontrpost: sol diz önde)
    parts.push(new THREE.TorusGeometry(0.2,0.025,4,20,PI).rotateZ(0.5).rotateY(PI/2).rotateY(-PI/2).translate(0.01,1.18,0.01));
    // çelenk (sol el) + palmiye dalı (sağ el)
    parts.push(new THREE.TorusGeometry(0.13,0.028,6,16).rotateX(0.3).translate(0.53,1.3,0.5));
    for(let i=0;i<10;i++){const a=i/10*TAU;parts.push(ell([0.53+0.13*Math.cos(a),1.3+0.13*Math.sin(a)*0.96,0.5+0.04*Math.sin(a)],[0.04,0.025,0.02,0,a],4,3));}
    parts.push(limb([-0.27,0.86,0.16],[-0.34,0.2,0.3],0.012,0.01,5));for(let i=0;i<7;i++){const t=i/7;parts.push(ell([-0.27-0.07*t,0.84-0.6*t,0.16+0.14*t],[0.07,0.015,0.02,0,0.9],4,3),ell([-0.27-0.07*t,0.84-0.6*t,0.16+0.14*t],[0.07,0.015,0.02,0,-0.9],4,3));}
    // kanatlar: sırtta kök, yukarı ve geriye (≈2.1 birim uzun)
    for(const sd of [1,-1])parts.push(...wingParts(sd,1.3));
    addParts(sAcc.fig,parts,cm,sBronze);}
  }
  // taş babalar (granit, kare platform 11.7 m) + aralarında zincir
  {const hw=5.85,N=5,bol=[];for(let i=0;i<4;i++)for(let j=0;j<N;j++){const t=-hw+j*2*hw/N;const loc=[[t,-hw],[hw,t],[-t,hw],[-hw,-t]][i];bol.push(loc);}
   const bg=lathe([[0.17,-0.3],[0.17,0.62],[0.14,0.66],[0.15,0.72],[0.12,0.82],[0.06,0.87],[0,0.88]],10);
   const cr=Math.cos(R),sr=Math.sin(R),WP=l=>[cx+cr*l[0]-sr*l[1],cy+sr*l[0]+cr*l[1]];
   const chainC=0x2c2d2e;
   bol.forEach((l,i)=>{const p=WP(l),z=Math.max(Z+0.12,hAt(p[0],p[1]));sAcc.stone.add(bg,new THREE.Matrix4().makeTranslation(p[0],z,-p[1]),GRL);
    const q=WP(bol[(i+1)%bol.length]),zq=Math.max(Z+0.12,hAt(q[0],q[1]));const pts=[];for(let j=0;j<=10;j++){const t=j/10;pts.push(new THREE.Vector3(lerp(p[0],q[0],t),lerp(z,zq,t)+0.66-0.32*Math.sin(t*PI),-lerp(p[1],q[1],t)));}
    sAcc.bronze.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),12,0.022,4,false),null,()=>TC.set(chainC));});}
  SP_COLLIDERS.push([cx,cy,4.7]);
 }
 // rölyef + yazıt dokusu: v 0..1 = rölyef bandı (yürüyen asker/figür alayı), v 1..2 = yazıt levhası
 const reliefTex=(()=>{const c=mkCv(1024,512),x=c.getContext('2d');
  // üst yarı (v 1..2 → canvas üst): yazıt levhası (yeşil patineli bronz plaka, kabartma harfler)
  x.fillStyle='#3a5a51';x.fillRect(0,0,1024,256);x.strokeStyle='#6f9a8a';x.lineWidth=10;x.strokeRect(14,14,996,228);
  x.fillStyle='#87ab9c';x.textAlign='center';x.font='bold 44px serif';
  // NOT: tam yazıt metni okunamadı; fotoğrafta yalnızca "WILHELM" seçilebiliyor → diğer satırlar soyut harf blokları
  x.fillText('KÖNIG WILHELM',512,120);for(const [y,w] of [[58,560],[176,700],[214,480]]){for(let i=0;i<w/26;i++){x.fillRect(512-w/2+i*26,y-14,18,24);}}
  // alt yarı: rölyef bandı — koyu bronz zemin, figür silüetleri (atlılar/askerler, abartısız)
  const g=x.createLinearGradient(0,256,0,512);g.addColorStop(0,'#2e3a36');g.addColorStop(1,'#1f2826');x.fillStyle=g;x.fillRect(0,256,1024,256);
  let s=7;const rnd=()=>{s=(s*16807)%2147483647;return s/2147483647;};
  for(let i=0;i<90;i++){const fx=rnd()*1024,h=110+rnd()*70,y0=500,hor=rnd()<0.2;
   x.fillStyle=`rgba(${80+rnd()*40},${110+rnd()*40},${100+rnd()*30},0.9)`;
   if(hor){x.beginPath();x.ellipse(fx,y0-70,46,26,0,0,TAU);x.fill();x.fillRect(fx-36,y0-60,8,60);x.fillRect(fx+28,y0-60,8,60);x.beginPath();x.ellipse(fx+46,y0-100,14,26,0.6,0,TAU);x.fill();x.fillRect(fx-8,y0-150,16,60);x.beginPath();x.arc(fx,y0-158,10,0,TAU);x.fill();}
   else{x.fillRect(fx-9,y0-h+22,18,h*0.55);x.fillRect(fx-7,y0-h*0.45,6,h*0.45);x.fillRect(fx+1,y0-h*0.45,6,h*0.45);x.beginPath();x.arc(fx,y0-h+12,11,0,TAU);x.fill();
    if(rnd()<0.5){x.fillRect(fx+8,y0-h-10,3,h*0.7);}}}
  x.fillStyle='rgba(20,28,26,0.35)';for(let i=0;i<1024;i+=4)x.fillRect(i,256,1,256*rnd()*0.3);
  return ctex(c);})();
 const mRelief=new THREE.MeshStandardMaterial({map:reliefTex,bumpMap:reliefTex,bumpScale:0.04,roughness:0.5,metalness:0.4,polygonOffset:true,polygonOffsetFactor:-2});
 {const g=sAcc.relief.geo();const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setY(i,uv.getY(i)*0.5);const m=new THREE.Mesh(g,mRelief);m.receiveShadow=true;scene.add(m);STATS.col_relief=uv.count/3;}
 sAcc.stone.mesh(mStone);sAcc.bronze.mesh(mBronze);sAcc.fig.mesh(mBronze);

 /* ===================== 4) BANKLAR, ÇÖP KUTULARI, BABALAR, FENERLER (instancing) ===================== */
 const inst=(geo,mat,list,cast=true)=>{if(!list.length)return null;const im=new THREE.InstancedMesh(geo,mat,list.length);const mm=new THREE.Matrix4();
  list.forEach((o,i)=>{mm.compose(_p.set(o[0],o[2],-o[1]),_q.setFromEuler(_e.set(0,o[3]||0,0)),_s.set(1,1,1));im.setMatrixAt(i,mm);});
  im.castShadow=cast;im.receiveShadow=true;geo.computeBoundingSphere();
  let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9,z0=1e9,z1=-1e9;for(const o of list){x0=Math.min(x0,o[0]);x1=Math.max(x1,o[0]);y0=Math.min(y0,o[2]);y1=Math.max(y1,o[2]);z0=Math.min(z0,-o[1]);z1=Math.max(z1,-o[1]);}
  im.geometry=geo.clone();im.geometry.boundingSphere=new THREE.Sphere(new THREE.Vector3((x0+x1)/2,(y0+y1)/2,(z0+z1)/2),Math.hypot(x1-x0,y1-y0,z1-z0)/2+geo.boundingSphere.radius+1);
  scene.add(im);STATS['inst_'+(Object.keys(STATS).length)]=list.length*(geo.index?geo.index.count/3:geo.attributes.position.count/3);return im;};
 const toG=(acc)=>{const g=acc.geo();return g;};
 // --- bank B ("Stuttgart" tipi): kavisli dökme demir ayaklar, çıtalı oturak + sırt. Yerel: +Z = önü (bakılan yön), uzunluk X
 const benchB=(()=>{const A=new Acc('benchB'),L=1.75,woodF=(i)=>{const c=new THREE.Color(0x9e9486).multiplyScalar(0.88+0.2*jit(i*3.1));return c;};
  for(let i=0;i<5;i++){const z=0.2-i*0.095;A.add(new THREE.BoxGeometry(L,0.035,0.075).translate(0,0.44-i*0.006,z),null,woodF(i));}
  for(let i=0;i<4;i++){const t=i/3;A.add(new THREE.BoxGeometry(L,0.075,0.03).rotateX(-0.28).translate(0,0.55+t*0.27,-0.2-t*0.08),null,woodF(i+7));}
  for(const sx of [-0.7,0.7]){const IR=0x2d2c2a;
   const arc=new THREE.EllipseCurve(0,0,0.3,0.36,0,PI,false);const pts=arc.getPoints(10).map(p=>new THREE.Vector3(sx,p.y*1.0+0.02,p.x*0.9));
   A.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),8,0.022,4,false),null,IR);
   A.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(sx,0.38,-0.05),new THREE.Vector3(sx,0.46,-0.22),new THREE.Vector3(sx,0.62,-0.25),new THREE.Vector3(sx,0.88,-0.31)]),6,0.02,4,false),null,IR);
   A.add(new THREE.BoxGeometry(0.035,0.03,0.48).translate(sx,0.41,0.0),null,IR);
   for(const z of [0.27,-0.27])A.add(new THREE.BoxGeometry(0.06,0.015,0.08).translate(sx,0.008,z),null,IR);}
  return A.geo();})();
 // --- bank A (geniş klasik): düz geniş çıtalar, dik sırt, siyah demir ayak (fotoğraf 1, sol)
 const benchA=(()=>{const A=new Acc('benchA'),L=2.1,woodF=(i)=>new THREE.Color(0xa69b8c).multiplyScalar(0.86+0.2*jit(i*5.3)),IR=0x2a2a29;
  for(let i=0;i<4;i++)A.add(new THREE.BoxGeometry(L,0.04,0.1).translate(0,0.45,0.17-i*0.12),null,woodF(i));
  for(let i=0;i<4;i++)A.add(new THREE.BoxGeometry(L,0.11,0.035).rotateX(-0.12).translate(0,0.56+i*0.125,-0.25-i*0.015),null,woodF(i+9));
  for(const sx of [-0.85,0.85]){A.add(new THREE.BoxGeometry(0.06,0.44,0.06).translate(sx,0.22,0.18),null,IR);A.add(new THREE.BoxGeometry(0.06,0.95,0.06).rotateX(-0.12).translate(sx,0.47,-0.24),null,IR);
   A.add(new THREE.BoxGeometry(0.05,0.05,0.5).translate(sx,0.42,-0.02),null,IR);A.add(new THREE.BoxGeometry(0.09,0.03,0.6).translate(sx,0.015,-0.02),null,IR);}
  return A.geo();})();
 // --- çöp kutusu (koyu gri silindir, kubbe kapak, ön açıklık)
 const binG=(()=>{const A=new Acc('bin'),C=0x3a3a3c;A.add(lathe([[0,0.0],[0.25,0.0],[0.25,0.03],[0.235,0.05],[0.235,0.8],[0.25,0.82],[0.25,0.86],[0.21,0.93],[0.12,0.97],[0,0.98]],16),null,(x,y,z)=>TC.set(C).multiplyScalar(0.9+0.15*vn3(x*20,y*20,z*20)));
  A.add(new THREE.CylinderGeometry(0.236,0.236,0.12,12,1,true,-0.7,1.4).translate(0,0.75,0),null,0x0d0d0e);         // ağız (koyu)
  A.add(new THREE.BoxGeometry(0.16,0.07,0.01).translate(0,0.55,0.24),null,0x8a8a86);return A.geo();})();
 // --- yaya babası (koyu gri metal, ~1 m, yuvarlak tepe)
 const bolG=(()=>{const A=new Acc('bol');A.add(lathe([[0.065,-0.1],[0.065,0.93],[0.05,0.98],[0,1.0]],10),null,0x45474a);A.add(lathe([[0.067,0.82],[0.067,0.86]],10),null,0x9a9c9e);return A.geo();})();
 // --- fener: ince koyu direk + beyaz küre (3.8 m) ; ayrı küre mesh (parlak)
 const lampG=(()=>{const A=new Acc('lamp');A.add(lathe([[0.11,0],[0.11,0.12],[0.08,0.18],[0.06,0.6],[0.05,3.4],[0.07,3.45],[0.07,3.55],[0.045,3.6]],10),null,0x35373a);return A.geo();})();
 const globeG=new THREE.SphereGeometry(0.22,14,10).translate(0,3.78,0);
 const mInst=new THREE.MeshStandardMaterial({vertexColors:true,roughness:0.75,metalness:0.1});
 const mGlobe=new THREE.MeshStandardMaterial({color:0xf4f4f0,emissive:0xfff6e6,emissiveIntensity:0.18,roughness:0.25,metalness:0});
 if(typeof NIGHT!=='undefined')NIGHT.emissiveAtNight(mGlobe,0xffd9a8,2.2,'lamps');
 {const bA=[],bB=[],bins=[];let i=0;
  for(const [x,y,a] of SP_LAYOUT.benches){if(Math.hypot(x-PV.x,y-PV.y)<7.2)continue;const z=hAt(x,y),rot=a+PI/2;            // rot: yerel +Z = a yönü
   const nearPav=Math.hypot(x-PV.x,y-PV.y)<16;(nearPav||jit(i*7.7)<0.25?bA:bB).push([x,y,z,rot]);SP_COLLIDERS.push([x,y,0.75]);
   if(i%2===0){const s=jit(i*3.3)<0.5?1:-1,L=1.35;const bx=x+s*L*Math.cos(a+PI/2),by=y+s*L*Math.sin(a+PI/2);bins.push([bx,by,hAt(bx,by),rot]);SP_COLLIDERS.push([bx,by,0.3]);}i++;}
  inst(benchA,mWood,bA);inst(benchB,mWood,bB);inst(binG,mInst,bins);
  // babalar (yol ağızları; TAHMİN: ana çapraz yolların park dışına açıldığı uçlar)
  const bol=[];for(const [x,y,a] of [[-170.5,138.6,-0.55],[-20.2,140.0,0.6],[-178.5,52.2,0.55],[-42.6,20.5,-0.6],[-128.5,174,0.0]])for(const o of [-1.6,-0.55,0.55,1.6]){const bx=x+o*Math.cos(a),by=y+o*Math.sin(a);bol.push([bx,by,hAt(bx,by),0]);}
  inst(bolG,mInst,bol);
  // fenerler: çeşme halkalarında 2'şer (fotoğraf: çeşme önünde küre fener), merkez dairede 4 (TAHMİN)
  const lamps=[];for(const [fx,fy] of SP_POS.fountains)for(const a of [0.9,0.9+PI]){const r=11.0,x=fx+r*Math.cos(a),y=fy+r*Math.sin(a);lamps.push([x,y,hAt(x,y),0]);}
  for(let k=0;k<4;k++){const a=SP_POS.colRot+PI/4+k*PI/2,r=17.5,x=SP_POS.column[0]+r*Math.cos(a),y=SP_POS.column[1]+r*Math.sin(a);lamps.push([x,y,hAt(x,y),0]);}
  for(const l of lamps){SP_COLLIDERS.push([l[0],l[1],0.15]);STREET_LIGHTS.push({x:l[0],y:l[1],h:l[2]+3.78,type:'globe'});}
  inst(lampG,mInst,lamps);inst(globeG,mGlobe,lamps,false);
 }

 /* ===================== 5) ÇİM BORDÜRLERİ + ÇİÇEK TARHLARI ===================== */
 {const A=new Acc('curb'),CW=0.14,CH=0.11,CB=-0.12,CURB=stoneFn(0xc2c0ba,0.05,2.2);
  const ring=(pts)=>{const n=pts.length/2;for(let i=0;i<n;i++){const a=[pts[i*2],pts[i*2+1]],b=[pts[((i+1)%n)*2],pts[((i+1)%n)*2+1]],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<0.02)continue;
    // CCW: iç (çim) = sol; bordür çim tarafına 0..CW içeri
    const pv=[pts[((i-1+n)%n)*2],pts[((i-1+n)%n)*2+1]],nx2=[pts[((i+2)%n)*2],pts[((i+2)%n)*2+1]];
    const nrm=(p,q)=>{const l=Math.hypot(q[0]-p[0],q[1]-p[1])||1;return [-(q[1]-p[1])/l,(q[0]-p[0])/l];};
    const na=nrm(pv,a),nb=nrm(a,b),nc=nrm(b,nx2);const ma=[(na[0]+nb[0])/2,(na[1]+nb[1])/2],mb=[(nb[0]+nc[0])/2,(nb[1]+nc[1])/2];
    const la=Math.max(0.5,Math.hypot(...ma)),lb=Math.max(0.5,Math.hypot(...mb));
    const ai=[a[0]+ma[0]/la/la*CW,a[1]+ma[1]/la/la*CW],bi=[b[0]+mb[0]/lb/lb*CW,b[1]+mb[1]/lb/lb*CW];
    const ha=hAt(...a),hb=hAt(...b),hai=hAt(...ai),hbi=hAt(...bi);
    const c=CURB(a[0],0,a[1]);const cs=c.clone().multiplyScalar(0.86);
    // blok derzi: ~1 m'de bir koyu ince çizgi (renk sıçraması)
    A.quad(W(a[0],a[1],ha+CH),W(b[0],b[1],hb+CH),W(bi[0],bi[1],hbi+CH),W(ai[0],ai[1],hai+CH),c);              // üst
    A.quad(W(a[0],a[1],ha+CB),W(b[0],b[1],hb+CB),W(b[0],b[1],hb+CH),W(a[0],a[1],ha+CH),cs);                  // yol tarafı yüz
    A.quad(W(ai[0],ai[1],hai+CH),W(bi[0],bi[1],hbi+CH),W(bi[0],bi[1],hbi+0.02),W(ai[0],ai[1],hai+0.02),cs);}}; // çim tarafı
  for(const c of SP_LAYOUT.curbs)ring(c);
  // çeşme çim halkaları (r≈10.4 m dış sınır, DOP20) — CCW
  for(const [fx,fy] of SP_POS.fountains){const p=[];for(let i=0;i<96;i++){const a=i/96*TAU;p.push(fx+10.4*Math.cos(a),fy+10.4*Math.sin(a));}ring(p);}
  A.mesh(mStone,true,true);}
 // çiçek tarhı bitkileri: alfa kartlar (4 tür, tek atlas), çapraz iki düzlem, instancing
 {const S=256,c=mkCv(S*4,S),x=c.getContext('2d');let s=11;const rnd=()=>{s=(s*16807)%2147483647;return s/2147483647;};
  // 0: lavanta (mor başaklar + gri-yeşil yaprak)
  {const o=0;for(let i=0;i<46;i++){const bx=o+20+rnd()*(S-40),h=S*(0.45+rnd()*0.45),lean=(rnd()-0.5)*30;x.strokeStyle=`rgb(${110+rnd()*30},${125+rnd()*20},${100+rnd()*20})`;x.lineWidth=3;
    x.beginPath();x.moveTo(bx,S);x.quadraticCurveTo(bx+lean*0.3,S-h*0.5,bx+lean,S-h);x.stroke();
    for(let k=0;k<9;k++){const t=0.75+k*0.03;x.fillStyle=`rgb(${105+rnd()*40},${80+rnd()*30},${170+rnd()*40})`;x.beginPath();x.ellipse(bx+lean*t,S-h*t-4,5,7,0,0,TAU);x.fill();}}
   for(let i=0;i<60;i++){x.fillStyle=`rgb(${90+rnd()*30},${110+rnd()*25},${85+rnd()*20})`;x.beginPath();x.ellipse(o+10+rnd()*(S-20),S-rnd()*S*0.3,3,14,(rnd()-0.5),0,TAU);x.fill();}}
  // 1: pembe/kırmızı çiçekli çalı (gül/dahlia)
  {const o=S;for(let i=0;i<90;i++){x.fillStyle=`rgb(${45+rnd()*30},${75+rnd()*30},${35+rnd()*20})`;x.beginPath();x.ellipse(o+15+rnd()*(S-30),S-rnd()*S*0.7,9,6,rnd()*3,0,TAU);x.fill();}
   for(let i=0;i<26;i++){const cx=o+25+rnd()*(S-50),cy=S-S*(0.35+rnd()*0.4),r=7+rnd()*7;x.fillStyle=rnd()<0.6?`rgb(${215+rnd()*30},${100+rnd()*50},${150+rnd()*40})`:`rgb(${180+rnd()*40},${40+rnd()*30},${70+rnd()*30})`;
    x.beginPath();x.arc(cx,cy,r,0,TAU);x.fill();x.fillStyle='rgba(255,220,120,0.9)';x.beginPath();x.arc(cx,cy,r*0.25,0,TAU);x.fill();}}
  // 2: Pennisetum (tüylü krem başaklar, ince yapraklar) — fotoğraf 3
  {const o=2*S;for(let i=0;i<50;i++){const bx=o+S/2+(rnd()-0.5)*S*0.5,ang=(rnd()-0.5)*1.4;x.strokeStyle=`rgb(${100+rnd()*30},${115+rnd()*25},${70+rnd()*20})`;x.lineWidth=2;
    x.beginPath();x.moveTo(o+S/2+(rnd()-0.5)*20,S);x.quadraticCurveTo(bx,S*0.5,bx+Math.sin(ang)*S*0.4,S-S*0.55*Math.cos(ang*0.5));x.stroke();}
   for(let i=0;i<22;i++){const ang=(rnd()-0.5)*1.5,L=S*(0.55+rnd()*0.35),ex=o+S/2+Math.sin(ang)*L*0.75,ey=S-Math.cos(ang)*L;
    x.strokeStyle='rgba(150,150,110,1)';x.lineWidth=2;x.beginPath();x.moveTo(o+S/2,S);x.lineTo(ex,ey);x.stroke();
    x.fillStyle=`rgba(${190+rnd()*25},${180+rnd()*25},${150+rnd()*25},0.95)`;x.save();x.translate(ex,ey);x.rotate(ang);x.beginPath();x.ellipse(0,0,6,24,0,0,TAU);x.fill();x.restore();}}
  // 3: koyu yapraklı bitki (Heuchera/Canna, bordo-mor)
  {const o=3*S;for(let i=0;i<55;i++){const cx=o+20+rnd()*(S-40),cy=S-rnd()*S*0.55,r=12+rnd()*14;x.fillStyle=`rgb(${70+rnd()*35},${30+rnd()*20},${45+rnd()*25})`;
    x.beginPath();x.ellipse(cx,cy,r,r*0.7,rnd()*3,0,TAU);x.fill();x.strokeStyle='rgba(30,10,20,0.6)';x.lineWidth=1.5;x.beginPath();x.moveTo(cx-r*0.7,cy);x.lineTo(cx+r*0.7,cy);x.stroke();}}
  const tex=ctex(c);tex.anisotropy=4;
  const mPlant=new THREE.MeshStandardMaterial({map:tex,alphaTest:0.45,side:THREE.DoubleSide,roughness:0.85,metalness:0});
  // tür başına çapraz iki düzlem; uv atlas karesi
  const plantGeo=(k,w,h)=>{const A=new Acc('plant');for(const r of [0,PI/2]){const g=new THREE.PlaneGeometry(w,h);g.translate(0,h/2,0);const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setX(i,(k+uv.getX(i))/4);g.rotateY(r+0.4*k);A.add(g,null,0xffffff);}
   const g=A.geo();const n=g.attributes.normal;for(let i=0;i<n.count;i++)n.setXYZ(i,0,1,0);return g;};   // normaller yukarı → iki yüz de aydınlık
  const kinds=[[0,0.6,0.5],[1,0.65,0.5],[2,0.7,0.8],[3,0.55,0.38]],lists=[[],[],[],[]];
  const b=SP_LAYOUT.beds;for(let i=0;i<b.length;i+=2){const x=b[i],y=b[i+1];if(Math.hypot(x-PV.x,y-PV.y)<5)continue;
   // türler kümeler halinde (gürültü) — fotoğraf: lavanta + pembe + Pennisetum + koyu yaprak karışık bantlar
   const n=vn3(x*0.25,y*0.25,3.1),r=jit(i*1.37);const k=r<0.07?2:n<0.38?0:n<0.6?1:n<0.78?3:(r<0.5?0:1);lists[k].push([x,y,hAt(x,y)+0.08,jit(i*2.1)*TAU,0.8+0.45*jit(i*4.7)]);}
  kinds.forEach(([k,w,h])=>{const L=lists[k];if(!L.length)return;const g=plantGeo(k,w,h);const im=new THREE.InstancedMesh(g,mPlant,L.length),mm=new THREE.Matrix4();
   L.forEach((o,i)=>{mm.compose(_p.set(o[0],o[2]-0.05,-o[1]),_q.setFromEuler(_e.set(0,o[3],0)),_s.set(o[4],o[4]*(0.85+0.3*jit(i)),o[4]));im.setMatrixAt(i,mm);});
   im.castShadow=false;im.receiveShadow=true;g.computeBoundingSphere();g.boundingSphere=new THREE.Sphere(new THREE.Vector3(-90,hAt(-90,90),-90),130);scene.add(im);STATS['plants'+k]=L.length*8;});}

 /* ===================== 6) RÖGAR KAPAKLARI + YAĞMUR IZGARALARI (dekal) ===================== */
 {const c=mkCv(256,128),x=c.getContext('2d');x.fillStyle='rgba(0,0,0,0)';x.clearRect(0,0,256,128);
  // sol: yuvarlak rögar (döküm desen), sağ: ızgara
  x.fillStyle='#3b3a38';x.beginPath();x.arc(64,64,62,0,TAU);x.fill();x.strokeStyle='#5a5854';x.lineWidth=5;x.beginPath();x.arc(64,64,56,0,TAU);x.stroke();
  x.lineWidth=3;for(let r=12;r<52;r+=10){x.beginPath();x.arc(64,64,r,0,TAU);x.stroke();}for(let k=0;k<8;k++){x.beginPath();x.moveTo(64,64);x.lineTo(64+52*Math.cos(k*PI/4),64+52*Math.sin(k*PI/4));x.stroke();}
  x.fillStyle='#4a4844';x.fillRect(132,20,120,88);x.fillStyle='#151515';for(let i=0;i<9;i++)x.fillRect(140+i*12.5,28,7,72);
  const tex=ctex(c);const mD=new THREE.MeshStandardMaterial({map:tex,transparent:true,alphaTest:0.3,roughness:0.6,metalness:0.4,polygonOffset:true,polygonOffsetFactor:-4,depthWrite:false});
  const A=new Acc('decal');
  for(const [mx,my] of SP_LAYOUT.manholes){const z=hAt(mx,my)+0.012,r=0.33;A.quad(W(mx-r,my-r,z),W(mx+r,my-r,z),W(mx+r,my+r,z),W(mx-r,my+r,z),0xffffff,[0,0,0.5,0,0.5,1,0,1]);}
  SP_LAYOUT.grates.forEach((g,i)=>{if(i%2)return;const [gx,gy,a]=g,ca=Math.cos(a),sa=Math.sin(a),hl=0.36,hw=0.2,z=hAt(gx,gy)+0.012;
   const P=(u,v)=>W(gx+ca*u-sa*v,gy+sa*u+ca*v,z);A.quad(P(-hl,-hw),P(hl,-hw),P(hl,hw),P(-hl,hw),0xffffff,[0.52,0.15,1,0.15,1,0.85,0.52,0.85]);});
  const m=A.mesh(mD,false,true);if(m)m.renderOrder=3;}

 SP_WATER.ready=true;
 STATS.ms=Math.round(performance.now()-T0);let tot=0;for(const k in STATS)if(k!=='ms')tot+=STATS[k];STATS.total=Math.round(tot);
 LANDMARKS.stats.spDetail=STATS;
 if(renderer.shadowMap)renderer.shadowMap.needsUpdate=true;
}


/* =====================================================================================================
 SOKAK AYDINLATMASI + KÜÇÜK EKLER (landmark, Aralık 2026)
 - Königsbau önü uzun fener direkleri: Eren'in gece fotoğrafı 2e5676dd — ince gri direk (~8 m), tepede silindirik sıcak fener.
   Konum: kafe saksı sıralarının meydan tarafı (d≈18.5), ~22 m aralık. DOP20'de direk gölgesi seçilemedi → aralık/konum VARSAYIM (±3 m).
 - Yaya yönlendirme levhası direği: aynı fotoğraf (fenerin sağında, ışıklı kollu levhalar). Konum VARSAYIM.
 - Planie: çift kollu LED + yuvarlak beton baba sırası — Eren'in fotoğrafı 9d0347c6 (Neues Schloss güney köşesinden doğuya bakış).
   Direk 10 m (Charlottenplatz/Planie refüj lambalarıyla aynı tip). Konumlar fotoğraftan kabaca, EMİN DEĞİL.
 - Kunstmuseum kuzey dış merdiveni: basamak kotları DGM1'den (cephe boyunca 4.1 → 9.7 m); sahanlıklar DGM eğimi düzleşen yerlerde
   kendiliğinden çıkar. Genişlik 5.2 m (DGM kesitinde cephe önündeki düz bant). Basamak 0.16 m rıht (standart).
 - Kleiner Schlossplatz yuvarlak çiçek tarhı (−187, 60), r≈3 m (Eren'in fotoğrafı e2f6abf8: beyaz kenar çiçekleri, koyu iç).
===================================================================================================== */
{
 const jit=i=>{const v=Math.sin(i*12.9898+7.1)*43758.5453;return v-Math.floor(v);};
 function MB(){this.p=[];this.n=[];this.c=[];}
 MB.prototype.add=function(g,hex){g=g.index?g.toNonIndexed():g;if(!g.attributes.normal)g.computeVertexNormals();const pa=g.attributes.position.array,na=g.attributes.normal.array,col=new THREE.Color();
  for(let i=0;i<pa.length;i+=3){this.p.push(pa[i],pa[i+1],pa[i+2]);this.n.push(na[i],na[i+1],na[i+2]);if(typeof hex==='function')col.copy(hex(pa[i],pa[i+1],pa[i+2]));else col.set(hex);this.c.push(col.r,col.g,col.b);}};
 MB.prototype.quad=function(a,b,c,d,hex){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([...a,...b,...c,...a,...c,...d],3));g.computeVertexNormals();this.add(g,hex);};
 MB.prototype.mesh=function(mat,cast=true){if(!this.p.length)return null;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));g.computeBoundingSphere();const m=new THREE.Mesh(g,mat);m.castShadow=cast;m.receiveShadow=true;scene.add(m);return m;};
 const at=(g,x,y,z,rot)=>{if(rot)g.rotateY(rot);g.translate(x,z,-y);return g;};
 const MET=new MB(),LAN=new MB(),CON=new MB(),STN=new MB(),FLO=new MB(),SGN=new MB();
 const lanMat=new THREE.MeshStandardMaterial({vertexColors:true,color:0xffffff,emissive:0x000000,roughness:0.3});
 if(typeof NIGHT!=='undefined')NIGHT.emissiveAtNight(lanMat,0xffcf8a,2.4,'lamps');
 const ledMat=new THREE.MeshStandardMaterial({vertexColors:true,color:0xffffff,emissive:0x000000,roughness:0.4});
 if(typeof NIGHT!=='undefined')NIGHT.emissiveAtNight(ledMat,0xe8f0ff,2.6,'lamps');
 const K=KB_FRONT,kc=Math.cos(K.ang),ks=Math.sin(K.ang),UD=(u,d)=>[K.ox+u*kc+d*ks,K.oy+u*ks-d*kc];

 /* --- 1) Königsbau önü uzun fenerler (8 m) --- */
 const POLE=0x8d9195;
 const tallLamp=(x,y)=>{const z=hAt(x,y);
  MET.add(at(new THREE.LatheGeometry([[0.13,0],[0.13,0.35],[0.1,0.42],[0.075,0.9],[0.058,7.55],[0.07,7.6],[0.0,7.62]].map(p=>new THREE.Vector2(p[0],p[1])),10),x,y,z),POLE);
  LAN.add(at(new THREE.CylinderGeometry(0.1,0.1,0.55,12),x,y,z+7.9),0xfff3dc);                   // opal silindir fener
  MET.add(at(new THREE.CylinderGeometry(0.13,0.12,0.06,12),x,y,z+8.2),0x5d6064);                  // şapka
  MET.add(at(new THREE.CylinderGeometry(0.11,0.08,0.05,12),x,y,z+7.6),0x5d6064);
  STREET_LIGHTS.push({x,y,h:z+7.9,type:'warm'});SP_COLLIDERS.push([x,y,0.15]);};
 for(const u of [-58,-36,-14,8,30]){const p=UD(u,18.6);tallLamp(p[0],p[1]);}

 /* --- 2) yaya yönlendirme levhası (Königsbau önü, fenerin yanında) --- */
 {const p=UD(-47,18.8),x=p[0],y=p[1],z=hAt(x,y);
  MET.add(at(new THREE.CylinderGeometry(0.05,0.06,3.3,8),x,y,z+1.65),0x6e7175);
  const rows=[['Hauptbahnhof',0.0],['Altes Schloss',2.2],['Rathaus',2.6]];   // levha hedefleri VARSAYIM (fotoğrafta okunmuyor)
  rows.forEach(([t,a],k)=>{const zz=z+2.95-k*0.32,bw=0.95;const gg=new THREE.BoxGeometry(bw,0.22,0.03);gg.translate(bw/2+0.05,0,0);SGN.add(at(gg,x,y,zz,K.ang+a),0xffffff);
   SGN.add(at(new THREE.BoxGeometry(0.05,0.02,0.05),x,y,zz-0.12,0),0x6e7175);});
  SP_COLLIDERS.push([x,y,0.12]);}

 /* --- 3) Planie: çift kollu LED + yuvarlak beton babalar --- */
 {const T=PLANIE_TUNNEL,tx=Math.cos(T.ang),ty=Math.sin(T.ang),nx=-ty,ny=tx,PW=(u,d)=>[T.ox+tx*u+nx*d,T.oy+ty*u+ny*d];
  const dbl=(x,y,armA,h)=>{const z=hAt(x,y);MET.add(at(new THREE.CylinderGeometry(0.075,0.13,h,10),x,y,z+h/2),0x9a9ea2);
   for(const s of [-1,1]){const ex=x+s*1.75*Math.cos(armA),ey=y+s*1.75*Math.sin(armA);
    const arm=new THREE.CylinderGeometry(0.04,0.05,1.7,6);arm.rotateZ(Math.PI/2);arm.rotateY(-armA);MET.add(at(arm,x+s*0.85*Math.cos(armA),y+s*0.85*Math.sin(armA),z+h-0.05),0x9a9ea2);
    const box=new THREE.BoxGeometry(0.7,0.08,0.32);box.rotateY(-armA);MET.add(at(box,ex,ey,z+h-0.02),0x8a8e92);
    const lens=new THREE.BoxGeometry(0.6,0.012,0.24);lens.rotateY(-armA);LED_.add(at(lens,ex,ey,z+h-0.065),0xf4f7ff);
    STREET_LIGHTS.push({x:ex,y:ey,h:z+h-0.07,type:'led'});}
   SP_COLLIDERS.push([x,y,0.18]);};
  var LED_=new MB();
  for(const u of [64,96]){const p=PW(u,11.2);dbl(p[0],p[1],T.ang,10);}
  // babalar: yol kenarı boyunca, ~1.9 m aralık (fotoğraf: Ø≈0.45 m, ~0.6 m, yuvarlak tepe)
  const bol=new THREE.LatheGeometry([[0,0],[0.23,0],[0.23,0.45],[0.2,0.56],[0.12,0.62],[0,0.64]].map(p=>new THREE.Vector2(p[0],p[1])),12);
  for(let u=88;u<=104;u+=1.9){const p=PW(u,9.6),z=hAt(p[0],p[1]);CON.add(at(bol.clone(),p[0],p[1],z-0.02),(x,y)=>new THREE.Color(0xa8a49c).multiplyScalar(0.9+0.12*jit(u)));SP_COLLIDERS.push([p[0],p[1],0.25]);}
  // refüj çift kollu lambaları (tünel bölümünde çiziliyordu, STREET_LIGHTS'a yazılmamıştı)
  for(const uc of [22,58])for(const s of [-1,1]){const p=PW(uc,-0.15+s*1.75);STREET_LIGHTS.push({x:p[0],y:p[1],h:T.roadZ(uc)+0.13+9.92,type:'led'});}
  LED_.mesh(ledMat,false);}

 /* --- 4) Kunstmuseum kuzey dış merdiveni + korkuluk --- */
 {const E=[-234.8,57.7],Wc=[-259.8,72.7],Lf=Math.hypot(Wc[0]-E[0],Wc[1]-E[1]),t=[(Wc[0]-E[0])/Lf,(Wc[1]-E[1])/Lf],n=[-t[1],t[0]];   // n: cepheden dışarı (kuzey)
  const nn=(n[0]*0+n[1]*1)>0?n:[-n[0],-n[1]];
  const SW=(s,o)=>[E[0]+t[0]*s+nn[0]*o,E[1]+t[1]*s+nn[1]*o];
  const O0=0.35,O1=5.55,RISE=0.16;
  // profil: genişlik boyunca medyan, monoton artan
  const S=[];for(let s=-2;s<=Lf+1;s+=0.25){const v=[1.2,2.6,4.0].map(o=>hAt(...SW(s,o))).sort((a,b)=>a-b)[1];S.push([s,v]);}
  for(let i=1;i<S.length;i++)S[i][1]=Math.max(S[i][1],S[i-1][1]);
  const z0=S[0][1],zEnd=S[S.length-1][1],nStep=Math.floor((zEnd-z0)/RISE);
  const cross=zz=>{for(let i=1;i<S.length;i++)if(S[i][1]>=zz){const a=S[i-1],b=S[i],k=(zz-a[1])/Math.max(1e-6,b[1]-a[1]);return a[0]+(b[0]-a[0])*k;}return S[S.length-1][0];};
  const V=(s,o,z)=>{const w=SW(s,o);return [w[0],z,-w[1]];};
  const GR=k=>new THREE.Color(0x8b8984).multiplyScalar(0.92+0.1*jit(k*3.3));
  let sPrev=cross(z0+RISE*0.5);const rail=[];
  for(let k=1;k<=nStep;k++){const sA=sPrev,sB=k<nStep?cross(z0+RISE*(k+0.5)):S[S.length-1][0]-0.5,zt=z0+RISE*k;if(sB-sA<0.28&&k<nStep){continue;}
   // basış (üst) + rıht (ön, −s yönüne bakar) + dış yanak
   STN.quad(V(sA,O0,zt),V(sA,O1,zt),V(sB,O1,zt),V(sB,O0,zt),GR(k));
   STN.quad(V(sA,O1,zt-RISE-0.02),V(sA,O1,zt),V(sA,O0,zt),V(sA,O0,zt-RISE-0.02),new THREE.Color(0x6f6d69));
   STN.quad(V(sA,O1+0.3,zt+0.0),V(sB,O1+0.3,zt+0.0),V(sB,O1+0.3,Math.min(zt,hAt(...SW(sB,O1+0.3)))-0.3),V(sA,O1+0.3,Math.min(zt,hAt(...SW(sA,O1+0.3)))-0.3),0x9c9890);
   STN.quad(V(sA,O1,zt+0.02),V(sB,O1,zt+0.02),V(sB,O1+0.3,zt+0.02),V(sA,O1+0.3,zt+0.02),0xa9a59d);
   STN.quad(V(sA,O1,zt),V(sB,O1,zt),V(sB,O1,zt-1.2),V(sA,O1,zt-1.2),0x77756f);
   rail.push([sA+0.15,zt]);if(sB-sA>1.2)rail.push([sB-0.15,zt]);sPrev=sB;}
  // korkuluk: dış kenarda paslanmaz direkler (~1.5 m) + tutamak + iki ara lama (fotoğraf: metal, ince)
  const RH=1.0,oR=O1+0.15;let last=-1e9;
  for(const [s,z] of rail){if(s-last<1.45)continue;last=s;const w=SW(s,oR);MET.add(at(new THREE.CylinderGeometry(0.025,0.025,RH,6),w[0],w[1],z+RH/2),0xb9bec4);}
  for(let i=0;i<rail.length-1;i++){const [sa,za]=rail[i],[sb,zb]=rail[i+1];const a=SW(sa,oR),b=SW(sb,oR);
   for(const hh of [RH,RH*0.55,RH*0.15]){const L=Math.hypot(b[0]-a[0],b[1]-a[1],zb-za);if(L<0.01)continue;const g=new THREE.CylinderGeometry(hh===RH?0.025:0.012,hh===RH?0.025:0.012,L,6);
    const q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(b[0]-a[0],zb-za,-(b[1]-a[1])).normalize());g.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(q));
    g.translate((a[0]+b[0])/2,(za+zb)/2+hh,-(a[1]+b[1])/2);MET.add(g,0xb9bec4);}}
  LANDMARKS.stats.kmStairs=rail.length/2;}

 /* --- 5) Kleiner Schlossplatz yuvarlak çiçek tarhı --- */
 {const cx=-187,cy=60,R=3.0,z=hAt(cx,cy);
  STN.add(at(new THREE.LatheGeometry([[R-0.12,-0.2],[R-0.12,0.12],[R+0.06,0.14],[R+0.12,0.1],[R+0.12,-0.2]].map(p=>new THREE.Vector2(p[0],p[1])),40),cx,cy,z),0x9a968e);   // granit bordür
  FLO.add(at(new THREE.CircleGeometry(R-0.1,40).rotateX(-Math.PI/2),cx,cy,z+0.1),0x2c2418);                                                          // toprak
  const ico=new THREE.IcosahedronGeometry(1,0);
  for(let i=0;i<340;i++){const r=Math.sqrt(jit(i*1.37))*(R-0.25),a=jit(i*2.11)*Math.PI*2,x=cx+r*Math.cos(a),y=cy+r*Math.sin(a);const edge=r>R-0.85;
   const s=edge?0.11+0.04*jit(i):0.16+0.08*jit(i*3.7),g=ico.clone();g.scale(s,s*(edge?0.6:0.9),s);
   const col=edge?(jit(i*5.1)<0.8?0xe9e6dc:0xb7a2c8):(jit(i*5.1)<0.65?0x2f4a26:(jit(i*7.3)<0.5?0x6b3a6e:0x3d5a2c));
   FLO.add(at(g,x,y,z+0.12+s*0.4),col);}
  SP_COLLIDERS.push([cx,cy,R+0.1]);}

 MET.mesh(new THREE.MeshStandardMaterial({vertexColors:true,roughness:0.45,metalness:0.55}));
 LAN.mesh(lanMat,false);
 CON.mesh(new THREE.MeshStandardMaterial({vertexColors:true,roughness:0.9}));
 STN.mesh(new THREE.MeshStandardMaterial({vertexColors:true,roughness:0.85,side:THREE.DoubleSide}));
 FLO.mesh(new THREE.MeshLambertMaterial({vertexColors:true}),false);
 {const sgMat=new THREE.MeshStandardMaterial({vertexColors:true,color:0x3a3d40,emissive:0x000000,roughness:0.5});if(typeof NIGHT!=='undefined')NIGHT.emissiveAtNight(sgMat,0xffffff,0.6,'night');SGN.mesh(sgMat,false);}
 if(typeof NIGHT!=='undefined'&&NIGHT.rebuildLights)NIGHT.rebuildLights();
}
