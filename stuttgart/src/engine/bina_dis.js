// Stuttgart Open World — Dış mahalle binaları (Weilimdorf … Plieningen): gerçek LoD2 çatısı + tür (ALKIS) + uydurma ama ölçülü cephe detayları.
// Veri: karo.B = [adres, tür, taban dm, köşeler dm, çatı yüzleri] (tools/buyuk/bina.py). facade.js'ten SONRA, ext_world.js'ten ÖNCE yüklenir.
// GERÇEK: taban, boy, çatı biçimi, tür, çatı rengi (DOP20). ANNAHME (uydurma): sıva rengi, pencere düzeni, balkon, kapı, baca, Gaube, Fachwerk, güneş paneli, garaj kapısı.
window.BINA_DIS=(function(){
'use strict';
const A={};
/* ---------- veri → bina ---------- */
// serbest çatı kenarı = komşu yüzle paylaşılmayan kenar → altına duvar. Aynı doğrultudakiler tek duvarda birleşir (kalkan duvarı bölünmesin)
A.ac=function(e,b0){const V=e[3],F=e[4],n=V.length/3,X=i=>V[i*3]/10+b0[0],Y=i=>V[i*3+1]/10+b0[2],Z=i=>V[i*3+2]/10,cls=e[1];
 const K=new Set();for(const f of F)for(let i=0;i<f.length;i++)K.add(f[i]*65536+f[(i+1)%f.length]);
 const S=new Map(),E=[];F.forEach((f,fi)=>{for(let i=0;i<f.length;i++){const a=f[i],b=f[(i+1)%f.length];if(K.has(b*65536+a))continue;const dx=X(b)-X(a),dy=Y(b)-Y(a),l=Math.hypot(dx,dy);if(l<.15)continue;const q={a,b,dx:dx/l,dy:dy/l,l,fi,u:false};E.push(q);let s=S.get(a);if(!s)S.set(a,s=[]);s.push(q);}});
 const nach=q=>(S.get(q.b)||[]).find(o=>!o.u&&o!==q&&o.dx*q.dx+o.dy*q.dy>.9995),vor=new Set();for(const q of E){const o=nach(q);if(o)vor.add(o);}
 const w=[],k=[];for(const r of [0,1])for(const q of E){if(q.u||(!r&&vor.has(q)))continue;q.u=true;const P=[q.a,q.b];let o=q;while((o=nach(o))){o.u=true;P.push(o.b);}
  const a=P[0],b=P[P.length-1],p=[X(a),Y(a),0,X(b),Y(b),0];let zt=1e9;for(let i=P.length-1;i>=0;i--){p.push(X(P[i]),Y(P[i]),Z(P[i]));zt=Math.min(zt,Z(P[i]));}
  if(cls!==9)w.push(p);k.push({ax:X(a),ay:Y(a),bx:X(b),by:Y(b),l:Math.hypot(X(b)-X(a),Y(b)-Y(a)),dx:q.dx,dy:q.dy,zt,zm:Math.max(...P.map(Z)),giebel:P.length>2});}
 // saçak: serbest kenarlar dışa kayar (yatay 0,45 m, eğik 0,14 m), kot yüzün kendi düzleminden → ek üçgen yok
 const nor=F.map(f=>{let x=0,y=0,z=0;for(let i=0;i<f.length;i++){const a=f[i],b=f[(i+1)%f.length];x+=(Y(a)-Y(b))*(Z(a)+Z(b));y+=(Z(a)-Z(b))*(X(a)+X(b));z+=(X(a)-X(b))*(Y(a)+Y(b));}const l=Math.hypot(x,y,z)||1;return [x/l,y/l,z/l];});
 const VS=new Map();let h=0,rmin=1e9;for(let i=0;i<n;i++){h=Math.max(h,Z(i));rmin=Math.min(rmin,Z(i));}
 if(h-rmin>1)for(const q of E){const s=nor[q.fi];if(s[2]>.995||s[2]<.3)continue;const d=Math.abs(Z(q.a)-Z(q.b))<.25?.45:.14;for(const v of [q.a,q.b]){let l=VS.get(v);if(!l)VS.set(v,l=[]);if(!l.some(o=>o[0]*q.dy-o[1]*q.dx>.999))l.push([q.dy,-q.dx,d]);}}
 const kay=(v,s)=>{const L=VS.get(v);if(!L||s[2]>.995||s[2]<.3)return [X(v),Y(v),Z(v)];let x,y;const [p,q]=L;if(!q){x=p[0]*p[2];y=p[1]*p[2];}else{const D=p[0]*q[1]-p[1]*q[0];if(Math.abs(D)<.2){x=(p[0]*p[2]+q[0]*q[2])/2;y=(p[1]*p[2]+q[1]*q[2])/2;}else{x=(p[2]*q[1]-q[2]*p[1])/D;y=(p[0]*q[2]-q[0]*p[2])/D;const l=Math.hypot(x,y);if(l>.9){x*=.9/l;y*=.9/l;}}}
  return [X(v)+x,Y(v)+y,Z(v)-(s[0]*x+s[1]*y)/s[2]];};
 const r=F.map((f,i)=>{const o=[];for(const v of f)o.push(...kay(v,nor[i]));return o;}),fp=F.map(f=>{const o=[];for(const v of f)o.push(X(v),Y(v));return o;});
 return {n:e[0],cls,h,z:e[2]/10,w,r,fp,t:3,k,nor,rmin,dorf:e.length>5?!!e[5]:undefined};};

/* ---------- cephe türü (FACADE_VARIANT ve facadeBuilding buradan sorar) ---------- */
const PUTZ=['#f1eee6','#ece7da','#e9dfc6','#f0e3c0','#eed9ae','#e6cfa4','#ead2bd','#e3bfa6','#d9b295','#dfe0dc','#cfd3d2','#d5dccf','#c9d5cf','#cdd8df','#e8e0d3','#f3efe2','#dcd2bf','#e5c9b9'],BLOCK=['#efece4','#e6e1d5','#dcd9d0','#e9e0c9','#e3d3b4','#d6dad8','#d9c9b6','#cfd6d2','#e8d9c8'],HALLE=['#c9cdd0','#b7bdc2','#d9dbda','#a9b4bd','#8fa0ae','#c8c3b6','#b9b4a8','#dfe0de'],HOLZ=['#7a5c41','#8a6b4c','#6b523c','#93785a'],GARA=['#dcd8cd','#cfcac0','#e4e0d6','#c2beb5'],SAND=['#c9b48c','#d2c09a','#bda77f','#dccfb0'];
const DORF=[[-5045,4152,420],[-5326,3034,200],[-4105,116,330],[-5231,-5171,420],[-5503,-6751,330],[-2431,-5565,380],[-1645,-7289,0],[2483,-8512,480],[2075,-6229,300],[-778,-3141,350],[5270,-2364,350],[4696,-637,330],[5132,277,380],[2392,-3629,180],[4177,-3398,320],[3639,-2358,300],[-3789,-4401,280],[3735,-6619,300],[5256,-5307,300],[-4574,-9346,300],[-2890,-9045,250],[-1779,3424,380],[2849,4839,300],[-2183,-2007,0]];   // eski köy çekirdekleri: merkez OSM place, yarıçap ANNAHME
const pick=(r,a)=>a[Math.min(a.length-1,Math.floor(r()*a.length))];
A.dorf=b=>{if(b.dorf!==undefined)return b.dorf;const p=b.fp[0];return DORF.some(d=>Math.hypot(p[0]-d[0],p[1]-d[1])<d[2]);};
A.stil=function(b,m,r){const c=b.cls,E=m.E,ar=m.area,fl=m.flat;let o,t;
 if(c===6)return {style:15,tint:pick(r,r()<.6?SAND:PUTZ),blind:1};if(c===7)return {style:0,tint:pick(r,GARA),blind:1};if(c===8)return {style:0,tint:pick(r,HOLZ),blind:1};if(c===9)return {style:10,tint:'#b4b2ad',blind:1};
 if(c===4){const H=E<14&&ar>250;return {style:facWeighted(r,[[9,3],[3,2],[10,1],[11,1]]),tint:pick(r,HALLE),blind:H&&r()<.6?1:0,shop:0};}
 if(c===5||c===3)return {style:facWeighted(r,fl?[[3,2],[9,2],[10,1],[11,2],[12,c===3?1.6:.4],[4,1],[8,1]]:[[8,3],[14,1.5],[13,1],[1,1]]),tint:pick(r,BLOCK),shop:0};
 if(c===2)return {style:facWeighted(r,fl?[[9,3],[8,2],[3,1],[0,1.5]]:[[8,3],[14,1.6],[0,2],[1,2],[7,A.dorf(b)?2:.3]]),tint:pick(r,PUTZ),shop:r()<.75?1:0};
 const block=ar>230||E>10.5;o=block?(fl?[[9,3],[0,2],[1,2],[8,2],[10,E>20?1.5:.3]]:[[8,3],[0,2],[1,2],[9,1]]):(fl?[[9,2],[0,2],[3,.6],[8,1]]:[[8,3],[0,2.4],[1,2.4],[14,.35]]);
 const alt=!fl&&A.dorf(b)&&m.rise>4;if(alt&&r()<.5)o=[[7,2],[8,1]];return {style:facWeighted(r,o),tint:pick(r,block?BLOCK:PUTZ),shop:0,alt};};

/* ---------- detay örgüsü ---------- */
const hx=h=>[parseInt(h.slice(1,3),16)/255,parseInt(h.slice(3,5),16)/255,parseInt(h.slice(5,7),16)/255];
const ZINK=hx('#7d8387'),DUNKEL=hx('#2c3034'),GLAS=hx('#39464f'),WEISS=hx('#e9e8e3'),BETON=hx('#b5b2ab'),BALKEN=hx('#4a3322'),KAMIN=[hx('#8a5142'),hx('#6f6a66'),hx('#9b6650')],TUER=['#5b3a26','#3c4a3c','#2f3d4d','#6d6e6c','#e6e4de','#7c2f2a'].map(hx),GEL=['#dfe2e1','#8fa3ad','#c9c2b4','#6f7a80','#b9c7b4','#c48f6a'].map(hx),TOR=['#e9e8e4','#c7c8c6','#7a5a40','#8d9396','#5f6b62'].map(hx),PANEL=hx('#1f2c42');
function Ag(ox,oy){this.ox=ox||0;this.oy=oy||0;this.p=[];this.n=[];this.c=[];}
const sag=p=>p[0]+p[1]+p[2]===p[0]+p[1]+p[2];
Ag.prototype.q=function(a,b,c,d,n,k){if(!sag(a)||!sag(b)||!sag(c)||!sag(d))return;for(const v of [a,b,c,a,c,d]){this.p.push(v[0]-this.ox,v[2],this.oy-v[1]);this.n.push(n[0],n[2],-n[1]);this.c.push(k[0],k[1],k[2]);}};
Ag.prototype.t=function(a,b,c,n,k){if(!sag(a)||!sag(b)||!sag(c))return;for(const v of [a,b,c]){this.p.push(v[0]-this.ox,v[2],this.oy-v[1]);this.n.push(n[0],n[2],-n[1]);this.c.push(k[0],k[1],k[2]);}};
// yönlü kutu: köşe o, birim u (yatay), v (yatay), boylar; alt yüz isteğe bağlı
Ag.prototype.box=function(o,u,v,a,b,z0,z1,k,alt){const P=(s,t,z)=>[o[0]+u[0]*s+v[0]*t,o[1]+u[1]*s+v[1]*t,z],q=this.q.bind(this);q(P(0,0,z0),P(a,0,z0),P(a,0,z1),P(0,0,z1),[-v[0],-v[1],0],k);q(P(a,b,z0),P(0,b,z0),P(0,b,z1),P(a,b,z1),[v[0],v[1],0],k);q(P(0,b,z0),P(0,0,z0),P(0,0,z1),P(0,b,z1),[-u[0],-u[1],0],k);q(P(a,0,z0),P(a,b,z0),P(a,b,z1),P(a,0,z1),[u[0],u[1],0],k);q(P(0,0,z1),P(a,0,z1),P(a,b,z1),P(0,b,z1),[0,0,1],k);if(alt)q(P(0,0,z0),P(a,0,z0),P(a,b,z0),P(0,b,z0),[0,0,-1],k.map(x=>x*.7));};
const inP=(f,x,y)=>{let c=false;for(let i=0,j=f.length-2;i<f.length;j=i,i+=2)if((f[i+1]>y)!==(f[j+1]>y)&&x<(f[j]-f[i])*(y-f[i+1])/(f[j+1]-f[i+1])+f[i])c=!c;return c;};
// L: karodaki binalar (bb hazır) → komşuya taşan detay konmaz
const frei=(L,b,x,y)=>{for(const o of L){if(o===b||x<o.bb[0]||x>o.bb[2]||y<o.bb[1]||y>o.bb[3])continue;for(const f of o.fp)if(inP(f,x,y))return false;}for(const f of b.fp)if(inP(f,x,y))return false;return true;};
A.sus=function(b,G,L,hafif){const bp=b.bp;if(!bp||!b.k)return;const r=facRng(facHash(b.n+'#'+Math.round(b.fp[0][0]*10)+b.h)),c=b.cls,z=b.z,m=facMetrics(b),W=b.k.filter(k=>k.l>1.2).sort((x,y)=>y.l-x.l),wand=c<=3||c===5;
 const pt=(k,s,d,zz)=>[k.ax+k.dx*s+k.dy*d,k.ay+k.dy*s-k.dx*d,zz],nn=k=>[k.dy,-k.dx,0],schild=(k,s0,s1,z0,z1,d,col)=>G.q(pt(k,s0,d,z0),pt(k,s1,d,z0),pt(k,s1,d,z1),pt(k,s0,d,z1),nn(k),col),kasten=(k,s0,s1,d0,d1,z0,z1,col,alt)=>G.box(pt(k,s0,d0,0),[k.dx,k.dy],[k.dy,-k.dx],s1-s0,d1-d0,z0,z1,col,alt);
 const pitched=m.rise>1.2&&!m.flat;
 // oluk: saçak kenarında ince çinko şerit
 if(pitched&&c!==9)for(const k of W){if(k.giebel||k.zm-k.zt>.3||k.l<2)continue;schild(k,-.3,k.l+.3,z+k.zt-.36,z+k.zt-.2,.47,ZINK);}
 // düz çatı: Attika + çatı üstü üniteler
 if(!pitched&&m.area>60&&c!==9&&c!==7)for(const k of W){if(k.zm-k.zt>.2)continue;kasten(k,-.06,k.l+.06,-.2,.06,z+k.zt-.06,z+k.zt+.22,[bp.tint[0]*.78,bp.tint[1]*.78,bp.tint[2]*.78]);}
 if(!pitched&&m.area>220&&c!==9){const f=b.r.reduce((a,q)=>q.length>a.length||(q[2]>a[2])?q:a,b.r[0]);let x=0,y=0;const nf=f.length/3;for(let i=0;i<f.length;i+=3){x+=f[i]/nf;y+=f[i+1]/nf;}const k=W[0];if(k&&b.fp.some(p=>inP(p,x,y))){const zz=z+Math.max(...b.r.filter((_,i)=>inP(b.fp[i],x,y)).map(q=>q[2]),0);G.box([x,y],[k.dx,k.dy],[k.dy,-k.dx],3.4,2.6,zz,zz+2.3,BETON);G.box([x-5*k.dx,y-5*k.dy],[k.dx,k.dy],[k.dy,-k.dx],1.6,1.2,zz,zz+1,ZINK);}}
 if(hafif)return;
 // eğik yüzlerde yerel eksen: saçak yönü + yukarı yön
 const Fl=[];if(pitched)b.r.forEach((f,i)=>{const s=b.nor[i];if(s[2]>.93||s[2]<.45)return;const hl=Math.hypot(s[0],s[1]),up=[-s[0]/hl,-s[1]/hl],qu=[-up[1],up[0]];let a0=1e9,a1=-1e9,u0=1e9,u1=-1e9;for(let k=0;k<f.length;k+=3){const a=f[k]*qu[0]+f[k+1]*qu[1],u=f[k]*up[0]+f[k+1]*up[1];a0=Math.min(a0,a);a1=Math.max(a1,a);u0=Math.min(u0,u);u1=Math.max(u1,u);}Fl.push({f,i,s,up,qu,a0,a1,u0,u1,tan:hl/s[2],z:(x,y)=>f[2]-(s[0]*(x-f[0])+s[1]*(y-f[1]))/s[2]});});
 Fl.sort((p,q)=>(q.a1-q.a0)*(q.u1-q.u0)-(p.a1-p.a0)*(p.u1-p.u0));
 const XY=(F,a,u)=>[F.qu[0]*a+F.up[0]*u,F.qu[1]*a+F.up[1]*u],innen=(F,a,u)=>inP(b.fp[F.i],...XY(F,a,u));
 if(pitched&&(c<=3||c===5)&&Fl.length){const F=Fl[0],br=F.a1-F.a0,ti=F.u1-F.u0;
  // baca: sırtın hemen altında
  const nk=m.area>260?2:1;for(let i=0;i<nk;i++){const a=F.a0+br*(nk===2?[.27,.72][i]:.3+.4*r()),u=F.u1-.9-.5*r();if(innen(F,a,u)){const p=XY(F,a,u),zz=z+F.z(...p);G.box(p,F.qu,F.up,.62,.5,zz-.6,zz+1.15+.4*r(),KAMIN[Math.floor(r()*3)]);G.box([p[0]-.05*F.qu[0]-.05*F.up[0],p[1]-.05*F.qu[1]-.05*F.up[1]],F.qu,F.up,.72,.6,zz+1.25,zz+1.35,ZINK);}}
  // Gaube / çatı penceresi / panel
  for(const Q of Fl.slice(0,2)){const B=Q.a1-Q.a0,T=Q.u1-Q.u0;if(B<6||T<3.4)continue;const v=r();
   if(v<.42&&Q.tan>.55){const ng=Math.min(5,Math.max(1,Math.floor(B/4.6))),gb=1.5+.7*r(),gh=1.35,cw=r()<.5?bp.tint:hx('#8b8f90');for(let i=0;i<ng;i++){const a=Q.a0+B*(i+.5)/ng,u=Q.u0+Math.min(1.25,T*.28),hp=XY(Q,a,u),z0=z+Q.z(...hp),ob=Math.min(u+(gh+.25)/Math.max(.35,Q.tan-.18),Q.u1-.3);if(!innen(Q,a-gb/2-.2,u)||!innen(Q,a+gb/2+.2,u)||!innen(Q,a,ob))continue;
      const P=(s,t,zz)=>{const q=XY(Q,a+s,t);return [q[0],q[1],zz];},zo=z+Q.z(...XY(Q,a,ob)),f=[-Q.up[0],-Q.up[1],0],s=gb/2;G.q(P(-s,u,z0-.1),P(s,u,z0-.1),P(s,u,z0+gh),P(-s,u,z0+gh),f,cw);
      const g=.14,e=u-.02;G.q(P(-s+g,e,z0+.22),P(s-g,e,z0+.22),P(s-g,e,z0+gh-.14),P(-s+g,e,z0+gh-.14),f,WEISS);const e2=u-.035;G.q(P(-s+g+.08,e2,z0+.3),P(-.04,e2,z0+.3),P(-.04,e2,z0+gh-.22),P(-s+g+.08,e2,z0+gh-.22),f,GLAS);G.q(P(.04,e2,z0+.3),P(s-g-.08,e2,z0+.3),P(s-g-.08,e2,z0+gh-.22),P(.04,e2,z0+gh-.22),f,GLAS);
      for(const d of [-1,1])G.t(P(d*s,u,z0-.05),P(d*s,u,z0+gh),P(d*s,ob,zo+.03),[Q.qu[0]*d,Q.qu[1]*d,0],cw);const o=.16;G.q(P(-s-o,u-.22,z0+gh-.02),P(s+o,u-.22,z0+gh-.02),P(s+o,ob,zo+.06),P(-s-o,ob,zo+.06),[0,0,1],b.rt?b.rt.map(x=>x*.92):[.45,.34,.3]);}}
   else if(v<.72){const ng=Math.min(6,Math.floor(B/3.4));for(let i=0;i<ng;i++){if(r()<.35)continue;const a=Q.a0+B*(i+.5)/ng,u=Q.u0+T*.45;if(!innen(Q,a-.5,u)||!innen(Q,a+.5,u+1.1))continue;const P=(s,t,d)=>{const q=XY(Q,a+s,u+t);return [q[0]+Q.s[0]*d,q[1]+Q.s[1]*d,z+Q.z(...q)+Q.s[2]*d];};G.q(P(-.45,0,.05),P(.45,0,.05),P(.45,.95,.05),P(-.45,.95,.05),Q.s,DUNKEL);G.q(P(-.36,.08,.07),P(.36,.08,.07),P(.36,.87,.07),P(-.36,.87,.07),Q.s,GLAS);}}
   else if(v>.84&&-Q.up[1]>.2){const w=Math.min(B-1.6,8),t=Math.min(T-1.4,3.6);if(w>2.5&&t>1.5){const a=(Q.a0+Q.a1)/2-w/2,u=Q.u0+.8;if(innen(Q,a,u)&&innen(Q,a+w,u)&&innen(Q,a,u+t)&&innen(Q,a+w,u+t)){const P=(s,tt)=>{const q=XY(Q,a+s,u+tt);return [q[0]+Q.s[0]*.12,q[1]+Q.s[1]*.12,z+Q.z(...q)+Q.s[2]*.12];};const nx=Math.round(w/1.05);for(let i=0;i<nx;i++)G.q(P(i*w/nx+.03,0),P((i+1)*w/nx-.03,0),P((i+1)*w/nx-.03,t),P(i*w/nx+.03,t),Q.s,PANEL);}}}
  }}
 // evin kapısı: en uzun boş duvarda basamak + kapı + sundurma
 if((c<=1||c===2)&&bp.n>0){for(const k of W.slice(0,4)){if(k.zt<2.6||k.l<3)continue;const nb=Math.max(1,Math.round(k.l/bp.bay)),bw=k.l/nb,i=Math.floor(nb/2),s=(nb>1?i*bw:k.l/2);if(!frei(L,b,...pt(k,s,1.6,0))||s<.8||s>k.l-.8)continue;const zg=z+Math.max(0,hAt(...pt(k,s,.5,0).slice(0,2))-z);if(zg-z>1.6)continue;schild(k,s-.72,s+.72,zg,zg+2.35,.035,WEISS);schild(k,s-.5,s+.5,zg+.12,zg+2.2,.06,TUER[Math.floor(r()*6)]);schild(k,s-.22,s+.22,zg+1.25,zg+2.0,.075,GLAS);kasten(k,s-.95,s+.95,0,1,zg-.3,zg+.14,BETON);if(r()<.7)kasten(k,s-1.05,s+1.05,0,1.15,zg+2.5,zg+2.6,r()<.5?ZINK:WEISS,true);break;}}
 // balkonlar: apartman blokları
 if(c<=2&&(m.area>150&&m.E>8)&&bp.n>1){let n=0;for(const k of W.slice(0,4)){if(n>=2||k.l<8||k.zt<7)continue;if(r()<.25)continue;if(!frei(L,b,...pt(k,k.l*.25,1.9,0))||!frei(L,b,...pt(k,k.l*.75,1.9,0)))continue;n++;const nb=Math.max(1,Math.round(k.l/bp.bay)),bw=k.l/nb,st=nb>7?3:2,off=Math.floor(r()*st),gc=GEL[Math.floor(r()*GEL.length)],br=Math.min(2.9,bw*.96),tf=1.25+.3*r(),fl=Math.min(bp.n,Math.floor((k.zt-bp.gr)/bp.fl));
   for(let i=off;i<nb;i+=st)for(let f=1;f<fl;f++){const s=(i+.5)*bw,zz=z+bp.gr+f*bp.fl;kasten(k,s-br/2,s+br/2,0,tf,zz-.16,zz,BETON,true);schild(k,s-br/2,s+br/2,zz+.04,zz+.98,tf-.03,gc);for(const d of [-1,1]){const a=pt(k,s+d*(br/2-.03),.02,zz+.04),e=pt(k,s+d*(br/2-.03),tf-.03,zz+.04);G.q(a,e,[e[0],e[1],zz+.98],[a[0],a[1],zz+.98],[k.dx*d,k.dy*d,0],gc);}}}}
 // garaj kapısı, ahır ve salon kapıları
 if(c===7||c===4||c===8){const hi=c===7?2.15:3.6,br=c===7?2.4:c===8?3:3.8;for(const k of (c===7?W.slice().sort((x,y)=>Math.abs(x.l-3)-Math.abs(y.l-3)):W).slice(0,3)){if(k.l<br+.3||k.zt<hi+.1)continue;if(!frei(L,b,...pt(k,k.l/2,2,0)))continue;const col=c===8?BALKEN:TOR[Math.floor(r()*TOR.length)],n=c===7?Math.min(3,Math.floor(k.l/2.9))||1:Math.min(5,Math.floor(k.l/9))||1;for(let i=0;i<n;i++){const s=k.l*(i+.5)/n,zg=z+Math.max(0,hAt(...pt(k,s,.5,0).slice(0,2))-z);if(zg-z>1.2)continue;schild(k,s-br/2,s+br/2,zg,zg+hi,.04,col);for(let j=1;j<5;j++)schild(k,s-br/2,s+br/2,zg+hi*j/5-.02,zg+hi*j/5+.02,.05,col.map(x=>x*.75));}break;}
  // kör salon: üstte pencere şeridi, sac derzleri
  if(c===4&&bp.blind)for(const k of W){if(k.l<8||k.zt<4.5)continue;schild(k,.8,k.l-.8,z+k.zt-1.7,z+k.zt-.75,.05,GLAS);const n=Math.floor(k.l/4);for(let i=1;i<n;i++)schild(k,k.l*i/n-.04,k.l*i/n+.04,z,z+k.zt-.1,.06,bp.tint.map(x=>x*.8));}}
 // kilise: dar yüksek kemerli pencereler
 if(c===6)for(const k of W){if(k.l<4||k.zt<4)continue;const turm=k.zt>18&&k.l<12,n=turm?1:Math.max(1,Math.floor(k.l/4.2)),h0=turm?k.zt-6:k.zt*.3,h1=turm?k.zt-2.6:k.zt*.78;for(let i=0;i<n;i++){const s=k.l*(i+.5)/n,w=turm?.8:.62;schild(k,s-w-.15,s+w+.15,z+h0-.15,z+h1,.04,SAND_);schild(k,s-w,s+w,z+h0,z+h1,.07,DUNKEL);for(const [q,col,e] of [[w+.15,SAND_,.04],[w,DUNKEL,.07]])for(let j=0;j<6;j++){const a0=Math.PI*j/6,a1=Math.PI*(j+1)/6;G.t(pt(k,s,e,z+h1),pt(k,s-Math.cos(a1)*q,e,z+h1+Math.sin(a1)*q),pt(k,s-Math.cos(a0)*q,e,z+h1+Math.sin(a0)*q),nn(k),col);}}}
 // Fachwerk: eski köy evleri
 if(bp.alt&&bp.fw)for(const k of W){if(k.l<3||k.zt<4)continue;const z0=z+Math.min(3,k.zt*.45),z1=z+k.zt-.08,d=.05,bk=(s0,y0,s1,y1,w)=>{const l=Math.hypot(s1-s0,y1-y0),ux=-(y1-y0)/l*w/2,uy=(s1-s0)/l*w/2;G.q(pt(k,s0-ux,d,y0-uy),pt(k,s1-ux,d,y1-uy),pt(k,s1+ux,d,y1+uy),pt(k,s0+ux,d,y0+uy),nn(k),BALKEN);};
   const n=Math.max(2,Math.round(k.l/(bp.bay))),bw=k.l/n;for(const y of [z0,(z0+z1)/2+.1,z1])bk(0,y,k.l,y,.2);for(let i=0;i<=n;i++)bk(Math.min(k.l-.1,Math.max(.1,i*bw)),z0,Math.min(k.l-.1,Math.max(.1,i*bw)),z1,.18);bk(.1,z0,bw*.45,z1,.15);bk(k.l-.1,z0,k.l-bw*.45,z1,.15);
   if(k.giebel){const H=k.zm-k.zt;for(let y=1.1;y<H-.6;y+=1.35){const e=k.l/2*(1-y/H);bk(k.l/2-e,z1+y,k.l/2+e,z1+y,.17);}bk(k.l/2,z1,k.l/2,z+k.zm-.3,.17);for(const q of [-1,1]){bk(k.l/2+q*k.l*.22,z1,k.l/2+q*k.l*.22,z1+H*.5,.16);bk(k.l/2+q*k.l*.06,z1,k.l/2+q*k.l*.2,z1+H*.45,.14);}}}
 // sundurma direkleri
 if(c===9)for(const k of W){const n=Math.max(1,Math.round(k.l/5));for(let i=0;i<n;i++){const p=pt(k,k.l*i/n+.1,-.15,0);G.box(p,[1,0],[0,1],.12,.12,z,z+k.zt,ZINK);}schild(k,0,k.l,z+k.zt-.25,z+k.zt,.02,ZINK);}};
const SAND_=hx('#cdbb95');A.Ag=Ag;
return A;})();
