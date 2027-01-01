"""Check independent bookmarks and expanded text across the entire shelf."""
import os,json,re,shutil
from pathlib import Path
from playwright.sync_api import sync_playwright
from urllib.parse import urljoin
BASE=os.getenv('PLAYBOX_URL','http://127.0.0.1:8639/vtuber-playbox/')
folder=Path(os.getenv('STORY_OUTPUT','/tmp/story-editions'))
folder.mkdir(exist_ok=True, parents=True)
mobile=os.getenv('STORY_MOBILE')=='1'
viewport={'width':390,'height':844} if mobile else {'width':1280,'height':960}
bookPaths=sorted([(int(re.search('data-id="([0-9]+)"',f.read_text())[1]),f.parent.name) for f in (Path(__file__).resolve().parents[1] / 'games').glob('paper-*/index.html')])
assert len(bookPaths)==20
langs=['en','ja','ko','zh-TW']
out=folder/'editions.json'
report={'base':BASE,'viewport':viewport,'cases':[],'failures':[]}
def save():
 out.write_text(json.dumps(report,indent=2,ensure_ascii=False))
test=r"""async ([lang,b]) => {
  const get=id=>document.getElementById(id);
  const check=(x,msg)=>{if (!x) throw Error(msg)};
  const click=id=>{const e=get(id);check(e.offsetWidth>0,'not visible: '+id);e.click()};
  const saved=()=>JSON.parse(localStorage.getItem('paper.reader.v1.'+b));
  const folio=()=>get('folio').textContent.replace(/\s/g,'');
  const studio=async()=>{
    if(get('moreSheet').open)get('moreSheet').close();
    if(get('studioSheet').open && !get('tailor').open)
      await new Promise(resolve=>get('studioSheet').addEventListener('close',resolve,{once:true}));
    click('studioOpen');
  };
  const text=()=>get('fullText').textContent.trim();
  const expand=()=>{click('moreOpen');if(get('fullText').hidden) click('transcript')};
  const expectOpen=()=>{
    check(!get('fullText').hidden && get('fullText').offsetHeight && text().length>0,'empty or hidden text');
    check(get('transcript').getAttribute('aria-expanded')==='true','aria-expanded');
    check(get('transcript').textContent===({'zh-TW':'收起全文',en:'Close text',ja:'本文を閉じる',ko:'본문 닫기'})[lang],'bad translation');
    check(document.documentElement.scrollWidth<=innerWidth,'overflow');
  };
  const switchLang=target=>{
    click('languageToggle');
    get('languageMenu').querySelector('[value="'+target+'"]').click();
    if(!get('moreSheet').open)click('moreOpen');
  };
  check(folio()==='1/20','unexpected start '+folio());
  click('next');
  expand();
  const prior=text();
  switchLang(lang);
  check(get('language').value===lang && folio()==='2/20','switch lost page');
  expectOpen();check(text()!==prior,'original not translated');
  const original=text();
  click('transcript');
  check(get('fullText').hidden && get('transcript').getAttribute('aria-expanded')==='false','not closed');
  await studio();
  const name=get('wizard').elements.namedItem('child');name.value='Luna';name.dispatchEvent(new Event('input',{bubbles:true}));
  get('wizard').querySelector('[value="小熊"]').click();
  get('wizard').querySelector('[type=submit]').click();
  check(folio()==='1/20' && get('guide').textContent.includes('Luna'),'custom missing');
  check(saved().other.page===1 && saved().profile.pal==='小熊','original position missing');
  click('next');click('next');expand();
  const custom=text();
  switchLang(lang==='ja'?'en':'ja');
  check(!get('fullText').hidden && text()!==custom,'custom did not translate');
  switchLang(lang);expectOpen();
  check(text()===custom && folio()==='3/20','custom position');
  await studio();click('original');
  check(folio()==='2/20' && saved().other.page===2 && text()===original && !saved().profile,'original resume');
  await studio();
  const label=get('resumeCustom').textContent;
  check(get('resumeCustom').scrollWidth<=get('resumeCustom').clientWidth+1,'custom resume overflow');
  click('resumeCustom');
  check(folio()==='3/20' && text()===custom && saved().other.page===1 && saved().profile.child==='Luna','custom resume');
  await studio();click('forget');
  check(!saved() && folio()==='1/20' && !get('guide').textContent.includes('Luna'),'clear');
  await studio();check(!get('resumeCustom').offsetWidth,'custom option after clear');
  get('tailor').open=false;
  await new Promise(resolve=>get('studioSheet').addEventListener('close',resolve,{once:true}));
  return {book:b,locale:lang,originalPage:2,customPage:3,resumeLabel:label,originalChars:original.length,customChars:custom.length,cleared:true};
}"""
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox'])
 report['chromium']=b.version
 page=b.new_page(viewport=viewport, is_mobile=mobile, has_touch=mobile, locale='zh-TW')
 page.set_default_timeout(90000)
 page.route('https://fonts.*/**',lambda r:r.abort())
 page.on('pageerror',lambda e:report['failures'].append({'runtime':str(e)}))
 for num,slug in bookPaths:
  url=urljoin(BASE,'games/'+slug+'/')
  try:
   page.goto(url,wait_until='domcontentloaded')
   page.wait_for_selector('#moreOpen')
   for lang in langs:
    report['cases'].append(page.evaluate(test,[lang,num]))
   print(num,slug,'OK',flush=True)
   if num==1:
    page.locator('#next').click()
    page.locator('#moreOpen').click()
    page.locator('#transcript').click()
    page.locator('#languageToggle').click()
    page.locator('#languageMenu [value=en]').click()
    page.locator('#moreOpen').click()
    assert page.locator('#fullText').is_visible()
    page.locator('#fullText').scroll_into_view_if_needed()
    page.screenshot(path=folder/'text.png')
    page.locator('#moreSheet .sheetClose').click()
    page.locator('#studioOpen').click()
    page.locator('[name=child]').fill('Luna')
    page.locator('#wizard [type=submit]').click()
    page.locator('#next').click()
    page.locator('#next').click()
    page.reload(wait_until='domcontentloaded')
    page.locator('#studioOpen').click()
    page.locator('#original').click()
    assert page.locator('#folio').inner_text().replace(' ','')=='2/20'
    page.reload(wait_until='domcontentloaded')
    page.locator('#studioOpen').click()
    page.locator('#resumeCustom').scroll_into_view_if_needed()
    page.screenshot(path=folder/'save.png')
    page.locator('#resumeCustom').click()
    assert page.locator('#folio').inner_text().replace(' ','')=='3/20'
    page.locator('#studioOpen').click()
    page.locator('#forget').click()
    page.reload(wait_until='domcontentloaded')
    page.locator('#studioOpen').click()
    assert not page.locator('#resumeCustom').is_visible()
    report['mouseReloadCase']=True
    page.locator('#studioSheet .sheetClose').click()
    page.locator('#moreOpen').click()
    page.locator('#languageToggle').click()
    page.locator('#languageMenu [value="zh-TW"]').click()
  except Exception as e:
   print(num,slug,repr(e),flush=True)
   report['failures'].append({'book':num,'issue':str(e)})
   if num==1:
    page.screenshot(path=folder/'failure.png')
    save()
    break
  save()
 b.close()
assert len(report['cases'])==80 and not report['failures']
