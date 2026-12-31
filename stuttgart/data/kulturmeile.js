// Kulturmeile (B14 Konrad-Adenauer-Straße, Charlottenplatz–Landesbibliothek): elle yerleştirilen objeler.
// Konumlar: DOP20 havadan fotoğraf (±0,5 m); biçim ve renkler: Eren'in fotoğrafları (31.12.2026, IMG_7856–7884). ANNAHME: yükseklikler, tek tek bitki yerleri.
window.KULTUR={
 // beton halkalı ağaç yatakları ve kaldırım ağaçları [x,y]
 yatak:[[251.4,-41],[248.4,-48.4],[245.2,-56],[242,-63],[238.6,-70.6],[235,-78],[232.4,-85.4]],
 kare:[[246.5,-31],[242.6,-39.6],[239.4,-47],[235.6,-55.6],[232.4,-63],[228.8,-71],[225.2,-79.4],[221.6,-87.6],[218,-96]],
 genc:[[201,-104],[196,-110],[186,-128],[191,-133],[180,-141],[186,-146]],
 ortaAgac:[[213.2,-65],[224,-41],[236,-13.5],[246.5,11]],
 kule:[174.4,-207], asansor:[170,-223.5], silindir:[155.3,-204.3], ucgen:[[150,-202.5],[159,-200.5],[156,-210]],
 kapak:[[188,-97.6],[205.2,-105.8],[199.4,-128.6],[173.2,-117.8]],
 iplik:[184.4,-134.6], harf:{a:[203.5,-167],b:[190,-196.6]},
 merdiven:[{a:[199.6,-158],b:[184.6,-191],w:7,n:12},{a:[256.6,-35.4],b:[240.6,-72.5],w:15,n:24}],
 biblio:[[277.4,11.4],[312,-3.6],[294.2,-48],[257,-34]]
};
// yeni dikilen/kaldırım ağaçları mevcut ağaç sistemine eklenir (küçük taç)
(function(){const K=window.KULTUR,M=window.MAP;if(!M||/[?&]nokultur/.test(location.search))return;const uz=(x,y)=>!M.trees.some(t=>Math.hypot(t[0]-x,t[1]-y)<3);
 for(const l of [K.yatak,K.kare,K.genc,K.ortaAgac])for(const p of l)if(uz(p[0],p[1]))M.trees.push([p[0],p[1],l===K.yatak?2:1.7]);})();
