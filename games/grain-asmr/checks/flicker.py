"""Grab the real screen while the scene is frozen and compare with the finished
frame. Partly missing scenery is a half-drawn frame reaching the monitor, which
page screenshots cannot show. Grabs covered by another window are discarded."""
from replay import *
import ctypes,io
from PIL import Image,ImageGrab,ImageChops
user=ctypes.windll.user32
user.SetProcessDPIAware()
SIZE=(325,330)
def raise_window(title):
    h=[]
    @ctypes.WINFUNCTYPE(ctypes.c_bool,ctypes.c_void_p,ctypes.c_void_p)
    def each(w,_):
        t=ctypes.create_unicode_buffer(200);user.GetWindowTextW(ctypes.c_void_p(w),t,200)
        if title in t.value:h.append(w)
        return True
    user.EnumWindows(each,None)
    user.SetWindowPos(ctypes.c_void_p(h[0]),ctypes.c_void_p(-1),0,0,0,0,3)
def grabs(b,desync):
    p=b.new_page(viewport=dict(width=1280,height=720))
    def swap(route):
        r=route.fetch();t=r.text()
        for old in ['!0','!1','true','false']:t=t.replace('desynchronized:'+old,'desynchronized:'+('true' if desync else 'false'))
        route.fulfill(response=r,body=t)
    p.route('**/*.js',swap)
    p.goto(URL);p.wait_for_function("window.beginRun && !document.querySelector('#play').disabled")
    # Desktop grabs need the window on screen.
    c=b.new_browser_cdp_session();w=c.send('Browser.getWindowForTarget',dict(targetId=p.context.new_cdp_session(p).send('Target.getTargetInfo')['targetInfo']['targetId']))['windowId'];c.send('Browser.setWindowBounds',dict(windowId=w,bounds=dict(left=40,top=40)))
    p.evaluate("document.title='grain-flicker'");p.wait_for_timeout(300);raise_window('grain-flicker')
    p.evaluate('beginRun(719)');p.wait_for_timeout(2500);p.click('#pause');p.wait_for_timeout(2500)
    mode=p.evaluate("document.querySelector('canvas').getContext('webgl2').getContextAttributes().desynchronized")
    x,y,s=p.evaluate("[screenX+(outerWidth-innerWidth)/2,screenY+outerHeight-innerHeight-(outerWidth-innerWidth)/2,devicePixelRatio]")
    ref=Image.open(io.BytesIO(p.screenshot())).convert('L').crop((300,20,950,680)).resize(SIZE)
    box=tuple(int(v*s) for v in (x+300,y+20,x+950,y+680))
    shots=[];covered=0;end=time.time()+9
    while time.time()<end:
        shot=ImageGrab.grab(box).convert('L').resize(SIZE)
        d=sum(ImageChops.difference(ref,shot).histogram()[36:])
        if d>SIZE[0]*SIZE[1]*.45:covered+=1;continue
        shots.append(shot)
    # The desktop and page captures differ by a constant sub-pixel offset, so
    # the commonest desktop frame is the baseline for spotting unstable ones.
    from collections import Counter
    ref=Image.frombytes('L',SIZE,Counter(i.tobytes() for i in shots).most_common(1)[0][0])
    bad=[sum(ImageChops.difference(ref,i).histogram()[36:]) for i in shots]
    worst=shots[bad.index(max(bad))]
    if worst:
        pair=Image.new('L',(650,330));pair.paste(ref,(0,0));pair.paste(worst,(325,0));pair.save(DEST/f'flicker-{"on" if desync else "off"}.png')
    out=dict(desynchronized=mode,usable=len(bad),covered=covered,broken=sum(v>40 for v in bad),worst=max(bad,default=None))
    print(out,flush=True);p.close();return out
if __name__=='__main__':
    with lab() as b:rows=[grabs(b,True),grabs(b,False)]
    (DEST/'flicker.json').write_text(json.dumps(rows,indent=1))
