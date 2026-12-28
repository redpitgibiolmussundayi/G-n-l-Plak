// Araba tünellerinin gerçek kesiti ve görünüşü (kaynak: docs/referans şerit/tünel PDF'i, B bölümü). Motordan bağımsız.
// yol: OSM way no. ic: iç genişlik (m, şerit sayısına göre), sg: şerit genişliği, h: yükseklik (kemerde tepe), kemer: kemerin başladığı yükseklik,
// alt/ust: duvar renkleri, altH: alt kaplama yüksekliği, isik: cift_cizgi | kose | iki_sira | tepe | sira, ir: ışık rengi
// tahmin: kaynağı olmayan ya da fotoğraftan okunan alanlar
window.TUNEL_STIL=[
{ad:'Heslacher Tunnel',yol:[336958037,336957868,336957853,23114279,336957860,12901422,336957840,25904444,27276020,27908050,27908052,27908053,60785471,288215308,288215309,336957847,387749999,387750000,387750001,387750003],ic:{1:7,2:10.4,3:13},sg:3.75,h:6.2,kemer:3.3,alt:'#d9d7cd',ust:'#5d5a55',altH:3.3,isik:'cift_cizgi',ir:'#ffffff',tahmin:['h','kemer','renk tonları','tek şeritli kolların genişliği']},
{ad:'Pragsatteltunnel',yol:[13880505,13880510],ic:{2:9.5},sg:3.75,h:4.7,alt:'#d2c7ad',ust:'#8e8b85',altH:3,isik:'kose',ir:'#ffb45a',tahmin:['h','renk tonları']},
{ad:'Feuerbacher Tunnel',yol:[7665231],ic:{2:9.5},sg:3.5,orta:.5,h:4.9,alt:'#c9c6bc',ust:'#a19e97',altH:3,isik:'sira',ir:'#fff1d6',tahmin:['renkler','ışık']},
{ad:'Rosensteintunnel',yol:[1119270156,993438778,993438779,996138457],ic:{2:9.5,3:13.25},sg:3.75,h:4.7,alt:'#eceae4',ust:'#bab7af',altH:3,isik:'kose',ir:'#ffffff',tahmin:['h','ışık düzeni']},
{ad:'Wagenburgtunnel',yol:[7049035,803023652],ic:{2:9.9},sg:3.75,h:6,kemer:2.6,alt:'#cdc7b6',ust:'#56524c',altH:2.4,fayans:1,isik:'iki_sira',ir:'#ffa64a',tahmin:['h','kemer']},
{ad:'Schwabtunnel',yol:[150035017],ic:{2:10.5},sg:2.9,h:6.5,kemer:2.4,alt:'#ece9df',ust:'#c49f7c',altH:2,fayans:1,tugla:1,kacis:0,isik:'tepe',ir:'#fff0d0',tahmin:['kemer','ışık aralığı']},
{ad:'Schwanenplatztunnel',yol:[10238542],ic:{3:12.8},sg:3.5,h:4.7,alt:'#dcdad2',ust:'#c6c3ba',altH:3,isik:'kose',ir:'#ffffff',tahmin:['h','2019 yenilemesinden sonraki renk ve ışık']},
{ad:'Kurztunnel',yol:[900371412,380329034],ic:{3:12.5},sg:3.5,h:4.7,alt:'#cfccc3',ust:'#b3b0a8',altH:3,isik:'sira',ir:'#ffffff',tahmin:['hepsi: yalnız şerit sayısı kesin']}];
