// Stuttgart Open World — zemin: "temiz zemin" yakın mesafe sistemi (dokular ajanı)
// Fikir: DOP20 fotoğrafı uzakta kalır. Yakında (≈0–55 m) zemin, fotoğraftan çıkarılmış SINIF maskesine göre
// prosedürel gerçek dokularla çizilir (Pflaster, çim, çakıl yol, asfalt). Fotoğrafın rengi yalnızca
// düşük frekanslı TON olarak (gölgeleri ve şemsiye/masa/araba/insan lekeleri silinmiş, ~2.5 m bulanık) katılır.
// 55–90 m arası yumuşak geçiş; 90–180 m arası lekeli/gölgeli pikseller hâlâ tondan gelir; ötesi saf fotoğraf.
// Veri (motor bağımsız PNG/JPG, üretici: src/textures/tools/):
//   assets/textures/ground_class.png  2048² RGB  R=taş G=çim B=çakıl (asfalt = kalan − su)   make_ground_class.py
//   assets/textures/ground_aux.png    1024² RGB  R=fotoğrafa güven (0 = gölge/leke)  G=su
//                                     B=Schlossplatz park bayrağı + çakıl tonu (0 dışarı; 0.25 gri-bej … 1 pembe-bej)
//   Parkta (bölgeler: src/textures/tools/schlossplatz_zones.json): çim/çakıl/plak renkleri doğrudan Eren'in
//   fotoğraflarından örneklenen albedo; çim↔çakıl sınırında 15 cm açık gri granit bordür çizgisi.
//   assets/textures/ground_tone.jpg   1024² sRGB temiz düşük frekans fotoğraf rengi
//   assets/textures/{grossplatten,segmentbogen,gras,kies,asphalt,platten}.jpg (pflaster.jpg = eski Reihenpflaster, şu an kullanılmıyor)
//   Taş sınıfı varsayılanı: büyük granit plak + küp taş şeridi; aux.b≈0.12 bölgesinde (Kleiner Schlossplatz) Segmentbogenpflaster.  prosedürel kesintisiz dokular    make_detail_textures.py
// Harita kapsamı: MAP.bounds = [x0, x1, y0, y1]; doku satır 0 = kuzey (ground.jpg ile aynı).
const GD_DIR='assets/textures/';
// make_detail_textures.py'nin bastığı lineer ortalamalar (doku değişirse güncelle)
const GD_MEAN={pflaster:[0.3695,0.3545,0.3286],segbogen:[0.1462,0.1388,0.1254],kies:[0.6055,0.5137,0.4324],gras:[0.0672,0.1564,0.0166],asphalt:[0.1402,0.1399,0.1464],platten:[0.4905,0.4816,0.4590]};
// Schlossplatz parkı albedo renkleri (sRGB; schlossplatz_zones.json 'colors' ile aynı tut)
const GD_PARK={kiesGrau:'#c3b9b1',kiesRosa:'#cdb8a6',gras:'#738a53',platte:'#bdbab4',bord:'#c2c0ba'};
function gdLinHex(h){const c=new THREE.Color(h);c.convertSRGBToLinear();return new THREE.Vector3(c.r,c.g,c.b);}
// karo boyları (m)
const GD_TILE={pflaster:4.8,segbogen:4.8,kies:2.0,gras:1.5,asphalt:2.0,platten:4.0};

function applyGroundDetail(mat,opts){
  opts=opts||{};
  const B=(window.MAP&&MAP.bounds)||[-300,519.2,-444.2,375];
  const L=new THREE.TextureLoader();
  const U={
    gdReady:{value:0},
    gdNear:{value:opts.near||70},gdFar:{value:opts.far||120},gdStrength:{value:opts.strength==null?1:opts.strength},
    gdB:{value:new THREE.Vector4(B[0],B[2],B[1]-B[0],B[3]-B[2])},
    gdClass:{value:null},gdAux:{value:null},gdTone:{value:null},
    gdStone:{value:null},gdSeg:{value:null},gdGrass:{value:null},gdGravel:{value:null},gdAsph:{value:null},gdPlat:{value:null},
    gdMPlat:{value:new THREE.Vector3(...GD_MEAN.platten)},gdMSeg:{value:new THREE.Vector3(...GD_MEAN.segbogen)},
    gdCKiesG:{value:gdLinHex(GD_PARK.kiesGrau)},gdCKiesR:{value:gdLinHex(GD_PARK.kiesRosa)},gdCGras:{value:gdLinHex(GD_PARK.gras)},
    gdCPlat:{value:gdLinHex(GD_PARK.platte)},gdCKlein:{value:gdLinHex('#a29e97')},gdCBord:{value:gdLinHex(GD_PARK.bord)},
    gdMStone:{value:new THREE.Vector3(...GD_MEAN.pflaster)},gdMGrass:{value:new THREE.Vector3(...GD_MEAN.gras)},
    gdMGravel:{value:new THREE.Vector3(...GD_MEAN.kies)},gdMAsph:{value:new THREE.Vector3(...GD_MEAN.asphalt)},
  };
  const maxAniso=(typeof renderer!=='undefined'&&renderer.capabilities)?Math.min(8,renderer.capabilities.getMaxAnisotropy()):4;
  const list=[['gdClass','ground_class.png',false],['gdAux','ground_aux.png',false],['gdTone','ground_tone.jpg',false],
    ['gdStone','grossplatten.jpg',true],['gdSeg','segmentbogen.jpg',true],['gdGrass','gras.jpg',true],['gdGravel','kies.jpg',true],['gdAsph','asphalt.jpg',true],['gdPlat','platten.jpg',true]];
  let left=list.length;
  for(const [u,f,rep] of list){
    U[u].value=L.load(GD_DIR+f,t=>{
      if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=maxAniso;}
      else{t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;}
      t.needsUpdate=true;
      if(--left===0)U.gdReady.value=1;   // hepsi gelince açılır; o zamana kadar düz fotoğraf
    },undefined,()=>console.warn('Zemin dokusu yüklenemedi: '+f));
  }
  mat.userData.gdUniforms=U;   // ayarlardan kapatmak için: mat.userData.gdUniforms.gdStrength.value=0
  mat.onBeforeCompile=sh=>{
    Object.assign(sh.uniforms,U);
    sh.vertexShader=sh.vertexShader
      .replace('#include <common>','#include <common>\nvarying vec3 vGdW;varying vec3 vGdV;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvGdW=(modelMatrix*vec4(position,1.0)).xyz;vGdV=(modelViewMatrix*vec4(position,1.0)).xyz;');
    sh.fragmentShader=sh.fragmentShader
      .replace('#include <common>',`#include <common>
uniform float gdReady,gdNear,gdFar,gdStrength;uniform vec4 gdB;
uniform sampler2D gdClass,gdAux,gdTone,gdStone,gdSeg,gdGrass,gdGravel,gdAsph,gdPlat;
uniform vec3 gdCKlein;uniform vec3 gdMStone,gdMSeg,gdMGrass,gdMGravel,gdMAsph,gdMPlat,gdCKiesG,gdCKiesR,gdCGras,gdCPlat,gdCBord;
varying vec3 vGdW;varying vec3 vGdV;
float gdHash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float gdNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);
  return mix(mix(gdHash(i),gdHash(i+vec2(1,0)),f.x),mix(gdHash(i+vec2(0,1)),gdHash(i+vec2(1,1)),f.x),f.y);}
vec3 gdLin(vec4 c){return sRGBToLinear(c).rgb;}
// tekrar kırıcı: iki farklı ölçek/dönüş/kaydırmalı örnek, düşük frekans gürültüyle harmanlanır
vec3 gdIso(sampler2D t,vec2 p,float n){
  vec3 a=gdLin(texture2D(t,p));
  vec3 b=gdLin(texture2D(t,mat2(0.866,-0.5,0.5,0.866)*p*0.77+vec2(0.31,0.67)));
  return mix(a,b,smoothstep(0.3,0.7,n));
}
${typeof GD2_PARS!=='undefined'?GD2_PARS:''}`)
      .replace('#include <map_fragment>',`#include <map_fragment>
if(gdReady>0.5&&gdStrength>0.001){
  float gdDist=length(vGdV);
  vec2 wp=vec2(vGdW.x,-vGdW.z);
  vec2 cuv=(wp-gdB.xy)/gdB.zw;
  if(cuv.x>0.0&&cuv.x<1.0&&cuv.y>0.0&&cuv.y<1.0){
    vec3 photo=diffuseColor.rgb;
    vec3 tone=gdLin(texture2D(gdTone,cuv));
    vec3 aux=texture2D(gdAux,cuv).rgb;
    vec3 cw=texture2D(gdClass,cuv).rgb;
    float park=step(0.2,aux.b);
    float segZ=1.0-step(0.05,abs(aux.b-0.12));
    float n1=gdNoise(wp*0.23), n2=gdNoise(wp*0.061+7.3);
    float ehrZ=1.0-step(0.015,abs(aux.b-0.0588));   // Ehrenhof granit plak bölgesi (zemin_v2.js)
    float segD=segZ,sgS=segZ,pkS=park;
    if(gdDist<gdFar*1.15){
      // doğal geçiş (v2): taş ↔ çakıl ve Segmentbogen ↔ park çakılı sınırı düzensiz, iç içe (cetvel çizgisi yok)
      vec2 e2=vec2(1.8)/gdB.zw;
      vec3 x1=texture2D(gdAux,cuv+vec2(e2.x,0.0)).rgb,x2=texture2D(gdAux,cuv-vec2(e2.x,0.0)).rgb;
      vec3 x3=texture2D(gdAux,cuv+vec2(0.0,e2.y)).rgb,x4=texture2D(gdAux,cuv-vec2(0.0,e2.y)).rgb;
      sgS=(segZ*2.0+(1.0-step(0.015,abs(x1.b-0.12)))+(1.0-step(0.015,abs(x2.b-0.12)))+(1.0-step(0.015,abs(x3.b-0.12)))+(1.0-step(0.015,abs(x4.b-0.12))))/6.0;
      pkS=(park*2.0+step(0.2,x1.b)+step(0.2,x2.b)+step(0.2,x3.b)+step(0.2,x4.b))/6.0;
      segD=gdDitherF(sgS,wp);
      if(park<0.5){
        vec2 e1=vec2(1.1)/gdB.zw;
        vec3 c1=texture2D(gdClass,cuv+vec2(e1.x,0.0)).rgb,c2=texture2D(gdClass,cuv-vec2(e1.x,0.0)).rgb;
        vec3 c3=texture2D(gdClass,cuv+vec2(0.0,e1.y)).rgb,c4=texture2D(gdClass,cuv-vec2(0.0,e1.y)).rgb;
        vec3 cs=(cw*2.0+c1+c2+c3+c4)/6.0;
        float tot=cs.r+cs.b;
        if(tot>0.002&&cw.g<0.5){vec2 sd=gdDither(vec2(cs.r,cs.b),tot,wp);cw.r=sd.x;cw.b=sd.y;}
      }
    }
    float graw=cw.g;
    // çim kenarı: park dışında hafif düzensiz; parkta bordürlü, keskin ve düz (sınıf alanı kenar yumuşatmalı)
    float gq=mix(smoothstep(0.38,0.62,cw.g+(gdNoise(wp*3.1)-0.5)*0.22),smoothstep(0.44,0.56,cw.g),park);
    {float rest=1.0-cw.g;if(rest>0.001){float k=(1.0-gq)/rest;cw.r*=k;cw.b*=k;}cw.g=gq;}
    vec3 kc=mix(gdCKiesG,gdCKiesR,clamp((aux.b-0.25)/0.75,0.0,1.0))*(0.97+0.06*n2);
    float stripe=sin(dot(wp,vec2(0.5,0.866))*1.96)*0.045;
    vec3 gc=gdCGras*(0.93+0.1*n2+0.05*n1+stripe);
    // orta/uzak: gölge-leke pikselleri tondan (gdFar*2'ye kadar), ötesi fotoğraf.
    float midF=1.0-smoothstep(gdFar,gdFar*2.0,gdDist);
    vec3 col=mix(photo,tone,(1.0-aux.r)*midF*0.9*(1.0-aux.g));
    // çim (her yerde), park ve küp taş bölgesi: puslu fotoğraf yerine temiz sınıf rengi — her mesafede.
    // Parkta renk doğrudan sınıf ağırlıklarından (0.4 m keskin), tonun 0.8 m bulanık kenarı yok.
    vec3 gdFlatC=mix(tone,cw.g*gc+cw.b*kc+cw.r*gdCPlat+max(0.0,1.0-cw.r-cw.g-cw.b)*tone,park);
    float wCls=clamp(cw.g+park*(cw.b+cw.r)+segD*cw.r+ehrZ*cw.r,0.0,1.0)*(1.0-aux.g);
    col=mix(col,gdFlatC,wCls*(0.6+0.4*midF));
    float nearF=(1.0-smoothstep(gdNear,gdFar,gdDist))*gdStrength;
    if(nearF>0.001){
      float wWater=aux.g;
      float wAsph=max(0.0,1.0-cw.r-cw.g-cw.b-wWater);
      vec3 det=vec3(0.0);
      float lt=dot(tone,vec3(0.2126,0.7152,0.0722));
      float hf=1.0-0.65*smoothstep(12.0,45.0,gdDist);
      if(cw.r>0.004){
        vec3 st;
        if(park>0.5){   // Säule kaidesi / Musikpavillon: açık gri granit plak
          vec3 sp=gdLin(texture2D(gdPlat,wp/${GD_TILE.platten.toFixed(1)}));
          st=gdCPlat*mix(vec3(1.0),sp/gdMPlat,hf);
        }else if(ehrZ>0.5){   // Ehrenhof / Schlossplatz batısı: açık granit plak, belirgin derz, koyu şerit
          st=tone*mix(vec3(1.0),gdEhr(wp,gdDist),hf*0.5+0.5);
        }else if(segD>0.001){   // Kleiner Schlossplatz: koyu küp taş Segmentbogen (karo 30° döndürülmüş); kenarda düz plakla harmanlı
          vec2 q=mat2(0.866,0.5,-0.5,0.866)*wp/${GD_TILE.segbogen.toFixed(1)};
          vec3 sp=gdLin(texture2D(gdSeg,q));
          vec3 sgc=mix(tone,vec3(0.36,0.345,0.32),0.7)*mix(vec3(1.0),sp/gdMSeg,hf);   // DOP20'de açık gri; koyu ton asfalt gibi duruyordu
          vec2 p=wp/${GD_TILE.pflaster.toFixed(1)};
          vec3 s=gdLin(texture2D(gdStone,p));
          vec3 pl=mix(tone,gdMStone*(lt/dot(gdMStone,vec3(0.2126,0.7152,0.0722))),0.25)*0.9*mix(vec3(1.0),s/gdMStone,hf);
          st=mix(pl,sgc,segD);
        }else{   // yaya alanı: büyük granit plak + küp taş şeridi
          vec2 p=wp/${GD_TILE.pflaster.toFixed(1)};
          vec3 s=mix(gdLin(texture2D(gdStone,p)),gdLin(texture2D(gdStone,p.yx*vec2(1.0,-1.0)+vec2(0.37,0.21))),step(0.62,n2));
          vec3 r=mix(vec3(1.0),s/gdMStone,hf);
          vec3 real=mix(gdMStone,s,hf)*(lt/dot(gdMStone,vec3(0.2126,0.7152,0.0722)));
          st=mix(tone*r,real,0.25)*0.9;   // DOP20 tonu plaklar için biraz fazla açık
        }
        if(park<0.5)st*=1.0-0.30*smoothstep(0.22,0.42,lt);   // DOP20 güneşli plak tonu ('beyaz' zemin): parlak plakları gerçek granit albedosuna sıkıştır (v3, Aralık 2026)
        det+=cw.r*st;
      }
      if(cw.g>0.004){
        vec3 s=gdIso(gdGrass,wp/${GD_TILE.gras.toFixed(1)},n1);
        s=mix(s,gdIso(gdGrass,wp/${(GD_TILE.gras*3.7).toFixed(2)},n2),0.35);
        float sl=dot(s,vec3(0.2126,0.7152,0.0722))/dot(gdMGrass,vec3(0.2126,0.7152,0.0722));
        vec3 r=mix(vec3(1.0),mix(vec3(sl),s/gdMGrass,0.3),0.35+0.65*hf);   // çoğunlukla parlaklık oranı: aşırı doygunluk yok
        det+=cw.g*mix(tone,gc,park)*r;
      }
      if(cw.b>0.004){
        vec3 s=gdIso(gdGravel,wp/${GD_TILE.kies.toFixed(1)},n1);
        vec3 r=mix(vec3(1.0),s/gdMGravel,0.4+0.6*hf);
        vec3 real=s*(lt/dot(gdMGravel,vec3(0.2126,0.7152,0.0722)));
        det+=cw.b*mix(mix(tone*r,real,0.5),kc*r,park);
      }
      if(wAsph>0.004){
        vec3 s=gdIso(gdAsph,wp/${GD_TILE.asphalt.toFixed(1)},n1);
        det+=wAsph*tone*(s/gdMAsph);
      }
      det+=wWater*photo;
      det*=0.94+0.12*n2*(1.0-wWater)*(1.0-0.6*park);
      // park bordürü: çim↔çakıl sınırında 15 cm granit şerit (landmark'ın 3B bordürü yakında üstünü örter)
      if(park>0.5&&graw>0.03&&graw<0.97&&cw.r<0.1){
        float e=0.12;
        float gx2=texture2D(gdClass,cuv+vec2(e/gdB.z,0.0)).g-graw;
        float gy2=texture2D(gdClass,cuv+vec2(0.0,e/gdB.w)).g-graw;
        float gl=max(length(vec2(gx2,gy2))/e,0.05);
        float d=(graw-0.5)/gl;   // m, + çim tarafı
        float curb=1.0-smoothstep(0.065,0.085,abs(d));
        vec3 sp=gdLin(texture2D(gdPlat,wp*0.9+0.37));
        det=mix(det,gdCBord*mix(vec3(1.0),sp/gdMPlat,hf*0.7),curb);
        det*=1.0+0.05*(1.0-smoothstep(0.1,0.7,-d))*step(d,-0.08);   // bordür dibinde çakıl biraz açık
      }
      // Segmentbogen ↔ park çakılı sınırında iç içe geçme: küp taşlar çakıla, çakıl küp taşlara karışır
      if(sgS>0.004&&sgS<0.996&&wWater<0.5){
        vec2 qs=mat2(0.866,0.5,-0.5,0.866)*wp/${GD_TILE.segbogen.toFixed(1)};
        vec3 cob=gdCKlein*mix(vec3(1.0),gdLin(texture2D(gdSeg,qs))/gdMSeg,hf);
        vec3 gs=gdIso(gdGravel,wp/${GD_TILE.kies.toFixed(1)},n1);
        vec3 gra=kc*mix(vec3(1.0),gs/gdMGravel,0.4+0.6*hf);
        vec3 other=mix(det,gra,smoothstep(0.02,0.3,pkS));
        det=mix(det,mix(other,cob,segD),(1.0-smoothstep(0.0,0.2,cw.g)));
      }
      col=mix(col,det,nearF);
    }
    diffuseColor.rgb=col;
  }
}`);
  };
  mat.needsUpdate=true;
}
