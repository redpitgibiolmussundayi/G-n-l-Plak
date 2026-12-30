// Königstraße ön hazırlık (trees.js ve ext chunk'lardan ÖNCE): eski ağaç topaklarını ve yıkılmış binaları (1A, Theaterpassage, 23–25) kaldırır. Kapatmak: ?nokoenig
(function(){if(/[?&]nokoenig/.test(location.search))return;
const O=[57,500],D=[-.52027,-.85400],N=[.85400,-.52027];
const K=window.KOENIG={O,D,N,W:(s,q)=>[O[0]+D[0]*s+N[0]*q,O[1]+D[1]*s+N[1]*q],SQ:(x,y)=>[(x-O[0])*D[0]+(y-O[1])*D[1],(x-O[0])*N[0]+(y-O[1])*N[1]]};
const cut=(x,y)=>{const [s,q]=K.SQ(x,y);return Math.abs(q)<13.5&&((s>8&&s<366)||(s>590&&s<1075));};
// Bad Cannstatt merkezi (data/cannstatt_on.js): bölge içindeki eski ağaç topakları cannstatt.js'te yeniden dikilir
const CZ=/[?&]nocann/.test(location.search)?[]:(window.CANN_ZONE||[]),inZ=(x,y)=>{if(x<2280||x>2800||y<2620||y>3180)return false;for(const Z of CZ){let c=false;for(let i=0,j=Z.length-1;i<Z.length;j=i++)if((Z[i][1]>y)!==(Z[j][1]>y)&&x<(Z[j][0]-Z[i][0])*(y-Z[i][1])/(Z[j][1]-Z[i][1])+Z[i][0])c=!c;if(c)return true;}return false;};
// Neckar suyu üstünde fotoğraftan yanlış bulunan ağaçlar ve LoD2'deki köprü/Schleuse gövdeleri kaldırılır (yerine cannstatt_neckar.js)
const inS=(x,y,W)=>{W=W||window.CANN_WATER;if(!CZ.length||!W||x<2000||y<1350)return false;let c=false;for(const Z of W)for(let i=0,j=Z.length-1;i<Z.length;j=i++)if((Z[i][1]>y)!==(Z[j][1]>y)&&x<(Z[j][0]-Z[i][0])*(y-Z[i][1])/(Z[j][1]-Z[i][1])+Z[i][0])c=!c;return c;};
window.EXT_SINK=(x,y,step,h)=>{
 if(CZ.length&&x>2480&&x<2790&&y>2540&&y<2690){const a=x-2680.2,b=y-2673.2,u=a*.9584-b*.2855,v=-a*.2855-b*.9584;   // Bahnhof salonu, Unterführung ve merdiven boşlukları; ray alanı 0,6 m aşağı (balast cannstatt_gleise.js'te)
  if(step<=4&&(u>-.5&&u<53&&v>3&&v<19.5||u>-12.5&&u<27.5&&v>14&&v<101||u>-2.5&&u<16&&v>=101&&v<107))return Math.max(.7,h+25);if(v>24.5&&v<99&&u>-190&&u<95)return 2.4;}
 if(x>2000&&y>1350&&window.CANN_SU&&h<-20){if(inS(x,y,CANN_SU.low))return Math.max(0,h+32.5);if(inS(x,y,CANN_SU.up))return Math.max(0,h+28.4);}
 if(!CZ.length||!window.CANN_SINK||x<2280||x>2800||y<2620||y>3180)return 0;

 let c=false;for(const Z of CANN_SINK[step>2?1:0])for(let i=0,j=Z.length-1;i<Z.length;j=i++)if((Z[i][1]>y)!==(Z[j][1]>y)&&x<(Z[j][0]-Z[i][0])*(y-Z[i][1])/(Z[j][1]-Z[i][1])+Z[i][0])c=!c;return c?(x>2512&&x<2584&&y>2748&&y<2822?2:.7):0;};
const altCut=window.EXT_TREE_CUT;   // raylar.js: raydaki ağaçlar
window.EXT_TREE_CUT=(x,y)=>{if((altCut&&altCut(x,y))||cut(x,y)||inZ(x,y)||inS(x,y))return true;const [s,q]=K.SQ(x,y);return s>-18&&s<62&&q>12&&q<42||s>755&&s<792&&q>10&&q<45;};
for(const t of M.trees)if(cut(t[0],t[1])){t[0]=-5000;t[1]=-5000;}
const GONE={'3_2':[26,37],'2_4':[218,195]};
window.EXT_CHUNK_FIX=(id,d)=>{const NK={'8_-3':[[0,1,3],[5,6,7]],'9_-3':[[56],[120,121,123,124]],'9_-4':[[],[328,329]]}[id];if(NK&&CZ.length&&window.CANN_WATER){for(const i of NK[0])if(d.buildings[i])d.buildings[i].w=[];for(const i of NK[1]){const b=d.buildings[i];if(b){b.w=[];b.r=[];b.fp=[];}}}
 if(CZ.length&&window.CANN_ROOF&&CANN_ROOF[id]&&typeof d.rc==='string'&&d.rc.length===CANN_ROOF[id].length)d.rc=CANN_ROOF[id];
 if(id==='9_-4'&&CZ.length&&d.buildings[109]){d.buildings[109].w=[];d.buildings[220].w=[];}
 if(id==='10_-3'&&CZ.length&&d.buildings[72]){const b=d.buildings[72],u=p=>(p[0]-2680.2)*.958-(p[1]-2673.2)*.286;   // Bahnhof ana yapısı ve batı kanadı cannstatt_bahnhof.js'te; doğu parçası LoD2'den
  b.w=b.w.filter(f=>{for(let k=0;k<f.length;k+=3)if(u([f[k],f[k+1]])<30.8)return false;return true;});b.r=b.r.filter(f=>{for(let k=0;k<f.length;k+=3)if(u([f[k],f[k+1]])<30.8-7)return false;return true;});if(d.buildings[56])d.buildings[56].w=[];const q=d.buildings[147];if(q&&!q.n.trim()){q.w=[];q.r=[];q.fp=[];}}   // 147: rayların üstünde duran, fotoğrafta olmayan LoD2 levhası   // Stadtkirche duvarları cannstatt.js'te
 for(const i of GONE[id]||[]){const b=d.buildings[i];if(b){b.w=[];b.r=[];b.fp=[];}}};   // sıra numaraları korunur (hbf.js gizleme sayımı)
})();
