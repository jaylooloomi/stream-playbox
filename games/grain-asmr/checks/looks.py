"""One screenshot pass over the show, a challenge and the result, desktop or phone.
Also asserts the flow bugs found in review stay fixed."""
from replay import *
def drop(p,send,k,wrong=False,at=None):
    x,y=p.evaluate(f'aGrain({k})')
    send('Start',x,y);p.wait_for_timeout(430)
    if at:p.screenshot(path=str(OUT2/(at+'-hold.jpg')),quality=88)
    side=(1 if k else -1)*(-1 if wrong else 1)
    x,y=p.evaluate(f'coords({side*2.04},-2.0)')
    send('Move',x,y);p.wait_for_timeout(230);send('End',x,y)
    p.wait_for_timeout(330)
def play(p,tag,touch):
    send=gesture(p,touch)
    p.wait_for_timeout(700)
    assert p.evaluate('remaining')==30, 'clock must wait for the first press'
    p.screenshot(path=str(OUT2/(tag+'-start.jpg')),quality=88)
    for i in range(4):
        drop(p,send,i%2,at=tag if i==0 else None)
        if i==3:p.screenshot(path=str(OUT2/(tag+'-chain.jpg')),quality=88)
        p.wait_for_timeout(380)
    drop(p,send,0,True)
    p.screenshot(path=str(OUT2/(tag+'-wrong.jpg')),quality=88)
    p.wait_for_function('remaining<3.6',timeout=40000)
    p.screenshot(path=str(OUT2/(tag+'-last.jpg')),quality=88)
    # Buzzer: hold a grain over the correct bowl until time runs out.
    p.wait_for_function('remaining<1.0',timeout=9000)
    x,y=p.evaluate('aGrain(0)');send('Start',x,y);p.wait_for_timeout(420)
    before=p.evaluate('tally().good')
    x,y=p.evaluate('coords(-2.04,-2.0)');send('Move',x,y)
    p.wait_for_function("readyFor()==='finish'",timeout=9000)
    after=p.evaluate('tally().good')
    p.wait_for_timeout(400)
    p.screenshot(path=str(OUT2/(tag+'-end.jpg')),quality=88)
    print(tag,'buzzer grain counted',before,after,flush=True)
    assert after==before+1
    send('End',x,y)
if __name__=='__main__':
    OUT2=DEST/sys.argv[1];OUT2.mkdir(exist_ok=True)
    with lab() as b:
        if 'watch' in sys.argv or 'desk' in sys.argv:
            p=enter(b,False,False)
            if not p.evaluate("document.body.classList.contains('clean')"):p.keyboard.press('h')
        if 'watch' in sys.argv:
            p.evaluate('beginRun(719)')
            for sec in [1.4,17,31.5]:
                p.wait_for_function(f'shotState().clock>={sec}',timeout=60000)
                p.screenshot(path=str(OUT2/f'watch{int(sec)}.jpg'),quality=90)
        if 'desk' in sys.argv:
            p.evaluate('beginRun(719)');p.click('#join')
            play(p,'desk',False)
            p.wait_for_function("readyFor()==='watch'",timeout=16000)
            assert p.evaluate("document.body.classList.contains('clean')"), 'stream must return to its clean view'
            p.close()
        if 'phone' in sys.argv:
            p=enter(b,True,False);p.evaluate('beginRun(719)');p.tap('#play')
            play(p,'phone',True)
