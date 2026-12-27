from replay import *
import statistics
with lab() as b:
    p=enter(b,False,False);p.keyboard.press('h');p.evaluate('beginRun(719)');p.wait_for_timeout(9000)
    r=p.evaluate('gpuCosts(8,14)')
    out={k:dict(n=len(v),median=round(statistics.median(v),2),low=round(sorted(v)[len(v)//5],2)) for k,v in r.items()}
    for k,v in out.items():print(k,v)
    (DEST/f'costs-{sys.argv[1]}.json').write_text(json.dumps(out,indent=1))
