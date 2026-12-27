"""Check a visible finish message against pre-scoring Rapier samples."""
from replay import *
import math
def check(event):
    inside=math.hypot(abs(event['x'])-2.04,event['y']+2.14)<=1.82
    return 'out' if not inside else 'wrong' if (event['x']>0)!=bool(event['k']) else 'right'
def verify(p):
    rows=[]
    for n in range(20):
        p.evaluate(f'beginRun({2050+n})')
        p.click('#play')
        start=time.monotonic()
        board=p.evaluate('particlesProbe()')
        p.wait_for_timeout(850)
        for j in range(9):
            if time.monotonic()-start>27:break
            x,y=p.evaluate('aGrain('+str(j%2)+')')
            p.mouse.move(x,y)
            p.mouse.down()
            p.wait_for_timeout(540)
            side=1 if j%2 else -1
            if (n+j)%5==0:side=-side
            x,y=p.evaluate('coords('+str(side*2.04)+','+str(-.1 if j==6 and n%3==0 else -2.14)+')')
            p.mouse.move(x,y,steps=6)
            p.mouse.up()
            p.wait_for_timeout(760)
        p.wait_for_function("readyFor()==='finish'",timeout=42000)
        r=p.evaluate('auditRun()')
        title=p.locator('#moment').inner_text()
        delay=p.evaluate('performance.now()-finishMark')
        p.screenshot(path=str(DEST/f'end{n:02}.jpg'),quality=82)
        match=[]
        for e in r['events']:
            kind=check(e)
            if kind=='right':continue
            # The card shows one decimal; allow only that display rounding.
            if abs(float(title.split(' ')[0])-e['time'])>.0505:continue
            if ('錯碗' if kind=='wrong' else '碗外') not in title:continue
            if ('玉米' if e['k'] else '白米') not in title:continue
            if e['chain'] and str(e['chain'])+' 連' not in title:continue
            match.append(e)
        rows.append(dict(board=board,message=title,delay=delay,match=match,events=r['events'],points=r['points']))
        print(n,title,len(match),delay,flush=True)
        if n==0:
            p.click('#again')
            assert p.evaluate('particlesProbe()')==board
            p.wait_for_timeout(1200)
            p.screenshot(path=str(DEST/'repeat.jpg'))
        (DEST/'verdict.json').write_text(json.dumps(rows,ensure_ascii=False),encoding='utf8')
    assert len({x['board'] for x in rows})==20 and sum(bool(x['match']) and x['delay']<3000 for x in rows)>=18
if __name__=='__main__':
    with lab() as b:verify(enter(b))
