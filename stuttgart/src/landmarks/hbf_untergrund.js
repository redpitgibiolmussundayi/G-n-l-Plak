// Stuttgart Open World — Hauptbahnhof Untergrund: Klett-Passage (−1), Stadtbahn Hbf (−2), S-Bahn Hbf tief (−3)
// Not: Dosyalar klasik <script> olarak sırayla yüklenir; üst seviye const/let'ler ortak (global) kapsamdadır.
// Yükleme sırası: ubahn_stations.js'ten SONRA (UBAHN_STATION.kit/register gerekir), collision.js'ten ÖNCE olabilir.
/* =====================================================================================================
 AUSSEHEN: docs/hbf-foto-referans.md §4–6 (höchste Quelle; Fotos nur zum Nachbauen, nicht als Textur). Maße/Anordnung der Möbel, Läden, Schilder: Annahme.
 KAYNAKLAR (docs/hbf-fakten.md, docs/referans/uHbf-1.png + ME_Hbf-1/2.png, data/transit/transit.js = VVS-GTFS)
 GERÇEK (kaynaklı):
 - Ebenen: Klett-Passage −1 (22 Läden), Stadtbahn Hbf −2 (4 Gleise, 2 Außenbahnsteige + 1 Mittelbahnsteig, 120 m), S-Bahn Hbf tief −3 (2 Gleise, 1 Mittelbahnsteig,
   rechtwinklig zur Stadtbahn). Rolltreppen −1 → −3 direkt (überspringen −2). Stadtbahn ↔ S-Bahn nur per Aufzug (Fakten + VVS-Plan "Aufzug 6/7").
 - Lage/Orientierung aus den GTFS-Haltepunkten: Stadtbahn-Steige (−1.6,583) (1.4,587) (9.4,598) (11.4,601): Gleisachse 146° (NW–SE, parallel zur Straße;
   GTFS-shape_xy 146.6–147.1°), Haltepunkte alle bei gleicher Längsposition ≈ Bahnsteigmitte. Gleisabstände aus den Haltepunkten: 5.0 / 13.5 / 3.6 m.
   Steig-Kennung 1 | 2 2 | 4 → Außenbahnsteig, Mittelbahnsteig (beide Gleise 2/3), Außenbahnsteig. Richtungen aus GTFS-Linienformen + Rechtsverkehr:
   T1 (v=+11.4) Richtung SO/Schlossplatz (U5/6/7/12/15), T2 (+6.4) Richtung NW/Killesberg, T3 (−7.1) Richtung SO/Staatsgalerie (U1/U9), T4 (−10.7) Richtung NW/Börsenplatz.
   S-Bahn: Haltepunkte "Gleis 101" (−65.5,621) und "Gleis 102" (−52.5,615): Achse ≈ 56–59° (GTFS-shape 58.6–59.3°; hier genau 56° = rechtwinklig zur Stadtbahn, laut Fakten),
   Gleisabstand 14.2 m, Mitte (−59,618). 101 = Richtung SW (Stadtmitte), 102 = Richtung NO (Bad Cannstatt/Zuffenhausen), vgl. VVS-Plan.
 - Klett-Passage-Ausgang Richtung Hbf-Schalterhalle ist seit April 2025 zu (Fakten) → Sperre im Nordost-Flügel. Aufzüge (VVS-Plan): E0↔−1, −1↔−2↔−3 (Nr. 6), −2↔−3 (Nr. 7).
 ANNAHME (nicht belegt, alles hier gebaut ist Spielinterpretation):
 - Tiefen: Geländekante HREF = −2.45 (DGM1, ext-Chunk 3_2); Passage-Boden −5.0 m, Stadtbahn-Bahnsteig −5.8 m darunter, S-Bahn-Bahnsteig −6.5 m darunter; Bahnsteighöhe
   0.90 m (Stadtbahn, wie Schlossplatz), 0.96 m (S-Bahn); Hallenhöhen 5.6 m über SO; Passage-Lichte 3.6 m; Treppen 0.30 × 0.18 m, Rolltreppen 30°.
 - Grundriss der Klett-Passage: Hauptpassage über der Stadtbahnhalle (120 × 38 m), Nordwest-Flügel zu den S-Bahn-Rolltreppen, Nordost-Flügel Richtung Schalterhalle (gesperrt).
   Der echte Grundriss (L-/T-förmig, Anschlüsse Lautenschlagerstraße/Börsenplatz, Rampen) ist hier NICHT nachgebaut. Läden: 22, nur Branchen (keine echten Namen).
 - Bahnsteigbreiten: Stadtbahn Mittelbahnsteig 10.4 m, Außenbahnsteige 4.6 m; S-Bahn 10.8 m (aus den GTFS-Haltepunktabständen abgeleitet, nicht gemessen). S-Bahn-Länge 210,3 m / Höhe 96 cm: Foto-Referenz.
 - Oberirdische Zugänge: HBF_ENTRANCES (landmark-Agent) sonst Standardliste unten (Position auf Gehwegen Arnulf-Klett-Platz; Position aus LoD2-Gebäudemaske/DOP20 grob gewählt).
   Fahrtrichtung (heading) wird auf die nächste Passagenwand gesnappt (Passage ist achsparallel zur Stadtbahn).
 - Zugänge aus HBF_ENTRANCES: nur kind 'treppe' (Level −1). Mundloch liegt meist über der Passage → auf die nächste Passagenwand gesnappt (klett-sued ≈ exakt, klett-nord ≈ 20 m, klett-ost ≈ 25 m versetzt);
   'halle'/'steg' (Schalterhalle, Gleissteg) sind keine Passagen-Zugänge. Stadtmitte/Feuersee (S-Bahn) liegen laut GTFS weit außerhalb des Spielfelds (x −586/−1114) → nicht gebaut.
 - Schilder neutral: kein DB/SSB/VVS-Logo; Linienfarben aus TRANSIT.lines (S-Bahn #83b23b); Zieltafeln ohne Minutenangaben.
 - Aufzüge: Kabinen je Ebene an anderer Stelle; F-Taste = nächste Ebene (Teleport), kein durchgehender Schacht.
 OYNANIŞ API: HBF_UG.floorH/blocked/isInside (UBAHN_STATION'a kayıtlı, aynı sistem) · HBF_UG.ready · HBF_UG.entrances · HBF_UG.lifts · HBF_UG.build()
 BAHNHOEFE: window.BAHNHOEFE.hbfStadtbahn / .hbfSbahn (hemen, kuruluşu beklemeden; bkz. ubahn_stations.js'teki format açıklaması)
===================================================================================================== */
const HBF_UG=(function(){const _t0=performance.now();
 const K=(typeof UBAHN_STATION!=='undefined')?UBAHN_STATION.kit:null;
 const D2R=Math.PI/180;
 if(!K){console.warn('hbf_untergrund: UBAHN_STATION.kit yok');return {ready:false};}
 const {C,lin,mul,Fr,Bld,RISE,TREAD,GAUGE,wallRun,rectMinus,bench,stairs,room}=K;

 /* ---------- Ebenen (m, 0 = 245.6 m NN) ---------- */
 const HREF=-2.45;
 const zA=HREF-5.0,zAC=zA+3.6;                       // Klett-Passage Boden / Decke
 const zP2=zA-5.8,zR2=zP2-0.9,zC2=zA-1.0;            // Stadtbahn Bahnsteig / SO / Hallendecke
 const zP3=zP2-6.5,zR3=zP3-0.96,zC3=zP3+4.6;         // S-Bahn Bahnsteig / SO / Hallendecke

 /* ---------- Rahmen ---------- */
 const FS=Fr(5.15,592.25,146);                       // Stadtbahn: u → NW, v → SW (links)
 const oB=FS.W(67.6,14.5),FB=Fr(oB[0],oB[1],56);     // S-Bahn: u → NO, v → NW (links); u_B = 14.5 − v_S, v_B = u_S − 67.6
 const bToS=(ub,vb)=>[67.6+vb,14.5-ub];              // FB → FS (u,v)

 /* ---------- Stadtbahn-Gleise / Bahnsteige (FS) ---------- */
 const TRK=[{id:'T1',v:11.4,fwd:-1,routes:['U5','U6','U7','U12','U15'],stop:'de:08111:6112:1:4',plat:'W',toward:'Schlossplatz / Heumaden'},
            {id:'T2',v:6.4,fwd:1,routes:['U5','U6','U7','U12','U15'],stop:'de:08111:6112:2:3',plat:'M',toward:'Killesberg'},
            {id:'T3',v:-7.1,fwd:-1,routes:['U1','U9','U11'],stop:'de:08111:6112:2:2',plat:'M',toward:'Staatsgalerie'},
            {id:'T4',v:-10.7,fwd:1,routes:['U1','U9','U11'],stop:'de:08111:6112:4:1',plat:'E',toward:'Börsenplatz'}];
 const SU0=-60,SU1=60,SW=17.55;
 const PLS=[{id:'W',v0:12.95,v1:SW,edges:[12.95]},{id:'M',v0:-5.55,v1:4.85,edges:[-5.55,4.85]},{id:'E',v0:-SW,v1:-12.25,edges:[-12.25]}];
 const SPANS=[[-12.25,-5.55],[4.85,12.95]];
 // S-Bahn (FB)
 const BU0=-105.15,BU1=105.15,BW=9.9;   // S-Bahn-Bahnsteig 210,3 m (docs/hbf-foto-referans.md §6)
 const STRK=[{id:'101',v:7.1,fwd:-1,routes:['S1','S2','S3','S6','S60'],stop:'de:08111:6118:1:101',toward:'Stadtmitte'},{id:'102',v:-7.1,fwd:1,routes:['S1','S2','S3','S4','S5'],stop:'de:08111:6118:1:102',toward:'Zuffenhausen / Bad Cannstatt'}];

 // S-Bahn-Ziele aus TRANSIT (VVS-GTFS): Gleis 101 = nächster Halt Stadtmitte, 102 = Gegenrichtung; Ziel = Endhaltestelle der Linie
 // (data/transit wird NACH dieser Datei geladen → erst beim Bauen lesen)
 const SZIEL={101:[],102:[]};
 function readTransit(){if(typeof TRANSIT==='undefined')return;
  for(const l of TRANSIT.lines){if(l.route[0]!=='S')continue;const i=l.stops.indexOf('de:08111:6118');if(i<0||i>=l.stops.length-1)continue;
   const nx=TRANSIT.stops[l.stops[i+1]],end=TRANSIT.stops[l.stops[l.stops.length-1]];if(!end)continue;const g=(nx&&nx.name==='Stadtmitte')?101:102;
   if(!SZIEL[g].some(r=>r[0]===l.route))SZIEL[g].push([l.route,end.name.replace('(T)','(Teck)')]);}
  for(const g in SZIEL){SZIEL[g].sort((a,b)=>parseInt(a[0].slice(1))-parseInt(b[0].slice(1)));if(SZIEL[g].length){const r=STRK.find(t=>t.id===g).routes;r.splice(0,r.length,...SZIEL[g].map(e=>e[0]));}}}

 /* ---------- BAHNHOEFE (Daten, sofort) ---------- */
 {const BH=window.BAHNHOEFE=window.BAHNHOEFE||{};
  const mkRails=(F,trk,u0,u1,zR,stub)=>trk.map(t=>{const f=t.fwd,a=f>0?u0-stub:u1+stub,b=f>0?u1+stub:u0-stub,m=(u0+u1)/2;
   const pts=[[a,t.v],[b,t.v]].map(p=>[...F.W(p[0],p[1]),zR]);const s=Math.abs(m-a),st=[...F.W(m,t.v),zR];
   const d=F.N(f,0);return {id:t.id,pts,dir:[d[0],d[1]],stopS:s,stop:st,len:Math.abs(b-a),platform:t.plat||'P',doorSide:'right',routes:t.routes,gtfsStop:t.stop,toward:t.toward,portals:{a:pts[0],b:pts[1]}};});
  const mkPl=(F,pls,u0,u1,z)=>pls.map(p=>({id:p.id,kind:pls.length>1&&p.id!=='M'?'side':'island',corners:[F.W(u0,p.v0),F.W(u1,p.v0),F.W(u1,p.v1),F.W(u0,p.v1)],z,
   a:[...F.W(u0,(p.v0+p.v1)/2),z],b:[...F.W(u1,(p.v0+p.v1)/2),z],length:u1-u0,width:p.v1-p.v0}));
  BH.hbfStadtbahn={name:'Hauptbahnhof (A.-Klett-Platz) – Stadtbahn',zRail:zR2,zPlatform:zP2,frame:{ox:FS.ox,oy:FS.oy,deg:146},stubLen:22,
   rails:mkRails(FS,TRK,SU0,SU1,zR2,22),platforms:mkPl(FS,PLS,SU0,SU1,zP2),
   note:'4 Gleise; Gleisachse 146° (NW–SE); T1/T3 Fahrt SO (−u), T2/T4 Fahrt NW (+u); Lage/Abstände aus GTFS-Haltepunkten; Tunnelstümpfe 22 m mit schwarzer Kappe (pts[0]/pts[1] = Kappen), Haltepunkt = Bahnsteigmitte'};
  const sp=[{id:'P',v0:-5.4,v1:5.4}];
  BH.hbfSbahn={name:'Hauptbahnhof (tief) – S-Bahn',zRail:zR3,zPlatform:zP3,frame:{ox:FB.ox,oy:FB.oy,deg:56},stubLen:22,
   rails:mkRails(FB,STRK.map(t=>({...t,plat:'P'})),BU0,BU1,zR3,22),platforms:mkPl(FB,sp,BU0,BU1,zP3).map(p=>({...p,kind:'island'})),
   note:'Gleis 101 Fahrt SW (−u), Gleis 102 Fahrt NO (+u); Mittelbahnsteig 210,3 m, 96 cm (Foto-Referenz §6)'};}

 /* ---------- Texturen (Canvas, keine Fotos; alle ≤ 1024²) ---------- */
 const canvasTex=(w,h,fn,rep)=>{const cv=document.createElement('canvas');cv.width=w;cv.height=h;fn(cv.getContext('2d'),w,h);const t=new THREE.CanvasTexture(cv);t.encoding=THREE.sRGBEncoding;t.anisotropy=8;
  if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping;}return t;};
 let seed=7;const rnd=()=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed/0x7fffffff;};
 const speckle=(x,w,h,n,sz,cols)=>{for(let i=0;i<n;i++){x.fillStyle=cols[(rnd()*cols.length)|0];const s=sz*(0.5+rnd());x.fillRect(rnd()*w,rnd()*h,s,s);}};
 const grey=(v)=>`rgb(${v},${v},${v})`;
 // Granitplatten 60×30 cm im Versatz; Kachel = 2,4 × 2,4 m
 const tGran=canvasTex(1024,1024,(x,w,h)=>{const pw=256,ph=128;for(let r=0;r<8;r++)for(let k=-1;k<5;k++){const X=k*pw+(r&1)*pw/2,v=218+((rnd()*30)|0);x.fillStyle=grey(v);x.fillRect(X,r*ph,pw,ph);x.fillStyle='rgba(60,55,48,0.7)';x.fillRect(X,r*ph,pw,3);x.fillRect(X,r*ph,3,ph);}
  speckle(x,w,h,48000,1.8,['rgba(40,35,30,0.45)','rgba(90,70,55,0.35)','rgba(255,255,255,0.55)','rgba(120,110,100,0.4)']);},true);
 // Kunststein 60×60 cm, hell; Kachel = 2,4 × 2,4 m
 const tKunst=canvasTex(512,512,(x,w,h)=>{for(let r=0;r<4;r++)for(let k=0;k<4;k++){x.fillStyle=grey(240+((rnd()*12)|0));x.fillRect(k*128,r*128,128,128);x.fillStyle='rgba(80,78,72,0.7)';x.fillRect(k*128,r*128,128,2);x.fillRect(k*128,r*128,2,128);}
  speckle(x,w,h,9000,1.6,['rgba(50,50,50,0.55)','rgba(150,140,125,0.4)','rgba(255,255,255,0.6)']);},true);
 // Leitstreifen: 4 Rillen quer zur Breite (Kachel 0,3 × 0,3 m); Noppenfeld
 const tRill=canvasTex(64,64,(x,w,h)=>{x.fillStyle=grey(225);x.fillRect(0,0,w,h);for(let i=0;i<4;i++){x.fillStyle=grey(110);x.fillRect(0,i*16+3,w,6);x.fillStyle=grey(255);x.fillRect(0,i*16+10,w,3);}},true);
 const tDots=canvasTex(128,128,(x,w,h)=>{x.fillStyle=grey(195);x.fillRect(0,0,w,h);for(let i=0;i<5;i++)for(let j=0;j<5;j++){x.fillStyle=grey(120);x.beginPath();x.arc(13+i*25.6+1,13+j*25.6+2,8,0,6.29);x.fill();x.fillStyle=grey(255);x.beginPath();x.arc(13+i*25.6,13+j*25.6,7,0,6.29);x.fill();}},true);
 // schwarz-weiße schräge Parallelogramme (S-Bahn-Kante), Kachel 0,9 m (u) × 0,6 m (v)
 const tHatch=canvasTex(192,128,(x,w,h)=>{x.fillStyle='#eeece4';x.fillRect(0,0,w,h);x.fillStyle='#26262a';for(const o of [-192,0,192]){x.beginPath();x.moveTo(o+8,8);x.lineTo(o+100,8);x.lineTo(o+172,120);x.lineTo(o+80,120);x.fill();}},true);
 // Schotter, Kachel 1,5 m
 const tBed=canvasTex(256,256,(x,w,h)=>{x.fillStyle=grey(70);x.fillRect(0,0,w,h);for(let i=0;i<2600;i++){const v=60+((rnd()*185)|0),px=rnd()*w,py=rnd()*h,s=3+rnd()*5;x.fillStyle=`rgb(${v},${(v*0.93)|0},${(v*0.86)|0})`;x.beginPath();x.moveTo(px,py);x.lineTo(px+s,py+rnd()*3);x.lineTo(px+s*0.7,py+s);x.lineTo(px-1,py+s*0.8);x.fill();}},true);
 // Metallpaneele mit Fugen und weichem Glanz, Kachel 2,4 m (u) × 0,9 m (z)
 const tPanel=canvasTex(512,192,(x,w,h)=>{for(let k=0;k<2;k++){const g=x.createLinearGradient(k*256,0,(k+1)*256,h);g.addColorStop(0,grey(215));g.addColorStop(0.35,grey(255));g.addColorStop(0.6,grey(225));g.addColorStop(1,grey(195));x.fillStyle=g;x.fillRect(k*256,0,256,h);x.fillStyle=grey(90);x.fillRect(k*256,0,3,h);}x.fillStyle=grey(100);x.fillRect(0,0,w,3);},true);
 // S-Bahn-Wandpaneele: flaches Metall, dünne Fugen, waagrechter Reflex; Kachel 2,4 m × 2,7 m
 const tFlat=canvasTex(256,288,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);[[0,226],[0.3,232],[0.38,255],[0.46,232],[1,214]].forEach(([o,v])=>g.addColorStop(o,grey(v)));x.fillStyle=g;x.fillRect(0,0,w,h);x.fillStyle=grey(95);x.fillRect(0,0,2,h);x.fillRect(128,0,2,h);x.fillRect(0,0,w,2);x.fillRect(0,144,w,2);},true);
 // Kleinmosaik (orange Stützen), Kachel 0,8 m
 const tMosaik=canvasTex(256,256,(x,w,h)=>{x.fillStyle=grey(175);x.fillRect(0,0,w,h);for(let i=0;i<16;i++)for(let j=0;j<16;j++){x.fillStyle=grey(225+((rnd()*30)|0));x.fillRect(i*16+1,j*16+1,14,14);}},true);
 const txM=(t)=>new THREE.MeshBasicMaterial({map:t,vertexColors:true,fog:false,toneMapped:false});
 const opMat=new THREE.MeshBasicMaterial({vertexColors:true,fog:false,toneMapped:false});
 const M={gran:txM(tGran),kunst:txM(tKunst),rill:txM(tRill),dots:txM(tDots),hatch:txM(tHatch),bed:txM(tBed),panel:txM(tPanel),mosaik:txM(tMosaik),flat:txM(tFlat)};
 const TO={gran:{tex:M.gran,uv:[2.4,2.4]},kunst:{tex:M.kunst,uv:[2.4,2.4]},bed:{tex:M.bed,uv:[1.5,1.5]},panel:{tex:M.panel,uv:[2.4,0.9]},mosaik:{tex:M.mosaik,uv:[0.8,0.8]}};

 /* ---------- Ladenfronten (8 Varianten à 512×256, leuchtend) ---------- */
 const tShop=canvasTex(1024,1024,(x)=>{for(let i=0;i<8;i++){x.save();x.translate((i%2)*512,(i>>1)*256);x.beginPath();x.rect(0,0,512,256);x.clip();
  const warm=['#f1dfb8','#dfe8ee','#efe6cf','#d8ead6','#f3d9c4','#e3e1f0','#f4ecd2','#d5e6ec'][i];x.fillStyle=warm;x.fillRect(0,0,512,256);
  const g=x.createLinearGradient(0,0,0,256);g.addColorStop(0,'rgba(255,255,255,0.45)');g.addColorStop(0.5,'rgba(0,0,0,0.05)');g.addColorStop(1,'rgba(30,15,0,0.45)');x.fillStyle=g;x.fillRect(0,0,512,256);
  x.fillStyle='#fffdf2';for(let k=0;k<4;k++)x.fillRect(30+k*128,10,70,7);
  const prod=['#b5483a','#3a6ea5','#d9c14a','#4c8c4a','#f4efe2','#7a4f9a','#e07b2a','#2b2b33'];
  for(let r=0;r<4;r++){const y=62+r*36;x.fillStyle='#5a4a3a';x.fillRect(0,y+26,512,5);for(let px=6;px<506;){const w=7+rnd()*16,hh=10+rnd()*18;x.fillStyle=prod[(rnd()*8)|0];x.fillRect(px,y+26-hh,w,hh);px+=w+2+(rnd()<0.1?14:0);}}
  if(i%2){for(let k=0;k<3;k++){const px=60+k*150+rnd()*60;x.fillStyle=['#2d2f38','#46352c','#30423a'][k];x.beginPath();x.arc(px,108,15,0,6.29);x.fill();x.fillRect(px-20,122,40,70);x.fillRect(px-16,190,13,56);x.fillRect(px+3,190,13,56);}}
  x.fillStyle='#3b2f28';x.fillRect(20+(i%3)*70,196,190,60);x.fillStyle='#fff3c8';x.fillRect(20+(i%3)*70,196,190,6);
  x.fillStyle=['#1f2a44','#b23a2e','#2f5d3a','#c98a1c'][i%4];x.fillRect(330-(i%3)*60,66,56,80);x.fillStyle='#fff';x.font='bold 22px Arial';x.textAlign='center';x.fillText(['NEU','-20%','2 für 1','Heiß'][i%4],358-(i%3)*60,112);
  x.fillStyle='rgba(20,20,22,0.92)';for(const px of [0,168,340,506])x.fillRect(px,0,6,256);x.fillRect(0,0,512,4);x.fillRect(0,246,512,10);
  x.fillStyle='rgba(255,255,255,0.14)';x.beginPath();x.moveTo(60,0);x.lineTo(140,0);x.lineTo(40,256);x.lineTo(-40,256);x.fill();x.restore();}});
 const shopMat=new THREE.MeshBasicMaterial({map:tShop,fog:false,toneMapped:false,color:0xdddddd});

 /* ---------- Beschilderung: eigener 1024×1024-Atlas (überschreibt den Schlossplatz-Atlas nicht) ---------- */
 const AT2={},cv2=document.createElement('canvas');cv2.width=cv2.height=1024;const ctx=cv2.getContext('2d');
 const reg=(k,X,Y,w,h,fn)=>{ctx.save();ctx.translate(X,Y);ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip();fn(ctx,w,h);ctx.restore();AT2[k]=[(X+0.5)/1024,1-(Y+h-0.5)/1024,(X+w-0.5)/1024,1-(Y+0.5)/1024];};
 const FONT=(px,b)=>(b===false?'':'bold ')+px+'px Arial, Helvetica, sans-serif';
 const txt=(x,t,px,py,size,col,al,maxw,b)=>{x.fillStyle=col;x.font=FONT(size,b);x.textAlign=al||'left';x.textBaseline='middle';x.fillText(t,px,py,maxw);};
 const fill=(x,c,w,h)=>{x.fillStyle=c;x.fillRect(0,0,w,h);};
 const LC={U1:'#CC9966',U2:'#FF6600',U4:'#8368AE',U5:'#33FFFF',U6:'#FF00FF',U7:'#66B18C',U9:'#FFD900',U11:'#A4A5A5',U12:'#AFC5E9',U14:'#8EBF4D',U15:'#004DFF'};
 const lineCol=(r)=>{const L=(typeof TRANSIT!=='undefined')?TRANSIT.lines.find(l=>l.route===r&&l.color):null;if(L)return String(L.color)[0]==='#'?L.color:'#'+L.color;return r[0]==='S'?'#83b23b':(LC[r]||'#888');};
 const badge=(x,r,px,py,w,h)=>{const c=lineCol(r);x.fillStyle=c;x.fillRect(px,py,w,h);const lum=parseInt(c.slice(1,3),16)*0.3+parseInt(c.slice(3,5),16)*0.59+parseInt(c.slice(5,7),16)*0.11;txt(x,r,px+w/2,py+h/2+1,h*0.7,lum>140?'#101010':'#fff','center',w-2);};
 const name=(t)=>(x,w,h)=>{fill(x,'#f3f2ec',w,h);txt(x,t,w/2,h/2+2,34,'#141416','center',w-20);};
 reg('nHbf',0,0,512,56,name('Hauptbahnhof (A.-Klett-Platz)'));reg('nHbfS',512,0,512,56,(x,w,h)=>{fill(x,'#14286e',w,h);txt(x,'Hauptbahnhof',w/2,h/2+2,38,'#fff','center');});
 const dirS=(t,bg,fg)=>(x,w,h)=>{fill(x,bg||'#f3f2ec',w,h);txt(x,t,10,h/2+1,19,fg||'#141416','left',w-16);};
 [['dStadt','↓ Stadtbahn'],['dSbahn','↓ S-Bahn  101/102'],['dAusg','↑ Ausgang Klett-Platz'],['dHbf','↑ Schalterhalle · Hbf'],['dLift','Aufzug  (F)','#14286e','#fff'],['dKP','Klett-Passage'],['sPass','↓ Klett-Passage · U · S'],['dSperr','Zugang gesperrt (Sanierung)']]
  .forEach((d,i)=>reg(d[0],(i%4)*256,56+Math.floor(i/4)*32,256,32,dirS(d[1],d[2],d[3])));
 ['Gleis 1','Gleis 2','Gleis 3','Gleis 4','Gleis 101','Gleis 102'].forEach((t,i)=>reg(['gl1','gl2','gl3','gl4','g101','g102'][i],i*128,120,128,32,(x,w,h)=>{fill(x,'#14286e',w,h);txt(x,t,w/2,h/2+1,20,'#fff','center');}));
 // lange weiße Leuchtkästen (Klett-Passage)
 const longB=(items,tail)=>(x,w,h)=>{fill(x,'#fbfaf4',w,h);let px=16;for(const [r,dest] of items){txt(x,'↓',px,h/2,30,'#1546a0');px+=24;badge(x,r,px,16,50,32);px+=58;x.font=FONT(27,false);const tw=x.measureText(dest).width;txt(x,dest,px,h/2+2,27,'#141416','left',undefined,false);px+=tw+26;}if(tail)txt(x,tail,w-16,h/2+2,26,'#141416','right',undefined,false);};
 reg('wNW',0,160,1024,64,longB([['U6','Gerlingen'],['U7','Mönchfeld'],['U12','Remseck'],['U15','Stammheim']],'U5'));
 reg('wSO',0,224,1024,64,longB([['U5','Leinfelden'],['U6','Flughafen'],['U7','Ostfildern'],['U15','Heumaden']],'U12'));
 reg('wU1',0,288,1024,64,longB([['U1','Fellbach'],['U9','Hedelfingen'],['U11','Sonderlinie']],'Stadtbahn 2 · 3 · 4'));
 reg('wOut',0,352,1024,64,(x,w,h)=>{fill(x,'#fbfaf4',w,h);txt(x,'◀  Königstraße',20,h/2+2,30,'#141416','left',undefined,false);badge(x,'S1',330,16,44,32);badge(x,'S2',380,16,44,32);txt(x,'S-Bahn',434,h/2+2,30,'#141416','left',undefined,false);txt(x,'WC',600,h/2+2,28,'#141416','left',undefined,false);txt(x,'Schlossgarten  ▶',w-20,h/2+2,30,'#141416','right',undefined,false);});
 const dfi=(rows,head)=>(x,w,h)=>{fill(x,head?'#0b1c74':'#050505',w,h);const rh=Math.floor(h/5);rows.forEach((r,i)=>{const y=2+i*rh;badge(x,r[0],5,y+1,42,rh-3);txt(x,r[1],56,y+rh/2,16,head?'#fff':'#ffc21a','left',w-62);});};
 const DF={dfiT1:[['U5','Leinfelden'],['U6','Flughafen/Messe'],['U7','Ostfildern'],['U12','Dürrlewang'],['U15','Heumaden']],
  dfiT2:[['U5','Killesberg'],['U6','Gerlingen'],['U7','Mönchfeld'],['U12','Remseck'],['U15','Stammheim']],
  dfiT3:[['U1','Fellbach'],['U9','Hedelfingen']],dfiT4:[['U1','Heslach Vogelrain'],['U9','Vogelsang']],
  dfi101:[],dfi102:[]};
 Object.keys(DF).forEach((k,i)=>reg(k,(i%4)*256,416+Math.floor(i/4)*96,256,96,dfi(DF[k],i>3)));
 reg('map',512,512,128,96,(x,w,h)=>{fill(x,'#f4f1e6',w,h);['#e3000f','#0068b4','#f39200','#009a44','#a2195b'].forEach((c,i)=>{x.strokeStyle=c;x.lineWidth=3;x.beginPath();x.moveTo(8,16+i*16);x.bezierCurveTo(40,30+i*8,70,70-i*9,120,84-i*15);x.stroke();});txt(x,'Liniennetz',8,10,12,'#111');});
 reg('ad1',640,512,128,96,(x,w,h)=>{const g=x.createLinearGradient(0,0,w,h);g.addColorStop(0,'#bfe4ff');g.addColorStop(1,'#2a5fb0');fill(x,g,w,h);x.fillStyle='rgba(255,255,255,0.7)';x.fillRect(14,58,70,8);x.fillRect(14,72,46,6);});
 reg('ad2',768,512,128,96,(x,w,h)=>{const g=x.createLinearGradient(0,0,w,h);g.addColorStop(0,'#fff0c4');g.addColorStop(1,'#d5862c');fill(x,g,w,h);x.fillStyle='rgba(60,30,0,0.55)';x.beginPath();x.arc(84,46,26,0,6.29);x.fill();});
 const SHOPS=['Bäckerei','Kiosk','Apotheke','Blumen','Buchhandlung','Imbiss','Café','Optiker','Handy-Shop','Drogerie','Reisebüro','Schuhe','Mode','Schmuck','Friseur','Schlüsseldienst','Lebensmittel','Tabakwaren','Geschenke','Fotoservice','Geldautomat','Zeitschriften'];
 const SHOPC=['#f6f3e8','#b3261e','#f6f3e8','#1f5a3a','#14286e','#e8a21c','#3a241c','#f6f3e8'];
 SHOPS.forEach((t,i)=>reg('sh'+i,(i%4)*256,608+Math.floor(i/4)*48,256,48,(x,w,h)=>{const c=SHOPC[i%8];fill(x,c,w,h);txt(x,t,w/2,h/2+1,27,c==='#f6f3e8'||c==='#e8a21c'?'#1b1b1d':'#fff','center',w-14);}));
 reg('sLogo',0,896,96,96,(x,w,h)=>{x.clearRect(0,0,w,h);x.fillStyle='#fff';x.beginPath();x.arc(48,48,47,0,6.29);x.fill();x.fillStyle='#3f8a2b';x.beginPath();x.arc(48,48,42,0,6.29);x.fill();txt(x,'S',48,52,62,'#fff','center');});
 for(const [k,X,t] of [['n101',96,'101'],['n102',224,'102']])reg(k,X,896,128,96,(x,w,h)=>{fill(x,'#14286e',w,h);txt(x,t,w/2,h/2+3,62,'#fff','center',w-10);});
 for(const [k,X,n] of [['l101',352,'101'],['l102',672,'102']])reg(k,X,896,320,96,(x,w,h)=>{fill(x,'#101c52',w,h);const rows=DF['dfi'+n];rows.forEach((r,i)=>{const px=8+(i%2)*158,py=6+Math.floor(i/2)*30;badge(x,r[0],px,py,34,20);txt(x,r[1],px+40,py+11,13,'#fff','left',112,false);});txt(x,n+(n==='101'?' →':' ←'),w-10,h-18,28,'#fff','right');});
 reg('tHbf',0,992,256,32,(x,w,h)=>{x.clearRect(0,0,w,h);txt(x,'Hauptbahnhof',w/2,h/2+2,30,'#000','center',w-4);});
 reg('lit',432,992,64,32,(x,w,h)=>{fill(x,'#d9e2e6',w,h);x.fillStyle='#f2f6f7';x.fillRect(4,4,w-8,h-8);});
 reg('info',256,992,128,32,(x,w,h)=>{fill(x,'#e6e3da',w,h);x.fillStyle='#777';for(let i=0;i<4;i++)x.fillRect(8,6+i*6,60+((i*37)%50),2);x.fillStyle='#14286e';x.fillRect(100,6,20,8);});
 reg('tm',384,992,32,32,(x,w,h)=>{fill(x,'#d9dadb',w,h);x.fillStyle='#1d2d44';x.fillRect(4,4,24,13);x.fillStyle='#555';for(let i=0;i<3;i++)x.fillRect(5+i*8,21,6,6);});
 const atlas2=new THREE.CanvasTexture(cv2);atlas2.canli=true;atlas2.encoding=THREE.sRGBEncoding;atlas2.anisotropy=4;
 const signMat=new THREE.MeshBasicMaterial({map:atlas2,toneMapped:false,fog:false,side:THREE.DoubleSide,alphaTest:0.35,color:0xe8e8e8});
 const newBld=()=>{const B=new Bld();B.AT=AT2;B.texMat=signMat;B.opMat=opMat;B.enc=true;B.glows=[];return B;};
 // freihängendes Schild: zwei Vorderseiten → von keiner Seite spiegelverkehrt
 const sign2=(B,F,u,v,z,nu,nv,w,h,key,frame)=>{B.sign(F,u,v,z,nu,nv,w,h,key,frame);B.sign(F,u,v,z,-nu,-nv,w,h,key,false);};

 /* ---------- große hängende LCD-Anzeigen der S-Bahn (Foto 418/1021: dunkelblau, Linie, Ziel, Gleis) ---------- */
 const lcdCv=document.createElement('canvas');lcdCv.width=1024;lcdCv.height=1024;
 function drawLcd(){const x=lcdCv.getContext('2d');[101,102].forEach((g,k)=>{const y0=k*512;x.fillStyle='#0d1650';x.fillRect(0,y0,1024,512);x.fillStyle='#1d2a7a';x.fillRect(0,y0,1024,64);
   txt(x,'Linie',24,y0+34,32,'#dfe4ff');txt(x,'Ziel',210,y0+34,32,'#dfe4ff');txt(x,'Gleis '+g,1000,y0+34,46,'#fff','right');
   SZIEL[g].slice(0,7).forEach((r,i)=>{const y=y0+68+i*63;if(i&1){x.fillStyle='#18246e';x.fillRect(0,y,1024,63);}badge(x,r[0],20,y+5,150,53);txt(x,r[1],210,y+33,52,'#fff','left',795);});});}
 const lcdTex=new THREE.CanvasTexture(lcdCv);lcdTex.canli=true;lcdTex.encoding=THREE.sRGBEncoding;lcdTex.anisotropy=4;
 const lcdMat=new THREE.MeshBasicMaterial({map:lcdTex,toneMapped:false,fog:false});

 /* ---------- gebackene Spiegelungen (additive Lichtflecken am Boden, keine Echtzeitlichter) ---------- */
 const tGlow=canvasTex(64,128,(x,w,h)=>{x.fillStyle='#000';x.fillRect(0,0,w,h);x.translate(w/2,h/2);x.scale(1,2);const g=x.createRadialGradient(0,0,0,0,0,31);g.addColorStop(0,'rgba(255,244,220,1)');g.addColorStop(0.4,'rgba(255,238,205,0.45)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(-32,-32,64,64);});
 const glowMat=(o)=>new THREE.MeshBasicMaterial({map:tGlow,transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false,fog:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2});
 const glow=(B,F,u,v,z,len,wid,along)=>{const a=along==='v'?wid/2:len/2,b=along==='v'?len/2:wid/2;B.glows.push({p:[F.W(u-a,v-b),F.W(u+a,v-b),F.W(u+a,v+b),F.W(u-a,v+b)],z:z+0.02,al:along==='v'?1:0});};
 function addGlows(B,G,op){const p=[],uv=[];for(const g of B.glows){const U=g.al?[[0,0],[1,0],[1,1],[0,1]]:[[0,0],[0,1],[1,1],[1,0]];for(const k of [0,1,2,0,2,3]){p.push(g.p[k][0],g.z,-g.p[k][1]);uv.push(...U[k]);}}
  const ge=new THREE.BufferGeometry();ge.setAttribute('position',new THREE.Float32BufferAttribute(p,3));ge.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));ge.computeBoundingSphere();
  const m=new THREE.Mesh(ge,glowMat(op));m.renderOrder=5;G.add(m);B.tris+=p.length/9;}

 /* ---------- Lamellendecke (InstancedMesh: 1 Draw-Call, Licht je Stück gebacken) ---------- */
 function lamellen(B,G,F,o){const {z,pitch,axis,col,h=0.14,th=0.05,seg=8}=o,list=[];
  for(const [u0,u1,v0,v1] of o.rects){const along=axis==='u'?[u0,u1]:[v0,v1],cross=axis==='u'?[v0,v1]:[u0,u1];
   for(let c=cross[0]+pitch/2;c<cross[1];c+=pitch){const n=Math.ceil((along[1]-along[0])/seg),l=(along[1]-along[0])/n;
    for(let k=0;k<n;k++){const m=along[0]+(k+0.5)*l;list.push(axis==='u'?[m,c,l]:[c,m,l]);}}}
  // Einheitslamelle: Unterseite hell, Flanken dunkler
  const pos=[],vc=[];const q=(a,b,c,d,k)=>{for(const p of [a,b,c,a,c,d]){pos.push(...p);vc.push(k,k,k);}};const t=th/2;
  q([-0.5,0,-t],[0.5,0,-t],[0.5,0,t],[-0.5,0,t],1);q([-0.5,0,-t],[0.5,0,-t],[0.5,h,-t],[-0.5,h,-t],0.5);q([-0.5,0,t],[0.5,0,t],[0.5,h,t],[-0.5,h,t],0.5);
  const ge=new THREE.BufferGeometry();ge.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));ge.setAttribute('color',new THREE.Float32BufferAttribute(vc,3));
  const im=new THREE.InstancedMesh(ge,new THREE.MeshBasicMaterial({vertexColors:true,fog:false,toneMapped:false,side:THREE.DoubleSide}),list.length),D=new THREE.Object3D(),cc=new THREE.Color();
  list.forEach((e,i)=>{const w=F.W(e[0],e[1]);D.position.set(w[0],z,-w[1]);D.rotation.y=(F.deg+(axis==='u'?0:90))*D2R;D.scale.set(e[2],1,1);D.updateMatrix();im.setMatrixAt(i,D.matrix);
   const k=B.bake(w[0],w[1],z,0,0,-1);im.setColorAt(i,cc.setRGB(Math.pow(col[0]*k,1/2.2),Math.pow(col[1]*k,1/2.2),Math.pow(col[2]*k,1/2.2)));});
  im.frustumCulled=false;im.renderOrder=3;G.add(im);B.tris+=list.length*6;}

 /* ---------- Hilfsfunktionen ---------- */
 // Farbwerte = gewünschte Bildschirmfarbe bei Lichtfaktor 1 (Materialien ohne ACES, Vertexfarben sRGB-kodiert → B.enc)
 const H={orange:lin(0xcc541f),orangeS:lin(0xb5451f),red:lin(0xbe2c2e),anth:lin(0x45464e),brown:lin(0x3a271d),white:lin(0xd6d4cc),navy:lin(0x18224a),granF:lin(0x9e937d),granS:lin(0xb2a48b),
  kunst:lin(0xe9e1d0),lamP:lin(0x8b8170),lamS:lin(0x97999d),ceilB:lin(0x4f4033),bed:lin(0x8a7d70),black:lin(0x1d1b1e),tunnel:lin(0x262429),ceilK:lin(0x2a2622),wood:lin(0x7a5232),lamp:[3.2,3.05,2.7],lampC:[2.9,3.0,3.1]};
 // abgerundete Stütze (Halbmaß a×b, Eckradius r), Glanz über Normalenrichtung vorgetäuscht
 function rcol(B,F,u,v,z0,z1,a,b,r,col,opt){const pts=[];[[a-r,b-r,0],[-a+r,b-r,90],[-a+r,-b+r,180],[a-r,-b+r,270]].forEach(([cx,cy,d])=>{for(let k=0;k<=3;k++){const t=(d+k*30)*D2R;pts.push([u+cx+Math.cos(t)*r,v+cy+Math.sin(t)*r]);}});
  for(let i=0;i<pts.length;i++){const p=pts[i],q=pts[(i+1)%pts.length],du=q[0]-p[0],dv=q[1]-p[1],l=Math.hypot(du,dv);if(l<1e-3)continue;const nu=dv/l,nv=-du/l,w=F.N(nu,nv),gl=1+0.55*Math.pow(Math.max(0,w[0]*0.5+w[1]*0.866),8)+0.3*Math.pow(Math.max(0,-w[0]*0.9-w[1]*0.4),8);
   B.q(F,[p[0],p[1],z0+0.14],[q[0],q[1],z0+0.14],[q[0],q[1],z1],[p[0],p[1],z1],mul(col,gl),[nu,nv,0],{sub:1.2,...opt});
   B.q(F,[p[0],p[1],z0],[q[0],q[1],z0],[q[0],q[1],z0+0.14],[p[0],p[1],z0+0.14],H.black,[nu,nv,0],{sub:0});}
  B.ob(F,u-a-0.02,u+a+0.02,v-b-0.02,v+b+0.02,z0-0.5,z0+0.5);}
 // Gleis: Schotter, Schienen, Schwellen, Fahrdraht (u0..u1)
 function track(B,F,tc,ua,ub,zR){const u0=Math.min(ua,ub),u1=Math.max(ua,ub);B.q(F,[u0,tc-1.3,zR-0.17],[u1,tc-1.3,zR-0.17],[u1,tc+1.3,zR-0.17],[u0,tc+1.3,zR-0.17],H.bed,[0,0,1],{sub:4,...TO.bed});
  for(const g of [-GAUGE/2-0.035,GAUGE/2+0.035])B.box(F,u0,u1,tc+g-0.035,tc+g+0.035,zR-0.14,zR,lin(0x8a6a52),{sub:0,skip:'bwe',top:C.railTop});
  for(let u=u0+0.6;u<u1;u+=1.5)B.box(F,u-0.13,u+0.13,tc-1.15,tc+1.15,zR-0.17,zR-0.135,lin(0x8a7c6c),{sub:0,skip:'bwe'});
  B.box(F,u0,u1,tc-0.006,tc+0.006,zR+4.55,zR+4.58,C.wire,{sub:0,skip:'we'});}
 // Tunnelstumpf: aus der Halle heraus (sg = Richtung weg von der Halle), Querschnitt v0..v1, schwarze Kappe
 function stub(B,F,u,sg,v0,v1,zR,len,trks,col){const ua=Math.min(u,u+sg*len),ub=Math.max(u,u+sg*len),HH=5.2,cc=col||mul(C.conc,0.4);
  B.q(F,[ua,v0,zR-0.25],[ub,v0,zR-0.25],[ub,v1,zR-0.25],[ua,v1,zR-0.25],H.bed,[0,0,1],{sub:4,...TO.bed});
  B.q(F,[ua,v0,zR+HH],[ub,v0,zR+HH],[ub,v1,zR+HH],[ua,v1,zR+HH],cc,[0,0,-1],{cam:1,sub:6});
  B.q(F,[ua,v0,zR-0.25],[ub,v0,zR-0.25],[ub,v0,zR+HH],[ua,v0,zR+HH],cc,[0,1,0],{cam:1,sub:6});
  B.q(F,[ua,v1,zR-0.25],[ub,v1,zR-0.25],[ub,v1,zR+HH],[ua,v1,zR+HH],cc,[0,-1,0],{cam:1,sub:6});
  const ue=u+sg*len;B.q(F,[ue,v0,zR-0.25],[ue,v1,zR-0.25],[ue,v1,zR+HH],[ue,v0,zR+HH],C.dark,[-sg,0,0],{em:1,cam:1});
  for(const t of trks)track(B,F,t,u,ue,zR);
  for(let k=1;k<len/6;k++)B.light(F,u+sg*k*6,(v0+v1)/2,zR+2.5,0.05);}
 // Geländer um ein Treppenloch: dicker dunkelbrauner Handlauf, Pfosten, helle Tafeln/Glas; Seiten 'w','e','s','n'. Kollision wie bisher
 function rail4(B,F,h,z,sides){const segs={s:[h[0],h[2],h[1],h[2]],n:[h[0],h[3],h[1],h[3]],w:[h[0],h[2],h[0],h[3]],e:[h[1],h[2],h[1],h[3]]};
  for(const k of sides){const [a,b,c,d]=segs[k],alongU=k==='s'||k==='n',len=alongU?c-a:d-b,n=Math.max(1,Math.round(len/1.8));
   B.box(F,a-0.11,c+0.11,b-0.11,d+0.11,z+0.93,z+1.1,H.brown,{sub:2.4,top:mul(H.brown,1.7)});
   B.box(F,a-0.09,c+0.09,b-0.09,d+0.09,z,z+0.14,C.steel,{sub:2.4,skip:'b'});
   for(let i=0;i<=n;i++){const u=alongU?a+len*i/n:a,v=alongU?b:b+len*i/n;B.box(F,u-0.09,u+0.09,v-0.09,v+0.09,z+0.14,z+0.93,H.brown,{sub:0,skip:'tb'});}
   for(let i=0;i<n;i++){const m=(i+0.5)*len/n,u=alongU?a+m:a,v=alongU?b:b+m,w=len/n-0.22;
    B.box(F,alongU?u-w/2:u-0.01,alongU?u+w/2:u+0.01,alongU?v-0.01:v-w/2,alongU?v+0.01:v+w/2,z+0.2,z+0.86,C.white,{glass:1,sub:0,skip:'tb'});
    if(i%2===0){const s=(k==='s'||k==='w')?-1:1;B.sign(F,u,v,z+0.52,alongU?0:s,alongU?s:0,w*0.9,0.5,'info',false);}}
   B.ob(F,Math.min(a,c)-0.05,Math.max(a,c)+0.05,Math.min(b,d)-0.05,Math.max(b,d)+0.05,z-0.5,z+0.5);}}
 // Treppen-Set (Kit-Treppe) einer Plattform → Passage
 // + 0.3 m Stufenabsatz oben: überbrückt den 5-cm-Spalt zwischen Lochkante der Passage (inflated) und Treppenzone (sonst Körper-Kollision 'blocked')
 const stairSet=(B,F,uTop,uBot,va,vb,zT,zB)=>{stairs(B,F,{uTop,uBot,va,vb,zTop:zT,zBot:zB});const d=Math.sign(uBot-uTop),a=uTop-d*0.3;
  B.zone(F,Math.min(uTop,a),Math.max(uTop,a),Math.min(va,vb),Math.max(va,vb),zT,{ch:2.4});};
 // Loch: Oberkante exakt bei uTop (Treppenzone überlappt die Passagenzone um 0.05 → kein Spalt für die Körper-Kollision), unten 0.1 m Zugabe
 const hole=(uTop,uBot,va,vb,m)=>{const mm=m||0.1,lo=Math.min(uTop,uBot),hi=Math.max(uTop,uBot);return [uBot<uTop?lo-mm:lo,uBot<uTop?hi:hi+mm,Math.min(va,vb)-0.1,Math.max(va,vb)+0.1];};
 // Aufzugskabine (Glas/Stahl), begehbar; Mittelpunkt (u,v), Front zeigt nach fd = [du,dv]
 function liftCab(B,F,u,v,z,fd,zc){const w=1.2,h=2.5;
  const open=Math.abs(fd[0])>0.5?(fd[0]>0?'e':'w'):(fd[1]>0?'n':'s');
  B.box(F,u-w,u+w,v-w,v+w,z,z+0.06,C.steel,{sub:0,skip:'b'});B.box(F,u-w-0.05,u+w+0.05,v-w-0.05,v+w+0.05,z+h,z+h+0.12,C.dark,{sub:0});
  B.light(F,u,v,z+h-0.1,0.5);B.box(F,u-0.5,u+0.5,v-0.5,v+0.5,z+h-0.03,z+h,C.lamp,{em:1,sub:0,skip:'t'});
  for(const [a,b,c,d,k] of [[u-w,u+w,v-w-0.02,v-w,'s'],[u-w,u+w,v+w,v+w+0.02,'n'],[u-w-0.02,u-w,v-w,v+w,'w'],[u+w,u+w+0.02,v-w,v+w,'e']]){
   if(k===open)continue;B.box(F,a,b,c,d,z+0.06,z+h,C.steelD||C.steel,{sub:0});B.box(F,a+(k==='w'||k==='e'?0:0.1),b-(k==='w'||k==='e'?0:0.1),c+(k==='s'||k==='n'?0:0.1),d-(k==='s'||k==='n'?0:0.1),z+0.9,z+2.0,C.glass,{glass:1,sub:0});
   B.ob(F,Math.min(a,b)-0.03,Math.max(a,b)+0.03,Math.min(c,d)-0.03,Math.max(c,d)+0.03,z-0.5,z+1.5);}
  // Türrahmen
  const px=u+fd[0]*w,py=v+fd[1]*w;for(const s of [-1,1]){const qx=px+(-fd[1])*s*(w-0.05),qy=py+fd[0]*s*(w-0.05);B.box(F,qx-0.05,qx+0.05,qy-0.05,qy+0.05,z,z+h,C.steel,{sub:0});}
  B.sign(F,px+fd[0]*0.06,py+fd[1]*0.06,z+h+0.28,fd[0],fd[1],1.5,0.19,'dLift',false);
  B.zone(F,u-w+0.05,u+w-0.05,v-w+0.05,v+w-0.05,z,{c:z+h});}

 /* ---------- Läden (Fassadenmodule) ---------- */
 function shopFront(B,F,u0,u1,wv,ns,idx,Q){const um=(u0+u1)/2,P=(d)=>wv+ns*d;
  Q.push({F,u0:u0+0.1,u1:u1-0.1,v:P(0.06),ns,z0:zA+0.1,z1:zA+2.55,i:idx%8});
  B.box(F,u0,u1,Math.min(P(0),P(0.12)),Math.max(P(0),P(0.12)),zA,zA+0.1,H.black,{sub:0,skip:'bn'});
  B.box(F,u0,u0+0.1,Math.min(P(0),P(0.18)),Math.max(P(0),P(0.18)),zA,zAC,H.anth,{sub:0,skip:'tb'});B.box(F,u1-0.1,u1,Math.min(P(0),P(0.18)),Math.max(P(0),P(0.18)),zA,zAC,H.anth,{sub:0,skip:'tb'});
  B.box(F,u0+0.1,u1-0.1,Math.min(P(0),P(0.14)),Math.max(P(0),P(0.14)),zA+2.55,zAC-0.2,H.black,{sub:0,skip:'bs'});
  B.sign(F,um,P(0.16),zA+2.88,0,ns,Math.min(3.6,u1-u0-0.4),0.58,'sh'+idx,false);
  B.light(F,um,P(0.9),zA+2.2,0.5);glow(B,F,um,P(1.8),zA,3.2,u1-u0,'v');}
 function addShops(B,G,Q){const p=[],uv=[];for(const s of Q){const i=s.i,a=(i%2)/2,b=1-(Math.floor(i/2)+1)/4,ua=s.ns>0?s.u1:s.u0,ub=s.ns>0?s.u0:s.u1;   // Lesrichtung von vorn (Normale ns·v)
   const A=s.F.W(ua,s.v),C2=s.F.W(ub,s.v),V=[[A[0],s.z0,-A[1],a,b],[C2[0],s.z0,-C2[1],a+0.5,b],[C2[0],s.z1,-C2[1],a+0.5,b+0.25],[A[0],s.z1,-A[1],a,b+0.25]];
   for(const k of [0,1,2,0,2,3]){p.push(V[k][0],V[k][1],V[k][2]);uv.push(V[k][3],V[k][4]);}}
  const ge=new THREE.BufferGeometry();ge.setAttribute('position',new THREE.Float32BufferAttribute(p,3));ge.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));ge.computeBoundingSphere();
  shopMat.side=THREE.DoubleSide;const m=new THREE.Mesh(ge,shopMat);m.renderOrder=3;G.add(m);B.tris+=p.length/9;}

 /* ---------- Oberirdische Zugänge ---------- */
 const WALL={ne:{v:-19,dir:[0,1],lat:'u'},sw:{v:19,dir:[0,-1],lat:'u'},se:{u:-62,dir:[1,0],lat:'v'}};
 const SH_L=8.8,SH_W=6.0,SH_TAIL=1.5;
 const DEFAULT_ENT=[{id:'hbf-sw-west',wall:'sw',lat:-40,kind:'rolltreppe'},{id:'hbf-sw-ost',wall:'sw',lat:22,kind:'rolltreppe'},
  {id:'hbf-ne-west',wall:'ne',lat:-40,kind:'rolltreppe'},{id:'hbf-ne-ost',wall:'ne',lat:40,kind:'rolltreppe'},{id:'hbf-se',wall:'se',lat:0,kind:'rolltreppe'}];
 // Verteilung: HBF_ENTRANCES (landmark) → auf Passagenwand gesnappt (heading wird ignoriert), sonst Standardliste
 function entranceList(){const src=(typeof HBF_ENTRANCES!=='undefined'&&Array.isArray(HBF_ENTRANCES)&&HBF_ENTRANCES.length)?HBF_ENTRANCES:null;
  const out=[];
  if(!src){for(const d of DEFAULT_ENT)out.push({...d});}
  else for(const e of src){if(e.kind!=='treppe'||(e.level!=null&&e.level!==-1))continue;   // nur Treppen/Rolltreppen zur Klett-Passage (Schalterhalle/Steg sind keine Passagen-Zugänge)
   const [u,v]=FS.L(e.x,e.y);let wall=null,lat=0;
   if(v<-19){wall='ne';lat=u;}else if(v>19){wall='sw';lat=u;}else if(u<-62){wall='se';lat=v;}
   else if(u>=-62&&u<=58){wall=v<0?'ne':'sw';lat=u;}                                   // Mundloch liegt über der Passage → an die nächste Passagenwand gesnappt (Annahme)
   if(!wall||u<-110||u>70||Math.abs(v)>110)continue;                                     // zu weit weg (z. B. klett-ost) → kein Zugang (siehe Kopfkommentar)
   lat=Math.max(wall==='se'?-14:-56,Math.min(wall==='se'?14:52,lat));
   if(wall==='ne'&&lat>-9&&lat<28)lat=lat<9.5?-10:28;                                   // Nordost-Flügel (gesperrter Gang zur Schalterhalle) freihalten
   out.push({id:e.id||('hbf-e'+out.length),wall,lat,kind:e.kind||'treppe'});}
  // Doppelte (zu dicht) entfernen
  return out.filter((e,i)=>!out.slice(0,i).some(o=>o.wall===e.wall&&Math.abs(o.lat-e.lat)<8));}
 function place(e){const W=WALL[e.wall],run=SH_L/2+SH_TAIL,fs=e.wall==='se'?[W.u-run*W.dir[0],e.lat]:[e.lat,W.v-run*W.dir[1]];
  const w=FS.W(fs[0],fs[1]),dw=FS.N(W.dir[0],W.dir[1]);e.cx=w[0];e.cy=w[1];e.rot=Math.atan2(dw[1],dw[0]);e.l=SH_L;e.w=SH_W;e.tail=SH_TAIL;e.fs=fs;return e;}

 /* ---------- Bauen ---------- */
 const S={ready:false,entrances:[],lifts:[],stations:{},masks:[]};
 function mkLifts(){return [
  {id:'aufzug-6',name:'Aufzug 6 (−1/−2/−3)',stops:[{lvl:-1,F:FS,u:50,v:-16.5,fd:[0,1],z:zA},{lvl:-2,F:FS,u:50,v:-2.8,fd:[0,1],z:zP2},{lvl:-3,F:FB,u:14,v:-2.5,fd:[0,1],z:zP3}]},
  {id:'aufzug-7',name:'Aufzug 7 (−2/−3)',stops:[{lvl:-2,F:FS,u:-50,v:2.2,fd:[0,-1],z:zP2},{lvl:-3,F:FB,u:-45,v:2.5,fd:[0,-1],z:zP3}]}];}

 function buildPassage(ents){
  const B=newBld(),G=new THREE.Group();G.name='hbf-klett-passage';B.amb=0.25;B.cap=0.9;B.gain=1.1;
  const HG=(typeof HBF_HALLE!=='undefined')?HBF_HALLE.passageGap:null;
  const sNE=[[-4,24,zAC]],sSW=[],sSE=[];if(HG)sNE.push([HG[0],HG[1],zAC]);   // Bağlantı: Schalterhalle merdiveni (hbf_halle.js)
  for(const e of ents){const d=[e.lat-3,e.lat+3,zAC];if(e.wall==='ne')sNE.push(d);else if(e.wall==='sw')sSW.push(d);else sSE.push(d);}
  // Treppenlöcher zur Stadtbahn (Hauptpassage)
  const SETS=[{id:'Wa',uT:-42,uB:-32.1,va:13.6,vb:17.0,open:'w'},{id:'Wb',uT:42,uB:32.1,va:13.6,vb:17.0,open:'e'},
   {id:'Ea',uT:-42,uB:-32.1,va:-13.6,vb:-17.0,open:'w'},{id:'Eb',uT:42,uB:32.1,va:-13.6,vb:-17.0,open:'e'},
   {id:'M1',uT:-14,uB:-23.9,va:-4.6,vb:-1.2,open:'e'},{id:'M2',uT:14,uB:23.9,va:4.2,vb:0.8,open:'w'}];
  SETS.forEach(s=>s.h=hole(s.uT,s.uB,s.va,s.vb));
  const hSB=[62.0,73.2,19.5,41.8];                                   // S-Bahn-Rolltreppen-Schacht (FS)
  const RO={z:zA,zc:zAC,floor:H.granF,floorOpt:TO.gran,ceil:H.ceilK,wall:H.orangeS,wallOpt:TO.mosaik,lightsV:[]};
  room(B,FS,{...RO,u0:-62,u1:58,v0:-19,v1:19,holes:SETS.map(s=>s.h),slabBot:zC2,doors:{e:[[-19,19,zAC]],s:sNE,n:sSW,w:sSE}});
  room(B,FS,{...RO,u0:58,u1:80,v0:-19,v1:45,holes:[hSB],slabBot:zC3,doors:{w:[[-19,19,zAC]]}});
  room(B,FS,{...RO,u0:-4,u1:24,v0:-42,v1:-19,doors:{n:[[-4,24,zAC]]}});   // Nordost-Flügel (Richtung Schalterhalle, gesperrt)
  // Sperre
  B.box(FS,-3.8,23.8,-41.5,-41.3,zA,zA+2.2,lin(0xe0a21a),{sub:0});B.box(FS,-3.8,23.8,-41.52,-41.48,zA+1.2,zA+1.5,C.dark,{sub:0});
  B.sign(FS,10,-41.2,zA+2.7,0,1,3.2,0.4,'dSperr');sign2(B,FS,10,-20.0,zAC-0.45,0,1,3.2,0.4,'dSperr',false);if(HG)sign2(B,FS,(HG[0]+HG[1])/2,-18.4,zAC-0.45,0,1,3.4,0.42,'dHbf',false);B.ob(FS,-4,24,-42,-41,zA-0.5,zA+2.5);
  // Löcher: Geländer
  SETS.forEach(s=>rail4(B,FS,s.h,zA,s.open==='w'?['e','s','n']:['w','s','n']));
  rail4(B,FS,hSB,zA,['w','e','n']);
  // große orange Stützen mit runden Ecken
  for(let u=-56;u<=56;u+=8)for(const v of [-7,7])rcol(B,FS,u,v,zA,zAC,0.58,0.58,0.16,H.orange,TO.mosaik);
  for(const v of [-12,12])rcol(B,FS,67,v,zA,zAC,0.58,0.58,0.16,H.orange,TO.mosaik);
  // Läden: freie Wandabschnitte sammeln, 22 gleichmäßig wählen
  const slots=[];const free=(a,b,gaps)=>{const out=[];let x=a;const gs=gaps.map(g=>[g[0]-0.5,g[1]+0.5]).sort((p,q)=>p[0]-q[0]);for(const g of gs){if(g[0]>x)out.push([x,g[0]]);x=Math.max(x,g[1]);}if(x<b)out.push([x,b]);return out;};
  const addSlots=(iv,wv,ns,w)=>{for(const [a,b] of iv){const n=Math.floor((b-a)/w);const off=(b-a-n*w)/2;for(let k=0;k<n;k++)slots.push([a+off+k*w,a+off+(k+1)*w,wv,ns]);}};
  addSlots(free(-61.5,57.5,sNE),-19,1,5.3);addSlots(free(-61.5,57.5,sSW),19,-1,5.3);
  const SQ=[],nS=Math.min(22,slots.length);for(let i=0;i<nS;i++){const s=slots[Math.floor(i*slots.length/nS)];shopFront(B,FS,s[0],s[1],s[2],s[3],i,SQ);}
  // lange weiße Leuchtkästen + Wegweiser (unter der Decke)
  const hang=(u,v,nu,nv,key,w,h)=>{const z=zAC-0.52;sign2(B,FS,u,v,z,nu,nv,w,h||0.42,key,false);
   const a=Math.abs(nu)>0.5,hw=w/2;B.box(FS,a?u-0.04:u-hw,a?u+0.04:u+hw,a?v-hw:v-0.04,a?v+hw:v+0.04,z+(h||0.42)/2,z+(h||0.42)/2+0.06,H.anth,{sub:0});
   for(const d of [-0.9,0.9]){const pu=a?u:u+d*hw,pv=a?v+d*hw:v;B.box(FS,pu-0.02,pu+0.02,pv-0.02,pv+0.02,z+(h||0.42)/2,zAC,C.steel,{sub:0,skip:'tb'});}};
  for(const [u,v,k] of [[-28,9.8,'wNW'],[28,9.8,'wSO'],[-28,-9.8,'wU1'],[28,-9.8,'wSO'],[-19,2.6,'wNW'],[19,-2.4,'wU1']])hang(u,v,0,v>0?-1:1,k,8.0,0.5);
  hang(-47,0,1,0,'wOut',8.0,0.5);hang(6,0,1,0,'wOut',8.0,0.5);
  hang(52,0,1,0,'dKP',3.0);hang(63,12,0,-1,'dSbahn',3.0);hang(70,8,1,0,'dSbahn',3.0);
  for(const e of ents){const wv=WALL[e.wall],ns=e.wall==='ne'?1:-1;if(e.wall!=='se')B.sign(FS,e.lat,wv.v+ns*0.2,zAC-0.45,0,ns,3.0,0.4,'dAusg',false);}
  // U-Würfel (neutral) und lackblaue Infoschränke
  for(const [u,v] of [[-36,0],[34,-9.6],[10,9.8],[-10,-9.8],[46,1]]){
   B.box(FS,u-0.95,u+0.95,v-0.55,v+0.55,zA,zA+2.3,H.navy,{sub:1.5,skip:'b'});B.box(FS,u-0.99,u+0.99,v-0.59,v+0.59,zA+2.3,zAC,mul(H.navy,0.7),{sub:0,skip:'tb'});
   B.box(FS,u-0.97,u+0.97,v-0.57,v+0.57,zA+2.22,zA+2.3,H.lamp,{em:1,skip:'t'});
   for(const s of [-1,1]){B.sign(FS,u-0.42,v+s*0.57,zA+1.45,0,s,0.8,0.75,'map',false);B.sign(FS,u+0.46,v+s*0.57,zA+1.45,0,s,0.72,0.95,s>0?'ad1':'dfiT2',false);}
   B.ob(FS,u-1.0,u+1.0,v-0.6,v+0.6,zA-0.5,zA+0.5);}
  // Fahrkartenautomaten (orange Gehäuse) + Bänke + Mülleimer
  for(const [u,v] of [[-20,-8.5],[-18.9,-8.5],[28,8.5],[29.1,8.5]]){const nv=v<0?1:-1;B.box(FS,u-0.5,u+0.5,v-0.34,v+0.34,zA,zA+0.45,H.anth,{sub:0});B.box(FS,u-0.5,u+0.5,v-0.34,v+0.34,zA+0.45,zA+1.9,lin(0xf0801a),{sub:0,skip:'b'});B.box(FS,u-0.54,u+0.54,v-0.38,v+0.38,zA+1.9,zA+2.15,C.steel,{sub:0});
   B.sign(FS,u,v+nv*0.34,zA+1.25,0,nv,0.66,0.8,'tm',false);B.ob(FS,u-0.55,u+0.55,v-0.4,v+0.4,zA-0.5,zA+0.5);}
  for(const [u,v,s] of [[-26,-5.5,-1],[-26,5.5,1],[0,-5.5,-1],[0,5.5,1],[36,-5.5,-1],[36,5.5,1],[-50,5.5,1],[50,-5.5,-1]]){bench(B,FS,u,v,zA,s);B.ob(FS,u-1.0,u+1.0,v-0.3,v+0.3,zA-0.5,zA+0.5);}
  for(const [u,v] of [[-22,-7],[-6,7],[18,-7],[38,7]]){B.box(FS,u-0.22,u+0.22,v-0.22,v+0.22,zA,zA+0.95,H.anth,{sub:0});B.ob(FS,u-0.25,u+0.25,v-0.25,v+0.25,zA-0.5,zA+0.5);}
  // Aufzug (−1)
  const lifts=mkLifts();const L6=lifts[0].stops[0];liftCab(B,FS,L6.u,L6.v,zA,L6.fd,zAC);
  // Eingangsschächte
  for(const e of ents)shaft(B,e,G);
  // Zonen: Verbindungen (Türen) zwischen Haupthalle und Flügeln: Zonen überlappen
  B.zone(FS,57.5,58.5,-19,19,zA,{c:zAC});B.zone(FS,-4,24,-20,-18,zA,{c:zAC});
  // Lamellendecke mit verstreuten kurzen Leuchtstrichen
  const rects=[[-62,58,-19,19],[58,80,-19,45],[-4,24,-42,-19]];let row=0;
  for(const [u0,u1,v0,v1] of rects){for(let u=u0+2.2;u<u1-1;u+=4.4,row++)for(let v=v0+2.2+(row%3)*1.5;v<v1-1.2;v+=4.6){const uu=u+(rnd()-0.5)*1.2,vv=v+(rnd()-0.5)*0.6;
     B.box(FS,uu-0.07,uu+0.07,vv-0.75,vv+0.75,zAC-0.2,zAC-0.15,H.lamp,{em:1,sub:0});B.light(FS,uu,vv,zAC-0.55,0.46);
     if(!SETS.some(s=>uu>s.h[0]-0.3&&uu<s.h[1]+0.3&&vv>s.h[2]-0.3&&vv<s.h[3]+0.3)&&!(uu>61.7&&uu<73.5&&vv>19.2))glow(B,FS,uu,vv,zA,3.2,0.75,'v');}}
  lamellen(B,G,FS,{z:zAC-0.14,pitch:0.24,axis:'u',col:H.lamP,h:0.13,th:0.11,seg:7.5,rects});
  B.finish(G);addShops(B,G,SQ);addGlows(B,G,0.25);scene.add(G);
  const st={name:'Hbf Klett-Passage',B,G,F:FS,c:FS.W(9,-2),r:85,lv:{zA,zAC},vis:(inside,d)=>d<130};
  return {st,lifts};}

 function shaft(B,E,G){
  const {cx,cy,rot,l:L,w:W,tail}=E,Fo=Fr(cx,cy,rot/D2R),cr=Math.cos(rot),sr=Math.sin(rot);
  const gh=(u,v)=>{const x=cx+u*cr-v*sr,y=cy+u*sr+v*cr;return hAt(x,y);};
  const h0=hAt(cx,cy);let he=0;for(let v=-W/2;v<=W/2+1e-6;v+=W/4)he+=gh(-L/2,v)-h0;he/=5;
  const D=h0-zA,rise=(he+D)/28;E.depth=D;E.h0=h0;
  // Treppe + Rolltreppe (Kit), n=28 → identisch zum Kollisionsprofil (28 × 0.30 m)
  const nz=B.zones.length,no=B.obs.length;
  stairs(B,Fo,{uTop:-L/2,uBot:-L/2+8.4,va:-2.65,vb:2.65,zTop:h0+he+rise,zBot:h0+he+rise-28*rise,n:28});
  B.zones.length=nz;B.obs.length=no;
  // Schachtwände (volle Höhe bis Gelände) + Kerb
  for(const sg of [-1,1]){const v=sg*W/2;
   for(let u=-L/2;u<L/2-1e-6;u+=0.6){const u2=Math.min(L/2,u+0.6),ga=gh(u,v)+0.14,gb=gh(u2,v)+0.14;
    B.q(Fo,[u,v,zA-0.3],[u2,v,zA-0.3],[u2,v,gb],[u,v,ga],C.tile2,[0,-sg,0],{sub:2.4});
    B.q(Fo,[u,v,ga],[u2,v,gb],[u2,v+sg*0.3,gb],[u,v+sg*0.3,ga],C.gran,[0,0,1],{sub:0});
    B.q(Fo,[u,v+sg*0.3,ga],[u2,v+sg*0.3,gb],[u2,v+sg*0.3,gb-0.2],[u,v+sg*0.3,ga-0.2],C.gran2,[0,sg,0],{sub:0});}}
  const ge=(v)=>gh(L/2,v)+0.14;
  // Stirnwand mit Sturz über dem Durchgang
  B.q(Fo,[L/2,-W/2,zAC],[L/2,W/2,zAC],[L/2,W/2,ge(W/2)],[L/2,-W/2,ge(-W/2)],C.tile2,[-1,0,0],{sub:2.4});
  B.q(Fo,[L/2,-W/2,ge(-W/2)],[L/2,W/2,ge(W/2)],[L/2+0.3,W/2,ge(W/2)],[L/2+0.3,-W/2,ge(-W/2)],C.gran,[0,0,1],{sub:0});
  // Gang (Flachstück) zum Passagenrand
  const T=L/2+tail;
  B.q(Fo,[L/2-0.4,-W/2,zA],[T,-W/2,zA],[T,W/2,zA],[L/2-0.4,W/2,zA],C.floor2,[0,0,1],{sub:2.0});
  B.q(Fo,[L/2,-W/2,zAC],[T,-W/2,zAC],[T,W/2,zAC],[L/2,W/2,zAC],C.conc,[0,0,-1],{cam:1});
  for(const sg of [-1,1])B.q(Fo,[L/2,sg*W/2,zA],[T,sg*W/2,zA],[T,sg*W/2,zAC],[L/2,sg*W/2,zAC],C.tile,[0,-sg,0],{cam:1,sub:2.4});
  B.box(Fo,L/2+0.2,T-0.2,-0.1,0.1,zAC-0.06,zAC-0.01,C.lamp,{em:1,skip:'t'});B.light(Fo,L/2+0.8,0,zAC-0.4,0.6);
  // Geländer (Glas + Edelstahl) an drei Seiten, Mundloch offen
  const post=(u,v,g)=>B.box(Fo,u-0.035,u+0.035,v-0.035,v+0.035,g,g+1.06,C.steel,{sub:0});
  for(const sg of [-1,1]){const v=sg*(W/2+0.15);for(let u=-L/2+0.1;u<L/2+0.3;u+=1.2){const u2=Math.min(L/2+0.15,u+1.2),g=gh((u+u2)/2,v)+0.14;
    B.box(Fo,u,u2,v-0.03,v+0.03,g+1.0,g+1.06,C.steel,{sub:0});B.box(Fo,u+0.04,u2-0.04,v-0.008,v+0.008,g+0.12,g+0.98,C.white,{glass:1,sub:0});post(u,v,g);}}
  for(let v=-W/2-0.15;v<W/2+0.15;v+=1.2){const v2=Math.min(W/2+0.15,v+1.2),g=gh(L/2+0.15,(v+v2)/2)+0.14;
   B.box(Fo,L/2+0.12,L/2+0.18,v,v2,g+1.0,g+1.06,C.steel,{sub:0});B.box(Fo,L/2+0.14,L/2+0.16,v+0.04,v2-0.04,g+0.12,g+0.98,C.white,{glass:1,sub:0});}
  // Hinweisschild am Mundloch
  {const u=-L/2-0.9,v=-(W/2+1.3),g=gh(u,v);B.box(Fo,u-0.05,u+0.05,v-0.05,v+0.05,g,g+2.9,lin(0x4a4f55),{sub:0});sign2(B,Fo,u,v,g+2.55,-1,0,1.7,0.42,'sPass');
   B.ob(Fo,u-0.2,u+0.2,v-0.2,v+0.2,g-5,g+3);}
  // Tageslicht (eingebacken)
  for(let k=0;k<6;k++){const u=-L/2+0.8+k*1.45;B.light(Fo,u,0,Math.max(gh(u,0)-0.2-k*0.35,zA+1.2),1.7-0.17*k);}
  // Zonen: Gang + Anschluss (exit), Kamera-Hacim
  B.zone(Fo,L/2-0.4,T+0.6,-2.6,2.6,zA,{exit:true,c:zAC});   // Gang = 'exit'-Zone (Übergang Oberfläche ↔ Station wie bei Schlossplatz); Rampe davor liegt im Bodenprofil von collision.js
  B.camZone(Fo,L/2-0.6,T+0.2,-W/2+0.1,W/2-0.1,zA,zA+3.0);
  // Stencil-Maske (Gelände-Öffnung)
  const nu=Math.ceil(L),nv=Math.ceil(W),q=[],mp=[];
  for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const u=-L/2+L*i/nu,v=-W/2+W*j/nv,x=cx+u*cr-v*sr,y=cy+u*sr+v*cr;q.push([x,hAt(x,y)+0.05,-y]);}
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=q[j*(nu+1)+i],b=q[j*(nu+1)+i+1],c=q[(j+1)*(nu+1)+i],d=q[(j+1)*(nu+1)+i+1];mp.push(...a,...b,...d,...a,...d,...c);}
  const mg=new THREE.BufferGeometry();mg.setAttribute('position',new THREE.Float32BufferAttribute(mp,3));mg.computeBoundingSphere();
  const mA=new THREE.Mesh(mg,new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false,depthTest:true,stencilWrite:true,stencilRef:1,stencilFunc:THREE.AlwaysStencilFunc,stencilZPass:THREE.ReplaceStencilOp,stencilFail:THREE.KeepStencilOp,stencilZFail:THREE.KeepStencilOp}));mA.renderOrder=1;
  const mB=new THREE.Mesh(mg,new THREE.ShaderMaterial({vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);gl_Position.z=gl_Position.w*0.9999;}',
   fragmentShader:'void main(){gl_FragColor=vec4(0.16,0.16,0.17,1.0);}',depthFunc:THREE.AlwaysDepth,depthTest:true,depthWrite:true,stencilWrite:true,stencilRef:1,stencilFunc:THREE.EqualStencilFunc,stencilFail:THREE.KeepStencilOp,stencilZFail:THREE.KeepStencilOp,stencilZPass:THREE.KeepStencilOp}));mB.renderOrder=2;
  mA.frustumCulled=mB.frustumCulled=false;scene.add(mA);scene.add(mB);S.masks.push(mA,mB);
  // Kollision (collision.js): wie UBAHN_OPENINGS
  if(typeof UBAHN_OPENINGS!=='undefined'&&!UBAHN_OPENINGS.some(o=>o.id===E.id))UBAHN_OPENINGS.push({id:E.id,cx,cy,l:L,w:W,rot,depth:D,station:true,tail,hbf:true});}

 function buildStadtbahn(ents){
  const B=newBld(),G=new THREE.Group();G.name='hbf-stadtbahn';B.amb=0.55;B.cap=1.35;
  const SETS=[{uT:-42,uB:-32.1,va:13.6,vb:17.0},{uT:42,uB:32.1,va:13.6,vb:17.0},{uT:-42,uB:-32.1,va:-13.6,vb:-17.0},{uT:42,uB:32.1,va:-13.6,vb:-17.0},{uT:-14,uB:-23.9,va:-4.6,vb:-1.2},{uT:14,uB:23.9,va:4.2,vb:0.8}];
  const holes=SETS.map(s=>hole(s.uT,s.uB,s.va,s.vb));
  const u0=SU0,u1=SU1,zP=zP2,zC=zC2,zR=zR2;
  const strip=(a,b,z,col,opt)=>B.q(FS,[u0,a,z],[u1,a,z],[u1,b,z],[u0,b,z],col,[0,0,1],opt);
  for(const p of PLS){strip(p.v0,p.v1,zP,H.granS,{sub:2.0,...TO.gran});
   for(const ve of p.edges){const s=ve===p.v0?1:-1,at=(d)=>ve+s*d,band=(a,b,z,col,opt)=>strip(Math.min(at(a),at(b)),Math.max(at(a),at(b)),z,col,opt);
    band(0,0.32,zP+0.006,lin(0xd6d2c8),{sub:2.4,tex:M.kunst,uv:[2.4,2.4]});                                     // heller Bordstein
    band(0.5,0.8,zP+0.007,lin(0x8c8b88),{sub:2.4,tex:M.rill,uv:[0.3,0.3,0,at(0.5)]});                           // grauer Leitstreifen mit Rillen
    if(p.id==='M')band(0.95,1.11,zP+0.006,lin(0x74302a),{sub:2.4,tex:M.dots,uv:[0.6,0.6]});                                   // dunkelrotes Band
    if(p.id==='M')for(let u=u0+9;u<u1;u+=22)B.q(FS,[u,at(0.32),zP+0.009],[u+1.5,at(0.32),zP+0.009],[u+1.5,at(1.7),zP+0.009],[u,at(1.7),zP+0.009],lin(0x8a332c),[0,0,1],{sub:1.4,tex:M.dots,uv:[0.45,0.45]});  // Noppenfeld
    B.q(FS,[u0,ve,zR-0.25],[u1,ve,zR-0.25],[u1,ve,zP-0.12],[u0,ve,zP-0.12],mul(C.concD,0.7),[0,-s,0],{sub:3,...TO.gran});
    B.box(FS,u0,u1,Math.min(ve-s*0.06,ve),Math.max(ve-s*0.06,ve),zP-0.12,zP,lin(0xaaa69c),{sub:3,skip:'t'});
    // durchgehende Lichtlinie entlang der Bahnsteigkante
    const lv=at(0.35);B.box(FS,u0+0.5,u1-0.5,lv-0.11,lv+0.11,zC-0.62,zC-0.55,H.lamp,{em:1,sub:0});B.box(FS,u0+0.5,u1-0.5,lv-0.3,lv+0.3,zC-0.55,zC-0.02,H.black,{sub:0,skip:'t'});
    B.lineLight(FS,u0+0.5,u1-0.5,lv+s*0.3,zC-0.8,0.62,2.4);
    for(let u=u0+1.5;u<u1-1;u+=3)glow(B,FS,u,at(1.6),zP,3.4,0.8,'u');}
   B.zone(FS,u0,u1,p.v0,p.v1,zP,{c:zC-0.55});}
  // Schotterbett + Gleise
  for(const [a,b] of SPANS){strip(a,b,zR-0.25,H.bed,{sub:4,...TO.bed});B.zone(FS,u0,u1,a,b,zR,{c:zC-0.55});}
  for(const t of TRK)track(B,FS,t.v,u0,u1,zR);
  for(const t of TRK){for(let u=u0+3;u<u1;u+=6)B.light(FS,u,t.v,zC-1.0,0.45);for(let u=u0+3;u<u1;u+=12)B.box(FS,u-0.02,u+0.02,t.v-0.02,t.v+0.02,zR+4.58,zC,C.wire,{sub:0,skip:'tb'});}
  // Außenwände: orange-rote Paneele mit weißgrauen Pfeilern, weißes Namensband
  for(const [vw,ns] of [[-SW,1],[SW,-1]]){
   wallRun(B,FS,'v',vw,ns,u0,u1,zP,zP+3.0,[],H.orangeS,TO.panel);
   wallRun(B,FS,'v',vw,ns,u0,u1,zP+3.0,zC,[],H.ceilK,{tex:M.panel,uv:[2.4,1.8]});
   const P=(a,b)=>[Math.min(vw+ns*a,vw+ns*b),Math.max(vw+ns*a,vw+ns*b)];
   for(let u=u0+4;u<u1-2;u+=9){const [a,b]=P(0,0.28);B.box(FS,u-0.7,u+0.7,a,b,zP,zP+3.0,H.white,{sub:1.2,skip:'b',...TO.panel});B.box(FS,u-0.01,u+0.01,a-0.005,b+0.005,zP+0.1,zP+3.0,C.joint,{sub:0,skip:'tb'});}
   for(let u=u0+8.5;u<u1-3;u+=18){B.sign(FS,u,vw+ns*0.04,zP+2.72,0,ns,5.6,0.46,'nHbf',false);
    B.sign(FS,u,vw+ns*0.05,zP+1.5,0,ns,1.3,1.5,(Math.round(u/18)&1)?'ad1':'ad2');
    const uu=u+9;if(uu<u1-3&&PLS.some(p=>vw+ns*0.6>p.v0&&vw+ns*0.6<p.v1)){bench(B,FS,uu+1.8,vw+ns*0.55,zP,-ns);B.ob(FS,uu+0.8,uu+2.8,...P(0,0.9),zP-0.5,zP+0.5);}}
   for(let u=u0+4;u<u1;u+=5)B.light(FS,u,vw+ns*1.1,zP+3.0,0.55);
   B.box(FS,u0,u1,...P(0.0,0.06),zP,zP+0.14,H.black,{sub:0,skip:'bwe'});}
  // Decke: dunkle graubraune Platten mit Fugen, Balken
  for(const r of rectMinus([u0,u1,-SW,SW],holes))B.q(FS,[r[0],r[2],zC],[r[1],r[2],zC],[r[1],r[3],zC],[r[0],r[3],zC],H.ceilB,[0,0,-1],{cam:1,tex:M.panel,uv:[2.4,1.8]});
  for(let u=u0+5;u<u1;u+=10){if(holes.some(h=>u>h[0]-0.4&&u<h[1]+0.4))continue;B.box(FS,u-0.2,u+0.2,-SW,SW,zC-0.3,zC,mul(H.ceilB,0.35),{skip:'twe',sub:3});}
  // Stirnwände + Tunnelstümpfe
  for(const [u,sg] of [[u0,1],[u1,-1]]){
   for(const p of PLS){B.q(FS,[u,p.v0,zP],[u,p.v1,zP],[u,p.v1,zC],[u,p.v0,zC],H.orangeS,[sg,0,0],{cam:1,...TO.panel});
    B.box(FS,Math.min(u,u+sg*0.15),Math.max(u,u+sg*0.15),p.v0,p.v1,zP,zP+1.0,C.steel,{sub:0,skip:'tbs'});B.ob(FS,Math.min(u,u+sg*0.8),Math.max(u,u+sg*0.8),p.v0,p.v1,zP-0.5,zP+2);}
   for(const [a,b] of SPANS){B.q(FS,[u,a,zR+5.2],[u,b,zR+5.2],[u,b,zC],[u,a,zC],H.tunnel,[sg,0,0],{cam:1});
    stub(B,FS,u,-sg,a,b,zR,22,TRK.map(t=>t.v).filter(t=>t>a&&t<b),H.tunnel);B.zone(FS,Math.min(u,u-sg*2),Math.max(u,u-sg*2),a,b,zR,{c:zR+5.2});}}
  SETS.forEach(s=>stairSet(B,FS,s.uT,s.uB,s.va,s.vb,zA,zP2));
  // Stützen: Mittelbahnsteig orange/rund, zwischen den Gleisen weißgrau mit blauem Streifen
  for(let u=-55;u<=55;u+=10){if((u>-27&&u<-11)||(u>11&&u<27))continue;rcol(B,FS,u,-0.35,zP,zC,0.62,0.55,0.18,H.orange,TO.mosaik);}
  for(let u=-55;u<=55;u+=10){B.box(FS,u-0.55,u+0.55,8.55,9.25,zR-0.25,zC,H.white,{skip:'tb',sub:1.5,...TO.panel});B.box(FS,u-0.13,u+0.13,8.53,9.27,zR-0.25,zC,lin(0x1c3f9a),{skip:'tb',sub:1.5});B.light(FS,u,7.6,zC-1.4,0.5);B.light(FS,u,10.2,zC-1.4,0.5);}
  // Gleisschilder (Gleis 1–4) + Zieltafeln + hängende Namensschilder
  const ds=[['gl1','dfiT1',12.95,1],['gl2','dfiT2',4.85,-1],['gl3','dfiT3',-5.55,1],['gl4','dfiT4',-12.25,-1]];
  for(const [g,d,ve,s] of ds){const v=ve+s*1.7;for(const u of [-42,-4,38]){sign2(B,FS,u,v,zC-1.0,1,0,1.2,0.3,g);B.box(FS,u-0.02,u+0.02,v-0.02,v+0.02,zC-0.85,zC,C.steel,{sub:0,skip:'tb'});}
   for(const u of [-18,18]){const z=zC-1.45;B.box(FS,u-0.1,u+0.1,v-1.2,v+1.2,z-0.46,z+0.46,C.dark);B.sign(FS,u-0.11,v,z,-1,0,2.3,0.86,d,false);B.sign(FS,u+0.11,v,z,1,0,2.3,0.86,d,false);
    B.box(FS,u-0.02,u+0.02,v-0.02,v+0.02,z+0.46,zC,C.steel,{sub:0,skip:'tb'});}}
  // Aufzüge (−2)
  const lifts=mkLifts();for(const L of lifts)for(const st of L.stops)if(st.lvl===-2)liftCab(B,FS,st.u,st.v,zP,st.fd,zC);
  B.finish(G);addGlows(B,G,0.2);scene.add(G);
  return {name:'Hbf Stadtbahn',B,G,F:FS,c:FS.W(0,0),r:75,lv:{zP:zP2,zR:zR2,zC:zC2},vis:(inside,d,z)=>inside&&d<135&&z<zA+1};}

 // S-Bahn-Tiefbahnhof-Set (docs/hbf-foto-referans.md §6/6b): andere Stationen = anderer Stil
 //  panel: Wandfarbe · stripes: Streifen darunter (von unten) · ceiling: 'lamel' | 'offen' (Kanäle offen, weiße Kacheln) · column: 'kern' (eckig, anthrazit) | 'rund' (Ø 1,2 m, runde Bank)
 const SBAHN_STYLE={hbf:{panel:H.red,stripes:[lin(0xe8761c),lin(0x2f8f45)],ceiling:'lamel',column:'kern'}};
 function buildSbahn(st){st=st||SBAHN_STYLE.hbf;
  const B=newBld(),G=new THREE.Group();G.name='hbf-sbahn';B.amb=0.64;B.cap=1.08;
  // Rolltreppen −1 → −3 (FB: von u_B = −5 nach −26.3, Richtung −u_B), zwei Sets nebeneinander auf dem Mittelbahnsteig
  const run=Math.round((zA-zP3)/RISE)*TREAD,uT=-5,uB=-5-run;
  const SETS=[{va:-4.8,vb:-1.4},{va:4.8,vb:1.4}];
  const holes=[[uB-0.3,uT+0.3,-5.3,5.3]];
  const u0=BU0,u1=BU1,zP=zP3,zC=zC3,zR=zR3,PW=5.4,dk=H.tunnel;
  const strip=(a,b,z,col,opt)=>B.q(FB,[u0,a,z],[u1,a,z],[u1,b,z],[u0,b,z],col,[0,0,1],opt);
  strip(-PW,PW,zP,H.kunst,{sub:2.0,...TO.kunst});
  for(const s of [-1,1]){const ve=s*PW,at=(d)=>ve-s*d,band=(a,b,z,col,opt)=>strip(Math.min(at(a),at(b)),Math.max(at(a),at(b)),z,col,opt);
   band(0,0.16,zP+0.006,lin(0xe6e3da),{sub:2.4});
   band(0.16,0.74,zP+0.007,[0.92,0.92,0.9],{sub:2.4,tex:M.hatch,uv:[0.9,0.58,0,Math.min(at(0.16),at(0.74))]});        // schwarz-weiße Schraffur
   band(0.94,1.24,zP+0.008,lin(0x5a5a5c),{sub:2.4,tex:M.rill,uv:[0.3,0.3,0,Math.min(at(0.94),at(1.24))]});            // dunkler Leitstreifen
   B.q(FB,[u0,ve,zR-0.25],[u1,ve,zR-0.25],[u1,ve,zP],[u0,ve,zP],mul(C.concD,0.5),[0,s,0],{sub:3});
   // durchgehende weiße Lichtlinie über der Kante
   B.box(FB,u0+0.3,u1-0.3,ve-0.13,ve+0.13,zC-0.62,zC-0.56,H.lampC,{em:1,sub:0});B.box(FB,u0+0.3,u1-0.3,ve-0.2,ve+0.2,zC-0.56,zC-0.02,dk,{sub:0,skip:'t'});
   B.lineLight(FB,u0+0.3,u1-0.3,ve-s*0.4,zC-0.85,0.55,2.4);
   for(let u=u0+1.5;u<u1-1;u+=3)glow(B,FB,u,at(1.7),zP,3.4,0.7,'u');}
  // Querstreifen Leitsystem
  for(let u=u0+12;u<u1-8;u+=24){if(u>uB-3&&u<uT+3)continue;B.q(FB,[u,-4.2,zP+0.009],[u+0.3,-4.2,zP+0.009],[u+0.3,4.2,zP+0.009],[u,4.2,zP+0.009],lin(0x5a5a5c),[0,0,1],{sub:2,tex:M.dots,uv:[0.3,0.3]});}
  B.zone(FB,u0,u1,-PW,PW,zP,{c:zC-0.55});
  for(const [a,b] of [[-BW,-PW],[PW,BW]]){strip(a,b,zR-0.25,H.bed,{sub:4,...TO.bed});B.zone(FB,u0,u1,a,b,zR,{c:zC-0.55});}
  for(const t of STRK){track(B,FB,t.v,u0,u1,zR);for(let u=u0+3;u<u1;u+=12)B.box(FB,u-0.02,u+0.02,t.v-0.02,t.v+0.02,zR+4.58,zC,C.wire,{sub:0,skip:'tb'});}
  // Gleiswände: schwarz – Streifen orange/grün – rote Metallpaneele – schwarz
  for(const [vw,ns] of [[-BW,1],[BW,-1]]){const face=(z0,z1,col,off,opt)=>B.q(FB,[u0,vw+ns*off,z0],[u1,vw+ns*off,z0],[u1,vw+ns*off,z1],[u0,vw+ns*off,z1],col,[0,ns,0],{cam:1,sub:2.4,...opt});
   face(zR-0.25,zP+0.08,dk,0);face(zP+0.08,zP+0.5,dk,0);
   st.stripes.forEach((c,i)=>face(zP+0.08+i*0.14,zP+0.22+i*0.14,c,0.02,{em:1}));
   face(zP+0.5,zP+3.2,st.panel,0.03,{em:1,tex:M.flat,uv:[2.4,2.7,0,zP+0.5]});face(zP+3.2,zC,dk,0);
   for(let u=u0+14;u<u1-8;u+=30){B.sign(FB,u,vw+ns*0.08,zP+2.1,0,ns,4.8,0.6,'tHbf',false);
    B.sign(FB,u+13,vw+ns*0.08,zP+1.9,0,ns,2.3,1.6,'lit');}}
  // Decke: über den Gleisen schwarz, über dem Bahnsteig helle Lamellen
  for(const r of rectMinus([u0,u1,-BW,BW],holes))B.q(FB,[r[0],r[2],zC],[r[1],r[2],zC],[r[1],r[3],zC],[r[0],r[3],zC],dk,[0,0,-1],{cam:1,sub:4,tex:M.panel,uv:[2.4,1.8]});
  // Stirnwände + Tunnelstümpfe
  for(const [u,sg] of [[u0,1],[u1,-1]]){
   B.q(FB,[u,-PW,zP],[u,PW,zP],[u,PW,zC],[u,-PW,zC],H.anth,[sg,0,0],{cam:1,...TO.panel});
   B.box(FB,Math.min(u,u+sg*0.15),Math.max(u,u+sg*0.15),-PW,PW,zP,zP+1.0,C.steel,{sub:0,skip:'tbs'});B.ob(FB,Math.min(u,u+sg*0.8),Math.max(u,u+sg*0.8),-PW,PW,zP-0.5,zP+2);
   for(const [a,b] of [[-BW,-PW],[PW,BW]]){B.q(FB,[u,a,zR+5.2],[u,b,zR+5.2],[u,b,zC],[u,a,zC],H.black,[sg,0,0],{cam:1});
    stub(B,FB,u,-sg,a,b,zR,22,[-7.1,7.1].filter(t=>t>a&&t<b),mul(C.conc,0.12));B.zone(FB,Math.min(u,u-sg*2),Math.max(u,u-sg*2),a,b,zR,{c:zR+5.2});}}
  SETS.forEach(s=>stairSet(B,FB,uT,uB,s.va,s.vb,zA,zP3));
  // Schachtwände: Seiten rote Paneele (grünes S), Stirn anthrazit
  B.q(FB,[uB-0.3,-5.3,zC],[uB-0.3,5.3,zC],[uB-0.3,5.3,zA],[uB-0.3,-5.3,zA],H.anth,[1,0,0],{cam:1,...TO.panel});
  for(const [v,n] of [[-5.3,1],[5.3,-1]]){B.q(FB,[uB-0.3,v,zC],[uT+0.3,v,zC],[uT+0.3,v,zA],[uB-0.3,v,zA],st.panel,[0,n,0],{cam:1,sub:1.6,...TO.panel});
   for(const [u,z] of [[uT-2.2,zA-1.3],[uB+8,zC+1.3]])B.sign(FB,u,v+n*0.04,z,0,n,1.5,1.5,'sLogo',false);
   for(let u=uB+1;u<uT;u+=3.5)B.light(FB,u,v+n*1.2,zA-1.2,0.55);}
  // Mittelbahnsteig: anthrazitfarbene glänzende Kerne mit Holzbänken (statt Stützen)
  const CORES=[-94,-76,-60,8,28,48,68,90],round=st.column==='rund';
  for(const u of CORES){const hu=round?0.6:2.3,hv=round?0.6:0.75;rcol(B,FB,u,0,zP,zC,hu,hv,round?0.6:0.08,H.anth,TO.panel);
   if(round){rcol(B,FB,u,0,zP+0.42,zP+0.5,1.0,1.0,1.0,H.wood);continue;}
   for(const s of [-1,1]){B.box(FB,u-1.8,u+1.8,Math.min(s*hv,s*(hv+0.42)),Math.max(s*hv,s*(hv+0.42)),zP+0.42,zP+0.5,H.wood,{sub:1.2});
    for(const du of [-1.6,0,1.6])B.box(FB,u+du-0.03,u+du+0.03,Math.min(s*hv,s*(hv+0.36)),Math.max(s*hv,s*(hv+0.36)),zP+0.34,zP+0.42,C.steel,{sub:0});
    B.sign(FB,u,s*(hv+0.03),zP+1.75,0,s,2.5,0.75,s>0?'l101':'l102',false);B.ob(FB,u-1.85,u+1.85,Math.min(s*hv,s*(hv+0.45)),Math.max(s*hv,s*(hv+0.45)),zP-0.5,zP+0.6);}
   const bu=u+4.4;B.box(FB,bu-0.2,bu+0.2,-0.2,0.2,zP,zP+0.9,C.bin);B.ob(FB,bu-0.25,bu+0.25,-0.25,0.25,zP-0.5,zP+0.5);}
  // hängende Tafeln: 101/102 (Blau), Zielanzeiger
  const lp=[],lu=[];   // LCD-Quads (ein Draw-Call)
  const lcd=(u,v,z,n,g)=>{const W=1.3,H=0.65,vt=g===101?[0.5,1]:[0,0.5],V=[[v-n*W,z-H,0,vt[0]],[v+n*W,z-H,1,vt[0]],[v+n*W,z+H,1,vt[1]],[v-n*W,z+H,0,vt[1]]];
   for(const k of [0,1,2,0,2,3]){const w=FB.W(u+n*0.11,V[k][0]);lp.push(w[0],V[k][1],-w[1]);lu.push(V[k][2],V[k][3]);}};
  for(const [num,g,s] of [['n101',101,1],['n102',102,-1]]){const v=s*2.75;
   for(const u of [-84,-42,-21,20,57]){const z=zC-1.45;
    for(const n of [-1,1]){lcd(u,v,z,n,g);B.sign(FB,u+n*0.11,v+s*1.75,z+0.3,n,0,0.7,0.52,num,false);}
    B.box(FB,u-0.1,u+0.1,v-1.38,v+1.38,z-0.72,z+0.72,C.dark);B.box(FB,u-0.08,u+0.08,v+s*1.38,v+s*2.14,z,z+0.6,C.dark,{sub:0});
    for(const d of [-1,1])B.box(FB,u-0.02,u+0.02,v+d-0.02,v+d+0.02,z+0.72,zC,C.steel,{sub:0,skip:'tb'});}}
  {const ge=new THREE.BufferGeometry();ge.setAttribute('position',new THREE.Float32BufferAttribute(lp,3));ge.setAttribute('uv',new THREE.Float32BufferAttribute(lu,2));ge.computeBoundingSphere();
   lcdMat.side=THREE.DoubleSide;const m=new THREE.Mesh(ge,lcdMat);m.renderOrder=3;G.add(m);B.tris+=lp.length/9;}
  const lifts=mkLifts();for(const L of lifts)for(const st of L.stops)if(st.lvl===-3)liftCab(B,FB,st.u,st.v,zP3,st.fd,zC3);
  // Decke über dem Bahnsteig: Lamellen (quer) oder offene Kanäle
  const CR=[[u0,uB-0.3,-5.2,5.2],[uT+0.3,u1,-5.2,5.2]];
  for(let u=u0+7;u<u1-4;u+=11){if(u>uB-2&&u<uT+2)continue;for(const v of [-2.6,2.6]){B.box(FB,u-0.9,u+0.9,v-0.09,v+0.09,zC-0.37,zC-0.33,H.lampC,{em:1,sub:0});B.light(FB,u,v,zC-0.8,0.42);}}
  if(st.ceiling==='lamel')lamellen(B,G,FB,{z:zC-0.34,pitch:0.22,axis:'v',col:H.lamS,h:0.14,th:0.09,seg:5,rects:CR});
  else for(const [a,b] of CR){B.q(FB,[a,-5.2,zC-0.05],[b,-5.2,zC-0.05],[b,5.2,zC-0.05],[a,5.2,zC-0.05],H.white,[0,0,-1],{sub:3,tex:M.kunst,uv:[2.4,2.4]});
   for(const v of [-1.6,1.2])B.box(FB,a,b,v-0.35,v+0.35,zC-0.5,zC-0.1,C.steel,{sub:4,skip:'t'});}
  B.finish(G);addGlows(B,G,0.12);scene.add(G);
  return {name:'Hbf S-Bahn tief',B,G,F:FB,c:FB.W(0,0),r:128,lv:{zP:zP3,zR:zR3,zC:zC3},vis:(inside,d,z)=>inside&&d<175&&z<zA+1};}

 function applyTransit(){readTransit();
  for(const g of [101,102]){const rows=SZIEL[g];DF['dfi'+g]=rows.slice(0,5);
   const redraw=(k,fn)=>{const r=AT2[k],X=Math.round(r[0]*1024-0.5),Y=Math.round((1-r[3])*1024-0.5),w=Math.round((r[2]-r[0])*1024+1),h=Math.round((r[3]-r[1])*1024+1);reg(k,X,Y,w,h,fn);};
   redraw('dfi'+g,dfi(rows.slice(0,5),true));
   redraw('l'+g,(x,w,h)=>{x.fillStyle='#101c52';x.fillRect(0,0,w,h);rows.slice(0,6).forEach((r,i)=>{const px=8+(i%2)*158,py=6+Math.floor(i/2)*30;badge(x,r[0],px,py,34,20);txt(x,r[1],px+40,py+11,13,'#fff','left',112,false);});txt(x,g+(g===101?' →':' ←'),w-10,h-18,28,'#fff','right');});}
  drawLcd();atlas2.needsUpdate=true;lcdTex.needsUpdate=true;}

 function build(){if(S.ready||S.building)return;S.building=true;const t0=performance.now();
  applyTransit();
  const ents=entranceList().map(place);S.entrances=ents;
  const P1=buildPassage(ents);S.lifts=P1.lifts;S.stations.passage=P1.st;
  S.stations.stadtbahn=buildStadtbahn(ents);S.stations.sbahn=buildSbahn();
  for(const k in S.stations)UBAHN_STATION.register(S.stations[k]);
  if(typeof HBF_HALLE!=='undefined'){try{HBF_HALLE.build({K,zA,newBld});}catch(e){console.error('Hbf Schalterhalle',e);}}
  S.ready=true;S.building=false;S.buildMs=Math.round(performance.now()-t0);
  S.tris=Object.values(S.stations).map(s=>s.name+' '+Math.round(s.B.tris/1000)+'k');
  console.info('Hbf Untergrund: '+S.tris.join(', ')+' · '+S.buildMs+' ms · '+ents.length+' Zugänge');}

 /* ---------- Aufzüge (F-Taste) + Auslöser ---------- */
 let nearLift=null,toastedFor=null;
 function liftState(){if(!S.ready||typeof P==='undefined'||typeof hero==='undefined')return null;
  for(const L of S.lifts)for(let i=0;i<L.stops.length;i++){const s=L.stops[i],w=s.F.W(s.u,s.v);if(Math.hypot(P.x-w[0],P.y-w[1])<1.0&&Math.abs(hero.position.y-s.z)<1.2)return {L,i,s};}
  return null;}
 addEventListener('keydown',e=>{if(e.code!=='KeyF'||e.repeat)return;const st=liftState();if(!st)return;const n=st.L.stops[(st.i+1)%st.L.stops.length],w=n.F.W(n.u,n.v);
  P.x=w[0];P.y=w[1];hero.position.set(P.x,n.z,-P.y);if(typeof toast==='function')toast('Aufzug','Ebene '+n.lvl+(n.lvl===-1?' · Klett-Passage':n.lvl===-2?' · Stadtbahn':' · S-Bahn'));});
 const prev=scene.onBeforeRender;let fc=0;
 scene.onBeforeRender=function(r,s,cam){if(prev)prev.apply(this,arguments);if(cam!==camera||typeof P==='undefined')return;
  if(!S.ready&&!S.building){if((fc++%20)===0){const ch=(typeof EXT_WORLD!=='undefined'&&EXT_WORLD.chunks)?EXT_WORLD.chunks.get('3_2'):null;
    if(ch&&ch.h&&Math.hypot(P.x-0,P.y-600)<420&&TEL.izin('Hbf yeraltı',270,0,600))build();}return;}
  if(!S.ready)return;
  const ls=liftState();nearLift=ls;const key=ls?ls.L.id+ls.i:null;if(key!==toastedFor){toastedFor=key;if(ls&&typeof toast==='function')toast(ls.L.name,typeof TOUCH!=='undefined'&&TOUCH.on?'Kat değiştirmek için düğmeye dokun':'F tuşu: sonraki kat');}
  // Schachtnähe: Figur nach der Maske zeichnen (Stencil-Loch), sonst verschwindet sie unter dem Gelände
  if(typeof heroChar!=='undefined'&&heroChar.mesh){let inShaft=false;for(const e of S.entrances){const dx=P.x-e.cx,dy=P.y-e.cy;if(dx*dx+dy*dy>150)continue;const cr=Math.cos(e.rot),sr=Math.sin(e.rot),u=dx*cr+dy*sr,v=-dx*sr+dy*cr;if(Math.abs(v)<e.w/2+0.4&&u>-e.l/2-0.4&&u<e.l/2+e.tail+0.4){inShaft=true;break;}}
   const ro=inShaft?4:0;if(heroChar.mesh.renderOrder!==ro){heroChar.mesh.renderOrder=ro;heroChar.mesh.traverse&&heroChar.mesh.traverse(o=>{o.renderOrder=ro;});}}};

 S.floorH=UBAHN_STATION.floorH;S.blocked=UBAHN_STATION.blocked;S.isInside=UBAHN_STATION.isInside;
 S.levels={zA,zAC,zP2,zR2,zC2,zP3,zR3,zC3,HREF};S.frames={FS,FB};
 S.get=()=>nearLift;S.build=build;
 console.info('Hbf Untergrund hazır (kuruluş, oyuncu yaklaşınca) · dokular '+Math.round(performance.now()-_t0)+' ms');
 return S;})();
