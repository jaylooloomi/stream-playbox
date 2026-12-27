"""Compare challenge audio before the output mixer across two browser contexts."""
import os
from playwright.sync_api import sync_playwright

PROBE = """
window.loops = []
window.panners = []
const start = AudioBufferSourceNode.prototype.start
AudioBufferSourceNode.prototype.start = function(...args) {
  if (this.loop) loops.push({src:this, offset:args[1]})
  return start.apply(this,args)
}
const make = AudioContext.prototype.createStereoPanner
AudioContext.prototype.createStereoPanner = function() {
  const p = make.call(this)
  panners.push(p)
  return p
}
window.capture = () => loops.map(({src,offset}) => ({
  offset, rate:src.playbackRate.value, frames:src.buffer.length,
  samples:Array.from(src.buffer.getChannelData(0).slice(500,600))
}))
"""

def play(browser, altered):
    page = browser.new_page(viewport=dict(width=820, height=640))
    page.add_init_script(PROBE)
    page.set_default_timeout(6000)
    page.goto(os.getenv('ASMR_URL', 'http://127.0.0.1:5267/games/asmr/') + '#five=0')
    if altered:
        page.click('#pin')
        page.click('#next')
        page.keyboard.press('a')
        page.keyboard.press('w')
        page.wait_for_function('loops.length >= 4')
        page.evaluate('loops.length = panners.length = 0')
    page.click('#quiz')
    rounds = []
    for i in range(5):
        page.wait_for_function('loops.length >= 2')
        page.mouse.move(380, 206)
        page.mouse.down()
        page.mouse.move(610, 112, steps=3)
        page.mouse.up()
        page.wait_for_timeout(400)
        state = page.evaluate('capture()')
        assert len(state) == 2 and all(t['rate'] == 1 for t in state)
        assert page.evaluate('panners.at(-1).pan.value') == 0
        rounds.append(state)
        page.keyboard.press('1')
        page.evaluate('loops.length = 0')
        page.keyboard.press('Enter')
    page.click('#quiz')
    if altered:
        page.wait_for_function('loops.length >= 4')
        assert page.evaluate('document.querySelector("#pace").valueAsNumber') > 100
        assert page.evaluate('document.querySelector("#pan").valueAsNumber') < 0
    page.close()
    return rounds

with sync_playwright() as pw:
    browser = pw.chromium.launch(args=['--enable-unsafe-swiftshader'])
    assert play(browser, True) == play(browser, False)
    browser.close()
    print('Five shared questions matched across independent contexts')
