// Ana menü (giriş ekranı). multiplayer.js'teki #mpGiris kabını kullanır; oradaki kart (isim, oda kur/katıl) "Online" sayfasıdır.
// Hikâye → giriş sahnesi oynar · Serbest dolaş → sahne atlanır. Menü açıkken ara sahne başlamaz (cutscene.js). Görseller: assets/menu/ (Eren'in resimleri).
(function(){
const g=MP.giris;if(!g||!document.body.contains(g.G))return;const {G,K,inp,bas}=g;
const st=document.createElement('style');st.textContent=`
#mpGiris{display:block;padding:0;overflow:hidden;background:#0d1220}
#mpGiris .sahne.yukleme{--yer:40% 0;--kay:27%;opacity:0}
/* iki resim sırayla: 14 sn biri, 14 sn öteki */
@keyframes amGor{0%{opacity:0}3%,50%{opacity:1}53%,100%{opacity:0}}
@keyframes amGeri{0%{transform:perspective(150vh) translate(0%,0%) rotateY(0deg) scale(1.05)}6%{transform:perspective(150vh) translate(0%,0%) rotateY(0deg) scale(1.03)}53%,100%{transform:perspective(150vh) translate(3%,-4%) rotateY(var(--don,-13deg)) scale(.74)}}
@keyframes amOn{0%{transform:translateX(var(--kay,0%)) scale(1.03)}53%,100%{transform:translateX(calc(var(--kay,0%) - .3%)) scale(1.11)}}
@media(prefers-reduced-motion:no-preference){#mpGiris .sahne{animation:amGor 28s linear infinite}#mpGiris .arka{animation:amGeri 28s linear infinite}#mpGiris .on{animation:amOn 28s linear infinite}#mpGiris .sahne.yukleme,#mpGiris .sahne.yukleme .kat{animation-delay:-14s}}
#amSol{position:absolute;left:calc(2.75vw + env(safe-area-inset-left));top:5vh;width:clamp(210px,17vw,330px)}
#amAd{display:flex;flex-direction:column;justify-content:center;height:26vh;font:700 clamp(40px,10.5vh,100px)/.88 BarlowC,sans-serif;color:#fff;text-shadow:0 3px 18px rgba(0,0,0,.45)}#amAd small{display:block;font:600 .42em/1.1 BarlowC,sans-serif;color:var(--sari);margin-top:.22em}
#amL{display:flex;flex-direction:column;margin-top:3vh}
#amL button{all:unset;box-sizing:border-box;cursor:pointer;height:max(34px,3.75vh);display:flex;align-items:center;justify-content:space-between;padding:0 7% 0 11px;font:500 max(17px,1.95vh) Barlow,system-ui,sans-serif;color:#f4f2f0;background:linear-gradient(90deg,rgba(14,12,14,.86) 30%,rgba(14,12,14,.5) 72%,rgba(14,12,14,0));box-shadow:inset 0 -1px rgba(190,110,60,.28);touch-action:manipulation}
#amL button::after{content:"";width:.5em;height:.5em;border:solid currentColor;border-width:2px 2px 0 0;transform:rotate(45deg);visibility:hidden}
#amL button.sec{color:var(--sari)}#amL button.im{color:#16161a;background:linear-gradient(90deg,rgba(240,239,241,.95) 30%,rgba(225,220,222,.72) 72%,rgba(225,210,205,.0));box-shadow:none}#amL button.im::after{visibility:visible}
body.touch #amL button{height:max(44px,4.4vh)}
#amSag{position:absolute;right:calc(clamp(14px,4vw,64px) + env(safe-area-inset-right));top:0;bottom:0;width:min(400px,54vw);display:flex;overflow-y:auto;padding:14px 0;pointer-events:none}
#amSag>*{pointer-events:auto}#amSag>[hidden]{display:none}
#mpKart,.amK{width:100%;margin:auto;background:rgba(13,18,32,.95);border:1px solid #28324c;border-radius:14px;padding:20px;color:#f3f4f8}
.amK h2,#mpKart h2{font:700 27px BarlowC,sans-serif;letter-spacing:0;margin-bottom:10px}#mpKart .et{display:none}#mpKart p{color:#c3cbe0}
.amK table{width:100%;font-size:14px;border-collapse:collapse}.amK td{padding:6px 4px;border-top:1px solid rgba(214,222,245,.12)}.amK tr:first-child td{border:0}
.amK p{font-size:14px;line-height:1.45;color:#c3cbe0;margin-top:10px}.amK .gr{display:flex;gap:8px;margin-top:8px}.amK .gr .mpB{flex:1}.amK .gr .sec{background:#ffd02e;color:#0d1220;border-color:#ffd02e}
.amX{display:none;float:right;width:44px;height:44px;margin:-10px -10px 0 0;background:none;border:0;color:#f3f4f8;font-size:20px;cursor:pointer}
#amAlt{position:absolute;right:calc(2vw + env(safe-area-inset-right));bottom:calc(3.5vh + env(safe-area-inset-bottom));display:flex;gap:22px;align-items:center;background:rgba(14,12,14,.82);border-radius:5px;padding:7px 12px;font-size:max(15px,1.8vh);color:#f4f2f0}
#amAlt span{display:flex;align-items:center;gap:8px}#amAlt kbd{display:inline-grid;place-items:center;min-width:24px;height:24px;border-radius:12px;padding:0 7px;background:#f4f2f0;color:#16161a;font:600 13px Barlow,sans-serif;border:0;margin:0}
#amSur{position:absolute;left:calc(2.75vw + env(safe-area-inset-left));bottom:calc(2vh + env(safe-area-inset-bottom));font-size:12px;color:rgba(244,242,240,.75)}
body.touch #amAlt{display:none}
#mpGiris.sayfa #amAlt{visibility:hidden}
@media(max-height:440px){#amSol{top:2vh}#amAd{height:21vh;font-size:38px}#amL{margin-top:1vh}#mpKart,.amK{padding:12px 16px}.amK td{padding:3px 4px;font-size:13px}.amK h2,#mpKart h2{font-size:21px;margin-bottom:5px}#amSur{left:auto;right:calc(2.75vw + env(safe-area-inset-right))}}
@media(max-width:620px){#mpGiris .sahne.giris{--yer:44% 0}#mpGiris .sahne.yukleme{--yer:16% 0;--kay:0%}#mpGiris .sahne::after{content:"";position:absolute;inset:0;background:linear-gradient(0deg,rgba(5,5,7,.92) 28%,rgba(5,5,7,0) 62%)}#amSol{left:18px;top:auto;bottom:calc(46px + env(safe-area-inset-bottom));width:min(330px,82vw)}#amAd{height:auto;font-size:58px}#amL{margin-top:16px}#amSag{left:14px;right:14px;width:auto}.amX{display:block}#mpGiris.sayfa #amSol{visibility:hidden}}`;document.head.appendChild(st);
const mk=(t,id,par,txt)=>{const e=document.createElement(t);if(id)e.id=id;if(txt!=null)e.textContent=txt;if(par)par.appendChild(e);return e;};
const SH=['giris','yukleme'].map(n=>{const sh=mk('div','',G);sh.className='sahne '+n;sh.innerHTML='<div class="fare"><div class="kat arka"></div></div><div class="fare"><div class="kat on"></div></div>';return sh;});
const sol=mk('div','amSol',G),sag=mk('div','amSag',G),ad=mk('h1','amAd',sol,'Stuttgart'),L=mk('nav','amL',sol);mk('small','',ad,'Open World');L.setAttribute('aria-label','Ana menü');
mk('div','amAlt',G).innerHTML='<span>Seç <kbd>Enter</kbd></span><span>Geri <kbd>Esc</kbd></span>';mk('div','amSur',G,'Kapalı beta'+(window.SURUM?' · '+SURUM:''));
// fareyle hafif derinlik: figür ve arka plan ters yöne kayar
if(matchMedia('(hover:hover) and (prefers-reduced-motion:no-preference)').matches){G.addEventListener('pointermove',e=>{const x=e.clientX/innerWidth-.5,y=e.clientY/innerHeight-.5;for(const h of SH){const [fa,fo]=h.querySelectorAll('.fare');fa.style.transform=`translate(${x*1.4}%,${y*1.2}%)`;fo.style.transform=`translate(${-x*.9}%,${Math.min(0,-y*.5)}%)`;}});}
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
for(const [k,t] of [['hikaye','Hikâye'],['serbest','Serbest dolaş'],['online','Online'],['ayar','Ayarlar'],['kontrol','Kontroller']]){const b=mk('button','',L,t);b.type='button';b.dataset.k=k;b.onclick=()=>ss[k]?ss[k]():ac(b.classList.contains('sec')?null:k);b.onfocus=b.onpointerenter=()=>isaret(b);}
function isaret(b){for(const x of L.children)x.classList.toggle('im',x===b);}isaret(L.children[0]);
G.addEventListener('keydown',e=>{if(e.key==='Escape'){const b=L.querySelector('.sec');ac(null);(b||L.children[0]).focus();return;}if(e.key!=='ArrowDown'&&e.key!=='ArrowUp'||e.target.tagName==='INPUT')return;e.preventDefault();const B=[...L.children],i=B.findIndex(b=>b.classList.contains('im'));B[i<0?0:(i+(e.key==='ArrowDown'?1:B.length-1))%B.length].focus();});
ac(/[?&]oda=/.test(location.search)?'online':null);   // davet linki doğrudan Online sayfasını açar
if(!(typeof TOUCH!=='undefined'&&TOUCH.on)&&document.activeElement===document.body){addEventListener('keydown',function f(e){if(!G.isConnected)return removeEventListener('keydown',f,true);if(!G.contains(document.activeElement)&&/^(Arrow(Up|Down)|Enter|Tab)$/.test(e.key)){const b=L.querySelector('.im')||L.children[0];e.preventDefault();e.stopImmediatePropagation();if(e.key==='Enter')b.click();else{const B=[...L.children],i=B.indexOf(b);B[e.key==='ArrowDown'?(i+1)%B.length:e.key==='ArrowUp'?(i+B.length-1)%B.length:i].focus();}}},true);}
})();
