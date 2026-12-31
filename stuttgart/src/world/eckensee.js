// Eckensee (Oberer Schlossgarten): su yüzeyi + taş kenar. Hat: OpenStreetMap, su kotu: DGM1. ANNAHME: kenar taşı ölçüsü, dalga, fıskiyenin yüksekliği.
(function(){
'use strict';
window.ECKENSEE={ici:()=>false};
fetch('data/eckensee.json').then(r=>r.json()).then(D=>{
 const p=D.p,z=D.z,ici=(x,y)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++)if((p[i][1]>y)!==(p[j][1]>y)&&x<(p[j][0]-p[i][0])*(y-p[i][1])/(p[j][1]-p[i][1])+p[i][0])c=!c;return c;};
 ECKENSEE.ici=ici;
 const cv=document.createElement('canvas');cv.width=cv.height=256;{const g=cv.getContext('2d'),im=g.createImageData(256,256),h=(x,y)=>{let v=0;for(const [a,b,k,f] of [[3,1,1,0],[-2,5,.7,1.3],[7,-4,.4,2.1],[5,9,.3,4],[-11,6,.2,.7]])v+=k*Math.sin((a*x+b*y)*Math.PI*2/256+f);return v;};
  for(let y=0;y<256;y++)for(let x=0;x<256;x++){const i=(y*256+x)*4,dx=h(x+1,y)-h(x-1,y),dy=h(x,y+1)-h(x,y-1);im.data[i]=128-dx*300;im.data[i+1]=128-dy*300;im.data[i+2]=255;im.data[i+3]=255;}g.putImageData(im,0,0);}
 const nm=new THREE.CanvasTexture(cv);nm.wrapS=nm.wrapT=THREE.RepeatWrapping;
 const V=p.map(q=>new THREE.Vector2(q[0],q[1])),T=THREE.ShapeUtils.triangulateShape(V,[]),P=[],U=[];for(const t of T)for(const i of t){P.push(p[i][0],z+.12,-p[i][1]);U.push(p[i][0]/13,p[i][1]/13);}
 const geo=(P,U)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));if(U)g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.computeVertexNormals();return g;};
 const wm=new THREE.MeshPhongMaterial({color:0x646b52,specular:0x9fb4c4,shininess:90,normalMap:nm,normalScale:new THREE.Vector2(.13,.13),side:THREE.DoubleSide});
 const w=new THREE.Mesh(geo(P,U),wm);{const n=w.geometry.attributes.normal;for(let i=0;i<n.count;i++)n.setXYZ(i,0,1,0);}w.receiveShadow=true;w.name='eckensee';w.userData.sabitGolge=true;scene.add(w);
 // gökyüzü yansıması: bakış yataya yaklaştıkça gök rengi (ucuz Fresnel)
 wm.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <dithering_fragment>','float fr=pow(1.0-max(0.0,dot(normalize(vViewPosition),normal)),3.0);gl_FragColor.rgb=mix(gl_FragColor.rgb,gl_FragColor.rgb*0.35+vec3(0.52,0.62,0.70)*min(1.0,dot(gl_FragColor.rgb,vec3(1.6))),fr*0.75);\n#include <dithering_fragment>');};wm.customProgramCacheKey=()=>'eckensee';
 // taş kenar: 0,45 m genişlik, suyun 0,35 m üstü
 const K=[],qd=(a,b,c,d)=>K.push(...a,...b,...c,...a,...c,...d);let al=0;p.forEach((a,i)=>{const b=p[(i+1)%p.length];al+=a[0]*b[1]-b[0]*a[1];});const sg=al>0?1:-1;
 p.forEach((a,i)=>{const b=p[(i+1)%p.length],L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(L/2)),nx=(b[1]-a[1])/L*sg,ny=-(b[0]-a[0])/L*sg;
  for(let k=0;k<n;k++){const s=k/n,t=(k+1)/n,x0=a[0]+(b[0]-a[0])*s,y0=a[1]+(b[1]-a[1])*s,x1=a[0]+(b[0]-a[0])*t,y1=a[1]+(b[1]-a[1])*t,h0=Math.max(z+.4,hAt(x0+nx*.8,y0+ny*.8)+.05),h1=Math.max(z+.4,hAt(x1+nx*.8,y1+ny*.8)+.05),A=(x,y,o,h)=>[x+nx*o,h,-(y+ny*o)];
   qd(A(x0,y0,0,z),A(x1,y1,0,z),A(x1,y1,0,h1),A(x0,y0,0,h0));qd(A(x0,y0,0,h0),A(x1,y1,0,h1),A(x1,y1,.45,h1),A(x0,y0,.45,h0));qd(A(x0,y0,.45,h0),A(x1,y1,.45,h1),A(x1,y1,.45,h1-.6),A(x0,y0,.45,h0-.6));}});
 const km=new THREE.Mesh(geo(K),new THREE.MeshLambertMaterial({color:0xb5aea0,side:THREE.DoubleSide}));km.receiveShadow=true;km.name='eckenseekenar';km.userData.sabitGolge=true;scene.add(km);
 // fıskiye (DOP20: göl kuzeydoğusunda tek su sütunu)
 const n=420,F=new Float32Array(n*3),fx=167,fy=257,fg=new THREE.BufferGeometry();fg.setAttribute('position',new THREE.BufferAttribute(F,3));const fp=new THREE.Points(fg,new THREE.PointsMaterial({color:0xeef4f8,size:.16,transparent:true,opacity:.55,depthWrite:false}));fp.frustumCulled=false;fp.name='eckenseefiskiye';scene.add(fp);
 const S=Array.from({length:n},(_,i)=>[Math.random()*2.4,Math.random()*6.283,.25+Math.random()*.9]);
 (function loop(){requestAnimationFrame(loop);const c=camera.position,d=Math.hypot(c.x-130,-c.z-230);w.visible=km.visible=d<900;fp.visible=d<260;if(d>400)return;const t=performance.now()/1000;nm.offset.set(t*.012,t*.008);if(!fp.visible)return;
  for(let i=0;i<n;i++){const s=S[i],q=(t+s[0])%2.4,v=11.5;F[i*3]=fx+Math.cos(s[1])*s[2]*q;F[i*3+1]=z+.1+Math.max(0,v*q-4.9*q*q);F[i*3+2]=-fy+Math.sin(s[1])*s[2]*q;}fg.attributes.position.needsUpdate=true;})();
}).catch(e=>console.error('Eckensee',e));
})();
