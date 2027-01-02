// Stuttgart Open World — Telefon bellek modu (dokunmatik cihaz ya da ?touch=1). core.js'ten ÖNCE yüklenir. Kapatmak: ?tam
// Neden: iOS Safari sekmenin toplam belleği sınırı aşınca sayfayı kapatır. Bu dosya üç şey yapar:
//  1) hiçbir doku 1024 pikseli geçmez, detay dokuları 512 yüklenir (three.js yüklerken kendisi küçültür)
//  2) ekran kartına giden resim ve tuvallerin JavaScript kopyası 8 sn sonra bırakılır (yeniden çizilenler t.canli=true ile korunur)
//  3) büyük sabit modellerin normal/uv/renk dizileri ekran kartına gidince bırakılır (konum kalır: kamera ışını kullanıyor)
const TEL=(function(){
 const on=!/[?&]tam\b/.test(location.search)&&(matchMedia('(pointer:coarse)').matches||('ontouchstart' in window&&navigator.maxTouchPoints>0)||/[?&]touch=1/.test(location.search));
 const T={on,sayac:{resim:0,dizi:0,mb:0},tik(){},izin(){return true;},adim(){return true;}};if(!on)return T;
 /* Büyük yapılar sırayla kurulur: hepsi aynı anda başlayınca iOS sayfayı kapatıyordu.
    izin(ad, uzaklık sınırı): oyuncu yakınsa ve son büyük işin üstünden 4 sn geçtiyse bir kez true döner. */
 let sonIs=0,sonAdim=0;const IZ=[];T.iz=IZ;const not=a=>{IZ.push([Math.round(performance.now()/1000),a]);if(IZ.length>14)IZ.shift();T.yaz&&T.yaz();};T.not=not;
 const hbfUz=()=>{const ax=60,ay=640,dx=360,dy=370,t=Math.max(0,Math.min(1,((P.x-ax)*dx+(P.y-ay)*dy)/(dx*dx+dy*dy)));return Math.hypot(P.x-ax-dx*t,P.y-ay-dy*t);};
 // içeride görülen parçalar: oyun az önce kapandıysa (sev>0) üstünden uçarken kurulmaz, yürürken de ancak iyice yaklaşınca
 const IC=new Set(['Hbf salon','Hbf eşya','Hbf geçitleri','Hbf tabela','Hbf tablo','Hbf polis','Hbf yeraltı']);
 T.izin=function(ad,r,x,y){if(typeof P==='undefined'||!T.basladi)return false;const n=performance.now();if(n-sonIs<(sev?4000:1500))return false;if(!sev&&r<400)r*=IC.has(ad)?1.2:2;if(sev&&IC.has(ad)){r=Math.min(r,220);if(typeof MOD!=='undefined'&&MOD.kam&&MOD.kp&&MOD.kp.y>hAt(P.x,P.y)-1)return false;}if((x===undefined?hbfUz():Math.hypot(P.x-x,P.y-y))>r)return false;sonIs=n;not(ad);return true;};
 T.adim=()=>{const n=performance.now();if(n-sonAdim<220)return false;sonAdim=n;sonIs=n;return true;};
 /* çökme takibi: sayfa görünürken haber vermeden kapandıysa (bellek) bir sonraki açılış bir kademe hafif olur ve aynı yerden başlar */
 const LS={al(k){try{return JSON.parse(localStorage.getItem(k));}catch(e){return null;}},koy(k,v){try{v===null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v));}catch(e){}}};
 const c0=LS.al('sow_acik'),SV=window.SURUM||'',simdi=Date.now();let e0=LS.al('sow_hafif')||{s:0,t:0};if((e0.v||'')!==SV)e0={s:0,t:0};   // yeni sürüm: eski kapanmalar sayılmaz
 let sev=simdi-e0.t<6*3600e3?e0.s:0,don=null;
 if(c0&&(c0.v||'')===SV&&simdi-c0.t<15*60e3){sev=Math.min(2,sev+1);LS.koy('sow_hafif',{s:sev,t:simdi,v:SV});if(isFinite(c0.x))don=c0;T.son={tur:'sayfa kapandı',...c0};}{const y0=LS.al('sow_yer');if(y0&&(y0.v||'')===SV&&simdi-y0.t<15*60e3)sev=Math.min(2,(y0.s||0)+1);}{const h=/[?&]hafif=([12])/.exec(location.search);if(h){sev=Math.max(sev,+h[1]);T.hafif=true;}}T.sev=sev;   // ?hafif=1: akıcı telefon linki
 const kayit=()=>{if(document.visibilityState!=='visible')return;const v={t:Date.now(),v:SV};if(T.basladi){v.x=Math.round(P.x);v.y=Math.round(P.y);}else if(don){v.x=don.x;v.y=don.y;}v.iz=IZ;v.s=T.sev;if(typeof renderer!=='undefined'){const i=renderer.info;v.g=[i.render.frame,i.render.calls,i.render.triangles,i.programs?i.programs.length:0,i.memory.textures,i.memory.geometries];}LS.koy('sow_acik',v);},sil=()=>LS.koy('sow_acik',null);
 T.yaz=()=>kayit();
 setInterval(kayit,5000);addEventListener('pagehide',sil);document.addEventListener('visibilitychange',()=>document.visibilityState==='visible'?kayit():sil());
 kayit();
 if(sev)setTimeout(()=>LS.koy('sow_hafif',{s:sev-1,t:Date.now(),v:SV}),8*60e3);   // 8 dk sorunsuz: sonraki açılış bir kademe yükselir
 window.__settings=Object.assign({aerialHi:0,drawDist:[380,280,220][sev],life:sev>1?0:1},window.__settings||{});if(sev>1)window.PANO_OFF=true;
 const MAX=sev?512:1024,DETAY=sev?256:512;
 // ekran kartı bağlantısı koparsa (iOS arka planda yapar) bırakılan kopyalar geri yüklenemez: sayfa aynı yerden yeniden açılır
 addEventListener('webglcontextlost',e=>{if(!e.target||e.target!==(typeof renderer!=='undefined'&&renderer.domElement))return;e.preventDefault();const gk=LS.al('sow_acik')||{};LS.koy('sow_yer',{v:SV,iz:IZ,g:gk.g,s:sev,m:String(e.statusMessage||''),t:Date.now(),x:Math.round(P.x),y:Math.round(P.y)});sil();const git=()=>{if(document.visibilityState==='visible')location.reload();};git();document.addEventListener('visibilitychange',git);},true);
 {const y=LS.al('sow_yer');LS.koy('sow_yer',null);if(y&&simdi-y.t<15*60e3){don=y;T.son={tur:'ekran kartı bağlantısı koptu',...y};LS.koy('sow_hafif',{s:sev,t:simdi,v:SV});}}
 /* kapanma raporu: gerçek telefonda ne olduğunu görmek için, kopyalanıp Eren'e/geliştiriciye gönderilir */
 function rapor(){const o=T.son;if(!o)return;const y='Stuttgart Open World kapanma raporu\n'+o.tur+(o.m?' ('+o.m+')':'')+'\nyer '+o.x+','+o.y+' · hafiflik '+(o.s||0)+'\nkare/çizim/üçgen/shader/doku/model '+(o.g||[]).join(' / ')+'\n'+(o.iz||[]).map(i=>i[0]+' sn '+i[1]).join('\n')+'\n'+navigator.userAgent+' '+screen.width+'x'+screen.height+'@'+devicePixelRatio;
  const d=document.createElement('div');d.style.cssText='position:fixed;right:calc(8px + env(safe-area-inset-right));top:calc(6px + env(safe-area-inset-top));z-index:95;background:#0d1220;color:#f3f4f8;border-radius:12px;padding:10px 12px;font:500 14px Barlow,system-ui,sans-serif;display:flex;gap:10px;align-items:center;box-shadow:0 4px 18px #0009;white-space:nowrap';d.append('Oyun geçen sefer kapandı.');
  const b=document.createElement('button');b.textContent='Raporu kopyala';b.style.cssText='background:#ffd02e;color:#0d1220;border:0;border-radius:8px;padding:9px 12px;font:600 14px Barlow,system-ui,sans-serif';b.onclick=()=>{const ok=()=>{b.textContent='Kopyalandı';setTimeout(()=>d.remove(),1500);};const el=()=>{const t=document.createElement('textarea');t.value=y;document.body.append(t);t.select();try{document.execCommand('copy');}catch(e){}t.remove();ok();};navigator.clipboard&&navigator.clipboard.writeText?navigator.clipboard.writeText(y).then(ok,el):el();};
  const k=document.createElement('button');k.textContent='✕';k.setAttribute('aria-label','Kapat');k.style.cssText='background:none;border:0;color:#a4aec7;font-size:17px;padding:8px';k.onclick=()=>d.remove();d.append(b,k);document.body.append(d);}
 T.donus=()=>{T.basladi=true;not('oyun başladı');try{rapor();}catch(e){}if(don&&window.__adm)try{__adm.tp(don.x,don.y,null);if(sev&&typeof toast==='function')toast('Hafif mod','Telefonun belleği yetmemiş, görüntüyü biraz azalttım.');}catch(e){}don=null;};
 for(const C of [window.WebGL2RenderingContext,window.WebGLRenderingContext])if(C){const p=C.prototype,g=p.getParameter,b=p.bufferData,s=p.bufferSubData;
  p.getParameter=function(q){const v=g.call(this,q);return q===3379?Math.min(MAX,v):v;};
  p.bufferData=function(t,d){if(d&&typeof d==='object')GIT.add(d);return b.apply(this,arguments);};}
 const GIT=new WeakSet();
 /* küçük yükle */
 function kucult(im,n){const w=im.naturalWidth||im.width,h=im.naturalHeight||im.height,k=n/Math.max(w,h);if(!(k<1))return im;const c=document.createElement('canvas');c.width=Math.round(w*k);c.height=Math.round(h*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);c.__tel=1;return c;}
 T.kucult=(t,n)=>{if(t&&t.image&&(t.image.width||0)>n)t.image=kucult(t.image,n);return t;};
 {const L=THREE.ImageLoader.prototype,ld=L.load;L.load=function(url,ok,pr,er){if(/assets\/aerial\/ground\.jpg/.test(url))url=url.replace('ground.jpg','ground_small.jpg');
   const d=/assets\/textures\//.test(url)&&!/_class|_aux/.test(url);return ld.call(this,url,d&&ok?function(im){ok(kucult(im,DETAY));}:ok,pr,er);};}
 /* resim kopyalarını bırak */
 const Tp=THREE.Texture.prototype,BOS={width:1,height:1};
 const say=new WeakMap(),IM=im=>im instanceof HTMLCanvasElement||im instanceof HTMLImageElement||(window.ImageBitmap&&im instanceof ImageBitmap);
 const BEK=[];
 function geri(t){if(t.__w){const im=t.__w.deref();if(im&&im.width>1){t.image=im;t.__w=null;}}}
 Object.defineProperty(Tp,'onUpdate',{configurable:true,get(){return this.__up||yuklendi;},set(f){this.__up=f||null;}});
 function yuklendi(t){if(t.canli||t.__w||t.__b||!t.image||!IM(t.image)||t.image.width*t.image.height<16384)return;t.__b=1;BEK.push([performance.now()+8000,t,t.version]);}
 Object.defineProperty(Tp,'needsUpdate',{configurable:true,set(v){if(v===true){geri(this);if(this.__w)return;this.version++;}}});
 const cp=Tp.copy;Tp.copy=function(s){geri(s);const r=cp.call(this,s);if(this.image)say.set(this.image,(say.get(this.image)||1)+1);return r;};
 THREE.CanvasTexture=class extends THREE.CanvasTexture{constructor(c,...a){super(c,...a);if(c){say.set(c,(say.get(c)||0)+1);TUV.push([performance.now()+12000,this]);}}};
 const TUV=[];   // henüz görünmemiş (yüklenmemiş) büyük tuvaller de küçültülür
 function tuval(){const n=performance.now();while(TUV.length&&TUV[0][0]<n){const t=TUV.shift()[1],im=t.image;if(t.canli||t.__w||t.__b||!im||!(im instanceof HTMLCanvasElement)||Math.max(im.width,im.height)<=MAX||say.get(im)!==1)continue;const c=kucult(im,MAX);say.set(c,1);t.image=c;im.width=im.height=1;return;}}
 function birak(){const n=performance.now();while(BEK.length&&BEK[0][0]<n){const [,t,v]=BEK.shift();t.__b=0;const im=t.image;if(t.canli||!im||!IM(im))continue;if(t.version!==v){yuklendi(t);continue;}
   t.__w=new WeakRef(im);t.image=BOS;T.sayac.resim++;T.sayac.mb+=im.width*im.height*4/1e6;const k=(say.get(im)||0)-1;say.set(im,k);
   if(k===0&&im instanceof HTMLCanvasElement&&im.width*im.height>=262144&&!im.__tut){im.width=im.height=1;}}}   // Safari tuval belleğini hemen geri alır
 /* dizileri bırak */
 const STU=new Map(),stub=a=>{let s=STU.get(a.constructor);if(!s)STU.set(a.constructor,s=new a.constructor(0));return s;};
 function dizi(){if(typeof HIZ==='undefined'||!HIZ.kaynakli||typeof scene==='undefined')return;scene.traverse(o=>{const g=o.geometry;if(!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||!g||g.__hafif||g.userData.canli||!HIZ.kaynakli(o))return;const p=g.attributes.position;if(!p||(g.index?g.index.count:p.count)/3<600)return;let k=0;
   for(const n in g.attributes){if(n==='position')continue;const a=g.attributes[n];if(a.isInterleavedBufferAttribute||a.version>0||a.usage!==35044||!a.array||!a.array.length)continue;if(!GIT.has(a.array)){k++;continue;}T.sayac.dizi+=a.array.byteLength/1e6;a.array=stub(a.array);}
   if(!k)g.__hafif=true;});}
 let t0=0;T.tik=function(){if(T.donus&&T.kare===undefined){T.kare=1;T.donus();}birak();tuval();const n=performance.now();if(n-t0>4000){t0=n;dizi();}};
 return T;})();
