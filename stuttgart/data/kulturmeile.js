// Kulturmeile (B14 Konrad-Adenauer-Straße, Charlottenplatz–Landesbibliothek): elle yerleştirilen objeler.
// Konumlar: DOP20 havadan fotoğraf (±0,5 m); biçim ve renkler: Eren'in fotoğrafları (31.12.2026, IMG_7856–7884). ANNAHME: yükseklikler, tek tek bitki yerleri.
window.KULTUR={
 genc:[[199,-109],[193,-104.6],[187,-114],[178,-133.4],[186,-138.6],[180.5,-145]],
 ortaAgac:[[213.2,-65],[224,-41],[236,-13.5],[246.5,11]],
 kule:[174.4,-207], asansor:[170,-223.5], silindir:[155.3,-204.3], ucgen:[[150,-202.5],[159,-200.5],[156,-210]],
 iplik:[184.8,-135.6], harf:{a:[203.5,-167],b:[190,-196.6]},
 biblio:[[277.4,11.4],[312,-3.6],[294.2,-48],[257,-34]]
};
// yeni dikilen/kaldırım ağaçları mevcut ağaç sistemine eklenir (küçük taç)
(function(){const K=window.KULTUR,M=window.MAP,Z=window.ZPLAN_VERI;K.yatak=Z.yuvarlak;K.kare=Z.kare;if(!M||/[?&]nokultur/.test(location.search))return;const uz=(x,y)=>!M.trees.some(t=>Math.hypot(t[0]-x,t[1]-y)<3);
 for(const l of [K.yatak,K.kare,K.genc,K.ortaAgac])for(const p of l)if(uz(p[0],p[1]))M.trees.push([p[0],p[1],l===K.yatak?2:1.7]);})();
