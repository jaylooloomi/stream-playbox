"""No input for a full challenge: settled grains must stay where they are."""
from replay import *
with lab() as b:
    p=enter(b,False,False)
    sunk=[]
    for seed in range(719,739):
        p.evaluate(f'beginRun({seed})');p.click('#play');p.wait_for_timeout(700)
        sunk.append(p.evaluate('particles.filter(q=>q.center.z<0.02).length'))
    p.wait_for_timeout(2300)
    get="JSON.stringify(auditPositions())"
    a=json.loads(p.evaluate(get));p.wait_for_timeout(20000);c=json.loads(p.evaluate(get))
    d=sorted(((x-u)**2+(y-v)**2)**.5 for (x,y),(u,v) in zip(a,c))
    out=dict(grains=len(d),moved=sum(v>.02 for v in d),sunkOver20Boards=sunk,max=round(d[-1],4),lesson=p.inner_text('#lesson'))
    print(out);(DEST/'drift.json').write_text(json.dumps(out,ensure_ascii=False),encoding='utf8')
