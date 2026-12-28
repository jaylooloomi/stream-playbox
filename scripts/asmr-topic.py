"""Play a category deck, share with a second browser page and replay."""
import os
from playwright.sync_api import sync_playwright

def play(p):
    deck = []
    for i in range(5):
        p.wait_for_selector('#choices button:enabled')
        assert '吃播' in p.inner_text('#meta')
        options = p.locator('#choices button').all_inner_texts()
        assert len(options) == 3
        p.keyboard.press('1')
        answer = p.inner_text('#title')
        assert answer in options
        deck.append((options, answer))
        p.click('#advance')
    return deck

with sync_playwright() as pw:
    browser = pw.chromium.launch(args=['--disable-webgl'])
    context = browser.new_context(viewport=dict(width=320,height=568),
                                  permissions=['clipboard-read','clipboard-write'])
    context.set_default_timeout(7000)
    base = os.getenv('ASMR_URL', 'http://127.0.0.1:5267/games/asmr/')
    p = context.new_page()
    p.goto(base)
    title = p.inner_text('#title')
    p.click('#open')
    topics = []
    for name in p.locator('#category option').all_inner_texts()[1:]:
        p.select_option('#category', label=name)
        if p.is_visible('#topicQuiz'):
            topics.append(name)
    print(topics)
    p.select_option('#category', label='吃播')
    p.click('#topicQuiz')
    assert p.evaluate("document.querySelector('#inviteQuiz').getBoundingClientRect().right <= innerWidth")
    p.click('#inviteQuiz')
    p.wait_for_function("document.querySelector('#inviteQuiz').textContent==='已複製'")
    invitation = p.evaluate('navigator.clipboard.readText()')
    deck = play(p)
    p.get_by_text('複製戰績', exact=True).click()
    p.wait_for_function("document.querySelector('#hint').textContent.includes('已複製')")
    link = p.evaluate('navigator.clipboard.readText()').split()[-1]
    assert link.startswith(base+'#five=') and '/' in link.split('#')[1]
    assert link == invitation
    guest = context.new_page()
    guest.goto(link)
    guest.click('#quiz')
    assert play(guest) == deck
    guest.get_by_text('再玩五題', exact=True).click()
    assert '吃播' in guest.inner_text('#meta')
    p.click('#quiz')
    assert p.inner_text('#title') == title
    p.click('#quiz')
    assert '每日挑戰' in p.inner_text('#meta')
    print('topic sharing and exit passed')
    browser.close()
