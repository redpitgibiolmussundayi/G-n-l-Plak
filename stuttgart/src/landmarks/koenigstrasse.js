/* Königstraße (Hbf -> Rotebühlplatz): taş zemin, Platane sıraları, halka banklar, çift kollu lambalar, fıskiyeler, gerçek mağaza sıralı cepheler, 1A/1C ve Patio şantiyeleri.
   Kaynak: Eren'in PDF'i "Königstraße" (24.12.2026; ölçü, bina, fotoğraf), data/koenigstrasse.json (OSM ağaç+mağaza, LoD2 cephe hattı, DGM1).
   Çerçeve: s = Hbf'den metre, q = sola (doğu) +, sağa (batı) -. Tabelalar düz yazı, logo yok.
   Annahme: kat/pencere aralığı, fotoğrafsız binaların rengi (aşağıda ST içinde 'A'), lamba aralığı 28 m. */
(function(){
'use strict';
const K=window.KOENIG;if(!K||typeof THREE==='undefined')return;
const PI=Math.PI,rnd=i=>{const v=Math.sin(i*12.9898+78.233)*43758.5453;return v-Math.floor(v);};
const hex=h=>{const v=parseInt(h.slice(1),16);return[(v>>16&255)/255,(v>>8&255)/255,(v&255)/255];},mul=(c,k)=>[Math.min(1,c[0]*k),Math.min(1,c[1]*k),Math.min(1,c[2]*k)];
const root=new THREE.Group();root.name='koenigstrasse';scene.add(root);K.root=root;
fetch('data/koenigstrasse.json').then(r=>r.json()).then(j=>{K.data=j;build(j);}).catch(e=>console.error('Königstraße verisi yüklenemedi',e));

/* ---------- cephe tarzları ----------
 t: grid (taş ızgara) | band (yatay bant) | putz (delikli duvar) | glas (perde cephe) | fin (dik lameller) | panel (Galeria metal panel) | sand (kızıl kumtaşı) | geruest (1C iskele)
 w duvar, b çerçeve/söve, gh zemin kat yüksekliği, fh kat, bay aks genişliği */
const ST={
 '3_2:65':{t:'geruest',w:'#a9a7a2',gh:5.2,fh:3.6,bay:5},
 'core:338':{t:'band',w:'#e4e8e8',b:'#3f8f92',gh:5.4,fh:3.7,bay:2.6,gl:1},
 'core:234':{t:'grid',w:'#cdc7b8',b:'#cdc7b8',gh:7.6,fh:3.4,bay:2.7,pw:.95,sh:1.1},
 'core:288':{t:'sand',w:'#a88674',gh:4.6,fh:3.7,bay:3.2},
 'core:15':{t:'sand',w:'#a58271',gh:0,fh:0,bay:0},'core:316':{t:'sand',w:'#a27f6e',gh:0,fh:0,bay:0},'core:233':{t:'sand',w:'#a58271',gh:0,fh:0,bay:0},'core:313':{t:'sand',w:'#a58271',gh:0,fh:0,bay:0},
 'core:197':{t:'putz',w:'#a8977c',b:'#d8cdb4',gh:5.2,fh:3.9,bay:3.4},
 'core:286':{skip:1,sign:1},'core:179':{skip:1},'core:257':{skip:1},'core:319':{skip:1},'core:171':{skip:1},
 'core:24':{t:'grid',w:'#d9d2c2',gh:5,fh:3.5,bay:2.9},'core:215':{t:'putz',w:'#ddd6c8',gh:5.2,fh:3.6,bay:3},
 'core:212':{t:'grid',w:'#e2e0da',gh:5.4,fh:3.5,bay:2.4,pw:.5,sh:.9},'2_4:264':{t:'grid',w:'#c9c0ad',gh:5.4,fh:3.5,bay:2.6},'2_4:209':{t:'grid',w:'#c9c0ad',gh:5.4,fh:3.5,bay:2.6},
 '2_4:214':{t:'putz',w:'#e0d9c8',gh:5,fh:3.6,bay:3},
 '2_4:181':{t:'fin',w:'#d5d3cc',gh:6.2,fh:4.1,bay:1.7},'2_4:183':{t:'glas',w:'#8f9498',gh:5.6,fh:3.9,bay:2.4},'2_4:182':{t:'grid',w:'#d6cfbf',gh:5.6,fh:3.6,bay:2.6},'2_4:5':{t:'band',w:'#eceae4',b:'#8f9498',gh:5.6,fh:3.7,bay:2.6},
 '2_4:255':{t:'grid',w:'#cfc8b8',gh:5.4,fh:3.5,bay:2.4},'2_4:250':{t:'putz',w:'#e6e0d2',gh:5.2,fh:3.5,bay:2.7},'2_4:170':{t:'band',w:'#c3beb3',b:'#77736a',gh:5.2,fh:3.6,bay:2.4},'2_4:252':{t:'grid',w:'#dcd6c8',gh:5.2,fh:3.5,bay:2.2,pw:.55},'2_4:251':{t:'glas',w:'#6f7a80',gh:5.2,fh:3.6,bay:2.4},
 '2_4:26':{t:'fin',w:'#ecebe6',gh:5.6,fh:3.7,bay:1.35},
 '2_4:131':{skip:1},'2_4:221':{t:'glas',w:'#5d6a66',gh:4,fh:3.6,bay:2.4},'2_4:220':{t:'grid',w:'#e9e9e4',b:'#3e6b5b',gh:6,fh:3.5,bay:3.1,pw:.35,sh:.5},
 '2_5:29':{t:'grid',w:'#9c927e',gh:7,fh:3.7,bay:3.2,pw:.9,sh:1.2},'2_4:108':{t:'putz',w:'#b9ad95',gh:5.6,fh:3.6,bay:3},
 '3_2:74':{skip:1},'3_2:36':{t:'grid',w:'#d8d2c4',gh:4.8,fh:3.4,bay:2.7},'3_2:67':{t:'panel',w:'#c9c8c3',gh:6,fh:5,bay:13},
 '3_2:64':{t:'grid',w:'#cbc4b5',gh:4.8,fh:3.4,bay:2.6},'3_2:32':{t:'glas',w:'#6e767b',gh:4.8,fh:3.5,bay:2.2},'3_2:1':{t:'putz',w:'#dfd9cc',gh:4.8,fh:3.5,bay:2.8},
 'core:322':{t:'glas',w:'#e6e7e6',gh:6.2,fh:5.4,bay:5.4,strut:1},'core:349':{t:'grid',w:'#d2ccbe',gh:5.4,fh:3.6,bay:2.7},'core:347':{t:'putz',w:'#ded8ca',gh:5,fh:3.6,bay:3},
 'core:345':{t:'band',w:'#dadad6',b:'#7d8285',gh:5.2,fh:3.6,bay:2.6},'core:340':{t:'putz',w:'#c4b596',b:'#dccfb2',gh:5,fh:3.7,bay:3.1},'core:111':{skip:1,sign:1},
 '2_3:114':{t:'band',w:'#a9a7a0',b:'#8c8a84',gh:5.6,fh:3.8,bay:3},'core:240':{t:'band',w:'#a9a7a0',b:'#8c8a84',gh:5.6,fh:3.9,bay:3},
 '2_3:115':{t:'glas',w:'#4d5356',gh:5.4,fh:3.5,bay:2.4},'2_4:263':{t:'grid',w:'#d9d3c6',gh:5,fh:3.5,bay:2.6},
 '2_4:35':{t:'band',w:'#e3e1da',b:'#9a9890',gh:5.2,fh:3.6,bay:2.6},'2_4:134':{t:'grid',w:'#cfc6b2',gh:5.2,fh:3.6,bay:2.6},'2_4:36':{t:'putz',w:'#e2dac6',gh:5.2,fh:3.6,bay:2.9},
 '2_4:57':{t:'putz',w:'#c9bb9d',b:'#e0d5bb',gh:5,fh:4,bay:3.4},'2_4:203':{skip:1},'2_4:63':{t:'grid',w:'#a8987e',gh:7.4,fh:3.6,bay:2.5,pw:.8,sh:1.0},
 '2_4:33':{t:'grid',w:'#dcd7ca',gh:5.4,fh:3.5,bay:2.6},'2_4:12':{t:'putz',w:'#e4dfd2',gh:5.2,fh:3.5,bay:2.8},'2_4:111':{t:'glas',w:'#8b8f90',gh:5.6,fh:3.7,bay:2.6},
 '2_4:48':{t:'band',w:'#e6e4de',b:'#6f6b64',gh:5.4,fh:3.6,bay:2.4},'2_4:126':{t:'band',w:'#d8cfb9',b:'#8a8474',gh:5,fh:3.6,bay:2.6}};
const PALA=['#ddd6c6','#cfc7b4','#e5e0d4','#c8bda6','#d4cfc4'],TA=['putz','grid','band'];
const styleOf=(f,k)=>ST[f.c+':'+f.i]||{t:TA[Math.floor(rnd(f.i*3.7)*3)],w:PALA[Math.floor(rnd(f.i*1.9)*5)],gh:5,fh:3.5,bay:2.6+rnd(f.i)*.5};
// mağaza alın rengi (düz renk + yazı)
const SC={'Galeria':'#0f5b3c','Bahnhof-Apotheke':'#8d1f24','Vodafone':'#c8102e','YEANS HALLE':'#7c1416','Mango':'#111111','Mango Man':'#111111','Desigual':'#1a1a1a','H&M':'#e8e6e1','TK Maxx':'#b01020','Douglas':'#0d2f2a','Müller':'#d96a10','Reserved':'#141414','Dr. Martens':'#141414','O2':'#0b1f6b','Commerzbank':'#f2c200',"McDonald's":'#1f3d2b','Foot Locker':'#1a1a1a','New Yorker':'#111111','Hugo Boss':'#121212','Nespresso':'#2a2320','Telekom Shop':'#d1006c','Swarovski':'#1c2a44','Aldi Süd':'#0a2a5c','Deichmann':'#0c5a34','Lush':'#111111','Zara':'#eceae4','Primark':'#dfe9ee','Vodafone Shop':'#c8102e',"Levi's":'#b3121d','Sephora':'#101010','WMF':'#eceae6','Uniqlo':'#c40d12','COS':'#e9e7e2','Five Guys':'#c1121f','JD Sports':'#111111','HEMA':'#c8102e','Lego':'#d8a400','Decathlon':'#0b4ea2','Pandora':'#f0e7e6','Massimo Dutti':'#1b1b1b','Hugendubel':'#a3121a','Apollo':'#0a3a7a','Snipes':'#1a1a1a','The North Face':'#111111','Jack Wolfskin':'#1c1c1c','Fielmann':'#0f6a45','Peek & Cloppenburg':'#1d2f5e','Salamander':'#23512f','Starbucks':'#1f4d3a','Thalia':'#20405a','C&A':'#d8d6cf','ONLY':'#141414','BW-Bank':'#12498f','Christ':'#10283c','Block House':'#7a1a1a'};
const lightBg=c=>{const v=hex(c);return v[0]*.3+v[1]*.59+v[2]*.11>.62;};
const EXTRA=[[62,-1,'Galeria'],[1068,1,'C&A'],[1050,1,'Block House'],[1118,1,'Jack Wolfskin']];

/* ---------- dokular ---------- */
function ctex(w,h,draw,rep,mip){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.wrapS=t.wrapT=rep?THREE.RepeatWrapping:THREE.ClampToEdgeWrapping;t.anisotropy=8;return t;}
// zemin 7,2 x 7,2 m: 0,6 m sıra, 0,9-1,5 m plaklar, koyu derz, ince açık enine şerit (fotoğraf [76],[130])
const TX_PAVE=()=>ctex(1024,1024,(g,W)=>{const p=W/7.2;g.fillStyle='#6d6963';g.fillRect(0,0,W,W);let k=0;
 for(let r=0;r<12;r++){const y=r*.6*p;let x=-(r%3)*.4*p;const narrow=r%6===5;while(x<W){const w=(narrow?.6:[.9,1.2,1.5,1.2][Math.floor(rnd(k*1.3)*4)])*p,v=(narrow?150:134)+Math.floor((rnd(k*2.7)-.5)*22),tn=(rnd(k*5.1)-.5)*8;
   for(const xx of [x,x-W,x+W]){g.fillStyle=`rgb(${v+tn+2|0},${v|0},${v-6-tn|0})`;g.fillRect(xx+2,y+2,w-3.5,.6*p-3.5);g.fillStyle='rgba(255,255,255,.06)';g.fillRect(xx+2,y+2,w-3.5,2);}
   x+=w;k++;if(k>4000)break;}}
 for(let i=0;i<26000;i++){const v=rnd(i*1.1)<.5?0:255;g.fillStyle=`rgba(${v},${v},${v},${.03+rnd(i)*.05})`;g.fillRect(rnd(i*3.3)*W,rnd(i*7.7)*W,1+rnd(i*2)*2,1+rnd(i*4)*2);}
 for(let i=0;i<60;i++){g.fillStyle='rgba(30,26,22,.16)';g.beginPath();g.arc(rnd(i*9)*W,rnd(i*11)*W,2+rnd(i)*4,0,7);g.fill();}},true);
const TX_WALL=()=>ctex(256,256,(g,W)=>{g.fillStyle='#f0f0f0';g.fillRect(0,0,W,W);for(let i=0;i<5200;i++){const v=110+rnd(i*3)*120|0;g.fillStyle=`rgba(${v},${v},${v},.16)`;g.fillRect(rnd(i*1.7)*W,rnd(i*2.9)*W,1+rnd(i)*2,1+rnd(i+3)*2);}for(let i=0;i<9;i++){g.fillStyle='rgba(60,54,46,.05)';g.fillRect(rnd(i*5)*W,0,2+rnd(i)*7,W);}},true);
const TX_SAND=()=>ctex(512,512,(g,W)=>{g.fillStyle='#7a6a60';g.fillRect(0,0,W,W);let k=0;for(let r=0;r<8;r++){let x=-(r%2)*50;while(x<W){const w=70+rnd(k)*90,v=.84+rnd(k*3)*.3;for(const xx of [x,x-W]){g.fillStyle=`rgb(${238*v|0},${226*v|0},${218*v|0})`;g.fillRect(xx+1.5,r*64+1.5,w-3,61);}x+=w;k++;}}for(let i=0;i<9000;i++){g.fillStyle=`rgba(0,0,0,${rnd(i)*.09})`;g.fillRect(rnd(i*3.1)*W,rnd(i*7.3)*W,2,2);}},true);
// üst kat camları: 4x4 farklı pencere
const TX_WIN=()=>ctex(512,512,(g,W)=>{for(let j=0;j<4;j++)for(let i=0;i<4;i++){const x=i*128,y=j*128,r=rnd(i*7+j*13+2),gr=g.createLinearGradient(x,y,x+60,y+128);gr.addColorStop(0,r<.5?'#8ea6b8':'#6f8799');gr.addColorStop(.45,'#3b4a57');gr.addColorStop(1,'#1f2a33');g.fillStyle=gr;g.fillRect(x,y,128,128);
 if(r>.35&&r<.7){g.fillStyle='rgba(226,222,210,.75)';g.fillRect(x,y,128,30+r*60);for(let k=0;k<14;k++){g.fillStyle='rgba(90,90,90,.25)';g.fillRect(x,y+k*7,128,1);}}else if(r>=.7){g.fillStyle='rgba(235,230,220,.55)';g.fillRect(x+4,y,26,128);g.fillRect(x+98,y,26,128);}
 g.fillStyle='#4a4f53';g.fillRect(x+61,y,6,128);g.fillRect(x,y,4,128);g.fillRect(x+124,y,4,128);g.fillRect(x,y,128,5);g.fillRect(x,y+122,128,6);g.fillRect(x,y+34,128,3);}},true);
// vitrin içleri: 4x2
const TX_SHOP=()=>ctex(2048,1024,(g,W,H)=>{for(let j=0;j<2;j++)for(let i=0;i<4;i++){const n=j*4+i,x=i*512,y=j*512,R=k=>rnd(n*31+k),warm=n%3!==1;g.save();g.beginPath();g.rect(x,y,512,512);g.clip();g.translate(x,y);
 const bg=g.createLinearGradient(0,0,0,512);bg.addColorStop(0,warm?'#f4dfb8':'#eef1ee');bg.addColorStop(.55,warm?'#c9a878':'#c6ccc9');bg.addColorStop(1,warm?'#6e553b':'#7b807d');g.fillStyle=bg;g.fillRect(0,0,512,512);
 g.fillStyle='rgba(40,34,28,.35)';g.fillRect(0,0,512,46);for(let k=0;k<9;k++){const lx=28+k*57,l=g.createRadialGradient(lx,48,1,lx,48,42);l.addColorStop(0,'rgba(255,250,232,1)');l.addColorStop(1,'rgba(255,240,205,0)');g.fillStyle=l;g.fillRect(lx-42,6,84,84);}
 const kind=n%4;g.fillStyle='rgba(70,60,50,.16)';g.fillRect(0,120,512,3);
 if(kind===0||kind===3)for(let s=0;s<3;s++){const sx=22+s*164+R(s)*14,ry=kind===3?205:180;g.fillStyle='rgba(50,46,42,.85)';g.fillRect(sx,ry,130,4);g.fillRect(sx+4,ry,4,260);g.fillRect(sx+122,ry,4,260);let hx=sx+12;while(hx<sx+114){const w=6+R(hx)*8,l=[210,28,350,150,45][Math.floor(R(hx*3)*5)];g.fillStyle=`hsla(${l},${6+R(hx*5)*22|0}%,${22+R(hx*7)*50|0}%,.95)`;g.fillRect(hx,ry+6,w,95+R(hx*2)*60);hx+=w+1.5;}}   // askıda kıyafet
 else if(kind===1)for(let s=0;s<3;s++){const sx=20+s*166;g.fillStyle='rgba(96,82,66,.6)';g.fillRect(sx,150,140,230);for(let r=0;r<3;r++){g.fillStyle='rgba(255,244,222,.6)';g.fillRect(sx+4,222+r*76,132,4);for(let k=0;k<5;k++){const h=18+R(s*40+r*9+k)*26;g.fillStyle=`hsl(${20+R(s*7+r*3+k)*40|0},${8+R(k+r)*24|0}%,${34+R(k*3+s)*44|0}%)`;g.fillRect(sx+10+k*25,222+r*76-h,16,h);}}}   // raf + kutu
 else{g.fillStyle=['#d9d4c8','#3a4048'][n>3?1:0];g.fillRect(40,140,190,320);g.fillStyle=['#a9543f','#c9a15a'][n>3?1:0];g.beginPath();g.arc(135,270,62,0,7);g.fill();g.fillStyle='rgba(255,255,255,.7)';g.fillRect(64,378,140,10);g.fillRect(84,400,100,7);g.fillStyle='rgba(60,50,40,.5)';g.fillRect(270,330,220,130);g.fillStyle='rgba(235,225,205,.8)';g.fillRect(270,322,220,10);}   // afiş + tezgâh
 const fg=(cx,hh,c)=>{g.fillStyle=c;g.beginPath();g.ellipse(cx,470-hh,13,16,0,0,7);g.fill();g.beginPath();g.moveTo(cx-26,480-hh+18);g.quadraticCurveTo(cx,480-hh+2,cx+26,480-hh+18);g.lineTo(cx+19,470-hh*.45);g.lineTo(cx+15,500);g.lineTo(cx+3,500);g.lineTo(cx,470-hh*.38);g.lineTo(cx-3,500);g.lineTo(cx-15,500);g.lineTo(cx-19,470-hh*.45);g.fill();};
 for(let k=0;k<(n%4===2?0:3);k++)fg(90+k*160+R(k+50)*40,225+R(k)*20,['#d8d3cb','#2c2f36','#8f3b34','#d1b98a','#3f5a70','#eeeae2'][Math.floor(R(k+20)*6)]);
 g.fillStyle='rgba(38,30,24,.8)';g.fillRect(0,496,512,16);
 const rf=g.createLinearGradient(0,0,512,512);rf.addColorStop(0,'rgba(190,210,225,.34)');rf.addColorStop(.4,'rgba(190,210,225,.05)');rf.addColorStop(.62,'rgba(190,210,225,.2)');rf.addColorStop(1,'rgba(190,210,225,0)');g.fillStyle=rf;g.fillRect(0,0,512,512);
 g.fillStyle='#26282a';for(const c of [0,168,338,504])g.fillRect(c,0,8,512);g.fillRect(0,0,512,8);g.fillRect(0,110,512,5);g.restore();}},false);
// yazı atlası
// gece ışık gölleri: sol yarı vitrin önü (v=1 cephe), sağ yarı lamba altı
const TX_GLOW=()=>ctex(256,128,(g)=>{g.fillStyle='#000';g.fillRect(0,0,256,128);const a=g.createLinearGradient(0,0,0,128);a.addColorStop(0,'#fff');a.addColorStop(.25,'#8a8a8a');a.addColorStop(.6,'#2a2a2a');a.addColorStop(1,'#000');g.fillStyle=a;g.fillRect(0,0,126,128);const r=g.createRadialGradient(192,64,0,192,64,62);r.addColorStop(0,'#cfcfcf');r.addColorStop(.35,'#707070');r.addColorStop(1,'#000');g.fillStyle=r;g.fillRect(128,0,128,128);},false);
const NC=4,NRW=32;const SGX={},SGI=SGX;
function buildSigns(names,SGI_){const SGI=SGI_||SGX;let sgN=0;return ctex(2048,2048,(g)=>{g.fillStyle='#222';g.fillRect(0,0,2048,2048);for(const [t,bg] of names){const key=t+bg;if(key in SGI||sgN>=NC*NRW)continue;const k=sgN++;SGI[key]=k;const x=(k%NC)*512,y=Math.floor(k/NC)*64;g.fillStyle=bg;g.fillRect(x,y,512,64);g.fillStyle=lightBg(bg)?'#1a1a1a':'#f7f4ec';let fs=46;g.textAlign='center';g.textBaseline='middle';do{g.font='bold '+fs+'px Arial,Helvetica,sans-serif';fs-=2;}while(g.measureText(t).width>480&&fs>14);g.fillText(t,x+256,y+35);}});}
const sgUV=(k,sg)=>{const c=k%NC,r=Math.floor(k/NC),e=.002,a=c/NC+e,b=(c+1)/NC-e;return[sg<0?b:a,1-(r+1)/NRW+e,sg<0?a:b,1-r/NRW-e];};   // batı cephesinde s soldan sağa azalır

/* ---------- birleştirici ---------- */
function Acc(){this.p=[];this.n=[];this.c=[];this.u=[];}
Acc.prototype.quad=function(a,b,c,d,col,out,uv){let P=[a,b,c,a,c,d],U=uv?[uv[0],uv[1],uv[2],uv[0],uv[2],uv[3]]:null;const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;
 if(out&&nx*out[0]+ny*out[1]+nz*out[2]<0){P=[a,c,b,a,d,c];if(U)U=[uv[0],uv[2],uv[1],uv[0],uv[3],uv[2]];nx=-nx;ny=-ny;nz=-nz;}
 for(let i=0;i<6;i++){const q=P[i];this.p.push(q[0],q[2],-q[1]);this.n.push(nx,nz,-ny);this.c.push(col[0],col[1],col[2]);if(U)this.u.push(U[i][0],U[i][1]);else if(Math.abs(nz)>.7)this.u.push(q[0]/4,q[1]/4);else this.u.push((q[0]*-ny+q[1]*nx)/4,q[2]/4);}};
Acc.prototype.box=function(F,u0,u1,d0,d1,z0,z1,col,o){o=o||{};const P=F.P,a=P(u0,d1,z0),b=P(u1,d1,z0),c=P(u1,d1,z1),d=P(u0,d1,z1),e=P(u0,d0,z0),f=P(u1,d0,z0),g=P(u1,d0,z1),h=P(u0,d0,z1);this.quad(a,b,c,d,col,F.out);if(!o.fr){this.quad(d,c,g,h,mul(col,1.05),[0,0,1]);this.quad(a,b,f,e,mul(col,.72),[0,0,-1]);}if(!o.ns){this.quad(a,d,h,e,mul(col,.92),[-F.t[0],-F.t[1],0]);this.quad(b,c,g,f,mul(col,.92),[F.t[0],F.t[1],0]);}};
Acc.prototype.geo=function(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(this.u,2));g.computeBoundingSphere();return g;};
const frame=(sg,q)=>({P:(u,dep,z)=>{const w=K.W(u,sg*(q-dep));return[w[0],w[1],z];},t:K.D,out:[-sg*K.N[0],-sg*K.N[1],0]});

K.kit=()=>({Acc,facade,shopRow,buildSigns,sgUV,SC,merge,Tm,inst,ctex,rnd,hex,mul,NM,TX_PAVE,TX_WALL,TX_SAND,TX_WIN,TX_SHOP,TX_GLOW,SLAB,drops});
const NM=['wall','sand','win','shop','sign','metal','ban','glow'],SECS=[],SL=180;
const sec=s=>{const k=Math.max(0,Math.floor(s/SL));if(!SECS[k])SECS[k]=Object.fromEntries(NM.map(n=>[n,new Acc()]));return SECS[k];};
let D,GA;const SLAB=.1;
const gz=s=>{const x=(s+20)/10,i=Math.max(0,Math.min(GA.length-2,Math.floor(x))),t=Math.max(0,Math.min(1,x-i));return GA[i][1]*(1-t)+GA[i+1][1]*t;};
K.gz=s=>GA?gz(s):null;

/* ---------- cephe ---------- */
function shopRow(A,F,f,g0,zt,shops,wallC){const G=f.G||gz,SG=f.SG||SGI,sgn=f.G?1:f.sg;const L=f.s1-f.s0;let list=shops.filter(s=>s[0]>=f.s0-1&&s[0]<=f.s1+1);
 const mg=[];for(const s of list)if(!mg.length||s[0]-mg[mg.length-1][0]>2.6)mg.push(s);const n=Math.max(1,mg.length),cut=[f.s0];for(let i=1;i<mg.length;i++)cut.push((mg[i-1][0]+mg[i][0])/2);cut.push(f.s1);
 const bd=f.bd||1,zf0=zt-1.35*bd,zf1=zt-.35*bd;
 for(let i=0;i<n;i++){const a=cut[i],b=cut[i+1],w=b-a;if(w<1)continue;const zb=Math.min(G(a),G(b))+g0-.05,m=Math.max(1,Math.round(w/4.2));
  for(let k=0;k<m;k++){const u0=a+w*k/m+.12,u1=a+w*(k+1)/m-.12,c=Math.floor(rnd(f.i*3+i*7+k*1.7)*8),cx=(c%4)/4,cy=Math.floor(c/4)/2;A.shop.quad(F.P(u0,.1,zb),F.P(u1,.1,zb),F.P(u1,.1,zf0),F.P(u0,.1,zf0),[1,1,1],F.out,[[cx+.004,.5-cy+.005],[cx+.246,.5-cy+.005],[cx+.246,1-cy-.005],[cx+.004,1-cy-.005]]);if(k)A.metal.box(F,u0-.18,u0-.06,.08,.2,zb,zf0,[.2,.21,.22],{fr:1});}
  const nm=mg[i]&&mg[i][2],bg=nm?(SC[nm]||['#26282c','#2f3b46','#3d2f2a','#4a1f22','#21392f','#e6e2d8'][Math.floor(rnd(nm.length*7.3+nm.charCodeAt(0))*6)]):'#3a3b3d';
  A.metal.box(F,a+.06,b-.06,.05,.42,zf0,zf1,hex(bg));
  if(nm){const k=SG[nm+bg];if(k!=null){const U=sgUV(k,sgn),hh=.86*bd,ww=Math.min(w-.3,hh*8),h2=ww/8,mz=(zf0+zf1)/2,mu=(a+b)/2;A.sign.quad(F.P(mu-ww/2,.44,mz-h2/2),F.P(mu+ww/2,.44,mz-h2/2),F.P(mu+ww/2,.44,mz+h2/2),F.P(mu-ww/2,.44,mz+h2/2),[1,1,1],F.out,[[U[0],U[1]],[U[2],U[1]],[U[2],U[3]],[U[0],U[3]]]);}}
  A.wall.box(F,a-.22,a+.22,.02,.34,zb-.4,zt,wallC);if(i===n-1)A.wall.box(F,b-.22,b+.22,.02,.34,zb-.4,zt,wallC);}
 A.wall.box(F,f.s0,f.s1,.02,.36,zf1,zt,wallC,{ns:1});
 if(f.G||f.s1<363||f.s0>590)for(let u=f.s0;u<f.s1-.1;u+=4){const v=Math.min(f.s1,u+4),a=G(u)+SLAB+.03,b=G(v)+SLAB+.03;A.glow.quad(F.P(u,.2,a),F.P(v,.2,b),F.P(v,6.5,b),F.P(u,6.5,a),[1,1,1],[0,0,1],[[.1,.99],[.4,.99],[.4,.02],[.1,.02]]);}}
function facade(f,shops){const st=f.st||styleOf(f);if(st.skip&&!st.sign)return;const G=f.G||gz,A=f.A||sec((f.s0+f.s1)/2),F=f.F||frame(f.sg,f.q),L=f.s1-f.s0,W=hex(st.w||'#cccccc'),Bc=hex(st.b||st.w||'#bbbbbb');
 const gm=G((f.s0+f.s1)/2),top=f.top;
 if(st.sign){const mg=shops.filter(s=>s[0]>=f.s0&&s[0]<=f.s1);let last=-9;for(const s of mg){if(s[0]-last<5)continue;last=s[0];const bg=SC[s[2]]||'#2c2f33',k=SGI[s[2]+bg];if(k==null)continue;const U=sgUV(k,f.sg),z=G(s[0])+3.9,F2=frame(f.sg,f.q-.75);A.metal.box(F2,s[0]-2.1,s[0]+2.1,-.1,.06,z-.35,z+.35,hex(bg));A.sign.quad(F2.P(s[0]-2,.08,z-.25),F2.P(s[0]+2,.08,z-.25),F2.P(s[0]+2,.08,z+.25),F2.P(s[0]-2,.08,z+.25),[1,1,1],F2.out,[[U[0],U[1]],[U[2],U[1]],[U[2],U[3]],[U[0],U[3]]]);}return;}
 if(st.t==='sand'&&!st.gh){A.sand.quad(F.P(f.s0,.12,gm-1),F.P(f.s1,.12,gm-1),F.P(f.s1,.12,top),F.P(f.s0,.12,top),W,F.out);A.sand.box(F,f.s0,f.s1,.1,.4,top-.35,top+.05,mul(W,1.1));return;}
 const zt=gm+st.gh;if(top-zt<1.5){shopRow(A,F,f,0,Math.max(zt-.6,top),shops,W);A.wall.box(F,f.s0,f.s1,0,.5,Math.max(zt-.6,top)-.01,Math.max(zt-.6,top)+.4,W);return;}
 const nF=Math.max(1,Math.round((top-zt-.5)/st.fh)),fh=(top-.5-zt)/nF,nB=Math.max(1,Math.round(L/st.bay)),bw=L/nB,Wa=st.t==='sand'?A.sand:A.wall,uo=Math.floor(rnd(f.i)*4),vo=Math.floor(rnd(f.i+5)*4);
 // cam arka düzlemi
 A.win.quad(F.P(f.s0,.08,zt),F.P(f.s1,.08,zt),F.P(f.s1,.08,top-.4),F.P(f.s0,.08,top-.4),[1,1,1],F.out,[[uo/4,vo/4],[(uo+nB)/4,vo/4],[(uo+nB)/4,(vo+nF)/4],[uo/4,(vo+nF)/4]]);
 const pier=(w,dp,c,ac)=>{for(let i=0;i<=nB;i++){const u=f.s0+i*bw;(ac||Wa).box(F,Math.max(f.s0,u-w/2),Math.min(f.s1,u+w/2),.06,dp,zt,top-.3,c,{fr:1});}},span=(lo,hi,dp,c,ac)=>{for(let j=0;j<=nF;j++){const z=zt+j*fh;(ac||Wa).box(F,f.s0,f.s1,.06,dp,Math.max(zt,z-lo),Math.min(top,z+hi),c,{ns:1});}};
 if(st.t==='grid'){span((st.sh||1)*.35,(st.sh||1)*.65,.3,W);pier(st.pw||.7,.36,W);if(st.b&&st.b!==st.w)for(let j=0;j<nF;j++)A.metal.box(F,f.s0,f.s1,.1,.44,zt+j*fh+.95,zt+j*fh+1.0,Bc,{ns:1});}
 else if(st.t==='band'){span(.45,1.05,.42,W);pier(.12,.18,Bc,A.metal);if(st.gl)for(let j=0;j<=nF;j++)A.metal.box(F,f.s0,f.s1,.42,.52,zt+j*fh-.45,zt+j*fh-.3,Bc,{ns:1});}
 else if(st.t==='putz'||st.t==='sand'){span(.55,.95,.26,W);pier(bw*.5,.26,W);for(let j=0;j<nF;j++)for(let i=0;i<nB;i++){const u=f.s0+(i+.5)*bw,z=zt+j*fh+.95;Wa.box(F,u-bw*.29,u+bw*.29,.24,.36,z-.12,z,Bc);if(st.b)Wa.box(F,u-bw*.29,u+bw*.29,.24,.33,z+fh-1.5,z+fh-1.36,Bc);}}
 else if(st.t==='glas'){span(.22,.22,.16,W,A.metal);pier(.1,.24,W,A.metal);if(st.strut)for(let i=0;i<=nB;i++){const u=f.s0+i*bw;A.metal.quad(F.P(u-.07,.3,zt+.4),F.P(u+.07,.3,zt+.4),F.P(u+.07,1.3,top-1),F.P(u-.07,1.3,top-1),[.75,.77,.79],F.out);}if(st.strut){A.metal.box(F,f.s0,f.s1,.1,1.7,top-1,top-.72,[.86,.87,.87]);A.metal.box(F,f.s0,f.s1,.1,1.5,zt-.25,zt,[.86,.87,.87]);}}
 else if(st.t==='fin'){span(.4,.4,.2,W);pier(.34,.55,W);}
 else if(st.t==='panel'){ // Galeria: gri metal paneller, yatay derz, üç cam cumba
  const gb=[[.06,.24],[.42,.66],[.80,.93]];let c0=0;const pn=(a,b)=>{const u0=f.s0+a*L,u1=f.s0+b*L,rows=Math.round((top-zt)/1.15),h=(top-zt)/rows;for(let r=0;r<rows;r++){const dark=r%5===2;A.metal.box(F,u0,u1,.1,dark?.2:.34,zt+r*h+.03,zt+(r+1)*h-.02,dark?[.33,.34,.35]:mul(W,.95+.08*rnd(r*3+u0)),{});}};
  for(const [a,b] of gb){pn(c0,a);c0=b;const u0=f.s0+a*L,u1=f.s0+b*L;A.win.box(F,u0,u1,.1,.95,zt+1.4,top-1.6,[.86,.97,1]);A.metal.box(F,u0-.1,u1+.1,.1,1.0,top-1.6,top-1.4,[.7,.72,.73]);A.metal.box(F,u0-.1,u1+.1,.1,1.0,zt+1.2,zt+1.4,[.7,.72,.73]);for(let k=1;k<6;k++)A.metal.box(F,u0,u1,.95,1.0,zt+1.4+(top-3-zt)*k/6,zt+1.46+(top-3-zt)*k/6,[.55,.58,.6],{ns:1});}pn(c0,1);
  A.metal.box(F,f.s0,f.s1,.1,1.6,zt-.3,zt,[.5,.51,.52]);}
 else if(st.t==='geruest'){span(.35,.2,.3,W);pier(.45,.3,W);for(let j=0;j<=nF;j++){A.metal.box(F,f.s0,f.s1,.9,2.0,zt+j*fh-.05,zt+j*fh+.02,[.62,.5,.32]);for(const q of [1,.5])A.metal.box(F,f.s0,f.s1,1.98,2.03,zt+j*fh+q-.02,zt+j*fh+q+.03,[.72,.74,.75],{ns:1});}for(let u=f.s0;u<=f.s1;u+=2.5){A.metal.box(F,u-.03,u+.03,1.98,2.04,gm-.3,top+1,[.7,.72,.73],{});A.metal.box(F,u-.03,u+.03,.9,.96,gm-.3,top+1,[.7,.72,.73],{});}
  A.wall.quad(F.P(f.s0,2.1,zt+fh),F.P(f.s1,2.1,zt+fh),F.P(f.s1,2.1,top+.6),F.P(f.s0,2.1,top+.6),[.82,.85,.86],F.out);}
 Wa.box(F,f.s0,f.s1,.04,.5,top-.35,top+.12,mul(W,1.04));
 if(st.t==='geruest'){fence(f.s0,f.s1,f.sg,f.q-2.6,'b');return;}
 shopRow(A,F,f,0,zt,shops,st.t==='sand'?mul(W,1.15):W);}

/* ---------- çit, moloz, vinç ---------- */
const COL=K.COL=[];
function fence(s0,s1,sg,q,kind){const F=frame(sg,q),n=Math.max(1,Math.round((s1-s0)/2.5)),w=(s1-s0)/n;for(let i=0;i<n;i++){const a=s0+i*w,g=gz(a+w/2),A=sec(a),c=kind==='b'?[[.12,.16,.42],[.12,.16,.42],[.86,.86,.84],[.45,.12,.16]][Math.floor(rnd(i*3.3+s0)*4)]:[[.13,.15,.2],[.13,.15,.2],[.78,.26,.14]][Math.floor(rnd(i*2.1+s0)*3)];A.metal.box(F,a+.02,a+w-.02,0,.06,g-.3,g+2.5,c);}
 const t=kind==='b'?'SCHLOSSGARTENQUARTIER':'PATIO',k=SGI[t+(kind==='b'?'#1f2a6b':'#21262f')];if(k!=null){const U=sgUV(k,sg);for(let s=s0+4;s+8.5<s1;s+=16){const g=gz(s+4);sec(s).ban.quad(F.P(s,.09,g+1),F.P(s+8,.09,g+1),F.P(s+8,.09,g+2),F.P(s,.09,g+2),[1,1,1],F.out,[[U[0],U[1]],[U[2],U[1]],[U[2],U[3]],[U[0],U[3]]]);}}
 COL.push([s0,s1,sg*q-.4,sg*q+.4]);}
function rubble(s,q,R,H,seed,c){const w=K.W(s,q),g=gz(s),A=sec(s).wall,n=18,m=5;const P=(i,j)=>{const a=i/n*2*PI,r=R*(1-j/m)*(1+.25*(rnd((i%n)*3+j*7+seed)-.5)),z=g-.2+H*Math.pow(j/m,.8)*(1+.3*(rnd((i%n)*5+j*11+seed)-.5));return[w[0]+Math.cos(a)*r,w[1]+Math.sin(a)*r*.7,z];};
 for(let j=0;j<m;j++)for(let i=0;i<n;i++)A.quad(P(i,j),P(i+1,j),P(i+1,j+1),P(i,j+1),mul(c,.8+.4*rnd(i*j+seed)),[0,0,1]);}
function slabBox(s0,s1,q0,q1,z0,z1,c,ac){const A=sec((s0+s1)/2)[ac||'wall'],F={P:(u,d,z)=>{const w=K.W(u,q0+d);return[w[0],w[1],z];},t:K.D,out:K.N.concat(0)};A.box(F,s0,s1,0,q1-q0,z0,z1,c);const a=F.P(s0,0,z0),b=F.P(s1,0,z0),e=F.P(s1,0,z1),d=F.P(s0,0,z1);A.quad(a,b,e,d,mul(c,.9),[-K.N[0],-K.N[1],0]);}
function crane(s,q,H,J,ang){const w=K.W(s,q),g=gz(s),P=[],y=[.93,.72,.1],A=sec(s).metal;const bar=(a,b,t,c)=>{const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],l=Math.hypot(dx,dy,dz)||1;let u=Math.abs(dz/l)>.9?[1,0,0]:[-dy/Math.hypot(dx,dy),dx/Math.hypot(dx,dy),0];const v=[(dy*u[2]-dz*u[1])/l,(dz*u[0]-dx*u[2])/l,(dx*u[1]-dy*u[0])/l],h=t/2,C=(p,i,j)=>[p[0]+(u[0]*i+v[0]*j)*h,p[1]+(u[1]*i+v[1]*j)*h,p[2]+(u[2]*i+v[2]*j)*h];
  for(const [i,j,k,m] of [[1,1,1,-1],[1,-1,-1,-1],[-1,-1,-1,1],[-1,1,1,1]]){const o=[u[0]*(i+k)+v[0]*(j+m),u[1]*(i+k)+v[1]*(j+m),u[2]*(i+k)+v[2]*(j+m)];A.quad(C(a,i,j),C(a,k,m),C(b,k,m),C(b,i,j),c||y,o);}};
 const r=.9;for(const [i,j] of [[1,1],[1,-1],[-1,-1],[-1,1]])bar([w[0]+i*r,w[1]+j*r,g],[w[0]+i*r,w[1]+j*r,g+H],.16);for(let k=0;k<H/3-1;k++){const z=g+k*3,f=k%2?1:-1;bar([w[0]-f*r,w[1]-r,z],[w[0]+f*r,w[1]-r,z+3],.07);bar([w[0]-f*r,w[1]+r,z],[w[0]+f*r,w[1]+r,z+3],.07);bar([w[0]-r,w[1]-f*r,z],[w[0]-r,w[1]+f*r,z+3],.07);bar([w[0]+r,w[1]-f*r,z],[w[0]+r,w[1]+f*r,z+3],.07);}
 const c=Math.cos(ang),d=Math.sin(ang),zz=g+H,E=(t,o,h)=>[w[0]+c*t-d*o,w[1]+d*t+c*o,zz+h];bar(E(-14,.7,0),E(J,.7,0),.14);bar(E(-14,-.7,0),E(J,-.7,0),.14);bar(E(-2,0,1.5),E(J,0,1.1),.12);for(let t=0;t<J;t+=2){bar(E(t,.7,0),E(t+1,0,1.3),.06);bar(E(t,-.7,0),E(t+1,0,1.3),.06);}bar(E(0,0,0),E(0,0,7),.3);bar(E(0,0,7),E(J*.65,0,1.3),.05,[.3,.3,.3]);bar(E(0,0,7),E(-13,0,.2),.05,[.3,.3,.3]);bar(E(-13.5,0,-1.6),E(-10.5,0,-1.6),2.2,[.6,.6,.58]);bar(E(J*.55,0,0),E(J*.55,0,-16),.04,[.2,.2,.2]);}

/* ---------- kurulum ---------- */
function build(j){D=j;GA=j.axis;
 const t0=performance.now(),shops=j.shops.concat(EXTRA.map(e=>[e[0],e[1],e[2]])).sort((a,b)=>a[0]-b[0]);
 const nm=[['SCHLOSSGARTENQUARTIER','#1f2a6b'],['PATIO','#21262f'],['Haus der Katholischen Kirche','#8d6655'],['WILHELMSBAU','#2d5f86']];
 for(const s of shops){const n=s[2];nm.push([n,SC[n]||null]);}
 for(const e of nm)if(!e[1])e[1]=['#26282c','#2f3b46','#3d2f2a','#4a1f22','#21392f','#e6e2d8'][Math.floor(rnd(e[0].length*7.3+e[0].charCodeAt(0))*6)];
 const sgT=buildSigns(nm);
 for(const f of j.front)try{facade(f,shops.filter(s=>s[1]===f.sg));}catch(e){console.error('Königstraße cephe',f.n,e);}
 church();
 // 1A yıkıldı: alçak beton kalıntı + çit + moloz + vinç (PDF s. 6-7)
 {const g=gz(20);slabBox(-10,44,17,34,g+4.4,g+5.3,[.55,.54,.52]);for(let s=-8;s<44;s+=6.4)for(const q of [18,26,33])slabBox(s,s+.6,q,q+.6,g-.5,g+4.4,[.48,.47,.45]);slabBox(-10,44,34,34.4,g-.5,g+4.6,[.42,.41,.4]);rubble(50,24,6,3.2,3,[.6,.57,.53]);rubble(30,14.8+8,4,1.6,9,[.55,.5,.45]);fence(-16,59,1,14.4,'b');crane(52,33,46,38,2.5);}
 // Patio 23-25: çukur görünümlü şantiye
 {const g=gz(772);slabBox(757,789,14,40,g+.02,g+.06,[.47,.38,.28]);rubble(767,28,6,2.2,21,[.55,.43,.31]);rubble(782,24,4,1.4,33,[.5,.4,.3]);for(let s=759;s<789;s+=5)for(const q of [31,38])slabBox(s,s+.5,q,q+.5,g,g+3.4,[.6,.59,.57]);slabBox(757,789,30.8,38.6,g+3.4,g+3.7,[.62,.61,.59]);fence(756.4,789.5,1,13.2,'p');crane(774,34,40,34,.6);}
 for(const [a,b] of [[24,360],[600,1050]])for(let s=a,i=0;s<b;s+=28,i++){const q=i%2?-7.6:9.4,z=gz(s)+SLAB+.035,P=(u,v)=>{const w=K.W(s+u,q+v);return[w[0],w[1],z];};sec(s).glow.quad(P(-5,-5),P(5,-5),P(5,5),P(-5,5),[1,1,1],[0,0,1],[[.51,.02],[.99,.02],[.99,.98],[.51,.98]]);}
 const cam=[],mk=(m,name,cast,recv)=>{SECS.forEach((S,k)=>{if(!S||!S[name].p.length)return;const me=new THREE.Mesh(S[name].geo(),m);me.castShadow=cast;me.receiveShadow=recv;me.matrixAutoUpdate=false;me.userData.s=(k+.5)*SL;root.add(me);cam.push(me);});};
 const mW=new THREE.MeshLambertMaterial({vertexColors:true,map:TX_WALL()}),mSa=new THREE.MeshLambertMaterial({vertexColors:true,map:TX_SAND()}),mWi=new THREE.MeshLambertMaterial({vertexColors:true,map:TX_WIN()}),shT=TX_SHOP(),mSh=new THREE.MeshLambertMaterial({map:shT,emissive:0xffffff,emissiveMap:shT,emissiveIntensity:.25}),mSg=new THREE.MeshLambertMaterial({map:sgT,emissive:0xffffff,emissiveMap:sgT,emissiveIntensity:.2}),mMe=new THREE.MeshLambertMaterial({vertexColors:true});
 if(typeof NIGHT!=='undefined'&&NIGHT.windowGlow)NIGHT.windowGlow(mWi,{cell:[2.7,3.6],frac:.13});
 mk(mW,'wall',true,true);mk(mSa,'sand',true,true);mk(mWi,'win',false,true);mk(mSh,'shop',false,false);mk(mSg,'sign',false,false);mk(mMe,'metal',true,true);mk(new THREE.MeshLambertMaterial({map:sgT}),'ban',false,true);
 const mG=K.glowM=new THREE.MeshBasicMaterial({map:TX_GLOW(),color:0xffc98a,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-12});if(typeof NIGHT!=='undefined'&&NIGHT.skip)NIGHT.skip(mG);mk(mG,'glow',false,false);
 ground();trees();furniture();fountains();
 for(const s of NM)SECS.forEach(S=>{if(S)S[s]=null;});
 // kendi program anahtarı: NIGHT yaması varsayılan anahtarda bütün malzemeleri aynı sanıyor (yoksa zemin, çim programıyla çiziliyor)
 root.traverse(o=>{const m=o.material;if(m&&!m.userData.kk&&m.onBeforeCompile.toString().length<40&&!Object.prototype.hasOwnProperty.call(m,'customProgramCacheKey')){m.userData.kk=1;m.customProgramCacheKey=()=>'koenig1';}});
 try{root.traverse(o=>{if(o.material&&NIGHT.patchMat)NIGHT.patchMat(o.material);});}catch(e){}
 setInterval(()=>{const n=(typeof NIGHT!=='undefined'&&NIGHT.U&&NIGHT.U.uNight)?NIGHT.U.uNight.value:0;mSh.emissiveIntensity=.22+.75*n;mSg.emissiveIntensity=.18+.9*n;mG.opacity=.95*n;if(K.leafM)K.leafM.emissiveIntensity=.045*(1-n);if(K.lampM)K.lampM.emissiveIntensity=2.2*n;
  const c=K.SQ(camera.position.x,-camera.position.z),far=typeof TOUCH!=='undefined'&&TOUCH.on?380:700;for(const m of cam)m.visible=Math.abs(m.userData.s-c[0])<far+SL/2&&Math.abs(c[1])<far;},400);
 K.ready=true;K.ms=Math.round(performance.now()-t0);}

/* Domkirche St. Eberhard (7A, s 296-326): kızıl kumtaşı düz cephe, haçlı yuvarlak pencere, kemerli portallar, geniş merdiven, bakır başlıklı kule (fotoğraf [84],[439]) */
const STEP={s0:297,s1:324,q0:13.4,q1:9.6,n:7,h:.15};
function church(){const F=frame(1,13.5),A=sec(310),g=gz(310),top=(D.front.find(f=>f.i===316&&f.c==='core')||{top:g+16}).top,cs=310.2;
 const disc=(Ac,r0,r1,dep,z,c,n)=>{for(let i=0;i<n;i++){const a=i/n*2*PI,b=(i+1)/n*2*PI,p=(r,t)=>F.P(cs+Math.cos(t)*r,dep,z+Math.sin(t)*r);Ac.quad(p(r0,a),p(r1,a),p(r1,b),p(r0,b),c,F.out,Ac===A.win?[[.05,.05],[.2,.05],[.2,.2],[.05,.2]]:null);}};
 disc(A.sand,2.7,3.2,.24,g+11.6,[.62,.47,.4],28);disc(A.win,.02,2.7,.2,g+11.6,[.5,.55,.65],28);A.sand.box(F,cs-.22,cs+.22,.2,.34,g+8.9,g+14.3,[.6,.45,.38]);A.sand.box(F,cs-2.7,cs+2.7,.2,.34,g+11.38,g+11.82,[.6,.45,.38]);
 const h0=STEP.n*STEP.h;for(let k=-2;k<=2;k++){const u=cs+k*3.4,w=1.05,zb=g+h0,zs=zb+3.1;A.metal.quad(F.P(u-w,.2,zb),F.P(u+w,.2,zb),F.P(u+w,.2,zs),F.P(u-w,.2,zs),[.17,.13,.11],F.out);for(let i=0;i<8;i++){const a=i/8*PI,b=(i+1)/8*PI;A.metal.quad(F.P(u,.2,zs),F.P(u+Math.cos(a)*w,.2,zs+Math.sin(a)*w),F.P(u+Math.cos(b)*w,.2,zs+Math.sin(b)*w),F.P(u,.2,zs),[.17,.13,.11],F.out);for(const [r0,r1] of [[w,w+.28]])A.sand.quad(F.P(u+Math.cos(a)*r0,.26,zs+Math.sin(a)*r0),F.P(u+Math.cos(a)*r1,.26,zs+Math.sin(a)*r1),F.P(u+Math.cos(b)*r1,.26,zs+Math.sin(b)*r1),F.P(u+Math.cos(b)*r0,.26,zs+Math.sin(b)*r0),[.66,.5,.42],F.out);}A.metal.box(F,u-.03,u+.03,.2,.26,zb,zs,[.32,.24,.18]);}
 for(let i=0;i<STEP.n;i++){const d=(STEP.q0-STEP.q1)/STEP.n;slabBox(STEP.s0,STEP.s1,STEP.q1+i*d,STEP.q0+.3,g-.4+(i?i*STEP.h:0),g+(i+1)*STEP.h,[.66,.56,.5]);}
 for(const s of [STEP.s0+.2,STEP.s1-.2]){for(let k=0;k<5;k++){const q=STEP.q1+.3+k*.8,z=g+Math.min(STEP.n,Math.floor((q-STEP.q1)/((STEP.q0-STEP.q1)/STEP.n))+1)*STEP.h;slabBox(s-.03,s+.03,q,q+.06,z,z+1,[.4,.41,.42],'metal');if(k<4)slabBox(s-.03,s+.03,q,q+.8,z+.98,z+1.04,[.4,.41,.42],'metal');}}
 // kule: cephe ortasının arkasında; koyu dik lameller, yeşil bakır başlık, haç
 const T=slabBox,z0=top-1,z1=top+10.5;T(cs-2.3,cs+2.3,16.2,20.8,z0,z1,[.3,.34,.35],'metal');for(let k=0;k<9;k++){const u=cs-2.2+k*.55;T(u-.07,u+.07,15.95,16.2,z0+3,z1,[.42,.47,.47],'metal');}T(cs-2.6,cs+2.6,15.9,21.1,z1,z1+.35,[.42,.62,.55],'metal');
 const M=sec(310).metal,R=[[2.35,0],[2.2,1],[1.7,1.9],[.9,2.6],[.45,3.2],[.06,4.2]],c0=K.W(cs,18.5);for(let i=0;i<R.length-1;i++)for(let k=0;k<8;k++){const a=k/8*2*PI+PI/8,b=(k+1)/8*2*PI+PI/8,p=(r,t)=>[c0[0]+Math.cos(t)*r[0],c0[1]+Math.sin(t)*r[0],z1+.35+r[1]];M.quad(p(R[i],a),p(R[i],b),p(R[i+1],b),p(R[i+1],a),[.45,.67,.59],[Math.cos((a+b)/2),Math.sin((a+b)/2),.4]);}
 T(cs-.04,cs+.04,18.46,18.54,z1+4,z1+6.4,[.75,.68,.4],'metal');T(cs-.5,cs+.5,18.46,18.54,z1+5.5,z1+5.6,[.75,.68,.4],'metal');}
K.floorH=function(x,y){if(!GA)return null;const [s,q]=K.SQ(x,y);if(s>STEP.s0&&s<STEP.s1&&q>STEP.q1&&q<STEP.q0+.4){const d=(STEP.q0-STEP.q1)/STEP.n;return gz(310)+Math.min(STEP.n,Math.floor((q-STEP.q1)/d)+1)*STEP.h;}if(((s>14&&s<362)||(s>590&&s<1062))&&Math.abs(q)<11)return hAt(x,y)+SLAB;return null;};

/* zemin: cepheden cepheye taş plak örtüsü */
function ground(){const m=new THREE.MeshLambertMaterial({map:TX_PAVE(),color:new THREE.Color(1.42,1.42,1.42),polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6});
 const inOp=(x,y)=>{if(typeof UBAHN_OPENINGS==='undefined')return false;for(const O of UBAHN_OPENINGS){const dx=x-O.cx,dy=y-O.cy,c=Math.cos(O.rot),s=Math.sin(O.rot);if(Math.abs(dx*c+dy*s)<O.l/2+1.4&&Math.abs(-dx*s+dy*c)<O.w/2+1.2)return true;}return false;};
 for(const R of D.ground){const P=[],N=[],U=[],I=[];R.forEach((r,i)=>{for(let k=0;k<13;k++){const q=r[1]+(r[2]-r[1])*k/12,w=K.W(r[0],q);P.push(w[0],r[3+k]+SLAB,-w[1]);N.push(0,1,0);U.push(q/7.2,r[0]/7.2);}});
  for(let i=0;i<R.length-1;i++)for(let k=0;k<12;k++){const a=i*13+k,b=a+1,c=a+13,d=c+1,mx=(P[a*3]+P[d*3])/2,my=-(P[a*3+2]+P[d*3+2])/2;if(inOp(mx,my))continue;I.push(a,c,b,b,c,d);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);
  // sarım yukarı mı? değilse çevir
  {const v=i=>new THREE.Vector3(P[I[i]*3],P[I[i]*3+1],P[I[i]*3+2]),n=v(1).sub(v(0)).cross(v(2).sub(v(0)));if(n.y<0)for(let i=0;i<I.length;i+=3){const t=I[i+1];I[i+1]=I[i+2];I[i+2]=t;}g.setIndex(I);}
  const me=new THREE.Mesh(g,m);me.receiveShadow=true;me.matrixAutoUpdate=false;root.add(me);}}

const q4=new THREE.Quaternion(),Yv=new THREE.Vector3(0,1,0),m4=new THREE.Matrix4(),v3=new THREE.Vector3(),s3=new THREE.Vector3();
function inst(geo,mat,L,cast,par){const im=new THREE.InstancedMesh(geo,mat,L.length);L.forEach((e,i)=>{q4.setFromAxisAngle(Yv,e[3]||0);m4.compose(v3.set(e[0],e[2],-e[1]),q4,s3.set(e[4]||1,e[5]||e[4]||1,e[4]||1));im.setMatrixAt(i,m4);});im.castShadow=!!cast;im.receiveShadow=true;im.frustumCulled=false;(par||root).add(im);return im;}
function trees(){const T=window.__trees;if(!T||!T.S)return;const by=[[],[],[]];D.trees.forEach((t,i)=>{const w=K.W(t[0],t[1]),r=2.95*(.9+rnd(i*3.3)*.25);if(t[0]>365&&t[0]<590)return;by[i%3].push([w[0],w[1],t[2]-.08,rnd(i*5.3)*6.28,r,r*(1.22+rnd(i*2.2)*.2)]);if(typeof SP_COLLIDERS!=='undefined')SP_COLLIDERS.push([w[0],w[1],.32]);});
 const lm=T.mats.cinar.leaf.clone();T.windPatch(lm);lm.color.setRGB(1.12,1.1,1.0);lm.emissive.setHex(0x2f3d1c);lm.emissiveIntensity=.045;lm.customProgramCacheKey=()=>'koenigleaf';K.leafM=lm;   // yaprağın ışık geçirmesi
 by.forEach((L,v)=>{if(!L.length)return;const S=T.S[0][v].hi;inst(S.trunk,T.mats.cinar.bark,L,true);const l=inst(S.leaf,lm,L,true);l.receiveShadow=true;});}
function merge(L){const P=[],N=[],C=[];for(const [g0,m,c] of L){const g=g0.index?g0.toNonIndexed():g0.clone();g.applyMatrix4(m);const p=g.attributes.position.array,n=g.attributes.normal.array;for(let i=0;i<p.length;i++){P.push(p[i]);N.push(n[i]);}for(let i=0;i<p.length/3;i++)C.push(c[0],c[1],c[2]);}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));return g;}
const Tm=(x,y,z,rx,ry,rz,sx,sy,sz)=>new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx||0,ry||0,rz||0)),new THREE.Vector3(sx||1,sy||1,sz||1));
function furniture(){const dk=[.2,.21,.22],st=[.62,.64,.66],mM=new THREE.MeshLambertMaterial({vertexColors:true}),yaw=Math.atan2(K.D[1],K.D[0]);
 // halka bank: ağacın çevresinde boru halka + ayaklar + iki oturma tablası; ağaç çukuru
 const B=[[new THREE.TorusGeometry(1.15,.045,6,28),Tm(0,.5,0,PI/2),dk],[new THREE.TorusGeometry(1.0,.03,5,24),Tm(0,.44,0,PI/2),dk],[new THREE.CylinderGeometry(1.05,1.05,.03,24),Tm(0,.0,0),[.40,.36,.30]]];for(let k=0;k<6;k++){const a=k/6*2*PI;B.push([new THREE.CylinderGeometry(.03,.03,.5,5),Tm(Math.cos(a)*1.1,.25,Math.sin(a)*1.1),dk]);}
 for(const a of [.6,3.7])B.push([new THREE.TorusGeometry(1.08,.17,4,8,.9),Tm(0,.5,0,PI/2,0,a,1,1,.18),st]);
 const TL=D.trees.filter(t=>t[0]<360||t[0]>592),bl=TL.map((t,i)=>{const w=K.W(t[0],t[1]);return[w[0],w[1],t[2]+SLAB,rnd(i)*6.28,1];});inst(merge(B),mM,bl,false);if(typeof SP_COLLIDERS!=='undefined')for(const b of bl)SP_COLLIDERS.push([b[0],b[1],1.0]);
 // çift kollu lamba (fotoğraf [76],[411]): iki ince direk, üstte dışa kıvrılan kollar ve yuvarlak başlıklar
 const Lp=[],Lh=[];for(const s of [-1,1]){Lp.push([new THREE.CylinderGeometry(.045,.055,4.6,7),Tm(s*.13,2.3,0),st]);const c=new THREE.CatmullRomCurve3([new THREE.Vector3(s*.13,4.55,0),new THREE.Vector3(s*.2,5.05,0),new THREE.Vector3(s*.5,5.35,0),new THREE.Vector3(s*.95,5.3,0)]);Lp.push([new THREE.TubeGeometry(c,10,.04,6,false),Tm(0,0,0),st]);Lp.push([new THREE.TorusGeometry(.34,.035,6,18),Tm(s*1.1,5.24,0,PI/2),st]);Lh.push([new THREE.CylinderGeometry(.31,.31,.05,18),Tm(s*1.1,5.24,0),[1,.95,.85]]);}
 Lp.push([new THREE.CylinderGeometry(.03,.03,.3,5),Tm(0,1.2,0,0,0,PI/2),st],[new THREE.CylinderGeometry(.03,.03,.3,5),Tm(0,3.8,0,0,0,PI/2),st]);
 const LL=[];for(const [a,b] of [[24,360],[600,1050]])for(let s=a,i=0;s<b;s+=28,i++){const q=i%2?-7.6:9.4,w=K.W(s,q);LL.push([w[0],w[1],gz(s)+.06,yaw+PI/2,1]);if(typeof SP_COLLIDERS!=='undefined')SP_COLLIDERS.push([w[0],w[1],.25]);}
 inst(merge(Lp),mM,LL,true);const lm=K.lampM=new THREE.MeshLambertMaterial({color:0xf4efe2,emissive:0xffd9a6,emissiveIntensity:0});inst(merge(Lh),lm,LL,false);
 // çöp kutusu, afiş sütunu, ışıklı pano (OSM konumları)
 const bin=[],col=[],bb=[];for(const [k,s,q] of D.mob){const w=K.W(s,q),e=[w[0],w[1],gz(s),yaw,1];if(k==='bin')bin.push(e);else if(k==='column')col.push(e);else if(k==='billboard'||k==='poster_box'||k==='map')bb.push(e);}
 if(!bin.length||bin.length<14)for(let s=60;s<1040;s+=62)if(s<360||s>600){const w=K.W(s,-7);bin.push([w[0],w[1],gz(s),yaw,1]);}
 inst(merge([[new THREE.CylinderGeometry(.24,.22,.85,12),Tm(0,.5,0),[.3,.31,.32]],[new THREE.CylinderGeometry(.27,.27,.06,12),Tm(0,.95,0),dk]]),mM,bin,true);
 if(col.length)inst(merge([[new THREE.CylinderGeometry(.65,.65,3.1,20),Tm(0,1.65,0),[.72,.28,.22]],[new THREE.CylinderGeometry(.68,.68,.3,20),Tm(0,.15,0),dk],[new THREE.CylinderGeometry(.5,.74,.35,20),Tm(0,3.35,0),dk],[new THREE.CylinderGeometry(.66,.66,1.1,20),Tm(0,1.5,0),[.9,.86,.72]]]),mM,col,true);
 if(bb.length)inst(merge([[new THREE.BoxGeometry(1.4,2.7,.22),Tm(0,1.5,0),dk],[new THREE.BoxGeometry(1.2,1.8,.24),Tm(0,1.8,0),[.36,.62,.78]],[new THREE.BoxGeometry(1.22,.5,.25),Tm(0,1.25,0),[.93,.9,.82]],[new THREE.BoxGeometry(1.1,.2,.2),Tm(0,.1,0),dk]]),mM,bb,true);
 for(const e of col.concat(bb))if(typeof SP_COLLIDERS!=='undefined')SP_COLLIDERS.push([e[0],e[1],.7]);}

/* fıskiyeler: Pusteblume (s 220) + Aquamobil (s 137) + Rotebühl boruları (s 1076) */
function fountains(){const mM=new THREE.MeshLambertMaterial({vertexColors:true}),tr=[.74,.7,.63];
 const at=(s,q)=>{const w=K.W(s,q),g=new THREE.Group();g.position.set(w[0],gz(s)+.05,-w[1]);root.add(g);return g;},add=(g,L)=>{const m=new THREE.Mesh(merge(L),mM);m.castShadow=m.receiveShadow=true;g.add(m);};
 const water=new THREE.MeshLambertMaterial({color:0x5f7f86,transparent:true,opacity:.82});
 {const g=at(219.7,3.0),R=3.1;const lath=(p,n)=>new THREE.LatheGeometry(p.map(v=>new THREE.Vector2(v[0],v[1])),n||48);add(g,[[lath([[R+.3,0],[R+.3,.52],[R+.22,.6],[R-.22,.6],[R-.28,.5],[R-.28,.1]]),Tm(0,0,0),tr],[new THREE.CylinderGeometry(.2,.3,.7,10),Tm(0,.35,0),[.35,.36,.36]]]);
  const w=new THREE.Mesh(new THREE.CircleGeometry(R-.26,40),water);w.rotation.x=-PI/2;w.position.y=.42;g.add(w);
  const L=[],tips=[],c0=.75,Rs=1.55;for(let i=0;i<110;i++){const y=1-(i+.5)/110*1.02,r=Math.sqrt(Math.max(0,1-y*y)),a=i*2.39996,d=new THREE.Vector3(Math.cos(a)*r,y,Math.sin(a)*r);const t=new THREE.CylinderGeometry(.012,.014,Rs,4);const m=new THREE.Matrix4().compose(d.clone().multiplyScalar(Rs/2).add(new THREE.Vector3(0,c0,0)),new THREE.Quaternion().setFromUnitVectors(Yv,d),new THREE.Vector3(1,1,1));L.push([t,m,[.42,.43,.42]]);tips.push(d);}
  add(g,L);
  // her çubuğun ucunda ince su çanağı: yarı saydam diskler + damla bulutu
  const P=[],N=[],A=[];for(const d of tips){const u=new THREE.Vector3().crossVectors(d,Math.abs(d.y)>.9?new THREE.Vector3(1,0,0):Yv).normalize(),v=new THREE.Vector3().crossVectors(d,u),c=d.clone().multiplyScalar(Rs).add(new THREE.Vector3(0,c0,0));for(let k=0;k<9;k++){const a=k/9*2*PI,b=(k+1)/9*2*PI,p=t=>c.clone().addScaledVector(u,Math.cos(t)*.3).addScaledVector(v,Math.sin(t)*.3).addScaledVector(d,-.1);const e=p(a),f=p(b);P.push(c.x,c.y,c.z,e.x,e.y,e.z,f.x,f.y,f.z);for(let i=0;i<3;i++)N.push(d.x,d.y,d.z);A.push(.12,.62,.62);}}
  const wg=new THREE.BufferGeometry();wg.setAttribute('position',new THREE.Float32BufferAttribute(P,3));wg.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));wg.setAttribute('aA',new THREE.Float32BufferAttribute(A,1));
  const wm=new THREE.MeshLambertMaterial({color:0xe6f0f3,transparent:true,depthWrite:false,side:THREE.DoubleSide});wm.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float aA;varying float vA;').replace('#include <begin_vertex>','#include <begin_vertex>\nvA=aA;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vA;').replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.a*=vA;');};wm.customProgramCacheKey=()=>'puste1';g.add(new THREE.Mesh(wg,wm));
  drops(g,260,Rs,c0,.42);const w0=K.W(219.7,3);if(typeof SP_COLLIDERS!=='undefined')SP_COLLIDERS.push([w0[0],w0[1],3.45]);}
 // Aquamobil (1977, çelik, G. Gruner): küre biçimli çelik halkalar, yuvarlak koyu taban (fotoğraf [76] orta; ayrıntı Annahme)
 {const g=at(136.8,4.0),c=[.66,.68,.7],L=[[new THREE.CylinderGeometry(1.5,1.6,.12,28),Tm(0,.08,0),[.33,.26,.21]],[new THREE.CylinderGeometry(.05,.07,2.9,8),Tm(0,1.5,0),c]];for(let k=0;k<5;k++)L.push([new THREE.TorusGeometry(.95,.03,6,26),Tm(0,1.65,0,0,k/5*PI,0),c]);L.push([new THREE.TorusGeometry(.95,.03,6,26),Tm(0,1.65,0,PI/2),c]);for(let k=0;k<6;k++){const a=k/6*2*PI;L.push([new THREE.SphereGeometry(.16,10,6,0,7,PI/2,PI/2),Tm(Math.cos(a)*.95,1.65+(k%2?.35:-.2),Math.sin(a)*.95),c]);}L.push([new THREE.SphereGeometry(.12,10,8),Tm(0,3,0),c]);add(g,L);const w0=K.W(136.8,4);if(typeof SP_COLLIDERS!=='undefined')SP_COLLIDERS.push([w0[0],w0[1],1.6]);}
 // Wasserspiel mit Pfeifen (1981, G. Beck): kırmızı çelik borular (fotoğraf [411])
 {const g=at(1076.4,13.9),c=[.74,.12,.1],L=[];[[0,0,3.6],[.28,.1,3.1],[.5,-.1,2.6],[-.3,.12,2.9],[-.55,-.05,2.2],[.1,.4,1.9]].forEach(([x,z,h])=>{L.push([new THREE.CylinderGeometry(.1,.1,h,10),Tm(x,h/2,z),c]);});add(g,L);}}
let dropM=null;
function drops(g,n,R,c0,yw){const P=new Float32Array(n*3),S=[];for(let i=0;i<n;i++)S.push([rnd(i)*6.283,rnd(i*3)*1.4,rnd(i*7)]);const bg=new THREE.BufferGeometry();bg.setAttribute('position',new THREE.BufferAttribute(P,3));bg.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,1,0),5);const pm=new THREE.PointsMaterial({color:0xe9f3f6,size:.05,transparent:true,opacity:.75,depthWrite:false});const pt=new THREE.Points(bg,pm);g.add(pt);
 pt.onBeforeRender=()=>{const t=performance.now()/1000;for(let i=0;i<n;i++){const s=S[i],ph=(t*.7+s[2])%1,r=R*Math.sin(s[1])+ph*.75,y0=c0+R*Math.cos(s[1]);P[i*3]=Math.cos(s[0])*r;P[i*3+1]=Math.max(yw,y0+ph*.5-ph*ph*2.6);P[i*3+2]=Math.sin(s[0])*r;}bg.attributes.position.needsUpdate=true;pm.color.setScalar(1-.75*((typeof NIGHT!=='undefined'&&NIGHT.U&&NIGHT.U.uNight)?NIGHT.U.uNight.value:0));};}
// çit çarpışması
if(typeof SP_COLLIDERS!=='undefined'&&typeof spDetailBlocked==='function'){const sb=spDetailBlocked;window.spDetailBlocked=function(x,y,r){if(sb(x,y,r))return true;const [s,q]=K.SQ(x,y);for(const c of COL)if(s>c[0]&&s<c[1]&&q>c[2]-.2&&q<c[3]+.2)return true;return false;};}
})();
