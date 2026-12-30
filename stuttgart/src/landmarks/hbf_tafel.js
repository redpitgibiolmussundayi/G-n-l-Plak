/* Hbf (oben): büyük kalkış tablosu + dört yüzlü S-Bahn ışıklı kutusu, Querbahnsteig'da "Ausgang" levhasının yanında. hbf_oben_schilder.js'ten SONRA yüklenir.
   KAYNAK: Eren'in videosu (29.12.2026, 23:23, IMG_7793): trenler, güzergâhlar, varışlar ve Gleis'ler oradan okundu. Veri: data/bahn/hbf_abfahrt.json
   Tablo oyun saatini (__settings.time) izler. ANNAHME: videodaki dakikalar her saat tekrarlanır; "a":1 işaretli Gleis'ler zor okundu; tablo ölçüsü 4,6 × 2,1 m. Logo yok. */
(function(){
'use strict';
const COL={bg:'#16194a',band:['#39579a','#2f7480'],tx:'#f4f7e6'};
function malen(g,D,min){
 const W=1024,H=468,T=(t,x,y,s,c,a,m,w)=>{g.fillStyle=c;g.font=(w||600)+' '+s+'px HbfText, Arial';g.textAlign=a||'left';g.textBaseline='alphabetic';g.fillText(t,x,y,m);},z2=n=>String(n).padStart(2,'0');
 g.fillStyle=COL.bg;g.fillRect(0,0,W,H);T('Abfahrt',22,32,24,'#fff');T('Departure · Départ',128,32,15,'#aab2dd','left',200,500);T('Über',330,32,15,'#aab2dd');T('Ziel',690,32,15,'#aab2dd');T('Gleis',906,32,15,'#aab2dd');
 g.fillStyle='#f3f3ee';g.beginPath();g.arc(994,22,18,0,7);g.fill();g.strokeStyle='#17181c';for(const [a,l,w] of [[(min/720)*6.2832,9,4],[(min%60)/60*6.2832,14,2.6]]){g.lineWidth=w;g.beginPath();g.moveTo(994,22);g.lineTo(994+Math.sin(a)*l,22-Math.cos(a)*l);g.stroke();}
 // sonraki 10 kalkış
 const R=[];for(let h=0;h<3&&R.length<10;h++)for(const t of D.zuege){const m=(Math.floor(min/60)+h)*60+t.min;if(m>=min&&R.length<10)R.push([m%1440,t]);}
 R.forEach(([m,t],i)=>{const y=44+i*38;g.fillStyle=COL.band[1];g.fillRect(12,y,W-24,36);const q=g.createLinearGradient(12,0,W-12,0);q.addColorStop(0,COL.band[0]);q.addColorStop(.55,COL.band[1]);q.addColorStop(1,'#4f8a68');g.fillStyle=q;g.fillRect(12,y,W-24,36);
  const Y=y+27;T(z2(m/60|0)+':'+z2(m%60),22,Y,26,COL.tx);T(t.zug,206,Y-2,19,COL.tx,'left',110,500);T(t.ueber,330,Y-3,17,COL.tx,'left',345,500);T(t.ziel,690,Y,24,COL.tx,'left',200);T(t.gleis,934,Y,25,COL.tx,'center');});
 g.fillStyle='rgba(12,14,40,.55)';for(const x of [108,190,322,500,682,790,898,968])g.fillRect(x,44,1.5,380);for(let i=2;i<10;i+=2)g.fillRect(12,42+i*38,W-24,3);
 g.fillStyle='#e9eec0';g.fillRect(12,428,W-24,32);T(D.hinweis,22,451,17,'#6d7048','left',W-48,500);}
function wuerfel(g,X){g.save();g.translate(X,0);const p=(x,y,r)=>{g.save();g.translate(x,y);g.rotate(r);g.strokeStyle='#55585c';g.lineWidth=12;g.beginPath();g.moveTo(0,46);g.lineTo(0,-40);g.moveTo(-26,-14);g.lineTo(0,-44);g.lineTo(26,-14);g.stroke();g.restore();};
 const y=X>0;g.fillStyle=y?'#e6dc4a':'#fbfbf6';g.fillRect(0,0,256,256);g.strokeStyle='#c9cbcc';g.lineWidth=8;g.strokeRect(4,4,248,248);g.fillStyle='#2f7d3a';g.font='600 58px HbfText, Arial';g.textAlign='center';g.fillText('S-Bahn',128,98,220);p(128,176,y?-Math.PI/2:0);g.restore();}
function bauen(D){
 const HZ=HBF.platforms[0].z+.02,grp=new THREE.Group();grp.name='hbf-abfahrtstafel';
 const pos=(u,w,z)=>{const p=hbfToWorld(u,w);return new THREE.Vector3(p[0],z,-p[1]);};
 const o=pos(0,0,0),e=pos(0,-1,0).sub(o),n=pos(1,0,0).sub(o),basis=new THREE.Matrix4().makeBasis(e,new THREE.Vector3(0,1,0),n);   // yerel x = sağa (rayların tarafı), z = izleyiciye (+u)
 const at=(m,u,w,z)=>{m.quaternion.setFromRotationMatrix(basis);m.position.copy(pos(u,w,z));m.updateMatrix();m.matrixAutoUpdate=false;grp.add(m);return m;};
 const tex=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=8;return [c.getContext('2d'),t];};
 const [g,t]=tex(1024,468),B=4.6,Hh=2.1,ZT=HZ+3.35,WT=-184.75,UT=26.9;
 const rahmen=new THREE.MeshLambertMaterial({color:0x15184a}),stahl=new THREE.MeshLambertMaterial({color:0xa9adaf});
 at(new THREE.Mesh(new THREE.BoxGeometry(B+.24,Hh+.24,.42),rahmen),UT,WT,ZT+Hh/2);
 at(new THREE.Mesh(new THREE.PlaneGeometry(B,Hh),new THREE.MeshBasicMaterial({map:t,toneMapped:false})),UT+.22,WT,ZT+Hh/2);
 for(const d of [-1.7,1.7])at(new THREE.Mesh(new THREE.BoxGeometry(.09,.9,.09),stahl),UT,WT+d,ZT+Hh+.55);
 const [g2,t2]=tex(512,256);wuerfel(g2,0);wuerfel(g2,256);
 const cg=new THREE.BoxGeometry(1,1,1),uv=cg.attributes.uv;for(let f=0;f<6;f++)for(let k=0;k<4;k++){const i=f*4+k,x=uv.getX(i);uv.setX(i,(x+(f<2?1:0))/2);}
 at(new THREE.Mesh(cg,new THREE.MeshBasicMaterial({map:t2,toneMapped:false,color:0xe8e8e8})),25.9,-181.45,HZ+3.95);
 at(new THREE.Mesh(new THREE.BoxGeometry(.08,1.5,.08),stahl),25.9,-181.45,HZ+5.2);
 scene.add(grp);let alt=-1;
 const up=()=>{const p=hbfToWorld(UT,WT),d=Math.hypot(camera.position.x-p[0],camera.position.z+p[1]);grp.visible=d<130&&camera.position.y>HZ-1;if(d>60)return;const m=Math.floor((((typeof __settings!=='undefined'?__settings.time:12)%24+24)%24)*60);if(m!==alt){alt=m;malen(g,D,m);t.needsUpdate=true;}};
 up();setInterval(up,500);window.HBF_TAFEL=true;}
const say=setInterval(()=>{if(!window.HBF_SCHILDER)return;clearInterval(say);fetch('data/bahn/hbf_abfahrt.json').then(r=>r.json()).then(bauen).catch(e=>console.error('Hbf kalkış tablosu',e));},400);
})();
