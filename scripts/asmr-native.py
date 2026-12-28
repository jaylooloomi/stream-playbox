"""Exercise real HTMLMediaElement playback with both Web Audio constructors hidden."""
import sys
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(args=['--disable-webgl'])
    page = browser.new_page()
    page.set_default_timeout(6000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.add_init_script("""
        window.AudioContext=window.webkitAudioContext=undefined
        const Native=window.Audio
        window.media=[]
        window.notes=[]
        window.Audio=function(url){
          const a=new Native(url)
          media.push(a)
          a.addEventListener('playing',()=>{
            if(!a.loop)notes.push({url,rate:a.playbackRate,gain:a.volume})
          })
          return a
        }
    """)
    page.goto(sys.argv[1]+'?sound=66')
    page.click('#play')
    for n in range(66,74):
        if n!=66:
            page.click('#open')
            page.fill('#search',str(n).zfill(3))
            page.click('.pick')
        page.wait_for_function('media.slice(-4).length===4 && media.slice(-4).every(a=>a.readyState>=2)')
        page.evaluate('notes.length=0')
        for i in range(5):
            page.keyboard.press(str(i+1))
            page.wait_for_function('n=>notes.length===n',arg=i+1)
            page.wait_for_function('media.slice(-3).every(a=>a.ended||a.paused)')
        notes=page.evaluate('notes')
        assert all(a['url']!=b['url'] and a['rate']<b['rate'] for a,b in zip(notes,notes[1:])),notes
        assert all(a['gain']>0 for a in notes)
        assert page.evaluate('media.at(-4).currentTime>.25 && media.at(-4).playbackRate===1')
        assert page.evaluate('media.slice(0,-4).every(a=>a.paused&&!a.hasAttribute("src"))')
        print(n,'passed',flush=True)
    page.click('#echo')
    page.wait_for_function('notes.length===8')
    page.click('#play')
    assert page.evaluate('media.every(a=>a.paused&&!a.hasAttribute("src"))')
    assert not errors,errors
    browser.close()
