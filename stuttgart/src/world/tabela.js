// Stuttgart Open World — Alman yol tabelaları (StVO): Z205, Z220, Z267, Z274, Z306, Z327, Z437. Yer/içerik: data/tabelalar.json (tools/yol/tabela_yerleri.js, OSM verisi)
// Ölçüler: innerorts boy (Ø 600 mm, üçgen 900 mm, 220: 800×300 mm), alt kenar 2,2 m. Yazı: DIN 1451 (Windows'ta Bahnschrift).
// EMİN DEĞİL: sokak adı levhasının rengi (koyu mavi/beyaz varsayıldı) — Eren'in fotoğrafıyla düzeltilecek. Kapatmak: ?notabela
(function(){
'use strict';
if(/[?&]notabela/.test(location.search))return;
const FN='"Bahnschrift","DIN 1451 Mittelschrift","DIN Alternate","Roboto Condensed","Arial Narrow",Arial,sans-serif',S=2048,UV={},TB=window.TABELA={n:0};
const ROT='#c1121c',BLAU='#154889',GELB='#f7ba0b';   // RAL 3020 / 5017 / 1023 yaklaşık
let D=null,mat=null;const CH=new Map(),EX=window.MAP_EXT,GR=EX.grid,root=new THREE.Group();root.name='tabelalar';scene.add(root);
const fit=(x,t,cx,cy,w,h,k)=>{x.font=(k||600)+' '+h+'px '+FN;const m=x.measureText(t).width;x.save();x.translate(cx,cy);if(m>w)x.scale(w/m,1);x.fillText(t,0,0);x.restore();};
function atlas(){const c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d');x.textAlign='center';x.textBaseline='middle';
 const cell=(id,X,Y,w,h,f)=>{x.save();x.translate(X,Y);f(w,h);x.restore();UV[id]=[(X+1)/S,1-(Y+h-1)/S,(X+w-1)/S,1-(Y+1)/S];};let n=0;const std=(id,f)=>{cell(id,n%8*256,(n>>3)*256,256,256,f);n++;};
 std('duz',()=>{x.fillStyle='#fff';x.fillRect(0,0,256,256);});
 for(const v of [...new Set(D.s.filter(o=>o[0]==='274').map(o=>o[4]))])std('274-'+v,()=>{x.fillStyle='#fff';x.beginPath();x.arc(128,128,126,0,7);x.fill();x.strokeStyle=ROT;x.lineWidth=25;x.beginPath();x.arc(128,128,110,0,7);x.stroke();x.fillStyle='#111';fit(x,String(v),128,137,158,142,600);});
 std('205',()=>{const t=(r,k)=>{x.fillStyle=k;x.beginPath();x.moveTo(128,246-r*2);x.lineTo(4+r*1.73,18+r);x.lineTo(252-r*1.73,18+r);x.closePath();x.fill();};x.lineJoin='round';t(0,'#fff');t(3,ROT);t(27,'#fff');});
 std('306',()=>{x.translate(128,128);x.rotate(Math.PI/4);const q=(r,k)=>{x.fillStyle=k;x.beginPath();x.moveTo(-r+8,-r);x.arcTo(r,-r,r,r,8);x.arcTo(r,r,-r,r,8);x.arcTo(-r,r,-r,-r,8);x.arcTo(-r,-r,r,-r,8);x.fill();};q(88,'#111');q(85,'#fff');q(60,'#111');q(57,GELB);});
 std('267',()=>{x.fillStyle='#fff';x.beginPath();x.arc(128,128,126,0,7);x.fill();x.fillStyle=ROT;x.beginPath();x.arc(128,128,120,0,7);x.fill();x.fillStyle='#fff';x.fillRect(30,104,196,48);});
 for(const [id,s] of [['220r',1],['220l',-1]])std(id,()=>{x.translate(128,0);x.fillStyle=BLAU;x.fillRect(-128,0,256,256);x.strokeStyle='#fff';x.lineWidth=5;x.strokeRect(-123,7,246,242);x.fillStyle='#fff';x.beginPath();for(const [a,b] of [[-108,78],[52,78],[52,28],[112,128],[52,228],[52,178],[-108,178]])x.lineTo(a*s,b);x.fill();x.fillStyle='#111';x.save();x.translate(-14*s,133);x.scale(.62,1.65);fit(x,'Einbahnstraße',0,0,260,44,600);x.restore();});   // levha 800×300: hücre enine sıkışık çizilir
 std('327',()=>{x.fillStyle='#fff';x.fillRect(0,0,256,256);x.fillStyle=BLAU;x.fillRect(5,5,246,246);x.fillStyle='#fff';x.fillRect(32,32,192,192);x.fillStyle='#111';x.beginPath();x.moveTo(52,214);x.lineTo(52,130);x.arc(128,130,76,Math.PI,0);x.lineTo(204,214);x.fill();x.fillStyle='#fff';x.beginPath();x.moveTo(82,214);x.lineTo(118,142);x.lineTo(138,142);x.lineTo(174,214);x.fill();});
 let k=0;for(const o of D.s)if(o[0]==='327'&&(o[4][0]||o[4][1])){const id='t'+o[4].join('|');if(UV[id]||k>11)continue;cell(id,k%6*340,512+(k/6|0)*128,340,128,(w,h)=>{x.fillStyle='#111';x.fillRect(0,0,w,h);x.fillStyle='#fff';x.fillRect(4,4,w-8,h-8);x.fillStyle='#111';const l=o[4].filter(Boolean);l.forEach((t,i)=>fit(x,t,w/2,h/(l.length+1)*(i+1)+(l.length>1?(i-.5)*8:0)+3,w-34,l.length>1?46:56));});k++;}
 k=0;for(const o of D.s)if(o[0]==='437')for(const [a] of o[4]){if(UV['n'+a]||k>=120)continue;cell('n'+a,k%6*340,768+(k/6|0)*64,340,64,(w,h)=>{x.fillStyle='#fff';x.fillRect(0,0,w,h);x.fillStyle='#123f7d';x.fillRect(3,3,w-6,h-6);x.fillStyle='#fff';fit(x,a,w/2,h/2+3,w-28,42);});k++;}
 const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=8;mat=new THREE.MeshLambertMaterial({map:t,vertexColors:true,alphaTest:.5,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.05});}
const cid=(x,y)=>(Math.floor((x-GR.x0)/GR.cell)+(GR.i0||0))+'_'+(Math.floor((GR.y1-y)/GR.cell)+(GR.j0||0)),core=(x,y)=>x>X0&&x<X1&&y>Y0&&y<Y1;
const hazir=o=>core(o[1],o[2])||!!(EXT_WORLD.chunks&&EXT_WORLD.chunks.get(cid(o[1],o[2]))||{}).h;
function kur(L){const P_=[],N_=[],U_=[],C_=[],GRI=[.36,.37,.38];
 const q=(a,b,c,d,n,uv,k)=>{for(const [p,u,v] of [[a,0,1],[b,2,1],[c,2,3],[a,0,1],[c,2,3],[d,0,3]]){P_.push(p[0],p[2],-p[1]);N_.push(n[0],n[2],-n[1]);U_.push(uv[u],uv[v]);C_.push(k[0],k[1],k[2]);}};
 const duz=()=>{const u=UV.duz,m=(u[0]+u[2])/2,v=(u[1]+u[3])/2;return[m,v,m,v];};
 // levha: a = yüzün yönü (derece), z = orta kot; arka=null -> gri sırt aynı biçimde
 const lev=(x,y,z,a,w,h,id,arka)=>{const r=a*Math.PI/180,nx=Math.cos(r),ny=Math.sin(r),rx=-ny,ry=nx,uv=UV[id];if(!uv)return;const p=(s,t,o)=>[x+rx*s*w/2+nx*o,y+ry*s*w/2+ny*o,z+t*h/2];
  q(p(-1,-1,.05),p(1,-1,.05),p(1,1,.05),p(-1,1,.05),[nx,ny,0],uv,[1,1,1]);const b=arka?UV[arka]:uv,k=arka?[1,1,1]:[.16,.165,.17];q(p(1,-1,arka?-.05:.04),p(-1,-1,arka?-.05:.04),p(-1,1,arka?-.05:.04),p(1,1,arka?-.05:.04),[-nx,-ny,0],arka?b:[uv[2],uv[1],uv[0],uv[3]],k);};
 const direk=(x,y,z,h)=>{const R=.034,u=duz();for(let i=0;i<6;i++){const a=i*Math.PI/3,b=a+Math.PI/3,m=a+Math.PI/6,A=[x+Math.cos(a)*R,y+Math.sin(a)*R],B=[x+Math.cos(b)*R,y+Math.sin(b)*R];q([A[0],A[1],z-.3],[B[0],B[1],z-.3],[B[0],B[1],z+h],[A[0],A[1],z+h],[Math.cos(m),Math.sin(m),0],u,GRI);}};
 for(const o of L){const [t,x,y,a,m]=o;if(typeof CHARLOTTENPLATZ!=='undefined'&&CHARLOTTENPLATZ.inRoad&&core(x,y)&&CHARLOTTENPLATZ.inRoad(x,y))continue;if(inBld(x,y))continue;
  let z=hAt(x,y);if(core(x,y)&&typeof PLANIE_TUNNEL!=='undefined'&&PLANIE_TUNNEL.surfaceH&&PLANIE_TUNNEL.surfaceH(x,y)!=null)continue;TB.n++;
  if(t==='274'){direk(x,y,z,2.85);lev(x,y,z+2.5,a,.6,.6,'274-'+m);}
  else if(t==='205'){direk(x,y,z,3);lev(x,y,z+2.6,a,.9,.9,'205');}
  else if(t==='306'){direk(x,y,z,3);lev(x,y,z+2.62,a,.84,.84,'306');}   // 600 mm kenarlı kare, köşesi üstünde
  else if(t==='267'){direk(x,y,z,2.85);lev(x,y,z+2.5,a,.6,.6,'267');}
  else if(t==='327'){direk(x,y,z,3.55);lev(x,y,z+3.05,a,.9,.9,'327');lev(x,y,z+2.36,a,.9,.34,'t'+m.join('|'));}
  else if(t==='220'){const g=(a+180)*Math.PI/180,b=a+90,n=b*Math.PI/180,sag=-Math.sin(n)*Math.cos(g)+Math.cos(n)*Math.sin(g)>0;direk(x,y,z,2.7);lev(x,y,z+2.45,b,.8,.3,sag?'220r':'220l',sag?'220l':'220r');}
  else if(t==='437'){direk(x,y,z,3.05);m.forEach(([ad,g],i)=>{const w=Math.max(.7,Math.min(1.25,.16+ad.length*.068));lev(x+Math.cos(g*Math.PI/180)*(w/2+.02),y+Math.sin(g*Math.PI/180)*(w/2+.02),z+2.9-i*.26,g+90,w,.22,'n'+ad,'n'+ad);});}}
 if(!P_.length)return null;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P_,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N_,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U_,2));g.setAttribute('color',new THREE.Float32BufferAttribute(C_,3));g.computeBoundingSphere();
 const e=new THREE.Mesh(g,mat);e.castShadow=false;e.receiveShadow=false;e.matrixAutoUpdate=false;e.name='tabela';e.userData.sabit=true;root.add(e);return e;}
fetch('data/tabelalar.json').then(r=>r.json()).then(j=>{D=j;return document.fonts&&document.fonts.ready;}).then(()=>{atlas();for(const o of D.s){const k=Math.floor(o[1]/200)+'|'+Math.floor(o[2]/200);if(!CH.has(k))CH.set(k,{L:[],m:undefined,x:0,y:0});CH.get(k).L.push(o);}
 for(const c of CH.values()){c.x=c.L.reduce((a,o)=>a+o[1],0)/c.L.length;c.y=c.L.reduce((a,o)=>a+o[2],0)/c.L.length;}
 setInterval(()=>{if(typeof P==='undefined')return;for(const c of CH.values()){const d=Math.hypot(c.x-P.x,c.y-P.y);if(d<380&&c.m===undefined&&c.L.every(hazir))c.m=kur(c.L);if(c.m)c.m.visible=d<430;}},500);}).catch(e=>console.warn('tabelalar',e));
})();
