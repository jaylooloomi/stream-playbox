"""Run every original offline from page one until natural replay, in real time."""
import asyncio, os, re, shutil, json, time
from pathlib import Path
from playwright.async_api import async_playwright

base = os.getenv('PLAYBOX_URL','http://127.0.0.1:8673/vtuber-playbox/').rstrip('/')+'/'
out = Path(os.getenv('STORY_OUTPUT','/tmp/story-complete'))
out.mkdir(exist_ok=True,parents=True)
books = dict(sorted((int(re.search(r'data-id="(\d+)"',f.read_text())[1]),base+'games/'+f.parent.name+'/') for f in Path('games').glob('paper-*/index.html')))
assert len(books)==20
langs=['zh-TW','en','ja','ko']
companions = ('rabbit','bear','fox') if os.getenv('STORY_CUSTOM')=='1' else (None,)
probe = """() => {
 const get=id=>document.getElementById(id);
 const rows=window.audit=[];
 const current=()=>+get('folio').firstElementChild.textContent;
 const started=performance.now();
 let turn=0;
 document.addEventListener('animationend',e=>{
   if(e.target.matches('.turning')) turn++;
 },true);
 const sample=()=>{
   let n=current(), stage=document.querySelector('.paper-stage');
   if(!stage || !n) return;
   let last=rows.at(-1);
   if(last?.n!==n) rows.push({n,t:Math.round(performance.now()-started),captions:[],audio:0,motion:0,turn,art:false,frames:0});
   let r=rows.at(-1);
   r.turn=turn;
   if(!get('host').hidden && get('line').hidden && get('subtitle').textContent){
     r.frames++;
     const prop=stage.querySelector('.story-prop');
     if(prop){
       r.prop=prop.dataset.actor;
       r.cast=[...stage.querySelectorAll('.stand.cast-member')].map(el=>el.dataset.actor);
       if(prop.classList.contains('grounded') && !stage.querySelector('.contact-shadow:not([hidden])'))r.badPose=true;
       const {left,bottom,transform}=prop.style;
       if(!left||!bottom||!transform||stage.querySelector('.joint,.hand'))r.badPose=true;
       if(prop.classList.contains('grounded'))r.grounded=true;
     }
     const text=get('subtitle').textContent;
     if(text!==r.captions.at(-1))r.captions.push(text);
     if(+get('mouth').getAttribute('ry')>1.01)r.audio++;
     r.scene=stage.dataset.scene;
     let pose=[...stage.querySelectorAll('[data-actor]')].map(a=>a.style.transform+a.style.left+a.style.bottom).join('');
     if(pose && pose!==r.pose){r.motion++;r.pose=pose}
     if(!r.art)r.art=[get('plate'),...stage.querySelectorAll('img')].every(i=>i.complete&&i.naturalWidth>0);
   }
   if(get('halt').hidden&&rows.length&&rows[0].frames){
     window.done={rows,notice:get('notice').textContent,button:get('speak').ariaLabel,duration:Math.round(performance.now()-started)};
     clearInterval(id);
   }
 };
 const id=setInterval(sample,120);
 new MutationObserver(sample).observe(get('subtitle'),{childList:true,characterData:true,subtree:true});
}"""

if os.getenv('STORY_BOOK'):
    book=int(os.environ['STORY_BOOK'])
    books={book:books[book]}
ends=dict(zip(langs,['故事說完了，晚安。','The end. Good night!','おしまい。おやすみなさい。','이야기 끝. 잘 자요!']))

def expected(n,lang):
    code='zh' if lang=='zh-TW' else lang
    chapters=json.loads(Path(f'src/paper/night/{n}.json').read_text())[code]
    spreads=json.loads(Path(f'src/paper/spreads/{n}.json').read_text())
    result=[]
    width=len(spreads)//len(chapters)
    for i,chapter in enumerate(chapters):
        cues=[text for clip in chapter for _,text in clip['captions']]
        start=0
        for row in spreads[i*width:(i+1)*width]:
            end=row[4][code][0]
            result.append(cues[start:end])
            start=end
        assert start==len(cues)
    return result

def check_story(rows, n, lang, friend):
    if not friend:
        return [r['captions'] for r in rows]==expected(n,lang)
    code='zh' if lang=='zh-TW' else lang
    book=json.loads(Path(f'src/paper/leads/{n}.json').read_text())
    voices=json.loads(Path('src/paper/leads/0.json').read_text())[code]
    for i,r in enumerate(rows):
        captions=[text for _,text in book[code][i]['captions']]
        if r['captions'][-len(captions):]!=captions or r.get('prop')!=book['cast'][i][2]:
            return False
        if sorted(r.get('cast',[]))!=sorted(['child',friend]):
            return False
        if i in (0,5,14,19):
            clip=(8 if i==0 else 11 if i==19 else 5)+companions.index(friend)
            if voices[clip]['captions'][0][1] not in r['captions']:
                return False
    return True

async def suite(browser,mobile,locales,friend=None):
    name='mobile' if mobile else 'desktop'
    ctx=await browser.new_context(is_mobile=mobile,has_touch=mobile,locale='zh-TW',
        viewport={'width':390 if mobile else 1280,'height':844 if mobile else 900},
        device_scale_factor=float(os.getenv('DPR','1')))
    ctx.set_default_timeout(120000)
    p=await ctx.new_page()
    for n,url in books.items():
        await p.goto(url,wait_until='domcontentloaded',timeout=120000)
        await p.click('#moreOpen')
        await p.click('#tab-offline')
        await p.click('#saveSelected')
        await p.wait_for_selector('#offlineBook[data-state=ready]',timeout=180000)
        print(name,'download',n)
    await p.close()
    await ctx.set_offline(True)
    sem=asyncio.Semaphore(int(os.getenv('TABS','1')))
    launch=asyncio.Lock()
    async def play(n):
        for lang in locales:
            label=f'{name}-{n:02}-{lang}' + ('-'+friend if friend else '')
            target=out/(label+'.json')
            target.unlink(missing_ok=True)
            async with sem:
                p=await ctx.new_page()
                errors=[]
                p.on('pageerror',lambda e:errors.append(str(e)))
                p.on('requestfailed',lambda r:errors.append(r.url) if r.url.startswith(base) and r.failure!='net::ERR_ABORTED' else None)
                try:
                    async with launch:
                        await p.add_init_script(f"localStorage.removeItem('paper.reader.v1.{n}');localStorage.setItem('pawty_portal_locale','{lang}')")
                        res=await p.goto(books[n],wait_until='domcontentloaded',timeout=120000)
                        assert res.from_service_worker and await p.evaluate('!navigator.onLine')
                        await p.wait_for_selector('#offlineBook[data-state=ready]', state='attached')
                        assert await p.input_value('#language')==lang
                        if friend:
                            hit=p.tap if mobile else p.click
                            await hit('#studioOpen')
                            await p.fill('#wizard [name=child]', '小葵')
                            await hit(f'#wizard fieldset label:nth-of-type({companions.index(friend)+1})')
                            await hit('#wizard [type=submit]')
                            await p.wait_for_selector('#studioSheet',state='hidden')
                            await p.wait_for_selector(f'.cast-member[data-actor={friend}]',state='attached')
                            await p.wait_for_selector('.book-turn',state='detached')
                        await p.evaluate(probe)
                        await (p.tap if mobile else p.click)('#speak')
                    print(time.strftime('%T'),label,'start')
                    for _ in range(100):
                        await asyncio.sleep(6)
                        record=await p.evaluate('window.done || {rows:window.audit}')
                        target.write_text(json.dumps(record,ensure_ascii=False))
                        if 'duration' in record:break
                    rows=record['rows']
                    record['errors']=errors
                    record['passed']=bool(not errors and record.get('notice')==ends[lang] and check_story(rows,n,lang,friend) and 'duration' in record and
                        len(rows)==20 and all(r['scene']==f"{n}-{i+1}" and r['n']==i+1 and r['turn']==i and r['captions'] and r['audio'] and r['motion']>1 and r['art'] and r.get('prop') and not r.get('badPose') for i,r in enumerate(rows)))
                    target.write_text(json.dumps(record,ensure_ascii=False))
                    print(time.strftime('%T'),label,record['passed'],len(rows),errors[:2])
                except Exception as e:
                    print(label,repr(e)[:220])
                finally:
                    await p.close()
    await asyncio.gather(*(play(n) for n in books))
    await ctx.close()

async def main():
    async with async_playwright() as pw:
        browser=await pw.chromium.launch(executable_path=None if os.getenv('BUNDLED_BROWSER') else shutil.which('chromium'),args=['--no-sandbox','--disable-gpu','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows'])
        groups=[langs] if companions[0] else [langs[:2],langs[2:]]
        await asyncio.gather(*(suite(browser,mobile,part,friend) for mobile in (True,False)
                               for part in groups for friend in companions))
        await browser.close()
    for n in books:
        for device in ('mobile','desktop'):
            for lang in langs:
                for friend in companions:
                    label=f'{device}-{n:02}-{lang}' + ('-'+friend if friend else '')
                    path=out/(label+'.json')
                    assert json.loads(path.read_text())['passed'],path
if __name__=='__main__':
    asyncio.run(main())
