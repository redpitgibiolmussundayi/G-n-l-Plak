// Gerçekçi oranlı, MARKASIZ araba gövdeleri (kavisli kesitlerden örülür; logo ve gerçek modelin birebir kopyası yok).
// strassenleben.js carModel() yerine kullanır. Eksen: x ileri, y yukarı, z yan. Renk: beyaz = boya (örnek rengiyle çarpılır).
const ARABA=(function(){
const WH=[1,1,1],GL=[.035,.045,.055],DK=[.045,.045,.05],TY=[.03,.03,.032],RM=[.5,.52,.55],HL=[.78,.82,.86],TL=[.42,.02,.02],PL=[.8,.8,.76],GR=[.02,.02,.024];
function spl(K){return x=>{let i=0;while(i<K.length-2&&x>K[i+1][0])i++;const a=K[i],b=K[i+1],t=Math.max(0,Math.min(1,(x-a[0])/(b[0]-a[0]))),p=K[Math.max(0,i-1)],n=K[Math.min(K.length-1,i+2)],h=b[0]-a[0],
  lim=(m,d1,d2)=>d1*d2<=0?0:Math.sign(m)*Math.min(Math.abs(m),2.5*Math.min(Math.abs(d1),Math.abs(d2))),d=(b[1]-a[1])/h,d0=i?(a[1]-p[1])/(a[0]-p[0]):d,d2=i<K.length-2?(n[1]-b[1])/(n[0]-b[0]):d,m0=lim((d0+d)/2,d0,d),m1=lim((d+d2)/2,d,d2);
  return a[1]*(1+2*t)*(1-t)*(1-t)+h*m0*t*(1-t)*(1-t)+b[1]*t*t*(3-2*t)+h*m1*t*t*(t-1);};}
// Oranlar 0 = arka, 1 = ön. T: üst çizgi (yükseklik m), cam: [arka cam alt, arka cam üst, ön cam üst, ön cam alt], dk: B direği, C direği
const TIP={
 hatch:{T:h=>[[0,.80],[.012,.98],[.10,h-.12],[.22,h-.02],[.45,h],[.60,h-.05],[.765,.98],[.90,.86],[.985,.70],[1,.60]],cam:[.015,.115,.60,.765],dk:[.42,.20],wx:[.175,.80]},
 sedan:{T:h=>[[0,.84],[.012,.99],[.13,1.03],[.30,h-.09],[.42,h],[.52,h-.005],[.62,h-.07],[.745,.97],[.90,.86],[.985,.69],[1,.58]],cam:[.135,.30,.61,.745],dk:[.47,.27],wx:[.195,.80]},
 kombi:{T:h=>[[0,.82],[.012,1.0],[.075,h-.13],[.17,h-.025],[.42,h],[.60,h-.06],[.745,.97],[.90,.86],[.985,.69],[1,.58]],cam:[.015,.085,.61,.745],dk:[.44,.23],wx:[.19,.80]},
 suv:{T:h=>[[0,.95],[.012,1.12],[.08,h-.16],[.18,h-.03],[.42,h],[.60,h-.06],[.75,1.13],[.90,1.03],[.985,.86],[1,.72]],cam:[.015,.095,.61,.75],dk:[.44,.22],wx:[.18,.80],up:.12}};
function yap(tip,L,W,H){const S=TIP[tip],up=S.up||0,hw=W/2,X=t=>-L/2+t*L,top=spl(S.T(H)),R=.325+up*.35,wx=S.wx,RA=R+.055;
 const belt=t=>Math.min(top(t)-.004,(.90+up)+.05*(1-t)+(t>.9?-(t-.9)*.6:0));
 const plan=spl([[0,.80],[.02,.90],[.07,.965],[.2,1],[.75,1],[.90,.965],[.965,.88],[.99,.76],[1,.66]]);
 const st=new Set([0,.012,.03,.06,1,.992,.975,.95]);for(let i=1;i<16;i++)st.add(i/16);for(const c of S.cam)st.add(c);for(const d of S.dk){st.add(d-.011);st.add(d+.011);}for(const w of wx)for(const a of [-1,-.92,-.7,-.38,0,.38,.7,.92,1])st.add(w+a*RA/L);
 const ts=[...st].filter(t=>t>=0&&t<=1).sort((a,b)=>a-b).filter((t,i,A)=>!i||t-A[i-1]>.0035);
 const cabin=t=>t>S.cam[0]&&t<S.cam[3];
 const ring=t=>{const x=X(t),y1=top(t),b=belt(t),w=hw*plan(t);let yb=.21+up+(t<.05?(.05-t)*2.2:t>.95?(t-.95)*1.4:0);for(const q of wx){const d=(t-q)*L;if(Math.abs(d)<RA)yb=Math.max(yb,R+Math.sqrt(RA*RA-d*d));}
  const mid=Math.max(yb+.02,.50+up),sh=Math.max(mid+.02,b),g=Math.max(0,y1-sh),k=Math.min(1,g/.32),re=w*(1-.045)-g*.36;   // tavan içe yatar
  return [[x,yb,w*.985],[x,Math.max(yb+.01,(yb+mid)/2),w*1.0],[x,mid,w*1.0],[x,(mid+sh)/2+.02,w*.992],[x,sh-.02,w*.972],[x,sh,w*.95],[x,y1-.055*k-(1-k)*.004,re*.985-(1-k)*w*.05],[x,y1-.012,re*(.80-.04*(1-k))],[x,y1+.012,re*.42],[x,y1+.018,0]];};
 const G=ts.map(ring),P=[],C=[],N=[];
 // köşe normalleri: boya ve cam ayrı yumuşatılır
 const nrm=[];const M=G[0].length;for(let i=0;i<G.length;i++){nrm.push([]);for(let j=0;j<M;j++){const a=G[Math.max(0,i-1)][j],b=G[Math.min(G.length-1,i+1)][j],c=G[i][Math.max(0,j-1)],d=G[i][Math.min(M-1,j+1)],u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[d[0]-c[0],d[1]-c[1],d[2]-c[2]];
   let n=[u[2]*v[1]-u[1]*v[2],u[0]*v[2]-u[2]*v[0],u[1]*v[0]-u[0]*v[1]];if(j===M-1)n[2]=0;const l=Math.hypot(...n)||1;n=n.map(q=>q/l);if(n[2]*.6+n[1]*(j>4?1:0)<0)n=n.map(q=>-q);nrm[i].push(n);}}
 const V=(p,n,c,s)=>{P.push(p[0],p[1],p[2]*s);N.push(n[0],n[1],n[2]*s);C.push(...c);};
 const quad=(i,j,c,n0)=>{const a=[i,j],b=[i+1,j],d=[i+1,j+1],e=[i,j+1];for(const s of [1,-1]){const o=s>0?[a,b,d,a,d,e]:[a,d,b,a,e,d];for(const [u,v] of o)V(G[u][v],n0||nrm[u][v],c,s);}};
 for(let i=0;i<G.length-1;i++){const t=(ts[i]+ts[i+1])/2,open=G[i][6][1]-G[i][5][1]>.05||G[i+1][6][1]-G[i+1][5][1]>.05;
  const front=t>S.cam[2]&&t<S.cam[3],rear=t>S.cam[0]&&t<S.cam[1],post=S.dk.some(d=>Math.abs(t-d)<.0115);
  for(let j=0;j<M-1;j++){let c=WH;if(j===0&&t>.03&&t<.97)c=DK;else if(j===5&&open&&cabin(t)&&!post&&t>S.cam[0]+.05)c=GL;else if(j>=6&&(front||rear))c=j===6?(front?DK:WH):GL;quad(i,j,c);}}
 for(const [i,s] of [[0,-1],[G.length-1,1]]){const g=G[i],n=[s,0,0];for(let j=0;j<M-1;j++)for(const m of [1,-1]){const a=g[j],b=g[j+1],c=[a[0],a[1],0],d=[b[0],b[1],0];const o=(s*m>0)?[c,a,b,c,b,d]:[c,b,a,c,d,b];for(const p of o)V(p,n,WH,m);}}
 const add=(g,m,c)=>{g=g.index?g.toNonIndexed():g;g.applyMatrix4(m);const p=g.attributes.position.array,n=g.attributes.normal.array;for(let i=0;i<p.length;i+=3){P.push(p[i],p[i+1],p[i+2]);N.push(n[i],n[i+1],n[i+2]);C.push(...(typeof c==='function'?c(p[i],p[i+1],p[i+2]):c));}};
 const T=(x,y,z)=>new THREE.Matrix4().makeTranslation(x,y,z),box=(x,y,z,a,b,d,c,ry)=>{const m=T(x,y,z);if(ry)m.multiply(new THREE.Matrix4().makeRotationY(ry));add(new THREE.BoxGeometry(a,b,d),m,c);};
 box(0,.40+up*.8,0,L*.94,.36,W*.70,TY);                                            // alt takım: çamurluk içinden arkası görünmesin
 const fx=X(1),rx=X(0),fy=.56+up*.9,ry_=.80+up*.9;
 box(fx-.01,fy-.02,0,.05,.13,W*.46,GR);box(fx-.03,fy-.21,0,.08,.10,W*.60,GR);box(fx+.012,fy-.09,0,.03,.105,.50,PL);        // ızgara, hava girişi, plaka
 box(rx-.006,ry_-.13,0,.03,.105,.50,PL);box(rx+.02,.36+up,0,.07,.13,W*.70,DK);
 for(const s of [-1,1]){box(fx-.098,fy+.055,s*hw*.60,.15,.08,hw*.35,HL,s*.40);box(fx-.118,fy+.055,s*hw*.60,.16,.105,hw*.39,GR,s*.40);box(rx+.075,ry_+.02,s*hw*.60,.14,.115,hw*.44,TL,-s*.16);   // far, stop
  for(const t of [S.dk[0],S.dk[1]-.005,S.cam[3]-.012]){const g=ring(t);for(let k=0;k<5;k++){const a=g[k],b=g[k+1],h=.0045,o=.004;for(const q of (s>0?[[-h,a],[h,a],[h,b],[-h,a],[h,b],[-h,b]]:[[-h,a],[h,b],[h,a],[-h,a],[-h,b],[h,b]]))V([q[1][0]+q[0],q[1][1],q[1][2]+o],[0,.1,1],DK,s);}}
  const m=X(S.cam[3])-.30;box(m,belt(.7)+.07,s*(hw+.075),.10,.12,.17,WH);box(m-.052,belt(.7)+.07,s*(hw+.075),.012,.09,.14,GL);          // ayna
  for(const t of [S.dk[0]-.055,S.dk[1]+.01])box(X(t),belt(t)-.09,s*(hw*.985),.17,.022,.03,RM);                                          // kapı kolu
  for(const t of wx){const x=X(t),y=R,z=s*(hw-.115),cy=(r0,r1,h,sg,open)=>{const g=new THREE.CylinderGeometry(r0,r1,h,sg,1,!!open);g.rotateX(Math.PI/2);return g;};
   add(cy(R,R,.215,22,true),T(x,y,z),TY);{const g=new THREE.RingGeometry(R*.68,R,22,1);if(s<0)g.rotateY(Math.PI);add(g,T(x,y,z+s*.1075),TY);}
   {const g=new THREE.CircleGeometry(R*.68,18);if(s<0)g.rotateY(Math.PI);add(g,T(x,y,z+s*.07),[.05,.05,.055]);}
   for(let k=0;k<5;k++){const a=k/5*Math.PI*2+.3,g=new THREE.BoxGeometry(R*.62,.055,.03);add(g,T(x,y,z+s*.092).multiply(new THREE.Matrix4().makeRotationZ(a)).multiply(T(R*.34,0,0)),RM);}
   {const g=new THREE.RingGeometry(R*.60,R*.69,22,1);if(s<0)g.rotateY(Math.PI);add(g,T(x,y,z+s*.104),RM);}add(cy(.055,.055,.05,10),T(x,y,z+s*.085),RM);}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.computeBoundingSphere();return g;}
const HANGI={cklasse:'sedan',eklasse:'sedan',bmw3:'suv',golf:'hatch',audi:'kombi',suv:'suv',porsche:'sedan',taxi:'sedan'};
// Cam ve boyada gökyüzü yansıması: küçük, sabit bir gök/ufuk/zemin küresinden (gece söner)
let env=null;function cevre(){if(env)return env;try{const s=new THREE.Scene(),g=new THREE.SphereGeometry(10,24,16),p=g.attributes.position,c=[];for(let i=0;i<p.count;i++){const y=p.getY(i)/10,k=y>0?[.42+.5*Math.pow(1-y,3),.60+.36*Math.pow(1-y,3),.95]:[.30,.29,.27];if(Math.abs(y)<.13)k.splice(0,3,.36,.36,.36);c.push(...k);}g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));
  s.add(new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide})));const pm=new THREE.PMREMGenerator(renderer);env=pm.fromScene(s,.02).texture;pm.dispose();}catch(e){console.warn('araba yansıması',e);}return env;}
const mats=[];// yalnız beyaz (boya) köşeler araba rengini alır; cam, jant, plaka, far kendi renginde kalır
function boya(m){const old=m.onBeforeCompile,key=m.customProgramCacheKey?m.customProgramCacheKey():'';m.onBeforeCompile=function(sh,r){if(old)old.call(this,sh,r);sh.vertexShader=sh.vertexShader.replace('#include <color_vertex>',`#include <color_vertex>
#ifdef USE_INSTANCING_COLOR
 if(color.r+color.g+color.b<2.97)vColor.xyz=color.xyz;
#endif`);};m.customProgramCacheKey=()=>key+'|boya1';}
function parlat(m){boya(m);m.envMap=cevre();m.envMapIntensity=.75;m.roughness=.24;m.metalness=.30;m.needsUpdate=true;mats.push(m);}
setInterval(()=>{const n=(typeof NIGHT!=='undefined'&&NIGHT.U&&NIGHT.U.uNight)?NIGHT.U.uNight.value:0;for(const m of mats)m.envMapIntensity=.75*(1-n)+.05;},700);
// spor araba (CC-BY 4.0, bkz. assets/models/konsept.json → kaynak): 'porsche' türünün gövdesi yüklenince bununla değişir
let konsept=null;const bekle=[];const cz=(s,T)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new T(u.buffer);};
if(!/[?&]nokonsept/.test(location.search))fetch('assets/models/konsept.json').then(r=>r.json()).then(j=>{const g=new THREE.BufferGeometry(),q=cz(j.p,Int16Array),f=new Float32Array(q.length);for(let i=0;i<q.length;i++)f[i]=q[i]/8000;
  g.setAttribute('position',new THREE.BufferAttribute(f,3));g.setAttribute('normal',new THREE.BufferAttribute(cz(j.n,Int8Array),3,true));g.setAttribute('color',new THREE.BufferAttribute(cz(j.c,Uint8Array),3,true));g.setIndex(new THREE.BufferAttribute(cz(j.i,Uint16Array),1));g.computeBoundingSphere();konsept=g;for(const m of bekle)m.geometry=g;}).catch(e=>console.warn('konsept araba',e));
const spor=m=>{if(konsept)m.geometry=konsept;else bekle.push(m);return m;};
return {spor,get konsept(){return konsept;},model:(k,sp)=>{const g=yap(HANGI[k]||'sedan',sp.L,sp.W,sp.H);if(k!=='taxi')return g;const a=new THREE.BoxGeometry(.16,.11,.5).toNonIndexed();a.translate(-.15,sp.H+.06,0);const o=new THREE.BufferGeometry();for(const q of ['position','normal']){const u=g.attributes[q].array,v=a.attributes[q].array,w=new Float32Array(u.length+v.length);w.set(u);w.set(v,u.length);o.setAttribute(q,new THREE.BufferAttribute(w,3));}const u=g.attributes.color.array,w=new Float32Array(u.length+108);w.set(u);for(let i=0;i<36;i++)w.set([.95,.8,.25],u.length+i*3);o.setAttribute('color',new THREE.BufferAttribute(w,3));o.computeBoundingSphere();return o;},var:k=>k in HANGI,yap,parlat,TIP};})();
