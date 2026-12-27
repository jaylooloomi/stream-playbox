from replay import *
from PIL import Image
with lab() as b:
    p=enter(b,False,False)
    p.keyboard.press('h');p.keyboard.press('m')
    p.evaluate('beginRun(719)')
    p.evaluate("document.querySelector('#next').click()")
    shots=[]
    for sec in [1.4,17,34.6]:
        p.wait_for_function(f'auditRun().worst.length>0 && shotState().clock>={sec}',timeout=60000)
        name=DEST/f'heap{int(sec)}.jpg'
        p.screenshot(path=str(name),quality=95)
        shots.append(p.evaluate('shotState()'))
    print(shots,flush=True)
    (DEST/'heap.json').write_text(json.dumps(shots))
    sheet=Image.new('RGB',(3*608,720))
    for i,sec in enumerate([1,17,34]):
        sheet.paste(Image.open(DEST/f'heap{sec}.jpg').crop((336,0,944,720)),(608*i,0))
    sheet.save(DEST/'heap.jpg',quality=95)
    p.click('#join')
    p.wait_for_timeout(800)
    x,y=p.evaluate('aGrain(0)')
    p.mouse.move(x,y)
    p.wait_for_timeout(200)
    p.screenshot(path=str(DEST/'preview.jpg'))
    p.close()
    p=enter(b,True,False)
    p.tap('#play');p.wait_for_timeout(900)
    send=gesture(p,True)
    for i in range(2):
        if i:p.tap('#bundle')
        x,y=p.evaluate('aGrain('+str(i)+')')
        send('Start',x,y)
        p.wait_for_timeout(140)
        p.screenshot(path=str(DEST/f'finger{i}.png'))
        p.wait_for_timeout(260)
        xx,yy=p.evaluate('coords('+str(2 if i else -2)+',-2)')
        send('Move',xx,yy)
        p.wait_for_timeout(420)
        p.screenshot(path=str(DEST/f'bowl{i}.png'))
        send('End',xx,yy)
        p.wait_for_timeout(700)
    r=p.evaluate('auditRun()')
    print(r['inputs'],r['good'],flush=True)
    (DEST/'touch.json').write_text(json.dumps(r))
    assert len(r['inputs'][0]['held'])==1 and len(r['inputs'][1]['held'])>1
