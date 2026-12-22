setTimeout(async () => { const { App, nui, setView } = gpUI.dev; document.querySelectorAll('.sheet').forEach(e => e.hidden = true); gpUI.act('play', ['ci6', App.songs.map(s => s.id)]); await new Promise(r => setTimeout(r, 2500)); gpUI.act('fx', [{ semi: 1.35, echoOn: true, echoMix: 0.4 }]); 
//PLAYER
}, 3000); 0
