"""Report every slow frame, including intervals without an obvious cause."""
from pathlib import Path
import json,sys,bisect
root=Path(__file__).resolve().parents[1]/'evidence'/'again'
label=sys.argv[1]
r=json.loads((root/(label+'-swaps.json')).read_text())
t=sorted(r['stageLog'],key=lambda e:e[1])
times=[e[1] for e in t]
frames=r['framesLog']
cpu=r['cpu']
out=[]
costs={}
for x,y in zip(t,t[1:]):
    if x[0] in ['render','sound','lens','bed'] and y[0] in ['lens','soundEnd','done','bedEnd']:
        costs[x[0]]=max(costs.get(x[0],0),round(y[1]-x[1],2))
costs['reset']=round(max(x[2] for x in t if x[0]=='change'),2)
for a,b in zip(frames,frames[1:]):
    gap=round(b[0]-a[0],2)
    if gap<=80:continue
    stages=t[bisect.bisect_left(times,a[1]-.05):bisect.bisect_left(times,b[1]-.05)]
    ends=[x[1]+(x[2] if x[0]=='change' else 0) for x in stages]
    busy=max(ends+[a[1]])-a[1]
    wall=r['origin']+b[0]
    samples=[v for v in cpu if wall-gap<=v[0]<=wall+110]
    other=[v[2][1] for v in samples if len(v)>2 and v[2]]
    out.append(dict(second=round((a[0]-r['start'])/1000,3),round=a[2],clock=round(a[3],3),gap=gap,
      jsSpan=round(busy,2),stages=[x[0] for x in stages],cpu=samples,peakOther3D=max(other,default=None)))
report=dict(costs=costs,count=len(out),worst=max(round(y[0]-x[0],2) for x,y in zip(frames,frames[1:])),slow=out)
print(costs,len(out),report['worst'],max((x['jsSpan'] for x in out),default=0),min((x['peakOther3D'] or 0 for x in out),default=0))
(root/(label+'-slow.json')).write_text(json.dumps(report,indent=2))
