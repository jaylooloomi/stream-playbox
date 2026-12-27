"""Run the show beside a page that only clears a canvas. When the empty page
loses frames in the same seconds, the machine is busy, not the game."""
from replay import *
from gpu import GPU
import statistics
EMPTY="""<canvas width=64 height=64></canvas><script>
const g=document.querySelector('canvas').getContext('webgl2');window.n=0;
(function f(){g.clearColor(Math.random(),0,0,1);g.clear(16384);n++;requestAnimationFrame(f)})()</script>"""
COUNT="window.n=0;(function f(){n++;requestAnimationFrame(f)})()"
with lab() as b:
    game=enter(b,False,False);game.keyboard.press('h');game.keyboard.press('m');game.evaluate(COUNT)
    c=b.new_context(viewport=dict(width=1280,height=720));empty=c.new_page();empty.set_content(EMPTY)
    gpu=GPU({x['id'] for x in b.new_browser_cdp_session().send('SystemInfo.getProcessInfo')['processInfo']})
    psutil.cpu_percent();gpu.read();rows=[];t=time.monotonic();last=(game.evaluate('n'),empty.evaluate('n'))
    for _ in range(int(sys.argv[1])//5):
        empty.wait_for_timeout(5000)
        now=(game.evaluate('n'),empty.evaluate('n'));u=time.monotonic()
        rows.append(dict(game=round((now[0]-last[0])/(u-t),1),empty=round((now[1]-last[1])/(u-t),1),cpu=psutil.cpu_percent(),gpu=gpu.read()))
        last,t=now,u
    gpu.close()
    g=[r['game'] for r in rows];e=[r['empty'] for r in rows]
    slow=[r for r in rows if r['game']<50]
    s=dict(windows=len(rows),game=round(statistics.mean(g),1),empty=round(statistics.mean(e),1),correlation=round(statistics.correlation(g,e),2),slow=len(slow),slowWithEmptyAlsoSlow=sum(r['empty']<50 for r in slow),
      ownGPU=round(statistics.mean(r['gpu'][0] for r in rows if r['gpu']),1),otherGPU=round(statistics.mean(r['gpu'][1] for r in rows if r['gpu']),1))
    print(s);print([(r['game'],r['empty'],r['cpu'],r['gpu']) for r in rows])
    (DEST/'control.json').write_text(json.dumps(dict(summary=s,rows=rows),indent=1))
