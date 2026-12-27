"""Audit uncompressed Web Audio stereo samples, not a microphone recording."""
import json,math,subprocess,tempfile,sys
from pathlib import Path
import numpy as np
from scipy.signal import resample_poly
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt

root=Path(__file__).resolve().parent.parent/'evidence'/'harvest'
original='--original' in sys.argv
prefix='original-' if original else ''
audit=json.loads((root/(prefix+'sources.json')).read_text())
sr=audit['rate']
raw=Path(tempfile.gettempdir())/('grain-original.f32' if original else 'grain-dry.f32')
audio=np.memmap(raw,dtype='<f4',mode='r').reshape(-1,2)
assert len(audio)>=600*sr
starts=[v for v in audit['starts'] if 1<=v[0]<601]
def duplicates(rows):
    return sum(i[1:]==j[1:] for i,j in zip(rows,rows[1:]))
repeat=duplicates(starts)
perLength={v[1]:[] for v in starts}
for s in starts:perLength[s[1]].append(s)
# Do not treat a pause as a recurring recording.
peak=max(abs(audio.min()),audio.max())
truepeak=0
mins=[];maxs=[];same=0;active=0;clips=0
prev=None
for at in range(0,len(audio),sr):
    part=audio[at:at+sr]
    clips+=np.count_nonzero(np.abs(part)>=1)
    truepeak=max(truepeak,float(np.abs(resample_poly(part,4,1,axis=0)).max()))
    for block in np.split(part,10):
        if np.max(abs(block))>.0001:
            active+=1
            same+=int(prev is not None and np.array_equal(block,prev))
            prev=block
    windows=part.reshape(50,-1)
    mins.extend(windows.min(axis=1))
    maxs.extend(windows.max(axis=1))
report=dict(rate=sr,seconds=len(audio)/sr,channels=2,peak=float(peak),dBFS=20*math.log10(peak),
    truePeak4x=20*math.log10(truepeak),clipped=int(clips),starts=len(starts),consecutiveSourceRepeats=repeat,
    lengths={k:len(v) for k,v in perLength.items()},active100ms=active,adjacentIdentical100ms=same)
print(report)
(root/(prefix+'levels.json')).write_text(json.dumps(report,indent=2)+'\n')
fig,axs=plt.subplots(3,1,figsize=(13,6),layout='constrained')
for ax in axs:
    ax.set_facecolor('#0d292d')
    ax.set_ylabel('amplitude')
    ax.grid(alpha=.18)
axs[0].fill_between(np.arange(len(mins))/50,mins,maxs,color='#7cdbbb')
axs[0].set(ylim=(-1,1),xlabel='seconds',title=f"Game only  /  {len(audio)/sr:.0f} s   |   sample peak {report['dBFS']:.2f} dBFS   |   clips {clips}")
for ax,sec in zip(axs[1:],[int(np.argmax(maxs)/50),12]):
    a=audio[sec*sr:(sec+1)*sr]
    ax.plot(np.arange(len(a))/sr+sec,a[:,0],color='#f7c472',lw=.55)
    ax.set(xlabel='seconds',ylabel='left channel')
fig.savefig(root/(prefix+'wave.png'),dpi=120)
subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(sr),'-ac','2','-i',str(raw),'-sample_fmt','s32','-compression_level','6',str(root/(prefix+'dry.flac'))],check=True)
if not original:assert repeat==same==clips==0 and truepeak<1
