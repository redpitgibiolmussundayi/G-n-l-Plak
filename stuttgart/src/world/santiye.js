// B14 Gebhard-Müller-Platz tünel şantiyesi: sağ (doğu) tüpün ağzı ve rampası kapalı, sol tüpte tek şerit Bad Cannstatt yönüne.
// Yerler data/tunel_ek.js'ten. ANNAHME: bariyerlerin sayısı ve ölçüleri (Leitbake 1,0 × 0,25 m, Bauzaun 3,5 × 2 m gerçek standart ölçü).
(function(){
'use strict';
const EK=window.TUNEL_EK,YZ=window.YOL_ZEMIN;if(!EK||!YZ||!window.TUNEL)return;
const box=(b,c,x,y,z,lx,ly,lz,ux,uy)=>{   // merkez x,y taban z; ux,uy = boy yönü
 const nx=-uy,ny=ux,V=(a,d,h)=>[x+ux*a*lx/2+nx*d*ly/2,z+h*lz,-(y+uy*a*lx/2+ny*d*ly/2)];
 for(const f of [[[-1,-1,0],[1,-1,0],[1,-1,1],[-1,-1,1]],[[1,1,0],[-1,1,0],[-1,1,1],[1,1,1]],[[1,-1,0],[1,1,0],[1,1,1],[1,-1,1]],[[-1,1,0],[-1,-1,0],[-1,-1,1],[-1,1,1]],[[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]]])for(const k of [0,1,2,0,2,3]){b.P.push(...V(...f[k]));b.C.push(...c);}};
const mesh=(b,m,n)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(b.P,3));if(b.C.length)g.setAttribute('color',new THREE.Float32BufferAttribute(b.C,3));if(b.U)g.setAttribute('uv',new THREE.Float32BufferAttribute(b.U,2));g.computeVertexNormals();g.computeBoundingSphere();const o=new THREE.Mesh(g,m);o.castShadow=o.receiveShadow=true;o.name=n;o.userData.sabitGolge=true;scene.add(o);return o;};
const K={P:[],C:[]},Z={P:[],C:[],U:[]},R=[.72,.06,.05],W=[.85,.85,.83],G=[.35,.35,.34],S=[1,.72,.05],BT=[.55,.54,.5];
const yol=ri=>YZ.yollar.find(r=>r.ri===ri);
// yol boyunca s metresinde, v m sağda: nokta + yön
const at=(r,s,v)=>{let i=1;while(i<r.n-1&&r.S[i]<s)i++;const t=(s-r.S[i-1])/((r.S[i]-r.S[i-1])||1),dx=r.X[i]-r.X[i-1],dy=r.Y[i]-r.Y[i-1],l=Math.hypot(dx,dy)||1;return{x:r.X[i-1]+dx*t+dy/l*v,y:r.Y[i-1]+dy*t-dx/l*v,z:r.Z[i-1]+(r.Z[i]-r.Z[i-1])*t,dx:dx/l,dy:dy/l};};
const bake=(p)=>{const nx=p.dy,ny=-p.dx;box(K,G,p.x,p.y,p.z,.8,.4,.12,nx,ny);for(let k=0;k<5;k++)box(K,k%2?W:R,p.x,p.y,p.z+.2+k*.2,.25,.05,.2,nx,ny);box(K,S,p.x,p.y,p.z+1.22,.16,.1,.18,nx,ny);};
const zaun=(r,s,v0,v1)=>{const n=Math.max(1,Math.round((v1-v0)/3.5));for(let k=0;k<n;k++){const a=at(r,s,v0+(v1-v0)*k/n),b=at(r,s,v0+(v1-v0)*(k+1)/n),q=[[a.x,a.z+.1,-a.y],[b.x,b.z+.1,-b.y],[b.x,b.z+2.1,-b.y],[a.x,a.z+2.1,-a.y]],u=[[0,0],[3.5,0],[3.5,2],[0,2]];for(const i of [0,1,2,0,2,3]){Z.P.push(...q[i]);Z.U.push(...u[i]);}for(const p of [a,b])box(K,BT,p.x,p.y,p.z,.6,.25,.14,p.dx,p.dy);}};
const schranke=(r,s,v0,v1)=>{const a=at(r,s,(v0+v1)/2),nx=a.dy,ny=-a.dx,L=v1-v0,n=Math.round(L/.5);for(let k=0;k<n;k++)box(K,k%2?W:R,a.x+nx*(-L/2+(k+.5)*L/n),a.y+ny*(-L/2+(k+.5)*L/n),a.z+.85,L/n,.04,.25,nx,ny);for(let v=-L/2+.3;v<=L/2;v+=2)box(K,G,a.x+nx*v,a.y+ny*v,a.z,.06,.06,1.1,nx,ny);};
const OST=yol(9001),W1=yol(300),T1=yol(24),N1=yol(145),A=[];
// 1) sağ rampa: girişte bariyer, altta çit, kapalı ağız
schranke(OST,1,-4.2,4.2);for(let v=-3.6;v<=3.7;v+=1.8)bake(at(OST,-0+3,v));
const Lo=OST.S[OST.n-1];zaun(OST,Lo-6,-4.4,4.4);A.push([OST,0,-4.4,4.4,1.2],[OST,Lo-6,-4.6,4.6,8]);
{const e=at(OST,Lo,0),nx=e.dy,ny=-e.dx,H=4.7;const P=(v,d,h)=>[e.x+nx*v+e.dx*d,e.z+h,-(e.y+ny*v+e.dy*d)],qd=(c,...p)=>{for(const i of [0,1,2,0,2,3]){K.P.push(...p[i]);K.C.push(...c);}};
 // alın kirişi + tahtayla kapatılmış ağız (kalıp tahtası)
 qd(BT,P(-5.2,0,H),P(5.2,0,H),P(5.2,0,H+2.6),P(-5.2,0,H+2.6));qd(BT,P(-5.2,0,H+2.6),P(5.2,0,H+2.6),P(5.2,3.5,H+2.6),P(-5.2,3.5,H+2.6));
 const n=9;for(let k=0;k<n;k++){const a=-5.2+10.4*k/n,b=-5.2+10.4*(k+1)/n,t=.40+.07*(k*7%5)/4;qd([t,t*.78,t*.5],P(a,.05,-.2),P(b,.05,-.2),P(b,.05,H),P(a,.05,H));}}
// 2) açık tüp: soldaki yarı bakelerle kapalı, sağdaki yarı tek şerit
const Ls=W1.S[W1.n-1];for(let k=0;k<7;k++)bake(at(W1,Ls-44+k*6,-7+k*.72));for(let s=1;s<T1.S[T1.n-1];s+=9)bake(at(T1,s,-2.6));for(let s=2;s<70;s+=8)bake(at(N1,s,-2.6));
A.push([T1,0,-8,-2.6,T1.S[T1.n-1]]);
const L3=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
mesh(K,L3,'santiye');
const cv=document.createElement('canvas');cv.width=224;cv.height=128;{const x=cv.getContext('2d');x.strokeStyle='#b9bdbf';x.lineWidth=2;for(let i=4;i<224;i+=9){x.beginPath();x.moveTo(i,0);x.lineTo(i,128);x.stroke();}for(let j=6;j<128;j+=26){x.beginPath();x.moveTo(0,j);x.lineTo(224,j);x.stroke();}x.lineWidth=7;x.strokeRect(2,2,220,124);}
const t=new THREE.CanvasTexture(cv);t.encoding=THREE.sRGBEncoding;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(1/3.5,.5);const zm=mesh({P:Z.P,C:[],U:Z.U},new THREE.MeshLambertMaterial({map:t,transparent:true,alphaTest:.35,side:THREE.DoubleSide}),'bauzaun');zm.castShadow=false;
// yürüyen oyuncu çitten geçemez (araç da)
window.SANTIYE={blocked(x,y,z){for(const [r,s,v0,v1,d] of A){if(r===T1)continue;const p=at(r,s,0);if(Math.abs(z-p.z)>3)continue;const X=x-p.x,Y=y-p.y,u=X*p.dx+Y*p.dy,v=X*p.dy-Y*p.dx;if(u>-.4&&u<d&&v>v0-.3&&v<v1+.3)return true;}return false;}};
})();
