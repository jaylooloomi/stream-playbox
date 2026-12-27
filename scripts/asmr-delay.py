"""Hold MP3 requests to verify countdown isolation, retries and blind-test timing."""
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(args=['--enable-unsafe-swiftshader'])
    p = browser.new_page()
    p.set_default_timeout(6000)
    p.goto(os.getenv('ASMR_URL', 'http://127.0.0.1:5267/games/asmr/') + '#five=0')
    requests = []
    p.route('**/*.mp3*', lambda route: requests.append(route))
    p.click('#quiz')
    p.click('#vote')
    p.wait_for_timeout(2200)
    assert p.inner_text('#vote') == '載入中…'
    assert p.locator('#choices button:disabled').count() == 3
    p.keyboard.press('2')
    assert not p.query_selector('#advance')
    p.click('#play')
    assert '已暫停' in p.inner_text('#hint')
    assert p.locator('#choices button:disabled').count() == 3
    p.click('#shuffle')
    p.click('#advance')
    p.wait_for_timeout(300)
    requests.pop(0).continue_()
    p.wait_for_timeout(1200)
    assert p.inner_text('#vote') == '載入中…'
    assert p.locator('#choices button:disabled').count() == 3
    requests.pop(0).continue_()
    p.wait_for_function("document.querySelector('#vote').textContent === '投票 15 秒'")
    p.click('#play')
    p.keyboard.press('2')
    assert p.is_visible('#advance')
    p.click('#quiz')
    p.unroute('**/*.mp3*')
    p.reload()
    p.route('**/*.mp3*', lambda route: requests.append(route))
    p.click('#tune')
    p.click('#blindTab')
    p.click('#beginBlind')
    p.wait_for_timeout(1500)
    assert p.inner_text('#blindTime') == '載入中…'
    assert p.is_disabled('#blindNext')
    requests.pop(0).continue_()
    p.wait_for_function("document.querySelector('#blindTime').textContent === '0 秒'")
    assert p.is_enabled('#blindNext')
    p.unroute('**/*.mp3*')
    p.reload()
    attempts = []
    def fail(route):
        attempts.append(route)
        route.abort()
    p.route('**/*.mp3*', fail)
    p.click('#quiz')
    p.click('#vote')
    p.wait_for_function("document.querySelector('#hint').textContent.includes('無法播放')")
    assert len(attempts) == 3
    assert p.locator('#choices button:disabled').count() == 3
    p.unroute('**/*.mp3*')
    p.click('#play')
    p.wait_for_function("document.querySelector('#vote').textContent === '投票 14 秒'")
    assert '無法播放' not in p.inner_text('#hint')
    browser.close()
    print('Delayed cues, stale arrivals, blind timing and retry passed')
