// Yılbaşı: havai fişekler + pankart çeken uçak. Gerçek takvimde 31 Dezember – 2 Januar arası kendiliğinden açılır (oyun gece 23:54'te başlar, saat yavaş akar).
// Zorla aç: ?yilbasi=1 · kapat: ?noyilbasi · konsol: YILBASI.ac(true/false)
(function(){
'use strict';
const Q=new URLSearchParams(location.search),g=new Date(),mm=g.getMonth(),dd=g.getDate();   // Eren: kendiliğinden açılmaz, yalnız ?yilbasi=1
const T=window.YILBASI={on:!Q.has('noyilbasi')&&Q.has('yilbasi'),ac(v){T.on=!!v;},yazi:'2027 bi gelemedin yarma'};
if(T.on&&!Q.has('time')){__settings.time=23.9;if(!Q.has('timescale'))__settings.timeScale=12;}
const dok=typeof TOUCH!=='undefined'&&TOUCH.on,KOVAN=dok?18:34,NP=dok?361:901,TOP=KOVAN*NP,PI2=Math.PI*2;
/* ---------- havai fişek: her kovan sabit bir dilim; hareketi ekran kartı hesaplar ---------- */
const A={p0:new Float32Array(TOP*3),v:new Float32Array(TOP*3),c:new Float32Array(TOP*3),z:new Float32Array(TOP*4)};   // z: doğum, ömür, sürükleme, boy
for(let i=0;i<TOP;i++)A.z[i*4]=-99;
const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(A.p0,3));geo.setAttribute('aV',new THREE.BufferAttribute(A.v,3));geo.setAttribute('aC',new THREE.BufferAttribute(A.c,3));geo.setAttribute('aZ',new THREE.BufferAttribute(A.z,4));
const U={uT:{value:0},uH:{value:800},uK:{value:1}};
const mat=new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
 vertexShader:`attribute vec3 aV,aC;attribute vec4 aZ;uniform float uT,uH;varying vec3 vC;varying float vA;
void main(){float t=uT-aZ.x,k=aZ.z,q=t/aZ.y;vA=0.0;vC=aC;if(t<0.0||q>1.0){gl_Position=vec4(2.0,2.0,2.0,1.0);gl_PointSize=0.0;return;}
 vec3 p=position+aV*(1.0-exp(-k*t))/k;p.y-=(aZ.w<0.0?0.0:2.6)*t*t*0.5*min(1.0,t*0.6);
 vA=(1.0-smoothstep(0.55,1.0,q));if(q>0.5)vA*=0.55+0.45*sin(uT*34.0+position.x*3.0+aV.x*17.0+aV.z*29.0);
 vC=mix(vec3(1.0,0.96,0.85)*max(aC.r,max(aC.g,aC.b)),aC,smoothstep(0.0,0.10,q));
 vec4 m=modelViewMatrix*vec4(p,1.0);gl_Position=projectionMatrix*m;gl_Position.z=min(gl_Position.z,gl_Position.w*0.9999);   // görüş mesafesinden uzakta da çizilir
 gl_PointSize=clamp(abs(aZ.w)*uH/-m.z,3.2,aZ.w<-40.0?uH*0.6:max(9.0,uH*0.024));if(aZ.w<-40.0)vA*=0.22;}`,
 fragmentShader:`varying vec3 vC;varying float vA;uniform float uK;void main(){vec2 d=gl_PointCoord-0.5;float r=length(d)*2.0;if(r>1.0||vA<0.01)discard;float c=exp(-r*r*5.0);gl_FragColor=vec4((vC*c+vec3(1.0)*exp(-r*r*26.0)*0.22)*vA*uK,1.0);}`});
const pts=new THREE.Points(geo,mat);pts.frustumCulled=false;pts.renderOrder=950;pts.name='havaifisek';scene.add(pts);
const RENK=[[1,.22,.16],[.25,.55,1],[.25,1,.42],[1,.72,.2],[.95,.3,1],[.3,1,.95],[1,.95,.8],[1,.42,.62]];
const rs=(a,b)=>a+Math.random()*(b-a);let sira=0,bek=[],son=0,yaziS=4,k0=1e9,k1=-1;
const yaz=(b,i,p,v,c,d,o,k,s)=>{const j=b*NP+i;if(b<k0)k0=b;if(b>k1)k1=b;A.p0.set(p,j*3);A.v.set(v,j*3);A.c.set(c,j*3);A.z.set([d,o,k,s],j*4);};
const gonder=()=>{for(const a of ['position','aV','aC','aZ']){const q=geo.attributes[a],n=q.itemSize*NP;q.updateRange.offset=k0*n;q.updateRange.count=(k1-k0+1)*n;q.needsUpdate=true;}k0=1e9;k1=-1;};
const bos=b=>{if(b<k0)k0=b;if(b>k1)k1=b;for(let i=0;i<NP;i++)A.z[(b*NP+i)*4]=-99;};
// yazı noktaları ("2027" patlaması)
let YZ=null;const yaziN=()=>{if(YZ)return YZ;const c=document.createElement('canvas');c.width=120;c.height=40;const x=c.getContext('2d');x.font='bold 40px Arial';x.textAlign='center';x.textBaseline='middle';x.fillStyle='#fff';x.fillText('2027',60,21);const d=x.getImageData(0,0,120,40).data,o=[];for(let j=0;j<40;j+=1)for(let i=0;i<120;i+=1)if(d[(j*120+i)*4+3]>128)o.push([i-60,20-j]);return YZ=o;};
function patla(b,p,t,tur,D){const c1=RENK[Math.random()*RENK.length|0],c2=Math.random()<.45?RENK[Math.random()*RENK.length|0]:c1,V=rs(62,108);yaz(b,NP-1,p,[0,.01,0],c1.map(e=>e*.55),t,.42,1,-46);const M1=NP-1;let st=null;
 if(tur==='yazi'){const N=yaziN(),cx=camera.position.x-p[0],cz=camera.position.z-p[2],l=Math.hypot(cx,cz)||1,rx=cz/l,rz=-cx/l,S=D*.0062;for(let i=0;i<M1;i++){const q=N[(i*(N.length/NP)+Math.random()*3)%N.length|0];yaz(b,i,p,[rx*q[0]*S*1.7,q[1]*S*1.7,rz*q[0]*S*1.7],i%5?[1,.7,.16]:[1,.95,.8],t,4.8,1.7,-Math.max(1.6,D*.0085));}return;}
 const hx=rs(-1,1),hy=rs(.3,1),hz=rs(-1,1),hl=Math.hypot(hx,hy,hz);
 // her yıldızın arkasında beş sönük kuyruk noktası
 for(let i=0;i<M1;i++){const kj=i%6;if(kj&&st){yaz(b,i,p,st.v,st.c.map(e=>e*(.8-.13*kj)),t+.05*kj,st.o,st.k,st.s*(1-.1*kj));continue;}const u=rs(-1,1),a=rs(0,PI2),r=Math.sqrt(1-u*u);let d=[r*Math.cos(a),u,r*Math.sin(a)],h=V*rs(.86,1.05),o=rs(1.9,2.7),k=1.5,s=5.4,c=i%12<6?c1:c2;
  if(tur==='halka'){const n=[hx/hl,hy/hl,hz/hl],q=d[0]*n[0]+d[1]*n[1]+d[2]*n[2];d=d.map((e,j)=>e-q*n[j]);const m=Math.hypot(...d)||1;d=d.map(e=>e/m);h=V*(i%24<18?1.05:.45);c=i%24<18?c1:c2;}
  else if(tur==='sogut'){h=V*rs(.5,1);o=rs(3.2,4.6);k=1.15;s=4.4;c=[1,.68,.24];}
  else if(tur==='krizantem'){h=V*(1.15-.5*(i%18)/18);o=rs(2.3,3.2);}
  st={v:d.map(e=>e*h),c,o,k,s};yaz(b,i,p,st.v,c,t,o,k,s);}}
T.simdi2027=()=>{yaziS=0;};
function at(t){   // yer seç → yükselen iz → patlama
 const f=new THREE.Vector3();camera.getWorldDirection(f);const yon=Math.atan2(f.z,f.x),yz=yaziS<=0;let a=Math.random()<.78||yz?yon+rs(-.75,.75)*(yz?.3:1):rs(0,PI2),D=yz?rs(330,420):rs(160,560);
 const x=camera.position.x+Math.cos(a)*D,z=camera.position.z+Math.sin(a)*D,yer=x>X0&&x<X1&&-z>Y0&&-z<Y1?hAt(x,-z):0,y0=Math.max(yer,Math.min(camera.position.y-15,yer+60)),y1=Math.max(y0+rs(85,125),camera.position.y+D*rs(.2,.36)),sr=1.5;
 const b=sira;sira=(sira+1)%KOVAN;bos(b);const n=26;for(let i=0;i<n;i++)yaz(b,i,[x+rs(-.4,.4),y0+(y1-y0)*(1-Math.pow(1-i/n,1.7)),z+rs(-.4,.4)],[rs(-1,1),-3,rs(-1,1)],[1,.7,.3],t+sr*i/n,.55,1,2.0);
 bek.push({b,p:[x,y1,z],t:t+sr,D,tur:yz?'yazi':['top','top','krizantem','halka','sogut'][Math.random()*5|0]});if(yz)yaziS=dok?20:26;else yaziS--;}
/* ---------- ses: gürültüden patlama; uzaklığa göre gecikir (340 m/s) ---------- */
let AC=null,gur=null,cik=null;const acS=()=>{try{if(!AC){AC=new (window.AudioContext||window.webkitAudioContext)();const n=AC.sampleRate*1.6|0;gur=AC.createBuffer(1,n,AC.sampleRate);const d=gur.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.exp(-i/n*7);cik=AC.createGain();cik.gain.value=.5;cik.connect(AC.destination);}if(AC.state==='suspended')AC.resume();}catch(e){}};
for(const e of ['pointerdown','keydown','touchend'])addEventListener(e,()=>{if(T.on)acS();},{passive:true});
function bum(D,tur){if(!AC||AC.state!=='running'||document.hidden)return;const s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain(),t=AC.currentTime+D/340;s.buffer=gur;s.playbackRate.value=rs(.55,.95);f.type='lowpass';f.frequency.value=Math.max(180,1700-D*2.1);g.gain.value=Math.min(.9,95/(D+60));s.connect(f);f.connect(g);g.connect(cik);s.start(t);
 if(tur==='sogut'||tur==='krizantem')for(let i=0;i<7;i++){const q=AC.createBufferSource(),h=AC.createGain();q.buffer=gur;q.playbackRate.value=rs(3,5);h.gain.value=g.gain.value*.12;q.connect(h);h.connect(cik);q.start(t+rs(.7,1.9),0,.12);}}
/* ---------- uçak ve pankart ---------- */
const uc=new THREE.Group();uc.name='yilbasiucak';scene.add(uc);const M=c=>new THREE.MeshLambertMaterial({color:c,emissive:c,emissiveIntensity:.28}),kr=M(0xd8262b),by=M(0xf1f1ee),ko=M(0x26292e);
const ek=(g,m,x,y,z,rx=0,ry=0,rz=0)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);uc.add(o);return o;};   // burun +x
ek(new THREE.CylinderGeometry(.62,.78,3.6,10),by,.9,0,0,0,0,Math.PI/2);ek(new THREE.CylinderGeometry(.62,.2,4.4,10),by,-3.05,.06,0,0,0,-Math.PI/2+Math.PI);ek(new THREE.CylinderGeometry(.3,.62,.7,10),kr,3.0,0,0,0,0,-Math.PI/2);
ek(new THREE.BoxGeometry(1.9,.85,1.25),ko,.7,.72,0);ek(new THREE.BoxGeometry(1.6,.16,11),kr,.75,1.2,0);ek(new THREE.BoxGeometry(1,.1,3.8),kr,-4.8,.25,0);ek(new THREE.BoxGeometry(1.1,1.6,.12),kr,-4.9,.95,0);
for(const s of [-1,1]){ek(new THREE.BoxGeometry(.1,1.9,.1),ko,.75,.35,s*1.5,s*.95);ek(new THREE.CylinderGeometry(.34,.34,.2,12),ko,.5,-1.25,s*1.2,Math.PI/2);ek(new THREE.BoxGeometry(.12,1,.12),ko,.5,-.8,s*.85,-s*.75);}
const per=ek(new THREE.BoxGeometry(.06,2.1,.16),ko,3.4,0,0);uc.traverse(o=>{if(o.isMesh)o.frustumCulled=false;});uc.scale.setScalar(1.7);
const isik=(c,x,y,z)=>{const o=ek(new THREE.SphereGeometry(.17,8,6),new THREE.MeshBasicMaterial({color:c}),x,y,z);return o;},lk=isik(0xff2020,.75,1.2,-5.55),ly=isik(0x20ff40,.75,1.2,5.55),lb=isik(0xffffff,-5.4,1.7,0);
const PB=78,PH=9.5,PS=40,pg=[0,1].map(()=>{const g=new THREE.PlaneGeometry(1,1,PS,1);return g;});
const pt=(()=>{const c=document.createElement('canvas');c.width=2048;c.height=250;const x=c.getContext('2d');x.fillStyle='#fbfaf4';x.fillRect(0,0,2048,250);x.fillStyle='#c8161d';x.fillRect(0,0,2048,15);x.fillRect(0,235,2048,15);x.textAlign='center';x.textBaseline='middle';let s=190;do{s-=4;x.font='bold '+s+'px Arial';}while(x.measureText(T.yazi).width>1960);x.fillStyle='#14161c';x.fillText(T.yazi,1024,130);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=8;return t;})();
const pm=pg.map((g,i)=>{const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({map:pt,side:i?THREE.BackSide:THREE.FrontSide,fog:false}));if(i){const u=g.attributes.uv;for(let k=0;k<u.count;k++)u.setX(k,1-u.getX(k));}m.frustumCulled=false;m.name='yilbasipankart';scene.add(m);return m;});
const ip=new THREE.Line(new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(new Float32Array(9),3)),new THREE.LineBasicMaterial({color:0x3a3a3a}));ip.frustumCulled=false;scene.add(ip);
const R=185,HIZ=21,mrk=new THREE.Vector3(NaN);let aci=1.2;
const yer=(a,o)=>{o[0]=mrk.x+Math.cos(a)*R;o[2]=mrk.z+Math.sin(a)*R;o[1]=mrk.y;return o;};
function ucak(t,dt){const hx=P.x,hz=-P.y,hy=Math.max((typeof MOD!=='undefined'&&MOD.kam&&MOD.kp?MOD.kp.y:hero.position.y)+62,78);if(!(Math.abs(mrk.x-hx)<900&&Math.abs(mrk.z-hz)<900))mrk.set(hx,hy,hz);const k=1-Math.exp(-dt*.35);mrk.x+=(hx-mrk.x)*k;mrk.z+=(hz-mrk.z)*k;mrk.y+=(hy-mrk.y)*k;
 aci=(aci+HIZ/R*dt)%PI2;const p=yer(aci,[0,0,0]);uc.position.set(p[0],p[1]+Math.sin(t*.7)*1.2,p[2]);uc.rotation.set(0,-aci-Math.PI/2,0);uc.rotateX(.16);per.rotation.x=t*47;lb.visible=t%1.1<.12;lk.visible=ly.visible=true;
 // pankart uçağın geçtiği yolu izler
 const b0=aci-17/R,q=[0,0,0];for(let s=0;s<2;s++){const a=pg[s].attributes.position;for(let i=0;i<=PS;i++){const u=i/PS,w=Math.sin(u*9-t*4.2)*(.25+1.1*u)+Math.sin(u*21-t*7)*.22*u;yer(b0-u*PB/R,q);const n=1+w/R,X=mrk.x+(q[0]-mrk.x)*n,Z=mrk.z+(q[2]-mrk.z)*n,Y=mrk.y-1.5-u*1.8+Math.sin(u*6-t*3)*.35;a.setXYZ(i,X,Y+PH/2,Z);a.setXYZ(i+PS+1,X,Y-PH/2,Z);}a.needsUpdate=true;}
 const a=pg[0].attributes.position,l=ip.geometry.attributes.position;l.setXYZ(0,a.getX(0),a.getY(0),a.getZ(0));l.setXYZ(1,uc.position.x-Math.cos(aci+Math.PI/2)*8,uc.position.y,uc.position.z-Math.sin(aci+Math.PI/2)*8);l.setXYZ(2,a.getX(PS+1),a.getY(PS+1),a.getZ(PS+1));l.needsUpdate=true;}
/* ---------- döngü ---------- */
let onc=performance.now();const kapali=()=>typeof CUTSCENE!=='undefined'&&CUTSCENE.active||typeof UBAHN_STATION!=='undefined'&&UBAHN_STATION.underground||window.TUNEL&&TUNEL.ici;
T.adim=function(t,dt){const h=((__settings.time%24)+24)%24,kar=h>=17.8||h<6.8,gz=T.on&&!kapali();uc.visible=ip.visible=pm[0].visible=pm[1].visible=gz;pts.visible=gz;if(!gz){bek.length=0;return;}
 ucak(t,dt);U.uT.value=t;U.uH.value=renderer.domElement.height/(2*Math.tan(camera.fov*Math.PI/360));U.uK.value=kar?1.5:.9;const ko2=h>23.97||h<1?1.7:1;   // gece yarısından sonra yoğunlaşır
 let dg=false;if(t>son){at(t);if(Math.random()<.35)at(t+rs(.1,.5));if(Math.random()<.12)for(let i=0;i<3;i++)at(t+.25*i);son=t+rs(.12,.5)*(kar?1:2.2)*(dok?1.6:1)/ko2;dg=true;}
 for(let i=bek.length-1;i>=0;i--){const b=bek[i];if(t<b.t)continue;patla(b.b,b.p,t,b.tur,b.D);bum(b.D,b.tur);bek.splice(i,1);dg=true;}if(dg)gonder();};
(function don(){requestAnimationFrame(don);const n=performance.now(),dt=Math.min(.1,(n-onc)/1000);onc=n;if(!T.on&&!pts.visible)return;if(typeof P==='undefined'||typeof hero==='undefined')return;T.adim(n/1000,dt);})();
})();
