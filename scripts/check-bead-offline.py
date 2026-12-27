"""Verify the self-contained HTML without a server or network."""
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=pw.chromium.executable_path,
                                args=["--enable-unsafe-swiftshader"])
    context = browser.new_context(offline=True,viewport={"width":375,"height":680},has_touch=True)
    page = context.new_page()
    errors = []
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.on('request',lambda req: errors.append(req.url[:100]) if req.url.startswith(('https:', 'http:')) else None)
    page.add_init_script("""
      Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>window.code=text}})
      window.loops=0
      const start=AudioBufferSourceNode.prototype.start
      AudioBufferSourceNode.prototype.start=function(...args){
        if(this.loop && this.buffer.duration>38)window.loops++
        return start.apply(this,args)
      }
    """)
    page.goto(Path('playtest/Magnetic-Pen.html').resolve().as_uri())
    page.wait_for_selector('#quickMenu',state='attached')
    page.tap('#playGuide')
    page.tap('#quickMenu [data-action="write"]')
    assert page.locator('#lettering input').evaluate('el=>document.activeElement===el')
    field = page.locator('#lettering input')
    page.click('#schedule')
    entries = page.locator('#entries')
    entries.fill('平安')
    for flags in [{'isComposing': True}, {'keyCode': 229}]:
        entries.dispatch_event('keydown', {'key': 'Enter', **flags})
        assert entries.input_value() == '平安'
    entries.press('Shift+Enter')
    assert entries.input_value() == '平安\n'
    entries.press('Enter')
    assert entries.input_value() == ''
    page.click('#playNow')
    field.fill('　 ')
    field.press('Enter')
    assert field.evaluate('el=>!el.validity.valid')
    assert page.is_visible('#schedule.active')
    field.fill('快樂')
    for flags in [{'isComposing': True}, {'keyCode': 229}]:
        field.dispatch_event('keydown', {'key': 'Enter', **flags})
        assert page.is_visible('#schedule.active')
    field.press('Enter')
    assert not page.is_visible('#schedule.active')
    assert field.evaluate('el=>el.validity.valid && document.activeElement!==el')
    page.click('#sound')
    for i in range(5):
        page.locator('#mixer section button').nth(i).click()
        page.wait_for_function('n=>loops===n',arg=i+1)
    page.click('#power')
    page.click('#mixDone')
    page.click('#clear')
    assert not page.is_visible('#playGuide')
    page.touchscreen.tap(180,310)
    page.click('#share')
    code = page.evaluate('window.code')
    assert code.startswith('#art=') and len(code)==7
    page.click('#play')
    for value in [code,'#quiz=06n0dr0kv0rz0z3']:
        if value == code:
            page.tap('#playGuide')
        else:
            page.touchscreen.tap(187,320)
        page.once('dialog',lambda d: d.accept(value))
        page.locator('#quickMenu button:not([data-action])').click()
        page.wait_for_function('v=>location.hash===v',arg=value)
        page.wait_for_selector('#quickMenu',state='hidden')
    page.click('#start')
    assert not page.is_visible('#playGuide')
    page.keyboard.press('1')
    page.wait_for_selector('#answers button:first-child.right')
    for _ in range(4):
        page.wait_for_selector('#answers button:enabled')
        page.keyboard.press('1')
        page.wait_for_selector('#answers button:first-child.right')
    page.click('#invite')
    assert page.evaluate('window.code') == '#quiz=06n0dr0kv0rz0z3'
    assert not errors,errors
    browser.close()
    print('Offline artwork, quiz and five music loops passed')
