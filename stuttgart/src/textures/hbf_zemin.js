/* Stuttgart Open World — Hbf cevresi dokulari (dokular ajani)  [Aralik 2026]
   Icerik:
   1) window.TEX_HBF = {muschelkalk,granit,asphalt,grate,gras,kies,decals,...}  tembel (lazy) procedural canvas dokulari, hepsi <=1024², motor bagimsiz mantik.
        .map / .bump  → THREE.CanvasTexture (RepeatWrapping, anisotropi). .tileM = bir doku tekrarinin metre boyu (UV metre ise repeat.set(1/tileM,1/tileM)).
        Ilk erisimde uretilir (muschelkalk ~0.5-1 s). TEX_HBF.warm() hepsini arka planda (setTimeout dilimleri) onceden uretir.
   2) Zemin "detail splat": ext arazi malzemesinin (ext_world.js, key 'extterr1') shader'ina scene.add kancasiyla eklenir (motor dosyasina dokunmadan).
        Hbf kutusu x -200..250, y 470..720 (yerel m): assets/textures/hbf_class.png (R=plaka G=cim B=cakil, asfalt=kalan; src/textures/tools/make_hbf_class.py,
        DOP20 renginden TAHMIN = Annahme). Yakinda (<~35 m tam, 100 m'de sifir): fotoğrafın dusuk frekansi (mip-bias) + sinifa gore gercek doku detayi + fotoğrafın yuksek frekansi
        (serit cizgisi/yaya gecidi) 1.25x keskinlestirilmis. Yagmurda (NIGHT.U.ntWet) asfalt/plaka koyulasir + su birikintisi lekeleri. Kapatmak: TEX_HBF.setGroundStrength(0) / ?nohbfsplat.
   2b) Arnulf-Klett-Platz temiz zemin (data/hbf_strasse.json: DOP20'den olculmus vektorler): ayni shader kancasinda alan maskesi (asfalt/plaka/cim/cakil) fotograf
        renginin yerini alir (fotograftan yalniz ±%7 buyuk olcekli ton); ustune tek mesh serit/ok/BUS/dur/gecit cizgileri, alcak bordur (carpismasiz), zincirli tas babalar
        (InstancedMesh). Toplam 4 ek draw call. Kapatmak: ?nohbfstr.
   3) FACADE_VARIANT sarmalayici + window.FACADE_EXTRA: Hbf cevresi binalarina (Hotel Graf Zeppelin, LBBW-kompleksi, 1950'ler Nachkriegsbau, Motel One…) mevcut 16 stilden secilmis
        stil/ton/cam atamasi. Yeni atlas hucresi gerekmez. */
(function(){
'use strict';
if(window.TEX_HBF)return;
if(typeof THREE==='undefined')return;
const DIR='assets/textures/';
const MAXA=(typeof renderer!=='undefined'&&renderer.capabilities)?Math.min(8,renderer.capabilities.getMaxAnisotropy()):4;

/* ---------------- yardimcilar: rng, tileable gurultu ---------------- */
function rng(seed){let s=seed>>>0;return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function tnoise(seed,n){const r=rng(seed),g=new Float32Array(n*n);for(let i=0;i<g.length;i++)g[i]=r();
  return(u,v)=>{u*=n;v*=n;let i=Math.floor(u),j=Math.floor(v);let fu=u-i,fv=v-j;fu=fu*fu*(3-2*fu);fv=fv*fv*(3-2*fv);
    const i0=((i%n)+n)%n,j0=((j%n)+n)%n,i1=(i0+1)%n,j1=(j0+1)%n;
    const a=g[j0*n+i0],b=g[j0*n+i1],c=g[j1*n+i0],d=g[j1*n+i1];return a+(b-a)*fu+(c-a)*fv+(a-b-c+d)*fu*fv;};}
function fbm(seed,base,oct){const f=[];for(let o=0;o<oct;o++)f.push(tnoise(seed+o*31,base<<o));
  return(u,v)=>{let a=0,amp=.5,t=0;for(let o=0;o<oct;o++){a+=f[o](u,v)*amp;t+=amp;amp*=.5;}return a/t;};}
const sstep=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x);};
const clamp=(x,a,b)=>x<a?a:x>b?b:x;
function canvas(n){const c=document.createElement('canvas');c.width=c.height=n;return c;}
function putRGB(cv,C,n){const x=cv.getContext('2d'),im=x.createImageData(n,n),d=im.data;for(let i=0,k=0,m=n*n;i<m;i++,k+=4){d[k]=clamp(C[i*3],0,255);d[k+1]=clamp(C[i*3+1],0,255);d[k+2]=clamp(C[i*3+2],0,255);d[k+3]=255;}x.putImageData(im,0,0);}
function putGray(cv,H,n,lo,hi){const x=cv.getContext('2d'),im=x.createImageData(n,n),d=im.data;const k=255/(hi-lo);for(let i=0,p=0,m=n*n;i<m;i++,p+=4){const v=clamp((H[i]-lo)*k,0,255);d[p]=d[p+1]=d[p+2]=v;d[p+3]=255;}x.putImageData(im,0,0);}
function tex(cv,srgb){const t=new THREE.CanvasTexture(cv);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=MAXA;if(srgb)t.encoding=THREE.sRGBEncoding;t.needsUpdate=true;if(srgb&&TEL.on)cv.__ort=meanLin(cv);return t;}   // telefonda tuval sonra bırakılır (telefon.js), ortalama şimdiden hesaplanır
function meanLin(cv){if(cv.__ort)return cv.__ort;const n=cv.width,d=cv.getContext('2d').getImageData(0,0,n,n).data;let r=0,g=0,b=0,c=0;
  for(let i=0;i<d.length;i+=4*5){r+=Math.pow(d[i]/255,2.2);g+=Math.pow(d[i+1]/255,2.2);b+=Math.pow(d[i+2]/255,2.2);c++;}return[r/c,g/c,b/c];}
// tileable noktasal cizim (sarmalayan): fn(x,y,wgt) yazar
function stamp(N,cx,cy,rad,fn){const x0=Math.floor(cx-rad),x1=Math.ceil(cx+rad),y0=Math.floor(cy-rad),y1=Math.ceil(cy+rad);
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const dx=x+.5-cx,dy=y+.5-cy;fn(((x%N)+N)%N,((y%N)+N)%N,dx,dy);}}

/* ---------------- Muschelkalk (Trochitenkalk): kaba yontulmus, gri-bej-sarimsi, fosil izli, guclu derz ---------------- */
// N px, tileM metre. detail=true: derzsiz, tek parca ince detay dokusu (mevcut Poly Haven dokusunun uzerine 2. katman)
function genMuschelkalk(N,tileM,detail){
  const ppm=N/tileM,r=rng(detail?9101:7001);
  const H=new Float32Array(N*N),C=new Float32Array(N*N*3);
  const rough=fbm(11,detail?20:14,5),bed=fbm(12,4,3),ew=fbm(13,40,3),blot=fbm(14,6,3),rust=fbm(15,5,3);
  const PAL=[[182,176,162],[188,180,158],[172,168,157],[190,182,162],[164,161,152],[184,179,168],[178,171,152],[174,172,164]];
  const chis=fbm(16,48,2),hf=rng(555);
  // blok yerlesimi: derslerin (course) yuksekligi 24-52 cm, blok boyu 45-140 cm
  const blocks=[];
  if(detail)blocks.push({x0:0,x1:N,y0:0,y1:N,c:PAL[0]});
  else{let hs=[],sum=0;const hMin=.24*ppm,hMax=.52*ppm;while(sum<N){const h=hMin+r()*(hMax-hMin);hs.push(h);sum+=h;}
    let cum=0,ys=[0];for(const h of hs){cum+=h;ys.push(Math.round(cum*N/sum));}
    for(let i=0;i<hs.length;i++){const y0=ys[i],y1=ys[i+1];if(y1<=y0)continue;
      let ws=[],s2=0;const wMin=.45*ppm,wMax=1.4*ppm;while(s2<N){const w=wMin+r()*(wMax-wMin);ws.push(w);s2+=w;}
      let c2=0,xs=[0];for(const w of ws){c2+=w;xs.push(Math.round(c2*N/s2));}
      const off=Math.floor(r()*N);  // kaydirma: dikey derz hizasi rastgele (tileable degil bozulmaz: blok genisliklerini N'e olcekledik)
      for(let k=0;k<ws.length;k++){if(xs[k+1]<=xs[k])continue;blocks.push({x0:xs[k],x1:xs[k+1],y0,y1,c:PAL[Math.floor(r()*PAL.length)],g:.94+r()*.12,off});}}}
  const JW=detail?0:Math.max(3,Math.round(.016*ppm)),CH=.07*ppm;   // derz ~1.6 cm (guclu), pah ~7 cm
  for(const b of blocks){
    const base=b.c,gsh=b.g||1;
    for(let y=b.y0;y<b.y1;y++)for(let x=b.x0;x<b.x1;x++){
      const u=x/N,v=y/N,i=y*N+x;
      let d=Math.min(x-b.x0+.5,b.x1-x-.5,y-b.y0+.5,b.y1-y-.5);
      if(!detail)d+=(ew(u,v)-.5)*14;                     // kirik/oyuk kenar
      const rg=rough(u,v);
      let h,m;
      if(!detail&&d<JW){                                 // derz harci: koyu, kirli
        const mm=.8+.4*ew(u*3,v*3);h=-1.2;
        C[i*3]=86*mm;C[i*3+1]=80*mm;C[i*3+2]=70*mm;H[i]=h;continue;}
      const dd=detail?9e9:d-JW;
      const pil=detail?1:sstep(0,CH,dd);                // kenarda pah/kaba bosaj (bossage)
      const ch=chis(u*3.5,v*.55);const gr=hf();h=pil*.45+rg*.9+(ch-.5)*.7+(gr-.5)*.35+(1-pil)*(ew(u*2,v*2)-.5)*.6;
      // renk: blok tonu x ince tane x yatak (bedding) cizgileri x pas/sari leke x gozenek karanligi
      const bd=bed(u*2,v*28);
      let k=gsh*(.70+.65*rg)*(.92+.16*bd)*(.92+.16*blot(u,v))*(.90+.20*ch)*(.93+.14*gr);
      const rs=sstep(.55,.8,rust(u,v));
      let R=base[0]*k,G=base[1]*k,B=base[2]*k;
      R*=1+rs*.06;G*=1+rs*.02;B*=1-rs*.10;            // sarimsi pas lekeleri
      const ao=.72+.28*pil;                              // derz dibi golge
      C[i*3]=R*ao;C[i*3+1]=G*ao;C[i*3+2]=B*ao;H[i]=h;}
  }
  // fosiller: Trochiten (kriniod disk), Muschelschalen (kabuk), gozenek
  const area=tileM*tileM,pit=Math.round(area*(detail?500:180)),tro=Math.round(area*(detail?150:45)),shl=Math.round(area*(detail?30:14));
  const rf=rng(detail?5151:3131);
  const lightRGB=(i,f)=>{C[i*3]*=f;C[i*3+1]*=f;C[i*3+2]*=f*.98;};
  for(let n=0;n<pit;n++){const cx=rf()*N,cy=rf()*N,rad=(.8+rf()*2.2)*(N/1024)*1.2;
    stamp(N,cx,cy,rad,(x,y,dx,dy)=>{const q=1-Math.hypot(dx,dy)/rad;if(q<=0)return;const i=y*N+x;if(H[i]<-1)return;lightRGB(i,1-.30*q);H[i]-=.3*q;});}
  for(let n=0;n<tro;n++){const cx=rf()*N,cy=rf()*N,rad=(2.4+rf()*3.6)*(N/1024)*1.2;
    stamp(N,cx,cy,rad+1,(x,y,dx,dy)=>{const q=Math.hypot(dx,dy)/rad;if(q>1.05)return;const i=y*N+x;if(H[i]<-1)return;
      const ring=sstep(.35,.7,q)*(1-sstep(.85,1.05,q));const hole=1-sstep(.0,.35,q);
      lightRGB(i,1+.07*ring-.10*hole);H[i]+=.12*ring-.1*hole;});}
  for(let n=0;n<shl;n++){const cx=rf()*N,cy=rf()*N,a=(6+rf()*14)*(N/1024)*1.2,bb=a*(.28+rf()*.25),an=rf()*Math.PI,ca=Math.cos(an),sa=Math.sin(an);
    stamp(N,cx,cy,a+2,(x,y,dx,dy)=>{const px=dx*ca+dy*sa,py=-dx*sa+dy*ca;const e=Math.hypot(px/a,py/bb);if(e>1.1)return;const i=y*N+x;if(H[i]<-1)return;
      const body=1-sstep(.8,1.0,e);const cres=sstep(.55,1.0,e)*(py>0?1:.0)*(1-sstep(1.0,1.1,e));
      lightRGB(i,1+.06*body-.15*cres);H[i]+=-.06*body-.18*cres;});}
  let lo=1e9,hi=-1e9;for(let i=0;i<H.length;i++){if(H[i]<lo)lo=H[i];if(H[i]>hi)hi=H[i];}
  const cm=canvas(N),cb=canvas(N);putRGB(cm,C,N);putGray(cb,H,N,lo,hi);return{map:cm,bump:cb};
}

/* ---------------- Granit Grossplatten (Arnulf-Klett-Platz): 120x60 cm, 8 mm derz, flamed (alevlenmis) yuzey ---------------- */
function genGranit(N,tileM){
  const ppm=N/tileM,r=rng(4242),H=new Float32Array(N*N),C=new Float32Array(N*N*3);
  const SL=1.2*ppm,SH=.6*ppm,JW=Math.max(2,Math.round(.008*ppm));
  const blot=fbm(21,5,3),fine=fbm(22,90,2),wear=fbm(23,10,3);
  const nR=Math.round(N/SH),rowH=N/nR,nC=Math.round(N/SL),colW=N/nC;
  const slab={};for(let a=0;a<nR;a++)for(let b=0;b<nC;b++){const t=r();slab[a*nC+b]={k:.93+.14*r(),w:(r()-.5)*.05,dirt:r()};void t;}
  const hash=(x,y)=>{let h=Math.imul(x*374761393+y*668265263,1274126177);h=Math.imul(h^h>>>13,1103515245);return((h^h>>>16)>>>0)/4294967296;};
  for(let y=0;y<N;y++){const row=Math.min(nR-1,Math.floor(y/rowH));const fy=y-row*rowH;
    for(let x=0;x<N;x++){const sh=(row%2)*colW*.5+(row%3===1?colW*.12:0);let xx=x-sh;xx=((xx%N)+N)%N;
      const col=Math.min(nC-1,Math.floor(xx/colW));const fx=xx-col*colW;const s=slab[row*nC+col];const i=y*N+x;
      const d=Math.min(fx,colW-fx,fy,rowH-fy);const u=x/N,v=y/N;
      if(d<JW){const m=.85+.3*fine(u*2,v*2);const dirt=.9;C[i*3]=88*m*dirt;C[i*3+1]=86*m*dirt;C[i*3+2]=82*m*dirt;H[i]=-1;continue;}
      const sp=hash(x,y);let f=s.k*(.95+.1*blot(u,v))*(.96+.08*fine(u,v));
      // granit benekleri: acik kuvars/feldspat + koyu biotit
      let sp2=1;if(sp<.09)sp2=1.18+sp*2.2;else if(sp>.93)sp2=.62+(1-sp)*2.5;
      f*=sp2;f*=1-.10*sstep(.55,.9,wear(u,v))*s.dirt;             // yurume/leke izleri
      const edge=sstep(JW,JW+3,d);                                  // kenar hafif pah
      f*=.9+.1*edge;
      C[i*3]=(166+s.w*255)*f;C[i*3+1]=(164)*f;C[i*3+2]=(161-s.w*255)*f;H[i]=.35*edge+(fine(u*3,v*3)-.5)*.28+(sp<.09?.06:0);}}
  // koyu sakiz/leke noktalari
  const rf=rng(77);for(let n=0;n<Math.round(tileM*tileM*1.2);n++){const cx=rf()*N,cy=rf()*N,rad=(1.2+rf()*2.4)*(N/1024)*2;
    stamp(N,cx,cy,rad,(x,y,dx,dy)=>{const q=1-Math.hypot(dx,dy)/rad;if(q<=0)return;const i=y*N+x;if(H[i]<-.9)return;const f=1-.38*q;C[i*3]*=f;C[i*3+1]*=f;C[i*3+2]*=f;});}
  let lo=1e9,hi=-1e9;for(let i=0;i<H.length;i++){if(H[i]<lo)lo=H[i];if(H[i]>hi)hi=H[i];}
  const cm=canvas(N),cb=canvas(N);putRGB(cm,C,N);putGray(cb,H,N,lo,hi);return{map:cm,bump:cb};
}

/* ---------------- Asfalt: asinmis, agrega tanesi, cilali tekerlek izi, catlak, yama ---------------- */
function genAsphalt(N,tileM){
  const ppm=N/tileM,r=rng(9090),H=new Float32Array(N*N),C=new Float32Array(N*N*3);
  const mott=fbm(31,6,4),pol=fbm(32,3,3),fine=fbm(33,128,2);
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const u=x/N,v=y/N,i=y*N+x;
    const m=.88+.24*mott(u,v);const p=sstep(.5,.8,pol(u,v));       // p: cilali (acik) bolge
    const f=m*(1+.16*p)*(.94+.12*fine(u,v));C[i*3]=76*f;C[i*3+1]=76*f;C[i*3+2]=79*f;H[i]=(fine(u*2,v*2)-.5)*.35-.1*p;}
  // agrega taslari
  const nCh=Math.round(tileM*tileM*1400);
  for(let n=0;n<nCh;n++){const cx=r()*N,cy=r()*N,rad=(.7+r()*1.4)*(N/512)*1.3,b=r(),f=b<.55?.55+b*.5:(b<.92?1.1+(b-.55)*.9:1.4+r()*.3);
    stamp(N,cx,cy,rad,(x,y,dx,dy)=>{const q=1-Math.hypot(dx,dy)/rad;if(q<=0)return;const i=y*N+x;const k=1+(f-1)*Math.min(1,q*1.6);C[i*3]*=k;C[i*3+1]*=k;C[i*3+2]*=k*1.01;H[i]+=.22*q*(f>1?1:-.6);});}
  // catlaklar (rastgele yuru, sarmalayan), 1-1.6 px
  const rc=rng(515);
  for(let c=0;c<Math.round(tileM*tileM*1.5);c++){let x=rc()*N,y=rc()*N,an=rc()*6.283;const len=Math.round((.4+rc()*1.1)*ppm);
    for(let s=0;s<len;s++){an+=(rc()-.5)*.55;x+=Math.cos(an);y+=Math.sin(an);
      stamp(N,x,y,1.4*(N/512),(px,py,dx,dy)=>{const q=1-Math.hypot(dx,dy)/(1.4*(N/512));if(q<=0)return;const i=py*N+px;const k=1-.55*q;C[i*3]*=k;C[i*3+1]*=k;C[i*3+2]*=k;H[i]-=.9*q;});
      if(rc()<.02){x+=0;an+=(rc()<.5?1:-1)*(.6+rc());}}}
  // 1 yama: duz, biraz koyu, agrega az
  {const px0=Math.round(N*.58),py0=Math.round(N*.12),pw=Math.round(.55*ppm),ph=Math.round(.35*ppm);
   for(let y=py0;y<py0+ph;y++)for(let x=px0;x<px0+pw;x++){const i=y*N+x;const e=Math.min(x-px0,px0+pw-x,y-py0,py0+ph-y);const k=.9+.1*(1-sstep(0,10,e));C[i*3]*=k;C[i*3+1]*=k;C[i*3+2]*=k;H[i]=H[i]*.35-.15*(e<1.5?1:0);}}
  let lo=1e9,hi=-1e9;for(let i=0;i<H.length;i++){if(H[i]<lo)lo=H[i];if(H[i]>hi)hi=H[i];}
  const cm=canvas(N),cb=canvas(N);putRGB(cm,C,N);putGray(cb,H,N,lo,hi);return{map:cm,bump:cb};
}

/* ---------------- Rost (Stadtbahn-/Tiefgarage-Lueftung): celik bar + capraz cubuk, 50 cm karo ---------------- */
function genGrate(N){
  const H=new Float32Array(N*N),C=new Float32Array(N*N*3),r=rng(606),nz=fbm(61,16,3);
  const bar=N/10,bw=bar*.42,cross=N/4,cw=N*.03;
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,u=x/N,v=y/N;const fx=((x%bar)+bar)%bar,fy=((y%cross)+cross)%cross;
    const onBar=fx<bw,onCross=fy<cw;const n=.85+.3*nz(u,v);
    if(onBar||onCross){const top=onBar&&fx>1&&fx<bw-1;const f=n*(top?1.05:.8);C[i*3]=92*f;C[i*3+1]=95*f;C[i*3+2]=98*f;H[i]=onBar?1:.6;}
    else{C[i*3]=14*n;C[i*3+1]=15*n;C[i*3+2]=17*n;H[i]=-1;}}
  void r;const cm=canvas(N),cb=canvas(N);putRGB(cm,C,N);putGray(cb,H,N,-1,1);return{map:cm,bump:cb};
}

/* ---------------- Yol isaretleri atlasi (procedural decal; alpha): zebra, dur cizgisi, kesikli serit, BUS, TAXI, ok ----------------
   Atlas 1024x512, 128 px/m. rects: [px x, y, w, h]. Seritler 'wear' (destination-out gurultu) ile aşınmıs. Mesh/decal yerlestirmesi landmark/oynanis'in isi. */
function genDecals(){
  const W=1024,Hh=512,cv=document.createElement('canvas');cv.width=W;cv.height=Hh;const x=cv.getContext('2d');
  x.clearRect(0,0,W,Hh);x.fillStyle='#ecece6';
  // zebra: 4 m genis x 2 m boy (bar 50 cm, bosluk 50 cm), uzun eksen 512 px
  for(let i=0;i<4;i++)x.fillRect(i*128+32,0,64,256);                       // 4 serit x 64 px (0.5 m) -> zebra bloku 512x256 (4 m x 2 m)
  // dur cizgisi: 4 m x 0.5 m -> 512x64
  x.fillRect(0,264,512,64);
  // kesikli serit: 3 m cizgi + 6 m bosluk ornek; burada 1 parca 3 m x 12 cm -> 384x16
  x.fillRect(0,340,384,16);x.fillRect(0,364,512,24);                         // sag: sürekli kenar cizgisi 4m x 18cm
  // ok (duz) 1.4 m x 3 m  -> 180x384 ; yerlesim 520,0
  x.beginPath();x.moveTo(610,0);x.lineTo(700,110);x.lineTo(650,110);x.lineTo(650,384);x.lineTo(570,384);x.lineTo(570,110);x.lineTo(520,110);x.closePath();x.fill();
  // BUS / TAXI yazilari: (zemin yazisi uzatilmis: y yonunde 2.4x uzun; metin burada normal, UV'de kullanan uzatir)
  x.font='bold 104px Arial,Helvetica,sans-serif';x.textBaseline='middle';x.textAlign='center';
  x.fillText('BUS',256,Hh-60);x.fillText('TAXI',768,Hh-60);
  // asinma
  const rr=rng(31),im=x.getImageData(0,0,W,Hh),d=im.data,nz=fbm(8,64,3);
  for(let yy=0;yy<Hh;yy++)for(let xx=0;xx<W;xx++){const k=(yy*W+xx)*4+3;if(d[k]===0)continue;const w=nz(xx/W,yy/Hh)*.7+rr()*.5;if(w>.78)d[k]=Math.round(d[k]*(1-sstep(.78,1.0,w)*.9));else d[k]=Math.round(d[k]*(.93+.07*rr()));}
  x.putImageData(im,0,0);
  return{canvas:cv,ppm:128,rects:{zebra:[0,0,512,256],stopline:[0,264,512,64],dashed:[0,340,384,16],edgeline:[0,364,512,24],arrowStraight:[520,0,180,384],bus:[0,Hh-120,512,112],taxi:[512,Hh-120,512,112]}};
}

/* ---------------- TEX_HBF ---------------- */
const memo={};
let lzId=0;function lazy(o,name,fn){const key=(lzId++)+name;Object.defineProperty(o,name,{enumerable:true,configurable:true,get(){if(!(key in memo))memo[key]=fn();return memo[key];}});}
const gens={};
function gen(key,fn){return()=>gens[key]||(gens[key]=fn());}
const gMk=gen('mk',()=>genMuschelkalk(1024,3.2,false)),gMkD=gen('mkd',()=>genMuschelkalk(512,.8,true));
const gGr=gen('gr',()=>genGranit(1024,4.8)),gAs=gen('as',()=>genAsphalt(512,2.0)),gGt=gen('gt',()=>genGrate(256));
const TEX_HBF={version:1,groundStrength:1,
  muschelkalk:{tileM:3.2,bumpScale:1.6,detailTileM:.8,notes:'map: sRGB; bump: gri-seviye yukseklik (MeshStandardMaterial.bumpMap, bumpScale ~1.5). Derz/blok yerlesimi icinde; UV metre ise repeat.set(1/3.2,1/3.2).'},
  granit:{tileM:4.8,bumpScale:.8,notes:'120x60 cm plaka, 8 mm derz; yer kaplamasi icin (UV = dunya xz metre).'},
  asphalt:{tileM:2.0,bumpScale:.6,notes:'agrega tanesi + catlak + yama; yagmurda roughness dusur.'},
  grate:{tileM:.5,bumpScale:.8,notes:'Rost / lüftung izgarasi.'},
  gras:{tileM:1.5,url:DIR+'gras.jpg'},kies:{tileM:2.0,url:DIR+'kies.jpg'},
  warm(){const q=[gMk,gMkD,gGr,gAs,gGt];let i=0;const step=()=>{if(i<q.length){try{q[i++]();}catch(e){console.warn('TEX_HBF.warm',e);}setTimeout(step,30);}else if(TEX_HBF._onWarm)TEX_HBF._onWarm();};setTimeout(step,0);},
  setGroundStrength(v){TEX_HBF.groundStrength=v;if(TEX_HBF._U)TEX_HBF._U.hbfStr.value=v;}};
lazy(TEX_HBF.muschelkalk,'map',()=>tex(gMk().map,true));lazy(TEX_HBF.muschelkalk,'bump',()=>tex(gMk().bump,false));
lazy(TEX_HBF.muschelkalk,'detail',()=>{const t=tex(gMkD().map,false);return t;});   // 512², 0.8 m, derzsiz; ~1.0 civari carpan olarak da kullanilabilir
lazy(TEX_HBF.granit,'map',()=>tex(gGr().map,true));lazy(TEX_HBF.granit,'bump',()=>tex(gGr().bump,false));
lazy(TEX_HBF.asphalt,'map',()=>tex(gAs().map,true));lazy(TEX_HBF.asphalt,'bump',()=>tex(gAs().bump,false));
lazy(TEX_HBF.grate,'map',()=>tex(gGt().map,true));lazy(TEX_HBF.grate,'bump',()=>tex(gGt().bump,false));
lazy(TEX_HBF,'decals',()=>{const d=genDecals();const t=new THREE.CanvasTexture(d.canvas);t.anisotropy=MAXA;t.encoding=THREE.sRGBEncoding;t.needsUpdate=true;return{map:t,ppm:d.ppm,rects:d.rects,sizePx:[1024,512]};});
const texLoader=new THREE.TextureLoader();
function loadRep(url,cb){return texLoader.load(url,t=>{t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=MAXA;t.needsUpdate=true;if(cb)cb(t);},undefined,()=>console.warn('TEX_HBF yuklenemedi: '+url));}
lazy(TEX_HBF.gras,'map',()=>loadRep(TEX_HBF.gras.url));lazy(TEX_HBF.kies,'map',()=>loadRep(TEX_HBF.kies.url));
window.TEX_HBF=TEX_HBF;

/* Mevcut Poly Haven Muschelkalk dokusunu (assets/models/hbf_muschelkalk.jpg) Muschelkalk'e yaklastiran yama.
   Kullanim (landmark): TEX_HBF.muschelkalk.patchPoly(mat[, polyTileM=3.4]) — map zaten ayarli, UV metre. Etki: doygunlugu ~%45 dusur, gri-bej/sarimsi ton,
   %10 aydinlat + 2. ince detay katmani (derzsiz Muschelkalk dokusu 0.8 m'de: gozenek, Trochiten, kabuk) 0.55 karisimla. Ortalama parlaklik ~korunur. */
TEX_HBF.muschelkalk.patchPoly=function(mat,polyTileM){
  const sc=(polyTileM||3.4)/TEX_HBF.muschelkalk.detailTileM,det=TEX_HBF.muschelkalk.detail;det.anisotropy=MAXA;
  const U={mkDet:{value:det},mkScale:{value:sc},mkAmt:{value:.55}};
  const prev=mat.onBeforeCompile;
  mat.onBeforeCompile=function(sh,rr){if(prev)prev.call(this,sh,rr);Object.assign(sh.uniforms,U);
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D mkDet;uniform float mkScale,mkAmt;')
      .replace('#include <map_fragment>','#include <map_fragment>\n#ifdef USE_MAP\n{vec3 c=diffuseColor.rgb;float l=dot(c,vec3(0.2126,0.7152,0.0722));c=mix(vec3(l),c,0.55);c*=vec3(1.05,1.0,0.87)*1.10;\n vec3 d=texture2D(mkDet,vUv*mkScale).rgb*1.6;vec3 d2=texture2D(mkDet,vUv*mkScale*0.37+0.5).rgb*1.6;c*=mix(vec3(1.0),d*0.65+d2*0.35,mkAmt);diffuseColor.rgb=c;}\n#endif');};
  const pk=mat.customProgramCacheKey?mat.customProgramCacheKey.bind(mat):()=>'';mat.customProgramCacheKey=()=>pk()+'|mkpoly1';
  mat.needsUpdate=true;return mat;};

/* ---------------- Zemin detail splat (ext arazi malzemesi kancasi) ---------------- */
const BOX=[-200,470,450,250];   // x0,y0(guney),w,h
let U=null,nLoaded=0;
const SPLAT_GLSL_PARS=`
uniform sampler2D hbfCls,hbfGran,hbfAsph,hbfGras,hbfKies;uniform vec4 hbfBox;uniform float hbfStr,hbfWet,hbfReady;uniform vec3 hbfMG,hbfMA,hbfMGr,hbfMK;
float hbH(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float hbN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hbH(i),hbH(i+vec2(1,0)),f.x),mix(hbH(i+vec2(0,1)),hbH(i+vec2(1,1)),f.x),f.y);}
vec3 hbL(vec4 c){return pow(c.rgb,vec3(2.2));}
varying vec3 vHbV;
uniform sampler2D strMask;uniform vec4 strFr,strBox;uniform float strReady;`;
const SPLAT_GLSL_MAIN=`
#include <color_fragment>
{
 vec2 hbW=vec2(vTrW.x,-vTrW.z);vec2 hbC=(hbW-hbfBox.xy)/hbfBox.zw;
 if(hbfReady>0.5&&hbC.x>0.0&&hbC.x<1.0&&hbC.y>0.0&&hbC.y<1.0){
  float hbD=length(vHbV);
  vec2 hbE=min(hbC,1.0-hbC)*hbfBox.zw;
  float hbF=(1.0-smoothstep(30.0,100.0,hbD))*hbfStr*smoothstep(0.0,12.0,min(hbE.x,hbE.y));
  if(hbF>0.004){
   vec3 ph=diffuseColor.rgb;
   vec3 tn=mapTexelToLinear(texture2D(map,vUv,2.3)).rgb;
   vec3 hp=ph-tn;
   vec3 cl=texture2D(hbfCls,hbC).rgb;
   float wS=cl.r,wG=cl.g,wK=cl.b,wA=max(0.0,1.0-wS-wG-wK);
   float n1=hbN(hbW*0.23),n2=hbN(hbW*0.071+7.3);
   float hf=1.0-0.55*smoothstep(15.0,55.0,hbD);
   vec3 det=vec3(0.0);
   if(wA>0.004){vec3 a1=hbL(texture2D(hbfAsph,hbW/2.0));vec3 a2=hbL(texture2D(hbfAsph,mat2(0.866,-0.5,0.5,0.866)*hbW/1.7+0.31));
    vec3 a=mix(a1,a2,smoothstep(0.3,0.7,n1));
    // orta olcek: 0.3-2.5 m lekeler + 6.7x3.9 m hucrelerde keskin kenarli yama/dikis (asfalt onarimi, ±%13, 6 cm koyu dikis)
    float mot=0.84+0.32*(hbN(hbW*0.9)*0.5+hbN(hbW*0.31+5.0)*0.5);
    vec2 pq=hbW/vec2(6.7,3.9);vec2 pi=floor(pq),pf=fract(pq);float h1=hbH(pi+3.0),h2=hbH(pi+9.0),h3=hbH(pi+17.0);
    vec2 pa=vec2(0.1+0.3*h2,0.1+0.3*h3),pb=pa+vec2(0.3+0.4*h3,0.25+0.4*h2);
    float inR=step(pa.x,pf.x)*step(pf.x,pb.x)*step(pa.y,pf.y)*step(pf.y,pb.y)*step(0.6,h1);
    float pe=min(min(pf.x-pa.x,pb.x-pf.x)*6.7,min(pf.y-pa.y,pb.y-pf.y)*3.9);
    float pch=inR*((h2>0.5?0.13:-0.15)-0.25*(1.0-smoothstep(0.0,0.07,pe)));
    det+=wA*tn*0.86*mix(vec3(1.0),a/hbfMA*mot*(1.0+pch),hf);}
   if(wS>0.004){const float ca=0.8910,sa=-0.4540;vec2 q=vec2(dot(hbW,vec2(ca,-sa)),dot(hbW,vec2(sa,ca)));
    vec3 g1=hbL(texture2D(hbfGran,q/4.8));vec3 g2=hbL(texture2D(hbfGran,q.yx*vec2(1.0,-1.0)/4.8+vec2(0.37,0.21)));vec3 g=mix(g1,g2,step(0.62,n2));
    float lt=dot(tn,vec3(0.2126,0.7152,0.0722));det+=wS*tn*0.82*(1.0-0.15*smoothstep(0.22,0.45,lt))*mix(vec3(1.0),g/hbfMG*(0.9+0.2*hbN(hbW*0.6)),hf);}
   if(wG>0.004){vec3 s=hbL(texture2D(hbfGras,hbW/1.5));vec3 s2=hbL(texture2D(hbfGras,hbW/5.5+0.3));s=mix(s,s2,0.35);
    float sl=dot(s,vec3(0.2126,0.7152,0.0722))/dot(hbfMGr,vec3(0.2126,0.7152,0.0722));
    det+=wG*tn*mix(vec3(1.0),mix(vec3(sl),s/hbfMGr,0.3),0.35+0.65*hf);}
   if(wK>0.004){vec3 s=hbL(texture2D(hbfKies,hbW/2.0));vec3 s2=hbL(texture2D(hbfKies,hbW/6.5+0.2));s=mix(s,s2,0.3);
    det+=wK*tn*mix(vec3(1.0),s/hbfMK,0.35+0.65*hf);}
   vec3 col=max(det+hp*(1.6-0.8*wG),vec3(0.0));
   float wet=hbfWet*(wA+wS);
   if(wet>0.001){float pud=smoothstep(0.58,0.68,hbN(hbW*0.35+3.0)*0.6+hbN(hbW*1.3)*0.4);col*=1.0-wet*(0.28+0.27*pud);}
   DBGLINE
   diffuseColor.rgb=mix(ph,col,hbF);
  }
 }
 // ---- temiz yol/meydan yuzeyi (her mesafede; yalniz doku detayi mesafeyle soner) ----
 if(strReady>0.5){
  vec2 rw=hbW-strFr.xy;vec2 st=vec2(rw.x*strFr.z+rw.y*strFr.w,rw.y*strFr.z-rw.x*strFr.w);vec2 uv=(st-strBox.xy)/strBox.zw;
  if(uv.x>0.0&&uv.x<1.0&&uv.y>0.0&&uv.y<1.0){
   vec3 m=texture2D(strMask,uv).rgb;float k=min(min(m.r,m.g),m.b);vec3 c3=m-k;
   float wP=c3.r,wG=c3.g,wK=c3.b,wA=max(0.0,1.0-k-wP-wG-wK);
   vec2 e2=min(uv,1.0-uv)*strBox.zw;float W=(1.0-k)*smoothstep(0.0,14.0,min(e2.x,e2.y))*hbfStr;
   if(W>0.004){
    float d=length(vHbV);float hf=1.0-smoothstep(18.0,70.0,d);
    vec3 tl=mapTexelToLinear(texture2D(map,vUv,5.0)).rgb;
    float tone=clamp(1.0+(dot(tl,vec3(0.2126,0.7152,0.0722))-0.30)*0.3,0.93,1.07);
    float big=hbN(st*0.11)*0.6+hbN(st*0.37+9.0)*0.4;float streak=hbN(st*vec2(0.045,0.95)+3.0);
    vec3 col=vec3(0.0);
    if(wA>0.004){vec3 a=hbL(texture2D(hbfAsph,st/2.0));vec3 a2=hbL(texture2D(hbfAsph,mat2(0.866,-0.5,0.5,0.866)*st/1.7+0.31));a=mix(a,a2,smoothstep(0.3,0.7,hbN(st*0.23)));
     col+=wA*vec3(0.134,0.122,0.115)*(0.90+0.20*big)*(0.93+0.14*streak)*mix(vec3(1.0),a/hbfMA,0.48*hf);}
    if(wP>0.004){vec3 g=hbL(texture2D(hbfGran,st/4.8));
     col+=wP*vec3(0.255,0.238,0.215)*(0.92+0.16*big)*mix(vec3(1.0),g/hbfMG,1.0-smoothstep(35.0,120.0,d));}
    if(wG>0.004){vec3 g=hbL(texture2D(hbfGras,st/1.5));col+=wG*vec3(0.040,0.062,0.024)*(0.7+0.6*hbN(st*0.9))*mix(vec3(1.0),g/hbfMGr,0.8*hf);}
    if(wK>0.004){vec3 g=hbL(texture2D(hbfKies,st/2.0));col+=wK*vec3(0.23,0.20,0.16)*(0.85+0.3*big)*(0.88+0.24*hbN(st*1.7))*mix(vec3(1.0),g/hbfMK,0.8*hf);}
    col*=tone;
    float wet=hbfWet*(wA+wP);
    if(wet>0.001){float pud=smoothstep(0.58,0.68,hbN(hbW*0.35+3.0)*0.6+hbN(hbW*1.3)*0.4);col*=1.0-wet*(0.30+0.28*pud);}
    diffuseColor.rgb=mix(diffuseColor.rgb,col,W);
   }
  }
 }
}`;
function ensureUniforms(){
  if(U)return U;
  const wet=(window.NIGHT&&NIGHT.U&&NIGHT.U.ntWet)||{value:0};
  const z=()=>({value:null});
  U={hbfCls:z(),hbfGran:z(),hbfAsph:z(),hbfGras:z(),hbfKies:z(),hbfBox:{value:new THREE.Vector4(BOX[0],BOX[1],BOX[2],BOX[3])},hbfStr:{value:TEX_HBF.groundStrength},
     hbfWet:wet,hbfReady:{value:0},hbfMG:{value:new THREE.Vector3(.4,.4,.4)},hbfMA:{value:new THREE.Vector3(.1,.1,.1)},
     hbfMGr:{value:new THREE.Vector3(...(typeof GD_MEAN!=='undefined'?GD_MEAN.gras:[.0672,.1564,.0166]))},hbfMK:{value:new THREE.Vector3(...(typeof GD_MEAN!=='undefined'?GD_MEAN.kies:[.6055,.5137,.4324]))},
     strMask:z(),strFr:{value:new THREE.Vector4(0,0,1,0)},strBox:{value:new THREE.Vector4(0,0,1,1)},strReady:{value:0}};
  TEX_HBF._U=U;
  // doku yukleme/uretimi: kucuk dilimlerde (ana is parcacigini kilitlememek icin)
  let pending=3;const done=()=>{if(--pending===0)U.hbfReady.value=1;};
  const cls=texLoader.load(DIR+'hbf_class.png',t=>{t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;t.minFilter=THREE.LinearFilter;t.generateMipmaps=false;t.needsUpdate=true;done();},undefined,()=>console.warn('hbf_class.png yuklenemedi'));
  U.hbfCls.value=cls;
  U.hbfGras.value=TEX_HBF.gras.map;U.hbfKies.value=TEX_HBF.kies.map;
  loadStrasse();
  let loaded=0;const mk=()=>{if(++loaded===2)done();};
  [TEX_HBF.gras.map,TEX_HBF.kies.map].forEach(t=>{const chk=()=>{if(t.image&&(t.image.complete||t.image.width))mk();else setTimeout(chk,120);};chk();});
  setTimeout(()=>{U.hbfGran.value=TEX_HBF.granit.map;U.hbfMG.value.set(...meanLin(gGr().map));
    setTimeout(()=>{U.hbfAsph.value=TEX_HBF.asphalt.map;U.hbfMA.value.set(...meanLin(gAs().map));done();},40);},200);
  return U;
}

/* ---------------- Arnulf-Klett-Platz: vektor yuzey (data/hbf_strasse.json) ----------------
   (s,t) = yol ekseni cercevesi: s GD'ye dogru, t sola (KD, Bonatzbau). Cizgi/bordur yuksekligi ext arazi mesh'inin ucgenlerinden okunur (z-fighting olmasin). */
const STR_ON=!/[?&]nohbfstr/.test(location.search);
let STR=null,strAsked=false,strGroup=null,strTries=0;
function loadStrasse(){
  if(strAsked||!STR_ON)return;strAsked=true;
  fetch('data/hbf_strasse.json').then(r=>{if(!r.ok)throw new Error(r.status);return r.json();}).then(j=>{
    const a=j.frame.deg*Math.PI/180,o=j.frame.o,cs=Math.cos(a),sn=Math.sin(a);
    STR={j,toW:(s,t)=>[o[0]+cs*s-sn*t,o[1]+sn*s+cs*t]};
    const M=j.mask,cv=document.createElement('canvas');cv.width=M.w*M.ppm;cv.height=M.h*M.ppm;const x=cv.getContext('2d');
    x.fillStyle='#fff';x.fillRect(0,0,cv.width,cv.height);
    const COL={asphalt:'#000',plate:'#f00',green:'#0f0',gravel:'#00f'};
    for(const ar of j.areas){x.fillStyle=COL[ar.c]||'#fff';x.beginPath();ar.p.forEach((p,i)=>x[i?'lineTo':'moveTo']((p[0]-M.s0)*M.ppm,(M.t0+M.h-p[1])*M.ppm));x.closePath();x.fill();}
    const t=new THREE.CanvasTexture(cv);t.anisotropy=MAXA;t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;
    U.strMask.value=t;U.strFr.value.set(o[0],o[1],cs,sn);U.strBox.value.set(M.s0,M.t0,M.w,M.h);U.strReady.value=1;
    strWait();
  }).catch(e=>console.warn('hbf_strasse.json yuklenemedi',e));
}
// iki chunk'in yakin (adim 2) arazisi hazir olunca geometri kur
const STR_CH=['3_2','4_2'];
function chunkGeo(id){const C=typeof EXT_WORLD!=='undefined'&&EXT_WORLD.chunks&&EXT_WORLD.chunks.get(id);
  if(!C||!C.tm)return null;const p=C.tm.geometry.attributes.position,n=Math.round(Math.sqrt(p.count+4)-2);return n===101?{p,n,b:C.e.bounds}:null;}
function strWait(){
  const g=STR_CH.map(chunkGeo);
  if(g[0]&&g[1]){try{buildStrasse(g);}catch(e){console.warn('hbf_zemin yol geometrisi',e);}return;}
  setTimeout(strWait,700);
}
function buildStrasse(gs){
  const j=STR.j,toW=STR.toW;
  const surf=(x,y)=>{const G=x<gs[0].b[1]?gs[0]:gs[1],b=G.b,n=G.n,cell=(b[1]-b[0])/(n-1);
    let fx=(x-b[0])/cell,fy=(b[3]-y)/cell;fx=clamp(fx,0,n-1.0001);fy=clamp(fy,0,n-1.0001);const c=fx|0,r=fy|0,u=fx-c,v=fy-r,p=G.p,a=r*n+c;
    const za=p.getY(a),zb=p.getY(a+1),zc=p.getY(a+n),zd=p.getY(a+n+1);
    return u+v<=1?za+(zb-za)*u+(zc-za)*v:zd+(zc-zd)*(1-u)+(zb-zd)*(1-v);};
  const V3=(s,t,lift)=>{const w=toW(s,t);return[w[0],surf(w[0],w[1])+lift,-w[1]];};
  const geo=(P,N,extra)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));
    if(extra)g.setAttribute(extra[0],new THREE.Float32BufferAttribute(extra[1],3));g.computeBoundingSphere();return g;};
  /* --- isaretler (tek mesh): konum = eksen, aOff = yarim genislik vektoru (uzakta shader piksel altina inmesin diye genisletip soluklastirir) --- */
  const P=[],N=[],O=[];
  const vert=(p,o)=>{P.push(p[0],p[1],p[2]);N.push(0,1,0);O.push(o[0],o[1],o[2]);};
  // sarim yonu yukari bakacak sekilde (yoksa Lambert arka yuzu karanlik boyar)
  const up=(a,b,c)=>(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])>=0;
  const sum=(a,o)=>[a[0]+o[0],a[1],a[2]+o[2]];
  const face=(a,oa,b,ob,c,oc)=>{vert(a,oa);if(up(sum(a,oa),sum(b,ob),sum(c,oc))){vert(b,ob);vert(c,oc);}else{vert(c,oc);vert(b,ob);}};
  const quad=(a,oa,b,ob,c,oc,d,od)=>{face(a,oa,b,ob,c,oc);face(a,oa,c,oc,d,od);};
  const LIFT=.018;
  function seg(s0,t0,s1,t1,w){                       // duz parca, <=1.2 m dilimler
    const L=Math.hypot(s1-s0,t1-t0);if(L<.01)return;const ds=(s1-s0)/L,dt=(t1-t0)/L,n=Math.ceil(L/1.2);
    const c=toW(0,0),e=toW(-dt*w/2,ds*w/2),o=[e[0]-c[0],0,-(e[1]-c[1])],m=[-o[0],0,-o[2]];
    for(let i=0;i<n;i++){const a=V3(s0+(s1-s0)*i/n,t0+(t1-t0)*i/n,LIFT),b=V3(s0+(s1-s0)*(i+1)/n,t0+(t1-t0)*(i+1)/n,LIFT);
      quad(a,m,b,m,b,o,a,o);}}
  function poly(pts,w,dash){                          // kesik cizgi: [dolu,bos] metre, polyline boyunca
    let ph=0;for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.01)continue;
      const at=d=>[a[0]+(b[0]-a[0])*d/L,a[1]+(b[1]-a[1])*d/L];
      if(!dash){const p=at(0),q=at(L);seg(p[0],p[1],q[0],q[1],w);continue;}
      const per=dash[0]+dash[1];let d=0;while(d<L-1e-3){const m=ph%per,on=m<dash[0],step=Math.min(L-d,(on?dash[0]:per)-m);
        if(on&&step>.02){const p=at(d),q=at(d+step);seg(p[0],p[1],q[0],q[1],w);}d+=Math.max(step,.001);ph+=Math.max(step,.001);}}}
  for(const l of j.lines)poly(l.p,l.w,l.d);
  // yerel cerceve: x = surucunun sagi, y = seyir yonu (h derece, 0 = +s)
  const frame=(s,t,h)=>{const a=h*Math.PI/180,fs=Math.cos(a),ft=Math.sin(a);return(x,y)=>[s+ft*x+fs*y,t-fs*x+ft*y];};
  const line=(F,a,b,w)=>{const p=F(a[0],a[1]),q=F(b[0],b[1]);seg(p[0],p[1],q[0],q[1],w);};
  const tri=(F,a,b,c)=>{const v=[a,b,c].map(q=>{const p=F(q[0],q[1]);return V3(p[0],p[1],LIFT);}),z=[0,0,0];face(v[0],z,v[1],z,v[2],z);};
  for(const [s,t,h,k] of j.arrows){const F=frame(s,t,h);
    if(k==='g'){line(F,[0,-2.2],[0,.8],.22);tri(F,[-.42,.7],[.42,.7],[0,2.3]);}
    else{const m=k==='l'?-1:1;line(F,[0,-2.2],[0,.5],.22);line(F,[0,.4],[m*.45,1.25],.24);tri(F,[m*.15,1.55],[m*.65,.8],[m*1.05,1.85]);}}
  const GL={B:[[[0,0],[0,1],[.72,1],[1,.86],[1,.64],[.72,.5],[0,.5]],[[.72,.5],[1,.36],[1,.14],[.72,0],[0,0]]],
    U:[[[0,1],[0,.14],[.24,0],[.76,0],[1,.14],[1,1]]],
    S:[[[1,.86],[.74,1],[.26,1],[0,.86],[0,.64],[.26,.5],[.74,.5],[1,.36],[1,.14],[.74,0],[.26,0],[0,.14]]]};
  for(const [s,t,h] of j.bus){const F=frame(s,t,h);['B','U','S'].forEach((ch,i)=>{const x0=-1.18+i*.86;
    for(const st of GL[ch])for(let k=1;k<st.length;k++){const a=[x0+st[k-1][0]*.62,-1.5+st[k-1][1]*3],b=[x0+st[k][0]*.62,-1.5+st[k][1]*3];
      line(F,a,b,Math.abs(b[0]-a[0])>Math.abs(b[1]-a[1])?.3:.14);}});}
  for(const z of j.zebra){const F=frame(z.s,z.t,z.h);for(let x=-z.w/2+.25;x<z.w/2;x+=1)line(F,[x,-z.l/2],[x,z.l/2],.5);}
  const U2={hsPx:{value:.001},hsT:{value:null}};
  const mm=new THREE.MeshLambertMaterial({color:new THREE.Color(.76,.76,.72),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4});
  mm.onBeforeCompile=sh=>{Object.assign(sh.uniforms,{hsPx:U2.hsPx});
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 aOff;uniform float hsPx;varying float vHsA;varying vec2 vHsW;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\n{float hd=-(modelViewMatrix*vec4(position,1.0)).z;float hw=length(aOff);float k=hw>0.0?max(1.0,hd*hsPx*0.8/hw):1.0;transformed+=aOff*k;vHsA=(1.0/k)*(1.0-smoothstep(200.0,380.0,hd));vHsW=transformed.xz;}');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying float vHsA;varying vec2 vHsW;\nfloat hsH(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}\nfloat hsN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hsH(i),hsH(i+vec2(1,0)),f.x),mix(hsH(i+vec2(0,1)),hsH(i+vec2(1,1)),f.x),f.y);}')
      .replace('#include <color_fragment>','#include <color_fragment>\n{float n=hsN(vHsW*9.0)*0.5+hsN(vHsW*1.4)*0.5;diffuseColor.rgb*=0.86+0.28*n;diffuseColor.a*=clamp(vHsA*(0.78+0.45*smoothstep(0.15,0.6,n)),0.0,0.97);}');};
  mm.customProgramCacheKey=()=>'hbfstrmark1';
  /* --- bordur: 16 cm genis, 12 cm yuksek, carpismasiz --- */
  const CP=[],CN=[],CC=[];
  const cq=(a,b,c,d,n,col)=>{for(let t of [[a,b,c],[a,c,d]]){const [p,q,r]=t,ux=q[0]-p[0],uy=q[1]-p[1],uz=q[2]-p[2],vx=r[0]-p[0],vy=r[1]-p[1],vz=r[2]-p[2];
    if((uy*vz-uz*vy)*n[0]+(uz*vx-ux*vz)*n[1]+(ux*vy-uy*vx)*n[2]<0)t=[p,r,q];
    for(const v of t){CP.push(v[0],v[1],v[2]);CN.push(n[0],n[1],n[2]);CC.push(col,col*.975,col*.93);}}};
  const rc=rng(77);
  for(const pl of j.curbs)for(let i=1;i<pl.length;i++){const a=pl[i-1],b=pl[i],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.05)continue;
    const n=Math.ceil(L/1.5),ns=-(b[1]-a[1])/L*.08,nt=(b[0]-a[0])/L*.08;
    for(let k=0;k<n;k++){const s0=a[0]+(b[0]-a[0])*k/n,t0=a[1]+(b[1]-a[1])*k/n,s1=a[0]+(b[0]-a[0])*(k+1)/n,t1=a[1]+(b[1]-a[1])*(k+1)/n;
      const A=V3(s0+ns,t0+nt,.12),B=V3(s1+ns,t1+nt,.12),C=V3(s1-ns,t1-nt,.12),D=V3(s0-ns,t0-nt,.12),col=.62+.14*rc();
      cq(A,B,C,D,[0,1,0],col);
      for(const [p,q,m] of [[A,B,1],[D,C,-1]]){const dn=v=>[v[0],v[1]-.17,v[2]];const w=toW(ns*m,nt*m),c0=toW(0,0),l=Math.hypot(w[0]-c0[0],w[1]-c0[1]);
        cq(p,q,dn(q),dn(p),[(w[0]-c0[0])/l,0,-(w[1]-c0[1])/l],col*.62);}}}
  const cg=geo(CP,CN);cg.setAttribute('color',new THREE.Float32BufferAttribute(CC,3));
  const cm=new THREE.MeshLambertMaterial({vertexColors:true});
  /* --- zincirli kisa tas babalar (66) --- */
  const posts=[],links=[];
  for(const pl of j.bollards.lines){const cum=[0];for(let i=1;i<pl.length;i++)cum.push(cum[i-1]+Math.hypot(pl[i][0]-pl[i-1][0],pl[i][1]-pl[i-1][1]));
    const L=cum[cum.length-1],n=Math.max(1,Math.round(L/j.bollards.step));let prev=null;
    for(let k=0;k<=n;k++){const d=L*k/n;let i=1;while(i<pl.length-1&&cum[i]<d)i++;const f=(d-cum[i-1])/(cum[i]-cum[i-1]||1);
      const p=V3(pl[i-1][0]+(pl[i][0]-pl[i-1][0])*f,pl[i-1][1]+(pl[i][1]-pl[i-1][1])*f,0);posts.push(p);if(prev)links.push([prev,p]);prev=p;}}
  const pg=new THREE.LatheGeometry([[.17,0],[.15,.12],[.125,.62],[.14,.66],[.12,.74],[.06,.79],[0,.8]].map(v=>new THREE.Vector2(v[0],v[1])),8);
  const pm=new THREE.MeshLambertMaterial({color:new THREE.Color(.36,.33,.28)});
  const curve=new THREE.CatmullRomCurve3([new THREE.Vector3(0,0,0),new THREE.Vector3(.25,-.11,0),new THREE.Vector3(.5,-.15,0),new THREE.Vector3(.75,-.11,0),new THREE.Vector3(1,0,0)]);
  const lg=new THREE.TubeGeometry(curve,8,.028,3,false);
  const lm=new THREE.MeshLambertMaterial({color:new THREE.Color(.07,.07,.08)});
  const pi=new THREE.InstancedMesh(pg,pm,posts.length),li=new THREE.InstancedMesh(lg,lm,links.length);
  const M4=new THREE.Matrix4(),q=new THREE.Quaternion(),X=new THREE.Vector3(1,0,0),dv=new THREE.Vector3(),sc=new THREE.Vector3(),ps=new THREE.Vector3();
  posts.forEach((p,i)=>{M4.makeTranslation(p[0],p[1]-.02,p[2]);pi.setMatrixAt(i,M4);});
  links.forEach(([a,b],i)=>{dv.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);const l=dv.length();q.setFromUnitVectors(X,dv.normalize());ps.set(a[0],a[1]+.6,a[2]);sc.set(l,1,1);M4.compose(ps,q,sc);li.setMatrixAt(i,M4);});
  const marks=new THREE.Mesh(geo(P,N,['aOff',O]),mm),curbs=new THREE.Mesh(cg,cm);
  marks.renderOrder=-1;                              // saydamlar arasinda once
  strGroup=new THREE.Group();strGroup.name='hbf-strasse';
  for(const m of [curbs,marks,pi,li]){m.matrixAutoUpdate=false;m.updateMatrix();m.receiveShadow=true;m.frustumCulled=false;
    try{if(window.NIGHT&&NIGHT.patchMat)NIGHT.patchMat(m.material);}catch(e){}strGroup.add(m);}
  scene.add(strGroup);
  // piksel boyu + mesafeye gore gizle (chunk bosalinca havada kalmasin)
  const mid=toW(40,0),szV=new THREE.Vector2();
  marks.onBeforeRender=(r,s,cam)=>{r.getDrawingBufferSize(szV);U2.hsPx.value=2*Math.tan(cam.fov*Math.PI/360)/Math.max(1,szV.y);};
  setInterval(()=>{const d=Math.hypot(camera.position.x-mid[0],-camera.position.z-mid[1]);strGroup.visible=d<620&&TEX_HBF.groundStrength>0;
    pi.visible=li.visible=d<380;},500);
  TEX_HBF.strasse={group:strGroup,tris:(P.length+CP.length)/9+posts.length*pg.index.count/3+links.length*lg.index.count/3,posts:posts.length};
}
function compileSplat(sh){
  const u=ensureUniforms();Object.assign(sh.uniforms,u);
  if(sh.fragmentShader.indexOf('#include <color_fragment>')<0||sh.fragmentShader.indexOf('vTrW')<0){console.warn('hbf_zemin: ext arazi shader eşleşmedi, detail splat atlandı');return;}
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vHbV;').replace('#include <begin_vertex>','#include <begin_vertex>\nvHbV=(modelViewMatrix*vec4(transformed,1.0)).xyz;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\n'+SPLAT_GLSL_PARS).replace('#include <color_fragment>',SPLAT_GLSL_MAIN.replace('DBGLINE',/[?&]hbfdebug/.test(location.search)?'col=vec3(wS,wG,wK)*0.9+vec3(0.05);hbF=1.0;':''));
}
function tryPatch(o){
  const m=o&&o.isMesh&&o.material;if(!m||Array.isArray(m)||!m.customProgramCacheKey||m.userData.hbfSplat)return;
  let key;try{key=m.customProgramCacheKey();}catch(e){return;}
  if(key!=='extterr1'&&String(key).indexOf('extterr1')!==0)return;
  m.userData.hbfSplat=1;const prev=m.onBeforeCompile;
  m.onBeforeCompile=function(sh,rr){if(prev)prev.call(this,sh,rr);compileSplat(sh);};
  const pk=m.customProgramCacheKey.bind(m);m.customProgramCacheKey=()=>pk()+'|hbfsplat1';
}
if(!/[?&]nohbfsplat/.test(location.search)&&typeof scene!=='undefined'&&scene.add){
  const add=scene.add;scene.add=function(){for(let i=0;i<arguments.length;i++)tryPatch(arguments[i]);return add.apply(this,arguments);};
  scene.children.forEach(tryPatch);
  setTimeout(()=>TEX_HBF.warm(),1500);
}

/* ---------------- Nachbar-Fassaden: FACADE_VARIANT sarmalayici ----------------
   Stil indeksleri facade.js FAC_STYLES: 3 modern_band · 4 modern_stone · 8 nk50_putz · 9 nk50_band · 10 schalbeton · 11 beton_glas · 12 vorhang (cam-celik) · 13 stone30 · 14 gruender.
   Adres → atama (Annahme: tam cephe malzemesi bilinmiyor; genel bilgi/yapi tipi):
   - Hotel Graf Zeppelin (Arnulf-Klett-Platz 7, Steigenberger; moderne cam-tas cephe) → 4 modern_stone, acik kum-gri tas, koyu cam.
   - LBBW-Komplex (Am Hauptbahnhof/Koenigstrasse; Annahme: 'Arnulf-Klett-Platz 1, 3' + 'Koenigstrasse'/6) → 12 vorhang, koyu cam-celik cephe.
   - 1950er Nachkriegsbau (Lautenschlagerstr., Kronenstr., Friedrichstr.) → 8/9 nk50, sicak sıva tonlari.
   - Motel One (Lautenschlagerstr. 14) → 3 modern_band;  Plaza Inn Rieker (Friedrichstr. 3) → 8. */
const FX={
 'Arnulf-Klett-Platz 7':{s:4,c:'#cdc7b9',g:'#2e3843',era:'Hotel Graf Zeppelin (modern cam-tas)'},
 'Arnulf-Klett-Platz 1, 3':{s:12,c:'#b9b6b0',g:'#23282d',era:'LBBW (koyu cam)'},
 'Königstraße':{s:12,c:'#bfbbb3',g:'#26292d',era:'LBBW (koyu cam)',box:[-30,15,495,525]},
 'Königstraße 6':{s:12,c:'#c1beb7',g:'#2a3338',era:'LBBW (koyu cam)'},
 'Königstraße 4':{s:11,c:'#b4b2ad',g:'#2e3843',era:'1980er beton-cam'},
 'Lautenschlagerstraße 14':{s:3,c:'#d6d4cf',g:'#34424f',era:'Motel One (modern band)'},
 'Friedrichstraße 3':{s:8,c:'#d8cfbb',g:'#2f3a37',era:'Plaza Inn Rieker (1950er)'},
 'Lautenschlagerstraße 1':{s:9,c:'#d9cdb3',g:'#2f3a37',era:'1950er Nachkriegsbau'},
 'Lautenschlagerstraße 3':{s:8,c:'#cfc6b8',g:'#34424f',era:'1950er Nachkriegsbau'},
 'Lautenschlagerstraße 2, 4':{s:9,c:'#dcd6cc',g:'#2a3338',era:'1950er Nachkriegsbau'},
 'Kronenstraße 4':{s:8,c:'#e0d2b4',g:'#2f3a37',era:'1950er Nachkriegsbau'},
 'Kronenstraße 15':{s:9,c:'#d4c9b0',g:'#34424f',era:'1950er Nachkriegsbau'},
 'Kronenstraße 20, 22, 22A':{s:8,c:'#d8c7a2',g:'#2e3843',era:'1950er Nachkriegsbau'},
 'Friedrichstraße 5':{s:9,c:'#ebe2cf',g:'#2f3a37',era:'1950er Nachkriegsbau'},
 'Friedrichstraße 7':{s:8,c:'#d6d0c4',g:'#26292d',era:'1950er Nachkriegsbau'}};
const FEra={3:'1960-70er',4:'modern',8:'1950er',9:'1950er',11:'1960-70er',12:'modern'};
window.FACADE_EXTRA={table:FX,area:[-220,250,460,730],
 // yalniz Hbf cevresi kutusunda ve bina merkezinin icinde gecerli (ayni isim baska yerde olmasin)
 lookup(b){const e=FX[b.n];if(!e)return null;const fp=b.fp&&b.fp[0];if(!fp)return null;let sx=0,sy=0,n=0;
  for(let k=0;k<fp.length;k+=2){sx+=fp[k];sy+=fp[k+1];n++;}sx/=n;sy/=n;const A=window.FACADE_EXTRA.area;
  if(sx<A[0]||sx>A[1]||sy<A[2]||sy>A[3])return null;if(e.box&&(sx<e.box[0]||sx>e.box[1]||sy<e.box[2]||sy>e.box[3]))return null;return e;}};
if(typeof window.FACADE_VARIANT==='function'&&!window.FACADE_VARIANT._hbf){
  const orig=window.FACADE_VARIANT;
  const wrapped=function(b){const e=window.FACADE_EXTRA.lookup(b);if(!e)return orig(b);
    return{style:e.s,tint:e.c,glass:e.g,era:FEra[e.s]||'',label:'hbf:'+e.era};};
  wrapped._hbf=true;window.FACADE_VARIANT=wrapped;
  try{if(typeof FACADE_VARIANT==='function'&&FACADE_VARIANT!==wrapped)FACADE_VARIANT=wrapped;}catch(e){}   // function-declaration global baglamasini da yenile
}
})();
