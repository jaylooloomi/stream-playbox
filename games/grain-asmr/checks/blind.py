"""Render identical contact fixtures through both versions' Web Audio paths."""
import base64,json,random,subprocess
import numpy as np
from scipy import signal
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from playtest import GAME,URL,sync_playwright

OUT=GAME/'evidence'/'harvest'
OLD=subprocess.check_output(['git','show','c6d3624:games/grain-asmr/sounds.js']).decode()
ACTIONS=['brush','pair','bowl','table']
def render():
    server=subprocess.Popen(['node','node_modules/vite/bin/vite.js','--host','127.0.0.1','--strictPort','--port','24831'])
    try:
        with sync_playwright() as pw:
            b=pw.chromium.launch(channel='msedge',headless=False,args=['--window-size=1320,850'])
            try:
                p=b.new_page(viewport={'width':1280,'height':720})
                assert server.poll() is None
                p.goto(URL)
                p.wait_for_function("!document.querySelector('#play').disabled")
                p.click('#pause')
                return p.evaluate("""async old=>{
                const baseline = await import('data:text/javascript;base64,'+old);
                const next = await import('./sounds.js');
                const clips=[];
                for(const [i,module] of [baseline,next].entries()){
                 for(const k of [0,1,4])for(const action of ['brush','pair','bowl','table']){
                  const ctx=new OfflineAudioContext(1,24000,48000);
                  const audio=module.makeSounds(ctx);
                  const grain={isDynamic:()=>true,userData:k,mass:()=>1,translation:()=>({x:2,y:action==='bowl'?-2:1.5})};
                  const chop={isDynamic:()=>false,isKinematic:()=>true};
                  const objects=[grain,action==='brush'?chop:action==='pair'?grain:null];
                  const world={
                    getCollider:i=>({parent:()=>objects[i]}),
                    contactPairsWith:(wood,f)=>{if(action==='brush')f(world.getCollider(0))},
                    contactPair:(a,b,f)=>f({numContacts:()=>1,contactImpulse:()=>2.5})
                  };
                  const tray={world,tips:[{collider:()=>world.getCollider(1)}]};
                  if(i){
                    const q=audio.prepare(tray,[]);
                    q.drainCollisionEvents=f=>{for(let j=0;j<3;j++)f(0,1,true)};
                    audio.contacts(tray,()=>[6,6]);
                    q.free();
                  }else{
                    audio.contacts(tray,2);
                    if(action==='bowl')audio.cue('bowl',0);
                  }
                  const pcm=(await ctx.startRendering()).getChannelData(0);
                  let str='';
                  for(const x of new Uint8Array(pcm.buffer))str+=String.fromCharCode(x);
                  clips.push([i,k,action,btoa(str)]);
                 }
                }
                return clips;
                }""",base64.b64encode(OLD.encode()).decode())
            finally:b.close()
    finally:server.terminate();server.wait()

def plots(clips):
    random.Random(6149).shuffle(clips)
    key={}
    waves={}
    for page in range(3):
        fig,axes=plt.subplots(4,4,figsize=(14,8),layout='constrained')
        for j in range(8):
            n=8*page+j
            v,k,a,s=clips[n]
            label=chr(65+n)
            key[label]=[v,k,a]
            y=np.frombuffer(base64.b64decode(s),dtype='<f4')
            waves[label]=y
            ax,sp=axes[2*(j//4):2*(j//4)+2,j%4]
            ax.set_title(label,weight='bold')
            ax.plot(np.arange(len(y))/48,y,lw=.5,color='#285567')
            ax.set(xlim=(0,500),ylim=(-.55,.55),ylabel='amplitude')
            f,t,z=signal.stft(y,48000,nperseg=384,noverlap=336)
            sp.imshow(20*np.log10(1e-7+abs(z[:81])),aspect='auto',origin='lower',extent=[0,500,0,10],cmap='magma',vmin=-85,vmax=-22)
            sp.set(ylabel='kHz',xlabel='ms')
        fig.savefig(OUT/f'blind-{page+1}.png',dpi=110)
        plt.close(fig)
    (OUT/'answer.json').write_text(json.dumps(key,indent=2)+'\n')
    np.savez_compressed(OUT/'fixtures.npz',**waves)

if __name__=='__main__':plots(render())
