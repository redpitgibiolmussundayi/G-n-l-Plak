/* Stuttgart Hbf (oben), Paket 3: alçak peron çatıları (u 82…132, Gleis 9/10 ve 15/16'da …381) ve açık peronlar. hbf_oben_salon.js'ten SONRA, hbf.js'ten ÖNCE yüklenir.
   Veri: data/bahn/hbf_oben.json → dach (OSM çatı çokgenleri), mast (perondaki tel direkleri), moebel (kolon ve direkler eşyaya çarpmasın diye). Çatı üstü peronun 4,3 m üstünde (JSON).
   Görünüş: foto 357, 368, 388, k356 (düz çatı, açık gri alın bandı, koyu kirişler, çift sıra gri kolon), 358, 361, 366 (lamba direği, yeşil T direk, bölüm harfi), 367, 1322 (çakıl ve ot).
   ANNAHME: kolon aralığı ~10 m ve eksenden 1,7 m, alın bandı 0,75 m, lamba direği aralığı ~22 m ve boyu 5,6 m, bölüm harflerinin yeri (D çatı bitişi, B saatin yanı: foto; G ve F salon kolonlarında), ot miktarı. */
const HBF_DACH=window.HBF_DACH={ready:false};
(function(){
'use strict';
const S=HBF_DACH,O=HBF_OBEN,ZO=4.3,ZU=3.62,ZT=3.92;let Y0=null;                 // üst, alın bandının altı, tavan
S.kenar=(k,u)=>{const d=O.D.dach[k];return [O.ara(d.lo,u),O.ara(d.hi,u)];};
S.ende=k=>{const d=O.D.dach[k];return Math.min(d.lo[d.lo.length-1][0],d.hi[d.hi.length-1][0]);};
// (u,v) alçak çatının altında mı? kamera sınırı bunu kullanır
S.unter=(u,v)=>{if(!O.D||!O.D.dach||u<81.7)return false;for(let k=0;k<8;k++){if(u>S.ende(k))continue;const q=S.kenar(k,u);if(v>q[0]&&v<q[1])return true;}return false;};
const mitte=(k,u)=>{const e=O.kenar(k,u);return (e[0]+e[1])/2;};
// eşya, kabin ya da tel direği r yakınında mı?
S.frei=(k,u,v,r)=>{const M=O.D.moebel;for(const t in M)for(const q of M[t]){if(q[0]!==k)continue;if(t==='warte'||t==='dienst'){if(u>q[1]-r-.1&&u<q[2]+r+.1&&v>q[3]-r-.1&&v<q[4]+r+.1)return false;}
  else{const lu=t==='bank'?1.15:t==='rauch'?1.2:.6,lv=t==='bank'?.35:.5;if(Math.abs(u-q[1])<lu+r&&Math.abs(v-q[2])<lv+r)return false;}}
 for(const m of O.D.mast)if(m[0]===k&&Math.hypot(u-m[1],v-m[2])<r+.6)return false;return true;};
S.yer=function(){if(Y0)return Y0;Y0={rahmen:[],saeule:[],mast:[],tm:[],harf:[],engel:[]};if(!O.D||!O.D.dach)return Y0;HBF_MOEBEL.yer();   // eşyalar önce salon kolonlarından uzaklaşır
 for(let k=0;k<8;k++){const e1=S.ende(k),pe=O.D.perone[k].p.reduce((a,p)=>Math.max(a,p[0]),0),n=Math.round((e1-81.7-6)/10),F=[];
  const dv=u=>{const e=O.kenar(k,u),h=(e[1]-e[0])/2;return Math.max(.7,Math.min(1.7,h-1.88));};
  const such=(u,ok,m)=>{for(let d=0;d<=m;d+=.5)for(const s of [1,-1])if(ok(u+s*d))return u+s*d;return null;};
  for(let j=0;j<=n;j++){const u0=81.7+3+(e1-81.7-6)*j/n,u=such(u0,x=>x>83&&x<e1-1&&[-1,1].every(s=>S.frei(k,x,mitte(k,x)+s*dv(x),.17)),4.5);if(u==null)continue;F.push(+u.toFixed(2));
   for(const s of [-1,1]){const v=mitte(k,u)+s*dv(u);Y0.saeule.push([k,u,v]);Y0.engel.push([u,v,.17]);}}
  Y0.rahmen[k]=F;
  // açık peron: lamba direkleri, saatin yanında yeşil T direk
  const uhr=O.D.moebel.uhr.filter(q=>q[0]===k&&q[1]>e1+3).map(q=>q[1]),M=[];
  for(const a of uhr){const u=such(a+1.2,x=>S.frei(k,x,mitte(k,x),.2),5);if(u!=null){Y0.tm.push([k,u,mitte(k,u)]);Y0.engel.push([u,mitte(k,u),.2]);}}
  const m=Math.max(1,Math.round((pe-14-e1-13)/22));for(let j=0;j<=m&&e1+13<pe-4;j++){const u=such(e1+13+(pe-14-e1-13)*j/m,x=>S.frei(k,x,mitte(k,x),.12)&&Y0.tm.every(t=>t[0]!==k||Math.abs(t[1]-x)>1.2),7);if(u==null)continue;M.push(u);Y0.mast.push([k,u,mitte(k,u)]);Y0.engel.push([u,mitte(k,u),.12]);}
  // bölüm harfleri: çatı altında kirişe, açıkta en yakın lamba direğine asılı
  for(const [c,u] of [['E',100],['D',121],['C',176],['B',223],['A',290],['F',64],['G',30]]){if(u>pe-3)continue;if(u<80){const f=HBF_SALON.yer().cerceve[k].reduce((a,b)=>Math.abs(b-u)<Math.abs(a-u)?b:a);Y0.harf.push([k,f,c,2]);continue;}if(u<e1){const f=F.reduce((a,b)=>Math.abs(b-u)<Math.abs(a-u)?b:a);Y0.harf.push([k,f,c,1]);}else if(M.length)Y0.harf.push([k,M.reduce((a,b)=>Math.abs(b-u)<Math.abs(a-u)?b:a),c,0]);}}
 return Y0;};

function bauen(){const D=O.D,PT=D.kot.peron,N=S.yer(),yuz=O.yuz,rnd=O.rnd,R=THREE.RepeatWrapping,C=THREE.ClampToEdgeWrapping,UP=[0,0,1],DN=[0,0,-1],DS=THREE.DoubleSide;
 const V=(u,v,z)=>{const p=O.xy(u,v);return [p[0],p[1],PT+z];},o0=O.xy(0,0),eu=O.xy(1,0).map((a,i)=>a-o0[i]),ev=O.xy(0,1).map((a,i)=>a-o0[i]);
 const blech=O.Y(),oben=O.Y(),decke=O.Y(),ots=O.Y(),kies=O.Y(),harf=O.Y(),L={ana:[],ince:[],lamba:[],mast:[]},DK='#5f5d5a',SG='#8d9092',GR='#6f9a7c',MG='#8b9092';
 const kir=(l,a,b,w,h,c)=>L[l].push([V(...a),V(...b),w,h,c]);
 // ---- 8 düz çatı
 for(let k=0;k<8;k++){const d=D.dach[k],e1=S.ende(k),us=[...new Set([81.75,...d.lo.map(p=>p[0]),...d.hi.map(p=>p[0]),e1].filter(u=>u>=81.75&&u<=e1))].sort((a,b)=>a-b).filter((u,i,l)=>!i||u-l[i-1]>.3||u===e1),q=u=>S.kenar(k,u);
  for(let i=1;i<us.length;i++){const a=us[i-1],b=us[i],p=q(a),r=q(b);
   yuz(oben,[V(a,p[0],ZO),V(b,r[0],ZO),V(b,r[1],ZO),V(a,p[1],ZO)],UP,[a/8,p[0]/8,b/8,r[0]/8,b/8,r[1]/8,a/8,p[1]/8]);
   yuz(decke,[V(a,p[0],ZT),V(b,r[0],ZT),V(b,r[1],ZT),V(a,p[1],ZT)],DN,[a/4.8,p[0]/4,b/4.8,r[0]/4,b/4.8,r[1]/4,a/4.8,p[1]/4]);
   for(const j of [0,1]){const g=j?1:-1;yuz(blech,[V(a,p[j],ZU),V(b,r[j],ZU),V(b,r[j],ZO+.05),V(a,p[j],ZO+.05)],[ev[0]*g,ev[1]*g,0],[a/5,0,b/5,0,b/5,1,a/5,1]);
    kir('ana',[a,p[j]-g*.16,ZU+.13],[b,r[j]-g*.16,ZU+.13],.22,.3,DK);                                   // kenar kirişi, alın bandının hemen içinde
    kir('ana',[a,p[j]-g*.16-g*1.9,ZT-.13],[b,r[j]-g*.16-g*1.9,ZT-.13],.16,.26,DK);}}
  for(const [u,g] of [[81.75,-1],[e1,1]]){const p=q(u);yuz(blech,[V(u,p[0],ZU),V(u,p[1],ZU),V(u,p[1],ZO+.05),V(u,p[0],ZO+.05)],[eu[0]*g,eu[1]*g,0],[0,0,3,0,3,1,0,1]);}
  for(const u of N.rahmen[k]){const p=q(u);kir('ana',[u,p[0]+.2,ZU+.02],[u,p[1]-.2,ZU+.02],.24,.34,DK);}
  for(let u=84;u<e1-2;u+=5.4)for(const j of [0,1]){const la=x=>q(x)[j]+(j?-.55:.55);L.lamba.push([V(u,la(u),ZU+.2),V(u+1.4,la(u+1.4),ZU+.2),.2,.1,'#ffffff']);}}
 for(const [k,u,v] of N.saeule){kir('ana',[u,v,0],[u,v,ZU-.12],.24,.26,SG);kir('ince',[u,v,0],[u,v,.05],.42,.42,'#8a877f');}
 // ---- açık peron: çift başlı lamba, saatin yanında yeşil T direk
 for(const [k,u,v] of N.mast){kir('ana',[u,v,0],[u,v,5.6],.13,.13,MG);kir('ince',[u,v,0],[u,v,.35],.24,.24,MG);
  for(const s of [-1,1]){kir('ince',[u,v+s*.1,5.55],[u,v+s*.95,5.72],.34,.12,'#b9bdbd');L.mast.push([V(u,v+s*.25,5.49),V(u,v+s*.88,5.62),.26,.04,'#ffffff']);}}
 for(const [k,u,v] of N.tm){kir('ana',[u,v,0],[u,v,4.25],.22,.22,GR);kir('ince',[u,v,0],[u,v,.06],.5,.5,GR);kir('ana',[u,v-2.7,4.3],[u,v+2.7,4.3],.2,.24,GR);for(const s of [-1,1])kir('ana',[u-.18,v+s*2.35,3.86],[u+.18,v+s*2.35,3.86],.56,.6,'#1a1c1e');}
 // ---- bölüm harfleri: lacivert kare, iki yüzlü
 const tafel=(u,v,z,c)=>{const i='ABCDEFG'.indexOf(c),h=.27;kir('ince',[u-.03,v,z],[u+.03,v,z],h*2,h*2,'#141d52');for(const g of [-1,1])yuz(harf,[V(u+g*.036,v+g*h,z-h),V(u+g*.036,v-g*h,z-h),V(u+g*.036,v-g*h,z+h),V(u+g*.036,v+g*h,z+h)],[eu[0]*g,eu[1]*g,0],[i/7,0,(i+1)/7,0,(i+1)/7,1,i/7,1]);};
 for(const [k,u,c,dach] of N.harf){const m=mitte(k,u);if(dach===2){const q=O.kenar(k,u);for(const v of [q[0]+2.2,q[1]-2.2])for(const s of [-1,1])tafel(u+s*.24,v,3.3,c);}   // salon kolonunda (foto 1341)
  else if(dach){const q=S.kenar(k,u);for(const v of [q[0]+1.25,q[1]-1.25]){tafel(u,v,3.02,c);kir('ince',[u,v,3.28],[u,v,ZU-.1],.05,.05,DK);}}
  else for(const s of [-1,1])tafel(u,m+s*.42,3.0,c);}
 // ---- raylar arası: çakıl yatağı ve ot. Ray, peron ve beton adanın üstüne ot gelmez
 const GL=window.RAYLAR&&RAYLAR.D?RAYLAR.D.gleise.map(g=>g.p):[],ZEL=new Map();
 for(const p of GL)for(let i=3;i<p.length;i+=3){const n=Math.ceil(Math.hypot(p[i]-p[i-3],p[i+1]-p[i-2])/.8);for(let j=0;j<=n;j++){const f=j/n,q=O.uv(p[i-3]+(p[i]-p[i-3])*f,p[i-2]+(p[i+1]-p[i-2])*f);if(q[0]<80||q[0]>470||q[1]<-12||q[1]>156)continue;const s=(q[0]>>1)+'/'+(q[1]>>1);(ZEL.get(s)||ZEL.set(s,[]).get(s)).push(q);}}
 const schiene=(u,v)=>{let m=9;for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const q of ZEL.get(((u>>1)+a)+'/'+((v>>1)+b))||[])m=Math.min(m,Math.hypot(q[0]-u,q[1]-v));return m;};
 const insel=(u,v)=>D.salon.ada.some(q=>{if(u<q[0][0]-.3||u>q[q.length-1][0]+.3)return false;for(let i=1;i<q.length;i++)if(u<=q[i][0]+.3){const t=(u-q[i-1][0])/(q[i][0]-q[i-1][0]);return v>q[i-1][1]+(q[i][1]-q[i-1][1])*t-.15&&v<q[i-1][2]+(q[i][2]-q[i-1][2])*t+.15;}return false;});
 const zg=(u,v)=>{const p=O.xy(u,v);return Math.max(D.kot.yatak-.09,hAt(p[0],p[1])+.05)-PT;};
 // çakıl: peronlar arası ızgara, u 134…330 (öncesi hbf_oben.js yatağı)
 for(let k=0;k<7;k++)for(let u=134;u<330;u+=7){const b=Math.min(330,u+7),A=O.kenar(k,u)[1],B=O.kenar(k+1,u)[0],A2=O.kenar(k,b)[1],B2=O.kenar(k+1,b)[0],n=4;
  for(let j=0;j<n;j++){const v=t=>A+(B-A)*t/n,w=t=>A2+(B2-A2)*t/n,P=[[u,v(j)],[b,w(j)],[b,w(j+1)],[u,v(j+1)]];yuz(kies,P.map(p=>V(p[0],p[1],zg(...p))),UP,P.flatMap(p=>[p[0]/3,p[1]/3]));}}
 // ot öbekleri: yoğunluk DOP20'den (4/5 arası u 131–245 ve 12/13 arası u 170–262 yeşil), başka yerde seyrek
 const gras=[];for(let i=0;i<9000&&gras.length<1500;i++){const k=rnd()*7|0,u=84+rnd()*246,e=O.kenar(k,u)[1]+.12,f=O.kenar(k+1,u)[0]-.12,v=e+rnd()*(f-e),dicht=k===1&&u>131&&u<245?1:k===5&&u>170&&u<262?.8:u>131?.12:.05;
  if(rnd()>dicht||schiene(u,v)<1.2||insel(u,v))continue;gras.push([u,v,.25+rnd()*rnd()*.6]);}
 // ---- dokular
 const tB=O.tuval(128,64,(g,w,h)=>{g.fillStyle='#d9dddf';g.fillRect(0,0,w,h);for(let i=0;i<26;i++){g.fillStyle='rgba(120,122,120,'+(.03+rnd()*.06).toFixed(2)+')';g.fillRect(rnd()*w,0,1+rnd()*5,h);}g.fillStyle='rgba(90,94,96,.75)';g.fillRect(0,0,1.6,h);g.fillStyle='rgba(80,84,86,.5)';g.fillRect(0,h-2.5,w,2.5);},R,R);
 const tD=O.tuval(256,128,(g,w,h)=>{g.fillStyle='#a7a398';g.fillRect(0,0,w,h);for(let y=0;y<h;y+=8){g.fillStyle='rgba(70,66,58,.28)';g.fillRect(0,y,w,1);}for(let i=0;i<4;i++){const x=i*w/4;g.fillStyle='rgba(38,36,32,.5)';g.fillRect(x+13,0,9,h);g.fillStyle='#bdb9ad';g.fillRect(x,0,13,h);g.fillStyle='rgba(30,28,25,.55)';g.fillRect(x+12,0,2,h);}},R,R);
 const tH=O.tuval(896,128,(g,w,h)=>{g.fillStyle='#141d52';g.fillRect(0,0,w,h);g.fillStyle='#f4f5f7';g.font='bold 104px Arial,Helvetica,sans-serif';g.textAlign='center';g.textBaseline='middle';[...'ABCDEFG'].forEach((c,i)=>g.fillText(c,(i+.5)*128,70));},C,C);
 const tG=O.tuval(128,64,(g,w,h)=>{g.clearRect(0,0,w,h);for(let i=0;i<70;i++){const x=6+rnd()*(w-12),t=h*(.25+rnd()*.7),c=rnd();g.strokeStyle='rgb('+(98+c*52|0)+','+(112+c*40|0)+','+(66+c*30|0)+')';g.lineWidth=1.4+rnd()*1.4;g.beginPath();g.moveTo(x,h);g.quadraticCurveTo(x+(rnd()-.5)*8,h-t*.6,x+(rnd()-.5)*26,h-t);g.stroke();}},C,C);
 const mD=O.mat('dach-decke',{map:tD,emissive:0xfff4e0,emissiveMap:tD,emissiveIntensity:0}),mH=O.mat('dach-harf',{map:tH,roughness:.6,emissive:0xffffff,emissiveMap:tH,emissiveIntensity:0}),mI=O.mat('dach-stahl',{color:0xffffff,roughness:.65,metalness:.1}),mL=O.mat('dach-lampe',{color:0xf2f1e8,emissive:0xffffff,emissiveIntensity:.15,roughness:.5});
 const tO=O.tuval(256,256,(g,w,h)=>{g.fillStyle='#9a9f9c';g.fillRect(0,0,w,h);for(let i=0;i<120;i++){const c=rnd()<.5?80:190;g.fillStyle='rgba('+c+','+c+','+(c-4)+',.05)';g.beginPath();g.ellipse(rnd()*w,rnd()*h,8+rnd()*40,5+rnd()*22,rnd()*3,0,7);g.fill();}g.fillStyle='rgba(60,64,62,.5)';for(let i=0;i<4;i++)g.fillRect(i*w/4,0,1.5,h);},R,R);
 const M=S.meshes={oben:O.mesh(oben,O.mat('dach-oben',{map:tO}),'dach-oben'),blech:O.mesh(blech,O.mat('dach-blech',{map:tB,roughness:.6,shadowSide:DS}),'dach-blech'),decke:O.mesh(decke,mD,'dach-decke'),kies:O.mesh(kies,O.mat('dach-kies',{map:O.meshes[2].material.map}),'dach-kies'),harf:O.mesh(harf,mH,'dach-harf')};
 M.blech.castShadow=true;
 const c0=O.xy(230,69),kure=new THREE.Sphere(new THREE.Vector3(c0[0],PT+3,-c0[1]),240);
 const mN=O.mat('dach-lampe-orange',{color:0xf2f1e8,emissive:0xffb25e,emissiveIntensity:0,roughness:.5});
 for(const [ad,mt,cast] of [['ana',mI,true],['ince',mI,false],['lamba',mL,false],['mast',mN,false]])M[ad]=HBF_SALON.staebe(ad==='mast'?'dach-lamba-mast':'dach-'+ad,L[ad],mt,kure,cast);
 {const g=new THREE.BufferGeometry(),P=[],U=[],Nn=[],I=[];for(const a of [.3,1.87]){const c=Math.cos(a)*.6,s=Math.sin(a)*.6,o=P.length/3;P.push(-c,0,-s,c,0,s,c,1,s,-c,1,-s);U.push(0,0,1,0,1,1,0,1);for(let i=0;i<4;i++)Nn.push(0,1,0);I.push(o,o+1,o+2,o,o+2,o+3,o,o+2,o+1,o,o+3,o+2);}   // iki yüz ayrı üçgen: DoubleSide arka yüzün normalini çevirip siyah gösteriyor
  g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(Nn,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);g.boundingSphere=kure;
  const im=M.gras=new THREE.InstancedMesh(g,O.mat('dach-gras',{map:tG,alphaTest:.4}),gras.length),m4=new THREE.Matrix4(),q=new THREE.Quaternion(),top=new THREE.Vector3(0,1,0),col=new THREE.Color();
  gras.forEach(([u,v,h],i)=>{const p=V(u,v,zg(u,v)-.03),b=.6+h;m4.compose(new THREE.Vector3(p[0],p[2],-p[1]),q.setFromAxisAngle(top,rnd()*6.3),new THREE.Vector3(b,h,b));im.setMatrixAt(i,m4);const c=.7+rnd()*.3;im.setColorAt(i,col.setRGB(c*(rnd()<.2?1.12:.96),c,c*.92));});
  im.name='dach-gras';im.receiveShadow=true;im.matrixAutoUpdate=false;scene.add(im);O.tris+=8*gras.length;}
 // ---- Paket 8, gece: lamba ışığının peronda görünen payı (salondaki yöntem). Çatı altı beyaz (foto 1), açık peronda direk altı turuncu (foto 352, 332). ANNAHME: şiddet ve yarıçap
 const gece=[];{const Q=[O.Y(),O.Y()],F=[[],[]],licht=(k,u)=>{const e1=S.ende(k),w=Math.max(0,Math.min(1,(u-76)/14))*Math.max(0,Math.min(1,(e1+5-u)/8));let o=0;for(const m of N.mast)if(m[0]===k)o+=Math.exp(-Math.pow((m[1]-u)/8,2));o=Math.min(1,o*.95+.16*(u>e1?1:0))*(1-w);return [w*.95+o,w*.97+o*.62,w+o*.27];};
  for(let k=0;k<8;k++){const pe=Math.min(O.D.perone[k].p.reduce((a,p)=>Math.max(a,p[0]),0)-1,446);let a=76;while(a<pe){const dach=a>92&&a<S.ende(k)-6,b=Math.min(pe,dach?Math.min(a+20,S.ende(k)-5):a+3.5),p=O.kenar(k,a),q=O.kenar(k,b),w=x=>Math.max(0,Math.min(1.65,(x[1]-x[0])/2-.35)),wa=w(p),wb=w(q),la=licht(k,a),lb=licht(k,b),z=.012,farbe=i=>F[i].push(...la,...lb,...lb,...la);
    yuz(Q[0],[V(a,p[0]+wa,z),V(b,q[0]+wb,z),V(b,q[1]-wb,z),V(a,p[1]-wa,z)],UP,[a/8,(p[0]+wa)/8,b/8,(q[0]+wb)/8,b/8,(q[1]-wb)/8,a/8,(p[1]-wa)/8]);farbe(0);
    for(const j of [0,1]){const g=j?-1:1;yuz(Q[1],[V(a,p[j],z),V(b,q[j],z),V(b,q[j]+g*wb,z),V(a,p[j]+g*wa,z)],UP,[0,a/2,0,b/2,wb/1.65,b/2,wa/1.65,a/2]);farbe(1);}a=b;}}
  Q.forEach((A,i)=>{const mt=new THREE.MeshBasicMaterial({map:O.meshes[i].material.map,vertexColors:true,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,opacity:0,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),o=O.mesh(A,mt,'dach-gece'+i);mt.customProgramCacheKey=()=>'hbfoben-salon-gece';o.geometry.setAttribute('color',new THREE.Float32BufferAttribute(F[i],3));o.receiveShadow=false;o.renderOrder=1;gece.push(o);});}
 const NT=()=>typeof NIGHT!=='undefined'&&NIGHT.state?NIGHT.state.night||0:0;
 const sicht=()=>{const [u,v]=O.uv(camera.position.x,-camera.position.z),d=Math.hypot(Math.max(0,82-u,u-450),Math.max(0,-6-v,v-150)),n=NT();
  for(const k in M)M[k].visible=d<({ince:140,lamba:260,mast:260,gras:90,harf:120,kies:350})[k]||(!({ince:1,lamba:1,mast:1,gras:1,harf:1,kies:1})[k]&&d<900);
  mD.emissiveIntensity=.07+.18*n;mH.emissiveIntensity=.35*n;mL.emissiveIntensity=.2+1.2*n;mN.emissiveIntensity=1.5*n;for(const o of gece){o.visible=n>.03&&d<320;o.material.opacity=.42*n;}};sicht();setInterval(sicht,400);
 S.ready=true;console.info('Hbf Dach:',N.saeule.length,'kolon,',N.mast.length,'lamba direği,',N.tm.length,'T direk,',gras.length,'ot ·',Object.values(L).map(l=>l.length).join('/'),'instance');}
const say=setInterval(()=>{if(!O.ready||!HBF_SALON.ready||(window.RAYLAR&&!RAYLAR.D)||!TEL.izin('Hbf çatı',330))return;clearInterval(say);if(O.D&&O.D.dach)try{bauen();}catch(e){console.error('Hbf Dach',e);}},300);
})();
