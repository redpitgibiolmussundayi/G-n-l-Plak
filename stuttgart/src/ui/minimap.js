// Stuttgart Open World — Mini harita
// Not: Dosyalar klasik <script> olarak sırayla yüklenir; üst seviye const/let'ler ortak (global) kapsamdadır.
/* ---------- minimap ---------- */
const mm=$('mm'),mc=mm.getContext('2d');let mmImg=null;const mmExt=new Image();mmExt.src='assets/aerial/ext_overview.jpg';
function drawMini(){if(!mmImg)return;const S=1024/GW,Z=2.2;const px=(P.x-X0)*S,py=(Y1-P.y)*S;
 mc.setTransform(1,0,0,1,0,0);mc.fillStyle='#3b4535';mc.fillRect(0,0,408,328);
 mc.save();mc.translate(204,164);mc.scale(Z,Z);
 if(mmExt.naturalWidth){const G=MAP_EXT.grid,mp=G.cols*G.cell/mmExt.naturalWidth,k=mp*S;mc.save();mc.scale(k,k);mc.drawImage(mmExt,-(P.x-G.x0)/mp,-(G.y1-P.y)/mp);mc.restore();}
 mc.drawImage(mmImg,-px,-py);mc.restore();
 for(const s of SPOTS){if(found.includes(s.id))continue;const x=204+((s.p[0]-X0)*S-px)*Z,y=164+((Y1-s.p[1])*S-py)*Z;mc.save();mc.translate(x,y);mc.rotate(Math.PI/4);mc.fillStyle='#e9a35a';mc.strokeStyle='#1d221b';mc.lineWidth=2;mc.fillRect(-7,-7,14,14);mc.strokeRect(-7,-7,14,14);mc.restore();}
 const cy=-camYaw+Math.PI/2;mc.fillStyle='rgba(217,239,140,.22)';mc.beginPath();mc.moveTo(204,164);mc.arc(204,164,70,cy-Math.PI/2-0.45,cy-Math.PI/2+0.45);mc.closePath();mc.fill();
 mc.save();mc.translate(204,164);mc.rotate(-P.a+Math.PI/2);mc.fillStyle='#d9ef8c';mc.strokeStyle='#1d221b';mc.lineWidth=3;mc.beginPath();mc.moveTo(0,-13);mc.lineTo(9,10);mc.lineTo(0,5);mc.lineTo(-9,10);mc.closePath();mc.stroke();mc.fill();mc.restore();}
