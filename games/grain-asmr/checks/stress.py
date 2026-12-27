from replay import *
from threading import Event
def profile(b,label,action):
    p=enter(b,lobby=False)
    p.keyboard.press('m')
    p.wait_for_timeout(1900)
    if action=='moves':
        r=p.evaluate('moves200()')
        ms=sorted(m.get('ms',9999) for m in r)
        print(len(r),ms[189],ms[-1],flush=True)
    else:
        stop=Event()
        load=[]
        from gpu import GPU
        gpu=GPU({x['id'] for x in b.new_browser_cdp_session().send('SystemInfo.getProcessInfo')['processInfo']})
        def sample():
            psutil.cpu_percent()
            while not stop.wait(.1):
                usage=gpu.read()
                load.append([round(time.time()*1000),psutil.cpu_percent(),usage])
        t=Thread(target=sample,daemon=True);t.start()
        try:r=p.evaluate('swaps()')
        finally:stop.set();t.join();gpu.close()
        r['cpu']=load
        intervals=[round(b[0]-a[0],2) for a,b in zip(r['framesLog'],r['framesLog'][1:])]
        changes=[x[-1] for x in r['stageLog'] if x[0]=='change']
        print(len(changes),max(changes),max(intervals),sum(x>80 for x in intervals),flush=True)
        assert len(changes)==100 and r['visible'] and r['sound']
    (DEST/f'{label}-{action}.json').write_text(json.dumps(r,separators=(',',':')))
    p.close()
if __name__=='__main__':
    with lab() as b:
        for action in sys.argv[2:]:profile(b,sys.argv[1],action)
