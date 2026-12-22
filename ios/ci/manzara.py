#!/usr/bin/env python3
"""app.js içindeki Scene motorundan ios/Resources/manzara.html üretir (Swift ekranlarındaki Stuttgart manzarası)."""
import os
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
s = open(os.path.join(R, "app.js"), encoding="utf-8").read()
a = s.index("const Scene = (() => {"); b = s.index("\n})();", a) + 6
js = s[a:b]
k = "if (document.hidden || $('scene').hidden) return;"
assert k in js; js = js.replace(k, "if (document.hidden || window.PAUSE || $('scene').hidden) return;")
for x, y in (("cv.width = IW; cv.height = IH;", "cv.width = IW / 2; cv.height = IH / 2; g.scale(0.5, 0.5);   // yarı çözünürlük: telefonu yormaz"), ("if (t - last < 40) return;", "if (t - last < 60) return;")):
    assert js.count(x) == 1; js = js.replace(x, y)
html = """<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<style>html,body{margin:0;height:100%;background:transparent;overflow:hidden}
.scene{position:fixed;inset:0;overflow:hidden;-webkit-mask-image:linear-gradient(#000 66%,transparent 99%)}
.frame{position:absolute;top:0;height:max(100vh,calc(100vw*941/1672));width:max(100vw,calc(100vh*1672/941));left:64%;transform:translateX(-64%)}
.frame>*{position:absolute;inset:0;width:100%;height:100%}img{object-fit:cover;opacity:0;transition:opacity 1.2s}.wet .rainveil{background:rgba(12,16,26,.18)}</style></head>
<body><div class="scene" id="scene"><div class="frame"><img id="sceneA" alt=""><img id="sceneB" alt=""><canvas id="sky"></canvas><span class="rainveil"></span></div></div><script>
const NATIVE_UI = false, natTouch = 0, $ = id => document.getElementById(id), esc = x => x, mem = {};
const LS = { get: (k, d) => k in mem ? mem[k] : d, set: (k, v) => { mem[k] = v; } };
const Engine = { playing: false }; let _b = 0, _e = 0, _avg = 0.1;
const Wave = { beat: () => _b, energy: () => _e };
function LV(p, a, e) { Engine.playing = p; if (a > _avg * 1.18 && a > 0.02) _b = 1; else _b *= 0.8; _avg = _avg * 0.94 + a * 0.06; _e = _e * 0.7 + Math.min(1, e) * 0.3; }
""" + js + """
function S(o) { Scene.sync(o); }
Scene.start();
</script></body></html>"""
open(os.path.join(R, "ios", "Resources", "manzara.html"), "w", encoding="utf-8").write(html); print("manzara.html", len(html))
