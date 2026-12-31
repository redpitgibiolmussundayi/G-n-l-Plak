/* Hbf (oben), Querbahnsteig'da Gleis 5 önü: "Ausgang" levhası, dört yüzlü S-Bahn ışıklı kutusu, kalkış tablosu, Infoturm şeridi, duvar afişleri, sarı zemin çizgileri.
   hbf_oben_schilder.js'ten SONRA yüklenir. KAYNAK: Eren'in videosu (29.12.2026, 23:23, IMG_7793); yer: karedeki "5" levhası ve Kamps. Veri: data/bahn/hbf_abfahrt.json
   Tablo oyun saatini (__settings.time) izler. ANNAHME: videodaki dakikalar her saat tekrarlanır; "a":1 işaretli Gleis'ler zor okundu; tablo 4,6 × 2,1 m, çizgi aralıkları.
   Afiş resimleri özgün ve sade; logo yok. */
(function(){
'use strict';
const WWALL=-174.7;   // hbf_halle.js: şantiye duvarı
const COL={bg:'#16194a',band:['#39579a','#2f7480'],tx:'#f4f7e6'};
function malen(g,D,min){
 const W=1024,H=468,T=(t,x,y,s,c,a,m,w)=>{g.fillStyle=c;g.font=(w||600)+' '+s+'px HbfText, Arial';g.textAlign=a||'left';g.textBaseline='alphabetic';g.fillText(t,x,y,m);},z2=n=>String(n).padStart(2,'0');
 g.fillStyle=COL.bg;g.fillRect(0,0,W,H);T('Abfahrt',22,32,24,'#fff');T('Departure · Départ',128,32,15,'#aab2dd','left',200,500);T('Über',330,32,15,'#aab2dd');T('Ziel',690,32,15,'#aab2dd');T('Gleis',906,32,15,'#aab2dd');
 g.fillStyle='#f3f3ee';g.beginPath();g.arc(994,22,18,0,7);g.fill();g.strokeStyle='#17181c';for(const [a,l,w] of [[(min/720)*6.2832,9,4],[(min%60)/60*6.2832,14,2.6]]){g.lineWidth=w;g.beginPath();g.moveTo(994,22);g.lineTo(994+Math.sin(a)*l,22-Math.cos(a)*l);g.stroke();}
 // sonraki 10 kalkış
 const R=[];for(let h=0;h<3&&R.length<10;h++)for(const t of D.zuege){const m=(Math.floor(min/60)+h)*60+t.min;if(m>=min&&R.length<10)R.push([m%1440,t]);}
 R.forEach(([m,t],i)=>{const y=44+i*38;g.fillStyle=COL.band[1];g.fillRect(12,y,W-24,36);const q=g.createLinearGradient(12,0,W-12,0);q.addColorStop(0,COL.band[0]);q.addColorStop(.55,COL.band[1]);q.addColorStop(1,'#4f8a68');g.fillStyle=q;g.fillRect(12,y,W-24,36);
  const Y=y+27;T(z2(m/60|0)+':'+z2(m%60),22,Y,26,COL.tx);if(t.neu){const n=(m+t.neu)%1440;g.fillStyle='#f1f3d2';g.fillRect(108,y+5,78,26);T(z2(n/60|0)+':'+z2(n%60),147,Y-2,20,'#3b4a50','center');}T(t.zug,206,Y-2,19,COL.tx,'left',110,500);T(t.ueber,330,Y-3,17,COL.tx,'left',345,500);T(t.ziel,690,Y,24,COL.tx,'left',200);T(t.gleis,934,Y,25,COL.tx,'center');});
 g.fillStyle='rgba(12,14,40,.55)';for(const x of [108,190,322,500,682,790,898,968])g.fillRect(x,44,1.5,380);for(let i=2;i<10;i+=2)g.fillRect(12,42+i*38,W-24,3);
 g.fillStyle='#e9eec0';g.fillRect(12,428,W-24,32);T(D.hinweis,22,451,17,'#6d7048','left',W-48,500);}
function wuerfel(g,X){g.save();g.translate(X,0);const p=(x,y,r)=>{g.save();g.translate(x,y);g.rotate(r);g.strokeStyle='#55585c';g.lineWidth=12;g.beginPath();g.moveTo(0,46);g.lineTo(0,-40);g.moveTo(-26,-14);g.lineTo(0,-44);g.lineTo(26,-14);g.stroke();g.restore();};
 const y=X>0;g.fillStyle=y?'#e6dc4a':'#fbfbf6';g.fillRect(0,0,256,256);g.strokeStyle='#c9cbcc';g.lineWidth=8;g.strokeRect(4,4,248,248);g.fillStyle='#2f7d3a';g.font='600 58px HbfText, Arial';g.textAlign='center';g.fillText('S-Bahn',128,98,220);p(128,176,y?-Math.PI/2:0);g.restore();}
function bauen(D){
 const HZ=HBF.platforms[0].z+.02,grp=new THREE.Group();grp.name='hbf-abfahrtstafel';
 const pos=(u,w,z)=>{const p=hbfToWorld(u,w);return new THREE.Vector3(p[0],z,-p[1]);};
 const o=pos(0,0,0),e=pos(0,-1,0).sub(o),n=pos(1,0,0).sub(o),basis=new THREE.Matrix4().makeBasis(e,new THREE.Vector3(0,1,0),n);   // yerel x = sağa (rayların tarafı), z = izleyiciye (+u)
 const at=(m,u,w,z)=>{m.quaternion.setFromRotationMatrix(basis);m.position.copy(pos(u,w,z));m.updateMatrix();m.matrixAutoUpdate=false;grp.add(m);return m;};
 const tex=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=8;t.canli=true;return [c.getContext('2d'),t];};
 const [g,t]=tex(1024,468),B=4.6,Hh=2.1,ZT=HZ+3.35,WT=-184.75,UT=-70.6;
 const rahmen=new THREE.MeshLambertMaterial({color:0x15184a}),stahl=new THREE.MeshLambertMaterial({color:0xa9adaf});
 at(new THREE.Mesh(new THREE.BoxGeometry(B+.24,Hh+.24,.42),rahmen),UT,WT,ZT+Hh/2);
 at(new THREE.Mesh(new THREE.PlaneGeometry(B,Hh),new THREE.MeshBasicMaterial({map:t,toneMapped:false})),UT+.22,WT,ZT+Hh/2);
 for(const d of [-1.7,1.7])at(new THREE.Mesh(new THREE.BoxGeometry(.09,.9,.09),stahl),UT,WT+d,ZT+Hh+.55);
 const [g2,t2]=tex(512,256);wuerfel(g2,0);wuerfel(g2,256);
 const cg=new THREE.BoxGeometry(1,1,1),uv=cg.attributes.uv;for(let f=0;f<6;f++)for(let k=0;k<4;k++){const i=f*4+k,x=uv.getX(i);uv.setX(i,(x+(f<2?1:0))/2);}
 at(new THREE.Mesh(cg,new THREE.MeshBasicMaterial({map:t2,toneMapped:false,color:0xe8e8e8})),-70.4,-181.45,HZ+3.95);
 at(new THREE.Mesh(new THREE.BoxGeometry(.08,1.5,.08),stahl),-70.4,-181.45,HZ+5.2);
 // --- "Ausgang" levhası (iki parça), 2,9 × 1,25 m
 {const [q,tq]=tex(1024,441),navy='#23266a',L='#c6cbea',T=(t,x,y,s,c,a,i)=>{q.fillStyle=c||'#fff';q.font=(i?'italic 500 ':'600 ')+s+'px HbfText, Arial';q.textAlign=a||'left';q.fillText(t,x,y);},
   ab=(x,y,s)=>{q.strokeStyle='#fff';q.lineWidth=s*.13;q.beginPath();q.moveTo(x,y-s/2);q.lineTo(x,y+s/2);q.moveTo(x-s*.4,y+s*.1);q.lineTo(x,y+s/2);q.lineTo(x+s*.4,y+s*.1);q.stroke();},
   ka=(x,y,t,s)=>{q.strokeStyle='#fff';q.lineWidth=3;q.strokeRect(x,y,58,54);T(t,x+29,y+27+s*.36,s,'#fff','center');};
  q.fillStyle='#0d0f30';q.fillRect(0,0,1024,441);q.fillStyle=navy;q.fillRect(0,0,1024,203);q.fillRect(0,213,1024,228);
  q.fillStyle='#dcdee2';q.fillRect(0,0,250,72);T('BUS',36,47,26,'#8a2f86');T('Pariser Pl.',108,46,23,'#5a5d68');[['▤',30],['i',36],['Lounge',15],['WC',26],['?',36]].forEach(([t,z],i)=>ka(22+i*68,116,t,z));
  T('Ausgang',622,62,36,'#fff','right');T('Europaviertel',622,104,36,'#fff','right');T('Reisezentrum',622,146,36,'#fff','right');T('exit / sortie',622,184,17,L,'right',1);ab(680,128,62);
  q.fillStyle='#dcdee2';q.fillRect(740,0,14,203);ka(788,116,'▣',30);ka(856,116,'P',36);ab(968,128,62);
  q.fillStyle='#dcdee2';q.fillRect(650,213,374,86);q.fillStyle='#2f7d3a';q.fillRect(690,225,62,62);T('S',721,272,42,'#fff','center');q.fillStyle='#1f4a9c';q.fillRect(768,225,62,62);T('U',799,272,42,'#fff','center');q.fillStyle='#1c1c1e';q.fillRect(846,225,100,62);T('TAXI',896,266,26,'#f0c63a','center');
  ab(54,366,72);T('Ausgang Stadt',118,376,42);T('exit / sortie',118,414,18,L,'left',1);ka(478,338,'▦',30);
  const u=-70.4,w=-179.3,z=HZ+3.45;at(new THREE.Mesh(new THREE.BoxGeometry(2.96,1.3,.12),rahmen),u,w,z+.63);at(new THREE.Mesh(new THREE.PlaneGeometry(2.9,1.25),new THREE.MeshBasicMaterial({map:tq,toneMapped:false,color:0xdadada})),u+.07,w,z+.63);
  for(const d of [-.95,.95])at(new THREE.Mesh(new THREE.BoxGeometry(.13,1.3,.13),stahl),u,w+d,z+1.9);}
 // --- yeşil çelik direk + kırmızı Infoturm şeridi
 {const u=-70.4,w=-182.2,[q,tq]=tex(128,640);q.fillStyle='#b8322c';q.fillRect(0,0,128,640);q.save();q.translate(0,640);q.rotate(-Math.PI/2);q.fillStyle='#fff';q.font='600 50px HbfText, Arial';q.fillText('INFOTURM',300,56);q.fillText('STUTTGART',300,108);q.fillRect(24,16,236,96);q.fillStyle='#b8322c';q.font='600 88px HbfText, Arial';q.textAlign='center';q.fillText('ITS',142,96);q.restore();
  at(new THREE.Mesh(new THREE.BoxGeometry(.3,6.1,.34),new THREE.MeshLambertMaterial({color:0x5b6f5f})),u,w,HZ+3.05);at(new THREE.Mesh(new THREE.PlaneGeometry(.29,1.45),new THREE.MeshBasicMaterial({map:tq,toneMapped:false,color:0xcfcfcf})),u+.18,w,HZ+2.25);
  HBF_GLEISE.obstacles.push([u-.2,u+.2,w-.2,w+.2]);}
 // --- duvar afişleri (pastel şehir resimleri) ve zemin çizgileri: tek mesh'ler
 const geo=(P,U,C,m)=>{const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(P,3));if(U)G.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));if(C)G.setAttribute('color',new THREE.Float32BufferAttribute(C,3));const M=new THREE.Mesh(G,m);M.matrixAutoUpdate=false;grp.add(M);return M;};
 const afis=new THREE.MeshBasicMaterial({toneMapped:false}),lin=new THREE.MeshBasicMaterial({vertexColors:true,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4});
 {const [q,tq]=tex(2048,340),pw=2048/6,H=340,di=(x,y,r,c)=>{q.fillStyle=c;q.beginPath();q.arc(x,y,r,0,7);q.fill();},re=(x,y,w,h,c)=>{q.fillStyle=c;q.fillRect(x,y,w,h);};
  const F=['#efb3a2','#f1c3b4','#f0d0c4','#e6d3d6','#d9dbe6','#eeece6'];for(let i=0;i<6;i++){const X=i*pw;q.save();q.beginPath();q.rect(X,0,pw,H);q.clip();re(X,0,pw,H,F[i]);
   if(i===0){q.strokeStyle='#fdf3ee';q.lineWidth=26;q.lineCap='round';q.beginPath();q.moveTo(X-10,300);q.bezierCurveTo(X+70,300,X+40,90,X+100,90);q.bezierCurveTo(X+160,90,X+120,280,X+185,280);q.bezierCurveTo(X+250,280,X+210,70,X+270,70);q.bezierCurveTo(X+330,70,X+300,240,X+360,230);q.stroke();}
   if(i===1){re(X+100,120,130,220,'#8d7f7c');di(X+165,120,65,'#8d7f7c');re(X+120,140,90,200,'#4d4a50');di(X+165,140,45,'#4d4a50');for(let k=0;k<5;k++)re(X+128+k*18,104,4,236,'#e8ded6');di(X+290,70,40,'#c8dcea');di(X+50,250,24,'#f0c96a');}
   if(i===2){di(X+165,165,130,'#cfdde4');q.save();q.beginPath();q.arc(X+165,165,130,0,7);q.clip();re(X,210,pw,140,'#9fb07c');re(X+90,90,46,130,'#a08a70');re(X+136,165,170,55,'#b39c7e');di(X+113,116,13,'#f6f0e0');q.restore();}
   if(i===3){for(let k=0;k<6;k++)re(X+26+k*50,150-(k%3)*32,42,190,['#a9808c','#c69a92','#8e93ab'][k%3]);for(let k=0;k<6;k++)for(let y=0;y<4;y++)re(X+34+k*50,170-(k%3)*32+y*36,26,16,'#f4e9e2');}
   if(i===4){q.strokeStyle='#5c6a92';q.lineWidth=7;q.beginPath();q.moveTo(X+20,250);q.quadraticCurveTo(X+170,90,X+320,250);q.moveTo(X,250);q.lineTo(X+pw,250);for(let k=1;k<9;k++){const x=X+20+k*33,t=k/9;q.moveTo(x,250);q.lineTo(x,250-320*t*(1-t));}q.stroke();re(X,254,pw,90,'#a8bdd8');}
   if(i===5){re(X+60,90,70,110,'#26282c');re(X+72,106,46,34,'#eeece6');di(X+80,180,7,'#eeece6');di(X+110,180,7,'#eeece6');q.strokeStyle='#26282c';q.lineWidth=12;q.beginPath();q.moveTo(X+290,150);q.lineTo(X+180,150);q.moveTo(X+216,112);q.lineTo(X+178,150);q.lineTo(X+216,188);q.stroke();q.fillStyle='#26282c';q.font='600 34px HbfText, Arial';q.fillText('Gleise 1–16',X+60,264);}
   re(X,0,3,H,'rgba(0,0,0,.18)');q.restore();}
  afis.map=tq;const P=[],U=[],w=WWALL-.125;for(let k=0;k<14;k++){const u0=-64.4-k*3.2,u1=u0-3.2,i=k%6,a=pos(u0,w,HZ+.62),b=pos(u1,w,HZ+.62),c=pos(u1,w,HZ+2.72),d=pos(u0,w,HZ+2.72),x0=i/6+.001,x1=(i+1)/6-.001;for(const [v,x,y] of [[a,x0,0],[b,x1,0],[c,x1,1],[a,x0,0],[c,x1,1],[d,x0,1]]){P.push(v.x,v.y,v.z);U.push(x,y);}}afis.side=THREE.DoubleSide;geo(P,U,null,afis);}
 {const P=[],C=[],z=HZ+.019,ye=[.66,.56,.12],we=[.62,.61,.56],rf=[.42,.41,.38],str=(a,b,t,c,dz)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]),x=(b[0]-a[0])/l*t/2,y=(b[1]-a[1])/l*t/2,V=[[a[0]-y,a[1]+x],[b[0]-y,b[1]+x],[b[0]+y,b[1]-x],[a[0]+y,a[1]-x]].map(p=>pos(p[0],p[1],z+(dz||0)));for(const k of [0,1,2,0,2,3]){P.push(V[k].x,V[k].y,V[k].z);C.push(...c);}};
  const A=-63,E=-104,w0=-181.95,w1=-176.55;str([A,w0],[E,w0],.14,ye);str([A,w1],[E,w1],.14,ye);for(let u=A;u>E+5;u-=2.7)str([u,w0],[u-5.4,w1],.14,ye);   // sarı tarama
  for(const u of [-71.5,-90]){str([u,-182.5],[u,-176],.32,we,.004);for(let k=-2;k<=2;k++)str([u+k*.06,-182.5],[u+k*.06,-176],.014,rf,.006);str([u-.5,-180],[u+.5,-180],1,we,.008);for(let i=0;i<7;i++)for(let j=0;j<7;j++)str([u-.43+i*.14,-180.42+j*.14-.025],[u-.43+i*.14,-180.42+j*.14+.025],.05,rf,.011);}   // çapraz kabartma şerit + noktalı plaka
  lin.side=THREE.DoubleSide;geo(P,null,C,lin);}
 scene.add(grp);let alt=-1;
 const up=()=>{const p=hbfToWorld(UT,WT),d=Math.hypot(camera.position.x-p[0],camera.position.z+p[1]);grp.visible=d<130&&camera.position.y>HZ-1;const nv=(typeof NIGHT!=='undefined'&&NIGHT.U&&NIGHT.U.uNight)?NIGHT.U.uNight.value:0;lin.color.setScalar(1.15-.45*nv);afis.color.setScalar(.88-.2*nv);if(d>60)return;const m=Math.floor((((typeof __settings!=='undefined'?__settings.time:12)%24+24)%24)*60);if(m!==alt){alt=m;malen(g,D,m);t.needsUpdate=true;}};
 up();setInterval(up,500);window.HBF_TAFEL=true;}
/* Peron göstergeleri (salondaki asılı levhalar + çatı ucu LCD'leri): her biri KENDİ Gleis'inin sıradaki trenini yazar.
   Atlas 1024²: 8 peron hücresi 512×128 (iki Gleis) + 16 tek Gleis hücresi 256×80. Yalnız yazı değişince (en sık oyun dakikasında bir) ve yakındayken yeniden çizilir. */
const SONST={1:['RB 11','Feuerbach'],3:['RB 17','Pforzheim Hbf'],4:['KX 7','Mannheim Hbf'],5:['RB 18','Osterburken'],6:['RB 17','Bruchsal'],7:['KX 2','Karlsruhe Hbf'],10:['RE 4','Würzburg Hbf'],11:['RE 6','Heilbronn Hbf']};   // src/world/fernbahn.js ile aynı (tabloda olmayanlar, ANNAHME; saatleri yok)
function anzeigen(D){
 const c=document.createElement('canvas');c.width=c.height=1024;const g=c.getContext('2d'),tx=new THREE.CanvasTexture(c);tx.encoding=THREE.sRGBEncoding;tx.anisotropy=8;tx.canli=true;
 const mat=new THREE.MeshBasicMaterial({map:tx,toneMapped:false,color:0xdddddd}),mesh=new THREE.Mesh(new THREE.BufferGeometry(),mat);mesh.name='hbf-anzeiger';mesh.matrixAutoUpdate=false;mesh.visible=false;scene.add(mesh);
 const z2=n=>String(n).padStart(2,'0');
 const naechste=(gl,min)=>{let best=null,d=1e9;for(const z of D.zuege){if(+z.gleis!==gl)continue;const q=(z.min-min%60+60)%60;if(q<d){d=q;best=z;}}
  if(!best){const s=SONST[gl]||['',''];return {zeit:'',zug:s[0],ziel:s[1]};}const m=(min+d)%1440;return {zeit:z2(m/60|0)+':'+z2(m%60),zug:best.zug.replace('IC','KX'),ziel:best.ziel};};
 const T=(t,x,y,s,col,a,m,w)=>{g.fillStyle=col;g.font=(w||600)+' '+s+'px HbfText, Arial';g.textAlign=a||'left';g.textBaseline='alphabetic';g.fillText(t,x,y,m);};
 const uv=(x,y,w,h)=>{const a=(x+1)/1024,b=(x+w-1)/1024,v0=1-(y+h-1)/1024,v1=1-(y+1)/1024;return [[a,v0],[b,v0],[b,v1],[a,v1]];};
 const UVp=k=>uv(k%2*512,(k>>1)*128,512,128),UVg=gl=>uv((gl-1)%4*256,512+((gl-1)>>2)*80,256,80);
 function malen(L){L.forEach((z,i)=>{const gl=i+1,k=i>>1;
   {const x=k%2*512,y=(k>>1)*128+(i%2)*64;g.fillStyle='#14237a';g.fillRect(x,y,512,64);g.fillStyle='rgba(255,255,255,.35)';g.fillRect(x+8,y,496,1);
    T(z.zeit,x+10,y+41,26,'#fff');T(z.zug,x+90,y+40,22,'#dfe4ff','left',86);T(z.ziel,x+186,y+41,27,'#fff','left',250);T('Gleis',x+476,y+23,13,'#c7d2ff','center',null,500);T(gl,x+476,y+52,28,'#fff','center');}
   {const x=(gl-1)%4*256,y=512+((gl-1)>>2)*80;g.fillStyle='#14237a';g.fillRect(x,y,256,80);T(z.zeit,x+10,y+28,24,'#fff');T(z.zug,x+(z.zeit?92:10),y+28,19,'#dfe4ff','left',150);T(z.ziel,x+10,y+56,24,'#fff','left',236);T('Gleis '+gl,x+246,y+74,14,'#c7d2ff','right');}});
  tx.needsUpdate=true;}
 let n=0,alt='',acik=0;
 const up=()=>{const l=HBF_OBEN.anzeigen;if(l.length!==n){n=l.length;const P=[],U=[];for(const a of l){const q=a.g.length>1?UVp((a.g[0]-1)>>1):UVg(a.g[0]);for(const i of [0,1,2,0,2,3]){P.push(...a.p[i]);U.push(...q[i]);}}
   mesh.geometry.dispose();const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(P,3));G.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));G.computeBoundingSphere();mesh.geometry=G;}
  const [u,v]=HBF_OBEN.uv(camera.position.x,-camera.position.z),d=Math.hypot(Math.max(0,-20-u,u-450),Math.max(0,-8-v,v-150));mesh.visible=n>0&&d<130;if(!mesh.visible)return;
  const min=Math.floor((((typeof __settings!=='undefined'?__settings.time:12)%24+24)%24)*60);const L=[];for(let gl=1;gl<=16;gl++)L.push(naechste(gl,min));
  const s=JSON.stringify(L)+(document.fonts.check('600 20px HbfText')?1:0);if(s!==alt){alt=s;malen(L);}};
 up();setInterval(up,500);window.HBF_ANZEIGER={mesh,naechste};}
const say=setInterval(()=>{if(!window.HBF_SCHILDER||!TEL.izin('Hbf tablo',330))return;clearInterval(say);fetch('data/bahn/hbf_abfahrt.json').then(r=>r.json()).then(D=>{anzeigen(D);bauen(D);}).catch(e=>console.error('Hbf kalkış tablosu',e));},400);
})();
