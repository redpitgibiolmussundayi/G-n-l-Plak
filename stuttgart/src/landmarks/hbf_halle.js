// Stuttgart Open World — Große Schalterhalle (iç mekân) + Klett-Passage merdiveni + Fernwanderweg/üst peron yürüme (oynanis ajanı)
// Klasik <script>; hbf_untergrund.js'ten SONRA yüklenir. Salonu HBF_UG.build() kurar (build(api)).
/* =====================================================================================================
 KAYNAK: docs/hbf-foto-referans.md §2 (foto 641, 642, 648; yalnız model için, doku olarak kullanılmadı).
 - Fotoğraftan: kırmızımsı tuğla/taş duvar, arka duvarda dev kemer (üstte dikey çubuklu cam, altta aslan/geyik kabartması, yazıt, konsolda figür,
   koyu+turuncu saat, altında üç geçiş), ön duvarda dev kemerli cam, asılı çizgi lambalar, iskele, çit perdeleri. 2026: eski Querbahnsteig merdiveni YOK.
 - Cephe ölçüleri hbf.js ile aynı: kemer R=6, yay ZB+16,5, alt ZB+4,9, kapı grupları UC±5,6 (4,5 m), kapı üstü ZB+3,75.
 - ANNAHME: salon ölçüleri (23,3 × 40 × 23 m), zemin kotu, merdiven + 2 Rolltreppe'nin yeri/eni, Klett-Passage bağlantı holü, geçişlerin zemin katta olması,
   yan dükkânlar, iskele köşesi, yazılar (nötr), figür (nötr). Mittelabgang modellenmedi (kapalı, docs/hbf-recherche.md). Logo/reklam yok.
 ÇERÇEVE: G = (a, b) · a = HBF w (dışa, meydana doğru), b = HBF u. Ön duvar a=10,2; arka duvar a=−29,8.
 OYNANIŞ: kat/zemin/engel = UBAHN_STATION bölgeleri (register). Kapı eşiği (hbf.js footprint'i içinden geçiş) = HBF_HALLE.floorH/blocked (collision.js kancası).
===================================================================================================== */
const HBF_HALLE=(function(){
 'use strict';
 const UC=19.65,U0=8.0,U1=31.3,AF=10.2,AB=-29.8,ZB=-3.65,ZF=-2.85,ZC=ZF+23;
 const HA=-4.5,HB=3.3,HU0=15.9,HU1=23.4;                 // merdiven boşluğu (a: üst→alt, b)
 const DOORS=[UC-5.6,UC,UC+5.6],DOOR_HW=2.25,DOOR_H=ZB+3.75-ZF;
 const A_OUT=12.8,A_IN=9.6;                              // kapı eşiği (footprint w ≤ 11,6 içinden)
 const S={ready:false,tris:0,meshes:0,ZF,build,floorH,blocked,passageGap:[-60.7,-52.0]};
 const toL=(x,y)=>{if(typeof hbfToLocal!=='function')return null;const l=hbfToLocal(x,y);return {a:l[1],b:l[0]};};
 const inDoor=(x,y,z)=>{if(!S.ready||z==null||Math.abs(z-ZF)>1.2)return null;const p=toL(x,y);if(!p||p.a<A_IN||p.a>A_OUT)return null;
  return DOORS.some(d=>Math.abs(p.b-d)<DOOR_HW-0.3)?p:null;};
 function blocked(x,y,z){return inDoor(x,y,z)?false:null;}
 function floorH(x,y,z){const p=inDoor(x,y,z);if(!p)return null;const t=Math.max(0,Math.min(1,(p.a-10.6)/(A_OUT-10.6)));return ZF+(hAt(x,y)-ZF)*t;}

 /* ---------- dokular (canvas) ---------- */
 let seed=41;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
 const ctex=(w,h,fn,rep)=>{const cv=document.createElement('canvas');cv.width=w;cv.height=h;fn(cv.getContext('2d'),w,h);const t=new THREE.CanvasTexture(cv);t.encoding=THREE.sRGBEncoding;t.anisotropy=8;if(rep)t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;};
 const txM=(t)=>new THREE.MeshBasicMaterial({map:t,vertexColors:true,fog:false,toneMapped:false});
 function textures(){
  // taş/tuğla: 4,8 m kare, sıra 0,3 m
  const brick=ctex(512,512,(x,w,h)=>{x.fillStyle='#513a29';x.fillRect(0,0,w,h);const rh=32,cols=['#6e4732','#754c35','#7b5138','#815639','#885d40','#73492f','#7e543a'];
   for(let r=0;r<16;r++){const off=rnd()*80;let px=0;while(px<w){const bw=Math.min(w-px,50+rnd()*44);x.fillStyle=cols[(rnd()*cols.length)|0];for(const o of [0,-w])x.fillRect(px+off+o+1,r*rh+1,bw-2,rh-2);px+=bw;}}
   for(let i=0;i<5000;i++){x.fillStyle=rnd()<0.5?'rgba(40,20,10,0.16)':'rgba(255,220,180,0.09)';x.fillRect(rnd()*w,rnd()*h,2+rnd()*3,2);}},true);
  // açık plaka zemin: 3,6 m kare, 0,9 × 0,6 m
  const floor=ctex(512,512,(x,w,h)=>{const pw=128,ph=w/6;for(let r=0;r<6;r++)for(let k=-1;k<4;k++){const X=k*pw+(r&1)*pw/2,v=166+((rnd()*16)|0);x.fillStyle=`rgb(${v},${v-4},${v-13})`;x.fillRect(X,r*ph,pw,ph+1);x.fillStyle='rgba(70,62,52,0.55)';x.fillRect(X,r*ph,pw,2);x.fillRect(X,r*ph,2,ph);}
   for(let i=0;i<9000;i++){x.fillStyle=rnd()<0.5?'rgba(60,55,48,0.22)':'rgba(255,255,255,0.3)';x.fillRect(rnd()*w,rnd()*h,1.6,1.6);}},true);
  return {brick:txM(brick),floor:txM(floor)};}
 /* yazı/işaret atlası 1024² */
 function makeAtlas(){
  const AT={},cv=document.createElement('canvas');cv.width=cv.height=1024;const g=cv.getContext('2d');
  const reg=(k,X,Y,w,h,fn)=>{g.save();g.translate(X,Y);g.beginPath();g.rect(0,0,w,h);g.clip();fn(g,w,h);g.restore();AT[k]=[(X+0.5)/1024,1-(Y+h-0.5)/1024,(X+w-0.5)/1024,1-(Y+0.5)/1024];};
  const T=(t,px,py,sz,col,mw,font)=>{g.fillStyle=col;g.font=font||('bold '+sz+'px Arial, sans-serif');g.textAlign='center';g.textBaseline='middle';g.fillText(t,px,py,mw);};
  reg('clock',0,0,256,256,(x)=>{const d=(r,c)=>{x.fillStyle=c;x.beginPath();x.arc(128,128,r,0,6.29);x.fill();};d(127,'#b08a3c');d(120,'#17171a');d(78,'#c1461f');
   const ray=(a,r0,r1,lw,c)=>{x.strokeStyle=c;x.lineWidth=lw;x.beginPath();x.moveTo(128+Math.sin(a)*r0,128-Math.cos(a)*r0);x.lineTo(128+Math.sin(a)*r1,128-Math.cos(a)*r1);x.stroke();};
   for(let i=0;i<12;i++)ray(i/12*6.283,86,112,i%3?7:12,'#e8c45c');ray(-1.0,-12,62,11,'#f0cf6a');ray(1.05,-16,100,7,'#f0cf6a');d(9,'#f0cf6a');});
  // yazıt (642'de okunan tarihi yazıt)
  const ins=(a,b)=>(x,w,h)=>{for(const [t,y] of [[a,h*0.28],[b,h*0.72]]){T(t,w/2+2,y+2,0,'#d3ac80',w-8,'bold 40px Georgia, serif');T(t,w/2,y,0,'#2f1f13',w-8,'bold 40px Georgia, serif');}};
  reg('in1',256,0,384,128,ins('UNTER·KÖNIG','WILHELM·II'));reg('in2',640,0,384,128,ins('WÄHREND','DES·KRIEGES'));
  reg('in3',256,128,384,128,ins('ERBAUT·IN','1914 –'));reg('in4',640,128,384,128,ins('DEN·JAHREN','· 1917 ·'));
  // yatan hayvan kabartmaları (sade siluet)
  const beast=(stag)=>(x,w,h)=>{const P=(c,dx,dy)=>{x.save();x.translate(dx,dy);x.fillStyle=c;
    x.beginPath();x.ellipse(118,118,86,36,0,0,6.29);x.fill();x.beginPath();x.ellipse(62,126,42,30,0,0,6.29);x.fill();
    x.beginPath();x.moveTo(150,110);x.lineTo(168,56);x.lineTo(206,56);x.lineTo(204,130);x.fill();
    x.beginPath();x.arc(188,56,stag?20:34,0,6.29);x.fill();x.fillRect(150,136,92,17);x.fillRect(30,142,70,12);
    if(stag){x.strokeStyle=c;x.lineWidth=7;for(const s of [-1,1]){x.beginPath();x.moveTo(188,42);x.lineTo(188+s*34,10);x.moveTo(188+s*17,26);x.lineTo(188+s*14,4);x.moveTo(188+s*28,16);x.lineTo(188+s*46,22);x.stroke();}}
    x.restore();};P('#2e1f14',5,6);P('#a07a55',0,0);x.fillStyle='#2e1f14';x.beginPath();x.arc(183,52,3,0,6.29);x.arc(196,52,3,0,6.29);x.fill();x.fillStyle='#b08b64';x.fillRect(12,158,232,14);x.fillStyle='#4a3322';x.fillRect(12,172,232,7);};
  reg('lion',0,256,256,192,beast(false));reg('stag',256,256,256,192,beast(true));
  const banner=(bg,fg,l1,l2,sign)=>(x,w,h)=>{x.fillStyle=bg;x.fillRect(0,0,w,h);if(sign){x.fillStyle='#d42b22';x.beginPath();x.arc(58,h/2,40,0,6.29);x.fill();x.fillStyle='#fff';x.fillRect(32,h/2-8,52,16);}
   const cx=sign?(w+100)/2:w/2,mw=w-(sign?120:24);T(l1,cx,h*0.36,36,fg,mw);T(l2,cx,h*0.72,26,fg,mw);};
  reg('bNo',512,256,512,128,banner('#f4f4f0','#1b1b1d','Kein Durchgang','Zugang gesperrt · Bauarbeiten',true));
  reg('bTr',512,384,512,128,banner('#3c8c45','#fff','Zu den Zügen bitte die Halle verlassen','Please exit the hall to get to the trains'));
  reg('bBau',0,448,512,128,banner('#f4f4f0','#1b1b1d','Baustelle','Bitte Abstand halten'));
  const plate=(t,bg)=>(x,w,h)=>{x.fillStyle=bg||'#14286e';x.fillRect(0,0,w,h);T(t,w/2,h/2+2,34,'#fff',w-16);};
  reg('sDown',0,576,512,64,plate('↓  Klett-Passage · U · S-Bahn'));reg('sOut',512,576,512,64,plate('Ausgang Arnulf-Klett-Platz'));
  reg('s101',0,640,512,64,plate('↓  S-Bahn  Gleis 101 / 102'));reg('sFern',512,640,512,64,plate('Zu den Gleisen 1–16  →'));
  reg('shop1',0,704,256,64,plate('Bäckerei','#3a241c'));reg('shop2',256,704,256,64,plate('Kiosk','#1f5a3a'));reg('shop3',512,704,256,64,plate('Café','#7a2c22'));reg('shop4',768,704,256,64,plate('Blumen','#35507a'));
  reg('mesh',0,768,256,192,(x,w,h)=>{x.strokeStyle='#8b9096';x.lineWidth=4;for(let i=0;i<=w;i+=21){x.beginPath();x.moveTo(i,0);x.lineTo(i,h);x.stroke();}for(const y of [2,40,h-44,h-3]){x.beginPath();x.moveTo(0,y);x.lineTo(w,y);x.stroke();}});
  const t=new THREE.CanvasTexture(cv);t.encoding=THREE.sRGBEncoding;t.anisotropy=8;
  return {AT,mat:new THREE.MeshBasicMaterial({map:t,toneMapped:false,fog:false,side:THREE.DoubleSide,alphaTest:0.35,color:0xd8d0c4})};}

 /* ---------- kuruluş ---------- */
 function build(api){
  if(S.ready)return;const t0=performance.now();
  const {K,zA}=api,{lin,mul,Fr}=K,zAC=zA+3.6;
  const G=Fr(HBF_FRAME.ox,HBF_FRAME.oy,Math.atan2(HBF_FRAME.uy,HBF_FRAME.ux)*180/Math.PI-90);   // a = w, b = u
  const TX=textures(),A=makeAtlas(),B=api.newBld();B.AT=A.AT;B.texMat=A.mat;B.amb=0.6;B.cap=1.22;B.gain=0.9;B.fall=0.11;
  const C={w:lin(0xeee4da),wD:lin(0xc4b7aa),wL:lin(0xece0d2),stone:lin(0x8a6a4e),stoneD:lin(0x5c432f),stoneL:lin(0xa98a68),fig:lin(0x6a5443),dark:lin(0x17120e),frame:lin(0x34302c),
   steel:lin(0xb4b9be),steelD:lin(0x70757a),white:lin(0xd9d6ce),ceil:lin(0x4a3b2e),rub:lin(0x161616),step:lin(0x9a958c),stepD:lin(0x6f6b64),lamp:[3.1,3.0,2.75],glassW:lin(0xd4dee0)};
  const BR={tex:TX.brick,uv:[4.8,4.8]},FL={tex:TX.floor,uv:[3.6,3.6]};
  const q=(a,b,c,d,col,n,o)=>B.q(G,a,b,c,d,col,n,o);
  const box=(a0,a1,b0,b1,z0,z1,col,o)=>B.box(G,a0,a1,b0,b1,z0,z1,col,o);
  const ob=(a0,a1,b0,b1,z0,z1)=>B.ob(G,a0,a1,b0,b1,z0,z1);
  const wa=(a,n,b0,b1,z0,z1,col,o)=>{if(b1-b0>0.01&&z1-z0>0.01)q([a,b0,z0],[a,b1,z0],[a,b1,z1],[a,b0,z1],col,[n,0,0],{cam:1,sub:2.4,...o});};   // sabit a
  const wb=(b,n,a0,a1,z0,z1,col,o)=>{if(a1-a0>0.01&&z1-z0>0.01)q([a0,b,z0],[a1,b,z0],[a1,b,z1],[a0,b,z1],col,[0,n,0],{cam:1,sub:2.4,...o});};   // sabit b
  const bar=(a,p,r,t,col,n)=>{const db=r[0]-p[0],dz=r[1]-p[1],l=Math.hypot(db,dz)||1,ox=-dz/l*t/2,oz=db/l*t/2;
   q([a,p[0]-ox,p[1]-oz],[a,r[0]-ox,r[1]-oz],[a,r[0]+ox,r[1]+oz],[a,p[0]+ox,p[1]+oz],col,[n||1,0,0],{sub:0});};
  const sg=(a,b,z,w,h,key,nu,nv)=>B.sign(G,a,b,z,nu==null?1:nu,nv||0,w,h,key,false);
  for(const b of [11.5,19.65,28])for(let a=-26;a<=6;a+=8)B.light(G,a,b,ZF+7.5,0.62);
  for(const b of [12,27])for(const a of [-24,-8,6])B.light(G,a,b,ZF+14.5,0.38);
  for(let b=11;b<=29;b+=6){B.light(G,AB+3,b,ZF+4,0.5);B.light(G,AB+4,b,ZF+11,0.35);}

  /* --- zemin + tavan --- */
  for(const r of K.rectMinus([AB,AF+0.2,U0,U1],[[HA,HB,HU0,HU1]]))q([r[0],r[2],ZF],[r[1],r[2],ZF],[r[1],r[3],ZF],[r[0],r[3],ZF],C.w,[0,0,1],{sub:2.2,...FL});
  q([AB,U0,ZC],[AF,U0,ZC],[AF,U1,ZC],[AB,U1,ZC],C.ceil,[0,0,-1],{cam:1,sub:4});
  for(let a=AB+5;a<AF-2;a+=7)box(a-0.3,a+0.3,U0,U1,ZC-0.7,ZC,mul(C.ceil,0.7),{sub:4,skip:'twe'});

  const R=6,N=24,arcB=(i)=>UC-R*Math.cos(Math.PI*i/N),arcZ=(zs,b)=>zs+Math.sqrt(Math.max(0,R*R-(b-UC)*(b-UC)));
  // kemer üstü dolgu + söve altı + kama taşları (a: duvar, n: yüz yönü)
  const archTop=(a,n,zs,depth,proud)=>{for(let i=0;i<N;i++){const t0=Math.PI-Math.PI*i/N,t1=Math.PI-Math.PI*(i+1)/N,b0=arcB(i),b1=arcB(i+1),z0=zs+Math.sin(t0)*R,z1=zs+Math.sin(t1)*R;
    q([a,b0,z0],[a,b1,z1],[a,b1,ZC],[a,b0,ZC],C.w,[n,0,0],{cam:1,sub:3,...BR});
    if(depth)q([a,b0,z0],[a-n*depth,b0,z0],[a-n*depth,b1,z1],[a,b1,z1],C.stoneD,[0,-Math.cos((t0+t1)/2),-Math.sin((t0+t1)/2)],{sub:0});
    const P=(t,rr)=>[a+n*proud,UC+Math.cos(t)*rr,zs+Math.sin(t)*rr];
    q(P(t0,R),P(t1,R),P(t1,R+1.1),P(t0,R+1.1),i&1?C.stone:C.stoneL,[n,0,0],{sub:0});}};

  /* --- ARKA DUVAR (641/642) --- */
  const SP=ZF+10.8,GZ=ZF+10.4,AR=AB-0.6,PH=3.2;
  wa(AB,1,U0,UC-R,ZF,ZC,C.w,BR);wa(AB,1,UC+R,U1,ZF,ZC,C.w,BR);archTop(AB,1,SP,0.6,0.14);
  for(const [b,s] of [[UC-R,1],[UC+R,-1]])wb(b,s,AR,AB,ZF,SP,C.stoneD);
  const PASS=[UC-3.5,UC,UC+3.5],PW=1.3;
  {let x=UC-R;for(const c of PASS){wa(AR,1,x,c-PW,ZF,ZF+PH,C.wD,BR);x=c+PW;
     wa(AR-2.2,1,c-PW,c+PW,ZF,ZF+PH,[1.25,1.12,0.9],{em:1});                                   // arkada aydınlık koridor
     for(const [b,s] of [[c-PW,1],[c+PW,-1]])wb(b,s,AR-2.2,AR,ZF,ZF+PH,C.wD,{sub:0});
     q([AR-2.2,c-PW,ZF+PH],[AR,c-PW,ZF+PH],[AR,c+PW,ZF+PH],[AR-2.2,c+PW,ZF+PH],C.stoneD,[0,0,-1],{sub:0});
     q([AR-2.2,c-PW,ZF],[AR,c-PW,ZF],[AR,c+PW,ZF],[AR-2.2,c+PW,ZF],C.w,[0,0,1],{sub:0,...FL});
     box(AR,AR+0.12,c-PW-0.16,c+PW+0.16,ZF+PH,ZF+PH+0.28,C.stoneL,{sub:0,skip:'tb'});}
   wa(AR,1,x,UC+R,ZF,ZF+PH,C.wD,BR);}
  wa(AR,1,UC-R,UC+R,ZF+PH,GZ,C.wL,BR);
  for(let i=0;i<N;i++){const b0=arcB(i),b1=arcB(i+1),k=1-0.55*Math.abs((b0+b1)/2-UC)/R;                     // cam: üst yarı, sarımsı
   q([AR+0.02,b0,GZ],[AR+0.02,b1,GZ],[AR+0.02,b1,arcZ(SP,b1)],[AR+0.02,b0,arcZ(SP,b0)],[1.0*k,0.82*k,0.42*k],[1,0,0],{em:1});}
  for(let i=1;i<=11;i++){const b=UC-R+2*R*i/12;box(AR+0.04,AR+0.34,b-0.11,b+0.11,GZ,arcZ(SP,b)-0.05,C.stoneD,{sub:0,skip:'tbs'});}
  for(let z=GZ+1.25;z<SP+R-0.6;z+=1.25){const h=z<=SP?R:Math.sqrt(R*R-(z-SP)*(z-SP));bar(AR+0.06,[UC-h,z],[UC+h,z],0.07,C.frame);}
  box(AR,AR+0.55,UC-R,UC+R,GZ-0.35,GZ,C.stoneD,{sub:2.4,top:C.stone});
  sg(AR+0.04,UC-3.55,ZF+8.15,3.1,2.3,'lion');sg(AR+0.04,UC+3.55,ZF+8.15,3.1,2.3,'stag');
  sg(AR+0.04,UC-3.6,ZF+9.55,3.6,1.2,'in1');sg(AR+0.04,UC+3.6,ZF+9.55,3.6,1.2,'in2');
  sg(AR+0.04,UC-3.6,ZF+6.35,3.6,1.2,'in3');sg(AR+0.04,UC+3.6,ZF+6.35,3.6,1.2,'in4');
  // konsol + nötr figür (kalkanlı): gövde, omuz, baş ayrı prizmalar
  {const z=ZF+6.25,pr=(rows,col)=>{for(let i=0;i+1<rows.length;i++){const [z0,w0,d0]=rows[i],[z1,w1,d1]=rows[i+1];
     q([AR+d0,UC-w0*0.6,z0],[AR+d0,UC+w0*0.6,z0],[AR+d1,UC+w1*0.6,z1],[AR+d1,UC-w1*0.6,z1],col,[1,0,0],{sub:0});
     for(const t of [-1,1])q([AR+d0*0.55,UC+t*w0,z0],[AR+d0,UC+t*w0*0.6,z0],[AR+d1,UC+t*w1*0.6,z1],[AR+d1*0.55,UC+t*w1,z1],mul(col,t<0?0.7:0.82),[1,t,0],{sub:0});
     for(const t of [-1,1])q([AR,UC+t*w0,z0],[AR+d0*0.55,UC+t*w0,z0],[AR+d1*0.55,UC+t*w1,z1],[AR,UC+t*w1,z1],mul(col,0.55),[0,t,0],{sub:0});}
    const [zt,wt,dt]=rows[rows.length-1];q([AR,UC-wt,zt],[AR+dt,UC-wt*0.6,zt],[AR+dt,UC+wt*0.6,zt],[AR,UC+wt,zt],mul(col,1.15),[0,0,1],{sub:0});};
   pr([[z-0.55,0.45,0.3],[z-0.2,1.05,0.75],[z+0.1,1.2,0.9]],C.stoneL);
   pr([[z+0.1,0.8,0.75],[z+1.6,0.6,0.65],[z+2.7,0.72,0.75],[z+3.5,0.98,0.7],[z+3.8,0.75,0.55]],C.fig);
   pr([[z+3.8,0.2,0.5],[z+4.05,0.22,0.55],[z+4.15,0.4,0.75],[z+4.65,0.42,0.75],[z+4.95,0.2,0.55]],mul(C.fig,1.2));
   const v=(b,zz)=>[AR+0.98,UC+b,z+zz];
   q(v(-0.62,2.55),v(0.62,2.55),v(0.62,1.3),v(-0.62,1.3),C.stone,[1,0,0],{sub:0});q(v(-0.62,1.3),v(0.62,1.3),v(0.02,0.2),v(-0.02,0.2),mul(C.stone,0.85),[1,0,0],{sub:0});
   bar(AR+1.0,[UC,z+0.3],[UC,z+2.55],0.09,C.stoneD);for(const h of [1.3,2.0])bar(AR+1.0,[UC-0.6,z+h],[UC+0.6,z+h],0.09,C.stoneD);}
  for(const b of [UC-1.75,UC+1.75])box(AR,AR+0.4,b-0.3,b+0.3,ZF+4.55,ZF+5.15,C.stoneL,{sub:0});
  box(AR,AR+0.14,UC-0.95,UC+0.95,ZF+3.55,ZF+5.45,C.stoneD,{sub:0,skip:'s'});sg(AR+0.17,UC,ZF+4.5,1.75,1.75,'clock');
  sg(AR+0.12,UC-3.5,ZF+3.85,3.0,0.375,'s101');sg(AR+0.12,UC+3.5,ZF+3.85,3.0,0.375,'sOut');
  const fence=(a,b0,b1,key,n)=>{const m=Math.max(1,Math.round((b1-b0)/2.6)),w=(b1-b0)/m;
   for(let i=0;i<m;i++){const c=b0+w*(i+0.5);sg(a,c,ZF+1.15,w-0.06,1.9,'mesh',n||1);box(a-0.03,a+0.03,c-w/2,c-w/2+0.06,ZF,ZF+2.12,C.steelD,{sub:0,skip:'b'});box(a-0.25,a+0.25,c-w/2-0.1,c-w/2+0.18,ZF,ZF+0.12,C.stepD,{sub:0,skip:'b'});}
   box(a-0.03,a+0.03,b1-0.06,b1,ZF,ZF+2.12,C.steelD,{sub:0,skip:'b'});
   if(key){const sw=Math.min(3.4,b1-b0-0.2);sg(a+(n||1)*0.03,(b0+b1)/2,ZF+1.2,sw,sw/4,key,n||1);}
   ob(a-0.1,a+0.1,b0,b1,ZF-0.5,ZF+2);};
  fence(AB+0.45,UC-R+0.2,UC-1.9,'bNo');fence(AB+0.45,UC-1.9,UC+1.9,'bTr');fence(AB+0.45,UC+1.9,UC+R-0.2,'bNo');

  /* --- ÖN DUVAR (içeriden; dışarıdan görünmez: tek taraflı): kapı boşlukları hbf.js'tekilerle aynı --- */
  const FZ=ZB+4.9,FS_=ZB+16.5,gaps=DOORS.map(d=>[d-DOOR_HW,d+DOOR_HW]);
  {let x=U0;for(const [g0,g1] of gaps){wa(AF,-1,x,g0,ZF,ZF+DOOR_H,C.w,BR);x=g1;}wa(AF,-1,x,U1,ZF,ZF+DOOR_H,C.w,BR);}
  wa(AF,-1,U0,U1,ZF+DOOR_H,FZ,C.wD,BR);
  wa(AF,-1,U0,UC-R,FZ,ZC,C.w,BR);wa(AF,-1,UC+R,U1,FZ,ZC,C.w,BR);archTop(AF,-1,FS_,0,0.1);
  for(const [g0,g1] of gaps){for(const [b,s] of [[g0,1],[g1,-1]])wb(b,s,AF,10.4,ZF,ZF+DOOR_H,C.stoneD,{sub:0,cam:0});   // hbf.js girintisine kadar söve
   q([AF,g0,ZF+DOOR_H],[10.4,g0,ZF+DOOR_H],[10.4,g1,ZF+DOOR_H],[AF,g1,ZF+DOOR_H],C.stoneD,[0,0,-1],{sub:0});
   for(const b of [g0,g1])box(AF-0.12,AF,b-0.06,b+0.06,ZF,ZF+DOOR_H,C.frame,{sub:0,skip:'tb'});
   box(AF-0.14,AF,g0,g1,ZF+DOOR_H-0.1,ZF+DOOR_H+0.08,C.frame,{sub:0});}
  for(let i=1;i<=13;i++){const b=UC-R+2*R*i/14;box(AF-0.4,AF-0.1,b-0.1,b+0.1,FZ,arcZ(FS_,b)-0.05,C.stoneL,{sub:0,skip:'tbe'});}
  for(const z of [ZF+7.5,ZF+10.5,ZF+13.5])bar(AF-0.12,[UC-R,z],[UC+R,z],0.07,C.frame,-1);
  box(AF-0.5,AF,UC-R,UC+R,FZ-0.25,FZ,C.stoneD,{sub:2.4,top:C.stone});
  sg(AF-0.16,UC,ZF+DOOR_H+0.6,6.0,0.75,'sOut',-1);
  // dışarıdaki Fernwanderweg'i gösteren levha (doğu kapısının yanında, içeride)
  sg(AF-0.16,UC+9.3,ZF+DOOR_H+0.6,3.6,0.45,'sFern',-1);

  /* --- yan duvarlar + yüksek pencereler --- */
  wb(U0,1,AB,AF,ZF,ZC,C.w,BR);wb(U1,-1,AB,AF,ZF,ZC,C.w,BR);
  for(const [b,s] of [[U0,1],[U1,-1]])for(let a=AB+6;a<AF-3;a+=7){
   box(a-0.85,a+0.85,b+(s>0?0:-0.14),b+(s>0?0.14:0),ZF+11.8,ZF+17.4,C.stoneD,{sub:0,skip:s>0?'s':'n'});
   wb(b+s*0.16,s,a-0.65,a+0.65,ZF+12,ZF+17.2,[1.05,1.12,1.2],{em:1,cam:0});
   for(const z of [13.3,14.6,15.9])wb(b+s*0.18,s,a-0.65,a+0.65,ZF+z,ZF+z+0.07,C.frame,{em:1,cam:0});wb(b+s*0.18,s,a-0.035,a+0.035,ZF+12,ZF+17.2,C.frame,{em:1,cam:0});
   box(a+3.2,a+3.8,b+(s>0?0:-0.35),b+(s>0?0.35:0),ZF,ZC-1.0,C.stone,{sub:3,skip:s>0?'tbs':'tbn'});}

  /* --- yan dükkânlar (sade) --- */
  const shop=(b,s,a0,a1,key)=>{const f=b+s*2.6,lo=Math.min(b,f),hi=Math.max(b,f);
   box(a0,a1,lo,hi,ZF+3.25,ZF+3.75,C.white,{sub:2.4});
   wb(f-s*0.25,s,a0+0.2,a1-0.2,ZF+0.15,ZF+2.75,[1.35,1.18,0.85],{em:1,cam:1});
   for(let a=a0+0.2;a<=a1-0.19;a+=(a1-a0-0.4)/4)box(a-0.04,a+0.04,Math.min(f,f-s*0.25),Math.max(f,f-s*0.25),ZF,ZF+2.75,C.frame,{sub:0,skip:'tb'});
   box(a0+0.2,a1-0.2,Math.min(f,f-s*0.5),Math.max(f,f-s*0.5),ZF,ZF+0.95,C.stoneD,{sub:2.4,skip:'b'});
   for(const a of [a0,a1-0.2])box(a,a+0.2,lo,hi,ZF,ZF+3.25,C.stepD,{sub:2.4,skip:'tb'});
   box(a0,a1,Math.min(f,f-s*0.1),Math.max(f,f-s*0.1),ZF+2.75,ZF+3.25,C.frame,{sub:0,skip:'tb'});
   sg((a0+a1)/2,f+s*0.01,ZF+3.0,2.0,0.5,key,0,s);ob(a0,a1,lo,hi,ZF-0.5,ZF+1.5);B.light(G,(a0+a1)/2,f+s*1.2,ZF+2.4,0.55);};
  shop(U0,1,-14,-7,'shop1');shop(U0,1,-3,4,'shop2');shop(U1,-1,-14,-7,'shop3');shop(U1,-1,-3,4,'shop4');

  /* --- iskele köşesi (b küçük, arka) + çit perdesi --- */
  {const t=0.05,AS=[AB+0.8,AB+3.8,AB+6.8,AB+9.8],BS=[U0+0.3,U0+2.6,U0+4.9],H=15,col=C.steel;
   for(const a of AS)for(const b of BS)box(a-t,a+t,b-t,b+t,ZF,ZF+H,col,{sub:0,skip:'tb'});
   for(let z=2.5;z<=H;z+=2.5){for(const a of AS)box(a-0.035,a+0.035,BS[0],BS[2],ZF+z-0.035,ZF+z+0.035,col,{sub:0,skip:'we'});
    for(const b of BS)box(AS[0],AS[3],b-0.035,b+0.035,ZF+z-0.035,ZF+z+0.035,col,{sub:0,skip:'sn'});
    if(z%5===0)box(AS[0],AS[3],BS[1],BS[2],ZF+z+0.04,ZF+z+0.1,lin(0x8a6a40),{sub:0});
    for(let i=0;i<AS.length-1;i++){const up=((z/2.5)+i)&1,za=ZF+z-2.5+(up?0:2.45),zb=ZF+z-2.5+(up?2.45:0);q([AS[i],BS[2],za],[AS[i+1],BS[2],zb],[AS[i+1],BS[2],zb+0.06],[AS[i],BS[2],za+0.06],col,[0,1,0],{sub:0});}}
   fence(AB+10.6,U0+0.1,U0+5.6,'bBau');
   for(let a=AB+0.8;a<AB+10.4;a+=2.4){sg(a+1.2,U0+5.6,ZF+1.15,2.32,1.9,'mesh',0,1);box(a-0.03,a+0.03,U0+5.57,U0+5.63,ZF,ZF+2.12,C.steelD,{sub:0,skip:'b'});}
   sg(AB+5.6,U0+5.65,ZF+1.25,3.4,0.85,'bBau',0,1);ob(AB,AB+10.7,U0,U0+5.7,ZF-0.5,ZF+2);}

  /* --- asılı çizgi lambalar --- */
  for(const [b,z] of [[11.8,8.2],[16.6,9.4],[22.8,9.4],[27.6,8.2]])for(let a=AB+5;a<AF-3;a+=6.5){
   box(a-1.1,a+1.1,b-0.11,b+0.11,ZF+z,ZF+z+0.09,C.lamp,{em:1,sub:0});box(a-1.15,a+1.15,b-0.14,b+0.14,ZF+z+0.09,ZF+z+0.17,C.steelD,{sub:0,skip:'b'});
   for(const d of [-0.9,0.9])box(a+d-0.012,a+d+0.012,b-0.012,b+0.012,ZF+z+0.17,ZC,C.frame,{sub:0,skip:'tb'});}

  /* --- merdiven + 2 Rolltreppe --- */
  const run=HB-HA,drop=ZF-zA,Hs=(a)=>ZF-Math.max(0,Math.min(1,(a-HA)/run))*drop,n=26,tr=run/n,rs=drop/n;
  const slab=(off,th,b0,b1,col)=>B.slab(G,HA,ZF+off,HB,zA+off,th,b0,b1,col,{sub:2});
  for(let i=0;i<n;i++){const a=HA+i*tr,z=ZF-(i+1)*rs;                    // sabit merdiven (orta)
   q([a,17.2,z],[a+tr,17.2,z],[a+tr,22.1,z],[a,22.1,z],i&1?C.step:mul(C.step,0.93),[0,0,1],{sub:0});
   q([a,17.2,z],[a,22.1,z],[a,22.1,z+rs],[a,17.2,z+rs],C.stepD,[1,0,0],{sub:0});
   q([a+tr-0.05,17.2,z+0.004],[a+tr,17.2,z+0.004],[a+tr,22.1,z+0.004],[a+tr-0.05,22.1,z+0.004],C.dark,[0,0,1],{sub:0});}
  for(const [e0,e1] of [[HU0+0.12,17.08],[22.22,HU1-0.12]]){            // yürüyen merdivenler
   for(let i=0;i<n;i++){const a=HA+i*tr,z=ZF-(i+1)*rs;
    q([a,e0,z],[a+tr,e0,z],[a+tr,e1,z],[a,e1,z],C.stepD,[0,0,1],{sub:0});q([a,e0,z],[a,e1,z],[a,e1,z+rs],[a,e0,z+rs],mul(C.stepD,0.55),[1,0,0],{sub:0});
    q([a+tr-0.05,e0,z+0.004],[a+tr,e0,z+0.004],[a+tr,e1,z+0.004],[a+tr-0.05,e1,z+0.004],lin(0xd8b42a),[0,0,1],{sub:0});}
   for(const b of [e0-0.05,e1+0.05]){slab(0.55,0.75,b-0.05,b+0.05,C.steel);slab(1.0,0.09,b-0.07,b+0.07,C.rub);}}
  for(const b of [17.2,22.1]){slab(1.0,0.07,b-0.03,b+0.03,C.steel);for(let i=0;i<=4;i++){const a=HA+run*i/4;box(a-0.025,a+0.025,b-0.025,b+0.025,Hs(a),Hs(a)+0.95,C.steel,{sub:0});}ob(HA+0.2,HB,b-0.05,b+0.05,zA-0.5,ZF+0.3);}
  wb(HU0,1,HA,HB,zA,ZF,C.wD,BR);wb(HU1,-1,HA,HB,zA,ZF,C.wD,BR);wa(HA,1,HU0,HU1,zA,ZF-0.02,C.stoneD);
  // salon katında boşluk korkuluğu: cam + paslanmaz (3 kenar)
  const rail=(a0,a1,b0,b1)=>{box(a0-0.04,a1+0.04,b0-0.04,b1+0.04,ZF+1.02,ZF+1.1,C.steel,{sub:0});box(a0-0.012,a1+0.012,b0-0.012,b1+0.012,ZF+0.08,ZF+0.98,C.glassW,{glass:1,sub:0,skip:'tb'});
   box(a0-0.05,a1+0.05,b0-0.05,b1+0.05,ZF,ZF+0.08,C.steelD,{sub:0,skip:'b'});
   const m=Math.max(1,Math.round(Math.max(a1-a0,b1-b0)/1.9));for(let i=0;i<=m;i++){const a=a0+(a1-a0)*i/m,b=b0+(b1-b0)*i/m;box(a-0.03,a+0.03,b-0.03,b+0.03,ZF+0.08,ZF+1.02,C.steel,{sub:0,skip:'tb'});}
   ob(a0-0.05,a1+0.05,b0-0.05,b1+0.05,ZF-0.6,ZF+1.2);};
  rail(HA,HB,HU0,HU0);rail(HA,HB,HU1,HU1);rail(HB,HB,HU0,HU1);
  for(const [b,key] of [[17.4,'sDown'],[21.9,'s101']]){sg(HA-0.1,b,ZF+3.35,4.0,0.5,key,-1);sg(HA-0.09,b,ZF+3.35,4.0,0.5,key,1);}
  box(HA-0.11,HA-0.08,HU0,HU1,ZF+3.61,ZF+3.66,C.steelD,{sub:0});for(const b of [HU0+0.1,HU1-0.1])box(HA-0.12,HA-0.07,b-0.025,b+0.025,ZF+3.6,ZC,C.frame,{sub:0,skip:'tb'});

  /* --- alt hol (−1): merdiven dibi → Klett-Passage --- */
  const V0=9.5,V1=23.8,NB=18,AV=12.5,edge=(b)=>15.6+(b-7.4)*0.05,PN={tex:TX.floor,uv:[2.4,2.4]};
  const flo=(a0,a1,b0,b1)=>q([a0,b0,zA+0.004],[a1,b0,zA+0.004],[a1,b1,zA+0.004],[a0,b1,zA+0.004],C.w,[0,0,1],{sub:2.0,...FL});
  flo(3.0,AV,V0,V1);flo(AV,16.4,V0,NB);
  const cl=(a0,a1,b0,b1)=>q([a0,b0,zAC],[a1,b0,zAC],[a1,b1,zAC],[a0,b1,zAC],lin(0x8f877a),[0,0,-1],{cam:1,sub:2.4});
  cl(HB,AV,V0,V1);cl(AV,edge(13),V0,NB);
  wb(V0,1,3.0,edge(V0),zA,zAC,C.wL,PN);wb(V1,-1,3.0,AV,zA,zAC,C.wL,PN);wb(NB,-1,AV,edge(NB),zA,zAC,C.wL,PN);
  wa(AV,-1,NB,V1,zA,zAC,C.wL,PN);wa(3.0,1,V0,HU0,zA,zAC,C.wL,PN);wa(3.0,1,HU1,V1,zA,zAC,C.wL,PN);
  wa(HB,1,HU0,HU1,zAC,ZF-0.02,C.wD);
  for(const a of [5.5,9.5,13.8])for(const b of [12,16,21]){if(a>AV&&b>NB)continue;box(a-0.09,a+0.09,b-0.75,b+0.75,zAC-0.07,zAC-0.02,C.lamp,{em:1,sub:0,skip:'t'});B.light(G,a,b,zAC-0.5,0.55);}
  for(const a of [5.0,13.0]){sg(a,13.7,zAC-0.42,3.6,0.45,'sDown',-1);sg(a+0.01,13.7,zAC-0.42,3.6,0.45,'sOut',1);}

  /* --- yürünebilir bölgeler --- */
  B.zone(G,AB+0.25,AF-0.3,U0+0.15,U1-0.15,ZF,{holes:[[HA,HB,HU0,HU1]],c:ZF+20});
  B.zone(G,HA-0.3,HB+0.05,HU0,HU1,(a)=>Hs(a),{c:ZF+20});
  B.zone(G,3.0,AV,V0,V1,zA,{c:zAC});
  B.zone(G,AV-0.6,17.0,V0,NB,zA,{c:zAC});
  B.camZone(G,AB+0.2,AF,U0+0.1,U1-0.1,ZF,ZF+20);

  const grp=new THREE.Group();grp.name='hbf-schalterhalle';
  B.finish(grp);
  // gün ışığı camları (ön kemer + yan şeritler): ayrı mesh, geceye göre kararır; tek taraflı (yalnız içeriden)
  const P=[],Cc=[],nrm=G.N(-1,0),dq=(a,b0,b1,z00,z10,z11,z01,c0,c1)=>{const V=[[b0,z00,c0],[b1,z10,c0],[b1,z11,c1],[b0,z01,c1]];
   const W=V.map(v=>{const w=G.W(a,v[0]);return new THREE.Vector3(w[0],v[1],-w[1]);});
   const nn=W[1].clone().sub(W[0]).cross(W[2].clone().sub(W[0])),order=nn.x*nrm[0]+nn.z*(-nrm[1])>0?[0,1,2,0,2,3]:[0,2,1,0,3,2];
   for(const k of order){P.push(W[k].x,W[k].y,W[k].z);Cc.push(...V[k][2]);}};
  for(let i=0;i<N;i++){const b0=arcB(i),b1=arcB(i+1);dq(AF-0.02,b0,b1,FZ,FZ,arcZ(FS_,b1),arcZ(FS_,b0),[0.42,0.5,0.55],[0.72,0.8,0.86]);}
  const dg=new THREE.BufferGeometry();dg.setAttribute('position',new THREE.Float32BufferAttribute(P,3));dg.setAttribute('color',new THREE.Float32BufferAttribute(Cc,3));dg.computeBoundingSphere();
  const dayMat=new THREE.MeshBasicMaterial({vertexColors:true,fog:false,toneMapped:false});
  const day=new THREE.Mesh(dg,dayMat);day.renderOrder=3;grp.add(day);
  scene.add(grp);
  S.tris=Math.round(B.tris+P.length/9);S.meshes=grp.children.length;S.group=grp;
  const c=G.W(-10,UC);
  UBAHN_STATION.register({name:'Hbf Schalterhalle',B,G:grp,F:G,c,r:34,vis:(inside,d)=>inside?d<90:d<60});
  S.ready=true;S.buildMs=Math.round(performance.now()-t0);
  console.info('Hbf Schalterhalle: '+S.tris+' üçgen, '+S.meshes+' draw call, '+S.buildMs+' ms');
  hook(dayMat,c);}

 /* ---------- kare kancası: gün camı + içerideyken ext arazi gizlenir (merdiven boşluğunu kapatıyor) ---------- */
 function hook(dayMat,c){
  const hidden=new Set(),prev=scene.onBeforeRender;
  scene.onBeforeRender=function(r,s,cam){if(prev)prev.apply(this,arguments);if(cam!==camera||typeof P==='undefined')return;
   const nv=(typeof NIGHT!=='undefined'&&NIGHT.U&&NIGHT.U.uNight)?NIGHT.U.uNight.value:0;dayMat.color.setScalar(1-0.82*nv);
   const hide=UBAHN_STATION.underground&&Math.hypot(P.x-c[0],P.y-c[1])<220;
   if(hide&&typeof EXT_WORLD!=='undefined'&&EXT_WORLD.chunks){for(const C of EXT_WORLD.chunks.values())if(C.tm&&C.tm.visible){C.tm.visible=false;hidden.add(C.tm);}}
   else if(!hide&&hidden.size){for(const m of hidden)m.visible=true;hidden.clear();}};}

 return S;})();

/* =====================================================================================================
 FERNWANDERWEG (kapalı yaya tüneli) + ÜST PERONLAR: Bonatzbau doğu ucu → şantiyenin etrafı → peron başı → Gleis 1–16.
 Güzergâh ve çatı genişliği (11 m) DOP20'den ölçüldü (Mai 2026, tile_4_1_hi/tile_4_2_hi); VVS planı: engelsiz yol, yani rampa, merdiven yok.
 ANNAHME: iç genişlik 9,2 m, iç yükseklik 3,1 m, duvar/pano/lamba düzeni, zemin kotu (meydandan perona düzgün rampa).
 Raya düşülmez: peron kenarı ve tünel duvarı engel. collision.js: HBF_GLEISE.floorH / blocked. Yolcular: hbf_leben.js (HBF_GLEISE.at).
===================================================================================================== */
const HBF_GLEISE=(function(){
 'use strict';
 const S={ready:false,build,floorH,blocked,surfaces:[],obstacles:[],route:[],pts:[],len:0,tunnels:[],walls:[]};
 const ROUTE=[[62.9,-3.5],[98.1,-8.5],[123.9,-35.9],[153.2,-116.5],[146.9,-134.7],[150.8,-157.1],[124.3,-190.2],[112.5,-191.2],[86.2,-175.6],[39,-173.2]];   // son: Gleis 16 ucunda geniş bölme (Vorraum), Querbahnsteig'dan sağa + sola dönülerek girilir (DOP20 + OSM + VVS planı)
 // Schlossgartensteg (Çıkış C, OSM + DOP20): parktan InfoTurm'un yanından Gleis 16 ucuna, 3,6 m iç genişlik. ANNAHME: son 25 m Südsteg çatısına binmesin diye 1,4 m kuzeye kaydırıldı; kot.
 // Eren'in videosu (0:28–4:20): parkta iki kat dönen kapalı rampa binası (DOP20: u 130…140, w −262…−300), sonra koyu kahverengi, telli köprü. ANNAHME: tur sayısı (2), eğim ~%5
 const PARK=[[137.6,-261.5],[137.6,-298],[132.9,-298],[132.9,-265],[137.6,-265],[137.6,-298],[132.9,-298],[132.9,-262.5],[122.2,-261.2],[108,-237.4],[109.8,-205.1],[88.4,-192.6],[72.8,-184.3],[46,-183.1]];
 // Nordroute: Heilbronner Straße (NWEG) → LBBW binasının altı → avlu → geçit → Gleis 1 (yürüme: lbbw.js). Eski çitli dış yol kaldırıldı.
 const NWEG=[[-124,9],[-146,3],[-161,-1.5],[-192,-1.8],[-205,-3],[-211.5,-10],[-213.5,-22],[-213,-58],[-212,-90],[-212.8,-128],[-212.8,-142],[-211.3,-147.8]];
 const TUN=[{R:ROUTE,hw:4.6,ro:5.5,flat:0,apron:7.5,sign:4.4,led:2.1,main:true},{R:PARK,hw:1.8,ro:2.1,rise:158,apron:3,sign:2,led:.8,park:true}];
 const H=3.1,DS=3.2;                                  // iç yükseklik, bölme boyu
 const loc=(x,y)=>{const l=hbfToLocal(x,y);return [l[0],l[1]];};
 const g=(u,w)=>{const p=hbfToWorld(u,w);return hAt(p[0],p[1]);};
 const seg=(a,b,hw,za,zb,o)=>{const du=b[0]-a[0],dw=b[1]-a[1],L=Math.hypot(du,dw);S.surfaces.push(Object.assign({a,du:du/L,dw:dw/L,L,hw,za,zb},o));};
 const rect=(u0,u1,w0,w1,z)=>seg([u0,(w0+w1)/2],[u1,(w0+w1)/2],(w1-w0)/2,z,z,{ext:0});
 const tn=(s,u,w)=>{const du=u-s.a[0],dw=w-s.a[1];return [du*s.du+dw*s.dw,-du*s.dw+dw*s.du];};
 function surf(x,y,z){if(!S.ready||z==null)return null;const [u,w]=loc(x,y);if(u<-225||u>165||w>10||w<-640)return null;
  let best=null,bh=-1e9,bt=0,pi=null;const pk=()=>pi===null?pi=HBF_OBEN.peron(x,y):pi;   // gerçek peron çokgeni (hbf_oben.js)
  for(const s of S.surfaces){if(s.peron!=null){if(s.za<=z+0.8&&s.za>=z-1.3&&s.za>bh&&pk()===s.peron){bh=s.za;best=s;bt=0;}continue;}const [t,n]=tn(s,u,w),e=s.ext!=null?s.ext:0.9,e0=s.e0!=null?s.e0:e,e1=s.e1!=null?s.e1:e;
   if(t<-e0||t>s.L+e1||Math.abs(n)>s.hw)continue;const h=s.za+(s.zb-s.za)*Math.max(0,Math.min(1,t/s.L));
   if(h<=z+0.8&&h>=z-1.3&&h>bh){bh=h;best=s;bt=t;}}
  return best?{s:best,h:bh,t:bt}:null;}
 // tünelin dışında duran oyuncu: gövdesi tünelin döşemesine/duvarına çarpıyor mu? (yeterince yüksekse altından geçer)
 function hull(x,y,z){const [u,w]=loc(x,y);if(u<-225||u>165||w>6||w<-303)return false;
  for(const s of S.surfaces){if(s.tun==null)continue;const [t,n]=tn(s,u,w);if(t<(s.entry?0.05:-0.2)||t>s.L+s.e1||Math.abs(n)>s.hw+0.5)continue;const h=s.za+(s.zb-s.za)*Math.max(0,Math.min(1,t/s.L));if(h-0.35<z+1.95&&h+H>z)return true;}return false;}
 const obstacle=(x,y)=>{const [u,w]=loc(x,y);return S.obstacles.some(o=>u>o[0]-0.3&&u<o[1]+0.3&&w>o[2]-0.3&&w<o[3]+0.3);};
 const wall=(x,y)=>{const [u,w]=loc(x,y);if(u>-195||w>4)return false;return S.walls.some(([a,b])=>{const dx=b[0]-a[0],dy=b[1]-a[1],k=Math.max(0,Math.min(1,((u-a[0])*dx+(w-a[1])*dy)/(dx*dx+dy*dy)));return Math.hypot(u-a[0]-dx*k,w-a[1]-dy*k)<0.35;});};   // Heilbronner Straße Bauzaun
 function floorH(x,y,z){const r=surf(x,y,z);return r?r.h:null;}
 const BODY=[[0.3,0],[-0.3,0],[0,0.3],[0,-0.3]];
 function blocked(x,y,z){if(!S.ready||typeof P==='undefined')return null;
  const cur=surf(P.x,P.y,z),nx=surf(x,y,z);
  if(!cur&&!nx)return hull(x,y,z)||wall(x,y)?true:null;
  if((!cur||cur.s.apron)&&(!nx||nx.s.apron)){if(hull(x,y,z))return true;if(!cur)return null;return null;}      // düz plaka: her yandan çıkılır, binaya girilmez
  if(!cur||cur.s.apron)return nx.s.entry&&nx.t<1.2&&Math.abs(tn(nx.s,...loc(x,y))[1])<nx.s.hw-0.3?false:true;                    // yalnız ağızdan girilir
  if(!nx)return cur.s.entry&&cur.t<1.2&&tn(cur.s,...loc(x,y))[0]<0?null:true;
  if(Math.abs(nx.h-z)>0.8||obstacle(x,y))return true;
  if(!(nx.s.entry&&nx.t<1.2))for(const [dx,dy] of BODY){const q=surf(x+dx,y+dy,nx.h);if(!q||Math.abs(q.h-nx.h)>0.75)return true;}
  return false;}
 // yol boyunca konum (hbf_leben.js yolcuları): s metre, n = sağ/sol kayma → dünya x,y, kot, yön
 S.at=function(s,n,idx){const q=S.tunnels[idx||0].q;let i=1;while(i<q.length-1&&q[i].s<s)i++;const a=q[i-1],b=q[i],k=Math.max(0,Math.min(1,(s-a.s)/(b.s-a.s))),
   u=a.u+a.mu*n+(b.u+b.mu*n-a.u-a.mu*n)*k,w=a.w+a.mw*n+(b.w+b.mw*n-a.w-a.mw*n)*k,A=hbfToWorld(a.u,a.w),B=hbfToWorld(b.u,b.w),p=hbfToWorld(u,w);
  return {x:p[0],y:p[1],z:a.z+(b.z-a.z)*k,a:Math.atan2(B[1]-A[1],B[0]-A[0])};};
 S.inTunnel=function(x,y,z){const r=surf(x,y,z);return r&&r.s.tun!=null?r.s.tun+1:0;};   // 0 = dışarıda, 1 = Fernwanderweg, 2 = Schlossgartensteg

 /* güzergâh örnekleri: köşelerde gönye (miter), aralarda ~3,2 m bölme */
 function sample(R,HW,RO){const q=[],dir=i=>{const a=R[i],b=R[i+1],l=Math.hypot(b[0]-a[0],b[1]-a[1]);return [(b[0]-a[0])/l,(b[1]-a[1])/l,l];};
  let s=0;for(let i=0;i<R.length;i++){const d1=i<R.length-1?dir(i):dir(i-1),d0=i>0?dir(i-1):d1;
   const n0=[-d0[1],d0[0]],n1=[-d1[1],d1[0]],mx=n0[0]+n1[0],my=n0[1]+n1[1],ml=Math.hypot(mx,my),c=(mx*n1[0]+my*n1[1])/ml;   // c = cos(θ/2)
   const e=HW*Math.sqrt(Math.max(0,1-c*c))/c;q.push({u:R[i][0],w:R[i][1],mu:mx/ml/c,mw:my/ml/c,s,e,v:true});
   if(i<R.length-1){const L=d1[2],nxt=(()=>{if(i+2>R.length-1)return 0;const d2=dir(i+1),cc=Math.sqrt(Math.max(1e-6,(1+d1[0]*d2[0]+d1[1]*d2[1])/2));return RO*Math.sqrt(1-cc*cc)/cc;})(),st=(e/HW*RO)+0.3,en=nxt+0.3,room=L-st-en,k=Math.max(1,Math.round(room/DS));
    if(room>1)for(let j=0;j<=k;j++){const t=st+room*j/k;if(t<0.4||t>L-0.4)continue;q.push({u:R[i][0]+d1[0]*t,w:R[i][1]+d1[1]*t,mu:n1[0],mw:n1[1],s:s+t,e:0});}
    s+=L;}}
  q.len=s;return q;}

 function build(){
  if(S.ready||typeof HBF==='undefined'||!HBF.ready||!HBF.platforms)return;
  const PT=HBF.platforms[0].z,HZ=PT+0.02;
  TUN.forEach((o,ti)=>{const HW=o.hw,q=sample(o.R,HW,o.ro),N=q.length,len=q.len;if(o.rise)o.flat=len-o.rise;
   // kot: girişten perona düz rampa; arazi/Trog tavanı yüksekse üstünden geçer, eğim ≤ %6
   const z0=o.z0!=null?o.z0:g(o.R[0][0]-0.6,o.R[0][1])+0.03;
   q.forEach(p=>{let m=o.park?-99:-4.0;for(const n of [-HW,0,HW])m=Math.max(m,g(p.u+p.mu*n,p.w+p.mw*n)+0.12);p.lb=p.s<1?z0:m;if(o.flat&&p.s>len-o.flat)p.lb=Math.min(p.lb,HZ);p.z=Math.max(z0+(HZ-z0)*Math.min(1,p.s/(len-o.flat)),p.lb);});
   q[0].z=z0;q[N-1].z=HZ;
   for(let i=N-2;i>0;i--)q[i].z=Math.max(q[i].z,q[i+1].z-0.06*(q[i+1].s-q[i].s));
   for(let i=1;i<N-1;i++)q[i].z=Math.max(q[i].z,q[i-1].z-0.06*(q[i].s-q[i-1].s));
   S.tunnels.push({q,len,hw:HW});if(!ti){S.pts=q;S.len=len;}
   for(let i=0;i<N-1;i++)seg([q[i].u,q[i].w],[q[i+1].u,q[i+1].w],HW,q[i].z,q[i+1].z,{tun:ti,entry:i===0,e0:i===0?0:Math.max(0.15,q[i].e),e1:Math.max(0.15,q[i+1].e)});
   {const a=q[0],b=q[1],l=Math.hypot(b.u-a.u,b.w-a.w),du=(b.u-a.u)/l,dw=(b.w-a.w)/l;seg([a.u-du*o.apron,a.w-dw*o.apron],[a.u,a.w],HW,a.z,a.z,{ext:0.1,apron:true});}
   let sl=0;for(let i=1;i<N;i++)sl=Math.max(sl,Math.abs(q[i].z-q[i-1].z)/(q[i].s-q[i-1].s));
   (S.info=S.info||[]).push({len:Math.round(len),z0:+z0.toFixed(2),z1:+HZ.toFixed(2),maxSlope:+(sl*100).toFixed(1)});});
  // peron başı + peronlar
  rect(-119.8,28.7,WK,WW-.3,HZ);S.surfaces[S.surfaces.length-1].entry=true;   // Querbahnsteig; batı ucu açık (Çıkış D, LBBW tarafı)
  rect(28.2,39.4,WK,-168.9,HZ);rect(34.9,39.4,-185,-182,HZ);rect(39,46.6,-185,-178.3,HZ);   // Vorraum (Südsteg ağzı) ve Schlossgartensteg'e giden köşe
  HBF.platforms.forEach((p,k)=>{S.surfaces.push({peron:k,a:[p.u,-182],du:0,dw:-1,L:1,hw:0,za:p.z,zb:p.z});
   const O=(u0,u1,w0,w1)=>S.obstacles.push([u0,u1,w0,w1]),um=p.u;
   for(let w=-272.2;w>-312;w-=10.6)O(um-0.33,um+0.33,w-0.33,w+0.33);
   for(let w=-318;w>-400;w-=11.5)O(um-0.2,um+0.2,w-0.2,w+0.2);
   for(const w of [-205,-262,-372])for(const d of [-1.05,1.05])O(um+d-0.25,um+d+0.25,w-1.1,w+1.1);
   for(const w of [-219,-276,-356]){const u=um+(k%2?1.5:-1.5);O(u-0.4,u+0.4,w-0.4,w+0.4);}
   for(const w of [-232,-318])O(um-2.05,um-1.75,w-0.15,w+0.15);
   for(const w of [-226,-330])O(um+1.5,um+1.7,w-0.1,w+0.1);
   O(um-0.85,um+2.65,-341,-332);});
  // salon kolonları (hbf_oben_salon.js)
  for(const [u,v,r] of HBF_SALON.yer().engel){const l=loc(...HBF_OBEN.xy(u,v));S.obstacles.push([l[0]-r,l[0]+r,l[1]-r,l[1]+r]);}
  // perondaki tel direkleri (raylar.js)
  if(window.RAYLAR&&RAYLAR.D)for(let i=0,m=RAYLAR.D.masten;i<m.length;i+=4)if(HBF_OBEN.peron(m[i],m[i+1])>=0){const l=loc(m[i],m[i+1]);S.obstacles.push([l[0]-.3,l[0]+.3,l[1]-.3,l[1]+.3]);}
  S.route=S.pts.map(p=>[p.u,p.w]).concat([[34,-174]]);
  const A={ext:new Acc(),inn:new Acc(),flo:new Acc(),sig:new Acc(),net:new Acc()};
  TUN.forEach((o,i)=>model(S.tunnels[i].q,o,A));head(HZ,A);nordweg(A);finish(A);
  S.ready=true;console.info('Hbf Zugänge Gleis 1–16 · '+S.info.map(i=>i.len+' m, ≤ %'+i.maxSlope).join(' · ')+' · '+S.tris+' üçgen');}

 /* ---------- görünen parçalar ---------- */
 const hex=h=>[(h>>16&255)/255,(h>>8&255)/255,(h&255)/255];
 const W=(u,w,z)=>{const p=hbfToWorld(u,w);return new THREE.Vector3(p[0],z,-p[1]);};
 function Acc(){this.p=[];this.n=[];this.c=[];this.t=[];}
 Acc.prototype.quad=function(a,b,c,d,ca,cb,uv,out){ // ca: a,b rengi · cb: c,d rengi · out: görünmesi gereken yön
  const n=b.clone().sub(a).cross(d.clone().sub(a)).normalize();let I=[0,1,2,0,2,3];if(out&&n.dot(out)<0){n.negate();I=[0,2,1,0,3,2];}
  const V=[a,b,c,d],K=[ca,ca,cb||ca,cb||ca],U=uv||[[0,0],[1,0],[1,1],[0,1]];for(const i of I){this.p.push(V[i].x,V[i].y,V[i].z);this.n.push(n.x,n.y,n.z);this.c.push(...K[i]);this.t.push(...U[i]);}};
 Acc.prototype.bar=function(p,q,t,col){const d=q.clone().sub(p).normalize(),e=Math.abs(d.y)>0.9?new THREE.Vector3(1,0,0):new THREE.Vector3(0,1,0),e1=d.clone().cross(e).normalize(),e2=d.clone().cross(e1).normalize();
  const c=(o,i,j)=>o.clone().addScaledVector(e1,i*t).addScaledVector(e2,j*t),k=[[1,1],[-1,1],[-1,-1],[1,-1]];
  for(let i=0;i<4;i++){const j=(i+1)%4,o=e1.clone().multiplyScalar(k[i][0]+k[j][0]).addScaledVector(e2,k[i][1]+k[j][1]);this.quad(c(p,...k[i]),c(p,...k[j]),c(q,...k[j]),c(q,...k[i]),col,null,null,o);}};
 Acc.prototype.mesh=function(mat,name,sh){const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));G.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));G.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));G.setAttribute('uv',new THREE.Float32BufferAttribute(this.t,2));G.computeBoundingSphere();
  const m=new THREE.Mesh(G,mat);m.name=name;m.castShadow=!!sh;m.receiveShadow=!!sh;scene.add(m);S.tris=(S.tris||0)+this.p.length/9;return m;};
 const tex=(w,h,draw,rep)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=4;if(rep)t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;};

 // Tabela + pano atlası 1024×1024. Sol: mesafe tabelaları (8 × 64 px) · sağ: dönüş/ağız tabelaları · alt: 4 pano (kendi çizimlerimiz, logo yok)
 const DIST=[330,290,250,210,170,130,90,50];
 function drawAtlas(x){const blue='#14286e';
  const sign=(X,Y,t,sub)=>{x.fillStyle=blue;x.fillRect(X,Y,512,64);x.fillStyle='#fff';x.textBaseline='middle';x.textAlign='left';x.font='bold 34px Arial';x.fillText(t,18,Y+33);if(X)void 0;if(sub){x.font='24px Arial';x.textAlign='right';x.fillText(sub,X+494,Y+34);}};
  const signR=(Y,t)=>{x.fillStyle=blue;x.fillRect(512,Y,512,64);x.fillStyle='#fff';x.textBaseline='middle';x.textAlign='center';x.font='bold 30px Arial';x.fillText(t,768,Y+33,490);};
  DIST.forEach((d,i)=>sign(0,i*64,'↑  Gleise 1–16','noch '+d+' m'));
  signR(0,'↑  Innenstadt · Klett-Passage');signR(64,'Zu den Zügen · Gleise 1–16');signR(128,'↑  Ausgang Arnulf-Klett-Platz');signR(192,'↑  Gleise 1–16 · Nordzugang');signR(384,'Gleise 1–16  →');signR(448,'Gleise 1–16');
  // Bauzaun-Schild mit Graffito
  x.fillStyle='#f2f2ee';x.fillRect(512,256,512,128);x.fillStyle=blue;x.font='bold 40px Arial';x.textAlign='center';x.fillText('Hauptbahnhof  →',768,300);x.save();x.translate(768,342);x.rotate(-.05);x.fillStyle='#c81e2b';x.font='italic bold 58px "Comic Sans MS",cursive';x.fillText('FERNWANDERWEG',0,0,480);x.restore();
  const P=(i,bg)=>{const X=i*256,Y=544;x.fillStyle=bg;x.fillRect(X,Y,256,384);return [X,Y];};
  const tx=(t,X,Y,s,c,b)=>{x.fillStyle=c;x.font=(b?'bold ':'')+s+'px Arial';x.textAlign='left';x.textBaseline='alphabetic';x.fillText(t,X,Y,224);};
  let [X,Y]=P(0,'#e9edf5');tx('Ihr Weg zu',X+16,Y+44,30,blue,1);tx('den Gleisen',X+16,Y+78,30,blue,1);
  x.strokeStyle='#7a4fa0';x.lineWidth=9;x.lineJoin='round';x.beginPath();ROUTE.forEach((p,i)=>{const a=X+232-(160-p[0])*1.5,b=Y+300+p[1]*1.0;i?x.lineTo(a,b):x.moveTo(a,b);});x.stroke();
  x.fillStyle='#d9dde6';x.fillRect(X+18,Y+282,66,46);x.fillStyle='#c81e2b';x.beginPath();x.arc(X+232-97.1*1.5,Y+296,9,0,7);x.fill();tx('Sie sind hier',X+16,Y+356,20,'#c81e2b',1);tx('1–16',X+22,Y+120,24,blue,1);
  [X,Y]=P(1,'#20303c');const gr=x.createLinearGradient(0,Y,0,Y+260);gr.addColorStop(0,'#dfe9f0');gr.addColorStop(1,'#8fa3b1');x.fillStyle=gr;x.fillRect(X,Y,256,260);x.fillStyle='#f6f4ee';
  for(const [c,k] of [[70,1],[190,.72]]){x.beginPath();x.moveTo(X+c-64*k,Y+40);x.bezierCurveTo(X+c-14*k,Y+70,X+c-10*k,Y+150,X+c-9*k,Y+250);x.lineTo(X+c+9*k,Y+250);x.bezierCurveTo(X+c+10*k,Y+150,X+c+14*k,Y+70,X+c+64*k,Y+40);x.closePath();x.fill();}
  tx('So wird der neue',X+16,Y+304,26,'#fff',1);tx('Bahnhof',X+16,Y+334,26,'#fff',1);tx('28 Kelchstützen aus Beton',X+16,Y+364,18,'#c9d6df');
  [X,Y]=P(2,'#e8b21c');tx('Baustelle',X+16,Y+60,44,'#1b1b1b',1);tx('Wir bauen für Sie.',X+16,Y+100,24,'#1b1b1b');x.fillStyle='#1b1b1b';for(let i=0;i<7;i++){x.beginPath();x.moveTo(X+i*44-20,Y+250);x.lineTo(X+i*44+2,Y+250);x.lineTo(X+i*44+34,Y+200);x.lineTo(X+i*44+12,Y+200);x.fill();}tx('Geplante Eröffnung:',X+16,Y+310,22,'#1b1b1b');tx('Dezember 2031',X+16,Y+344,30,'#1b1b1b',1);
  [X,Y]=P(3,'#f0803c');x.fillStyle='#ffd9a0';x.beginPath();x.arc(X+190,Y+110,42,0,7);x.fill();x.fillStyle='#3b2140';x.beginPath();x.moveTo(X,Y+250);x.quadraticCurveTo(X+90,Y+170,X+256,Y+235);x.lineTo(X+256,Y+384);x.lineTo(X,Y+384);x.fill();x.fillRect(X+66,Y+70,5,140);x.fillRect(X+55,Y+96,27,16);tx('Willkommen',X+16,Y+318,34,'#fff',1);tx('in Stuttgart',X+16,Y+352,34,'#fff',1);
  x.fillStyle='#fff';x.fillRect(0,944,1024,80);sign(0,952,'↑  Schlossgarten');signR(952,'↑  Innenstadt · Klett-Passage');}
 const uvR=(x0,y0,x1,y1)=>[[x0/1024,1-y1/1024],[x1/1024,1-y1/1024],[x1/1024,1-y0/1024],[x0/1024,1-y0/1024]];

 const UP=new THREE.Vector3(0,1,0),DN=new THREE.Vector3(0,-1,0),W1=[1,1,1],steelC=hex(0x8b9096),beamC=hex(0x5c6166);
 function model(q,o0,A){
  const {ext,inn,flo,sig,net}=A,N=q.length,HW=o0.hw,RO=o0.ro;
  const at=(p,n,z)=>W(p.u+p.mu*n,p.w+p.mw*n,p.z+z);
  const white=hex(0xe9ebec),roofS=hex(0xc4c8ca),wallO=hex(o0.park?0x453b36:0xb9bec1),steel=hex(o0.park?0x3d3632:0x8b9096),beam=hex(o0.main?0x4a332a:0x3a322e);
  const wIn=hex(o0.park?0x4a403b:0xe4e3dd),wLo=hex(o0.park?0x3f3632:0xb4b3ad),kick=hex(0x4a4d50),ceil=hex(o0.main?0x9a8b76:0x8d8478),ceilD=hex(o0.main?0x8f806c:0x7f776c),post=hex(o0.park?0x37302d:0x7d8387),lamp=[1,1,.96];
  const probe=(a,b,s)=>at(a,s*HW,0).sub(at(a,0,0)).setY(0).normalize();
  let poster=0;
  for(let i=0;i<N-1;i++){const a=q[i],b=q[i+1],L=b.s-a.s;
   // zemin (asfalt), tavan, çatı
   flo.quad(at(a,-HW-.1,0),at(b,-HW-.1,0),at(b,HW+.1,0),at(a,HW+.1,0),W1,null,[[a.s/4,0],[b.s/4,0],[b.s/4,2.35],[a.s/4,2.35]],UP);
   inn.quad(at(a,-HW-.1,H),at(b,-HW-.1,H),at(b,HW+.1,H),at(a,HW+.1,H),i&1?ceil:ceilD,null,null,DN);
   ext.quad(at(a,-RO,H+.18),at(b,-RO,H+.18),at(b,0,H+.42),at(a,0,H+.42),white,null,null,UP);ext.quad(at(a,0,H+.42),at(b,0,H+.42),at(b,RO,H+.18),at(a,RO,H+.18),white,null,null,UP);
   ext.quad(at(a,-RO,H+.02),at(b,-RO,H+.02),at(b,RO,H+.02),at(a,RO,H+.02),roofS,null,null,DN);
   ext.quad(at(a,-HW-.2,-.35),at(b,-HW-.2,-.35),at(b,HW+.2,-.35),at(a,HW+.2,-.35),beam,null,null,DN);
   for(const s of [-1,1]){const o=probe(a,b,s),io=o.clone().negate(),n=s*HW,nO=s*(HW+.16);
    ext.quad(at(a,s*RO,H+.02),at(b,s*RO,H+.02),at(b,s*RO,H+.18),at(a,s*RO,H+.18),roofS,null,null,o);
    ext.quad(at(a,nO,-.35),at(b,nO,-.35),at(b,nO,.05),at(a,nO,.05),beam,null,null,o);
    // duvar: her 5 bölmenin biri açık (şantiyeye bakış, tel örgü), diğerleri kapalı; kısa köşe bölmeleri hep kapalı
    const pk=o0.park,h1=pk?1.15:1.05,h2=pk?2.95:2.45,open=pk?L>.6:L>2.4&&(i+(s>0?2:0))%5===3,parts=open?[[0,h1],[h2,H]]:[[0,H]];if(pk){const X=n-s*.07;inn.bar(at(a,X,.88),at(b,X,.88),.028,hex(0xa9a7a2));}
    for(const [h0,h3] of parts){ext.quad(at(a,nO,h0),at(b,nO,h0),at(b,nO,h3),at(a,nO,h3),wallO,null,null,o);
     const lo=h0<.1?.28:h0;if(h0<.1)inn.quad(at(a,n,0),at(b,n,0),at(b,n,.28),at(a,n,.28),kick,null,null,io);
     inn.quad(at(a,n,lo),at(b,n,lo),at(b,n,h3),at(a,n,h3),h0>1?wIn:wLo,wIn,null,io);}
    if(open){for(const h of [h1,h2])inn.quad(at(a,n,h),at(b,n,h),at(b,nO,h),at(a,nO,h),post,null,null,h<2?UP:DN);
     net.quad(at(a,s*(HW+.08),h1),at(b,s*(HW+.08),h1),at(b,s*(HW+.08),h2),at(a,s*(HW+.08),h2),W1,null,[[0,0],[L/1.4,0],[L/1.4,1],[0,1]],o);}
    else if(L>2.4&&(i+(s>0?1:0))%3===0){const k=o0.main?(poster++)%4:1+(poster++)%3,X=k*256,m=t=>{const c=(1-t)/2,f=v=>({u:a.u+(b.u-a.u)*v,w:a.w+(b.w-a.w)*v,mu:a.mu+(b.mu-a.mu)*v,mw:a.mw+(b.mw-a.mw)*v,z:a.z+(b.z-a.z)*v});return [f(c),f(1-c)];},[p0,p1]=m(1.3/L),nn=s*(HW-.03),l=s>0;   // pano 1,3 × 1,95 m, yazı içeriden düz okunur
     const A=l?p1:p0,B=l?p0:p1;sig.quad(at(A,nn,.65),at(B,nn,.65),at(B,nn,2.6),at(A,nn,2.6),W1,null,uvR(X,544,X+256,928),io);
     inn.quad(at(p0,s*(HW-.015),.58),at(p1,s*(HW-.015),.58),at(p1,s*(HW-.015),2.67),at(p0,s*(HW-.015),2.67),kick,null,null,io);}
    // dikme + dış ayak
    inn.bar(at(a,s*(HW-(pk?-.02:.06)),0),at(a,s*(HW-(pk?-.02:.06)),H),pk?.1:.05,post);
    if(i%2===0){const gu=a.u+a.mu*s*(HW),gw=a.w+a.mw*s*(HW),gz=Math.max(g(gu,gw),-4.35);if(a.z-.35-gz>.25){ext.bar(at(a,s*HW,-.35),W(gu,gw,gz-.1),.09,steel);
      if(a.z-gz>2.2&&i+2<N){const c=q[i+2];ext.bar(W(gu,gw,gz+.2),at(c,s*HW,-.4),.035,steel);}}}}
   inn.bar(at(a,-HW,H-.08),at(a,HW,H-.08),o0.park?.11:.06,post);
   // iki sıra LED çizgi
   if(L>1.6&&!o0.park)for(const n of [-o0.led,o0.led]){const f=v=>({u:a.u+(b.u-a.u)*v,w:a.w+(b.w-a.w)*v,mu:a.mu,mw:a.mw,z:a.z+(b.z-a.z)*v}),p=f(.2),r=f(.8);inn.quad(at(p,n-.09,H-.05),at(r,n-.09,H-.05),at(r,n+.09,H-.05),at(p,n+.09,H-.05),lamp,null,null,DN);}
  }
  // asılı tabelalar: gidiş yönünde kalan mesafe, dönüş yönünde Innenstadt
  const hang=(s,uvF,uvB,wd)=>{let i=1;while(i<N-1&&q[i].s<s)i++;const a=q[i-1],b=q[i],k=(s-a.s)/(b.s-a.s),p={u:a.u+(b.u-a.u)*k,w:a.w+(b.w-a.w)*k,z:a.z+(b.z-a.z)*k},l=Math.hypot(b.u-a.u,b.w-a.w);p.mu=-(b.w-a.w)/l;p.mw=(b.u-a.u)/l;
   const h=wd/8,fw=at(b,0,0).sub(at(a,0,0)).setY(0).normalize(),bk=fw.clone().negate(),z1=H-.12,z=z1-h,pt=(n,zz,d)=>at(p,n,zz).addScaledVector(fw,d),r=W(p.u+p.mu,p.w+p.mw,0).sub(W(p.u,p.w,0)),rt=new THREE.Vector3().crossVectors(fw,UP),sg=r.dot(rt)>0?1:-1,hw=wd/2;   // sg: +n gidiş yönünde sağda mı
   sig.quad(pt(-sg*hw,z,-.05),pt(sg*hw,z,-.05),pt(sg*hw,z1,-.05),pt(-sg*hw,z1,-.05),W1,null,uvF,bk);sig.quad(pt(sg*hw,z,.05),pt(-sg*hw,z,.05),pt(-sg*hw,z1,.05),pt(sg*hw,z1,.05),W1,null,uvB,fw);};
  DIST.forEach((d,i)=>{const s=q.len-d;if(s>2&&(o0.main||d===50))hang(s,uvR(0,i*64,512,i*64+64),o0.main?uvR(512,0,1024,64):uvR(0,952,512,1016),o0.main?4.2:3);});
  // peron ucundaki ağız: yön tabelası
  {const a=q[N-1],b=q[N-2],fw=at(a,0,0).sub(at(b,0,0)).setY(0).normalize(),r=W(a.u+a.mu,a.w+a.mw,0).sub(W(a.u,a.w,0)),sg=r.dot(new THREE.Vector3().crossVectors(fw,UP))>0?-1:1,hw=o0.main?3:1.8,h=hw/4,pt=(n,z)=>at(a,n,z).addScaledVector(fw,.06);
   if(!o0.main){sig.quad(pt(-sg*hw,H-h-.05),pt(sg*hw,H-h-.05),pt(sg*hw,H-.05),pt(-sg*hw,H-.05),W1,null,o0.main?uvR(512,952,1024,1016):uvR(0,952,512,1016),fw);
   ext.quad(at(a,-hw,H-h-.05),at(a,hw,H-h-.05),at(a,hw,H-.05),at(a,-hw,H-.05),beam,null,null,fw.clone().negate());}   // Südsteg ağzında levha yok (video)
   for(const s of [-1,1])ext.quad(at(a,s*HW,-.35),at(a,s*(HW+.16),-.35),at(a,s*(HW+.16),H+.1),at(a,s*HW,H+.1),post,null,null,fw);
   ext.quad(at(a,-RO,H),at(a,RO,H),at(a,RO,H+.3),at(a,-RO,H+.3),roofS,null,null,fw);}
  // ağız: büyük tabela + Bauzaun şakası
  {const a=q[0],b=q[1],fw=at(b,0,0).sub(at(a,0,0)).setY(0).normalize(),bk=fw.clone().negate(),UPv=UP,r=W(a.u+a.mu,a.w+a.mw,0).sub(W(a.u,a.w,0)),sg=r.dot(new THREE.Vector3().crossVectors(fw,UPv))>0?1:-1,pt=(n,z)=>at(a,n,z).addScaledVector(fw,-.12);
   const sw=o0.sign,sh=H+.1+sw/4,V=o0.main?64:448;sig.quad(pt(-sg*sw,H+.1),pt(sg*sw,H+.1),pt(sg*sw,sh),pt(-sg*sw,sh),W1,null,uvR(512,V,1024,V+64),bk);
   ext.quad(at(a,-sw,H+.1),at(a,sw,H+.1),at(a,sw,sh),at(a,-sw,sh),beam,null,null,fw);
   for(const s of [-1,1])ext.quad(at(a,s*HW,-.35),at(a,s*(HW+.16),-.35),at(a,s*(HW+.16),H+.1),at(a,s*HW,H+.1),post,null,null,bk);
   ext.quad(at(a,-RO,H),at(a,RO,H),at(a,RO,H+.3),at(a,-RO,H+.3),roofS,null,null,bk);
   if(o0.park){ext.quad(pt(-sg*2.3,H+.75),pt(sg*2.3,H+.75),pt(sg*2.3,H+1.35),pt(-sg*2.3,H+1.35),hex(0xf0b323),null,null,bk);}
   if(o0.main){const n0=sg*(HW+.3),n1=sg*(HW+3.5);sig.quad(pt(n0,.9),pt(n1,.9),pt(n1,1.7),pt(n0,1.7),W1,null,uvR(512,256,1024,384),bk);ext.quad(at(a,n0,.9),at(a,n1,.9),at(a,n1,1.7),at(a,n0,1.7),beam,null,null,fw);for(const n of [n0,n1])ext.bar(at(a,n,-.4),at(a,n,1.9),.04,steel);}}
  {const a=q[0],b=q[1],l=Math.hypot(b.u-a.u,b.w-a.w),du=(b.u-a.u)/l,dw=(b.w-a.w)/l,P=(t,n,z)=>W(a.u-du*t+a.mu*n,a.w-dw*t+a.mw*n,z),z=a.z,c=hex(0x9d9b95),e=hex(0x85837e);
   ext.quad(P(0,-HW,z),P(o0.apron,-HW,z),P(o0.apron,HW,z),P(0,HW,z),c,null,null,UP);
   for(const s of [-1,1])ext.quad(P(0,s*HW,z),P(o0.apron,s*HW,z),P(o0.apron,s*HW,z-1.2),P(0,s*HW,z-1.2),e,null,null,P(3,s*9,z).sub(P(3,0,z)));
   ext.quad(P(o0.apron,-HW,z),P(o0.apron,HW,z),P(o0.apron+.8,HW,z-.5),P(o0.apron+.8,-HW,z-.5),c,null,null,UP);}
  // yön çizgisi: Südsteg'de kesintisiz açık yeşil (k280, k282), Schlossgartensteg'de açık oluklu şerit
  if(o0.main)for(let i=0;i<N-1;i++)inn.quad(at(q[i],-.11,.012),at(q[i+1],-.11,.012),at(q[i+1],.11,.012),at(q[i],.11,.012),hex(0xb9d67a),null,null,UP);
  else if(!o0.park)for(let i=0;i<N-1;i++)for(const n of [-.16,-.08,0,.08,.16])inn.quad(at(q[i],n-.022,.012),at(q[i+1],n-.022,.012),at(q[i+1],n+.022,.012),at(q[i],n+.022,.012),hex(0xe6e4dc),null,null,UP);
 }

 /* sol taraf: Heilbronner Straße boyunca açık yol (asfalt bant araziye serilir), Bauzaun ve yön levhaları */
 function nordweg(A){const {ext,flo,sig,inn}=A,q=[],R=NWEG;let s=0;
  for(let i=0;i<R.length;i++){const p0=R[Math.max(0,i-1)],p1=R[Math.min(R.length-1,i+1)],l=Math.hypot(p1[0]-p0[0],p1[1]-p0[1]);q.push({u:R[i][0],w:R[i][1],mu:-(p1[1]-p0[1])/l,mw:(p1[0]-p0[0])/l});}
  const f=[];for(let i=0;i<q.length-1;i++){const a=q[i],b=q[i+1],n=Math.max(1,Math.round(Math.hypot(b.u-a.u,b.w-a.w)/2));for(let k=0;k<n;k++){const v=k/n;f.push({u:a.u+(b.u-a.u)*v,w:a.w+(b.w-a.w)*v,mu:a.mu+(b.mu-a.mu)*v,mw:a.mw+(b.mw-a.mw)*v});}}f.push(q[q.length-1]);
  const V=(p,n,z)=>{const u=p.u+p.mu*n,w=p.w+p.mw*n;return W(u,w,g(u,w)+z);},hf=1.9;
  for(let i=0;i<f.length-1;i++){const a=f[i],b=f[i+1],L=Math.hypot(b.u-a.u,b.w-a.w),s1=s+L;
   for(const [n0,n1] of [[-hf,0],[0,hf]])flo.quad(V(a,n0,.07),V(b,n0,.07),V(b,n1,.07),V(a,n1,.07),W1,null,[[s/4,(n0+hf)/4],[s1/4,(n0+hf)/4],[s1/4,(n1+hf)/4],[s/4,(n1+hf)/4]],UP);
   for(const n of [-.08,0,.08])inn.quad(V(a,n-.022,.085),V(b,n-.022,.085),V(b,n+.022,.085),V(a,n+.022,.085),hex(0xe6e4dc),null,null,UP);
   s=s1;}
  // Bauzaun şantiye tarafında (yürüyüş yönünün sağı); köşeden kapalı geçide kadar
  const sd=(()=>{const a=f[20],b=f[21],r=W(a.u+a.mu,a.w+a.mw,0).sub(W(a.u,a.w,0)),fw=W(b.u,b.w,0).sub(W(a.u,a.w,0)).normalize();return r.dot(new THREE.Vector3().crossVectors(fw,UP))>0?1:-1;})();
  const F=f.filter(p=>p.u<-203&&p.w<-4&&p.w>-141),pan=hex(0xdfe2e3),pan2=hex(0xcfd4d6),red=hex(0xb5322b);let k=0;
  for(let i=0;i<F.length-1;i++){const a=F[i],b=F[i+1],n=sd*2.5,pa=[a.u+a.mu*n,a.w+a.mw*n],pb=[b.u+b.mu*n,b.w+b.mw*n],o=V(a,0,0).sub(V(a,n,0)).setY(0).normalize(),c=k++%2?pan:pan2;S.walls.push([pa,pb]);
   for(const sg of [1,-1]){const oo=o.clone().multiplyScalar(sg),e=sg*.03,q4=(z0,z1,col)=>ext.quad(V(a,n,z0).addScaledVector(o,e),V(b,n,z0).addScaledVector(o,e),V(b,n,z1).addScaledVector(o,e),V(a,n,z1).addScaledVector(o,e),col,null,null,oo);q4(-.1,1.85,c);q4(1.85,2.02,red);}
   ext.bar(V(a,n,-.2),V(a,n,2.1),.045,steelC);
   if(i%9===4){const X=(1+(k/9|0)%3)*256,L=Math.hypot(b.u-a.u,b.w-a.w),m=v=>V({u:a.u+(b.u-a.u)*v,w:a.w+(b.w-a.w)*v,mu:a.mu,mw:a.mw},n,0).addScaledVector(o,.07),A0=m(.5-.52/L),B0=m(.5+.52/L),rt=new THREE.Vector3().crossVectors(o.clone().negate(),UP),fl=B0.clone().sub(A0).dot(rt)>0,l=fl?A0:B0,rr=fl?B0:A0,up=(p,z)=>p.clone().setY(p.y+z);
     sig.quad(up(l,.25),up(rr,.25),up(rr,1.8),up(l,1.8),W1,null,uvR(X,544,X+256,928),o);}}
  // direkli levhalar: (fu,fw) = okuyanın baktığı yön (yerel u,w)
  const post=(u,w,fu,fw,V0,wd)=>{const z=g(u,w),c=W(u,w,z),d=W(u+fu,w+fw,z).sub(c).normalize(),rt=new THREE.Vector3().crossVectors(d,UP),h=wd/8,bk=d.clone().negate(),pt=(n,zz,e)=>c.clone().addScaledVector(rt,n).addScaledVector(d,e).setY(z+zz);
   sig.quad(pt(-wd/2,2.45,-.05),pt(wd/2,2.45,-.05),pt(wd/2,2.45+h,-.05),pt(-wd/2,2.45+h,-.05),W1,null,uvR(512,V0,1024,V0+64),bk);ext.quad(pt(-wd/2,2.45,-.02),pt(wd/2,2.45,-.02),pt(wd/2,2.45+h,-.02),pt(-wd/2,2.45+h,-.02),beamC,null,null,d);
   for(const n of [-wd/2+.15,wd/2-.15])ext.bar(pt(n,-.2,0),pt(n,2.45+h,0),.04,steelC);};
  post(-128,11,-1,0,192,3.4);post(-203,1.2,-1,0,384,3.4);post(-216,-60,0,-1,192,3.4);post(-216,-125,0,-1,192,3.4);}

 const WK=-182.5,WW=-174.7;   // WK: peronların başladığı çizgi (JSON u ≈ 0,8) · WW: şantiye duvarı (Querbahnsteig 6,8 m + kolon payı)
 function head(HZ,A){const {ext,flo,inn}=A,steel=steelC,beam=beamC;
  const rail=(a,b)=>{const L=Math.hypot(b[0]-a[0],b[1]-a[1]),m=Math.max(1,Math.round(L/1.6)),p=(t,z)=>W(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,HZ+z);ext.bar(p(0,1.05),p(1,1.05),.045,steel);ext.bar(p(0,.55),p(1,.55),.025,steel);for(let i=0;i<=m;i++)ext.bar(p(i/m,0),p(i/m,1.05),.03,steel);};
  const slab=(u0,u1,w0,w1)=>flo.quad(W(u0,w0,HZ-.005),W(u1,w0,HZ-.005),W(u1,w1,HZ-.005),W(u0,w1,HZ-.005),W1,null,[[u0/4,w0/4],[u1/4,w0/4],[u1/4,w1/4],[u0/4,w1/4]],UP);
  const skirt=(a,b,o)=>ext.quad(W(a[0],a[1],HZ-1.6),W(b[0],b[1],HZ-1.6),W(b[0],b[1],HZ-.01),W(a[0],a[1],HZ-.01),beam,null,null,W(a[0]+o[0],a[1]+o[1],0).sub(W(a[0],a[1],0)));
  slab(-119.8,28.4,WK,WW);slab(28.4,39.1,WK,-168.5);slab(39.1,46.4,WK,-177.9);slab(34.7,46.4,-185.2,WK);
  const um=HBF.platforms.map(p=>p.u);const kn=um.map((m,k)=>HBF_OBEN.kenar(k,1.5).map(v=>hbfToLocal(...HBF_OBEN.xy(1.5,v))[0]));   // korkuluk yalnız ray çukurlarının önünde
  for(let k=0;k+1<um.length;k++){const a=kn[k][1]+.1,b=kn[k+1][0]-.1,c=(a+b)/2;if(!k)rail([a,WK+.12],[b,WK+.12]);else{const m=hbfToLocal(...HBF_OBEN.xy(4,10+20*k))[0];if(m-3.95-a>.25)rail([a,WK+.12],[m-3.95,WK+.12]);if(b-m-3.95>.25)rail([m+3.95,WK+.12],[b,WK+.12]);}}   // ortada kiosk (hbf_oben_schilder.js)
  rail([-119.7,WK+.12],[kn[0][0]-.1,WK+.12]);rail([34.8,WK-.2],[34.8,-185.1]);rail([34.8,-185.1],[46.2,-185.1]);
  skirt([-119.8,WK],[34.7,WK],[0,-1]);skirt([34.7,-185.2],[46.4,-185.2],[0,-1]);skirt([34.7,WK],[34.7,-185.2],[-1,0]);skirt([28.4,-168.5],[39.1,-168.5],[0,1]);
  // şantiye duvarı (k300–k314): altta afişli kapalı pano, üstte kahverengi çerçeveli sütlü pencereler. ANNAHME: bölme boyu 3,2 m, yükseklik 5 m, afişler nötr renk
  const br=hex(0x5a4335),milk=hex(0xe9e7df),lo=hex(0x3e4a44),P5=[0x35503f,0x7a4a2e,0x2f5672,0xb9b4a6,0x4b6b4a,0x8a3a32,0xc9a24a],dark=hex(0x2c3335);
  const wand=(a,b,z1)=>{const L=Math.hypot(b[0]-a[0],b[1]-a[1]),m=Math.max(1,Math.round(L/3.2)),d=[(b[0]-a[0])/L,(b[1]-a[1])/L],nn=[-d[1],d[0]],V=(t,o,z)=>W(a[0]+d[0]*t+nn[0]*o,a[1]+d[1]*t+nn[1]*o,HZ+z),io=V(0,1,0).sub(V(0,0,0)),oo=io.clone().negate();
   for(let i=0;i<m;i++){const t0=L*i/m,t1=L*(i+1)/m;
    inn.quad(V(t0,0,0),V(t1,0,0),V(t1,0,2.75),V(t0,0,2.75),lo,null,null,io);
    if(m>2&&i%3<2)inn.quad(V(t0+(i%3?0:.25),.03,.45),V(t1-(i%3?.25:0),.03,.45),V(t1-(i%3?.25:0),.03,2.45),V(t0+(i%3?0:.25),.03,2.45),hex(P5[(i/3|0)%7]),null,null,io);
    if(z1>3.2)inn.quad(V(t0,0,2.75),V(t1,0,2.75),V(t1,0,z1),V(t0,0,z1),milk,null,null,io);
    ext.quad(V(t0,-.14,-1.6),V(t1,-.14,-1.6),V(t1,-.14,z1),V(t0,-.14,z1),br,null,null,oo);
    inn.bar(V(t0,.03,0),V(t0,.03,z1),.06,br);if(z1>3.2)inn.bar(V((t0+t1)/2,.02,2.75),V((t0+t1)/2,.02,z1),.04,br);}
   for(const z of z1>3.2?[2.75,3.9,z1]:[z1])inn.bar(V(0,.03,z),V(L,.03,z),.06,br);inn.quad(V(0,.035,0),V(L,.035,0),V(L,.035,.2),V(0,.035,.2),dark,null,null,io);};
  wand([28.4,WW],[-119.8,WW],5);wand([28.4,-168.5],[28.4,WW],3.3);wand([39.1,-168.5],[28.4,-168.5],3.3);
  // Vorraum çatısı (DOP20: beyaz)
  {const z=HZ+3.3,wh=hex(0xe9ebec);ext.quad(W(28.2,-178.2,z+.2),W(39.2,-178.2,z+.2),W(39.2,-168.2,z+.2),W(28.2,-168.2,z+.2),wh,null,null,UP);inn.quad(W(28.2,-178.2,z),W(39.2,-178.2,z),W(39.2,-168.2,z),W(28.2,-168.2,z),hex(0x9a8b76),null,null,DN);
   ext.quad(W(28.2,-178.2,z),W(39.2,-178.2,z),W(39.2,-178.2,z+.2),W(28.2,-178.2,z+.2),wh,null,null,W(0,-1,0).sub(W(0,0,0)));for(const u of [31,34,37])inn.quad(W(u,-176,z-.04),W(u+.18,-176,z-.04),W(u+.18,-171,z-.04),W(u,-171,z-.04),[1,1,.96],null,null,DN);
   // Südsteg çizgisi: Querbahnsteig'dan sağa, sonra sola
   const G=hex(0xb9d67a),L=[[-119,-179.2],[33.5,-179.2],[33.5,-173.2],[39,-173.2]];for(let i=0;i<3;i++){const [a,b]=[L[i],L[i+1]],l=Math.hypot(b[0]-a[0],b[1]-a[1]),d=[(b[0]-a[0])/l*.11,(b[1]-a[1])/l*.11];inn.quad(W(a[0]-d[0]-d[1],a[1]-d[1]+d[0],HZ+.012),W(b[0]+d[0]-d[1],b[1]+d[1]+d[0],HZ+.012),W(b[0]+d[0]+d[1],b[1]+d[1]-d[0],HZ+.012),W(a[0]-d[0]+d[1],a[1]-d[1]-d[0],HZ+.012),G,null,null,UP);}}
  // InfoTurm (kırmızı, 26 m; yer DOP20/OSM). ANNAHME: çerçeve biçimi
  {const c=[53,-192],h=26,hu=5.2,hw=5.6,rd=hex(0x9c2a22),gl=hex(0x3a4650),z0=Math.min(g(c[0],c[1]),HZ-1)-.3,zt=HZ+h,V=(u,w,z)=>W(c[0]+u,c[1]+w,z);
   for(let k=0;k<4;k++){const s=[[-1,-1],[1,-1],[1,1],[-1,1]],a=s[k],b=s[(k+1)%4],o=V(a[0]+b[0],a[1]+b[1],0).sub(V(0,0,0));
    ext.quad(V(a[0]*hu,a[1]*hw,z0),V(b[0]*hu,b[1]*hw,z0),V(b[0]*hu,b[1]*hw,HZ+3.6),V(a[0]*hu,a[1]*hw,HZ+3.6),rd,null,null,o);
    ext.quad(V(a[0]*hu*.9,a[1]*hw*.9,HZ+3.6),V(b[0]*hu*.9,b[1]*hw*.9,HZ+3.6),V(b[0]*hu*.9,b[1]*hw*.9,zt-1.1),V(a[0]*hu*.9,a[1]*hw*.9,zt-1.1),gl,null,null,o);
    ext.bar(V(a[0]*hu,a[1]*hw,z0),V(a[0]*hu,a[1]*hw,zt),.28,rd);
    for(let z=HZ+3.6,i=0;z<=zt+.1;z+=(h-3.6)/6,i++){ext.bar(V(a[0]*hu,a[1]*hw,z),V(b[0]*hu,b[1]*hw,z),.16,rd);if(i<6)ext.bar(V(a[0]*hu,a[1]*hw,z),V(b[0]*hu,b[1]*hw,z+(h-3.6)/6),.08,rd);}}
   ext.quad(V(-hu,-hw,zt-1.1),V(hu,-hw,zt-1.1),V(hu,hw,zt-1.1),V(-hu,hw,zt-1.1),hex(0x8b9096),null,null,UP);}
 }

 function finish(A){const {ext,inn,flo,sig,net}=A;
  // --- malzemeler: iç yüzeyler sabit yapay ışık (gündüz/gece aynı), dış yüzeyler güneş + gölge
  const at1=tex(1024,1024,drawAtlas),fl=tex(256,256,(x,w,h)=>{x.fillStyle='#77777a';x.fillRect(0,0,w,h);for(let i=0;i<5200;i++){const v=90+Math.random()*70|0;x.fillStyle='rgba('+v+','+v+','+(v+2)+',.55)';x.fillRect(Math.random()*w,Math.random()*h,1.6,1.6);}x.fillStyle='rgba(225,225,220,.9)';},true),
   nt=tex(128,128,(x,w,h)=>{x.clearRect(0,0,w,h);x.strokeStyle='rgba(120,126,130,.95)';x.lineWidth=2;for(let i=0;i<=8;i++){x.beginPath();x.moveTo(i*16,0);x.lineTo(i*16,h);x.stroke();}x.lineWidth=2.4;for(let i=0;i<=4;i++){x.beginPath();x.moveTo(0,i*32);x.lineTo(w,i*32);x.stroke();}},true);
  const B=o=>new THREE.MeshBasicMaterial(Object.assign({vertexColors:true},o||{}));
  ext.mesh(new THREE.MeshLambertMaterial({vertexColors:true}),'hbf-fernwanderweg',true);
  inn.mesh(B({color:0xb9b9b4}),'hbf-tunel-ic');flo.mesh(B({map:fl,color:0xb4b4b4}),'hbf-tunel-zemin');sig.mesh(B({map:at1,color:0xd8d8d8}),'hbf-tunel-tabela');
  net.mesh(B({map:nt,transparent:true,alphaTest:.25,side:THREE.DoubleSide}),'hbf-tunel-tel');}

 /* kuruluş: hbf.js modeli hazır olunca · kamera: tünelde ve saçak altında içeride kalır */
 let n=0;const prev=scene.onBeforeRender,T=new THREE.Vector3();
 scene.onBeforeRender=function(r,s,cam){if(prev)prev.apply(this,arguments);if(cam!==camera||typeof P==='undefined')return;
  if(!S.ready){if((n++%30)===0){try{build();}catch(e){console.error('Hbf Gleise',e);S.ready=true;}}return;}
  if(typeof CUTSCENE!=='undefined'&&CUTSCENE.active)return;
  const hz=hero.position.y,cur=surf(P.x,P.y,hz);
  if(cur&&cur.s.tun!=null){const mo=TUN[cur.s.tun].R[0],nm=(X,Y)=>{const [u,w]=loc(X,Y);return Math.hypot(u-mo[0],w-mo[1])<8;};T.set(P.x,hz+1.55,-P.y);let dx=cam.position.x-T.x,dz=cam.position.z-T.z;const d=Math.hypot(dx,dz)||1;dx/=d;dz/=d;
   const md=Math.min(6,d);let k=.6;for(let t=.6;t<=md;t+=.3){const X=T.x+dx*t,Y=-(T.z+dz*t),q=surf(X,Y,hz);if(!q){if(!nm(X,Y))break;}else{const e=surf(X+dx*.3,Y-dz*.3,hz);if(!e&&!nm(X,Y))break;}k=t;}
   const top=hz+H-.45;cam.position.set(T.x+dx*k,Math.max(hz+1.0,Math.min(top,T.y+Math.max(0,cam.position.y-T.y)*k/d)),T.z+dz*k);cam.lookAt(T);cam.updateMatrixWorld();return;}
  // peron saçağının altında kamera çatının üstünde kalmasın: yükseklik ve yatay mesafe sınırlanır
  if(Math.abs(hz-HBF.platforms[0].z)>.5)return;
  const l=loc(P.x,P.y);if(l[1]>-167||l[1]<-431||l[0]<-122||l[0]>47)return;
  // salonda tavan yüksek: baş kısımda makas altı, kutuda kiriş altı, eski saçakta 3,6 m; oyuncunun ve kameranın yerinden alçak olanı
  const tv=q=>{const u=-181.5-q;return u<13?4.9:u<80?5.6:3.6;},top=hz+Math.min(tv(l[1]),tv(loc(cam.position.x,-cam.position.z)[1]));if(cam.position.y<=top)return;
  T.set(P.x,hz+1.5,-P.y);const dx=cam.position.x-T.x,dz=cam.position.z-T.z,d=Math.hypot(dx,dz),k=d>9?9/d:1;
  cam.position.set(T.x+dx*k,top,T.z+dz*k);cam.lookAt(T);cam.updateMatrixWorld();if(typeof HIZ!=='undefined'&&HIZ.cullInstances)HIZ.cullInstances();};
 return S;})();
