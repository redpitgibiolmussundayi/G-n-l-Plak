// Stuttgart Open World — Kare çizimi: gölge güncelleme + ucuz ekran-uzayı ortam kapatma (AO)
// Not: Dosyalar klasik <script> olarak sırayla yüklenir; üst seviye const/let'ler ortak (global) kapsamdadır.
// lighting.js'ten sonra yüklenir. main.js her karede renderFrame() çağırır.
//
// AO yöntemi (Intel Iris Xe için ucuz):
//  1) Yarım çözünürlükte yalnız-derinlik ön geçişi (renk yok, MSAA yok).
//  2) Yarım çözünürlükte 10 örnekli, normal-yönelimli AO (derinlikten konum/normal kurulur), ~1 m yarıçap.
//  3) Tam ekran tek üçgen çifti: 4 dokulu bulanıklaştırıp ana görüntüyle ÇARPIMSAL karıştırma (ek tam çözünürlüklü hedef yok).
//  Uzaklıkla (60–160 m) söner. __settings.ao=false → hiç maliyet yok.

const _fsGeo=new THREE.PlaneGeometry(2,2),_fsCam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
const _fsVS='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.0,1.0);}';
const aoDepthMat=new THREE.MeshBasicMaterial({colorWrite:false,side:THREE.DoubleSide,fog:false});
const aoMat=new THREE.ShaderMaterial({
 uniforms:{tDepth:{value:null},uNear:{value:camera.near},uFar:{value:camera.far},uP:{value:new THREE.Vector2(1,1)},uTexel:{value:new THREE.Vector2()},uRad:{value:1.3},uStr:{value:3.2}},
 vertexShader:_fsVS,
 fragmentShader:`#include <packing>
uniform sampler2D tDepth;uniform float uNear,uFar,uRad,uStr;uniform vec2 uP,uTexel;varying vec2 vUv;
float vz(vec2 uv){return perspectiveDepthToViewZ(texture2D(tDepth,uv).x,uNear,uFar);}
vec3 vp(vec2 uv,float z){return vec3((uv*2.0-1.0)/uP*(-z),z);}
void main(){
 float z=vz(vUv);
 if(z<-170.0){gl_FragColor=vec4(1.0);return;}
 vec3 p=vp(vUv,z);
 vec2 ex=vec2(uTexel.x,0.0),ey=vec2(0.0,uTexel.y);
 vec3 pr=vp(vUv+ex,vz(vUv+ex)),pl=vp(vUv-ex,vz(vUv-ex)),pu=vp(vUv+ey,vz(vUv+ey)),pd=vp(vUv-ey,vz(vUv-ey));
 vec3 dx=abs(pr.z-p.z)<abs(pl.z-p.z)?pr-p:p-pl;
 vec3 dy=abs(pu.z-p.z)<abs(pd.z-p.z)?pu-p:p-pd;
 vec3 n=normalize(cross(dx,dy));if(dot(n,p)>0.0)n=-n;
 float ign=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(0.06711056,0.00583715))));
 vec2 sc=uRad*0.5/(-z)*uP;float m=min(1.0,0.12/max(sc.y,1e-5));sc*=m;
 float r2=uRad*uRad*m*m,occ=0.0;
 for(int i=0;i<10;i++){
  float fi=(float(i)+ign)/10.0,a=ign*6.2832+float(i)*2.39996;
  vec2 suv=vUv+vec2(cos(a),sin(a))*sqrt(fi)*sc;
  vec3 v=vp(suv,vz(suv))-p;float d2=dot(v,v);
  occ+=max(0.0,dot(v,n)*inversesqrt(d2+1e-4)-0.1)*max(0.0,1.0-d2/(r2*1.6));
 }
 float ao=1.0-uStr*occ/10.0;
 ao=mix(ao,1.0,smoothstep(60.0,160.0,-z));
 gl_FragColor=vec4(vec3(clamp(ao,0.0,1.0)),1.0);
}`,depthTest:false,depthWrite:false});
const aoCompMat=new THREE.ShaderMaterial({
 uniforms:{tAO:{value:null},uTexel:{value:new THREE.Vector2()}},
 vertexShader:_fsVS,
 fragmentShader:`uniform sampler2D tAO;uniform vec2 uTexel;varying vec2 vUv;
void main(){vec2 t=uTexel*0.9;
 float a=texture2D(tAO,vUv+vec2(-t.x,-t.y)).r+texture2D(tAO,vUv+vec2(t.x,-t.y)).r+texture2D(tAO,vUv+vec2(-t.x,t.y)).r+texture2D(tAO,vUv+vec2(t.x,t.y)).r;
 gl_FragColor=vec4(vec3(a*0.25),1.0);}`,
 depthTest:false,depthWrite:false,blending:THREE.CustomBlending,blendEquation:THREE.AddEquation,blendSrc:THREE.DstColorFactor,blendDst:THREE.ZeroFactor});
const _aoScene=new THREE.Scene(),_aoQuad=new THREE.Mesh(_fsGeo,aoMat);_aoQuad.frustumCulled=false;_aoScene.add(_aoQuad);
const _cpScene=new THREE.Scene(),_cpQuad=new THREE.Mesh(_fsGeo,aoCompMat);_cpQuad.frustumCulled=false;_cpScene.add(_cpQuad);
let aoOn=false,aoDepthRT=null,aoRT=null;const _dbs=new THREE.Vector2();
function aoSetEnabled(on){aoOn=on;if(!on&&_blitRT){_blitRT.depthTexture.dispose();_blitRT.dispose();_blitRT=null;}if(!on&&aoRT){aoDepthRT.depthTexture.dispose();aoDepthRT.dispose();aoRT.dispose();aoDepthRT=aoRT=null;}}
function _aoTargets(){renderer.getDrawingBufferSize(_dbs);const w=Math.max(1,_dbs.x>>1),h=Math.max(1,_dbs.y>>1);
 if(aoRT&&aoRT.width===w&&aoRT.height===h)return;
 if(aoRT){aoDepthRT.depthTexture.dispose();aoDepthRT.dispose();aoRT.dispose();}
 aoDepthRT=new THREE.WebGLRenderTarget(w,h,{depthBuffer:true,stencilBuffer:false,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,generateMipmaps:false});
 aoDepthRT.depthTexture=new THREE.DepthTexture(w,h,THREE.UnsignedIntType);
 aoRT=new THREE.WebGLRenderTarget(w,h,{depthBuffer:false,stencilBuffer:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,generateMipmaps:false});
 aoMat.uniforms.tDepth.value=aoDepthRT.depthTexture;aoMat.uniforms.uTexel.value.set(1/w,1/h);
 aoCompMat.uniforms.tAO.value=aoRT.texture;aoCompMat.uniforms.uTexel.value.set(1/w,1/h);}
// derinlik geçişinde gizlenenler: gökyüzü, şeffaflar, noktalar (fıskiye), stencil maskeleri
let _aoHide=[],_aoHideAge=1e9;
function _aoCollect(){_aoHide=[];scene.traverse(o=>{if(!(o.isMesh||o.isPoints||o.isLine))return;const m=o.material;
 if(o.isPoints||o.isLine||o.userData.noAO||(m&&(Array.isArray(m)||m.transparent||m.stencilWrite||m.colorWrite===false||m.isShaderMaterial)))_aoHide.push(o);});_aoHideAge=0;}
// Derinlik kopyası: ana görüntünün derinliği GPU'da kopyalanır (blit) → sahne AO için ikinci kez çizilmez (~1,6 M üçgen tasarruf).
// Sürücü desteklemezse (GL hatası) eski yönteme (yarım çözünürlükte derinlik geçişi) dönülür.
let _blitOK=renderer.capabilities.isWebGL2,_blitTested=false,_blitRT=null;
function _blitDepth(){
 const gl=renderer.getContext();renderer.getDrawingBufferSize(_dbs);const w=_dbs.x|0,h=_dbs.y|0;
 if(!_blitRT||_blitRT.width!==w||_blitRT.height!==h){if(_blitRT){_blitRT.depthTexture.dispose();_blitRT.dispose();}
  _blitRT=new THREE.WebGLRenderTarget(w,h,{depthBuffer:true,stencilBuffer:true,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,generateMipmaps:false});
  _blitRT.depthTexture=new THREE.DepthTexture(w,h,THREE.UnsignedInt248Type);_blitRT.depthTexture.format=THREE.DepthStencilFormat;_blitTested=false;}
 renderer.setRenderTarget(_blitRT);const fb=renderer.properties.get(_blitRT).__webglFramebuffer;
 if(!_blitTested)while(gl.getError()!==gl.NO_ERROR);
 gl.bindFramebuffer(gl.READ_FRAMEBUFFER,null);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,fb);
 gl.blitFramebuffer(0,0,w,h,0,0,w,h,gl.DEPTH_BUFFER_BIT,gl.NEAREST);
 gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
 if(!_blitTested){_blitTested=true;const e=gl.getError();if(e!==gl.NO_ERROR){_blitOK=false;console.info('Derinlik kopyası desteklenmiyor ('+e+'), AO ayrı geçişle çiziliyor.');return false;}}
 return true;}
function _renderAO(){
 _aoTargets();
 if(_blitOK&&_blitDepth())aoMat.uniforms.tDepth.value=_blitRT.depthTexture;
 else{aoMat.uniforms.tDepth.value=aoDepthRT.depthTexture;_aoGeometry();}
 aoMat.uniforms.uP.value.set(camera.projectionMatrix.elements[0],camera.projectionMatrix.elements[5]);
 aoMat.uniforms.uNear.value=camera.near;aoMat.uniforms.uFar.value=camera.far;
 renderer.setRenderTarget(aoRT);renderer.render(_aoScene,_fsCam);
 renderer.setRenderTarget(null);const ac=renderer.autoClear;renderer.autoClear=false;renderer.render(_cpScene,_fsCam);renderer.autoClear=ac;}
function _aoGeometry(){
 if(++_aoHideAge>60)_aoCollect();
 const vis=[];for(const o of _aoHide)if(o.visible){o.visible=false;vis.push(o);}
 const bg=scene.background,fog=scene.fog;scene.background=null;scene.fog=null;scene.overrideMaterial=aoDepthMat;
 renderer.setRenderTarget(aoDepthRT);renderer.clear(true,true,false);renderer.render(scene,camera);
 scene.overrideMaterial=null;scene.background=bg;scene.fog=fog;for(const o of vis)o.visible=true;}

/* ---------- kare ---------- */
// FPS izleme: aoAuto açıksa ilk ~3 sn'de kare süresi ortalaması 30 ms'yi geçerse AO kapanır.
const perfStat={frames:0,acc:0,last:0,avgMs:0};
renderer.info.autoReset=false;   // info = tüm kare (gölge + ana + AO) toplamı
function renderFrame(){
 const now=performance.now();
 if(perfStat.last){const d=now-perfStat.last;perfStat.frames++;if(perfStat.frames>30){perfStat.acc+=d;perfStat.avgMs=perfStat.acc/(perfStat.frames-30);}
  if(perfStat.frames===210&&__settings.aoAuto&&aoOn&&perfStat.avgMs>30){__settings.ao=false;aoSetEnabled(false);console.info('AO kapatıldı (ortalama kare '+perfStat.avgMs.toFixed(1)+' ms).');}}
 perfStat.last=now;
 renderer.info.reset();
 skyDome.position.copy(camera.position);
 if(typeof HIZ!=='undefined')HIZ.frame();   // arazi LOD + otomatik kalite (hizlandirma.js)
 renderer.shadowMap.needsUpdate=sunShadowLive;   // gece kapalı (daynight.js) · uzak kademe autoUpdate=false
 NEAR_CACHE.render(()=>renderer.render(scene,camera));   // duran objelerin yakın gölgesi önbellekten (lighting.js)
 if(aoOn)_renderAO();
}
applySettings();
