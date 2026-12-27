from measure import *
from contextlib import contextmanager
DEST=GAME/'evidence'/'again'
DEST.mkdir(exist_ok=True)
@contextmanager
def lab():
 with tempfile.TemporaryDirectory(prefix='grain-check-') as tmp:
    subprocess.run(['node',str(D/'replay.mjs'),tmp],check=True)
    with ThreadingHTTPServer(('127.0.0.1',24831),partial(Quiet,directory=tmp)) as server:
        Thread(target=server.serve_forever,daemon=True).start()
        try:
            with sync_playwright() as pw:
                b=pw.chromium.launch(channel='msedge',headless=False,args=['--window-size=1320,930','--window-position=-2600,0','--disable-features=CalculateNativeWinOcclusion','--disable-backgrounding-occluded-windows'])
                try:yield b
                finally:b.close()
        finally: server.shutdown()
def enter(b,mobile=False,lobby=True):
    p=b.new_page(viewport=dict(width=390,height=844) if mobile else dict(width=1280,height=720),has_touch=mobile,is_mobile=mobile)
    p.on('pageerror',lambda e:print(str(e)[:160],flush=True))
    if lobby:
        p.goto('http://127.0.0.1:24831/')
        p.locator('a[href*="grain-asmr"].btn-play').first.click(timeout=8000)
    else:p.goto(URL)
    p.wait_for_function("window.beginRun && !document.querySelector('#play').disabled")
    return p
def gesture(p,touch):
    cdp=p.context.new_cdp_session(p)
    def send(k,x,y):
        if not touch:
            p.mouse.move(x,y)
            if k=='Start':p.mouse.down()
            if k=='End':p.mouse.up()
        else:cdp.send('Input.dispatchTouchEvent',dict(type='touch'+k,touchPoints=[] if k=='End' else [dict(x=x,y=y,force=.5)]))
    return send
def five(p,mobile,label):
    send=gesture(p,mobile)
    name=label+('-touch' if mobile else '-mouse')
    rows=[]
    for n in range(5):
        p.evaluate('beginRun('+str(719+n)+')')
        if mobile:p.tap('#play')
        else:p.click('#play')
        view=p.evaluate('auditRun().layout')
        def xy(x,y):
            if not mobile:return 640+(x-640)*5.25/view[1],360+(y-360)*5.25/view[1]
            return 195+(x-640)*view[1]/view[0]*390/720,422+(y-360)*844/720*5.25/view[1]
        start=time.monotonic()
        choices=[]
        if label=='read':
            p.evaluate("""() => {
                window.seen='';
                const box=document.querySelector('#preview');
                new MutationObserver(()=>{if(!box.hidden)window.seen=box.textContent})
                  .observe(box,{childList:true,attributes:true});
            }""")
        for j in range(10):
            if time.monotonic()-start>28:break
            side=1 if j%2 else -1
            x=640+side*(30+j*9)
            y=[255,240,300,260,250][n]
            if label=='read':p.evaluate("window.seen=''")
            send('Start',*xy(x,y))
            p.wait_for_timeout([800,50,550,650,150][n])
            if label=='read':
                text=p.evaluate("window.seen")
                choices.append([text,side])
                if '左碗' in text:side=-1
                if '右碗' in text:side=1
            if n==2:
                x-=side*80;y+=60;send('Move',*xy(x,y))
            if n==3:
                send('Move',*xy(x+side*60,y+120));x-=side*45;y+=35;send('Move',*xy(x,y))
            steps=[6,1,3,2,1][n]
            for i in range(1,steps+1):send('Move',*xy(x+(640+side*142-x)*i/steps,y+(505-y)*i/steps))
            p.wait_for_timeout([400,20,100,300,30][n]);send('End',*xy(640+side*142,505))
            p.wait_for_timeout(900)
        p.wait_for_function("readyFor()==='finish'",timeout=45000)
        r=p.evaluate('auditRun()')
        r['choices']=choices
        rows.append(r)
        print(name,n+1,r['first'],r['good'],r['bad'],r['points'],len(r['inputs']),flush=True)
        p.screenshot(path=str(DEST/f'{name}{n+1}.jpg'),quality=86)
        (DEST/(name+'.json')).write_text(json.dumps(rows))
def stream15(p,label):
    p.keyboard.press('m');p.keyboard.press('h')
    p.evaluate('beginRun(null)')
    for i in range(60):
        p.wait_for_timeout(15000)
        r=p.evaluate('auditRun()')
        assert r['sound'] and r['visible'] and r['mode']=='watch'
        if i%10==0:print(label,i,r['round'],r['worst'][0],flush=True)
    (DEST/(label+'-live.json')).write_text(json.dumps(r))
if __name__=='__main__':
    name=sys.argv[1]
    with lab() as b:
        for mobile in [False,True]:
            p=enter(b,mobile)
            five(p,mobile,name)
            p.close()
        if name!='read':
            p=enter(b)
            stream15(p,name)
