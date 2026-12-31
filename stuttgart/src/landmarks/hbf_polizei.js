/* Hbf (oben): iki giriş arası (Südsteg ↔ Schlossgartensteg köşesi) ve Gleis 16 yanındaki Bundespolizei revieri. hbf_halle.js'ten SONRA yüklenir.
   KAYNAK:
   - Bundespolizeirevier, Gleis 16 yanında geçici 3 katlı modül bina, 72 modül, perona iki konteyner köprü, Mayıs 2026'da taşındı:
     Zeppelin Rental referans broşürü (2026), Stuttgarter Zeitung 11.05.2026, DB basın açıklaması.
   - Binanın yeri, boyu ve köprüler: DOP20 2026 hava fotoğrafı (u 48,4…60,4 · w −210…−242; köprüler w ≈ −214 ve −241).
   - Köşedeki ATM sütunu, kırmızı pano ve "Eingang an Gleis 16" sergi yazısı: Eren'in videoları (Schlossgartensteg ağzı 4:18–4:23; Südsteg Vorraum).
   ANNAHME: pano ve afişlerin ölçüsü ve üstündeki yazıların dizilişi, yön levhaları, kat yüksekliği, pencere düzeni, köprünün kesiti, çit. Logo ve arma yok. */
(function(){
'use strict';
const hex=h=>[(h>>16&255)/255,(h>>8&255)/255,(h&255)/255];
const W=(u,w,z)=>{const p=hbfToWorld(u,w);return [p[0],z,-p[1]];};
const REG={};
function atlas(g){
 const reg=(k,x,y,w,h,fn)=>{g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.translate(x,y);fn(w,h);g.restore();REG[k]=[(x+1)/1024,1-(y+h-1)/1024,(x+w-1)/1024,1-(y+1)/1024];};
 const T=(t,x,y,s,c,a,m,w)=>{g.fillStyle=c||'#fff';g.font=(w||600)+' '+s+'px HbfText, Arial';g.textAlign=a||'left';g.textBaseline='alphabetic';g.fillText(t,x,y,m);};
 // bina levhası
 reg('polizei',0,0,1024,160,(w,h)=>{g.fillStyle='#12306e';g.fillRect(0,0,w,h);T('BUNDESPOLIZEI',w/2,92,82,'#fff','center',w-60);T('Revier Stuttgart Hauptbahnhof · 24 Stunden',w/2,136,32,'#cfd8f2','center',w-60,500);});
 // kırmızı bilgi panosu (2,5 × 2 m)
 reg('service',0,162,512,410,(w,h)=>{g.fillStyle='#c33a2c';g.fillRect(0,0,w,h);T('Service',28,66,52);g.fillStyle='#fff';g.fillRect(28,86,w-56,4);
  const zeile=(y,a,b)=>{T(a,28,y,34,'#fff','left',w-56);T(b,28,y+32,22,'#ffd9d2','left',w-56,500);};
  zeile(142,'← Bundespolizei','Gleis 16 · rund um die Uhr');zeile(230,'← InfoTurm Stuttgart','Ausstellung · Eingang an Gleis 16');zeile(318,'Geldautomat','Cash machine  ←');});
 // S21 sergi afişi (2 × 2 m)
 reg('expo',514,162,510,510,(w,h)=>{g.fillStyle='#e9e8e8';g.fillRect(0,0,w,h);const k='#1d1c20';T('AUSSTELLUNG',34,100,64,k,'left',w-68);T('RUND UM',34,170,64,k);T('STUTTGART 21',34,240,64,k,'left',w-68);
  g.strokeStyle=k;g.lineWidth=12;g.beginPath();g.moveTo(34,340);g.lineTo(150,340);g.lineTo(230,285);g.lineTo(470,285);g.stroke();for(const [x,y] of [[60,340],[190,312],[300,285],[420,285]]){g.fillStyle=k;g.fillRect(x-14,y-10,28,20);}
  T('InfoTurm Stuttgart',34,410,40,k,'left',w-68);T('Eingang an Gleis 16  ←',34,462,34,'#9c2a22','left',w-68);});
 reg('atm',0,574,256,96,(w,h)=>{g.fillStyle='#f2c230';g.fillRect(0,0,w,h);g.fillStyle='#1f3f8f';g.fillRect(10,10,150,h-20);T('ATM',85,68,54,'#fff','center');T('€',208,70,60,'#1f3f8f','center');});
 reg('schirm',258,574,160,200,(w,h)=>{g.fillStyle='#8c9196';g.fillRect(0,0,w,h);g.fillStyle='#14305f';g.fillRect(18,16,124,86);T('Geldautomat',80,52,17,'#fff','center',116);T('Bitte Karte einführen',80,80,11,'#cfd8f2','center',116,500);
  g.fillStyle='#22252a';g.fillRect(38,118,84,56);g.fillStyle='#b9bec3';for(let i=0;i<12;i++)g.fillRect(46+(i%3)*24,124+(i/3|0)*12,18,8);g.fillRect(30,184,100,6);});
 // perondan yön (1,8 × 0,45 m)
 reg('yon',0,776,512,128,(w,h)=>{g.fillStyle='#16194a';g.fillRect(0,0,w,h);T('←  Bundespolizei',24,60,44,'#fff','left',w-48);T('Revier an Gleis 16 · InfoTurm',24,106,28,'#c6cbea','left',w-48,500);});
 reg('tuer',514,776,384,128,(w,h)=>{g.fillStyle='#12306e';g.fillRect(0,0,w,h);T('Bundespolizei',w/2,62,46,'#fff','center',w-30);T('Zugang · 24 h',w/2,104,28,'#cfd8f2','center',w-30,500);});
}
function bauen(){
 const cv=document.createElement('canvas');cv.width=cv.height=1024;atlas(cv.getContext('2d'));const tx=new THREE.CanvasTexture(cv);tx.encoding=THREE.sRGBEncoding;tx.anisotropy=8;
 const PT=HBF.platforms[0].z,HZ=PT+.02;
 const S={p:[],t:[]},B={p:[],n:[],c:[]};
 const quad=(a,b,c,d,col)=>{const x=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],y=[d[0]-a[0],d[1]-a[1],d[2]-a[2]],n=[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]],l=Math.hypot(...n)||1,V=[a,b,c,d];for(const i of [0,1,2,0,2,3]){B.p.push(...V[i]);B.n.push(n[0]/l,n[1]/l,n[2]/l);B.c.push(...col);}};
 // dış yüzler dışa bakan kutu
 const box=(u0,u1,w0,w1,z0,z1,c)=>{const q=(a,b,d,e)=>quad(W(...a),W(...e),W(...d),W(...b),c);
  q([u0,w0,z0],[u1,w0,z0],[u1,w0,z1],[u0,w0,z1]);q([u1,w1,z0],[u0,w1,z0],[u0,w1,z1],[u1,w1,z1]);q([u0,w1,z0],[u0,w0,z0],[u0,w0,z1],[u0,w1,z1]);
  q([u1,w0,z0],[u1,w1,z0],[u1,w1,z1],[u1,w0,z1]);q([u0,w0,z1],[u1,w0,z1],[u1,w1,z1],[u0,w1,z1]);q([u0,w1,z0],[u1,w1,z0],[u1,w0,z0],[u0,w0,z0]);};
 // yüz: a→b izleyicinin solundan sağına [u,w]; z alt kot, h yükseklik
 const bild=(k,a,b,z,h)=>{const r=REG[k],V=[W(a[0],a[1],z),W(b[0],b[1],z),W(b[0],b[1],z+h),W(a[0],a[1],z+h)],U=[[r[0],r[1]],[r[2],r[1]],[r[2],r[3]],[r[0],r[3]]];for(const i of [0,1,2,0,2,3]){S.p.push(...V[i]);S.t.push(...U[i]);}};
 const O=(u0,u1,w0,w1)=>HBF_GLEISE.obstacles.push([u0,u1,w0,w1]);
 const koyu=hex(0x2c3035),celik=hex(0x8d9196),beyaz=hex(0xdcdedc),dikis=hex(0xaeb1b0),cam=hex(0x2a3844),cerceve=hex(0x6b7076);
 /* ---- köşe: Südsteg'in dış yan duvarı (−w'ye bakar) ---- */
 const dis=u=>-173.2-(u-39)*.0508-4.8;   // duvarın hemen önü
 const pano=(k,u0,u1,z,h)=>{box(u0-.06,u1+.06,dis(u1)-.02,dis(u0)+.04,HZ+z-.06,HZ+z+h+.06,koyu);bild(k,[u1,dis(u1)-.035],[u0,dis(u1)-.035],HZ+z,h);};
 pano('service',39.75,42.25,.6,2);pano('expo',42.6,44.6,.6,2);
 {const u0=44.95,u1=45.75,wa=dis(u1)-.55,wb=dis(u0)+.04;box(u0,u1,wa,wb,HZ,HZ+2.05,hex(0x54575d));box(u0-.02,u1+.02,wa-.02,wb,HZ+2.05,HZ+2.47,koyu);
  bild('atm',[u1,wa-.035],[u0,wa-.035],HZ+2.1,.32);bild('schirm',[u1-.08,wa-.012],[u0+.08,wa-.012],HZ+.75,.8);O(u0,u1,wa,wb);}
 // iki ağız arasındaki boşluk (u 46,4): kapalı modül duvar + yön levhası
 box(46.38,46.62,-181.05,-178.3,HZ-1.6,HZ+3.2,beyaz);for(const w of [-180.15,-179.2])box(46.355,46.38,w-.015,w+.015,HZ,HZ+3.2,dikis);box(46.355,46.38,-181.05,-178.3,HZ,HZ+.2,koyu);
 bild('yon',[46.33,-180.6],[46.33,-178.8],HZ+1.9,.45);O(46.3,46.7,-181.05,-178.3);
 /* ---- Bundespolizei modül binası ---- */
 const U0=48.4,U1=60.4,W0=-242,W1=-210;let zg=1e9;for(const u of [U0,54,U1])for(const w of [W0,-226,W1]){const p=hbfToWorld(u,w);zg=Math.min(zg,hAt(p[0],p[1]));}
 const kat=2.9,z0=Math.min(zg-.1,PT-kat),ust=Math.max(PT+kat*2,z0+kat*3);
 box(U0,U1,W0,W1,z0,ust,beyaz);box(U0-.15,U1+.15,W0-.15,W1+.15,ust,ust+.22,hex(0x70757a));box(52,55.5,-230,-224,ust+.22,ust+.9,hex(0x8d9196));
 for(let z=PT-kat*2;z<ust-.5;z+=kat){if(z<z0-.1)continue;
  box(U0-.02,U1+.02,W0-.02,W1+.02,z-.06,z+.06,dikis);
  for(let w=W0+1.5,i=0;w<W1-1;w+=2.66,i++){for(const [a,b] of [[U0-.05,U0],[U1,U1+.05]]){box(a,b,w-.62,w+.62,z+.95,z+2.25,cerceve);box(a-(a<U0?.012:0),b+(a<U0?0:.012),w-.54,w+.54,z+1.03,z+2.17,i%4===1?beyaz:cam);}}
  for(let u=U0+1.6;u<U1-1;u+=2.66)for(const [a,b,s] of [[W0-.05,W0,-1],[W1,W1+.05,1]]){box(u-.62,u+.62,a,b,z+.95,z+2.25,cerceve);box(u-.54,u+.54,a-(s<0?.012:0),b+(s>0?.012:0),z+1.03,z+2.17,cam);}}
 for(let w=W0+2.83;w<W1-1;w+=2.66){box(U0-.025,U0,w-.02,w+.02,z0,ust,dikis);box(U1,U1+.025,w-.02,w+.02,z0,ust,dikis);}
 // levhalar: perona (−u) ve Querbahnsteig tarafına (+w)
 box(U0-.14,U0-.05,-231.2,-220.8,ust-.98,ust+.66,koyu);bild('polizei',[U0-.16,-231],[U0-.16,-221],ust-.9,1.5);
 box(49.4,59.4,W1+.05,W1+.14,ust-.98,ust+.58,koyu);bild('polizei',[59.2,W1+.16],[49.6,W1+.16],ust-.9,1.4);
 // iki konteyner köprü (peron 16 → bina)
 for(const w of [-214,-241]){const a=40.6;box(a,U0,w-1.25,w+1.25,PT-.35,PT+.02,celik);for(const s of [-1,1]){box(a,U0,w+s*1.25-.05,w+s*1.25+.05,PT+.02,PT+1.1,beyaz);for(let u=a+.1;u<U0;u+=1.9)box(u-.05,u+.05,w+s*1.25-.05,w+s*1.25+.05,PT+1.1,PT+2.55,celik);}
  box(a-.2,U0,w-1.45,w+1.45,PT+2.55,PT+2.75,beyaz);for(const u of [42.5,46.5])box(u-.1,u+.1,w-.1,w+.1,z0,PT-.35,celik);
  box(U0-.12,U0-.05,w-.7,w+.7,PT+.02,PT+2.25,cerceve);box(a-.24,a-.2,w-1.1,w+1.1,PT+2.2,PT+2.95,koyu);bild('tuer',[a-.26,w-1.05],[a-.26,w+1.05],PT+2.22,.7);}
 // çit (hava fotoğrafında çevrili otopark): park tarafı
 {const f=(a,b)=>{const L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.round(L/2.5);for(let i=0;i<=n;i++){const u=a[0]+(b[0]-a[0])*i/n,w=a[1]+(b[1]-a[1])*i/n;box(u-.04,u+.04,w-.04,w+.04,z0,z0+2.2,koyu);}for(const z of [.5,1.3,2.1])box(Math.min(a[0],b[0])-.02,Math.max(a[0],b[0])+.02,Math.min(a[1],b[1])-.02,Math.max(a[1],b[1])+.02,z0+z,z0+z+.05,koyu);};
  f([63,-200],[63,-256]);f([47,-256],[63,-256]);}
 const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(B.p,3));G.setAttribute('normal',new THREE.Float32BufferAttribute(B.n,3));G.setAttribute('color',new THREE.Float32BufferAttribute(B.c,3));
 const H=new THREE.BufferGeometry();H.setAttribute('position',new THREE.Float32BufferAttribute(S.p,3));H.setAttribute('uv',new THREE.Float32BufferAttribute(S.t,2));
 const mb=new THREE.MeshLambertMaterial({vertexColors:true}),ms=new THREE.MeshBasicMaterial({map:tx,toneMapped:false,color:0xd2d2d2});
 if(typeof NIGHT!=='undefined'&&NIGHT.patchMat)try{NIGHT.patchMat(mb);}catch(e){}
 const M=[[G,mb,'hbf-polizei'],[H,ms,'hbf-polizei-tabela']].map(([g,m,n])=>{g.computeBoundingSphere();const o=new THREE.Mesh(g,m);o.name=n;o.matrixAutoUpdate=false;scene.add(o);return o;});M[0].castShadow=M[0].receiveShadow=true;
 setInterval(()=>{const [u,w]=hbfToLocal(camera.position.x,-camera.position.z),d=Math.hypot(Math.max(0,39-u,u-62),Math.max(0,-242-w,w+178)),n=(typeof NIGHT!=='undefined'&&NIGHT.U&&NIGHT.U.uNight)?NIGHT.U.uNight.value:0;M[0].visible=d<350;M[1].visible=d<130;ms.color.setScalar(.84-.14*n);},400);
 window.HBF_POLIZEI={tris:(B.p.length+S.p.length)/9,zg,z0,ust};}
const say=setInterval(()=>{if(!window.HBF_SCHILDER||!HBF_GLEISE.ready||!TEL.izin('Hbf polis',330))return;clearInterval(say);try{bauen();}catch(e){console.error('Hbf polizei',e);}},300);
})();
