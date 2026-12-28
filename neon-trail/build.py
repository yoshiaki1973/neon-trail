import subprocess
js=subprocess.check_output(['npx','esbuild','src/main.js','--bundle','--minify','--format=iife','--legal-comments=inline']).decode().replace('</script','<\\/script')
html='''<!DOCTYPE html>
<html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>NEON TRAIL</title>
<style>
html,body{margin:0;overflow:hidden;background:#02030a;color:#dff;font-family:system-ui,sans-serif;user-select:none}
canvas{display:block;touch-action:none}
[hidden]{display:none!important}
#score{position:fixed;left:12px;top:12px;font-size:15px;background:#03060ecc;padding:7px 12px;border-radius:3px}
#radar{position:fixed;right:12px;top:12px;border:1px solid #3f5f7d;background:#03060ee0}
#count{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;font-size:120px;pointer-events:none;text-shadow:0 0 30px #39ff88}
#menu{position:fixed;inset:0;display:flex;flex-direction:column;align-items:flex-start;justify-content:center;gap:18px;padding:0 6vw;background:linear-gradient(90deg,#03050dd9,#03050d8c 38%,#0000 62%);pointer-events:none}
#menu>*{pointer-events:auto}
#menu.over{align-items:center;text-align:center;background:#03050d99}
#title{font-size:clamp(40px,6vw,76px);font-weight:800;font-style:italic;margin:0;letter-spacing:.04em;line-height:1;color:#f2fbff}
#sub{font-size:17px}
#opts{display:flex;flex-wrap:wrap;gap:8px 16px;max-width:460px;font-size:14px}
.over #opts{justify-content:center}
select,button{background:#0a1220;color:#e6f4ff;border:1px solid #4b6a86;border-radius:3px;padding:6px 10px;font-size:14px}
button{background:#39ff88;color:#03140a;border:0;font-weight:700;font-size:18px;padding:12px 44px;cursor:pointer}
button:hover{background:#7dffb1}button:focus-visible,select:focus-visible{outline:2px solid #fff;outline-offset:2px}
small{opacity:.8;line-height:1.8}
</style></head><body>
<div id="score"></div><canvas id="radar" width="150" height="150"></canvas><div id="count"></div>
<div id="menu"><h1 id="title">NEON TRAIL</h1><div id="sub">光の壁で相手を追い込め</div>
<div id="opts"><label>敵 <select id="enemies"><option selected>1</option><option>2</option><option>3</option></select></label>
 <label>強さ <select id="level"><option value="0" selected>弱い</option><option value="1">普通</option><option value="2">強い</option></select></label>
 <label>速度 <select id="speed"><option value="12" selected>とても遅い</option><option value="16">遅い</option><option value="24">普通</option><option value="34">速い</option></select></label>
 <label>画質 <select id="quality"><option value="auto" selected>自動</option><option value="2">高</option><option value="1">中</option><option value="0">低</option></select></label></div>
<button id="go">スタート</button>
<small>← → または A D：曲がる（画面の左右タップも可）<br>C：視点切替　P：一時停止　M：消音　Enter：開始</small></div>
<script>'''+js+'''</script></body></html>'''
open('index.html','w',encoding='utf-8').write(html)
