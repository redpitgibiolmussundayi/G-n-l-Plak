/* Stuttgart Hbf (oben), Paket 7: perondaki eşyalar. hbf_oben_salon.js'ten SONRA, hbf_oben_dach.js'ten ÖNCE yüklenir.
   Veri: data/bahn/hbf_oben.json → moebel (OSM noktaları): 152 bank, 25 çöp küresi, 24 bilet otomatı, 17 atıştırmalık otomatı, 18 saat, 11 bekleme kabini, 8 hizmet kabini, 21 bilgi panosu …
   Görünüş: foto 2, 3, 388 (Warteraum), 0 (küre çöp, bank, saat), 350 (istasyon levhası), 1021 (LCD), 1322 (cam kabin), k320 (otomat). Logo yok, fotoğraf doku olarak kullanılmadı.
   ANNAHME: eşyaların baktığı yön, adsız kabinlerin biçimi (7,6 m'lik olanlar cam kabin), hizmet kabinlerinin görünüşü, istasyon levhalarının ve çatı ucundaki LCD'lerin yeri, otomat ölçüleri.
   Modellenmedi: Aufsicht kulübesi (bugün durup durmadığı bilinmiyor, konumu yok). */
const HBF_MOEBEL=window.HBF_MOEBEL={ready:false};
(function(){
'use strict';
const S=HBF_MOEBEL,O=HBF_OBEN;let Y0=null;
const mitte=(k,u)=>{const e=O.kenar(k,u);return (e[0]+e[1])/2;};
const HM={bank:[1.12,.34],eimer:[.48,.48],uhr:[.12,.12],fahrkarte:[.4,.4],snack:[.5,.45],rauch:[.1,.35],streu:[.5,.35],entwerter:[.15,.15],info:[.75,.1],fach:[1.2,.35]};   // yarı boy (u), yarı en (v)
// yerleşim: kolon, tel direği ya da kabinle çakışan eşya peron boyunca en az miktarda kaydırılır (OSM noktası ±0,5 m)
S.yer=function(){if(Y0)return Y0;Y0={engel:[],schild:[],lcd:[],kaydi:0};const M=O.D&&O.D.moebel;if(!M)return Y0;const sab=HBF_SALON.yer().engel.map(([u,v,r])=>[u-r,u+r,v-r,v+r]);
 for(const [,u,v] of O.D.mast)sab.push([u-.35,u+.35,v-.35,v+.35]);for(const t of ['warte','dienst'])for(const q of M[t])sab.push([q[1],q[2],q[3],q[4]]);
 const cak=(a,L)=>L.some(b=>a[0]<b[1]+.12&&a[1]>b[0]-.12&&a[2]<b[3]+.12&&a[3]>b[2]-.12);
 // banklar: yan yana iki bank sırt sırta; tek bank yakın kenara bakar
 for(const q of M.bank){const e=M.bank.find(p=>p!==q&&p[0]===q[0]&&Math.abs(p[1]-q[1])<.5&&Math.abs(p[2]-q[2])<1.9);q[3]=e?(q[2]<e[2]?-1:1):(q[2]<mitte(q[0],q[1])?-1:1);}
 for(const t in HM)for(const q of M[t]||[]){const [a,b]=HM[t],se=t==='eimer'?sab.concat(M.bank.map(p=>[p[1]-1.12,p[1]+1.12,p[2]-.34,p[2]+.34])):sab,yon=t==='bank';let ok=false;for(let d=0;d<=5&&!ok;d+=.25)for(const s of [1,-1]){const u=q[1]+s*d,r=[u-a,u+a,q[2]-b,q[2]+b];if(!cak(r,se)){if(d>.01){Y0.kaydi++;Y0.max=Math.max(Y0.max||0,d);}q[1]=+u.toFixed(2);ok=true;break;}}
  if(yon&&!ok)console.warn('bank yeri yok',q);}
 // otomatlar: v boyunca yan yanaysa başa (−u), u boyunca yan yanaysa yakın kenara bakar; iki sütun arka arkayaysa biri öne biri arkaya
 for(const t of ['fahrkarte','snack'])for(const q of M[t]){const e=M[t].find(p=>p!==q&&p[0]===q[0]&&Math.hypot(p[1]-q[1],p[2]-q[2])<3.2),du=e?Math.abs(e[1]-q[1]):0;q[3]=!e||q[0]<0||Math.abs(e[2]-q[2])>du?0:du<.72?(q[1]<e[1]?0:2):q[2]<mitte(q[0],q[1])-.05?3:1;}   // 0: −u, 1: +v, 2: +u, 3: −v
 // OSM noktaları bazen 0,3–0,6 m arayla: iç içe girmesin diye çift, ortasından eşit açılır
 const ac=(L,i,m,ok)=>{for(let n=0;n<3;n++)for(const q of L)for(const p of L){if(p===q||p[0]!==q[0]||!ok(q,p))continue;const d=p[i]-q[i];if(d<=0||d>=m)continue;q[i]-=(m-d)/2;p[i]+=(m-d)/2;}};
 ac(M.bank,2,.72,(q,p)=>Math.abs(q[1]-p[1])<2);
 ac(M.fahrkarte,2,.76,(q,p)=>Math.abs(q[1]-p[1])<.3&&q[3]%2===0&&p[3]%2===0);ac(M.fahrkarte,1,.78,(q,p)=>Math.abs(q[2]-p[2])<.3&&q[3]%2===1);ac(M.fahrkarte,1,.62,(q,p)=>Math.abs(q[2]-p[2])<.5&&q[3]%2===0);ac(M.snack,1,.84,(q,p)=>Math.abs(q[2]-p[2])<.5);
 // dar peronda bank Leitstreifen'e taşmasın
 for(const q of M.bank){const e=O.kenar(q[0],q[1]);q[2]=Math.max(e[0]+2.02,Math.min(e[1]-2.02,q[2]));}
 const E=(u0,u1,v0,v1)=>Y0.engel.push([u0,u1,v0,v1]);
 for(const t in HM){if(t==='rauch')continue;for(const q of M[t]||[]){const [a,b]=HM[t],dr=(t==='fahrkarte'||t==='snack')&&q[3]%2===0;E(q[1]-(dr?b:a),q[1]+(dr?b:a),q[2]-(dr?a:b),q[2]+(dr?a:b));}}
 for(const t of ['warte','dienst'])for(const q of M[t])E(q[1],q[2],q[3],q[4]);
 return Y0;};
// istasyon levhası ve LCD yerleri çatı kolonları belli olunca seçilir
S.yer2=function(){const Y=S.yer();if(Y.fertig||!O.D.moebel)return Y;Y.fertig=true;const K=HBF_DACH.yer();
 for(let k=0;k<8;k++){const e1=HBF_DACH.ende(k),e=O.D.perone[k].p.reduce((a,p)=>Math.max(a,p[0]),0);
  for(const u0 of k===4?[59.6,170,310]:e>400?[165,310]:[165])for(let d=0;d<14;d+=.5){const u=[u0+d,u0-d].find(u=>[-1.6,-.8,0,.8,1.6].every(a=>HBF_DACH.frei(k,u,mitte(k,u)+a,.15))&&!K.mast.concat(K.tm).some(m=>m[0]===k&&Math.abs(m[1]-u)<1.9)&&!HBF_SALON.yer().engel.some(q=>Math.abs(q[0]-u)<1.9&&Math.abs(q[1]-mitte(k,u))<.5));if(u!=null){const v=mitte(k,u);Y.schild.push([k,u,v]);for(const a of [-1,1])Y.engel.push([u-.06,u+.06,v+a-.06,v+a+.06]);break;}}
  for(const u of e1>200?[129,e1-1.5]:[e1-1.5]){const q=HBF_DACH.kenar(k,u);Y.lcd.push([k,u,q[0]+1.75,0],[k,u,q[1]-1.75,1]);}}
 return Y;};

function bauen(){const D=O.D,M=D.moebel,PT=D.kot.peron,N=S.yer2(),yuz=O.yuz,rnd=O.rnd,C=THREE.ClampToEdgeWrapping,o0=O.xy(0,0),eu=O.xy(1,0).map((a,i)=>a-o0[i]),ev=O.xy(0,1).map((a,i)=>a-o0[i]);
 const V=(u,v,z)=>{const p=O.xy(u,v);return [p[0],p[1],PT+z];};
 // ---- modeller: köşe renkli kutular. Yerel eksen: x = baktığı yön, z = yan, y = yukarı
 const teil=()=>{const P=[],Nn=[],F=[],I=[];const ekle=(g,c)=>{const o=P.length/3,p=g.attributes.position;P.push(...p.array);Nn.push(...g.attributes.normal.array);const q=new THREE.Color(c);for(let i=0;i<p.count;i++)F.push(q.r,q.g,q.b);for(const i of g.index.array)I.push(i+o);};
  return {k:(x0,x1,y0,y1,z0,z1,c)=>{const g=new THREE.BoxBufferGeometry(x1-x0,y1-y0,z1-z0);g.translate((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);ekle(g,c);},g:ekle,son:()=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(Nn,3));g.setAttribute('color',new THREE.Float32BufferAttribute(F,3));g.setIndex(I);return g;}};};
 const T={};
 {const b=teil(),H=['#8d7258','#97795c','#836850'],S1='#4b5254';for(let i=0;i<4;i++)b.k(-.12+i*.115,-.02+i*.115,.42,.46,-1.05,1.05,H[i%3]);for(let i=0;i<3;i++)b.k(-.24,-.2,.54+i*.13,.65+i*.13,-1.05,1.05,H[(i+1)%3]);
  for(const z of [-.85,.85]){b.k(-.29,-.24,0,.93,z-.03,z+.03,S1);b.k(-.24,.32,.36,.42,z-.03,z+.03,S1);b.k(.25,.31,0,.36,z-.03,z+.03,S1);b.k(-.3,.33,0,.03,z-.05,z+.05,S1);}T.bank=b.son();}
 {const b=teil(),g=new THREE.SphereBufferGeometry(.47,14,9);g.scale(1,.94,1);g.translate(0,.47,0);b.g(g,'#4a4d50');const d=new THREE.SphereBufferGeometry(.478,12,4,0,6.2832,0,.78);d.scale(1,.94,1);d.translate(.015,.475,0);b.g(d,'#6e7275');b.k(.2,.42,.68,.84,-.16,.16,'#17181a');b.k(-.3,.3,0,.05,-.3,.3,'#3b3d3f');T.eimer=b.son();}
 {const b=teil();b.k(-.05,.05,0,3.35,-.05,.05,'#6f857a');b.k(-.13,.13,0,.1,-.13,.13,'#8f8c84');b.k(-.03,.03,2.98,3.04,.05,.2,'#6f857a');const g=new THREE.CylinderBufferGeometry(.38,.38,.2,24);g.rotateZ(Math.PI/2);g.translate(0,3.01,.56);b.g(g,'#33474f');T.uhr=b.son();}
 {const b=teil();b.k(-.3,.28,0,.14,-.37,.37,'#8d8a83');b.k(-.28,.25,.14,2.0,-.35,.35,'#b9bcbd');b.k(-.29,.27,1.76,2.02,-.36,.36,'#1d1f22');b.k(.24,.262,.2,.62,-.33,.33,'#d8b52a');T.fahrkarte=b.son();}
 {const b=teil();b.k(-.4,.38,0,1.86,-.47,.47,'#33383d');b.k(-.41,.39,1.78,1.88,-.48,.48,'#51575c');T.snack=b.son();}
 {const b=teil();b.k(-.03,.03,0,1.9,-.03,.03,'#7c8184');b.k(-.02,.02,1.15,1.95,-.28,.28,'#e2b62c');T.rauch=b.son();}
 {const b=teil();b.k(-.33,.33,0,.62,-.48,.48,'#d1a72a');b.k(-.35,.35,.62,.74,-.5,.5,'#a98a2b');T.streu=b.son();}
 {const b=teil();b.k(-.05,.05,0,.95,-.05,.05,'#84898c');b.k(-.1,.1,.95,1.3,-.1,.1,'#c8652c');b.k(.09,.11,1.1,1.14,-.07,.07,'#17181a');T.entwerter=b.son();}
 {const b=teil();for(const z of [-.68,.68])b.k(-.04,.04,0,2.15,z-.04,z+.04,'#767c80');b.k(-.06,.06,.72,2.1,-.64,.64,'#596066');b.k(-.09,.09,2.1,2.22,-.75,.75,'#1b2560');T.info=b.son();}
 {const b=teil();b.k(-.33,.33,0,2,-1.18,1.18,'#8b9196');for(let i=0;i<6;i++)for(let j=0;j<3;j++)b.k(.32,.345,.1+j*.64,.68+j*.64,-1.14+i*.385,-.8+i*.385,(i+j)%4?'#6f767c':'#d2a92e');T.fach=b.son();}
 // ---- atlas 1024²: 320–880 istasyon levhası (2×4), 880–1024 yazılar ve ön yüzler
 const at=(x,y,w,h)=>[x/1024,1-(y+h)/1024,(x+w)/1024,1-y/1024],UVs=k=>at(k%2*512,320+(k>>1)*140,512,140),A={warte:at(0,880,256,72),stadt:at(256,880,192,72),warn:at(448,880,72,72),fahr:at(520,880,72,144),snack:at(592,880,96,144),plan:at(688,880,136,144),rauch:at(824,880,72,104),glas:at(896,880,128,144)};
 const atlas=O.tuval(1024,1024,(g,w,h)=>{const F='Arial,Helvetica,sans-serif',tx=(t,x,y,s,c,a,b,m)=>{g.fillStyle=c;g.font=(b===0?'':'bold ')+s+'px '+F;g.textAlign=a||'left';g.textBaseline='middle';g.fillText(t,x,y,m);};g.fillStyle='#6b6e72';g.fillRect(0,0,w,h);
  for(let k=0;k<8;k++){const x=k%2*512,y=320+(k>>1)*140;g.fillStyle='#2465a8';g.fillRect(x,y,512,140);g.fillStyle='#f1f3f3';g.fillRect(x+8,y+8,496,70);g.fillRect(x+8,y+84,496,48);tx('Stuttgart Hbf (oben)',x+256,y+45,48,'#15171a','center',1,470);
   for(const [a,n] of [[x+16,2*k+1],[x+446,2*k+2]]){g.strokeStyle='#15171a';g.lineWidth=1.5;g.strokeRect(a,y+87,50,42);tx('Gleis',a+25,y+95,10,'#15171a','center',0);tx(''+n,a+25,y+115,24,'#15171a','center');}}
  g.fillStyle='#55585d';g.fillRect(0,880,448,144);tx('Warteraum',128,917,42,'#d6d9da','center',1,236);tx('Stuttgart',352,917,36,'#d6d9da','center',1,176);
  g.fillStyle='#55585d';g.fillRect(448,880,72,72);g.fillStyle='#17181a';g.beginPath();g.moveTo(484,884);g.lineTo(517,946);g.lineTo(451,946);g.fill();g.fillStyle='#efb719';g.beginPath();g.moveTo(484,893);g.lineTo(510,942);g.lineTo(458,942);g.fill();g.fillStyle='#17181a';g.beginPath();g.moveTo(488,903);g.lineTo(476,923);g.lineTo(484,923);g.lineTo(479,938);g.lineTo(493,918);g.lineTo(485,918);g.fill();
  g.fillStyle='#b9bcbd';g.fillRect(520,880,72,144);g.fillStyle='#1d1f22';g.fillRect(520,880,72,20);tx('Fahrkarten',556,891,12,'#fff','center');g.fillStyle='#22436e';g.fillRect(527,908,40,34);g.fillStyle='#dfe9f5';for(let i=0;i<4;i++)g.fillRect(531,913+i*7,30-i*4,3);g.fillStyle='#2b2d30';g.fillRect(571,908,15,22);g.fillStyle='#8b8f92';g.fillRect(527,950,24,12);g.fillStyle='#1d1f22';g.fillRect(529,978,54,20);g.fillStyle='#d8b52a';g.fillRect(520,1004,72,20);
  g.fillStyle='#2b3035';g.fillRect(592,880,96,144);g.fillStyle='#101518';g.fillRect(598,888,64,104);for(let r=0;r<6;r++)for(let c=0;c<7;c++){g.fillStyle=['#c8402e','#e2b62c','#3c8f4c','#d9d6cc','#2e6fb0','#8a4a2b'][(r*3+c*5)%6];g.fillRect(601+c*8.7,892+r*16.5,6.4,11);}g.fillStyle='#565c61';g.fillRect(667,900,15,40);g.fillStyle='#0c0e10';g.fillRect(604,1000,52,16);
  g.fillStyle='#f0efe9';g.fillRect(688,880,136,144);g.fillStyle='#e8c53a';g.fillRect(692,884,62,136);g.fillStyle='#fbfaf5';g.fillRect(758,884,62,136);g.fillStyle='rgba(40,40,44,.6)';for(let i=0;i<30;i++){g.fillRect(696,896+i*4,16+rnd()*36,1.6);g.fillRect(762,896+i*4,16+rnd()*36,1.6);}tx('Abfahrt',723,890,10,'#17181a','center');tx('Ankunft',789,890,10,'#17181a','center');
  g.fillStyle='#e2b62c';g.fillRect(824,880,72,104);tx('Raucher-',860,914,13,'#17181a','center');tx('bereich',860,930,13,'#17181a','center');tx('Smoking Area',860,956,9,'#17181a','center',0);g.fillStyle='#55585d';g.fillRect(824,984,72,40);
  // cam: içeride turuncu oturak sırası, camda açık gri şehir silueti (kendi çizimi)
  const q=g.createLinearGradient(0,880,0,1024);q.addColorStop(0,'#7f9396');q.addColorStop(.6,'#5c6d70');q.addColorStop(1,'#465355');g.fillStyle=q;g.fillRect(896,880,128,144);g.fillStyle='#80563f';for(let i=0;i<4;i++)g.fillRect(906+i*30,962,22,20);g.fillStyle='rgba(214,224,224,.55)';for(let i=0;i<13;i++){const t=10+rnd()*34;g.fillRect(897+i*9.7,998-t,9,t);}g.fillRect(934,930,5,60);g.fillRect(930,940,13,8);g.fillStyle='rgba(214,224,224,.4)';g.fillRect(896,998,128,5);g.fillStyle='#2e3133';g.fillRect(958,880,4,144);},C,C);
 const dek=O.Y(),glas=O.Y(),uhr=O.Y(),klar=O.Y(),k3=[];                          // k3: kabin gövdeleri (instance kutu)
 const kir=(a,b,w,h,c)=>k3.push([V(...a),V(...b),w,h,c]),blok=(u0,u1,v0,v1,z0,z1,c)=>kir([u0,(v0+v1)/2,(z0+z1)/2],[u1,(v0+v1)/2,(z0+z1)/2],v1-v0,z1-z0,c);
 // dikey levha: merkez (u,v), yön d (0: −u, 1: +v, 2: +u, 3: −v), yarı en w
 const RI=[[-1,0],[0,1],[1,0],[0,-1]],tafel=(Q,u,v,d,w,z0,z1,q)=>{const [a,b]=RI[d],n=[eu[0]*a+ev[0]*b,eu[1]*a+ev[1]*b,0],su=b,sv=-a,p=s=>[u+su*w*s,v+sv*w*s];const l=p(-1),r=p(1);yuz(Q,[V(l[0],l[1],z0),V(r[0],r[1],z0),V(r[0],r[1],z1),V(l[0],l[1],z1)],n,[q[0],q[1],q[2],q[1],q[2],q[3],q[0],q[3]]);};
 const inst={},NACH=Math.atan2(eu[1],eu[0]);const stell=(t,u,v,d)=>(inst[t]=inst[t]||[]).push([u,v,d]);
 for(const [,u,v,s] of M.bank)stell('bank',u,v,s>0?1:3);for(const [k,u,v] of M.eimer)stell('eimer',u,v,v<mitte(k,u)?3:1);
 for(const [,u,v] of M.uhr){stell('uhr',u,v,0);for(const d of [0,2])tafel(uhr,u+(d?.105:-.105),v-.56,d,.35,2.66,3.36,[0,0,1,1]);}
 for(const [,u,v,d] of M.fahrkarte){stell('fahrkarte',u,v,d);tafel(dek,u+RI[d][0]*.27,v+RI[d][1]*.27,d,.345,.16,2.0,A.fahr);}
 for(const [,u,v,d] of M.snack){stell('snack',u,v,d);tafel(dek,u+RI[d][0]*.392,v+RI[d][1]*.392,d,.45,.05,1.76,A.snack);}
 for(const [,u,v] of M.info){stell('info',u,v,1);for(const d of [1,3])tafel(dek,u,v+RI[d][1]*.065,d,.6,.78,2.05,A.plan);}
 for(const [,u,v] of M.rauch){stell('rauch',u,v,0);for(const d of [0,2])tafel(dek,u+RI[d][0]*.036,v,d,.27,1.16,1.94,A.rauch);for(const s of [-1,1]){kir([u-1.6,v+s*1.1,.004],[u+1.6,v+s*1.1,.004],.08,.008,'#d8b13a');kir([u+s*1.6,v-1.1,.004],[u+s*1.6,v+1.1,.004],.08,.008,'#d8b13a');}}
 for(const [,u,v] of M.streu)stell('streu',u,v,1);for(const [,u,v] of M.entwerter)stell('entwerter',u,v,0);for(const [,u,v] of M.fach||[])stell('fach',u,v,1);
 // ---- kabinler
 for(const [k,a,b,c,d] of M.warte){const m=(c+d)/2;
  if(b-a>9){   // Warteraum (foto 2, 3, 388): antrasit levhalar, iki geniş cam, camlı uçlar
   const AN='#6a6d72',AD='#53565b';blok(a,b,c,d,0,2.95,AN);blok(a-.04,b+.04,c-.04,d+.04,2.93,3.02,AD);for(const z of [.75,1.5,2.28])for(const s of [c-.006,d+.006])kir([a,s,z],[b,s,z],.012,.018,'#3f4246');
   for(const s of [1,3]){const v=s===1?d:c,g=RI[s][1];for(const u of [a+(b-a)*.27,a+(b-a)*.73]){tafel(glas,u,v+g*.02,s,1.25,.16,2.26,A.glas);tafel(dek,u,v+g*.02,s,.82,2.36,2.86,A.stadt);kir([u-1.3,v+g*.015,.12],[u+1.3,v+g*.015,.12],.06,.07,'#8d9195');}}
   for(const s of [0,2]){const u=s?b:a,g=RI[s][0];tafel(glas,u+g*.02,m,s,(d-c)/2-.24,.08,2.26,A.glas);tafel(dek,u+g*.02,m,s,1.05,2.34,2.9,A.warte);for(const v of [-.52,.52])kir([u+g*.03,m+v,.05],[u+g*.03,m+v,2.28],.07,.05,AD);kir([u+g*.03,m-.52,1.02],[u+g*.03,m+.52,1.02],.05,.1,AD);kir([u+g*.55,m-.8,0],[u+g*.55,m-.8,1.02],.1,.1,'#6b5b43');}
  }else{       // cam kabin (foto 1322): çelik çerçeve, düz çatı, içinde bank. ANNAHME
   const ST='#7b8285';blok(a-.1,b+.1,c-.1,d+.1,2.5,2.62,'#a5a9a8');for(let i=0;i<=4;i++)for(const v of [c+.05,d-.05])kir([a+(b-a)*i/4,v,0],[a+(b-a)*i/4,v,2.5],.07,.07,ST);
   for(const [s,v] of [[3,c+.05],[1,d-.05]])for(let i=0;i<4;i++){if(i===(s===1?1:2))continue;const u=a+(b-a)*(i+.5)/4;tafel(klar,u,v,s,(b-a)/8-.05,.12,2.4,[0,0,1,1]);}for(const [s,u] of [[0,a+.03],[2,b-.03]])tafel(klar,u,m,s,(d-c)/2-.1,.12,2.4,[0,0,1,1]);
   for(const u of [a+(b-a)*.25,a+(b-a)*.75])stell('bank',u,m,u<(a+b)/2?1:3);}}
 // hizmet kabini: açık gri metal kap, küçük pencere (ANNAHME)
 for(const [k,a,b,c,d] of M.dienst){blok(a,b,c,d,.08,2.7,'#b4b8b7');blok(a-.07,b+.07,c-.07,d+.07,2.7,2.82,'#d9dcda');blok(a+.1,b-.1,c+.1,d-.1,0,.1,'#5c5f60');for(let u=a+.7;u<b-.2;u+=.7)for(const v of [c-.006,d+.006])kir([u,v,.1],[u,v,2.68],.02,.02,'#959a99');for(const s of [1,3])tafel(glas,(a+b)/2+.9,s===1?d+.02:c-.02,s,.55,1.2,2.1,A.glas);}
 // ---- istasyon levhası (foto 350, 7912): peron boyunca yürüyene bakar (raya dik), iki yüz; çatı ucunda LCD (foto 357, 1021)
 // Gleis numarası hep kendi rayının tarafında: kuzey yüzünde alttaki iki numara yer değiştirir
 for(const [k,u,v] of N.schild){for(const s of [-1,1])kir([u,v+s,0],[u,v+s,2.42],.09,.09,'#9a9ea0');blok(u-.05,u+.05,v-1.55,v+1.55,2.35,3.2,'#2465a8');kir([u,v-1.5,2.31],[u,v+1.5,2.31],.1,.08,'#3c3f42');const q=UVs(k);tafel(dek,u-.056,v,0,1.55,2.35,3.2,q);
  const zs=3.2-.85*80/140,ax=x=>q[0]+(q[2]-q[0])*x/512,ys=q[3]-(q[3]-q[1])*80/140;tafel(dek,u+.056,v,2,1.55,zs,3.2,[q[0],ys,q[2],q[3]]);
  for(const [x0,x1,t] of [[0,12,0],[12,70,430],[70,442,0],[442,500,-430],[500,512,0]])tafel(dek,u+.056,v+1.55-3.1*(x0+x1)/1024,2,3.1*(x1-x0)/1024,2.35,zs,[ax(x0+t),q[1],ax(x1+t),ys]);}
 for(const [k,u,v,j] of N.lcd){blok(u-.09,u+.09,v-1,v+1,2.7,3.36,'#11174a');for(const d of [0,2]){const su=RI[d][1],sv=-RI[d][0],uu=u+RI[d][0]*.096;O.anzeigen.push({g:[2*k+j+1],p:[[-1,2.72],[1,2.72],[1,3.34],[-1,3.34]].map(([a,z])=>{const q=V(uu+su*.98*a,v+sv*.98*a,z);return [q[0],q[2],-q[1]];})});}for(const s of [-.7,.7])kir([u,v+s,3.36],[u,v+s,3.9],.04,.04,'#5f5d5a');}
 // sarı üçgen: kolonlarda, raya bakar (her üçüncü çerçeve: ANNAHME)
 HBF_DACH.yer().saeule.forEach(([k,u,v],i)=>{if((i>>1)%3)return;const s=i%2?1:3;tafel(dek,u,v+RI[s][1]*.137,s,.17,2.1,2.44,A.warn);});
 // ---- malzeme ve mesh
 const c1=document.createElement('canvas');c1.width=c1.height=128;const tU=new THREE.CanvasTexture(c1);tU.encoding=THREE.sRGBEncoding;let dk=-1;
 const zeit=()=>{const st=window.__settings,t=st&&st.time!=null?st.time:12,m=Math.floor(t*60)%720;if(m===dk)return;dk=m;const g=c1.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,128,128);g.translate(64,64);g.fillStyle='#f4f4ef';g.beginPath();g.arc(0,0,62,0,7);g.fill();g.fillStyle='#17181a';for(let i=0;i<60;i++){g.save();g.rotate(i*Math.PI/30);if(i%5)g.fillRect(-.7,-59,1.4,5);else g.fillRect(-2.2,-59,4.4,15);g.restore();}
  g.save();g.rotate(m/360*Math.PI);g.fillRect(-3.6,-36,7.2,44);g.restore();g.save();g.rotate((m%60)/30*Math.PI);g.fillRect(-2.6,-54,5.2,64);g.restore();tU.needsUpdate=true;};zeit();
 const mK=O.mat('moebel',{vertexColors:true,roughness:.7}),mD=O.mat('moebel-dekal',{map:atlas,roughness:.6,emissive:0xffffff,emissiveMap:atlas,emissiveIntensity:0}),mG=O.mat('moebel-glas',{map:atlas,roughness:.25,metalness:.1,emissive:0xfff1d8,emissiveMap:atlas,emissiveIntensity:0}),mU=O.mat('moebel-uhr',{map:tU,alphaTest:.5,roughness:.5,emissive:0xffffff,emissiveMap:tU,emissiveIntensity:.05}),mT=O.mat('moebel-klar',{color:0xa9bcbc,roughness:.15,transparent:true,opacity:.28,depthWrite:false,side:THREE.DoubleSide}),mB=O.mat('moebel-kabin',{color:0xffffff,roughness:.65,metalness:.1});
 const X=S.meshes={dek:O.mesh(dek,mD,'moebel-dekal'),glas:O.mesh(glas,mG,'moebel-glas'),uhrblatt:O.mesh(uhr,mU,'moebel-uhrblatt'),klar:O.mesh(klar,mT,'moebel-klar')};
 const c0=O.xy(200,69),kure=new THREE.Sphere(new THREE.Vector3(c0[0],PT+2,-c0[1]),260);X.kabin=HBF_SALON.staebe('moebel-kabin',k3,mB,kure,true);
 const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),top=new THREE.Vector3(0,1,0),one=new THREE.Vector3(1,1,1);S.zahl={};
 for(const t in inst){const l=inst[t],g=T[t];g.boundingSphere=kure;const im=new THREE.InstancedMesh(g,mK,l.length);l.forEach(([u,v,d],i)=>{const p=V(u,v,0),[a,b]=RI[d],n=Math.atan2(eu[1]*a+ev[1]*b,eu[0]*a+ev[0]*b);m4.compose(new THREE.Vector3(p[0],p[2],-p[1]),q.setFromAxisAngle(top,n),one);im.setMatrixAt(i,m4);});
  im.name='moebel-'+t;im.castShadow=!/uhr|rauch|entwerter/.test(t);im.receiveShadow=true;im.matrixAutoUpdate=false;scene.add(im);X[t]=im;S.zahl[t]=l.length;O.tris+=g.index.count/3*l.length;}
 const NT=()=>typeof NIGHT!=='undefined'&&NIGHT.state?NIGHT.state.night||0:0;
 const sicht=()=>{const [u,v]=O.uv(camera.position.x,-camera.position.z),d=Math.hypot(Math.max(0,-8-u,u-450),Math.max(0,-6-v,v-150)),n=NT();for(const k in X)X[k].visible=d<(k==='kabin'||k==='glas'?320:110);
  zeit();mD.emissiveIntensity=.38*n;mG.emissiveIntensity=1.15*n;mU.emissiveIntensity=.05+.75*n;};sicht();setInterval(sicht,500);
 S.ready=true;console.info('Hbf Eşya:',Object.entries(S.zahl).map(([k,v])=>k+' '+v).join(' · '),'· kaydırılan',N.kaydi,'en çok',N.max,'m');}
const say=setInterval(()=>{if(!O.ready||!HBF_SALON.ready||typeof HBF_DACH==='undefined'||!HBF_DACH.ready||!TEL.izin('Hbf eşya',330))return;clearInterval(say);if(O.D&&O.D.moebel)try{bauen();}catch(e){console.error('Hbf Eşya',e);}},300);
})();
