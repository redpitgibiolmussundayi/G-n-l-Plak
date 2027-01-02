/* Ek render kalitesi (motor ajanı): gökyüzü/bulut, sis, ıslak yansıma, kalite ayarları. */
// Stuttgart Open World — Fotogerçekçi grafik katmanı (post.js'ten sonra yüklenir, main.js'ten önce)
// Not: Dosyalar klasik <script> olarak sırayla yüklenir; üst seviye const/let'ler ortak (global) kapsamdadır.
//
// Ayar anahtarları (window.__settings; değiştirince __applySettings()):
//   quality      'low' | 'medium' | 'high' | 'ultra'  — ön ayar (değişince aşağıdaki anahtarların hepsini yeniden yazar).
//                Varsayılan: masaüstü 'medium' (Intel Iris Xe 8 GB), dokunmatik cihaz 'low'. URL: ?quality=high
//   pixelRatio   çizim çözünürlüğü üst sınırı (1…2)        shadowMap  yakın gölge haritası (1024/2048/4096)
//   shTaps       gölge kenarı örnek sayısı (4/8/12/16)      shRad      gölge kenar yarıçapı (texel, 0.5…3)
//   skyPhys      0/1 fiziksel gökyüzü (Rayleigh+Mie)         clouds     0/1 bulut katmanı      cloudCover 0…1 (varsayılan 0.5)
//   aerial       0/1 gökyüzüne bağlı hava perspektifi (sis rengi ufuktan, güneş tarafı sıcak, biraz yoğun)
//   bloom        0/1 ince parlama (güneş/lamba)              vignette   0/1 hafif vinyet    grade  0/1 saate bağlı renk derecelendirme
//   waterFx      0/1 animasyonlu su yüzeyi (Ehrenhof çeşmesi) wetReflect 0/1 ıslak zeminde bina/pencere yansıması (daynight.js)
// Hepsi 0/1 anahtardır; kapalı olanın GPU maliyeti sıfırdır (bloom/vinyet/derecelendirme kapalıysa ek geçiş yok).
const RENDER_PLUS=(function(){
 const S=__settings,clamp=(x,a,b)=>x<a?a:x>b?b:x;
 const sm=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
 const Q=new URLSearchParams(location.search);
 const touch=matchMedia('(pointer:coarse)').matches||('ontouchstart' in window&&navigator.maxTouchPoints>0);

 /* ---------- kalite ön ayarları ---------- */
 const PRESETS={
  low:   {npcNear:5,shadows:1,shadowMap:1024,shTaps:4, shRad:1.0,ao:false,aoAuto:false,pixelRatio:1.0, skyPhys:1,clouds:0,aerial:1,bloom:0,vignette:0,grade:0,waterFx:0,wetReflect:0,lampLights:0,glow:0},
  medium:{npcNear:7,shadows:2,shadowMap:2048,shTaps:5, shRad:1.2,ao:true, aoAuto:true, pixelRatio:1.25,skyPhys:1,clouds:1,aerial:1,bloom:1,vignette:1,grade:1,waterFx:1,wetReflect:1,lampLights:0,glow:1},   // lampLights 0: her piksele 4 ışık ekliyordu; geceyi lamba haritası (daynight.js) aydınlatır
  high:  {npcNear:12,shadows:2,shadowMap:2048,shTaps:12,shRad:1.5,ao:true, aoAuto:true, pixelRatio:1.5, skyPhys:1,clouds:1,aerial:1,bloom:1,vignette:1,grade:1,waterFx:1,wetReflect:1,lampLights:6,glow:1},
  ultra: {npcNear:14,shadows:2,shadowMap:4096,shTaps:16,shRad:1.8,ao:true, aoAuto:false,pixelRatio:2.0, skyPhys:1,clouds:1,aerial:1,bloom:1,vignette:1,grade:1,waterFx:1,wetReflect:1,lampLights:8,glow:1}};
 let curQ=null;
 function setQuality(q){if(!PRESETS[q])q='medium';curQ=S.quality=q;Object.assign(S,PRESETS[q]);}
 {const q=Q.get('quality');S.quality=PRESETS[q]?q:(PRESETS[S.quality]?S.quality:(touch?'low':'medium'));
  const keep=Object.assign({},S);setQuality(S.quality);if(S.cloudCover==null)S.cloudCover=0.5;
  // URL ile açıkça verilen anahtarlar ön ayarı ezer (?bloom=0 gibi)
  for(const k of Object.keys(PRESETS.low))if(Q.has(k)&&isFinite(+Q.get(k)))S[k]=+Q.get(k);
  void keep;}

 /* ---------- paylaşılan uniform'lar: tüm yerleşik malzemelere (lambert/standard/…) otomatik eklenir ---------- */
 const U={rpShTaps:{value:8},rpShRad:{value:1.2}};
 {const _clone=THREE.UniformsUtils.clone;THREE.UniformsUtils.clone=function(s){const d=_clone(s);d.rpShTaps=U.rpShTaps;d.rpShRad=U.rpShRad;return d;};}

 /* ---------- yumuşak gölge kenarı: döndürülmüş Vogel diski (r128 PCF_SOFT'un 16 örneğinin yerine 4–16 örnek) ---------- */
 {const C=THREE.ShaderChunk;
  const kern=`#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
			vec2 rpTs = vec2( 1.0 ) / shadowMapSize;
			float rpIg = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) );
			float rpA = rpIg * 6.2831853;
			vec2 rpRot = vec2( cos( rpA ), sin( rpA ) );
			float rpRad = max( shadowRadius, 1.0 ) * rpShRad;
			float rpAcc = 0.0;
			for ( int i = 0; i < 16; i ++ ) {
				if ( float( i ) >= rpShTaps ) break;
				float rpR = sqrt( ( float( i ) + 0.5 ) / rpShTaps );
				float rpT = float( i ) * 2.39996323;
				vec2 rpO = vec2( cos( rpT ), sin( rpT ) );
				rpO = vec2( rpO.x * rpRot.x - rpO.y * rpRot.y, rpO.x * rpRot.y + rpO.y * rpRot.x ) * rpR * rpRad;
				rpAcc += texture2DCompare( shadowMap, shadowCoord.xy + rpO * rpTs, shadowCoord.z );
			}
			shadow = rpAcc / rpShTaps;
		`;
  const re=/#elif defined\( SHADOWMAP_TYPE_PCF_SOFT \)[\s\S]*?(?=#elif defined\( SHADOWMAP_TYPE_VSM \))/;
  if(re.test(C.shadowmap_pars_fragment)){
   C.shadowmap_pars_fragment=C.shadowmap_pars_fragment.replace(re,kern).replace('#ifdef USE_SHADOWMAP','#ifdef USE_SHADOWMAP\n\tuniform float rpShTaps, rpShRad;');
  }else console.warn('Gölge kenarı yaması uygulanamadı (three.js sürümü?).');
 }

 /* ---------- gökyüzü: fiziksel (Rayleigh+Mie, Preetham/Nishita tarzı) + bulut + güneş/ay/yıldız ---------- */
 const MOON_DIR=new THREE.Vector3(-0.35,0.75,0.55).normalize();   // daynight.js ay ışığı yönü
 const su=skyMat.uniforms;
 Object.assign(su,{uSunCol:{value:new THREE.Color(0xffe7cc)},uMoon:{value:MOON_DIR.clone()},uMoonK:{value:0},uTime:{value:0},uPhys:{value:1},uCov:{value:0.45},uClouds:{value:1},uTurb:{value:3.2},uPK:{value:0.9}});
 const PHYS=`
vec3 physSky( vec3 d ) {
	float sy = uSun.y;
	float fade = 1.0 - clamp( 1.0 - exp( sy * 0.889 ), 0.0, 1.0 );
	vec3 bR = vec3( 5.804542996261093e-6, 1.3562911419845635e-5, 3.0265902468824876e-5 ) * ( 1.6 - ( 1.0 - fade ) );
	vec3 bM = 0.434 * ( 0.2 * uTurb * 1e-17 ) * vec3( 1.8399918514433978e14, 2.7798023919660528e14, 4.0790479543861094e14 ) * 0.005;
	float sunE = 1000.0 * max( 0.0, 1.0 - exp( - ( ( 1.6110731556870734 - acos( clamp( sy, -1.0, 1.0 ) ) ) / 1.5 ) ) );
	float za = acos( max( 0.0, d.y ) );
	float inv = 1.0 / ( cos( za ) + 0.15 * pow( max( 93.885 - degrees( za ), 0.01 ), -1.253 ) );
	vec3 Fex = exp( - ( bR * 8.4e3 + bM * 1.25e3 ) * inv );
	float ct = dot( d, uSun );
	float rph = ( 3.0 / ( 16.0 * 3.14159265 ) ) * ( 1.0 + pow( ct * 0.5 + 0.5, 2.0 ) );
	float g2 = 0.64;
	float mph = ( 1.0 / ( 4.0 * 3.14159265 ) ) * ( ( 1.0 - g2 ) / pow( 1.0 - 1.6 * ct + g2, 1.5 ) );
	vec3 bt = ( bR * rph + bM * mph ) / ( bR + bM );
	vec3 Lin = pow( sunE * bt * ( 1.0 - Fex ), vec3( 1.5 ) );
	Lin *= mix( vec3( 1.0 ), pow( sunE * bt * Fex, vec3( 0.5 ) ), clamp( pow( 1.0 - sy, 5.0 ), 0.0, 1.0 ) );
	vec3 tc = ( Lin + vec3( 0.1 ) * Fex ) * 0.04 + vec3( 0.0, 0.0003, 0.00075 );
	return 1.0 - exp( - pow( tc, vec3( 1.0 / ( 1.2 + 1.2 * fade ) ) ) * uPK );
}`;
 skyMat.vertexShader='varying vec3 vDir;void main(){vDir=position;gl_Position=(projectionMatrix*modelViewMatrix*vec4(position,1.0)).xyww;}';
 skyMat.fragmentShader=`uniform vec3 uZen,uHor,uSun,uGlow,uBelt,uCity,uSunCol,uMoon;uniform float uSunK,uStars,uCloud,uTime,uPhys,uCov,uMoonK,uTurb,uPK,uClouds;varying vec3 vDir;
float skH(vec3 p){p=fract(p*vec3(0.1031,0.1030,0.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float skN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(skH(vec3(i,1.)),skH(vec3(i+vec2(1,0),1.)),f.x),mix(skH(vec3(i+vec2(0,1),1.)),skH(vec3(i+vec2(1,1),1.)),f.x),f.y);}
float skF(vec2 p){float a=0.5,s=0.0;for(int i=0;i<4;i++){s+=a*skN(p);p=p*2.03+vec2(1.7,9.2);a*=0.5;}return s*1.07;}
${PHYS}
void main(){vec3 d=normalize(vDir);float h=d.y;
 vec2 dh=normalize(d.xz+1e-5),sh=normalize(uSun.xz+1e-5);
 float az=dot(dh,sh)*0.5+0.5;
 float lowH=1.0-smoothstep(0.0,0.55,max(h,0.0));
 vec3 hor=mix(uBelt,uHor,smoothstep(0.0,0.5,az));
 hor=mix(hor,uGlow,pow(az,3.0)*pow(lowH,1.6));
 vec3 col=mix(hor,uZen,pow(clamp(h,0.0,1.0),0.5));
 float wP=uPhys*smoothstep(0.0,0.16,uSun.y)*(1.0-uCloud);
 if(wP>0.001)col=mix(col,physSky(d),wP);
 col=mix(col,col*0.93,clamp(-h*6.0,0.0,1.0));
 col+=uCity*exp(-max(h,0.0)*9.0)*(1.0-clamp(-h*4.0,0.0,1.0));
 float sd=max(dot(d,uSun),0.0);
 // güneş: sıcak yakın parlama + disk (limb kararması) + 22 derece hale (ince bulut/pus varken belirgin)
 col+=uGlow*uSunK*(0.08*pow(sd,8.0)+0.20*pow(sd,90.0));
 float cs=1.0-sd;
 float disk=smoothstep(7.0e-5,4.2e-5,cs)*step(0.0,h)*uSunK*(1.0-uCloud);
 col=mix(col,mix(uSunCol,vec3(1.0),0.55)*1.15,clamp(disk,0.0,1.0));
 col+=uSunCol*uSunK*(1.0-uCloud)*0.025*exp(-pow((acos(min(sd,1.0))-0.38)/0.035,2.0))*step(0.0,h)*(0.4+uCov);
 // yıldızlar (parlaklık çeşitliliği) + hafif Samanyolu bandı
 float cl=1.0;
 if(uStars>0.001&&h>0.04){vec3 c=floor(d*260.0);float r=skH(c);
  float s=smoothstep(0.993,1.0,r)*smoothstep(0.04,0.3,h)*(0.55+0.45*sin(r*800.0+uTime*(0.6+r)));
  vec3 q=fract(d*260.0)-0.5;s*=smoothstep(0.35,0.0,length(q));
  vec3 sc=mix(vec3(0.75,0.85,1.0),vec3(1.0,0.88,0.7),fract(r*91.0));col+=sc*s*uStars*(1.3+3.5*step(0.9985,r));
  vec3 bn=normalize(vec3(0.35,0.55,-0.75));float b=dot(d,bn);float mw=exp(-b*b*30.0)*(0.5+0.5*skN(d.xz*7.0+d.y*5.0));
  col+=vec3(0.30,0.33,0.45)*mw*0.10*uStars*smoothstep(0.08,0.4,h);}
 // ay: disk + faz + hâle
 if(uMoonK>0.001){float md=dot(d,uMoon);
  if(md>0.9){vec3 mt=normalize(cross(uMoon,vec3(0.0,1.0,0.0))),mb=cross(mt,uMoon);vec2 q=vec2(dot(d,mt),dot(d,mb))/0.024;float r2=dot(q,q);
   col+=vec3(0.55,0.62,0.85)*(0.16*exp(-(1.0-md)*900.0)+0.05*exp(-(1.0-md)*90.0))*uMoonK;
   if(r2<1.0&&md>0.0){vec3 n=vec3(q,sqrt(1.0-r2));vec3 L=normalize(vec3(-0.50,0.28,0.82));
    float lit=smoothstep(-0.05,0.25,dot(n,L))*0.93+0.07;float mar=0.78+0.22*skF(q*2.6+4.0);
    col=mix(col,vec3(0.90,0.92,0.96)*lit*mar*1.35,smoothstep(1.0,0.93,r2)*uMoonK);}}}
 // bulutlar: düzlem izdüşümü, 4 oktav gürültü, güneşe doğru kaydırılmış ikinci örnekle kenar aydınlatma, ufukta pusa karışır
 if(uClouds>0.5&&h>0.005){
  vec2 p=d.xz/(h+0.09)*0.6+vec2(uTime*0.010,uTime*0.004);
  float cv=mix(uCov,0.97,uCloud);
  float n=skF(p*1.15);
  float dens=smoothstep(1.0-cv-0.02,1.0-cv+0.30,n);
  if(dens>0.002){
   vec2 sdir=normalize(uSun.xz+1e-5)*0.11;
   float n2=skF((p+sdir)*1.15);
   float lit=clamp(0.55+(n-n2)*4.5,0.0,1.0);
   float sunUp=smoothstep(-0.10,0.12,uSun.y);
   vec3 amb=mix(uHor*1.15,mix(uHor,vec3(0.97),0.55),sunUp);
   vec3 sunLight=mix(uSunCol,uGlow,0.35)*sunUp*(1.0-0.8*uCloud);
   vec3 cc=amb*(0.66+0.20*(1.0-dens*0.7))+sunLight*lit*(0.30+0.45*pow(sd,2.0))+uCity*0.5;
   cc=mix(cc,uGlow*1.1*sunUp,pow(sd,6.0)*(1.0-dens)*0.8);      // güneşe bakan ince kenar: gümüş/altın kenar
   float a=dens*smoothstep(0.005,0.20,h)*(1.0-0.45*uStars*(1.0-uCloud));
   col=mix(col,cc,clamp(a,0.0,1.0)*0.96);cl=1.0-a;}}
 // dithering (gradyan bantlaşmasını gizler)
 col+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(0.06711056,0.00583715))))-0.5)/255.0;
 gl_FragColor=vec4(col,1.0);}`;
 skyMat.depthTest=true;skyMat.needsUpdate=true;skyDome.renderOrder=900;   // en son (erken-Z ile örtülü pikseller bedava), derinlik=1.0 (xyww)

 /* ---------- JS tarafı: ufuk rengi (sis ile gökyüzünün birebir eşleşmesi için aynı formül) ---------- */
 const _c1=new THREE.Color(),_d=new THREE.Vector3();
 function physJS(dx,dy,dz,sun,turb,pk,out){
  const sy=sun.y,fade=1-clamp(1-Math.exp(sy*0.889),0,1),rc=1.6-(1-fade);
  const bR=[5.804542996261093e-6*rc,1.3562911419845635e-5*rc,3.0265902468824876e-5*rc];
  const mk=0.434*(0.2*turb*1e-17)*0.005,bM=[1.8399918514433978e14*mk,2.7798023919660528e14*mk,4.0790479543861094e14*mk];
  const sunE=1000*Math.max(0,1-Math.exp(-((1.6110731556870734-Math.acos(clamp(sy,-1,1)))/1.5)));
  const za=Math.acos(Math.max(0,dy)),zd=za*180/Math.PI,inv=1/(Math.cos(za)+0.15*Math.pow(Math.max(93.885-zd,0.01),-1.253));
  const ct=dx*sun.x+dy*sun.y+dz*sun.z,rph=3/(16*Math.PI)*(1+Math.pow(ct*0.5+0.5,2)),g2=0.64,mph=1/(4*Math.PI)*((1-g2)/Math.pow(1-1.6*ct+g2,1.5));
  const mixk=clamp(Math.pow(1-sy,5),0,1),r=[0,0,0];
  for(let i=0;i<3;i++){const fex=Math.exp(-(bR[i]*8.4e3+bM[i]*1.25e3)*inv),bt=(bR[i]*rph+bM[i]*mph)/(bR[i]+bM[i]);
   let lin=Math.pow(Math.max(sunE*bt*(1-fex),0),1.5);lin*=1+(Math.pow(Math.max(sunE*bt*fex,0),0.5)-1)*mixk;
   const tc=(lin+0.1*fex)*0.04+[0,0.0003,0.00075][i];r[i]=1-Math.exp(-Math.pow(Math.max(tc,0),1/(1.2+1.2*fade))*pk);}
  return out.setRGB(r[0],r[1],r[2]);}
 const _art=new THREE.Color();
 // gökyüzünün (bulutsuz) ekran rengi: yön (x,y,z) → out. Gölgelendiriciyle aynı karışım.
 function skyColor(dx,dy,dz,out){
  const sun=skyMat.uniforms.uSun.value,u=skyMat.uniforms;const l=Math.hypot(dx,dz)||1e-5,sl=Math.hypot(sun.x,sun.z)||1e-5;
  const az=((dx/l)*(sun.x/sl)+(dz/l)*(sun.z/sl))*0.5+0.5,low=1-sm(0,0.55,Math.max(dy,0));
  out.copy(u.uBelt.value).lerp(u.uHor.value,sm(0,0.5,az));out.lerp(u.uGlow.value,Math.pow(az,3)*Math.pow(low,1.6));
  out.lerp(u.uZen.value,Math.pow(clamp(dy,0,1),0.5));
  const wP=u.uPhys.value*sm(0.0,0.16,sun.y)*(1-u.uCloud.value);
  if(wP>0.001)out.lerp(physJS(dx,dy,dz,sun,u.uTurb.value,u.uPK.value,_art),wP);
  return out;}

 /* ---------- gün saatine bağlı ek ayarlar (her kare, NIGHT.update'ten sonra) ---------- */
 const fogCol=new THREE.Color(),zenCol=new THREE.Color(),hemiBase=new THREE.Color(),_cam=new THREE.Vector3();
 const TINT=new THREE.Vector3(1,1,1);let satK=1,time=0,fogK=1;
 function preFrame(dt){
  time+=dt;const e=(NIGHT.state.elev),rn=clamp(S.rain||0,0,1);
  su.uTime.value=time;su.uPhys.value=S.skyPhys?1:0;su.uClouds.value=S.clouds?1:0;su.uCov.value=clamp(S.cloudCover==null?0.5:S.cloudCover,0,1);
  su.uSunCol.value.copy(sun.color);NIGHT.U.ntRefl.value=S.wetReflect?1:0;
  su.uMoonK.value=sm(-3,-9,e)*(1-0.92*rn);
  // hava perspektifi: sis rengi = bakılan yönün ufuk rengi (güneş tarafı sıcak). Yağmurda NIGHT'ın gri sisi korunur.
  if(SCENE_FOG&&S.aerial){
   camera.getWorldDirection(_d);const lh=Math.hypot(_d.x,_d.z)||1;
   skyColor(_d.x/lh,0.05,_d.z/lh,fogCol);
   if(S.skyPhys===0||su.uPhys.value<0.5)fogCol.copy(SCENE_FOG.color);
   SCENE_FOG.color.lerp(fogCol,1-0.35*rn);
   // gece/gündüz geçişinde sis rengi gökyüzünden sapmasın; biraz yoğun: yamaçlarda derinlik
   fogK=1.30;SCENE_FOG.density*=fogK;
  }
  // zemin sekmesi (bounce): güneş ışığı yere çarpıp yukarı döner → ground rengine güneş tonu eklenir; gök dolgusu gerçek zenit rengine yaklaşır
  {const b=sun.intensity*0.10;hemi.groundColor.r+=sun.color.r*b;hemi.groundColor.g+=sun.color.g*b*0.92;hemi.groundColor.b+=sun.color.b*b*0.8;
   if(S.skyPhys&&su.uPhys.value>0.5){skyColor(0,1,0,zenCol);hemi.color.lerp(zenCol,0.18*sm(0,12,e)*(1-rn));}}
  // renk derecelendirme: altın saat sıcak, mavi saat/gece soğuk, yağmurda hafif soluk
  const gold=sm(-2,4,e)*(1-sm(10,24,e)),blue=sm(-1,-8,e)*(1-sm(-14,-8,e));
  TINT.set(1+0.050*gold-0.040*blue,1+0.006*gold-0.006*blue,1-0.070*gold+0.060*blue).multiplyScalar(1);
  satK=1.04+0.04*gold-0.06*rn;
 }

 /* ---------- ince bloom + vinyet + derecelendirme: tek ek geçiş zinciri (kare ara belleğini dokuya kopyalar) ---------- */
 // 1) copyFramebufferToTexture  2) parlak+½ çözünürlük  3) ¼ bulanıklık (Y,D)  4) ⅛ bulanıklık (yüksek/ultra)  5) tam ekran birleştirme
 const FS_VS='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.0,1.0);}';
 const mkFS=(frag,uni)=>{const m=new THREE.ShaderMaterial({uniforms:uni,vertexShader:FS_VS,fragmentShader:frag,depthTest:false,depthWrite:false,fog:false});
  const sc=new THREE.Scene(),q=new THREE.Mesh(_fsGeo,m);q.frustumCulled=false;sc.add(q);return {m,sc};};
 const brightP=mkFS(`uniform sampler2D tFb;uniform vec2 uT;uniform float uThr;varying vec2 vUv;
vec3 br(vec3 c){float l=max(max(c.r,c.g),c.b);float k=max(0.0,l-uThr)/max(l,1e-3);return c*k*k*3.0;}
void main(){vec3 a=br(texture2D(tFb,vUv+uT*vec2(-1.0,-1.0)).rgb)+br(texture2D(tFb,vUv+uT*vec2(1.0,-1.0)).rgb)+br(texture2D(tFb,vUv+uT*vec2(-1.0,1.0)).rgb)+br(texture2D(tFb,vUv+uT*vec2(1.0,1.0)).rgb);
 gl_FragColor=vec4(a*0.25,1.0);}`,{tFb:{value:null},uT:{value:new THREE.Vector2()},uThr:{value:0.80}});
 const blurP=mkFS(`uniform sampler2D tS;uniform vec2 uD;varying vec2 vUv;
void main(){vec3 c=texture2D(tS,vUv).rgb*0.2270270;c+=(texture2D(tS,vUv+uD*1.3846154).rgb+texture2D(tS,vUv-uD*1.3846154).rgb)*0.3162162;
 c+=(texture2D(tS,vUv+uD*3.2307692).rgb+texture2D(tS,vUv-uD*3.2307692).rgb)*0.0702703;gl_FragColor=vec4(c,1.0);}`,{tS:{value:null},uD:{value:new THREE.Vector2()}});
 const compP=mkFS(`uniform sampler2D tFb,tB1,tB2;uniform vec3 uTint;uniform float uBloom,uVig,uSat,uWide;varying vec2 vUv;
void main(){vec3 c=texture2D(tFb,vUv).rgb;
 if(uBloom>0.0){vec3 b=texture2D(tB1,vUv).rgb*0.6+texture2D(tB2,vUv).rgb*uWide;b=min(b*uBloom,vec3(1.0));c=1.0-(1.0-c)*(1.0-b);}
 c*=uTint;float l=dot(c,vec3(0.2126,0.7152,0.0722));c=max(mix(vec3(l),c,uSat),0.0);
 vec2 q=(vUv-0.5)*vec2(1.0,0.82);c*=1.0-uVig*smoothstep(0.30,0.80,length(q));
 c+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(0.06711056,0.00583715))))-0.5)/255.0;
 gl_FragColor=vec4(c,1.0);}`,
  {tFb:{value:null},tB1:{value:null},tB2:{value:null},uTint:{value:new THREE.Vector3(1,1,1)},uBloom:{value:0},uVig:{value:0.22},uSat:{value:1.04},uWide:{value:0.5}});
 let fbTex=null,rtA=null,rtB=null,rtC=null,rtD=null,rtE=null,pw=0,ph=0,postOK=true;const _db=new THREE.Vector2(),_o=new THREE.Vector2(0,0);
 function mkRT(w,h){return new THREE.WebGLRenderTarget(Math.max(2,w),Math.max(2,h),{depthBuffer:false,stencilBuffer:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,generateMipmaps:false});}
 function freePost(){for(const r of [rtA,rtB,rtC,rtD,rtE])r&&r.dispose();if(fbTex)fbTex.dispose();fbTex=rtA=rtB=rtC=rtD=rtE=null;pw=ph=0;}
 function ensurePost(){renderer.getDrawingBufferSize(_db);const w=_db.x|0,h=_db.y|0;if(w===pw&&h===ph&&fbTex)return;
  freePost();pw=w;ph=h;
  fbTex=new THREE.DataTexture(null,w,h,THREE.RGBFormat,THREE.UnsignedByteType);fbTex.minFilter=fbTex.magFilter=THREE.LinearFilter;fbTex.generateMipmaps=false;fbTex.needsUpdate=true;
  rtA=mkRT(w>>1,h>>1);rtB=mkRT(w>>2,h>>2);rtC=mkRT(w>>2,h>>2);rtD=mkRT(w>>3,h>>3);rtE=mkRT(w>>3,h>>3);}
 function pass(p,rt){renderer.setRenderTarget(rt);renderer.render(p.sc,_fsCam);}
 function postFrame(){
  const bl=!!S.bloom,fx=!!S.vignette||!!S.grade;if(!(bl||fx)||!postOK)return;
  const wide=S.quality==='high'||S.quality==='ultra';
  ensurePost();const ac=renderer.autoClear;renderer.autoClear=true;renderer.setRenderTarget(null);
  renderer.copyFramebufferToTexture(_o,fbTex);
  if(bl){
   brightP.m.uniforms.tFb.value=fbTex;brightP.m.uniforms.uT.value.set(1/pw,1/ph);brightP.m.uniforms.uThr.value=0.74+0.12*(1-NIGHT.state.night);pass(brightP,rtA);
   blurP.m.uniforms.tS.value=rtA.texture;blurP.m.uniforms.uD.value.set(1/rtA.width,0);pass(blurP,rtB);
   blurP.m.uniforms.tS.value=rtB.texture;blurP.m.uniforms.uD.value.set(0,1/rtB.height);pass(blurP,rtC);
   if(wide){blurP.m.uniforms.tS.value=rtC.texture;blurP.m.uniforms.uD.value.set(1/rtC.width,0);pass(blurP,rtD);
    blurP.m.uniforms.tS.value=rtD.texture;blurP.m.uniforms.uD.value.set(0,1/rtD.height);pass(blurP,rtE);}
  }
  const cu=compP.m.uniforms;cu.tFb.value=fbTex;cu.tB1.value=bl?rtC.texture:fbTex;cu.tB2.value=bl&&wide?rtE.texture:(bl?rtC.texture:fbTex);
  cu.uBloom.value=bl?(0.55+0.35*NIGHT.state.night):0;cu.uWide.value=wide?0.55:0.4;
  cu.uVig.value=S.vignette?0.24:0;
  if(S.grade){cu.uTint.value.copy(TINT);cu.uSat.value=satK;}else{cu.uTint.value.set(1,1,1);cu.uSat.value=1;}
  renderer.setRenderTarget(null);renderer.render(compP.sc,_fsCam);renderer.autoClear=ac;
 }

 /* ---------- su: Ehrenhof çeşmesi (düz mavi MeshStandard) → animasyonlu normal haritalı yansıma ---------- */
 const waterU=THREE.UniformsUtils.merge([THREE.UniformsLib.fog]);
 Object.assign(waterU,{uT:{value:0},uZen:{value:su.uZen.value},uHor:{value:su.uHor.value},uSun:{value:su.uSun.value},uGlow:{value:su.uGlow.value},uNight:NIGHT.U.uNight,uDeep:{value:new THREE.Color(0x24505e)},uShal:{value:new THREE.Color(0x4f93b4)}});
 const waterMat2=new THREE.ShaderMaterial({fog:true,transparent:true,uniforms:waterU,
  vertexShader:`varying vec3 vW;\n#include <fog_pars_vertex>\nvoid main(){vec4 w=modelMatrix*vec4(position,1.0);vW=w.xyz;vec4 mvPosition=viewMatrix*w;gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}`,
  fragmentShader:`uniform float uT,uNight;uniform vec3 uZen,uHor,uSun,uGlow,uDeep,uShal;varying vec3 vW;
#include <fog_pars_fragment>
float wh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float wn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(wh(i),wh(i+vec2(1,0)),f.x),mix(wh(i+vec2(0,1)),wh(i+vec2(1,1)),f.x),f.y);}
vec2 wg(vec2 p,float t){float e=0.08;float a=wn(p+t*vec2(0.5,0.3)),b=wn(p+vec2(e,0.0)+t*vec2(0.5,0.3)),c=wn(p+vec2(0.0,e)+t*vec2(0.5,0.3));return vec2(b-a,c-a)/e;}
void main(){vec2 q=mod(vW.xz,1024.0);
 vec2 g=wg(q*1.7,uT)*0.45+wg(q*4.1+9.0,-uT*1.3)*0.22+wg(q*9.0+3.0,uT*1.9)*0.09;     // iki-üç katman kayan normal
 g*=exp(-max(0.0,distance(cameraPosition,vW)-30.0)/160.0);vec3 n=normalize(vec3(-g.x*0.25,1.0,-g.y*0.25));
 vec3 V=normalize(cameraPosition-vW);vec3 R=reflect(-V,n);
 float fr=0.03+0.97*pow(1.0-max(dot(n,V),0.0),5.0);
 vec3 sky=mix(uHor,uZen,pow(clamp(R.y,0.0,1.0),0.6));
 vec3 body=mix(uDeep,uShal,0.4+0.3*wn(q*2.0+uT*0.2))*mix(1.0,0.12,uNight);
 vec3 col=mix(body,sky,clamp(fr*1.2+0.08,0.0,1.0));
 col+=uGlow*pow(max(dot(R,uSun),0.0),220.0)*2.2*(1.0-uNight);      // güneş pırıltısı
 gl_FragColor=vec4(col,0.92);
#include <fog_fragment>
}`});
 window.SU_MAT=waterMat2;waterMat2.side=THREE.DoubleSide;   // akarsu/göl: src/bw/akis.js
 let waterDone=false;
 function swapWater(){if(waterDone||!S.waterFx)return;let n=0;
  scene.traverse(o=>{const m=o.isMesh&&o.material;if(m&&m.isMeshStandardMaterial&&m.transparent&&m.color.getHex()===0x4f93b4&&Math.abs(m.opacity-0.92)<1e-3){o.material=waterMat2;n++;}});
  if(n)waterDone=true;}

 /* ---------- ağaç yaprak tonu: data/tree_colors.json (harita ajanı). Rüzgâr sallanması trees.js'te zaten var (wind uniform) ---------- */
 // Biçim: {"all":"#6b8a3a"} (ortalama yaprak rengi) ya da {"mean":[r,g,b]} (0–255). Türe göre ton için trees.js'in tür adını grup nesnesine koyması gerekir.
 function applyTreeColors(js){
  try{if(!js||!window.__trees)return false;let t=js.all||js.mean||js.leaf;if(!t)return false;
   const tgt=Array.isArray(t)?new THREE.Color(t[0]/255,t[1]/255,t[2]/255):new THREE.Color(t),ref=new THREE.Color(0x628238);
   const k=new THREE.Color(clamp(tgt.r/ref.r,0.6,1.5),clamp(tgt.g/ref.g,0.6,1.5),clamp(tgt.b/ref.b,0.6,1.5));
   for(const g of window.__trees.groups)for(const o of [g.lh,g.ll])if(o&&o.material&&!o.material.userData.rpTint){o.material.userData.rpTint=1;o.material.color.multiply(k);}
   return true;}catch(e){console.warn('tree_colors uygulanamadı',e);return false;}}
 if(window.TREE_COLORS)applyTreeColors(window.TREE_COLORS);else if(M.treeColors)applyTreeColors(M.treeColors);
 else if(Q.get('treecolors')==='1'||S.treeColorsFile)fetch('data/tree_colors.json').then(r=>r.ok?r.json():null).then(applyTreeColors).catch(()=>{});

 /* ---------- ayarları uygula ---------- */
 function setShadowMap(L,n){if(L.shadow.mapSize.x===n)return;if(L.shadow.map){L.shadow.map.dispose();L.shadow.map=null;}L.shadow.mapSize.set(n,n);}
 function apply(){
  if(S.quality!==curQ)setQuality(S.quality);
  U.rpShTaps.value=clamp(Math.round(S.shTaps||8),2,16);U.rpShRad.value=clamp(+S.shRad||1,0.4,4);
  setShadowMap(sun,S.shadowMap||2048);
  // telefon ekranı küçük ama çok sık pikselli: CSS pikseline göre 1,25'in altı kare kare görünüyor
  const tel=typeof TEL!=='undefined'&&TEL.on,pr=Math.min(tel&&TEL.hafif?1.1:tel?Math.max(TEL.sev>1?1:1.25,(S.pixelRatio||1.25)*1.5):S.pixelRatio||1.25,devicePixelRatio||1);
  if(Math.abs(renderer.getPixelRatio()-pr)>1e-3){renderer.setPixelRatio(pr);if(typeof resize==='function')resize();}
  if(!(S.bloom||S.vignette||S.grade))freePost();
  if(S.waterFx&&!waterDone)swapWater();
  su.uPhys.value=S.skyPhys?1:0;
 }
 const _as=window.__applySettings;
 window.__applySettings=function(){if(S.quality!==curQ)setQuality(S.quality);_as();apply();};

 /* ---------- kare sarmalayıcı ---------- */
 const _rf=renderFrame;let lastT=performance.now(),swapT=0;
 window.renderFrame=function(){
  const now=performance.now(),dt=Math.min(0.1,(now-lastT)/1000);lastT=now;
  preFrame(dt);if(!waterDone&&S.waterFx&&(swapT-=dt)<=0){swapT=2;swapWater();}
  _rf();
  try{postFrame();}catch(e){postOK=false;console.warn('Son işlem zinciri kapatıldı:',e);}
 };
 apply();
 return {PRESETS,setQuality,apply,skyColor,applyTreeColors,uniforms:U,info:()=>({quality:S.quality,pr:renderer.getPixelRatio(),post:!!fbTex,calls:renderer.info.render.calls,tris:renderer.info.render.triangles})};
})();
window.__rp=RENDER_PLUS;
