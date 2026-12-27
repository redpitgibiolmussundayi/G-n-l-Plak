/* Zemin dokuları v2 (dokular ajanı): Ehrenhof granit plakları + sınıf dikişlerini doğal karıştırma.
   ground_detail.js'in applyGroundDetail() shader'ına eklenen GLSL parçaları. (terrain.js'ten önce yüklenir; ek bağlantı gerekmez.)
   Veri: assets/textures/ground_aux.png B kanalı kodu 0.06 = Ehrenhof (make_ground_class.py, schlossplatz_zones.json 'ehrenhof'). */

// Neues Schloss'un eksen açısı (DOP20 + LoD2'den ≈ -25°): plak ızgarası binalara paralel.
const GD2_PARS=`
// Ehrenhof / Schlossplatz granit plak: 1.5 x 0.75 m kaydırmalı dizi, 7 mm derz, plak başına ton, 14 m'de bir koyu granit şerit + ızgara.
// Döner: tonla çarpılacak çarpan (ortalama ≈ 1). Uzakta derz/ızgara ince detayları kendiliğinden silinir (fwidth).
vec3 gdEhr(vec2 wp,float dist){
  vec2 q=vec2(dot(wp,vec2(0.906,-0.423)),dot(wp,vec2(0.423,0.906)));
  vec2 fw=fwidth(q)+1e-4;float fwm=max(fw.x,fw.y);
  const float SL=1.5,SH=0.75;
  float row=floor(q.y/SH);
  float uu=(q.x+mod(row,3.0)*0.4)/SL;
  float colI=floor(uu);
  vec2 f=vec2(fract(uu)*SL,fract(q.y/SH)*SH);
  vec2 dd=min(f,vec2(SL,SH)-f);
  float vis=1.0-smoothstep(0.07,0.30,fwm);
  float jn=1.0-smoothstep(0.0035,0.0035+fwm*1.2,min(dd.x,dd.y));
  float h=gdHash(vec2(colI*1.37+row*0.71,row*2.13+colI*0.37));
  float h2=gdHash(vec2(colI*0.53+3.1,row*1.91+7.7));
  float k=0.93+0.14*h;
  k*=0.97+0.06*gdNoise(q*0.12+3.3);                       // büyük ölçek ton lekesi
  k*=1.0+(gdNoise(wp*34.0)-0.5)*0.10*(1.0-smoothstep(2.0,10.0,dist));   // granit benekleri
  // plak kenarı hafif pah: derzin yanında açık dudak
  float lip=1.0-smoothstep(0.0,0.03,min(dd.x,dd.y));
  k*=1.0+0.045*lip*vis;
  k=mix(k,k*0.50,jn*vis);
  // koyu granit şerit (Entwässerungsrinne) + ızgara yarıkları
  float bp=mod(q.y+4.0,14.0);
  float band=smoothstep(0.0,fw.y+0.01,bp)*(1.0-smoothstep(0.34,0.34+fw.y+0.01,bp));
  float slit=step(0.5,fract(q.x/0.036));
  float vis2=1.0-smoothstep(0.004,0.014,fw.x);
  float bandK=0.52*mix(1.0,0.72+0.55*slit,vis2*0.8);
  k=mix(k,bandK*(0.95+0.1*h2),band);
  float edge=(1.0-smoothstep(0.0,fw.y+0.012,abs(bp-0.0)-0.012))+(1.0-smoothstep(0.0,fw.y+0.012,abs(bp-0.34)-0.012));
  k=mix(k,k*1.18,clamp(edge,0.0,1.0)*vis*(1.0-band));
  return vec3(k);
}
// Doğal sınıf geçişi: sınıf ağırlıklarını ~1.1 m komşuluktan yumuşat, sonra gürültüyle eşikle → çakıl/taş sınırı
// cetvel çizgisi yerine düzensiz, iç içe geçen bir kenar olur.
vec2 gdDither(vec2 sb,float tot,vec2 wp){   // sb=(taş,çakıl) yumuşak ağırlık → (taş,çakıl) nihai
  float tt=sb.x/max(sb.x+sb.y,1e-4);
  float nn=gdNoise(wp*2.1)*0.55+gdNoise(wp*6.7+4.0)*0.45;
  tt=smoothstep(0.32,0.68,tt+(nn-0.5)*0.40);   // v3: genlik 0.75 -> 0.40 (Kleiner Schlossplatz kenarındaki beyaz dalgalı saçak azaltıldı)
  return vec2(tot*tt,tot*(1.0-tt));
}
float gdDitherF(float f,vec2 wp){
  // v3: Kleiner Schlossplatz dikişi — gürültü genliği 0.7 -> 0.30 ve kenar daraltıldı: koyu küp taş ile açık plak arasında yırtık/beyaz saçak yerine
  // kısa dalgalı, seçilebilir bir sınır (gerçekte Segmentbogen alanı çevre plaklardan bordürle ayrılır)
  float nn=gdNoise(wp*2.1+9.0)*0.55+gdNoise(wp*6.7+1.0)*0.45;
  return smoothstep(0.38,0.62,f+(nn-0.5)*0.30);
}
`;

/* ---- Çatı bağlantısı (buildings.js'e dokunmadan): buildings.js'ten SONRA yüklendiği için roofMat/roofs burada hazır. ----
   1) applyRoofDetail(roofMat): çatı malzeme dokuları (facade.js)   2) data/roof_colors.json'dan bina başına gerçek çatı rengi
   köşe özniteliği 'roofTint' olarak eklenir (köşe sayısı tutmazsa / veri yoksa sessizce atlanır). */
(function(){
  if(typeof roofMat==='undefined'||typeof roofs==='undefined'||typeof applyRoofDetail!=='function')return;
  try{
    const pos=roofs.geometry.attributes.position;const arr=[];let any=false;
    if(typeof triangulate==='function'&&typeof M!=='undefined'&&typeof ROOF_TINT_FOR==='function'){
      M.buildings.forEach((b,bi)=>{
        // ölçülmüş renk (gölgesiz) varsa parlaklık ipucu; yoksa (missing/shaded_only) çatı tipine göre varsayılan malzeme (facade.js ROOF_TINT_FOR)
        const t=ROOF_TINT(bi);const c=ROOF_TINT_FOR(b,(t[0]>=1&&t[1]>=1&&t[2]>=1)?null:t);any=true;
        for(const f of b.r){const pts=[];for(let k=0;k<f.length;k+=3)pts.push(new THREE.Vector3(f[k],f[k+1],f[k+2]+b.z));
          const n=triangulate(pts).tris.length*3;for(let k=0;k<n;k++)arr.push(c[0],c[1],c[2]);}
      });
    }
    applyRoofDetail(roofMat);
    if(any&&arr.length===pos.count*3)roofTintAttach(roofs.geometry,arr,roofMat);
    else if(any)console.warn('ROOF_TINT: köşe sayısı tutmadı ('+arr.length/3+' ≠ '+pos.count+'), çatı rengi atlandı');
  }catch(e){console.warn('Çatı detayı kurulamadı',e);}
})();

/* ---- Düz renkli büyük duvarlar için yedek sıva (Königsbau yan duvarı vb.) ----
   umgebung.js / schlossplatz.js bu dosyadan SONRA yüklenir. Sayfa yüklenince: (1) umgebung düz sıva malzemesi, (2) doku taşımayan köşe-renkli
   büyük landmark mesh'leri (Lambert/Standard, vertexColors, map yok, >20k köşe) için applyPlasterDetail uygulanır. Yalnız dikey yüzeylere etki eder
   (normal.y maskesi) ve çarpan ortalama ≈1 olduğundan renk değişmez, yalnız tane/leke/yağmur izi/zemin kiri eklenir.
   Kalıcı çözüm: landmark ajanı malzemesini kurarken doğrudan applyPlasterDetail(mat) çağırabilir. ?noplaster ile kapatılır. */
(function(){
  if(typeof applyPlasterDetail!=='function'||/[?&]noplaster/.test(location.search))return;
  function run(){
    try{
      if(typeof UMG!=='undefined'&&UMG.mesh&&UMG.mesh.plaster)applyPlasterDetail(UMG.mesh.plaster.material);
      scene.traverse(o=>{
        const m=o.isMesh&&o.material;if(!m||Array.isArray(m)||!m.vertexColors||m.map)return;
        if(!(m.isMeshLambertMaterial||m.isMeshStandardMaterial)||m===roofMat||o===walls||o===roofs)return;
        if(o.geometry.attributes.position.count<20000||!o.geometry.attributes.normal)return;
        if(o.material.transparent||o.material.isMeshBasicMaterial)return;
        applyPlasterDetail(m);
      });
    }catch(e){console.warn('Sıva yedek dokusu uygulanamadı',e);}
  }
  if(document.readyState==='complete')setTimeout(run,0);else window.addEventListener('load',()=>setTimeout(run,0));
})();
