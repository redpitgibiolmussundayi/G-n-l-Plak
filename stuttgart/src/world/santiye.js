// B14 Gebhard-Müller-Platz tünel şantiyesi: sağ (doğu) tüpün ağzı ve rampası kapalı, sol tüpte iki yön, yön başına tek şerit.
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
// 2) açık tüp: ortada beton bariyer, sağda Bad Cannstatt, solda karşı yön (Eren'in fotoğrafları IMG_7878–7880)
const BET=[.62,.6,.55],CIT=[];
const jersey=(r,s0,s1,v0,v1)=>{for(let s=s0;s<s1-.5;s+=3){const e=Math.min(s1,s+3),a=at(r,s,v0+(v1-v0)*(s-s0)/(s1-s0)),b=at(r,e,v0+(v1-v0)*(e-s0)/(s1-s0)),L=Math.hypot(b.x-a.x,b.y-a.y)||1,ux=(b.x-a.x)/L,uy=(b.y-a.y)/L,x=(a.x+b.x)/2,y=(a.y+b.y)/2,z=Math.min(a.z,b.z)-.05,k=.94+.1*((s*7%5)/5),c=BET.map(q=>q*k);box(K,c,x,y,z,L-.04,.56,.3,ux,uy);box(K,c,x,y,z+.3,L-.04,.36,.2,ux,uy);box(K,c,x,y,z+.5,L-.04,.2,.4,ux,uy);CIT.push([a.x,a.y,b.x,b.y,z,.45]);}};
const LW1=W1.S[W1.n-1],LT=T1.S[T1.n-1],LN=N1.S[N1.n-1];
jersey(W1,18,LW1,-3.1,-2.25);jersey(T1,0,LT,-2.25,-1.9);jersey(N1,0,Math.min(120,LN),-1.9,-1.8);
// 3) şantiye çiti: açık şeridin sağı boyunca bez kaplı Bauzaun; kapalı rampanın doğusunda beyaz brandalı iskele
const BZ=[{P:[],C:[],U:[]},{P:[],C:[],U:[]}],yz=(x,y)=>hAt(x,y);
const pano=(m,a,b,za,zb,h,u0,u1)=>{const q=[[a.x,za,-a.y],[b.x,zb,-b.y],[b.x,zb+h,-b.y],[a.x,za+h,-a.y]],u=[[u0,0],[u1,0],[u1,1],[u0,1]];for(const i of [0,1,2,0,2,3]){BZ[m].P.push(...q[i]);BZ[m].U.push(...u[i]);}};
{let k=0;for(let s=20;s<LW1-4;s+=3.5,k++){const a=at(W1,s,3.75),b=at(W1,Math.min(LW1,s+3.5),3.75),t=[0,3,1,3,2,0,3][k%7];if(k<26)pano(0,b,a,b.z+.12,a.z+.12,2,t/4,(t+1)/4);else{const q=[[a.x,a.z+.1,-a.y],[b.x,b.z+.1,-b.y],[b.x,b.z+2.1,-b.y],[a.x,a.z+2.1,-a.y]],u=[[0,0],[3.5,0],[3.5,2],[0,2]];for(const i of [0,1,2,0,2,3]){Z.P.push(...q[i]);Z.U.push(...u[i]);}}
  box(K,BT,a.x,a.y,a.z,.7,.24,.14,a.dy,-a.dx);box(K,[.6,.62,.63],a.x,a.y,a.z,.05,.05,2.15,1,0);CIT.push([a.x,a.y,b.x,b.y,a.z,.25]);}
 const c=at(W1,20,3.75),d=at(W1,20,12);pano(0,{x:c.x,y:c.y},{x:d.x,y:d.y},c.z+.12,d.z+.12,2,1/4,2/4);CIT.push([c.x,c.y,d.x,d.y,c.z,.25]);
 // brandalı iskele, 4 m, yüzey kotunda
 for(let s=2;s<Lo-3;s+=3){const a=at(OST,s,5.6),b=at(OST,Math.min(Lo,s+3),5.6),za=yz(a.x+a.dy*2.6,a.y-a.dx*2.6),zb=yz(b.x+b.dy*2.6,b.y-b.dx*2.6);pano(1,b,a,zb,za,3.6,0,1);for(const h of [0,1.8,3.55])box(K,[.6,.62,.63],a.x,a.y,za+h,.05,.05,h===3.55?.8:.05,1,0);box(K,[.6,.62,.63],a.x,a.y,za-.2,.06,.06,4.6,1,0);CIT.push([a.x,a.y,b.x,b.y,za,.3]);if((s-2)%9===0)box(K,S,a.x+a.dy*.2,a.y-a.dx*.2,za+1,.18,.12,.24,a.dy,-a.dx);}}
// girişteki bakeler + rampadaki malzeme (taş paleti, sarı kabin)
for(const [s,v] of [[14,-7.2],[17,-6.6],[20,-6],[16,-8.4],[23,-6.8]])bake(at(W1,s,v));
{const p=at(OST,46,-1.6);for(let k=0;k<26;k++){const i=k%7,j=(k/7)|0;box(K,[.5+.06*(k%3),.45+.05*(k%3),.38],p.x+(i-3)*.24,p.y+((k*5)%4-1.5)*.24,p.z+.15+j*.14,.22,.2,.13,1,0);}box(K,[.45,.33,.2],p.x,p.y,p.z,1.9,1.2,.14,1,0);
 for(const [s,v,c,l,w,h] of [[120,2.4,[.95,.66,.05],1.2,1.2,2.3],[128,2.4,[.95,.66,.05],1.2,1.2,2.3],[70,2,[.82,.83,.82],6,2.4,2.6],[78,2,[.3,.42,.62],6,2.4,2.6],[95,2.3,[.8,.8,.78],3,2.2,2.4]]){const q=at(OST,s,v);box(K,c,q.x,q.y,q.z,l,w,h,q.dx,q.dy);CIT.push([q.x-q.dx*l/2,q.y-q.dy*l/2,q.x+q.dx*l/2,q.y+q.dy*l/2,q.z,w/2+.2]);}}
// kule vinç (kavşağın kuzeyi) — ANNAHME: tam yer ve boy
{const cx=497,cy=640,z=hAt(cx,cy),Yv=[.86,.66,.16],H=44,kaf=(x,y,z0,z1,a)=>{for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]])box(K,Yv,x+i*a,y+j*a,z0,.16,.16,z1-z0,1,0);for(let h=z0;h<z1;h+=2)for(const [ux,uy,ox,oy] of [[1,0,0,-a],[1,0,0,a],[0,1,-a,0],[0,1,a,0]])box(K,Yv,x+ox,y+oy,h,a*2,.09,.09,ux,uy);};
 kaf(cx,cy,z,z+H,.9);box(K,[.55,.54,.5],cx,cy,z-.3,5,5,.9,1,0);const u=[.93,.37];for(const [o,h] of [[-.7,0],[.7,0],[0,1.5]])for(const [d0,d1] of [[-14,44]])box(K,Yv,cx+u[0]*(d0+d1)/2-u[1]*o,cy+u[1]*(d0+d1)/2+u[0]*o,z+H+h,d1-d0,.14,.14,u[0],u[1]);
 for(let d=-14;d<44;d+=2){for(const o of [-.7,.7])box(K,Yv,cx+u[0]*d-u[1]*o/2,cy+u[1]*d+u[0]*o/2,z+H,.09,.09,1.5,1,0);box(K,Yv,cx+u[0]*d,cy+u[1]*d,z+H,1.4,.08,.08,-u[1],u[0]);}
 box(K,[.5,.5,.48],cx-u[0]*12.5,cy-u[1]*12.5,z+H-1.8,2.6,1.4,2.2,u[0],u[1]);box(K,[.8,.8,.78],cx+u[0]*1.8,cy+u[1]*1.8,z+H-2,1.6,1.4,2,u[0],u[1]);box(K,Yv,cx,cy,z+H,.5,.5,6,1,0);}
// çit bezleri: kendi yazılarımız, gerçek firma logosu yok
const tx=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=8;return t;};
const bez=tx(1024,146,(x,W,H)=>{const w=W/4;[['#a8322c','#fff','BAUSTELLE','B14 · Tunnel'],['#e7e7e4','#a8322c','BAUSTELLE','Betreten verboten'],['#dcdedd','#333','UMLEITUNG','Danke für Ihre Geduld'],['#eef0f0','#eef0f0','','']].forEach((o,i)=>{x.fillStyle=o[0];x.fillRect(i*w,0,w,H);x.fillStyle=o[1];x.textAlign='center';x.font='bold 38px Arial';x.fillText(o[2],i*w+w/2,66);x.font='18px Arial';x.fillText(o[3],i*w+w/2,100);
  for(let k=0;k<7;k++){const g=x.createLinearGradient(i*w+k*w/7,0,i*w+(k+1)*w/7,0);g.addColorStop(0,'rgba(0,0,0,.10)');g.addColorStop(.5,'rgba(255,255,255,.06)');g.addColorStop(1,'rgba(0,0,0,.10)');x.fillStyle=g;x.fillRect(i*w+k*w/7,0,w/7,H);}x.fillStyle='#8c9192';x.fillRect(i*w,0,3,H);x.fillRect(i*w,0,w,4);});});
const bran=tx(256,256,(x,W,H)=>{x.fillStyle='#e3e6e6';x.fillRect(0,0,W,H);for(let k=0;k<26;k++){const X=(k*97)%W,g=x.createLinearGradient(X,0,X+34,0);g.addColorStop(0,'rgba(90,100,105,0)');g.addColorStop(.5,`rgba(90,100,105,${.05+.1*((k*31)%7)/7})`);g.addColorStop(1,'rgba(90,100,105,0)');x.fillStyle=g;x.fillRect(X,0,34,H);}x.fillStyle='rgba(120,128,130,.7)';x.fillRect(0,H*.5,W,3);x.fillStyle='rgba(110,100,85,.25)';x.fillRect(0,H-26,W,26);});
[bez,bran].forEach((t,i)=>{const b=BZ[i];if(b.P.length)mesh({P:b.P,C:[],U:b.U},new THREE.MeshLambertMaterial({map:t,side:THREE.DoubleSide}),'santiyebez'+i);});
const L3=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
mesh(K,L3,'santiye');
const cv=document.createElement('canvas');cv.width=224;cv.height=128;{const x=cv.getContext('2d');x.strokeStyle='#b9bdbf';x.lineWidth=2;for(let i=4;i<224;i+=9){x.beginPath();x.moveTo(i,0);x.lineTo(i,128);x.stroke();}for(let j=6;j<128;j+=26){x.beginPath();x.moveTo(0,j);x.lineTo(224,j);x.stroke();}x.lineWidth=7;x.strokeRect(2,2,220,124);}
const t=new THREE.CanvasTexture(cv);t.encoding=THREE.sRGBEncoding;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(1/3.5,.5);const zm=mesh({P:Z.P,C:[],U:Z.U},new THREE.MeshLambertMaterial({map:t,transparent:true,alphaTest:.35,side:THREE.DoubleSide}),'bauzaun');zm.castShadow=false;
// yürüyen oyuncu çitten geçemez (araç da)
window.SANTIYE={blocked(x,y,z){for(const [r,s,v0,v1,d] of A){const p=at(r,s,0);if(Math.abs(z-p.z)>3)continue;const X=x-p.x,Y=y-p.y,u=X*p.dx+Y*p.dy,v=X*p.dy-Y*p.dx;if(u>-.4&&u<d&&v>v0-.3&&v<v1+.3)return true;}
 for(const c of CIT){if(Math.abs(x-c[0])>8||Math.abs(y-c[1])>8||Math.abs(z-c[4])>2.5)continue;const ex=c[2]-c[0],ey=c[3]-c[1],t=Math.max(0,Math.min(1,((x-c[0])*ex+(y-c[1])*ey)/(ex*ex+ey*ey)));if(Math.hypot(x-c[0]-ex*t,y-c[1]-ey*t)<c[5])return true;}return false;}};
})();
