// Sorun bildir (N tuşu / telefonda ⚑ düğmesi): haritadaki hatayı yerinde işaretle, listeyi tek seferde kopyala.
// Kayıt: {t tür, n not, x,y,z oyuncu, bx,by bakılan yer, yon derece, s semt, d zaman, v sürüm} → localStorage 'sow_sorun'. Kimseye gönderilmez.
const SORUN=(function(){
const KEY='sow_sorun',TUR=['Şantiye','Bozuk yol','Tünel yok','Yanlış bina','Eksik şey','Diğer'];
let L=[],tur=TUR[0],acik=false,yer=null;try{const j=JSON.parse(localStorage.getItem(KEY));if(Array.isArray(j))L=j;}catch(e){}
const yazL=()=>{try{localStorage.setItem(KEY,JSON.stringify(L));return true;}catch(e){return false;}};
const st=document.createElement('style');st.textContent=`#srnB{left:calc(124px + env(safe-area-inset-left));top:calc(10px + env(safe-area-inset-top))}
#srn{position:fixed;inset:0;z-index:80;display:none;align-items:center;justify-content:center;background:rgba(5,8,16,.55);font:500 15px Barlow,system-ui,sans-serif;color:#f3f4f8}#srn.ac{display:flex}
#srn .k{box-sizing:border-box;width:min(560px,calc(100vw - 24px - env(safe-area-inset-left) - env(safe-area-inset-right)));max-height:calc(100vh - 16px);max-height:calc(100dvh - 16px);overflow-y:auto;background:#0d1220;border:1px solid #28324c;border-radius:14px;padding:14px 16px;-webkit-overflow-scrolling:touch}
#srn .u{display:flex;justify-content:space-between;align-items:center;gap:10px}#srn b{font-size:18px}#srn .y{color:#aeb6cc;font-size:14px;margin:2px 0 10px}
#srn button{font:600 15px Barlow,system-ui,sans-serif;min-height:44px;border-radius:10px;border:1px solid #33405f;background:#1a2238;color:#f3f4f8;padding:0 14px;cursor:pointer}#srn button:focus-visible,#srn input:focus-visible{outline:2px solid #ffd02e;outline-offset:2px}
#srn .t{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}#srn .t button{padding:0 6px}#srn .t [aria-pressed=true],#srn .ana{background:#ffd02e;color:#0d1220;border-color:#ffd02e}
#srn .s{display:flex;gap:6px;margin-top:8px}#srn input{flex:1;min-width:0;box-sizing:border-box;min-height:44px;font:500 16px Barlow,system-ui,sans-serif;background:#070a14;color:#f3f4f8;border:1px solid #33405f;border-radius:10px;padding:0 12px;-webkit-user-select:text;user-select:text}
#srn ol{list-style:none;margin:10px 0 0;padding:0}#srn li{display:flex;align-items:center;gap:8px;border-top:1px solid #222b44;padding:4px 0}#srn li span{flex:1;min-width:0;overflow-wrap:anywhere}#srn li small{color:#aeb6cc;display:block}
body.cut #srnB,body.adm #srnB,body.hrt #srnB{display:none!important}`;document.head.appendChild(st);
const mk=(t,x,p,c)=>{const e=document.createElement(t);if(x)e.textContent=x;if(c)e.className=c;if(p)p.appendChild(e);return e;};
const el=mk('div','',document.body);el.id='srn';el.setAttribute('role','dialog');el.setAttribute('aria-label','Sorun bildir');
const K=mk('div','',el,'k'),u=mk('div','',K,'u');mk('b','Sorun bildir',u);mk('button','Kapat',u).onclick=()=>ac(false);
const nerede=mk('div','',K,'y'),T=mk('div','',K,'t');
for(const t of TUR){const b=mk('button',t,T);b.onclick=()=>{tur=t;sec();};}
const sec=()=>{for(const b of T.children)b.setAttribute('aria-pressed',b.textContent===tur);};
const s=mk('div','',K,'s'),not=mk('input','',s);not.maxLength=160;not.placeholder='Kısa not (istersen)';not.setAttribute('aria-label','Kısa not');
mk('button','Kaydet',s,'ana').onclick=kaydet;
const alt=mk('div','',K,'s'),kop=mk('button','',alt);kop.style.flex='1';kop.onclick=kopyala;const ol=mk('ol','',K);
for(const ev of ['keydown','keyup'])el.addEventListener(ev,e=>{e.stopPropagation();if(ev==='keydown'){if(e.key==='Escape')ac(false);else if(e.key==='Enter'&&e.target===not&&!e.isComposing)kaydet();}});
// ekranın ortasının araziye değdiği yer (binaları saymaz); 400 m içinde değmezse null
function bak(){const d=new THREE.Vector3();camera.getWorldDirection(d);const c=camera.position;for(let r=2;r<400;r+=r<60?1:4){const x=c.x+d.x*r,y=-(c.z+d.z*r);if(c.y+d.y*r<hAt(x,y))return [x,y];}return null;}
function al(){const d=new THREE.Vector3();camera.getWorldDirection(d);const b=bak(),m=HARITA.semt(P.x,P.y),kam=typeof MOD!=='undefined'&&MOD.kam&&MOD.kp;
 return {x:+P.x.toFixed(1),y:+P.y.toFixed(1),z:+(kam?MOD.kp.y:hero.position.y).toFixed(1),bx:b&&+b[0].toFixed(1),by:b&&+b[1].toFixed(1),yon:Math.round((Math.atan2(d.x,-d.z)*180/Math.PI+360)%360),s:m.n};}
function kaydet(){L.push(Object.assign({t:tur,n:not.value.trim(),d:new Date().toISOString().slice(0,16),v:window.SURUM||''},yer));const ok=yazL();not.value='';not.blur();ac(false);toast(ok?'Kaydedildi':'Kaydedilemedi',ok?tur+' · listede '+L.length+' sorun var':'Tarayıcı kayda izin vermiyor, listeyi şimdi kopyala');}
const metin=()=>'Stuttgart sorun listesi ('+L.length+')\n'+L.map((o,i)=>`${i+1}. ${o.t}${o.n?': '+o.n:''} | ${o.s} | yer ${o.x},${o.y},${o.z} | bakılan ${o.bx==null?'-':o.bx+','+o.by} | yön ${o.yon}°${o.v?' | sürüm '+o.v:''}`).join('\n');
function kopyala(){const y=metin(),ok=()=>{kop.textContent='Kopyalandı, sohbete yapıştır';setTimeout(ciz,2500);},el2=()=>{const t=document.createElement('textarea');t.value=y;t.style.cssText='position:fixed;top:0;opacity:0';K.append(t);t.select();t.setSelectionRange(0,y.length);let o=false;try{o=document.execCommand('copy');}catch(e){}t.remove();if(o)ok();else kop.textContent='Kopyalanamadı';};
 if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(y).then(ok,el2);else el2();}
function ciz(){kop.textContent='Hepsini kopyala ('+L.length+')';alt.style.display=L.length?'':'none';ol.textContent='';
 for(let i=L.length-1;i>=0;i--){const o=L[i],li=mk('li','',ol),sp=mk('span',(i+1)+'. '+o.t+(o.n?': '+o.n:''),li);mk('small',o.s,sp);const b=mk('button','Sil',li);b.setAttribute('aria-label',(i+1)+'. sorunu sil');b.onclick=()=>{if(b.dataset.e){L.splice(i,1);yazL();ciz();}else{b.dataset.e=1;b.textContent='Emin misin?';}};}}
function ac(v){if(v===acik)return;if(v){if(document.body.classList.contains('cut')||document.body.classList.contains('hrt')||document.body.classList.contains('adm')||document.getElementById('mpGiris'))return;for(const k in keys)keys[k]=false;if(document.exitPointerLock&&document.pointerLockElement)document.exitPointerLock();yer=al();nerede.textContent='Yerin: '+yer.s+'. Sorunu ekranın ortasına alıp işaretlersen daha kolay bulunur.';sec();ciz();}
 acik=v;el.classList.toggle('ac',v);if(!v&&el.contains(document.activeElement))document.activeElement.blur();}
addEventListener('keydown',e=>{if(e.code==='KeyN'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!/^(INPUT|TEXTAREA)$/.test((document.activeElement||{}).tagName||'')){e.preventDefault();ac(true);}});
if(typeof TOUCH!=='undefined'&&TOUCH.on){const b=mk('button','⚑ Sorun',document.body,'tb');b.id='srnB';b.onclick=()=>{ac(true);b.blur();};}
return {ac,metin,get liste(){return L;}};
})();
