// Stuttgart Open World — yön tabelaları (Wegweiser): 45 gerçek tabela, fotoğraflardan yeniden çizildi (tools/yol/wegweiser → assets/textures/wegweiser/*.png, data/wegweiser.json).
// Her tabela kendi küçük dokusuyla tek çizim; doku sadece yaklaşınca yüklenir. VARSAYIM: levha ölçüleri (harf boyundan) ve 14 m ileri mesafe. Kapatmak: ?nowegweiser
(function(){
'use strict';
if(/[?&]nowegweiser/.test(location.search))return;
const W=window.WEGWEISER={n:0,L:[]},root=new THREE.Group();root.name='wegweiser';scene.add(root);const yk=new THREE.TextureLoader(),EX=window.MAP_EXT,GR=EX.grid;
const metal=new THREE.MeshLambertMaterial({color:0x8b9094}),sirtM=new THREE.MeshLambertMaterial({color:0x73787c});
const cid=(x,y)=>(Math.floor((x-GR.x0)/GR.cell)+(GR.i0||0))+'_'+(Math.floor((GR.y1-y)/GR.cell)+(GR.j0||0)),core=(x,y)=>x>X0&&x<X1&&y>Y0&&y<Y1;
const hazir=(x,y)=>core(x,y)||!!(EXT_WORLD.chunks&&EXT_WORLD.chunks.get(cid(x,y))||{}).h;
function kur(o){const h=o.a*Math.PI/180,fx=Math.sin(h),fy=Math.cos(h),rx=fy,ry=-fx;   // f: sürüş yönü, r: sürücünün sağı; levha yüzü -f'ye bakar
 const ON={p:[],n:[],u:[]},ME={p:[],n:[]},SI={p:[],n:[]};let z=hAt(o.x,o.y);
 const nk=(s,d,t)=>[o.x+rx*s+fx*d,o.y+ry*s+fy*d,t],ek=(H,a,b,c,e,n,uv)=>{for(const [q,i] of [[a,0],[b,1],[c,2],[a,0],[c,2],[e,3]]){H.p.push(q[0],q[2],-q[1]);H.n.push(n[0],n[2],-n[1]);if(uv)H.u.push(uv[i][0],uv[i][1]);}};
 const kutu=(H,s0,s1,d0,d1,t0,t1)=>{const v=(i,j,k)=>nk(i?s1:s0,j?d1:d0,k?t1:t0),R=[rx,ry,0],F=[fx,fy,0],m=a=>a.map(q=>-q);
  ek(H,v(0,0,0),v(1,0,0),v(1,0,1),v(0,0,1),m(F));ek(H,v(1,1,0),v(0,1,0),v(0,1,1),v(1,1,1),F);ek(H,v(0,1,0),v(0,0,0),v(0,0,1),v(0,1,1),m(R));ek(H,v(1,0,0),v(1,1,0),v(1,1,1),v(1,0,1),R);ek(H,v(0,0,1),v(1,0,1),v(1,1,1),v(0,1,1),[0,0,1]);ek(H,v(0,1,0),v(1,1,0),v(1,0,0),v(0,0,0),[0,0,-1]);};
 const boru=(s,d,R,t0,t1)=>{for(let i=0;i<10;i++){const a=i*Math.PI/5,b=a+Math.PI/5,m=a+Math.PI/10,A=[Math.cos(a)*R,Math.sin(a)*R],B=[Math.cos(b)*R,Math.sin(b)*R],n=[rx*Math.cos(m)+fx*Math.sin(m),ry*Math.cos(m)+fy*Math.sin(m),0];ek(ME,nk(s+A[0],d+A[1],t0),nk(s+B[0],d+B[1],t0),nk(s+B[0],d+B[1],t1),nk(s+A[0],d+A[1],t1),n);}};
 const lev=(l,s,t)=>{const w=l.w/200,H=l.h/100,[u0,v0,u1,v1]=l.uv,uv=[[u0,1-v1],[u1,1-v1],[u1,1-v0],[u0,1-v0]],d=-.13,b=[-fx,-fy,0];ek(ON,nk(s-w,d,t),nk(s+w,d,t),nk(s+w,d,t+H),nk(s-w,d,t+H),b,uv);
  const q=.012;if(l.ok||l.bg==='301'){const T=l.bg==='301'?[[-w,t],[w,t],[0,t+H]]:l.ok==='sol'?[[-w,t+H/2],[-w+w*.38,t],[w,t],[w,t+H],[-w+w*.38,t+H]]:[[w,t+H/2],[w-w*.38,t+H],[-w,t+H],[-w,t],[w-w*.38,t]];for(let i=1;i<T.length-1;i++){const A=nk(s+T[0][0],d+q,T[0][1]),B=nk(s+T[i][0],d+q,T[i][1]),C=nk(s+T[i+1][0],d+q,T[i+1][1]);for(const e of [A,C,B]){SI.p.push(e[0],e[2],-e[1]);SI.n.push(fx,0,-fy);}}}
  else kutu(SI,s-w+.012,s+w-.012,d+.004,d+.03,t+.012,t+H-.012);
  if(H>.25)for(const k of [.2,.8])kutu(ME,s-w*.8,s+w*.8,d+.03,d+.06,t+H*k-.02,t+H*k+.02);};
 const G=.03;
 if(o.tasi==='kopru'){const A=o.l.filter(l=>!l.yan&&l.ust===undefined),Y=o.l.filter(l=>l.yan),U=o.l.filter(l=>l.ust!==undefined),sg=(o.sag||6)+.9,sl=-(o.sol||6)-.9,t=z+4.5,K=[];let s=.6;for(const l of A){lev(l,s,t);K.push([s,l]);}let e=s-(A[0]?A[0].w/200:0)-.35;for(const l of Y){lev(l,e-l.w/200,t);K.push([e-l.w/200,l]);e-=l.w/100+.35;}
  for(const l of U){const k=K[l.ust]||K[0],yn=l.ust?-1:1;lev(l,k[0]+yn*(k[1].w-l.w)/200,t+k[1].h/100+G);}
  const ty=t+.55;kutu(ME,sl,sg,-.06,.24,ty,ty+.35);for(const [s2] of [[sl],[sg]]){const p=nk(s2,.1,0),zz=hAt(p[0],p[1]);boru(s2,.1,.16,zz-.4,ty+.35);}}
 else if(o.tasi==='kiris'){const l=o.l[0];z=typeof PLANIE_TUNNEL!=='undefined'&&PLANIE_TUNNEL.roadZ?PLANIE_TUNNEL.roadZ(0)+4.75:z+4.5;lev(l,0,z);}
 else{const H=o.l.reduce((a,l)=>a+l.h/100+G,-G),top=z+2.25+H;let t=top;for(const l of o.l){t-=l.h/100;lev(l,(l.dx||0)/100,t);t-=G;}
  if(o.tasi==='kafes'){for(const s of [-.2,.2])boru(s,0,.045,z-.4,top);for(let y=.4;y<H+2;y+=.55)kutu(ME,-.2,.2,-.02,.02,z+y,z+y+.04);}
  else{const gen=Math.max(...o.l.map(l=>l.w))/100*H;boru(0,0,gen>3?.09:gen>1.2?.07:.045,z-.4,top+.04);}}
 const g=new THREE.Group(),mk=(H,m)=>{if(!H.p.length)return;const b=new THREE.BufferGeometry();b.setAttribute('position',new THREE.Float32BufferAttribute(H.p,3));b.setAttribute('normal',new THREE.Float32BufferAttribute(H.n,3));if(H.u)b.setAttribute('uv',new THREE.Float32BufferAttribute(H.u,2));const e=new THREE.Mesh(b,m);e.matrixAutoUpdate=false;e.userData.sabit=true;g.add(e);};
 const tx=yk.load('assets/textures/wegweiser/'+o.id+'.png');tx.encoding=THREE.sRGBEncoding;tx.anisotropy=8;   // yansıtıcı folyo: gece de hafif okunur
 mk(ON,new THREE.MeshLambertMaterial({map:tx,alphaTest:.5,emissive:0xffffff,emissiveMap:tx,emissiveIntensity:.1}));mk(ME,metal);mk(SI,sirtM);g.name='wegweiser-'+o.id;root.add(g);W.n++;return g;}
fetch('data/wegweiser.json').then(r=>r.json()).then(j=>{W.L=j.s.filter(o=>o.id!=='T011');   // T011: Planie tünelinde aynı tabela schlossplatz.js'te zaten var
 setInterval(()=>{if(typeof P==='undefined')return;for(const o of W.L){const d=Math.hypot(o.x-P.x,o.y-P.y);if(d<320&&!o.g&&hazir(o.x,o.y))o.g=kur(o);if(o.g)o.g.visible=d<380;}},500);}).catch(e=>console.warn('wegweiser',e));
})();
