/* Trene binme. F (telefonda "Bin"/"İn"): kapının önünde bin, tren durunca in. İçeride WASD yürü, Boşluk otur/kalk, V içeriden/dışarıdan bakış.
   Çift katlı trende vagon ucundaki basamaklar: sağdaki yukarı, soldaki aşağı. Trenler: src/world/fernbahn.js · iç mekân: BAHN_MODELLE.innen
   main.js kare başına ZUG.kare çağırır (ZUG.ici iken). */
window.ZUG=(function(){
'use strict';
const Z={ici:false,T:null,i:0,x:0,z:0,o:0,sitz:null},F=()=>window.FERNBAHN,film=()=>typeof CUTSCENE!=='undefined'&&CUTSCENE.active,yaziyor=()=>/^(INPUT|TEXTAREA)$/.test((document.activeElement||{}).tagName||''),dok=()=>typeof TOUCH!=='undefined'&&TOUCH.on;
const IN={},inn=c=>{const o=Z.T&&Z.T.tur>.6?1:0,k=c.m+o;return IN[k]||(IN[k]=BAHN_MODELLE.innen(c.art,c.cab,!!o));},O={},m4=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),v=new THREE.Vector3(),k=new THREE.Vector3(),one=new THREE.Vector3(1,1,1);
const mat=new THREE.MeshBasicMaterial({vertexColors:true,fog:false}),grp=new THREE.Group();grp.visible=false;grp.name='zug-innen';scene.add(grp);const ic=[0,1,2].map(()=>{const m=new THREE.Mesh(new THREE.BufferGeometry(),mat);m.matrixAutoUpdate=false;m.frustumCulled=false;m.userData.noAO=true;grp.add(m);return m;});
// vagon içi gösterge
const ec=document.createElement('canvas');ec.width=640;ec.height=112;const et=new THREE.CanvasTexture(ec);et.encoding=THREE.sRGBEncoding;const em=new THREE.MeshBasicMaterial({map:et,toneMapped:false,fog:false}),ek=[0,1].map(()=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(.92,.161),em);m.matrixAutoUpdate=false;grp.add(m);return m;});
const st=document.createElement('style');st.textContent=`#zHud{position:fixed;left:50%;top:calc(14px + env(safe-area-inset-top));transform:translateX(-50%);z-index:42;background:rgba(12,16,20,.86);color:#f3f1e8;border-radius:10px;padding:8px 16px;font:600 16px Barlow,system-ui,sans-serif;display:none;text-align:center;pointer-events:none;max-width:86vw}#zHud small{display:block;font-weight:500;font-size:13px;color:#ffca6b;margin-top:2px}body.zug #zHud{display:block}body.cut #zHud{display:none}
#zPer{position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;transition:opacity .45s;z-index:41}#zPer.ac{opacity:1}`;document.head.appendChild(st);
const el=(id)=>{const d=document.createElement('div');d.id=id;document.body.appendChild(d);return d;},hud=el('zHud'),per=el('zPer');hud.setAttribute('role','status');
const haber=m=>window.SUR&&SUR.haber&&SUR.haber(m);
// oyuncunun önündeki kapı
Z.yakin=function(){const f=F();if(!f||!f.ready||Z.ici||film()||MOD.kam||!__settings.trains)return null;const hy=hero.position.y;let b=null,bd=2.1;
 for(const T of f.zuege){if(T.v>.15||!(T.st==='steht'||T.dwell>1))continue;if(T.st==='aus'&&T.dwell>0)continue;T.t.k.forEach((c,i)=>{f.auto(T,c,O);const dx=P.x-O.x,dy=P.y-O.y;if(dx*dx+dy*dy>420||hy<O.z-.6||hy>O.z+2)return;const u=dx*Math.cos(O.w)+dy*Math.sin(O.w),w=dx*Math.sin(O.w)-dy*Math.cos(O.w);if(Math.abs(w)>3.5)return;for(const d of BAHN_MODELLE.KAPI[c.m]){const m=Math.abs(u-(d[0]+d[1])/2);if(m<bd){bd=m;b={T,i,x:(d[0]+d[1])/2,z:Math.sign(w)*.75};}}});}
 return b;};
Z.bin=function(b){b=b||Z.yakin();if(!b)return false;const T=b.T;Z.eskiFps=MOD.fps;if(!MOD.fps)MOD.gozModu(true);Object.assign(Z,{ici:true,T,i:b.i,x:b.x,z:b.z,o:0,sitz:null,hw:null,y:null});T.gast=true;P.spd=0;if(T.st==='steht'){T.wunsch=true;T.warte=Math.min(Math.max(T.warte,9),14);}else T.dwell=Math.min(T.dwell,12);
 f0();camYaw=O.w+(b.z>0?Math.PI/2:-Math.PI/2)+Math.PI;document.body.classList.add('zug');ton(true);gong();haber(dok()?'Çubukla yürü · Zıpla: otur/kalk · İn: tren durunca':'WASD yürü · Boşluk otur/kalk · V dışarıdan bak · F in');Z.hudT=0;return true;};
const f0=()=>F().auto(Z.T,Z.T.t.k[Z.i],O);
Z.son=function(){Z.ici=false;if(Z.T)Z.T.gast=false;Z.T=null;grp.visible=false;F().gizle=null;document.body.classList.remove('zug');ton(false);if(tun)tun.visible=false;P.spd=0;MOD.sifir();if(!Z.eskiFps&&MOD.fps)MOD.gozModu(false);else hero.visible=!MOD.fps;camCur=null;};
Z.cik=function(zorla){if(!Z.ici)return;const T=Z.T;if(!zorla&&(T.v>.1||!(T.st==='steht'||T.dwell>0)))return haber('Tren durunca inebilirsin.');const f=F();let ok=null;
 const V=T.t.k.map((c,i)=>i).sort((a,b)=>Math.abs(a-Z.i)-Math.abs(b-Z.i));
 for(const i of V){const c=T.t.k[i];f.auto(T,c,O);const D=BAHN_MODELLE.KAPI[c.m].slice().sort((a,b)=>i===Z.i?Math.abs(a[0]-Z.x)-Math.abs(b[0]-Z.x):0);for(const d of D){for(const s of Z.z>=0?[1,-1]:[-1,1]){const u=(d[0]+d[1])/2,w=s*2.45,x=O.x+Math.cos(O.w)*u+Math.sin(O.w)*w,y=O.y+Math.sin(O.w)*u-Math.cos(O.w)*w;hero.position.set(x,O.z+.9,-y);P.x=x;P.y=y;const g=groundH(x,y);if(Math.abs(g-O.z-.7)<.75&&!blocked(x+.02,y)){ok=[x,y,g,O.w+(s>0?-1:1)*Math.PI/2];break;}}if(ok)break;}if(ok)break;}
 if(!ok){if(T.C&&T.st==='aus')ok=[2685.7,2609,-17.9,0];else{const m=HBF_OBEN.mitte((T.g-1)>>1,60);ok=[m[0],m[1],1.7,0];}}
 Z.son();P.x=ok[0];P.y=ok[1];P.a=ok[3];hero.position.set(ok[0],ok[2],-ok[1]);camYaw=ok[3]+Math.PI;gong();};
Z.otur=function(){if(!Z.ici)return;if(Z.sitz){Z.sitz=null;return;}const G=inn(Z.T.t.k[Z.i]),y=G.kat(Z.x,Z.z,Z.o).y;let b=null,bd=1.7;for(const s of G.sitz){if(Math.abs(s[1]-y)>.4)continue;const d=Math.hypot(s[0]-Z.x,(s[2]-Z.z)*.6);if(d<bd){bd=d;b=s;}}if(b){Z.sitz=b;Z.z=Math.sign(b[2])*.15;}else haber('Burada koltuk yok.');};
Z.tus=function(){if(Z.ici){Z.cik();return true;}const b=Z.yakin();return b?Z.bin(b):false;};
Z.yazi=()=>Z.ici?(Z.T.v<.1&&(Z.T.st==='steht'||Z.T.dwell>0)?'İn':'Trende'):Z.yakin()?'Trene bin':null;
// ---- ses: tekerlek uğultusu + kapı sinyali (üretilmiş)
let AC=null,gn=null,fl=null,src=null;function ton(an){try{if(an){if(!AC)AC=new (window.AudioContext||window.webkitAudioContext)();AC.resume();const n=AC.sampleRate*2,b=AC.createBuffer(1,n,AC.sampleRate),d=b.getChannelData(0);let l=0;for(let i=0;i<n;i++){l=l*.97+(Math.random()*2-1)*.03;d[i]=l*6;}src=AC.createBufferSource();src.buffer=b;src.loop=true;fl=AC.createBiquadFilter();fl.type='lowpass';fl.frequency.value=180;gn=AC.createGain();gn.gain.value=0;src.connect(fl);fl.connect(gn);gn.connect(AC.destination);src.start();}else if(src){const s=src;gn.gain.setTargetAtTime(0,AC.currentTime,.2);src=null;setTimeout(()=>s.stop(),900);}}catch(x){src=null;}}
function gong(){if(!AC)return;try{[523,659].forEach((f,i)=>{const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime+i*.22;o.frequency.value=f;o.type='sine';g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.07,t+.02);g.gain.exponentialRampToValueAtTime(.0006,t+.7);o.connect(g);g.connect(AC.destination);o.start(t);o.stop(t+.75);});}catch(x){}}
// ---- tünel borusu: hattın araziden 3,5 m'den derin kısmı, oyuncunun çevresinde
let tun=null,tunS=-1e9;const tm=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,fog:false});
function tunnel(){const T=Z.T,W=T.W,s0=T.a+T.t.k[Z.i].s;if(Math.abs(s0-tunS)<25&&tun)return;tunS=s0;const A={},B={},P3=[],C=[],N=12,f=F();const tief=s=>{f.pos(W,s,A);return hAt(A.x,A.y)-A.z>3.5;};
 for(let s=Math.max(0,s0-190);s<Math.min(W.L-5,s0+260);s+=5){if(!tief(s))continue;f.pos(W,s,A);f.pos(W,s+5,B);const l=Math.hypot(B.x-A.x,B.y-A.y)||1,nx=-(B.y-A.y)/l,ny=(B.x-A.x)/l,R=(Q,j)=>{const a=-.35+(Math.PI+.7)*j/N,r=3.75;return [Q.x+nx*Math.cos(a)*r,Q.z+1.6+Math.sin(a)*r,-(Q.y+ny*Math.cos(a)*r)];},li=Math.round(s/5)%5===0;
  for(let j=0;j<N;j++){const p=[R(A,j),R(B,j),R(B,j+1),R(A,j+1)],h=(j===2||j===N-3)&&li,g=h?[.85,.8,.66]:[.11,.108,.1].map(c=>c*(1+.35*((j+Math.round(s/5))%2)));for(const n of [0,1,2,0,2,3]){P3.push(...p[n]);C.push(...g);}}}
 if(!tun){tun=new THREE.Mesh(new THREE.BufferGeometry(),tm);tun.frustumCulled=false;tun.name='zug-tunnel';scene.add(tun);}tun.geometry.dispose();const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P3,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));tun.geometry=g;tun.visible=P3.length>0;Z.imTunnel=tief(s0);}
// ---- son durak / harita sonu
function kurtar(txt,x,y,z){per.classList.add('ac');Z.son();P.x=x;P.y=y;hero.position.set(x,z,-y);haber(txt);setTimeout(()=>per.classList.remove('ac'),1400);}
const bag=setInterval(()=>{const f=F();if(!f||!f.ready)return;clearInterval(bag);f.letzter=T=>{if(Z.ici&&Z.T===T){Z.cik(true);haber('Bad Cannstatt: son durak. Dönüş treni aynı peronda, Gleis 5.');}};
 f.ende=T=>{if(!Z.ici||Z.T!==T)return;const m=HBF_OBEN.mitte((T.g-1)>>1,60);kurtar('Harita burada bitiyor, '+T.ziel+' henüz yok. Hbf\'ye döndün. Gleis 12–16 Bad Cannstatt\'a gider.',m[0],m[1],1.7);};},400);
function anzeige(){const T=Z.T,aus=T.st!=='ein',nh=T.st==='steht'?(T.C?'Bad Cannstatt':T.ziel):aus?(T.C&&!T.halt?'Bad Cannstatt':T.ziel):(!T.halt&&T.C?'Bad Cannstatt':'Stuttgart Hbf'),steht=T.v<.1,da=T.dwell>0?'Bad Cannstatt':T.st==='steht'?'Stuttgart Hbf':null,g=ec.getContext('2d');
 g.fillStyle='#0a0c0d';g.fillRect(0,0,640,112);g.textBaseline='middle';g.fillStyle='#ffb43a';g.font='600 40px HbfText, Arial';g.fillText(T.linie+'  '+T.ziel,18,34,600);g.fillStyle='#f4efe2';g.font='500 32px HbfText, Arial';g.fillText(da?da:'Nächster Halt: '+nh,18,82,470);g.textAlign='right';g.fillStyle='#9fd6c9';g.fillText(Math.round(T.v*3.6)+' km/h',622,82);g.textAlign='left';et.needsUpdate=true;
 const zeile=T.st==='steht'?(T.warte>0?'Kalkışa '+Math.ceil(T.warte)+' sn':'Ray dolu, yeşil sinyal bekleniyor'):T.dwell>0?(aus?'Bad Cannstatt · '+(dok()?'İn':'F: in'):'Bad Cannstatt · kalkışa '+Math.ceil(T.dwell)+' sn'):T.C&&!aus&&!T.zone&&steht?'Hbf önünde sinyal bekleniyor':(Z.imTunnel?'Tünel · ':'')+Math.round(T.v*3.6)+' km/h';
 hud.textContent=T.linie+' → '+T.ziel+(da?'':'  ·  Nächster Halt: '+nh);const s=document.createElement('small');s.textContent=zeile;hud.appendChild(s);if(da!==Z.da){if(da)gong();Z.da=da;}}
Z.kare=function(dt){const f=F(),T=Z.T;f.bewege(dt);if(!Z.ici)return;if(!f.zuege.includes(T)){Z.son();return;}if(T.st==='steht'&&!T.wunsch&&T.warte<=0)T.wunsch=true;
 f0();if(Z.hw!==null){let d=O.w-Z.hw;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;camYaw+=d;}Z.hw=O.w;
 let ix=0,iy=0;if(!yaziyor()&&MOD.fps){if(keys.KeyW||keys.ArrowUp)iy++;if(keys.KeyS||keys.ArrowDown)iy--;if(keys.KeyA||keys.ArrowLeft)ix--;if(keys.KeyD||keys.ArrowRight)ix++;if(dok()&&(TOUCH.ix||TOUCH.iy)){ix=TOUCH.ix;iy=TOUCH.iy;}}
 let G=inn(T.t.k[Z.i]);const l=Math.hypot(ix,iy);if(l>.2){Z.sitz=null;const a=camYaw+Math.PI,s=(keys.ShiftLeft||(dok()&&TOUCH.run)?3.4:1.7)*dt/l,wx=(Math.cos(a)*iy+Math.sin(a)*ix)*s,wy=(Math.sin(a)*iy-Math.cos(a)*ix)*s,c=Math.cos(O.w),n=Math.sin(O.w),du=wx*c+wy*n,dw=wx*n-wy*c;
  Z.x+=du;Z.z+=dw;Z.ph=(Z.ph||0)+Math.abs(du)*4;const c0=T.t.k[Z.i];
  // vagon değiştirme
  const ueber=(Z.x>G.xe-.04&&!c0.cab)?1:Z.x<G.xa+.04?-1:0;if(ueber){const ri=(c0.um?-1:1)*ueber,j=Z.i+ri,c1=T.t.k[j];if(c1){const G1=inn(c1),um=!!c0.um!==!!c1.um;Z.i=j;Z.x=(ri>0)===!c1.um?G1.xa+.08:G1.xe-.08;if(um)Z.z=-Z.z;G=G1;f0();Z.hw=O.w;}}
  Z.x=Math.max(G.xa+.02,Math.min(G.xe-(T.t.k[Z.i].cab?.45:.02),Z.x));}
 const s2=G.seite&&G.seite(Z.x,Z.o),gw=G.gang(Z.x,Z.o);if(!Z.sitz){const lo=s2?s2[0]:-gw,hi=s2?s2[1]:gw;const t=Math.max(lo,Math.min(hi,Z.z));Z.z+=(t-Z.z)*Math.min(1,dt*(s2?30:9));if(Math.abs(Z.z)>1.2)Z.z=Math.sign(Z.z)*1.2;}
 const ka=G.kat(Z.x,Z.z,Z.o);Z.o=ka.o;Z.y=Z.y===null?ka.y:Z.y+(ka.y-Z.y)*Math.min(1,dt*14);
 // oyuncu trenle birlikte
 e.set(0,O.w,O.p,'YZX');q.setFromEuler(e);v.set(O.x,O.z,-O.y);m4.compose(v,q,one);const S=Z.sitz,ex=S?S[0]-S[3]*.05:Z.x,ez=S?S[2]:Z.z,wk=l>.2?Math.sin(Z.ph)*.02:0,rt=T.v>1?Math.sin(performance.now()*.011)*.0035*Math.min(1,T.v/15):0;
 k.set(ex,(S?S[1]+1.17:Z.y+1.6)+wk+rt,ez).applyMatrix4(m4);P.x=k.x;P.y=-k.z;P.spd=0;hero.visible=false;hero.position.set(k.x,O.z+(S?S[1]:Z.y),k.z);
 const innenSicht=MOD.fps;grp.visible=innenSicht;f.gizle=innenSicht?{T,i:Z.i}:null;
 if(innenSicht){window.MOD_FOV=72;if(camera.near!==.06||Math.abs(camera.fov-72)>.01){camera.near=.06;camera.fov=72;camera.updateProjectionMatrix();}camera.position.copy(k);camera.lookAt(k.clone().add(MOD.bakis()));camTarget.copy(k);camCur=null;
  const nt=(typeof NIGHT!=='undefined'&&NIGHT.U&&NIGHT.U.uNight)?NIGHT.U.uNight.value:0;mat.color.setScalar(Z.imTunnel?.74:.92-.2*nt);
  for(let d=-1;d<=1;d++){const c=T.t.k[Z.i+d],m=ic[d+1];m.visible=!!c;if(!c)continue;const Gd=inn(c);if(m.geometry!==Gd.geo)m.geometry=Gd.geo;f.auto(T,c,O);e.set(0,O.w,O.p,'YZX');q.setFromEuler(e);m.matrix.compose(v.set(O.x,O.z,-O.y),q,one);}
  f0();const ay=G.anzeige||3.86;[[G.xa+.03,Math.PI/2],[G.xe-.03,-Math.PI/2]].forEach(([x,r],n)=>{const h=new THREE.Matrix4().makeRotationY(r);h.setPosition(x,ay,0);ek[n].matrix.multiplyMatrices(m4,h);});}
 else{window.MOD_FOV=60;if(camera.near!==.3||Math.abs(camera.fov-60)>.01){camera.near=.3;camera.fov=60;camera.updateProjectionMatrix();}const D=Math.max(16,camDist+10),cp=Math.max(.08,camPitch);camTarget.set(O.x,O.z+2.2,-O.y);camera.position.set(O.x+Math.cos(camYaw)*Math.cos(cp)*D,O.z+2.2+Math.sin(cp)*D,-(O.y+Math.sin(camYaw)*Math.cos(cp)*D));const zg=hAt(camera.position.x,-camera.position.z)+1;if(!Z.imTunnel&&camera.position.y<zg)camera.position.y=zg;{const d=camera.position.clone().sub(camTarget),l=d.length();d.normalize();ray.set(camTarget,d);ray.far=l;const h=ray.intersectObjects([walls,roofs].concat(EXT_WORLD.rayMeshes(P.x,P.y,60)),false)[0];if(h&&h.distance>4)camera.position.copy(camTarget).addScaledVector(d,h.distance-.8);}camera.lookAt(camTarget);camCur=null;}
 tunnel();if((Z.hudT-=dt)<0){Z.hudT=.4;anzeige();}if(gn&&src){const vv=T.v/31;gn.gain.setTargetAtTime(document.hidden?0:.012+.1*vv*(Z.imTunnel?1.8:1),AC.currentTime,.2);fl.frequency.setTargetAtTime(110+520*vv,AC.currentTime,.2);}};
return Z;})();
