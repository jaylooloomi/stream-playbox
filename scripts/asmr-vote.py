"""Check host countdown, keyboard progression and quiz exit on a narrow viewport."""
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(args=['--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport=dict(width=320, height=568))
    page.set_default_timeout(5000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(os.getenv('ASMR_URL', 'http://127.0.0.1:5267/games/asmr/'))
    page.click('#quiz')
    vote = page.locator('#vote')
    assert vote.inner_text() == '觀眾倒數'
    vote.click()
    page.wait_for_function("document.querySelector('#vote').textContent === '投票 14 秒'")
    page.click('#play')
    frozen = vote.inner_text()
    page.wait_for_timeout(1400)
    assert frozen == vote.inner_text()
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    page.click('#play')
    page.wait_for_function("document.querySelector('#vote').textContent === '請選答案'", timeout=18000)
    assert page.locator('#choices button').count() == 3
    for i in range(5):
        if i:
            page.wait_for_function("document.querySelector('#vote').textContent === '投票 15 秒'")
        page.keyboard.press('2')
        assert not vote.is_visible()
        assert page.evaluate("document.activeElement.id === 'advance'")
        page.keyboard.press('Enter')
    assert page.locator('#recap button').count() == 5
    page.click('#quiz')
    assert not vote.is_visible()
    page.click('#quiz')
    assert vote.inner_text() == '觀眾倒數'
    assert not errors, errors
    print('Host voting passed')
    browser.close()
