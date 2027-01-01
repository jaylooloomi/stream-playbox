"""Exercise the production reader at Japanese control anchors across four locales."""
import os, shutil, json
from pathlib import Path
from playwright.sync_api import sync_playwright
base=os.environ.get('PLAYBOX_URL','http://127.0.0.1:8552/vtuber-playbox/')
root=Path(__file__).resolve().parents[1]
rows=(root/'src/paper/tales.txt').read_text().strip().split('\n\n')
tasks=(root/'src/paper/prompts.txt').read_text().strip().split('\n\n')
assert len(rows)==len(tasks)==20
for book,actions in zip(rows,tasks):
    assert len(book.splitlines())==len(actions.splitlines())
    assert all(len(row.split('|'))==3 and all(row.split('|')) for row in actions.splitlines())
for number,book in enumerate(rows,1):
    voice=json.loads((root/f'public/paper/voice/{number}.json').read_text())
    assert len(voice)==len(book.splitlines())
    for line,recording in zip(book.splitlines(),voice):
        assert len(line.split('|'))==3
        for text in line.split('|'):
            assert len(text.split('~'))==len(recording) and all(text.split('~')),(number,text)
check=r"""([count,custom])=>{
 const $=s=>document.querySelector(s), issues=[];
 const controls='nav a,#studioOpen,#moreOpen,h1,#spread,#speak,#prev,#dots,#next,#favoriteStory,#sleepTimer';
 const rects=()=>[...document.querySelectorAll(controls)].map(el=>{
    const r=el.getBoundingClientRect();
    return [el.id||el.tagName,r.x+scrollX,r.y+scrollY,r.width,r.height].map(x=>typeof x==='number'?Math.round(x*10)/10:x)
 });
 const change=lang=>{
    $('#moreOpen').click();
    $('#languageToggle').click();
    $('#languageMenu button[value="'+lang+'"]').click();
    if($('#moreSheet').open)$('#moreSheet').close();
 };
 if(custom){
    $('#studioOpen').click();
    $('[name=child]').value='Luna';$('[name=feeling]').value='OK';
    for(const s of ['child','feeling'])$(`[name=${s}]`).dispatchEvent(new Event('input',{bubbles:true}));
    $('[name=pal][value="小熊"]').checked=true;
    $('#wizard').requestSubmit();
 }

 for(let page=1;page<=count;page++){
   const lines=new Set();let ref;
   for(const lang of ['ja','en','ko','zh-TW']){
     change(lang);
     if($('#moreSheet').open||$('#language').value!==lang||$('#folio').textContent!==page+' / '+count)issues.push(['state',page,lang]);
     const line=$('#line').textContent;
     if(custom&&!$('#guide').textContent.includes('Luna'))issues.push(['name',page,lang]);
     if(!line||lines.has(line)||(['en','ko'].includes(lang)&&/\p{Script=Han}/u.test(line)))issues.push(['language',page,lang,line]);
     lines.add(line);
     const frame=$('#spread').getBoundingClientRect();
     if(Math.abs(frame.height-frame.width*(innerWidth<=640?1:9/16))>1)
       issues.push(['picture',page,lang,frame.width,frame.height]);
     $('#moreOpen').click();
     if($('#languageMenu [aria-checked=true]')?.value!==lang||!$('#languageMenu').hidden||!$('.locale .fold').getBoundingClientRect().width)
       issues.push(['selector',page,lang]);
     $('#moreSheet').close();
     const badge=$('#folio').getBoundingClientRect(), mid=$('#folio span:nth-child(2)').getBoundingClientRect();
     if(Math.abs(mid.x+mid.width/2-badge.x-badge.width/2)>.5 ||
        Math.abs(mid.y+mid.height/2-badge.y-badge.height/2)>.5)
       issues.push(['page number',page,lang]);
     const cur=rects();
     if(!ref)ref=cur;
     cur.forEach((r,i)=>{if(String(r)!==String(ref[i]))issues.push(['position',page,lang,r,ref[i]])});
     if(document.documentElement.scrollWidth>innerWidth)issues.push(['width',page,lang]);
     for(const el of document.querySelectorAll('#line,#guide,h1,.explain,.friend-name,.turn button,summary,#wizard button')){
       if(el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1)issues.push(['clip',page,lang,el.id||el.className||el.tagName,el.scrollHeight,el.clientHeight])
     }
   }
   $('#next').click();
 }
 if(custom){$('#studioOpen').click();$('#forget').click()}
 return issues
}"""
with sync_playwright() as w:
    options={}
    if base.startswith('https:') and os.getenv('HTTPS_PROXY'):options['proxy']={'server':os.getenv('HTTPS_PROXY')}
    b=w.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox'],**options)
    t=b.new_page(viewport=dict(width=375,height=812),has_touch=True,is_mobile=True)
    t.emulate_media(reduced_motion='reduce')
    t.set_default_timeout(90000)
    errors=[]
    t.on('pageerror',lambda e:errors.append(str(e)))
    t.route('https://fonts.*/**',lambda route:route.abort())
    t.goto(base+'#paper',wait_until='domcontentloaded')
    urls=t.locator('#paper li a')
    urls.first.wait_for()
    links=urls.evaluate_all('els=>els.map(e=>e.href)')
    assert len(links)==20
    for n,url in enumerate(links,1):
        if n>int(os.getenv('BOOKS','20')):break
        t.goto(url,wait_until='domcontentloaded')
        t.wait_for_selector('#moreOpen')
        t.evaluate('document.fonts.ready')
        for width in [320,375,1280]:
            t.set_viewport_size(dict(width=width,height=812))
            for custom in [False,True]:
                issues=t.evaluate(check,[20,custom])
                if issues:
                    print(n,width,custom,len(issues),issues[:3],flush=True)
                    errors.extend(issues)
            if n==1 and width==375:
                for lang in ['en','ja','ko','zh-TW']:
                    t.click('#moreOpen')
                    t.click('#languageToggle')
                    t.click(f'#languageMenu [value="{lang}"]')
                    t.screenshot(path=f'/tmp/story-{lang}.jpg',full_page=True)
        print('checked',n,flush=True)
    b.close()
    assert not errors,(len(errors),errors[:3])
