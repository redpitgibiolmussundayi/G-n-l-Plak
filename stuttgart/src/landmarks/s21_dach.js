/* Stuttgart 21 çatısı + Stellwerk. panorama.js ve hbf.js'ten SONRA yüklenir. Kapatmak için ?nos21
   Lichtaugen: konumlar HBF.lichtaugen (DOP20'den ölçüldü), biçim Eren'in fotoğrafından: cam yüzey güneyde yere iner, kuzeye doğru kemere yükselir, arkası dik ve koyu; her birinin çevresinde çit.
   Stellwerk ("Hauptbahnhof 2"): taban, boy ve çatı katı LoD2 4_1/3 (36 × 10 m, saçak 15,1 m, tepe 18,6 m), cephe fotoğraftan: kahverengi dikey levhalar, üstte cam şerit, "STUTTGART HBF" kutuları, anten direği.
   ANNAHME: cam yüzeyin pusula yönü, konteyner yerleri, Stellwerk'in park ve yan cephelerindeki pencereler, anten boyu (fotoğraftan ~21 m). */
window.S21=(function(){
'use strict';
const Z={ready:false};if(/[?&]nos21/.test(location.search)||typeof scene==='undefined')return Z;
const SW={id:'4_1',i:3,A:[377.6,1060],B:[396.4,1090.5],D:10.2,u:-8.5,g:1.1,t:15.1,tt:18.6};
{const old=window.EXT_CHUNK_FIX;window.EXT_CHUNK_FIX=function(id,d){if(old)old(id,d);if(id===SW.id&&d.buildings&&d.buildings[SW.i]&&d.buildings[SW.i].n==='Hauptbahnhof 2'){d.buildings[SW.i].w=[];d.buildings[SW.i].r=[];}};}
const geo=()=>{const P=[],N=[],C=[],U=[];const o={q(a,b,c,d,n,col,uv){const t=(x,y,z)=>x[0]*y[1]*0;void t;const e1=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],e2=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],m=[e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0]],l=Math.hypot(...m)||1,s=m[0]*n[0]+m[1]*n[1]+m[2]*n[2]<0?-1:1,V=[a,b,c,d];
  for(const i of s>0?[0,1,2,0,2,3]:[0,2,1,0,3,2]){P.push(V[i][0],V[i][2],-V[i][1]);N.push(s*m[0]/l,s*m[2]/l,-s*m[1]/l);C.push(...(col||[1,1,1]));if(uv)U.push(...uv[i]);else U.push(0,0);}},
 box(f,x0,x1,y0,y1,z0,z1,col){const p=(x,y,z)=>f(x,y,z),c=f((x0+x1)/2,(y0+y1)/2,(z0+z1)/2),F=[[[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]],[[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]],[[x0,y0,z0],[x0,y1,z0],[x0,y1,z1],[x0,y0,z1]],[[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[x1,y0,z1]],[[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]]];
  for(const k of F){const v=k.map(q=>p(...q)),m=[0,1,2].map(i=>(v[0][i]+v[2][i])/2-c[i]);o.q(v[0],v[1],v[2],v[3],m,col);}},
 son(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.computeBoundingSphere();return g;}};return o;};
const hx=h=>{const c=new THREE.Color(h);return [c.r,c.g,c.b];},tuval=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=4;return t;};
const gece=m=>{try{NIGHT.patchMat(m);}catch(e){}return m;};
const alle=[];const sichtbar=()=>{for(const [m,x,y,r] of alle)m.visible=Math.hypot(camera.position.x-x,-camera.position.z-y)<r;};
/* ---------- Lichtaugen ---------- */
function augen(){const L=HBF.lichtaugen.filter(a=>!a.flat);if(!L.length)return;const R=10.5,I=8.9,H=4.05,NB=14,NT=8,id=(x,y,z)=>[x,y,z],g=geo(),b=geo();
 // yerel: +x = alçak uçtan kemere. fotoğraf: çukur kenar 1 m, kemer yarıçapın ~0,45'inde
 const S=b=>Math.sqrt(Math.max(0,1-b*b)),h=b=>H*Math.pow(Math.max(0,1-b*b),.72),z0=.75,G=(b,t)=>{const s=S(b),a=-s+t*(s*1.5);return [a*I,b*I,z0+h(b)*Math.pow(Math.sin(t*Math.PI/2),1.15)];},K=(b,t)=>{const s=S(b);return [(.5*s+t*.5*s)*I,b*I,z0+h(b)*Math.pow(1-t,1.5)];};
 for(let i=0;i<NB;i++){const b0=-Math.cos(i/NB*Math.PI),b1=-Math.cos((i+1)/NB*Math.PI);
  for(let j=0;j<NT;j++){const t0=j/NT,t1=(j+1)/NT,v=[G(b0,t0),G(b0,t1),G(b1,t1),G(b1,t0)];g.q(...v,[-.4,0,1],[1,1,1],v.map(p=>[p[0]/1.45,p[1]/1.45]));}
  for(let j=0;j<4;j++){const t0=j/4,t1=(j+1)/4;b.q(K(b0,t0),K(b0,t1),K(b1,t1),K(b1,t0),[.6,0,1],hx(j%2?'#34393c':'#272b2e'));}
  const p=G(b0,1),q=G(b1,1),u=(a,d,e)=>[a[0]+d,a[1],a[2]+e];b.q(u(p,-.22,.03),u(p,.2,.1),u(q,.2,.1),u(q,-.22,.03),[0,0,1],hx('#c9cfd0'));b.q(u(p,.2,.1),u(p,.2,-.25),u(q,.2,-.25),u(q,.2,.1),[1,0,0],hx('#a9b0b2'));}
 const n=32,c=(r,k,z)=>[r*Math.cos(k/n*2*Math.PI),r*Math.sin(k/n*2*Math.PI),z];
 for(let k=0;k<n;k++){const o=c(1,k+.5,0);b.q(c(R,k,0),c(R,k+1,0),c(R,k+1,.55),c(R,k,.55),o,hx('#8c8a85'));b.q(c(R,k,.55),c(R,k+1,.55),c(R-.5,k+1,.55),c(R-.5,k,.55),[0,0,1],hx('#a19e97'));b.q(c(R-.5,k,.55),c(R-.5,k+1,.55),c(I+.35,k+1,.3),c(I+.35,k,.3),[0,0,1],hx('#3a3d3f'));b.q(c(I+.35,k,.3),c(I+.35,k+1,.3),c(I+.2,k+1,.82),c(I+.2,k,.82),o,hx('#2e3235'));b.q(c(I+.2,k,.82),c(I+.2,k+1,.82),c(I-.1,k+1,.78),c(I-.1,k,.78),[0,0,1],hx('#70777a'));
  // çit: direk + iki kuşak
  const RF=12.2,zq=(z,w,s)=>b.q(c(RF,k,z),c(RF,k+1,z),c(RF,k+1,z+w),c(RF,k,z+w),[o[0]*s,o[1]*s,0],hx('#b4b6b4'));if(!TEL.on||TEL.sev<1)for(const s of [1,-1]){zq(1.05,.07,s);zq(.55,.05,s);}if(k%2===0){const p=c(RF,k,0);b.box(id,p[0]-.05,p[0]+.05,p[1]-.05,p[1]+.05,0,1.5,hx('#a7a298'));}}
 const tx=tuval(128,128,(x,w)=>{const q=x.createLinearGradient(0,0,w,w);q.addColorStop(0,'#6d8fae');q.addColorStop(1,'#4f7397');x.fillStyle=q;x.fillRect(0,0,w,w);x.strokeStyle='#e3e8e8';x.lineWidth=13;x.strokeRect(0,0,w,w);});tx.wrapS=tx.wrapT=THREE.RepeatWrapping;
 const mg=gece(new THREE.MeshStandardMaterial({map:tx,roughness:.22,metalness:.25,side:THREE.DoubleSide})),mb=gece(new THREE.MeshLambertMaterial({vertexColors:true})),a=HBF.trog.ang+.55,q=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),a+Math.PI/2),one=new THREE.Vector3(1,1,1),m4=new THREE.Matrix4(),zd=HBF.trog.deckZ;
 for(const [gg,m,nm] of [[g.son(),mg,'cam'],[b.son(),mb,'govde']]){gg.boundingSphere=new THREE.Sphere(new THREE.Vector3(HBF.trog.cx,0,-HBF.trog.cy),240);const im=new THREE.InstancedMesh(gg,m,L.length);im.name='s21-'+nm;L.forEach((p,i)=>{m4.compose(new THREE.Vector3(p.x,zd+.01,-p.y),q,one);im.setMatrixAt(i,m4);});im.frustumCulled=false;im.receiveShadow=true;im.castShadow=nm==='govde';scene.add(im);alle.push([im,HBF.trog.cx,HBF.trog.cy,900]);}
 // koyu konteynerler, kubbelerin arasında (ANNAHME)
 const T=HBF.trog,ca=Math.cos(T.ang),sa=Math.sin(T.ang),k=geo();let nK=0;for(let s=-170;s<200;s+=13)for(const t of [-26,-9,9,26]){const x=T.cx+ca*s-sa*t,y=T.cy+sa*s+ca*t;if(nK>15||(Math.round(s/13)*7+t)%3||HBF.lichtaugen.some(a=>Math.hypot(a.x-x,a.y-y)<16.2)||Math.hypot(x-20,y-746)<27)continue;nK++;const f=(a,b,c)=>[x+ca*a-sa*b,y+sa*a+ca*b,zd+c];k.box(f,-3,3,-1.22,1.22,0,2.6,hx(nK%5?'#39434d':'#d5d6d2'));}
 const mk=new THREE.Mesh(k.son(),mb);mk.name='s21-konteyner';mk.castShadow=true;scene.add(mk);alle.push([mk,T.cx,T.cy,600]);Z.konteyner=nK;Z.kubbe=L.length;}
/* ---------- Stellwerk ---------- */
function stellwerk(){const l=Math.hypot(SW.B[0]-SW.A[0],SW.B[1]-SW.A[1]),ux=(SW.B[0]-SW.A[0])/l,uy=(SW.B[1]-SW.A[1])/l,nx=uy,ny=-ux,W=1536,Hh=640;   // s: A→B (güney→kuzey), t: raydan parka
 const F=(s,t,z)=>[SW.A[0]+ux*s+nx*t,SW.A[1]+uy*s+ny*t,z];let sd=7;const r=()=>(sd=(sd*16807)%2147483647)/2147483647;
 // fotoğraf oranları (üstten): saçak 0, cam şerit .155–.33, levha –.375, pencere .385–.465, yazı .53–.575, pencere .61–.69, levha –.84, ızgara .845–.925
 const N=52,pw=W/N,ROW=[0,.155,.245,.33,.375,.475,.6,.705,.84,.93,1];
 const levha=(x,a,b,i)=>{const k=(r()-.5)*12+(i%7===0?-6:0),y0=a*Hh,y1=b*Hh;const g=x.createLinearGradient(0,y0,0,y1);const c=(d)=>`rgb(${104+k*1.3+d},${78+k+d*.8},${59+k*.8+d*.6})`;g.addColorStop(0,c(-9));g.addColorStop(.5,c(7));g.addColorStop(1,c(-5));x.fillStyle=g;x.fillRect(i*pw+1.2,y0+1.5,pw-2.4,y1-y0-3);};
 const izgara=(x,a,b,i)=>{x.fillStyle='#3d3128';x.fillRect(i*pw+1,a*Hh+1,pw-2,(b-a)*Hh-2);x.fillStyle='#6b5646';for(let y=a*Hh+3;y<b*Hh-3;y+=6)x.fillRect(i*pw+2,y,pw-4,2.4);};
 const cam=(x,a,b,i,w,E,isik)=>{const y=a*Hh+2,h=(b-a)*Hh-4,k=r();x.fillStyle=k>.8?'#6d7c86':k>.5?'#505d66':'#3b454c';x.fillRect(i*pw+2,y,pw*w-4,h);x.fillStyle='rgba(190,205,215,.16)';x.fillRect(i*pw+2,y,pw*w-4,h*.3);if(isik){E.fillStyle='#ffc46a';E.fillRect(i*pw+3,y+h*.25,pw*w-6,h*.6);x.fillStyle='rgba(240,170,70,.35)';x.fillRect(i*pw+pw*.2,y+h*.45,pw*w*.6,h*.16);}};
 const yuz=(raya)=>{const ce=document.createElement('canvas');ce.width=W;ce.height=Hh;const E=ce.getContext('2d');E.fillStyle='#000';E.fillRect(0,0,W,Hh);
  const t=tuval(W,Hh,x=>{x.fillStyle='#241c16';x.fillRect(0,0,W,Hh);for(let j=0;j<ROW.length-1;j++)for(let i=0;i<N;i++){const a=ROW[j],b=ROW[j+1];
    if((j===1||j===2)&&i>=7&&i<50){cam(x,a,b,i,1,E,r()<(raya?.3:.18));continue;}
    if(j===4||j===6){const win=i%4<2&&i>6&&!(raya&&i%12>7&&i<32);if(win)cam(x,a+.008,b-.008,i,1,E,r()<.15);else izgara(x,a,b,i);continue;}
    if(j===8){if(i>13&&i<20)cam(x,a,b,i,1,E,false);else izgara(x,a,b,i);continue;}levha(x,a,b,i);}
   x.fillStyle='#d9dad6';x.fillRect(0,0,W,5);x.fillStyle='rgba(215,220,220,.5)';for(const s of [.25,.715])x.fillRect(s*W,0,1.5,Hh);
   if(raya){const yz=(s,x0)=>{const q=27.5;for(let i=0;i<s.length;i++){x.fillStyle='#f0f1ee';x.fillRect(x0+i*q,.512*Hh,q-1.8,40);x.fillStyle='#22242a';x.font='600 35px Arial,Helvetica,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(s[i],x0+i*q+q/2-.8,.512*Hh+21.5);E.fillStyle='#8d8f88';E.fillRect(x0+i*q,.512*Hh,q-1.8,40);}};yz('STUTTGART',.617*W);yz('HBF',.826*W);}});
  const e=new THREE.CanvasTexture(ce);e.encoding=THREE.sRGBEncoding;return gece(new THREE.MeshStandardMaterial({map:t,emissiveMap:e,emissive:0xffffff,emissiveIntensity:0,roughness:.6,metalness:0}));};
 const M=[yuz(true),yuz(false)],gr=new THREE.Group();gr.name='stellwerk';
 const D=SW.D,zT=SW.t,zG=SW.g,fl=(s0,t0,s1,t1,n,u0,u1,m)=>{const g=geo();g.q(F(s0,t0,zG),F(s1,t1,zG),F(s1,t1,zT),F(s0,t0,zT),n,[1,1,1],[[u0,0],[u1,0],[u1,1],[u0,1]]);const o=new THREE.Mesh(g.son(),m);o.castShadow=o.receiveShadow=true;gr.add(o);};
 // raydan bakınca sol = kuzey (B)
 fl(l,0,0,0,[-nx,-ny,0],0,1,M[0]);fl(0,D,l,D,[nx,ny,0],0,1,M[1]);fl(0,0,0,D,[-ux,-uy,0],0,D/l,M[1]);fl(l,D,l,0,[ux,uy,0],1-D/l,1,M[1]);
 const k=geo(),BR=hx('#3f3027'),BD=hx('#2b211b'),f=(s,t,z)=>F(s,t,z);k.box(f,.02,l-.02,.02,D-.02,SW.u,zG+.05,hx('#3a2e26'));k.q(F(0,0,zT),F(l,0,zT),F(l,D,zT),F(0,D,zT),[0,0,1],hx('#6d6c68'));
 for(const [a,b,c,d] of [[-.05,l+.05,-.05,.25],[-.05,l+.05,D-.25,D+.05],[-.05,.25,0,D],[l-.25,l+.05,0,D]])k.box(f,a,b,c,d,zT-.05,zT+.22,hx('#d3d4d0'));
 // çatı katı: kuzey yarı (fotoğrafta soldan %11–%66)
 const s0=l*.34,s1=l*.89;k.box(f,s0,s1,2.2,D-1.6,zT,SW.tt,BR);for(let s=s0+1.5;s<s1;s+=1.55)k.box(f,s-.03,s+.03,2.14,2.22,zT,SW.tt,BD);for(let i=0;i<7;i++)k.box(f,s0+2,s1-4.5,2.12,2.2,zT+.5+i*.22,zT+.6+i*.22,BD);k.box(f,s0+.02,s1-.02,2.1,D-1.5,SW.tt-.08,SW.tt+.06,hx('#7b7a75'));
 for(const [a,b] of [[2.5,3.6],[5,6],[7.4,8.9],[9.6,10.8]])k.box(f,a,b,4,5.4,zT+.2,zT+.9,hx('#c9cbc8'));k.box(f,l-3.3,l-1,3,5.5,zT+.2,zT+1.5,hx('#cfd2d0'));
 // anten: kafes direk + panel antenler
 const ms=l*.865,mt=3,mz=SW.tt+20.8;for(const [a,b] of [[-.22,-.22],[.22,-.22],[.22,.22],[-.22,.22]])k.box(f,ms+a-.04,ms+a+.04,mt+b-.04,mt+b+.04,zT,mz,hx('#5d6260'));for(let z=zT+.6;z<mz;z+=.6)k.box(f,ms-.24,ms+.24,mt-.24,mt+.24,z,z+.05,hx('#6c716e'));k.box(f,ms-.03,ms+.03,mt-.03,mt+.03,mz,mz+1.6,hx('#4a4e4c'));
 for(const [a,b] of [[-.6,0],[.6,0],[0,-.55],[0,.55]])k.box(f,ms+a-.16,ms+a+.16,mt+b-.1,mt+b+.1,SW.tt+4.6,SW.tt+6.8,hx('#d6d9d8'));
 const mb=gece(new THREE.MeshLambertMaterial({vertexColors:true})),o=new THREE.Mesh(k.son(),mb);o.castShadow=o.receiveShadow=true;gr.add(o);scene.add(gr);gr.traverse(x=>{x.matrixAutoUpdate=false;x.updateMatrix();});alle.push([gr,390,1070,1400]);
 Z.nacht=()=>{const n=typeof NIGHT!=='undefined'&&NIGHT.state?NIGHT.state.night||0:0;for(const m of M)m.emissiveIntensity=.3+.6*n;};}
const say=setInterval(()=>{if(typeof HBF==='undefined'||!HBF.ready||!HBF.trog||!TEL.izin('S21',330))return;clearInterval(say);try{augen();stellwerk();Z.ready=true;sichtbar();Z.nacht();setInterval(()=>{sichtbar();Z.nacht();},600);console.info('S21: kubbe '+Z.kubbe+', konteyner '+Z.konteyner);}catch(e){console.error('S21',e);}},300);
return Z;})();
