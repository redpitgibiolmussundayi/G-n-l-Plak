/* Hbf (oben): Südsteg çıkışı (Vorraum), Querbahnsteig çizgileri, tabelalar, kiosklar. hbf_halle.js'ten SONRA yüklenir.
   KAYNAK: Eren'in videosu (28.12.2026, 71 kare; Südsteg → Vorraum → Querbahnsteig → Gleis 14), PDF s. 13–16. Kareler doku olarak kullanılmadı.
   Yazı boyu: video karesinden tutamağa (≈0,9 m) göre ölçüldü: "AUSSTELLUNG" büyük harf ≈ 0,42 m, satır aralığı ≈ 0,52 m.
   YAZI TİPİ: sergi yazısı = Stick No Bills (OFL, videodakine çok yakın şablon yazı) · istasyon = Inter (OFL; DB'nin kendi yazı tipi lisanslı, kullanılmadı). Logo yok.
   ANNAHME: videoda okunmayan küçük satırlar (asılı tabelaların ikinci satırları), kiosk ölçüsü 8 × 6,5 m, "350 m" (daire yazısı bulanık; köprü 339 m). */
(function(){
'use strict';
const PX=146,F1='HbfStencil',F2='HbfText',navy='#1a1f5c',WHITE=[1,1,1];
const fonts=[[F1,'stick-no-bills-latin-600-normal','600'],[F2,'inter-latin-600-normal','600'],[F2,'inter-latin-500-normal','500']];
let bereit=false;Promise.all(fonts.map(([n,f,w])=>new FontFace(n,'url(assets/fonts/'+f+'.woff2)',{weight:w}).load().then(x=>document.fonts.add(x)))).catch(e=>console.warn('Hbf yazı tipi',e)).then(()=>{bereit=true;});
const hex=h=>[(h>>16&255)/255,(h>>8&255)/255,(h&255)/255];
const W=(u,w,z)=>{const p=hbfToWorld(u,w);return [p[0],z,-p[1]];};
const REG={};
function atlas(g){
 const reg=(k,x,y,w,h,fn)=>{g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.translate(x,y);fn(w,h);g.restore();REG[k]=[(x+1)/2048,1-(y+h-1)/2048,(x+w-1)/2048,1-(y+1)/2048];};
 // büyük harf yüksekliği piksel olarak verilir
 const T=(t,x,y,cap,col,o)=>{o=o||{};const f=o.f||F2,w=o.w||600;g.font=w+' 100px '+f+', Arial';const a=g.measureText('H').actualBoundingBoxAscent||72;g.font=(o.i?'italic ':'')+w+' '+(cap*100/a)+'px '+f+', Arial';g.fillStyle=col;g.textAlign=o.a||'left';g.textBaseline='alphabetic';g.fillText(t,x,y,o.m);return g.measureText(t).width;};
 const pfeil=(x,y,s,rot,lw,col)=>{g.save();g.translate(x,y);g.rotate(rot);g.strokeStyle=col;g.lineWidth=lw;g.lineCap='butt';g.lineJoin='miter';g.beginPath();g.moveTo(s/2,0);g.lineTo(-s/2+lw*.6,0);g.moveTo(-s*.05,-s*.46);g.lineTo(-s/2+lw*.3,0);g.lineTo(-s*.05,s*.46);g.stroke();g.restore();};   // rot 0 = sola
 const mensch=(x,y,h,col)=>{g.fillStyle=col;g.beginPath();g.arc(x,y-h*.9,h*.1,0,7);g.fill();g.fillRect(x-h*.12,y-h*.78,h*.24,h*.42);g.fillRect(x-h*.12,y-h*.4,h*.1,h*.4);g.fillRect(x+h*.02,y-h*.4,h*.1,h*.4);};
 const kreis=(x,y,r,bg,t,col)=>{g.fillStyle=bg;g.beginPath();g.arc(x,y,r,0,7);g.fill();T(t,x,y+r*.55,r*1.1,col,{a:'center'});};
 const ub=(x,y,s)=>{g.fillStyle='#14357f';g.fillRect(x,y,s,s);T('U',x+s/2,y+s*.84,s*.68,'#fff',{a:'center'});};
 // 1) Sergi duvarı, 14 × 2,5 m
 reg('expo',0,0,2044,365,(w,h)=>{const m=PX,Y=z=>h-(z-.15)*m;g.fillStyle='#e9e8e8';g.fillRect(0,0,w,h);const k='#1d1c20';
  T('AUSSTELLUNG',2.35*m,Y(2.02),.42*m,k,{f:F1});const r=T('RUND UM',2.35*m,Y(1.5),.42*m,k,{f:F1});T('STUTTGART 21',2.35*m,Y(.98),.42*m,k,{f:F1});
  T('EINGANG',2.35*m+r+.25*m,Y(1.76),.115*m,k,{f:F1});T('AN GLEIS 16',2.35*m+r+.25*m,Y(1.55),.115*m,k,{f:F1});
  g.strokeStyle=k;g.lineWidth=8;g.lineCap='round';g.beginPath();g.moveTo(.6*m,Y(2.45));g.quadraticCurveTo(.8*m,Y(2.1),1.2*m,Y(1.95));for(let i=0;i<5;i++){g.lineTo((1.2+i*.14)*m,Y(1.55+(i%2)*.4));}g.quadraticCurveTo(1.85*m,Y(1.1),2.3*m,Y(1.02));g.stroke();
  // yol şeması
  g.fillStyle=k;const X=8.2*m;g.beginPath();g.moveTo(X,Y(1.95));g.lineTo(X+.32*m,Y(2.45));g.lineTo(X+.32*m,Y(1.45));g.fill();g.beginPath();g.moveTo(X,Y(.75));g.lineTo(X+.32*m,Y(1.25));g.lineTo(X+.32*m,Y(.25));g.fill();
  g.lineCap='butt';g.lineWidth=.17*m;g.strokeStyle=k;g.beginPath();g.moveTo(X+.3*m,Y(2.0));g.lineTo(X+1.15*m,Y(2.0));g.lineTo(X+2.0*m,Y(.62));g.lineTo(X+3.6*m,Y(.62));g.stroke();
  for(const [x,z,a] of [[.65,.62,0],[1.2,.66,-.9],[1.85,1.75,-.9],[2.7,1.5,.2],[3.5,1.9,-.5]]){g.save();g.translate(X+x*m,Y(z));g.rotate(a);g.fillRect(-.17*m,-.12*m,.34*m,.24*m);g.restore();}
  g.fillStyle=k;for(let i=0;i<150;i++){const l=i%10===0?.2:i%5===0?.14:.09;g.fillRect((.7+i*.085)*m,h-4-l*m,3,l*m);}
  g.fillStyle='rgba(0,0,0,.13)';g.fillRect(0,Y(.9),w,3);});
 // 2) açık mavi yön duvarı, 9,3 × 2,5 m
 reg('blau',0,366,1358,365,(w,h)=>{const m=PX,Y=z=>h-(z-.15)*m;g.fillStyle='#a9c4d2';g.fillRect(0,0,w,h);g.fillStyle='#d79c80';g.beginPath();g.arc(0,h*.95,3.1*m,0,7);g.fill();g.fillStyle='#d9d5d8';g.beginPath();g.arc(0,h*1.05,2.75*m,0,7);g.fill();
  g.fillStyle='#d9835f';g.beginPath();g.moveTo(w,Y(1.5));g.lineTo(w-1.1*m,Y(.8));g.lineTo(w-.6*m,h);g.lineTo(w,h);g.fill();g.fillStyle='#c5d3d9';g.beginPath();g.moveTo(w,0);g.lineTo(w-.8*m,0);g.lineTo(w-1.5*m,Y(1.1));g.lineTo(w-1.1*m,Y(.8));g.lineTo(w,Y(1.5));g.fill();
  const k='#22344a';pfeil(3.75*m,Y(1.72),1.15*m,0,.11*m,k);
  const x=5.0*m,c=.15*m,g2='#7e98a6';g.strokeStyle='#fff';g.fillStyle='#fff';g.beginPath();g.arc(x,Y(2.13),.13*m,0,7);g.fill();g.fillStyle=k;g.beginPath();g.arc(x,Y(2.13),.05*m,0,7);g.fill();ub(x-.13*m,Y(1.86),.26*m);kreis(x,Y(1.33),.13*m,'#c9d23a','H','#2f6b2a');
  const L=(de,en,z)=>{const q=T(de,x+.28*m,Y(z),c,k);T(en,x+.28*m+q+.09*m,Y(z),c,g2,{w:500});};L('Innenstadt','City',2.06);L('U-Bahn','Underground',1.66);L('Busse','Buses',1.26);
  g.fillStyle='rgba(0,0,0,.16)';g.fillRect(0,Y(.9),w,3);});
 // 3) Shuttleservice afişi + H, 4,3 × 1,5 m
 reg('shuttle',1362,366,682,238,(w,h)=>{const a=w*.2;g.fillStyle='#eceae4';g.fillRect(0,0,a,h);g.fillStyle='#2f7d32';g.beginPath();g.arc(a/2,h*.33,46,0,7);g.fill();kreis(a/2,h*.33,39,'#e9dc3c','H','#2f7d32');g.fillStyle='#c8492b';g.fillRect(a,0,w-a,h);T('Shuttleservice',a+110,62,38,'#fff',{m:w-a-130});T('zum Hauptbahnhof',a+150,98,19,'#fff',{w:500});for(let i=0;i<6;i++)mensch(a*.45+i*38,h-8,96-(i%3)*10,i%2?'#f2a53a':'#f7c25a');T('STUTTGART 21',a+235,170,20,'#fff');});
 // 4) dolaplar, 10,4 × 2,05 m
 reg('fach',0,732,2044,400,(w,h)=>{g.fillStyle='#20242c';g.fillRect(0,0,w,h);const n=26,cw=w/n,C=['#22366f','#1c2c5e','#2a7f93','#3fa0a6','#e6e9ee','#24457f','#7fb7c4','#1b2550'];let s=7;const r=()=>(s=s*16807%2147483647)/2147483647;
  for(let i=0;i<n;i++){const k=[[4],[3],[2,2],[4],[3]][i%5].reduce((a,b)=>a+b,0);for(let j=0;j<k;j++){const y=6+j*(h-12)/k,H=(h-12)/k-5,c=C[(r()*C.length)|0];g.fillStyle=c;g.fillRect(i*cw+3,y,cw-6,H);g.fillStyle='rgba(255,255,255,.12)';g.fillRect(i*cw+3,y,cw-6,4);g.fillStyle='rgba(0,0,0,.35)';g.fillRect(i*cw+cw-16,y+H*.4,6,16);
    if(r()<.4){g.fillStyle=r()<.5?'#f2f4f6':'#e8b83a';g.fillRect(i*cw+16,y+H*.25,cw-44,H*.3);}if(r()<.25){g.fillStyle='#c9405a';g.fillRect(i*cw+16,y+H*.62,cw-50,H*.18);}}}});
 // 5) direk ekranı, kırmızı yan yüz, duvar afişi
 reg('bild',0,1134,256,506,(w,h)=>{g.fillStyle='#1238e8';g.fillRect(0,0,w,h);g.fillStyle='#27b4ee';g.beginPath();g.arc(188,48,38,0,7);g.fill();T('S21',188,58,22,'#fff',{a:'center'});g.fillStyle='#fff';g.fillRect(36,170,184,122);g.strokeStyle='#1238e8';g.lineWidth=6;g.strokeRect(100,196,54,70);T('Wegweiser',128,330,17,'#fff',{a:'center'});T('Gleise 1–16',128,362,15,'#fff',{a:'center',w:500});T('Hauptbahnhof',128,466,17,'#fff',{a:'center'});});
 reg('rot',258,1134,256,506,(w,h)=>{g.fillStyle='#cf3b2a';g.fillRect(0,0,w,h);g.fillStyle='#eab53b';g.fillRect(62,20,134,34);T('Gleisplan',129,44,15,'#222',{a:'center'});g.fillStyle='#f1efec';g.fillRect(62,56,134,430);for(let i=0;i<12;i++){g.fillStyle='#8a8f96';g.fillRect(62,56+i*36,134,2);T('Gleis '+(i+1),72,80+i*36,12,'#23262b',{w:500});}});
 reg('weg',516,1134,256,506,(w,h)=>{g.fillStyle='#e8ebeb';g.fillRect(0,0,w,h);pfeil(128,96,120,Math.PI,13,'#23262b');kreis(128,236,30,'#408335','S','#fff');T('S-Bahn',128,312,22,'#23262b',{a:'center'});T('Gleis 101/102',128,346,15,'#23262b',{a:'center',w:500});});
 // 6) zemin: kırmızı daire Ø 1,4 m, yeşil levha
 reg('kreis',774,1134,400,400,(w,h)=>{g.clearRect(0,0,w,h);g.fillStyle='#c4423d';g.beginPath();g.arc(200,200,198,0,7);g.fill();const c='#efe6e4';pfeil(200,108,130,Math.PI/2,24,c);for(const x of [62,90,310,338])mensch(x,196,62,c);T('ca. 350 m bis zum',200,232,17,c,{a:'center'});T('Bahnhofsvorplatz',200,264,19,c,{a:'center'});T('approx. 350 m to the',200,296,16,c,{a:'center',w:500,i:1});T('station square',200,324,16,c,{a:'center',w:500,i:1});});
 reg('platte',1178,1134,480,130,(w,h)=>{g.fillStyle='#b3c981';g.fillRect(0,0,w,h);const k='#39442a';pfeil(150,66,64,-Math.PI/2,9,k);kreis(48,64,20,'#8ca45c','S',k);T('Züge',84,112,14,k);pfeil(300,66,64,Math.PI/2,9,k);T('S  U  H',350,62,20,k);T('Innenstadt',350,100,15,k,{w:500});});
 // 7) asılı tabelalar (lacivert, beyaz yazı)
 const tafel=(w,h)=>{g.fillStyle=navy;g.fillRect(0,0,w,h);};
 reg('t2',1178,1268,700,300,(w,h)=>{tafel(w,h);T('Reisezentrum · Information',90,62,24,'#fff');T('DB Travel Centre · Information',90,98,16,'#c6cbea',{w:500});mensch(34,98,66,'#fff');mensch(60,98,66,'#fff');g.fillStyle='#c6cbea';g.fillRect(20,150,w-40,2);pfeil(48,214,50,0,8,'#fff');T('Ausgang Europaviertel',90,222,26,'#fff');T('Exit',90,258,16,'#c6cbea',{w:500});g.fillStyle='#f2f3f5';g.fillRect(500,182,92,60);T('1–14',546,224,24,navy,{a:'center'});});
 reg('t1',0,1642,1120,160,(w,h)=>{tafel(w,h);pfeil(56,80,74,-Math.PI/2,10,'#fff');T('Zu den Zügen',120,72,36,'#fff');T('To the trains',120,122,22,'#c6cbea',{w:500});g.fillStyle='#f2f3f5';g.fillRect(470,26,190,76);T('1–16',565,82,40,navy,{a:'center'});mensch(720,132,92,'#fff');mensch(756,132,92,'#fff');pfeil(1050,80,60,-Math.PI/2,9,'#fff');T('Information',830,92,24,'#fff');});
 reg('t3',0,1806,1600,112,(w,h)=>{tafel(w,h);pfeil(46,56,52,0,8,'#fff');T('15–16',96,76,42,'#fff');T('Ausgang Schlossgarten',300,54,24,'#fff');T('Exit',300,88,17,'#c6cbea',{w:500});g.fillStyle='#f2f3f5';g.fillRect(760,22,74,68);T('S',797,76,42,'#408335',{a:'center'});ub(846,22,68);T('Innenstadt · Klett-Passage',940,54,24,'#fff');T('City',940,88,17,'#c6cbea',{w:500});});
 reg('t4',1130,1642,512,120,(w,h)=>{g.fillStyle='#23285f';g.fillRect(0,0,w,h);T('Südsteg',24,48,24,'#fff');T('Gleise 1–16 · Innenstadt',24,90,18,'#c6cbea',{w:500});});
 // 8) kiosk adları (düz yazı)
 [['Kamps','#fff','#4a4d52'],['POINT','#fff','#4a4d52'],['BURGER KING','#fff','#b3261e'],['LE CROBAG','#fff','#b3261e'],['Yorma\'s','#fff','#4a4d52'],['dean & david','#c9ccd0','#54575c']].forEach(([t,c,b],i)=>reg('k'+i,(i%4)*512,1922+(i>>2)*62,510,60,(w,h)=>{g.fillStyle=b;g.fillRect(0,0,w,h);T(t,w/2,45,30,c,{a:'center',w:i===5?500:600});}));
}
function Acc(){this.p=[];this.n=[];this.c=[];this.t=[];}
Acc.prototype.quad=function(a,b,c,d,col,uv){const x=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],y=[d[0]-a[0],d[1]-a[1],d[2]-a[2]],n=[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]],l=Math.hypot(...n)||1,V=[a,b,c,d],U=uv||[[0,0],[0,0],[0,0],[0,0]];
 for(const i of [0,1,2,0,2,3]){this.p.push(...V[i]);this.n.push(n[0]/l,n[1]/l,n[2]/l);this.c.push(...col);this.t.push(...U[i]);}};
Acc.prototype.mesh=function(mat,name,sh){const G=new THREE.BufferGeometry();for(const [k,a,s] of [['position',this.p,3],['normal',this.n,3],['color',this.c,3],['uv',this.t,2]])G.setAttribute(k,new THREE.Float32BufferAttribute(a,s));const m=new THREE.Mesh(G,mat);m.name=name;m.matrixAutoUpdate=false;m.castShadow=!!sh;m.receiveShadow=!!sh;scene.add(m);return m;};

function bauen(){
 const cv=document.createElement('canvas');cv.width=cv.height=2048;atlas(cv.getContext('2d'));const tx=new THREE.CanvasTexture(cv);tx.encoding=THREE.sRGBEncoding;tx.anisotropy=8;
 const HZ=HBF.platforms[0].z+.02,S=new Acc(),B=new Acc(),L=new Acc();
 // yüz: a→b izleyicinin solundan sağına [u,w,zAlt]; h yükseklik
 const bild=(k,a,b,h,A)=>{const r=REG[k];(A||S).quad(W(a[0],a[1],a[2]),W(b[0],b[1],b[2]),W(b[0],b[1],b[2]+h),W(a[0],a[1],a[2]+h),WHITE,[[r[0],r[1]],[r[2],r[1]],[r[2],r[3]],[r[0],r[3]]]);};
 // dış yüzler dışa bakar (u,w,z → three eşlemesinde köşe sırası terstir)
 const box=(u0,u1,w0,w1,z0,z1,c,A)=>{A=A||B;const P=(u,w,z)=>W(u,w,z),q=(a,b,d,e)=>A.quad(P(...a),P(...e),P(...d),P(...b),c);
  q([u0,w0,z0],[u1,w0,z0],[u1,w0,z1],[u0,w0,z1]);q([u1,w1,z0],[u0,w1,z0],[u0,w1,z1],[u1,w1,z1]);q([u0,w1,z0],[u0,w0,z0],[u0,w0,z1],[u0,w1,z1]);
  q([u1,w0,z0],[u1,w1,z0],[u1,w1,z1],[u1,w0,z1]);q([u0,w0,z1],[u1,w0,z1],[u1,w1,z1],[u0,w1,z1]);q([u0,w1,z0],[u1,w1,z0],[u1,w0,z0],[u0,w0,z0]);};
 const O=(u0,u1,w0,w1)=>HBF_GLEISE.obstacles.push([Math.min(u0,u1),Math.max(u0,u1),Math.min(w0,w1),Math.max(w0,w1)]);
 const alu=hex(0x9a9ea2),dark=hex(0x3b3e43),zin=hex(0x8d9196),holz=hex(0x6e5136);
 // Südsteg'in son düz parçası: eksen ve kot
 const mid=u=>-173.2-(u-39)*.0508,T0=HBF_GLEISE.tunnels[0],zS=u=>{const q=T0.q,a=q[q.length-1];for(let i=q.length-2;i>=0;i--)if(q[i].u>=u){const b=q[i],c=q[i+1];return c.z+(b.z-c.z)*(u-c.u)/((b.u-c.u)||1);}return a.z;};
 const N=u=>mid(u)-4.41,Z=u=>mid(u)+4.41;
 for(let i=0;i<4;i++){const r=REG.expo,k0=i/4,k1=(i+1)/4,u0=39.35+14*k0,u1=39.35+14*k1,x=k=>r[0]+(r[2]-r[0])*k;S.quad(W(u0,N(u0),zS(u0)+.15),W(u1,N(u1),zS(u1)+.15),W(u1,N(u1),zS(u1)+2.65),W(u0,N(u0),zS(u0)+2.65),WHITE,[[x(k0),r[1]],[x(k1),r[1]],[x(k1),r[3]],[x(k0),r[3]]]);}
 bild('blau',[50.2,Z(50.2),zS(50.2)+.15],[40.9,Z(40.9),zS(40.9)+.15],2.5);
 for(const s of [-1,1])for(let u=39.4;u<68;u+=4){const w=v=>mid(v)+s*4.34,a=u,b=Math.min(68,u+4);for(const z of [.88])box2(a,b,w(a),w(b),zS(a)+z,zS(b)+z,.03,alu);}
 function box2(u0,u1,wa,wb,za,zb,t,c){const P=(u,w,z)=>W(u,w,z);B.quad(P(u0,wa-t,za-t),P(u0,wa-t,za+t),P(u1,wb-t,zb+t),P(u1,wb-t,zb-t),c);B.quad(P(u1,wb+t,zb-t),P(u1,wb+t,zb+t),P(u0,wa+t,za+t),P(u0,wa+t,za-t),c);B.quad(P(u0,wa-t,za+t),P(u0,wa+t,za+t),P(u1,wb+t,zb+t),P(u1,wb-t,zb+t),c);}
 bild('t4',[39.36,-177.96,HZ+1.55],[39.36,-178.25,HZ+1.55],.42);
 // Vorraum: dolaplar (güney duvarı), Shuttle afişi + bank (uç duvar)
 box(28.5,38.9,-169.15,-168.5,HZ,HZ+2.08,hex(0x2a2e36));bild('fach',[38.9,-169.17,HZ+.02],[28.5,-169.17,HZ+.02],2.05);O(28.4,39.2,-169.2,-168.4);
 bild('shuttle',[28.52,-169.8,HZ+.95],[28.52,-174.1,HZ+.95],1.5);
 box(28.55,28.95,-173.7,-171.3,HZ+.42,HZ+.48,holz);box(28.5,28.56,-173.7,-171.3,HZ+.6,HZ+.85,holz);for(const w of [-173.4,-171.6])box(28.6,28.9,w-.04,w+.04,HZ,HZ+.42,dark);O(28.4,29,-173.7,-171.3);
 // asılı tabelalar + askı boruları
 const ask=(u,w,z,z1)=>box(u-.04,u+.04,w-.04,w+.04,z,z1,hex(0xb9bcbe));
 bild('t1',[29,-178.86,HZ+3.35],[34.6,-178.86,HZ+3.35],.8);box(29,34.6,-178.98,-178.88,HZ+3.35,HZ+4.15,hex(0x15194a));for(const u of [30,33.6])ask(u,-178.93,HZ+4.15,HZ+6);
 bild('t2',[25.9,-177.9,HZ+3],[25.9,-180.7,HZ+3],1.2);box(25.78,25.88,-180.7,-177.9,HZ+3,HZ+4.2,hex(0x15194a));for(const w of [-180.2,-178.7])ask(25.83,w,HZ+4.2,HZ+6);
 bild('t3',[17.5,-174.95,HZ+3.05],[9.5,-174.95,HZ+3.05],.56);
 bild('weg',[27,-174.84,HZ+.35],[25.7,-174.84,HZ+.35],2.3);
 // direk kaplamaları (Gleis 14, 12, 8/9, 6/7 önü)
 for(const v of [130,109.9,70,49.8]){const l=hbfToLocal(...HBF_OBEN.xy(-3.4,v)),u=l[0],w=l[1],a=.62,b=.5;box(u-a,u+a,w-b,w+b,HZ,HZ+2.75,dark);bild('bild',[u+a+.01,w+b-.06,HZ+.7],[u+a+.01,w-b+.06,HZ+.7],1.95);bild('rot',[u+a-.12,w-b-.01,HZ+.25],[u-a+.12,w-b-.01,HZ+.25],2.3);bild('rot',[u-a-.01,w-b+.06,HZ+.7],[u-a-.01,w+b-.06,HZ+.7],1.95);O(u-a,u+a,w-b,w+b);}
 // kiosklar: tampon aralarında, Querbahnsteig'a bakar
 [30,50,70,90,110,130].forEach((v,i)=>{const c=hbfToLocal(...HBF_OBEN.xy(4,v))[0],u0=c-3.9,u1=c+3.9,w1=-182.72,w0=-189.2,g=i===5?hex(0xa4a8ac):hex(0x94989d);
  box(u0-.25,u1+.25,w0-.25,w1+.1,HZ-1.6,HZ+.02,hex(0x8f8c86));box(u0,u1,w0,w1,HZ,HZ+3.15,g);box(u0-.12,u1+.12,w0-.12,w1+.12,HZ+3.15,HZ+3.35,hex(0x36393d));
  bild('k'+i,[u0+.5,w1+.03,HZ+2.45],[u1-.5,w1+.03,HZ+2.45],.62);
  // yan ve arka yüzler: pano dikişleri, süpürgelik, havalandırma ızgarası, afiş (özgün, sade), servis kapısı, çatıda klima. ANNAHME: videoda bu yüzler yakından görünmüyor
  {const dk=hex(0x34373c),dikis=hex(0x6c7075),ac=hex(0xc4c8cb),P6=[0x2f6f8f,0x8a4b32,0x4f7a4a,0xb08a2e,0x6a4a7a,0x35607a][i];
   for(const [ua,ub,s] of [[u0-.012,u0,-1],[u1,u1+.012,1]]){const x=(d,e)=>[Math.min(ua+s*d,ub+s*e),Math.max(ua+s*d,ub+s*e)],k=(wa,wb,za,zb,c,d)=>{const [a,b]=x(d||0,d||0);box(a,b,wa,wb,HZ+za,HZ+zb,c);};
    k(w0,w1,0,.22,dk);k(w0,w1,2.62,2.66,dikis);for(let w=w0+1.6;w<w1-.5;w+=1.62)k(w-.015,w+.015,.22,3.15,dikis,.004);
    k(w1-2.55,w1-.85,.75,2.35,ac,.012);k(w1-2.47,w1-.93,.83,2.27,hex(P6),.022);k(w1-2.3,w1-1.1,1.95,2.08,hex(0xf0efe8),.03);k(w1-2.3,w1-1.45,1.72,1.82,hex(0xf0efe8),.03);k(w1-2.3,w1-1.1,.98,1.5,hex(0xe4d9c2),.03);
    k(w0+.45,w0+1.45,.45,1.25,dk,.012);for(let z=.52;z<1.2;z+=.12)k(w0+.52,w0+1.38,z,z+.05,ac,.022);}
   const arka=(a,b,za,zb,c,d)=>box(a,b,w0-.012-(d||0),w0,HZ+za,HZ+zb,c);
   arka(u0,u1,0,.22,dk);arka(u0,u1,2.62,2.66,dikis);for(let u=u0+1.56;u<u1-.5;u+=1.56)arka(u-.015,u+.015,.22,3.15,dikis,.004);
   arka(u0+.55,u0+1.6,0,2.2,ac,.012);arka(u0+.62,u0+1.53,0,2.13,hex(0x70757b),.022);arka(u0+1.34,u0+1.46,1.02,1.08,hex(0xd0d2d4),.05);
   arka(u1-2.3,u1-.6,1.75,2.4,dk,.012);for(let z=1.82;z<2.34;z+=.12)arka(u1-2.22,u1-.68,z,z+.05,ac,.022);
   box(u0+.9,u0+2.5,w0+.8,w0+2.0,HZ+3.35,HZ+3.8,hex(0x8d9196));box(u0+1.1,u0+2.3,w0+1.0,w0+1.8,HZ+3.8,HZ+3.84,dk);box(u1-1.6,u1-1.2,w0+1.2,w0+1.6,HZ+3.35,HZ+3.95,hex(0x70757a));}
  const F=(a,b,z0,z1,col,e)=>L.quad(W(a,w1+e,HZ+z0),W(b,w1+e,HZ+z0),W(b,w1+e,HZ+z1),W(a,w1+e,HZ+z1),col);
  if(i===5){for(let k=0;k<14;k++)F(u0+.6,c+1,.15+k*.16,.29+k*.16,k%2?hex(0x7d8186):hex(0x73777c),.02);F(c+1.4,u1-.5,.9,2.35,hex(0xf3ddb4),.02);}
  else{F(u0+.6,u1-.6,1.05,2.35,hex(0xf6e3bd),.02);F(u0+.6,u1-.6,.95,1.05,hex(0xb9bcbf),.03);for(let k=0;k<7;k++)F(u0+.8+k*.95,u0+1.45+k*.95,1.05,1.32+(k%3)*.08,[hex(0xc98f4a),hex(0xa5552f),hex(0xd9b36a)][k%3],.03);for(let k=0;k<4;k++)F(u0+.9+k*1.6,u0+2.1+k*1.6,1.85,2.25,hex(k%2?0x2b2e33:0x8a2f28),.03);}});
 // ---- zemin çizgileri (kare 49–70): yeşil · krem oluklu şerit · mavi · kırmızı · gri
 const z1=HZ+.014,fl=(u0,u1,w0,w1,c,z)=>L.quad(W(u0,w1,z||z1),W(u1,w1,z||z1),W(u1,w0,z||z1),W(u0,w0,z||z1),c),lin=(a,b,t,c,z)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,x=(b[0]-a[0])/l*t/2,y=(b[1]-a[1])/l*t/2,q=[[a[0]-y,a[1]+x],[b[0]-y,b[1]+x],[b[0]+y,b[1]-x],[a[0]+y,a[1]-x]].map(p=>W(p[0],p[1],z||z1));L.quad(q[0],q[1],q[2],q[3],c);};
 const cr=hex(0xc9c2b0),crD=hex(0x9d9685),bl=hex(0x2f6fb5),ro=hex(0xc8413a),gr=hex(0x8f8f8c),wh=hex(0xe6e4e0),gn=hex(0xaebf85),A0=-119,A1=30;
 for(let u=A0;u<A1;u+=8){const v=Math.min(A1,u+8);fl(u,v,-180.18,-179.82,cr);for(const w of [-180.1,-180.03,-179.96,-179.89])fl(u,v,w-.012,w+.012,crD,z1+.003);fl(u,v,-180.33,-180.2,bl);fl(u,v,-180.56,-180.35,ro);fl(u,v,-181.32,-181.24,gr);}
 for(let u=A0+1;u<A1-1;u+=1.25){const z=z1+.004;lin([u,-180.52],[u-.09,-180.455],.025,wh,z);lin([u-.09,-180.455],[u,-180.39],.025,wh,z);if(((u-A0)/1.25|0)%2){lin([u+.1,-180.265],[u-.08,-180.265],.02,wh,z);lin([u-.01,-180.22],[u-.08,-180.265],.02,wh,z);lin([u-.08,-180.265],[u-.01,-180.31],.02,wh,z);}}
 lin([31.5,-182.3],[31.5,-175.4],.36,cr);lin([31.5,-175.4],[33,-170],.36,cr);fl(31,32,-180.5,-179.5,cr,z1+.006);lin([27,-181.7],[39,-177.9],.14,cr);
 const pl=(k,u,w,du,dw,wd,ht,z)=>{const r=REG[k],X=[du*wd/2,dw*wd/2],Yv=[dw*ht/2,-du*ht/2],P=(a,b)=>W(u+X[0]*a+Yv[0]*b,w+X[1]*a+Yv[1]*b,z||z1+.008);let q=[P(-1,-1),P(1,-1),P(1,1),P(-1,1)],uv=[[r[0],r[1]],[r[2],r[1]],[r[2],r[3]],[r[0],r[3]]];const y=(q[1][2]-q[0][2])*(q[3][0]-q[0][0])-(q[1][0]-q[0][0])*(q[3][2]-q[0][2]);if(y<0)q=[P(-1,1),P(1,1),P(1,-1),P(-1,-1)];S.quad(q[0],q[1],q[2],q[3],WHITE,uv);};
 pl('kreis',42.6,mid(42.6),0,1,1.4,1.4,zS(42.6)+.03);pl('platte',46.6,mid(46.6),0,1,2.2,.6,zS(46.6)+.03);pl('platte',33.5,-176.6,1,0,2.2,.6);pl('platte',24,-179.2,0,1,2,.55);pl('platte',-40,-179.2,0,1,2,.55);
 const ms=new THREE.MeshBasicMaterial({map:tx,vertexColors:true,alphaTest:.5,color:0xd2d2d2}),mb=new THREE.MeshLambertMaterial({vertexColors:true}),ml=new THREE.MeshBasicMaterial({vertexColors:true,color:0xc8c8c8,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
 if(typeof NIGHT!=='undefined'&&NIGHT.patchMat)try{NIGHT.patchMat(mb);}catch(e){}
 const M=[S.mesh(ms,'hbf-oben-schilder'),B.mesh(mb,'hbf-oben-kioske',true),L.mesh(ml,'hbf-oben-linien')];
 setInterval(()=>{const [u,w]=hbfToLocal(camera.position.x,-camera.position.z),d=Math.hypot(Math.max(0,-125-u,u-75),Math.max(0,-195-w,w+165)),n=(typeof NIGHT!=='undefined'&&NIGHT.U&&NIGHT.U.uNight)?NIGHT.U.uNight.value:0;M[0].visible=M[2].visible=d<130;M[1].visible=d<400;ml.color.setScalar(.8-.38*n);ms.color.setScalar(.84-.14*n);},300);
 console.info('Hbf oben: tabelalar, kiosklar, çizgiler ·',Math.round((S.p.length+B.p.length+L.p.length)/9),'üçgen');}
const say=setInterval(()=>{if(!bereit||typeof HBF_GLEISE==='undefined'||!HBF_GLEISE.ready||typeof HBF==='undefined'||!HBF.platforms||!TEL.izin('Hbf tabela',330))return;clearInterval(say);try{bauen();window.HBF_SCHILDER=true;}catch(e){console.error('Hbf tabelalar',e);}},300);
})();
