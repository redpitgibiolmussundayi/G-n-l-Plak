// Ana menü (giriş ekranı). multiplayer.js'teki #mpGiris kabını kullanır; oradaki kart (isim, oda kur/katıl) "Online" sayfasıdır.
// Hikâye → giriş sahnesi oynar · Serbest dolaş → sahne atlanır. Menü açıkken ara sahne başlamaz (cutscene.js). Görseller: assets/menu/ (Eren'in resimleri).
(function(){
const g=MP.giris;if(!g||!document.body.contains(g.G))return;const {G,K,inp,bas}=g;
const st=document.createElement('style');st.textContent=`
#mpGiris{display:block;padding:0;overflow:hidden;background:#0d1220 url(assets/menu/giris_1920.webp) 42% 18%/cover no-repeat}
#amPerde{position:absolute;inset:0;background:linear-gradient(90deg,rgba(10,13,22,.8),rgba(10,13,22,.45) 27%,rgba(10,13,22,0) 48%)}
#amSol{position:absolute;left:calc(clamp(18px,4vw,64px) + env(safe-area-inset-left));top:0;bottom:0;width:min(300px,78vw);display:flex;flex-direction:column;justify-content:center;gap:clamp(12px,4vh,34px)}
#amAd{font:700 clamp(40px,11vh,76px)/.9 BarlowC,sans-serif;color:#fff}#amAd small{display:block;font:600 .4em/1.1 BarlowC,sans-serif;color:var(--sari);margin-top:.22em}
#amL{display:flex;flex-direction:column}
#amL button{all:unset;box-sizing:border-box;cursor:pointer;min-height:clamp(44px,7vh,52px);display:flex;align-items:center;padding:0 16px;font:600 clamp(19px,3.3vh,23px) BarlowC,sans-serif;color:#e8ebf5;border-left:4px solid rgba(255,255,255,.2);touch-action:manipulation;text-shadow:0 1px 6px rgba(0,0,0,.6)}
#amL button:hover{color:#fff;border-left-color:#fff}
#amL button.sec{border-left-color:var(--sari);color:var(--sari)}
#amL button:focus-visible{outline:2px solid var(--sari);outline-offset:-2px}
#amSag{position:absolute;right:calc(clamp(14px,4vw,64px) + env(safe-area-inset-right));top:0;bottom:0;width:min(400px,54vw);display:flex;overflow-y:auto;padding:14px 0;pointer-events:none}
#amSag>*{pointer-events:auto}#amSag>[hidden]{display:none}
#mpKart,.amK{width:100%;margin:auto;background:rgba(13,18,32,.95);border:1px solid #28324c;border-radius:14px;padding:20px;color:#f3f4f8}
.amK h2,#mpKart h2{font:700 27px BarlowC,sans-serif;letter-spacing:0;margin-bottom:10px}#mpKart .et{display:none}#mpKart p{color:#c3cbe0}
.amK table{width:100%;font-size:14px;border-collapse:collapse}.amK td{padding:6px 4px;border-top:1px solid rgba(214,222,245,.12)}.amK tr:first-child td{border:0}
.amK p{font-size:14px;line-height:1.45;color:#c3cbe0;margin-top:10px}.amK .gr{display:flex;gap:8px;margin-top:8px}.amK .gr .mpB{flex:1}.amK .gr .sec{background:#ffd02e;color:#0d1220;border-color:#ffd02e}
.amX{display:none;float:right;width:44px;height:44px;margin:-10px -10px 0 0;background:none;border:0;color:#f3f4f8;font-size:20px;cursor:pointer}
#amAlt{position:absolute;right:calc(clamp(14px,4vw,64px) + env(safe-area-inset-right));bottom:calc(14px + env(safe-area-inset-bottom));font-size:13px;color:#e8ebf5;text-shadow:0 1px 4px #000}
body.touch #amAlt kbd,body.touch #amAlt .tus{display:none}
#mpGiris.sayfa #amAlt{visibility:hidden}
@media(max-width:1000px){#mpGiris{background-image:url(assets/menu/giris_1280.webp)}}
@media(max-height:440px){#amAd{font-size:36px}#amSol{gap:8px}#mpKart,.amK{padding:12px 16px}.amK td{padding:3px 4px;font-size:13px}.amK h2,#mpKart h2{font-size:21px;margin-bottom:5px}}
@media(max-width:620px){#mpGiris{background-position:45% 0}#amPerde{background:linear-gradient(0deg,rgba(10,13,22,.94) 30%,rgba(10,13,22,0) 72%)}#amSol{justify-content:flex-end;padding-bottom:calc(54px + env(safe-area-inset-bottom))}#amSag{left:14px;right:14px;width:auto}.amX{display:block}#mpGiris.sayfa #amSol{visibility:hidden}}
@media(prefers-reduced-motion:no-preference){#amL button{transition:color .15s,border-color .15s}}`;document.head.appendChild(st);
const mk=(t,id,par,txt)=>{const e=document.createElement(t);if(id)e.id=id;if(txt!=null)e.textContent=txt;if(par)par.appendChild(e);return e;};
const perde=mk('div','amPerde',G),sol=mk('div','amSol',G),sag=mk('div','amSag',G),ad=mk('h1','amAd',sol,'Stuttgart'),L=mk('nav','amL',sol);mk('small','',ad,'Open World');L.setAttribute('aria-label','Ana menü');
const alt=mk('div','amAlt',G);alt.innerHTML='<span class="tus"><kbd>↑</kbd> <kbd>↓</kbd> seç &nbsp; <kbd>Enter</kbd> aç &nbsp; </span>';mk('span','',alt,'Kapalı beta'+(window.SURUM?' · '+SURUM:''));
// sayfalar
K.querySelector('h2').textContent='Online';sag.appendChild(K);
const AY=mk('div','',sag);AY.className='amK';mk('h2','',AY,'Ayarlar');mk('div','',AY,'Grafik');const gr=mk('div','',AY);gr.className='gr';
const KA=[['low','Düşük'],['medium','Orta'],['high','Yüksek']].map(([v,t])=>{const b=mk('button','',gr,t);b.className='mpB';b.onclick=()=>{__settings.quality=v;if(window.__applySettings)__applySettings();boya();};return [v,b];}),boya=()=>{for(const [v,b] of KA){b.classList.toggle('sec',__settings.quality===v);b.setAttribute('aria-pressed',__settings.quality===v);}};
mk('p','',AY,'Oyun takılırsa Düşük seç. Diğer ayarlar oyunda Harita menüsünde.');
const KO=mk('div','',sag);KO.className='amK';mk('h2','',KO,'Kontroller');
if(typeof TOUCH!=='undefined'&&TOUCH.on){const t=mk('table','',KO);for(const [a,b] of [['Sol çubuk','Yürü, koş, arabayı sür'],['Ekranı sürükle','Kamerayı döndür'],['İki parmak','Yakınlaştır, uzaklaştır'],['Zıpla / araba düğmesi','Sağ altta'],['Mini haritaya dokun','Harita ve menü']]){const r=mk('tr','',t);mk('td','',r,a);mk('td','',r,b);}}
else{const t=document.querySelector('#help table,#hmKon table');if(t)KO.appendChild(t.cloneNode(true));}
const SY={online:K,ayar:AY,kontrol:KO},kapat=()=>ac(null);for(const k in SY){const x=mk('button','',null,'✕');x.className='amX';x.setAttribute('aria-label','Kapat');x.onclick=kapat;SY[k].prepend(x);}
function ac(k){for(const a in SY)SY[a].hidden=a!==k;G.classList.toggle('sayfa',!!k);for(const b of L.children){b.classList.toggle('sec',!!k&&b.dataset.k===k);if(SY[b.dataset.k])b.setAttribute('aria-expanded',b.dataset.k===k);}if(k==='ayar')boya();}
const ss={hikaye(){MP.gir();},serbest(){if(typeof CUTSCENE!=='undefined')CUTSCENE.iptal();MP.gir();}};
for(const [k,t] of [['hikaye','Hikâye'],['serbest','Serbest dolaş'],['online','Online'],['ayar','Ayarlar'],['kontrol','Kontroller']]){const b=mk('button','',L,t);b.type='button';b.dataset.k=k;b.onclick=()=>ss[k]?ss[k]():ac(b.classList.contains('sec')?null:k);}
G.addEventListener('keydown',e=>{if(e.key==='Escape'){const b=L.querySelector('.sec');ac(null);(b||L.children[0]).focus();return;}if(e.key!=='ArrowDown'&&e.key!=='ArrowUp'||e.target.tagName==='INPUT')return;e.preventDefault();const B=[...L.children],i=B.indexOf(document.activeElement);B[i<0?0:(i+(e.key==='ArrowDown'?1:B.length-1))%B.length].focus();});
ac(/[?&]oda=/.test(location.search)?'online':null);   // davet linki doğrudan Online sayfasını açar
if(!(typeof TOUCH!=='undefined'&&TOUCH.on)&&document.activeElement===document.body){addEventListener('keydown',function f(e){if(!G.isConnected)return removeEventListener('keydown',f,true);if(!G.contains(document.activeElement)&&/^(Arrow(Up|Down)|Enter|Tab)$/.test(e.key)){e.preventDefault();e.stopImmediatePropagation();L.children[0].focus();}},true);}
})();
