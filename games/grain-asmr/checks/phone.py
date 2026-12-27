"""A single headed device. External input has only coordinates and a screenshot."""
from replay import *
import os
from pathlib import Path
base=Path(tempfile.gettempdir())/'grain-phone-again'
base.mkdir(exist_ok=True)
def show(p,path):
    tmp=base/'shot.png'
    p.screenshot(path=str(tmp))
    os.replace(tmp,path)
def run(b,label,i):
    p=enter(b,True,False)
    tag=label+'-'+i
    seed=(7100 if label=='before' else 7200)+ord(i)
    p.evaluate('beginRun('+str(seed)+')')
    send=gesture(p,True)
    req=base/(tag+'.txt')
    req.unlink(missing_ok=True)
    path=base/(tag+'.png')
    p.wait_for_timeout(1200)
    show(p,path)
    print(tag,'ready',flush=True)
    actions=[]
    start=time.monotonic()
    playing=False
    while time.monotonic()-start<240:
        if req.exists():
            cmd=req.read_text().strip()
            req.unlink()
            for args in cmd.split():
                if args=='see':continue
                row=list(map(int,args.split(',')))
                x,y=row[:2]
                actions.append([p.evaluate('readyFor()'),round(time.monotonic()-start,3),row])
                if len(row)==2:p.touchscreen.tap(x,y)
                else:
                    a,z,d=row[2:]
                    send('Start',x,y);p.wait_for_timeout(min(185,d//3))
                    for j in range(1,10):
                        send('Move',x+(a-x)*j/9,y+(z-y)*j/9)
                        p.wait_for_timeout((d-min(185,d//3))/9)
                    send('End',a,z)
            p.wait_for_timeout(350)
            show(p,path)
        state=p.evaluate('readyFor()')
        if state=='play' and not playing:
            playing=True
            p.screenshot(path=str(DEST/(tag+'-start.png')))
        if state=='finish':
            r=p.evaluate('auditRun()')
            r['actions']=actions
            (DEST/(tag+'.json')).write_text(json.dumps(r))
            show(p,path)
            p.screenshot(path=str(DEST/(tag+'-end.png')))
            print(tag,r['first'],r['good'],r['bad'],flush=True)
            break
        p.wait_for_timeout(55 if playing else 160)
    p.close()
if __name__=='__main__':
    with lab() as b:
        for i in sys.argv[2]:run(b,sys.argv[1],i)
