"""Report a diagnostic run from sugar-sand-live.py --diagnostics. Pass one or more output folders."""
import csv,json,math,statistics as st,sys
from pathlib import Path
root=Path.cwd()
def measure(label):
 folder=root/label
 load=[list(map(float,row)) for row in list(csv.reader((folder/'load.csv').open()))[1:]]
 stat=list(map(json.loads,(folder/'stats.jsonl').read_text().splitlines()))[-1]
 rows=[row for l in (folder/'phases.jsonl').read_text().splitlines() for row in json.loads(l)][:stat['painted']-1]
 active=[row for row in rows if row[0]!='hold']
 gaps=sorted((a[1] for a in active),reverse=True)
 def rates(group):
  sel=[a for a in active if (a[5]%6==0)==group]
  return 100*sum(a[1]>=25 for a in sel)/len(sel)
 return dict(
  run=label, n=len(load),
  cpu=st.median(x[1] for x in load),gpu=st.median(x[2] for x in load),
  extcpu=st.median(x[3] for x in load),extgpu=st.median(x[4] for x in load),
  sat=100*sum(a[2]>=95 for a in load)/len(load),
  fps=stat['painted']/stat['seconds'],nframes=len(gaps),
  stalls=sum(a>=25 for a in gaps),
  write=sum(a[1]>=25 and a[0]=='write' for a in active),
  macro=sum(a[1]>=25 and a[0]=='macro' for a in active),
  slow=st.mean(gaps[:math.ceil(.05*len(gaps))]),
  first=rates(True),other=rates(False),
  errors=stat['hidden']+stat['lost']+len(stat['errors']))
def matched(a,b):
 return all(abs(a[k]-b[k])<=x for k,x in [('extcpu',8),('extgpu',10),('sat',20)]) and min(a['n'],b['n'])>=270 and not a['errors']+b['errors']
if __name__=='__main__':
 for label in sys.argv[1:]:
  try:
   d=measure(label);print(' '.join(str(k)+'='+str(round(v,3) if type(v)==float else v) for k,v in d.items()))
  except Exception as e:raise RuntimeError(label) from e
