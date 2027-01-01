"""Open all three endings from a fresh start in each locale."""
import os,shutil
from pathlib import Path
from playwright.sync_api import sync_playwright
base=os.getenv("PLAYBOX_URL","http://localhost:8736/vtuber-playbox/").rstrip('/')+'/'
out=Path(os.getenv("STORY_OUTPUT","/workspace/forks"))
out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=shutil.which("chromium"),args=['--no-sandbox'])
 for w in (390,1280):
  p=b.new_page(is_mobile=w<500,has_touch=w<500,locale='zh-TW',viewport={'width':w,'height':844})
  p.goto(base+"games/paper-bedtime/",wait_until="domcontentloaded")
  click=p.tap if w<500 else p.click
  for lang in ['zh-TW','en','ja','ko']:
   if p.input_value('#language')!=lang:
    click('#moreOpen')
    click('#languageToggle')
    click('#languageMenu button[value="'+lang+'"]')
   click('#moreOpen')
   click('#forkLaunch')
   answers=set()
   for i in range(3):
    click(f'.forkActions button:nth-child({i+1})')
    click('.forkActions button')
    answers.add(p.inner_text('#forkStory p'))
    p.wait_for_function("Array.from(document.querySelectorAll('.forkScene img')).every(i=>i.naturalWidth>0)")
    assert p.evaluate('document.querySelector("#forkStory").scrollWidth<=innerWidth')
    p.wait_for_timeout(1050)
    p.screenshot(path=out/f'{w}-{lang}-{i}.jpg')
    click('.forkActions button:first-child' if i!=2 else '.forkActions button:last-child')
   assert len(answers)==3
   print(w,lang,'3 endings')
  click('#moreOpen')
  click('#forkLaunch')
  p.wait_for_selector('#forkStory[data-step="2"]',timeout=42000)
  print(w,'automatic ending')
  p.close()
 b.close()
