"""Offline audit. Run with python scripts/audit-story-dubs.py [raw directory].
Requires numpy and libsndfile with MP3 support. Does not call a voice service.
"""
from pathlib import Path
import sys, json, csv, ctypes as c, ctypes.util
from tempfile import TemporaryDirectory
import numpy as np
root=Path(__file__).resolve().parents[1]
voices=root/'public/paper/voice'
raw=Path(sys.argv[1]) if len(sys.argv)>1 else None
sf=c.CDLL(ctypes.util.find_library("sndfile"))
sf.sf_open.restype=c.c_void_p
sf.sf_readf_float.restype=c.c_int64
def decode(path):
    info=(c.c_int*10)()
    f=c.c_void_p(sf.sf_open(bytes(path),16,c.byref(info)))
    assert f,path
    try:
        rate=info[2]
        assert rate>0 and info[3]==1
        a=np.empty(rate*30,np.float32)
        count=sf.sf_readf_float(f,c.c_void_p(a.ctypes.data),c.c_int64(a.size))
        assert .2*rate<count<a.size
        samples=a[:count]
        amp=np.abs(samples)
        assert amp.max()>.01
        return samples,rate,int(np.argmax(amp>=amp.max()*.05))
    finally:
        sf.sf_close(f)

def head_match(path,b,s,onset):
    a,r,start=decode(path)
    assert r==s
    # Compare the quiet lead as well as the first voiced phoneme.
    start=max(0,start-round(.045*r))
    x=a[start:start+round(.35*r)]
    at=max(0,onset-round(.045*s))
    margin=round(.03*s)
    y=b[max(0,at-margin):at+len(x)+margin]
    match=np.correlate(y,x,'valid')
    pos=np.argmax(match)
    score=float(match[pos]/(np.linalg.norm(x)*np.linalg.norm(y[pos:pos+len(x)])))
    assert score>.9,(path,score)
    return round(score,5)

def audit(outfile):
    rows=(root/'src/paper/tales.txt').read_text().strip().split('\n\n')
    writer=csv.writer(outfile)
    writer.writerow(['locale','book','page','cue','file','text','mood','onset_s','duration_s','head_similarity'])
    with TemporaryDirectory() as folder:
        clip=Path(folder)/'clip.mp3'
        for col,lang in enumerate(['en','ja','ko','zh-TW']):
            count=0
            for n,book in enumerate(rows,1):
                base=voices/('' if lang=='zh-TW' else lang)
                pages=json.loads((base/f'{n}.json').read_text())
                audio=(base/f'{n}.bin').read_bytes()
                offset=0
                assert len(pages)==len(book.splitlines())
                for p,(lines,row) in enumerate(zip(pages,book.splitlines()),1):
                    if col<3:assert [v['text'] for v in lines]==row.split('|')[col].split('~')
                    for j,line in enumerate(lines,1):
                        assert line['offset']==offset
                        clip.write_bytes(audio[offset:offset+line['size']])
                        offset+=line['size']
                        a,r,k=decode(clip)
                        assert 0<k/r<.15 and abs(k/r-line['onset_s'])<.001 and abs(len(a)/r-line['sec'])<.001
                        score=head_match(raw/line['file'],a,r,k) if raw else ''
                        writer.writerow([lang,n,p,j,line['file'],line['text'],line['mood'],round(k/r,5),round(len(a)/r,4),score])
                        count+=1
                assert offset==len(audio)
            assert count==156
if __name__=='__main__':audit(sys.stdout)
