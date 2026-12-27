"""Capture one board; keep third-party stills and the local review sheet outside Git."""
from pathlib import Path
import tempfile,sys,subprocess
from playtest import GAME,URL,sync_playwright

OUT=GAME/'evidence'/'harvest'
TMP=Path(tempfile.gettempdir())
version=sys.argv[1]
server=subprocess.Popen(['node','node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','24831','--strictPort'])
try:
 with sync_playwright() as pw:
    b=pw.chromium.launch(channel='msedge',headless=False,args=['--window-size=1420,850'])
    try:
        p=b.new_page(viewport={'width':1280,'height':720})
        p.on('pageerror',lambda e:print(e,flush=True))
        assert server.poll() is None
        p.goto(URL+'?clean=1&lock=1')
        p.wait_for_function("!document.querySelector('#play').disabled")
        p.wait_for_timeout(1200)
        path=OUT/(version+'.png')
        p.screenshot(path=str(path))
        p.goto('about:blank')
        p.set_viewport_size({'width':1388,'height':720})
        refs=[(TMP/(name+'-at.jpg')).as_uri() for name in ['fe_udkbECWA','D0LXa1_9-Kc']]
        local=TMP/'grain-compare.html'
        local.write_text(f"""<style>body{{margin:0;display:flex;background:#111}}img{{height:720px}}div{{width:576px;overflow:hidden}}div img{{margin-left:-352px}}</style><img src="{refs[0]}"><div><img src="{path.resolve().as_uri()}"></div><img src="{refs[1]}">""")
        p.goto(local.as_uri())
        assert p.evaluate("Array.from(document.images).every(i=>i.naturalWidth)")
        p.screenshot(path=str(TMP/('grain-'+version+'.jpg')),quality=92)
    finally:b.close()
finally:server.terminate();server.wait()
