// Stuttgart Open World — Prosedürel iskeletli insan karakteri + animasyon (animasyon ajanı)
// Not: Dosyalar klasik <script> olarak sırayla yüklenir; üst seviye const/let'ler ortak (global) kapsamdadır.
//
// API:
//   const c = createCharacter(opts)        // opts: CHARACTER_PRESETS.kenan gibi (ten/saç/kıyafet renkleri, boy)
//   c.object3D                             // sahneye eklenecek Group (yer: ayak tabanı, ileri yön: yerel +z)
//   c.update(dt, speed, running, camPos)   // speed: yerdeki gerçek hız (m/s). camPos verilirse uzak LOD seyrekleşir.
//   c.autoUpdate(scene, getState)          // oyun döngüsü update çağırmıyorsa: scene.onBeforeRender'a bağlanır,
//                                          // hızı objenin gerçek yer değiştirmesinden ölçer (ayak kayması olmaz).
//   c.bones                                // {Hips, Spine, Chest, Neck, Head, LeftUpperArm, ...} (Unity Humanoid adları)
// Tek SkinnedMesh, tek malzeme (tek draw call), ~7.8k üçgen. Doku 512x512 canvas atlas (dış dosya yok).
// Geometri tüm karakterlerde ortaktır (önbellek); doku görünüm (renk) başına önbelleklenir.

const CHARACTER_PRESETS={
 // Kenan Taşkın — 27, Türk kökenli, kısa koyu saç, hafif sakal, lacivert blazer, açık gömlek, koyu pantolon
 kenan:{skin:'#c09377',hair:'#1b1512',beard:0.75,brow:'#1a1411',jacket:'#1c2335',shirt:'#dde3ea',pants:'#2d2f35',shoes:'#1c1614',sole:'#141210',lips:'#a2685d',eyes:'#3a2619',height:1.80}
};

const createCharacter=(function(){
 const PI=Math.PI,TAU=2*PI;
 const clamp=(x,a,b)=>x<a?a:x>b?b:x;
 const sstep=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
 const lerp=(a,b,t)=>a+(b-a)*t;
 const G2=(x,y,sx,sy)=>Math.exp(-(x*x)/(sx*sx)-(y*y)/(sy*sy));
 // Catmull-Rom tablo (satır: [x, değerler...], x artan)
 function tab(T,x){const n=T.length;if(x<=T[0][0])return T[0].slice(1);if(x>=T[n-1][0])return T[n-1].slice(1);
  let i=0;while(T[i+1][0]<x)i++;const p0=T[Math.max(0,i-1)],p1=T[i],p2=T[i+1],p3=T[Math.min(n-1,i+2)],t=(x-p1[0])/(p2[0]-p1[0]),o=[];
  for(let k=1;k<p1.length;k++){const a=p0[k],b=p1[k],c=p2[k],d=p3[k];o.push(0.5*(2*b+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t));}return o;}
 // yoğunluk bükümü: c etrafında köşe yoğunluğu 1/(1-k) kat (0..1 → 0..1)
 const warp=(t,c,k)=>t-k/TAU*(Math.sin(TAU*(t-c))-Math.sin(-TAU*c));
 const se=(c,n)=>Math.sign(c)*Math.pow(Math.abs(c),2/n);
 function hash(x,y){let h=(x*374761393+y*668265263)|0;h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296;}
 function vnoise(x,y){const xi=Math.floor(x),yi=Math.floor(y),fx=x-xi,fy=y-yi,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy);
  return lerp(lerp(hash(xi,yi),hash(xi+1,yi),u),lerp(hash(xi,yi+1),hash(xi+1,yi+1),u),v);}
 const hex=h=>{const n=parseInt(h.replace('#',''),16);return [(n>>16)&255,(n>>8)&255,n&255];};
 const mix=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];
 const mul=(a,f)=>[a[0]*f,a[1]*f,a[2]*f];

 /* ---------- iskelet (bind pozu, kök uzayı; karakter +z'ye bakar, +x = karakterin solu) ---------- */
 const BONE_DEF=[
  ['Hips',null,[0,1.0,0]],['Spine','Hips',[0,1.10,0]],['Chest','Spine',[0,1.28,0]],['Neck','Chest',[0,1.50,0.004]],['Head','Neck',[0,1.60,0.01]],
 ];
 for(const [S,sx] of [['Left',1],['Right',-1]]){
  BONE_DEF.push([S+'Shoulder','Chest',[0.04*sx,1.44,0]],[S+'UpperArm',S+'Shoulder',[0.185*sx,1.435,-0.005]],[S+'LowerArm',S+'UpperArm',[0.205*sx,1.155,-0.022]],[S+'Hand',S+'LowerArm',[0.225*sx,0.905,0]],
   [S+'UpperLeg','Hips',[0.095*sx,0.935,0]],[S+'LowerLeg',S+'UpperLeg',[0.095*sx,0.505,0]],[S+'Foot',S+'LowerLeg',[0.095*sx,0.085,0]],[S+'Toes',S+'Foot',[0.095*sx,0.02,0.125]]);
 }
 const BONE_INDEX={};BONE_DEF.forEach((b,i)=>BONE_INDEX[b[0]]=i);
 const BIND={};for(const b of BONE_DEF)BIND[b[0]]=b[2];
 const L_THIGH=0.43,L_SHIN=0.42,ANKLE_H=0.085,HEEL=[-0.085,-0.055],BALL=[-0.085,0.125]; // [dy,dz] ayak bileğine göre

 /* ---------- parça kurucu: parametrik yüzey → ızgara (pürüzsüz normal, birleşik dikiş) ---------- */
 const S_ATLAS=512;
 function Builder(){this.P=[];this.N=[];this.UV=[];this.SI=[];this.SW=[];this.I=[];this.parts=[];}
 Builder.prototype.vert=function(p,n,u,v,rect,sk){
  this.P.push(p[0],p[1],p[2]);this.N.push(n[0],n[1],n[2]);
  this.UV.push((rect[0]+u*rect[2])/S_ATLAS,1-(rect[1]+v*rect[3])/S_ATLAS);
  const w=sk.slice().sort((a,b)=>b[1]-a[1]).slice(0,4);let s=0;for(const e of w)s+=e[1];
  for(let k=0;k<4;k++){const e=w[k];this.SI.push(e?BONE_INDEX[e[0]]:0);this.SW.push(e?e[1]/s:0);}
  return this.P.length/3-1;};
 Builder.prototype.part=function(d){
  this.parts.push(d);
  const nu=d.nu,nv=d.nv,G=[],INF=[];
  for(let j=0;j<=nv;j++){const r=[],ri=[];for(let i=0;i<=nu;i++){const inf=d.surf(i/nu,j/nv);ri.push(inf);r.push(inf.p);}G.push(r);INF.push(ri);}
  const cen=G.map(r=>{let x=0,y=0,z=0;for(let i=0;i<nu;i++){x+=r[i][0];y+=r[i][1];z+=r[i][2];}return [x/nu,y/nu,z/nu];});
  const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const nrm=a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return [a[0]/l,a[1]/l,a[2]/l];};
  const idx=[];
  for(let j=0;j<=nv;j++){const row=[];for(let i=0;i<=nu;i++){
   const im=i===0?nu-1:i-1,ip=i===nu?1:i+1,jm=Math.max(0,j-1),jp=Math.min(nv,j+1);
   const du=sub(G[j][ip],G[j][im]),dv=sub(G[jp][i],G[jm][i]);let n=cr(du,dv);
   const out=sub(G[j][i],cen[j]);if(Math.hypot(n[0],n[1],n[2])<1e-10)n=out;if(dot(n,out)<0)n=[-n[0],-n[1],-n[2]];
   row.push(this.vert(G[j][i],nrm(n),i/nu,j/nv,d.rect,d.skin(INF[j][i])));}idx.push(row);}
  // sarım yönü: orta dörtgende üçgen normali ile köşe normali karşılaştır
  const jm=nv>>1,a=G[jm][1],b=G[jm][2],c=G[jm+1][1],tn=cr(sub(b,a),sub(c,a)),vn=sub(a,cen[jm]);const flip=dot(tn,vn)<0;
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const A=idx[j][i],B=idx[j][i+1],C=idx[j+1][i],D=idx[j+1][i+1];
   if(!flip)this.I.push(A,B,C,B,D,C);else this.I.push(A,C,B,B,C,D);}
  // uç kapakları
  for(const [cap,j,jn,vv] of [[d.capA,0,1,0],[d.capB,nv,nv-1,1]]){if(cap==null)continue;
   const ax=nrm(sub(cen[j],cen[jn])),pole=[cen[j][0]+ax[0]*cap,cen[j][1]+ax[1]*cap,cen[j][2]+ax[2]*cap];
   const pi=this.vert(pole,ax,0.5,vv,d.rect,d.skin(INF[j][0]));
   const t0=cr(sub(G[j][0],pole),sub(G[j][1],pole)),fl=dot(t0,ax)<0;
   for(let i=0;i<nu;i++){const A=idx[j][i],B=idx[j][i+1];if(!fl)this.I.push(pi,A,B);else this.I.push(pi,B,A);}}
 };

 /* ---------- gövde parçaları ---------- */
 const parts=[];
 // ceket gövdesi (alttan üste): [y, yarı genişlik, ön derinlik, arka derinlik, z merkezi, süperelips üssü]
 const TORSO=[[0.79,0.204,0.134,0.130,0.0,2.6],[0.86,0.197,0.128,0.128,0,2.6],[0.95,0.184,0.120,0.122,0,2.7],[1.03,0.168,0.112,0.112,0,2.7],[1.12,0.171,0.118,0.108,0.004,2.8],
  [1.22,0.183,0.128,0.110,0.008,2.9],[1.32,0.196,0.128,0.112,0.008,3.0],[1.40,0.205,0.114,0.106,0.004,3.0],[1.45,0.196,0.096,0.098,0,2.8],[1.49,0.152,0.080,0.086,0,2.4],
  [1.52,0.100,0.072,0.078,0,2.2],[1.54,0.080,0.068,0.074,0.002,2.0],[1.56,0.074,0.066,0.072,0.004,2.0]];
 const torsoSurf=(u,v)=>{const y=lerp(0.79,1.56,v),r=tab(TORSO,y),th=TAU*warp(u,0.25,0.4),c=Math.cos(th),s=Math.sin(th);
  return {p:[r[0]*se(c,r[4]),y,r[3]+(s>0?r[1]:r[2])*se(s,r[4])],u,v,th};};
 parts.push({name:'torso',nu:28,nv:22,rect:[2,2,252,252],capA:0,capB:0.004,surf:torsoSurf,
  skin:f=>{const y=f.p[1],ax=Math.abs(f.p[0]),S=f.p[0]>0?'Left':'Right';const wH=1-sstep(0.98,1.13,y),wC=sstep(1.17,1.34,y),wS=Math.max(0,1-wH-wC);
   const wN=sstep(1.50,1.55,y)*0.4,wSh=sstep(0.11,0.19,ax)*sstep(1.33,1.45,y)*0.6;
   return [['Hips',wH],['Spine',wS],['Chest',Math.max(0.001,wC-wN-wSh)],['Neck',wN],[S+'Shoulder',wSh]];},
  color:f=>torsoColor(f)});
 // boyun
 parts.push({name:'neck',nu:14,nv:5,rect:[450,318,56,56],capA:null,capB:null,
  surf:(u,v)=>{const y=lerp(1.46,1.64,v),th=TAU*u;return {p:[0.058*Math.cos(th),y,lerp(0.0,0.012,v)+0.060*Math.sin(th)],u,v,th};},
  skin:f=>{const y=f.p[1];const wC=1-sstep(1.47,1.52,y),wHd=sstep(1.58,1.63,y);return [['Chest',wC],['Neck',Math.max(0.001,1-wC-wHd)],['Head',wHd]];},
  color:f=>neckColor(f)});
 // kafa: küre parametresi + yüz özellikleri (burun, göz çukuru, kaş kemeri, elmacık, dudak, çene)
 const HC=[0,1.688,0.012];
 const headLocal=(u,v)=>headAt(u,warp(v,0.56,0.55));
 function headAt(u,w){
  const th=TAU*warp(u,0.25,0.55),ph=PI*lerp(0.015,0.995,w),v=w;
  const sp=Math.sin(ph),cp=Math.cos(ph),c=Math.cos(th),s=Math.sin(th),ny=cp;
  const spx=ny<0?Math.pow(sp,0.6):sp;   // alt yarı: köşeli erkek çenesi
  let x=0.077*spx*c,y=0.113*cp*(ny>0?1-0.04*ny:1);
  const front=s>0;let z=(front?0.097*Math.pow(s,0.8):0.104*s)*sp;
  const jaw=sstep(-0.05,-0.95,ny);x*=1-0.16*jaw-0.22*sstep(-0.7,-1,ny);
  if(!front)z*=1-0.5*sstep(-0.2,-0.85,ny);else z*=1-0.10*jaw;
  z+=0.022*sstep(-0.3,-1,ny);
  // sıkılaştırılmış şakaklar
  x*=1-0.05*sstep(0.2,0.6,ny)*Math.max(0,s);
  const fx=x,fy=y,wf=sstep(0.25,0.75,s);let d=0,sock=0;
  if(wf>0){const ax=Math.abs(fx);
   const nz=tab([[-0.040,0,0.012],[-0.032,0.006,0.016],[-0.026,0.020,0.016],[-0.019,0.024,0.013],[0.0,0.012,0.0095],[0.025,0.005,0.0095],[0.040,0.0,0.010]],fy);
   d+=Math.max(0,nz[0])*Math.exp(-(fx*fx)/(nz[1]*nz[1]));
   sock=G2(ax-0.032,fy-0.017,0.017,0.011);d-=0.010*sock;
   d+=0.0045*G2(ax-0.032,fy-0.0155,0.011,0.0055);
   d+=0.006*Math.exp(-Math.pow((fy-0.036)/0.008,2))*sstep(0.072,0.03,ax);
   d+=0.005*G2(ax-0.047,fy+0.008,0.016,0.013);
   d+=0.0045*G2(fx,fy+0.0455,0.020,0.005)+0.004*G2(fx,fy+0.059,0.018,0.006)-0.0018*G2(fx,fy+0.052,0.022,0.0025);
   d+=0.007*G2(fx,fy+0.086,0.021,0.013);
   d-=0.004*G2(ax-0.05,fy+0.045,0.012,0.02);}
  z+=d*wf;
  return {x,y,z,fx,fy,wf,sock,th,ny,u,v,s,c};
 }
 const headSurf=(u,v)=>{const h=headLocal(u,v);h.p=[HC[0]+h.x,HC[1]+h.y,HC[2]+h.z];return h;};
 parts.push({name:'head',nu:32,nv:26,rect:[258,2,252,252],capA:0.0,capB:0.0,surf:headSurf,skin:()=>[['Head',1]],color:f=>headColor(f)});
 // saç çizgisi (head v cinsinden; önde alın, yanlarda şakak/favori, arkada ense)
 function hairline(u){const th=TAU*warp(u,0.25,0.55),s=Math.sin(th),c=Math.cos(th);
  let vh=s>0?lerp(0.43,0.245,Math.pow(s,1.3)):lerp(0.43,0.68,Math.pow(-s,1.2));
  vh+=0.03*Math.exp(-Math.pow((s-0.66)/0.12,2));           // şakak girintisi (hafif M)
  vh+=0.07*Math.exp(-Math.pow((s-0.12)/0.10,2));           // favori
  return vh;}
 parts.push({name:'hair',nu:32,nv:8,rect:[322,354,124,90],capA:0.0,capB:null,
  surf:(u,v)=>{const vh=hairline(u),hv=lerp(0.0,vh,v),h=headAt(u,hv);const l=Math.hypot(h.x,h.y+0.012,h.z)||1;
   const t=0.0025+0.012*Math.pow(1-v,0.8)*(1+0.25*Math.max(0,h.s))+0.002*vnoise(u*30,v*6);
   const p=[HC[0]+h.x+h.x/l*t,HC[1]+h.y+(h.y+0.012)/l*t,HC[2]+h.z+h.z/l*t];return {p,u,v,th:h.th,s:h.s,hv};},
  skin:()=>[['Head',1]],color:f=>hairColor(f)});
 // kulaklar
 for(const [S,sx] of [['Left',1],['Right',-1]])parts.push({name:'ear'+S,nu:10,nv:6,rect:[450,258,30,56],capA:0,capB:0,
  surf:(u,v)=>{const th=TAU*u,ph=PI*lerp(0.05,0.95,v),sp=Math.sin(ph);let ex=0.011*sp*Math.cos(th),ey=0.029*Math.cos(ph),ez=0.018*sp*Math.sin(th);
   const a=-0.2;const y2=ey*Math.cos(a)-ez*Math.sin(a),z2=ey*Math.sin(a)+ez*Math.cos(a);
   return {p:[sx*(0.079+ex+0.004*(1-Math.cos(ph)*0)),HC[1]+y2+0.002,HC[2]-0.012+z2],u,v,lx:Math.cos(th)*sp*sx,r:sp};},
  skin:()=>[['Head',1]],color:f=>earColor(f)});
 // kollar (ceket kolu + gömlek manşeti) ve eller
 function polyAt(pts,s){let acc=0;for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1],l=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
   if(s<=acc+l||i===pts.length-2){const t=clamp((s-acc)/l,0,1);return [lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];}acc+=l;}}
 const polyLen=pts=>{let L=0;for(let i=0;i<pts.length-1;i++)L+=Math.hypot(pts[i+1][0]-pts[i][0],pts[i+1][1]-pts[i][1],pts[i+1][2]-pts[i][2]);return L;};
 function tube(name,pts,R,nu,nv,rect,skin,color,capA,capB,sx){const T=polyLen(pts);
  return {name,nu,nv,rect,capA,capB,skin,color,
   surf:(u,v)=>{const s=v*T,c=polyAt(pts,s),r=R(s,T),th=TAU*u,cs=Math.cos(th),sn=Math.sin(th);
    const lx=r[0]*cs,lz=sn>0?r[1]*sn:(r[3]!=null?r[3]:r[1])*sn;
    return {p:[c[0]+sx*(lx+(r[2]||0)),c[1],c[2]+lz+(r[4]||0)],u,v,s,T,th,cs,sn,sx,lz};}};}
 const ARM=[[0,0.03,0.032],[0.03,0.048,0.052],[0.07,0.058,0.060],[0.16,0.052,0.055],[0.30,0.046,0.049],[0.36,0.045,0.047],[0.48,0.042,0.044],[0.565,0.040,0.042],[0.585,0.036,0.038],[0.60,0.030,0.031]];
 const HAND=[[0,0.022,0.028],[0.035,0.018,0.040],[0.08,0.016,0.045],[0.11,0.015,0.043],[0.15,0.012,0.036],[0.175,0.009,0.026],[0.19,0.005,0.014]];
 for(const [S,sx] of [['Left',1],['Right',-1]]){
  const armPts=[[0.168,1.48,-0.006],[0.185,1.435,-0.006],[0.205,1.155,-0.022],[0.225,0.905,0]].map(p=>[p[0]*sx,p[1],p[2]]);
  parts.push(tube('arm'+S,armPts,s=>tab(ARM,s),14,20,[2,258,124,252],
   f=>{const s=f.s;const wSh=1-sstep(0.0,0.09,s),wL=sstep(0.27,0.38,s),wHn=sstep(0.56,0.60,s)*0.5;
    return [[S+'Shoulder',wSh*0.6],['Chest',wSh*0.4],[S+'UpperArm',Math.max(0.001,(1-wSh)*(1-wL))],[S+'LowerArm',Math.max(0,(1-wSh)*wL-wHn)],[S+'Hand',wHn]];},
   f=>armColor(f),0,0,1));
  const handPts=[[0.225,0.905,0],[0.231,0.80,0.006],[0.224,0.722,0.024]].map(p=>[p[0]*sx,p[1],p[2]]);
  parts.push(tube('hand'+S,handPts,s=>tab(HAND,s),10,10,[130,258,60,124],()=>[[S+'Hand',1]],f=>handColor(f),0,0.002,1));
  const thPts=[[0.219,0.885,0.022],[0.213,0.838,0.042],[0.210,0.808,0.044]].map(p=>[p[0]*sx,p[1],p[2]]);
  parts.push(tube('thumb'+S,thPts,s=>[lerp(0.012,0.008,s/0.08),lerp(0.013,0.009,s/0.08)],8,4,[130,386,60,30],()=>[[S+'Hand',1]],f=>handColor(f),0,0.003,1));
 }
 // bacaklar (pantolon): [y, yarı genişlik, ön derinlik, x kayması, arka derinlik, z kayması]
 const LEG=[[0.045,0.050,0.056,0,0.050,0.006],[0.10,0.051,0.056,0,0.052,0.006],[0.18,0.048,0.050,0,0.050,0],[0.30,0.051,0.050,0,0.058,-0.004],[0.42,0.055,0.054,0,0.064,-0.006],
  [0.52,0.057,0.062,0,0.056,0.003],[0.62,0.066,0.068,0,0.068,0],[0.75,0.077,0.080,-0.002,0.084,0],[0.85,0.082,0.086,-0.006,0.098,0],[0.93,0.082,0.088,-0.010,0.100,0],[1.04,0.080,0.090,-0.014,0.094,0]];
 for(const [S,sx] of [['Left',1],['Right',-1]]){
  parts.push({name:'leg'+S,nu:16,nv:22,rect:[194,258,124,252],capA:0.0,capB:0.0,
   surf:(u,v)=>{const y=lerp(1.04,0.045,v),r=tab(LEG,y),th=TAU*u,c=Math.cos(th),s=Math.sin(th);
    return {p:[sx*(0.095+r[2]+r[0]*c),y,r[4]+(s>0?r[1]:r[3])*s],u,v,th,c,s,y};},
   skin:f=>{const y=f.y;const wH=sstep(0.86,1.0,y)*(f.s<0?1:0.85),wL=1-sstep(0.46,0.56,y);
    return [['Hips',wH],[S+'UpperLeg',Math.max(0.001,(1-wH)*(1-wL))],[S+'LowerLeg',(1-wH)*wL]];},
   color:f=>legColor(f)});
  // ayakkabı: topuktan buruna halkalar; [z, yarı genişlik, yükseklik]
  const SHOE=[[-0.07,0.022,0.060],[-0.058,0.034,0.080],[-0.03,0.040,0.096],[0.0,0.042,0.100],[0.04,0.044,0.088],[0.09,0.047,0.068],[0.13,0.049,0.056],[0.17,0.045,0.046],[0.20,0.034,0.036],[0.215,0.018,0.026]];
  parts.push({name:'shoe'+S,nu:14,nv:12,rect:[322,258,124,92],capA:0,capB:0,
   surf:(u,v)=>{const z=lerp(-0.07,0.215,v),r=tab(SHOE,z),th=TAU*u,c=Math.cos(th),s=Math.sin(th);
    const x=sx*(0.095+0.010*v+r[0]*se(c,3.2)),y=r[1]*0.5+r[1]*0.5*se(s,s<0?5:2.6);return {p:[x,y,z],u,v,z,y,c,s,ht:r[1]};},
   skin:f=>{const w=sstep(0.085,0.15,f.z);return [[S+'Foot',1-w],[S+'Toes',w]];},
   color:f=>shoeColor(f)});
 }

 /* ---------- boyama (her teksel → yüzeydeki 3B nokta → renk) ---------- */
 let A=null;  // geçerli görünüm (renkler)
 const weave=(u,v,fu,fv,amt)=>1+amt*((vnoise(u*fu,v*fv)-0.5)*0.9+(hash(Math.floor(u*fu*4),Math.floor(v*fv*4))-0.5)*0.6);
 function torsoColor(f){
  const [x,y,z]=f.p,ax=Math.abs(x),fr=Math.sin(f.th),front=fr>0.25;let c=A.jacket.slice(),k=weave(f.u,f.v,180,140,0.10);
  c=mul(c,lerp(0.88,1.04,sstep(0.8,1.35,y)));
  const E=0.0025;  // kenar yumuşatma (m)
  if(y>1.535&&!(front&&ax<0.03)){return mul(A.shirt,0.9-0.1*sstep(1.535,1.545,y)*0+(y<1.54?-0.25:0));}     // gömlek yakası (ense/yan)
  const wV=0.066*clamp((y-1.235)/0.30,0,1);
  const lapW=0.040*sstep(1.20,1.33,y)*(1-0.4*sstep(1.44,1.53,y));
  if(front&&y>1.20){
   const inV=sstep(wV+E,wV-E,ax)*sstep(1.225,1.24,y);
   let lap=sstep(wV-E,wV+E,ax)*sstep(wV+lapW+E,wV+lapW-E,ax);
   let lc=mul(c,1.13);lc=mul(lc,1-0.45*Math.exp(-Math.pow((ax-wV)/0.0025,2))-0.35*Math.exp(-Math.pow((ax-wV-lapW)/0.002,2)));
   lc=mul(lc,1-0.4*Math.exp(-Math.pow((y-1.43)/0.002,2))*sstep(wV+0.008,wV+0.016,ax));   // yaka çentiği
   c=mix(c,lc,lap);
   let sh=mul(A.shirt,0.9+0.1*sstep(1.24,1.45,y));
   const op=0.03*clamp((y-1.465)/0.08,0,1);                                    // açık düğme: ten üçgeni
   sh=mix(sh,mul(A.skin,0.9),sstep(op+E,op-E,ax)*sstep(1.465,1.47,y));
   sh=mul(sh,1-0.3*Math.exp(-Math.pow((ax-op)/0.002,2))*sstep(1.465,1.47,y));
   sh=mul(sh,1-0.25*Math.exp(-Math.pow((ax-wV+0.012)/0.004,2))*sstep(1.40,1.48,y)); // gömlek yakası kıvrımı
   c=mix(c,sh,inV);
   if(inV>0.99)return sh;}
  if(front&&y<=1.235&&y>0.93&&ax<0.0022)c=mul(c,0.55);                 // ön kapanma çizgisi
  if(front&&y<=0.93&&ax<(0.93-y)*0.55+0.002){c=ax>(0.93-y)*0.55-0.002?mul(c,0.5):mul(A.pants,0.8);} // alt etek açılımı
  for(const by of [1.20,1.105]){const d=Math.hypot(x-0.004,y-by);if(front&&d<0.0085)c=d>0.0068?[10,10,12]:mul(A.jacket,0.45);}
  if(front&&Math.abs(y-0.962)<0.0028&&ax>0.07&&ax<0.155)c=mul(c,0.5);          // cep kapağı
  if(front&&y<0.962&&y>0.935&&ax>0.07&&ax<0.155)c=mul(c,1.06);
  if(front&&x>0.075&&x<0.135&&Math.abs(y-1.315)<0.004)c=mul(c,y>1.315?0.6:1.15);  // göğüs cebi
  if(Math.abs(fr)<0.04)c=mul(c,0.75);                                        // yan dikiş
  if(z<0&&ax<0.0025&&y<1.48)c=mul(c,0.62);                                    // arka dikiş
  if(y<0.80)c=mul(c,0.7);
  if(ax>0.15&&y>1.24&&y<1.43)c=mul(c,1-0.15*sstep(0.15,0.19,ax)*G2(0,y-1.33,1,0.06));// koltuk altı
  if(y>1.44)c=mul(c,0.95+0.05*Math.sin(f.u*TAU*6));                          // omuz/yaka
  return mul(c,k);}
 function neckColor(f){const [x,y,z]=f.p;let c=A.skin.slice();
  const fr=Math.sin(f.th);if(y<1.565&&!(fr>0.5&&Math.abs(x)<0.03)){c=mul(A.shirt,0.95);if(y>1.555)c=mul(c,0.85);}
  else{if(fr>0.2&&y>1.56)c=mix(c,[70,54,46],A.beard*0.35*sstep(1.56,1.62,y));c=mul(c,0.93);}
  return c;}
 function headColor(f){
  const u=f.u;let c=A.skin.slice();const ax=Math.abs(f.fx),fy=f.fy;
  // saç kökü (kabuk kenarının altı)
  const vh=hairline(u),v=f.v;if(v<vh+0.006)return mul(A.hair,0.9+0.2*vnoise(u*200,v*200));
  c=mix(c,mul(c,0.8),sstep(vh+0.03,vh+0.006,v)*0.7);                       // saç diplerinde gölge
  if(f.wf>0.01){
   // yanaklarda/burunda hafif kızarıklık
   c=mix(c,[c[0]*1.04,c[1]*0.93,c[2]*0.9],0.6*(G2(ax-0.045,fy+0.01,0.02,0.015)+G2(f.fx,fy+0.02,0.012,0.01))*f.wf);
   // sakal (hafif): çene hattı, çene, bıyık; dudaklar hariç
   const lips=G2(f.fx/1.0,fy+0.052,0.021,0.009);
   let bd=0;
   bd=Math.max(bd,sstep(-0.035,-0.06,fy-0.25*Math.max(0,0.05-ax))*0.9);           // çene hattı
   bd=Math.max(bd,sstep(-0.06,-0.075,fy));                                     // çene
   bd=Math.max(bd,G2(f.fx,fy+0.038,0.026,0.0055)*0.9);                          // bıyık
   bd=Math.max(bd,G2(f.fx,fy+0.07,0.012,0.008)*0.8);                            // dudak altı
   bd=Math.max(bd,sstep(0.058,0.07,ax)*sstep(0.01,-0.02,fy)*0.8);               // favori → yanak altı
   bd*=1-sstep(0.35,0.7,lips);
   const st=0.55+0.45*hash(Math.floor(u*900),Math.floor(v*900));
   c=mix(c,mix(A.hair,[85,66,56],0.45),clamp(bd*A.beard*0.55*st,0,0.75));
   // dudak
   const lp=sstep(0.022,0.012,ax/(1-Math.pow((fy+0.052)/0.013,2)*0.0))*sstep(0.0115,0.006,Math.abs(fy+0.052));
   c=mix(c,A.lips,lp*0.85);if(Math.abs(fy+0.0515)<0.0012&&ax<0.021)c=mul(c,0.55);
   // burun altı gölgesi ve burun delikleri
   c=mul(c,1-0.25*G2(f.fx,fy+0.034,0.016,0.004));
   for(const sg of [1,-1])c=mul(c,1-0.6*G2(f.fx-sg*0.0085,fy+0.031,0.004,0.0025));
   // göz çukuru gölgesi
   c=mul(c,1-0.30*f.sock);
   // gözler
   for(const sg of [1,-1]){const ex=f.fx-sg*0.032,ey=fy-0.0165;const e=(ex*ex)/(0.0118*0.0118)+(ey*ey)/(0.0048*0.0048);
    if(e<1){c=[178,168,160];const ir=Math.hypot(ex-sg*0.0005,ey+0.0003);if(ir<0.0047)c=ir<0.0019?[12,9,8]:mul(A.eyes,0.9+0.2*(ir/0.0047));
     if(ey>0.0026)c=mul(c,0.55);}
    if(e>=1&&e<1.45&&ey>0)c=mix(c,[28,20,18],0.85);                          // üst kirpik
    if(e>=1&&e<1.25&&ey<=0)c=mul(c,0.85);
    // kaşlar
    const bx=Math.abs(f.fx)-0.031,byc=0.0335+0.0035*Math.cos(bx/0.024*1.3)-0.002*sstep(0,0.025,bx);
    if(sg*f.fx>0){const bw=0.0030*(1-0.55*sstep(-0.01,0.024,bx)),bm=sstep(bw+0.0012,bw-0.0008,Math.abs(fy-byc))*sstep(0.025,0.02,Math.abs(bx+0.001));
     c=mix(c,A.brow,bm*(0.75+0.2*hash(Math.floor(u*900),Math.floor(v*500))));}}
  }
  if(f.wf<0.6&&f.ny<-0.15)c=mix(c,mix(A.hair,[90,70,60],0.35),A.beard*0.4*sstep(-0.15,-0.5,f.ny)*(1-f.wf)*(f.s>-0.2?1:0)); // çene altı
  return c;}
 function hairColor(f){const n=vnoise(f.u*140,f.v*14),n2=hash(Math.floor(f.u*500),Math.floor(f.v*60));
  let c=mul(A.hair,0.8+0.35*n+0.15*n2);c=mul(c,1+0.25*sstep(0.6,0.2,f.v)*Math.max(0,f.s+0.3));return c;}
 function earColor(f){let c=mul(A.skin,0.9);if(f.lx>0.2&&f.r<0.75)c=mul(c,0.7);return c;}
 function armColor(f){let c=A.jacket.slice(),k=weave(f.u,f.v,90,170,0.10);const T=f.T;
  if(f.s>T-0.028){c=A.shirt.slice();if(f.s<T-0.024)c=mul(c,0.7);return c;}
  if(f.s>T-0.032)c=mul(c,0.6);
  if(f.s<0.07)c=mul(c,0.95);if(Math.abs(f.s-0.07)<0.003)c=mul(c,0.7);          // omuz dikişi
  if(f.s>0.28&&f.s<0.40&&f.sn<0)c=mul(c,1-0.18*Math.pow(Math.sin(f.s*260),8));  // dirsek kırışığı
  if(f.cs<-0.97)c=mul(c,0.78);                                                  // iç dikiş
  return mul(c,k);}
 function handColor(f){let c=A.skin.slice();
  if(f.s!=null&&f.s>0.11&&f.T>0.15){const lz=f.lz;for(const g of [-0.014,0.0,0.014])if(Math.abs(lz-g)<0.0018)c=mul(c,0.75);}
  if(f.s!=null&&f.s<0.012&&f.T>0.15)c=mul(c,0.85);
  return c;}
 function legColor(f){let c=A.pants.slice(),k=weave(f.u,f.v,80,200,0.09);const y=f.y;
  if(f.s>0.85&&Math.abs(f.c)<0.06&&y<0.85&&y>0.1)c=mul(c,1.25);                 // ütü çizgisi
  if(Math.abs(f.c*(f.p[0]>0?1:-1)-1)<0.002)c=mul(c,0.75);                       // yan dikiş
  if(y>0.45&&y<0.58)c=mul(c,1-0.12*Math.pow(Math.abs(Math.sin(y*180+f.u*5)),6)*(f.s<0?1.5:0.6)); // diz kırışığı
  if(y<0.16)c=mul(c,1-0.10*Math.pow(Math.abs(Math.sin(y*120+f.u*9)),4));          // paça kırışığı
  if(y<0.07)c=mul(c,0.75);
  c=mul(c,lerp(0.9,1.0,sstep(0.1,0.9,y)));
  return mul(c,k);}
 function shoeColor(f){let c=A.shoes.slice();const y=f.y;
  if(y<0.016)return mul(A.sole,y<0.004?0.8:1);
  if(y<0.02)c=mul(c,0.5);
  c=mul(c,0.85+0.35*sstep(0.02,0.06,y)*Math.max(0,f.s));                         // üstte parlaklık
  if(f.s>0.85&&f.z>0.0&&f.z<0.10&&Math.sin(f.z*180)>0.6)c=mul(c,0.55);            // bağcık
  if(f.s>0.7&&Math.abs(f.z-0.105)<0.002)c=mul(c,0.6);
  return c;}

 /* ---------- geometri (bir kez) ve doku (görünüm başına) önbelleği ---------- */
 let GEO=null;const TEX={};
 function buildGeometry(){
  const B=new Builder();for(const d of parts)B.part(d);
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(B.P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(B.N,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(B.UV,2));
  g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(B.SI,4));g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(B.SW,4));
  g.setIndex(B.I);g.computeBoundingBox();g.computeBoundingSphere();g.boundingSphere.radius+=0.6;
  return g;}
 function buildTexture(ap){
  const cv=document.createElement('canvas');cv.width=cv.height=S_ATLAS;const cx=cv.getContext('2d');
  const id=cx.createImageData(S_ATLAS,S_ATLAS),D=id.data;
  A={};for(const k in ap)A[k]=typeof ap[k]==='string'?hex(ap[k]):ap[k];
  for(const d of parts){const [x0,y0,w,h]=d.rect;
   for(let py=y0-2;py<y0+h+2;py++)for(let px=x0-2;px<x0+w+2;px++){if(px<0||py<0||px>=S_ATLAS||py>=S_ATLAS)continue;
    const u=clamp((px+0.5-x0)/w,0,1),v=clamp((py+0.5-y0)/h,0,1);const c=d.color(d.surf(u,v));const o=(py*S_ATLAS+px)*4;
    D[o]=clamp(c[0],0,255);D[o+1]=clamp(c[1],0,255);D[o+2]=clamp(c[2],0,255);D[o+3]=255;}}
  cx.putImageData(id,0,0);
  const t=new THREE.CanvasTexture(cv);t.encoding=THREE.sRGBEncoding;t.anisotropy=4;return t;}

 /* ---------- karakter örneği ---------- */
 const _v=new THREE.Vector3(),_q=new THREE.Quaternion(),_q2=new THREE.Quaternion(),_m=new THREE.Matrix4(),_e=new THREE.Euler();
 const _X=new THREE.Vector3(),_Y=new THREE.Vector3(),_Z=new THREE.Vector3(),_u=new THREE.Vector3(),_w=new THREE.Vector3(),_pole=new THREE.Vector3(),_hip=new THREE.Vector3(),_tgt=new THREE.Vector3();
 const AX=new THREE.Vector3(1,0,0);
 function smin(a,b,k){const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*0.25;}

 function create(opts){
  const ap=Object.assign({},CHARACTER_PRESETS.kenan,opts||{});
  if(!GEO)GEO=buildGeometry();
  const key=JSON.stringify(ap,['skin','hair','beard','brow','jacket','shirt','pants','shoes','sole','lips','eyes']);
  if(!TEX[key])TEX[key]=buildTexture(ap);
  const mat=new THREE.MeshStandardMaterial({map:TEX[key],roughness:0.8,metalness:0,skinning:true});
  const mesh=new THREE.SkinnedMesh(GEO,mat);mesh.castShadow=true;mesh.receiveShadow=true;
  mesh.userData.noAO=true;   // AO derinlik geçişi skinning'siz override malzeme kullanıyor → bind pozunda çizilirdi
  const bones={},list=[];
  for(const [n,p,pos] of BONE_DEF){const b=new THREE.Bone();b.name=n;const pp=p?BIND[p]:[0,0,0];b.position.set(pos[0]-pp[0],pos[1]-pp[1],pos[2]-pp[2]);
   bones[n]=b;list.push(b);if(p)bones[p].add(b);}
  mesh.add(bones.Hips);
  const inner=new THREE.Group(),root=new THREE.Group();inner.add(mesh);root.add(inner);
  const sc=(ap.height||1.8)/1.8;inner.scale.setScalar(sc);
  mesh.updateMatrixWorld(true);mesh.bind(new THREE.Skeleton(list));
  root.name='character';

  const ground0=ap.ground||(typeof hAt==='function'?((x,z)=>hAt(x,-z)):null);let ground=ground0;   // setGround: ara sahne (merdiven vb.) geçici zemin verebilir
  const st={ph:0,sm:0,t:Math.random()*50,acc:0,frame:0,look:0,lookT:0,lookTarget:0,hipX:0};
  const foot=[{},{}];

  function groundAt(lx,lz){ // yerel (mesh) koordinat → dünya zemini yüksekliği
   _v.set(lx*sc,0,lz*sc).applyMatrix4(root.matrixWorld);return ground(_v.x,_v.z);}

  function update(dt,speed,running,camPos){
   dt=Math.min(Math.max(dt||0,0),0.1);st.t+=dt;
   // LOD: uzaktakiler daha seyrek güncellenir, gölge kapanır
   let every=1,dist=0;
   if(camPos){root.getWorldPosition(_v);dist=_v.distanceTo(camPos);every=dist>90?8:dist>55?4:dist>28?2:1;mesh.castShadow=dist<26;}
   st.acc+=dt;st.dist=(st.dist||0)+(speed||0)*dt;
   if(st.distAcc!=null){st.distOverride=(st.distOverride||0)+st.distAcc;st.distAcc=null;}
   if(++st.frame%every!==0)return;
   const DT=st.acc,DIST=st.dist;st.acc=0;st.dist=0;
   pose(DT,st.distOverride!=null?st.distOverride:DIST,!!running,every===1&&dist<40,speed);st.distOverride=null;}

  function pose(dt,dist,running,fine,speedHint){
   root.updateWorldMatrix(true,false);
   // yürüyüş tipi hıza göre seçilir; adım fazı ise gerçek yer değiştirmeyle ilerler (kayma olmaz)
   const s=(speedHint!=null?speedHint:(dt>0?dist/dt:0))/sc;
   st.sm+=(s-st.sm)*Math.min(1,dt*6);const sm=Math.max(0,st.sm);
   const wM=sstep(0.06,0.7,sm),wR=sstep(2.3,3.9,sm+(running?0.4:0));
   // yürüyüş/koşu parametreleri (gerçek insan verisine yakın: 1.4 m/s'de ~1.45 m adım çifti, ~0.97 Hz)
   const Lw=clamp(0.75+0.5*sm,0.9,1.9),Lr=clamp(1.2+0.34*sm,2.0,4.6),L=lerp(Lw,Lr,wR);
   const D=lerp(0.62,clamp(0.37-0.013*sm,0.24,0.34),wR);
   const H=lerp(0.06+0.02*Math.min(sm,2),clamp(0.10+0.022*sm,0.16,0.32),wR);
   const zc=lerp(0.03,-0.09,wR),footX=lerp(0.092,0.072,wR);
   st.ph=(st.ph+dist/sc/L)%1;const ph=st.ph;
   // zemin (yerde: kökün altındaki yükseklik; oyunun eklediği sallanmayı iptal eder)
   let g0=0;
   if(ground){root.getWorldPosition(_v);g0=ground(_v.x,_v.z);inner.position.y=g0-_v.y;}
   const Ls=L*D*wM;
   const tg=[];
   for(let side=0;side<2;side++){
    const sx=side?-1:1,psi=(ph+side*0.5)%1,F=foot[side];
    let z,lift=0,pitch,gr;
    if(psi<D){const k=psi/D;z=zc+Ls*(0.5-k);gr=1;
     pitch=lerp(k<0.13?lerp(0.28,0,k/0.13):0,k<0.2?lerp(0.06,0,k/0.2):0,wR)-lerp(0.6,0.85,wR)*sstep(lerp(0.55,0.35,wR),1,k);}
    else{const k=(psi-D)/(1-D),e=k*k*(3-2*k);z=zc+Ls*(-0.5+lerp(e,Math.pow(e,1.25),wR));
     const lk=wR>0.5?Math.pow(Math.sin(PI*Math.pow(k,0.75)),1.2):Math.sin(PI*k);lift=H*lk;gr=1-sstep(0,0.25,k)+sstep(0.85,1,k);
     const p0=-lerp(0.6,0.85,wR),p1=lerp(0.28,0.06,wR),pm=lerp(-0.05,-0.55,wR);pitch=p0*(1-k)*(1-k)+pm*2*k*(1-k)+p1*k*k;}
    // durma pozu: sol ayak biraz önde, ayaklar hafif açık
    const idZ=side?-0.035:0.055,idX=0.118;
    z=lerp(idZ,z,wM);const fx=sx*lerp(idX,footX,wM);lift*=wM;pitch*=wM;
    // arazi: ayak altındaki yükseklik + eğim
    let gy=0,slope=0;
    if(ground&&fine){gy=(groundAt(fx,z+0.03)-g0)/sc;const a=groundAt(fx,z+0.15),b=groundAt(fx,z-0.09);slope=Math.atan2((a-b)/sc,0.24);}
    else if(ground){gy=0;}
    F.gy=gy;
    // düz ayakta bilek; sonra topuk (pitch>0) ya da tabanın ön kısmı (pitch<0) etrafında döndür
    const pv=pitch>0?HEEL:BALL,cs=Math.cos(-pitch),sn=Math.sin(-pitch);
    const oy=-pv[0],oz=-pv[1];   // pivottan bileğe
    const ay=gy+ANKLE_H+pv[0]+(oy*cs-oz*sn)+lift,az=z+pv[1]+(oy*sn+oz*cs);
    tg.push([fx,ay,az]);F.pitch=pitch+slope*gr;F.gr=gr;F.lift=lift;
   }
   // kalça yüksekliği: taban − çömelme + salınım; her iki ayağa uzanabilecek kadar alçal (yumuşak min)
   const bobW=0.012*Math.cos(TAU*2*(ph-D*0.5))*wM*(1-wR),bobR=-0.028*Math.cos(TAU*2*(ph-D*0.5))*wR;
   let hipJ=0.935-lerp(0.012,0.03+0.003*Math.min(sm,9),wR)*wM+bobW+bobR+Math.min(foot[0].gy,foot[1].gy,0)*0.9;
   const idleW=1-wM;
   const sway=idleW*(0.018+0.012*Math.sin(st.t*0.37)),latW=0.022*Math.cos(TAU*(ph-D*0.5))*wM*(1-wR*0.6);
   st.hipX=sway*0.9+latW;
   const LM=(L_THIGH+L_SHIN)*0.995;
   for(let side=0;side<2;side++){const t=tg[side],sx=side?-1:1;const dx=t[0]-(st.hipX+sx*0.095),dz=t[2];
    const mh=t[1]+Math.sqrt(Math.max(0.01,LM*LM-dx*dx-dz*dz));hipJ=smin(hipJ,mh,0.04);}
   // ---- kalça / omurga ----
   const B=bones,breath=Math.sin(st.t*TAU*lerp(0.24,0.5,wM*wR));
   const yaw=-lerp(0.10,0.16,wR)*Math.cos(TAU*ph)*wM;
   const roll=(0.045*(1-wR)+0.02*wR)*Math.cos(TAU*(ph-D*0.5))*wM-idleW*0.035*(0.6+0.4*Math.sin(st.t*0.37));
   const lean=lerp(0.03,0.15+0.014*Math.min(sm,9),wR)*wM;
   B.Hips.position.set(st.hipX,hipJ+0.065,0);
   _e.set(lean*0.35,yaw,roll,'YXZ');B.Hips.quaternion.setFromEuler(_e);
   _e.set(lean*0.35+0.008*breath*idleW,-yaw*0.6,-roll*0.6,'YXZ');B.Spine.quaternion.setFromEuler(_e);
   _e.set(lean*0.3+0.012*breath,-yaw*0.9,-roll*0.5+idleW*0.015,'YXZ');B.Chest.quaternion.setFromEuler(_e);
   // baş: dengede, durunca ara sıra etrafa bakar
   if(st.t>st.lookT){st.lookT=st.t+2.5+Math.random()*4;st.lookTarget=(Math.random()-0.5)*0.7*(Math.random()<0.6?1:0);}
   st.look+=(st.lookTarget*idleW-st.look)*Math.min(1,dt*1.8);
   _e.set(-lean*0.5+0.02,st.look*0.4-yaw*0.3,-roll*0.2,'YXZ');B.Neck.quaternion.setFromEuler(_e);
   _e.set(-lean*0.45+0.03-0.006*breath,st.look*0.6-yaw*0.2,-roll*0.3,'YXZ');B.Head.quaternion.setFromEuler(_e);
   // ---- kollar ----
   const armAmp=lerp(0.18+0.12*Math.min(sm,2.2),0.5+0.02*Math.min(sm,9),wR)*wM;
   for(let side=0;side<2;side++){const sx=side?-1:1,S=side?'Right':'Left';
    const legF=Math.cos(TAU*(ph+side*0.5-0.03));const fw=-legF*armAmp+lerp(0,0.12,wR)*wM;
    _e.set(0,0,sx*(0.02+0.006*breath*idleW),'XYZ');B[S+'Shoulder'].quaternion.setFromEuler(_e);
    _e.set(-fw-0.04*idleW+0.02*idleW*Math.sin(st.t*0.6+side),sx*lerp(0,-0.08,wR)*wM,sx*lerp(0.04,0.14,wR),'XYZ');B[S+'UpperArm'].quaternion.setFromEuler(_e);
    const el=lerp(0.2+0.25*Math.max(0,fw)+0.05*wM,1.05+0.35*Math.max(0,fw)-0.1*Math.max(0,-fw),wR*wM);
    _e.set(-el,0,0,'XYZ');B[S+'LowerArm'].quaternion.setFromEuler(_e);
    _e.set(-0.06-0.1*wR*wM,sx*-0.12,-sx*(0.08+0.3*wR*wM),'XYZ');B[S+'Hand'].quaternion.setFromEuler(_e);}
   // ---- bacaklar: 2 kemik IK, diz öne bakar ----
   B.Hips.updateMatrix();
   for(let side=0;side<2;side++){const sx=side?-1:1,S=side?'Right':'Left',F=foot[side],t=tg[side];
    const UL=B[S+'UpperLeg'],LL=B[S+'LowerLeg'],FT=B[S+'Foot'],TO=B[S+'Toes'];
    _hip.copy(UL.position).applyMatrix4(B.Hips.matrix);_tgt.set(t[0],t[1],t[2]);
    _u.subVectors(_tgt,_hip);let d=_u.length();d=clamp(d,0.12,(L_THIGH+L_SHIN)*0.9995);_u.normalize();
    _pole.set(sx*0.12,0,1).applyQuaternion(B.Hips.quaternion);_pole.y=0;_pole.normalize();
    _w.copy(_pole).addScaledVector(_u,-_pole.dot(_u)).normalize();
    const al=Math.acos(clamp((L_THIGH*L_THIGH+d*d-L_SHIN*L_SHIN)/(2*L_THIGH*d),-1,1));
    const be=PI-Math.acos(clamp((L_THIGH*L_THIGH+L_SHIN*L_SHIN-d*d)/(2*L_THIGH*L_SHIN),-1,1));
    _Y.copy(_u).multiplyScalar(-Math.cos(al)).addScaledVector(_w,-Math.sin(al));   // Y = −(uyluk yönü)
    _Z.copy(_w).addScaledVector(_Y,-_w.dot(_Y)).normalize();_X.crossVectors(_Y,_Z).normalize();
    _m.makeBasis(_X,_Y,_Z);_q.setFromRotationMatrix(_m);                              // uyluk (kök uzayı)
    UL.quaternion.copy(B.Hips.quaternion).invert().multiply(_q);
    LL.quaternion.setFromAxisAngle(AX,be);
    _q.multiply(LL.quaternion);                                                       // baldır (kök uzayı)
    _q2.setFromAxisAngle(AX,-F.pitch);FT.quaternion.copy(_q).invert().multiply(_q2);
    const toe=F.pitch<0?Math.max(F.pitch,-0.75)*F.gr*(1-clamp(F.lift/0.08,0,1)):0;
    TO.quaternion.setFromAxisAngle(AX,toe);}
  }

  // Oyun döngüsü update çağırmıyorsa: render öncesi kendini günceller (kare başına bir kez),
  // hızı objenin gerçek yer değiştirmesinden ölçer → adım hızı hareket hızıyla birebir.
  function autoUpdate(scene,getState){
   let tick=true,lastT=performance.now(),lastP=null;
   (function raf(){tick=true;requestAnimationFrame(raf);})();
   const prev=scene.onBeforeRender;
   scene.onBeforeRender=function(r,s,cam){
    if(prev)prev.apply(this,arguments);
    if(!tick||!(cam&&cam.isPerspectiveCamera))return;tick=false;   // gölge yardımcı kameraları (ortografik) sayılmaz
    const now=performance.now(),dt=Math.min(0.1,(now-lastT)/1000);lastT=now;
    root.updateWorldMatrix(true,false);root.getWorldPosition(_v);
    let d=0;if(lastP){d=Math.hypot(_v.x-lastP.x,_v.z-lastP.z);if(d>3)d=0;}else lastP=new THREE.Vector3();lastP.copy(_v);
    const stt=getState?getState():{};
    st.distAcc=d;   // faz: ölçülen gerçek yer değiştirme
    update(dt,stt.speed!=null?stt.speed:(dt>0?d/dt:0),stt.running,cam&&cam.isCamera?cam.position:null);
    mesh.updateMatrixWorld(true);};
  }
  return {object3D:root,mesh,bones,skeleton:mesh.skeleton,update,autoUpdate,appearance:ap,setGround:f=>{ground=f||ground0;}};
 }
 create.presets=CHARACTER_PRESETS;
 return create;
})();
