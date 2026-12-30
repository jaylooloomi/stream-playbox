"""Exercise actual Web Audio fallback, reconnect, pause and resume on the built site."""
import asyncio
import json
import os
from pathlib import Path
import shutil

from playwright.async_api import async_playwright

base = os.getenv('PLAYBOX_URL', 'http://127.0.0.1:8639/vtuber-playbox/')
out = Path(os.getenv('STORY_OUTPUT', '/tmp/story-recovery'))
out.mkdir(exist_ok=True, parents=True)
locales = ['zh-TW', 'en', 'ja', 'ko']


async def exercise(browser, index, url, locale):
    page = await browser.new_page(viewport={'width': 390, 'height': 844},
                                  is_mobile=True, has_touch=True)
    page.set_default_timeout(90000)
    calls, errors = [], []
    page.on('pageerror', lambda error: errors.append(str(error)))
    code = 'zh' if locale == 'zh-TW' else locale
    path = f'/night/{code}/{index}.bin'

    async def network(route):
        calls.append(route.request.url)
        if len(calls) == 1:
            await route.abort()
        else:
            await route.continue_()

    try:
        await page.route('**/*.bin', network)
        await page.goto(url, wait_until='domcontentloaded')
        await page.select_option('#language', locale)
        await page.tap('#speak')
        await page.wait_for_function("""() => document.querySelector('#subtitle').textContent &&
            document.querySelector('#notice').textContent""")
        assert len(calls) == 1 and calls[0].endswith(path), calls
        # Exercise two auto-advanced pages without connectivity in one volume per locale.
        if index == 1:
            await page.wait_for_function("""() => document.querySelector('#folio').textContent.startsWith('2 /')
                && document.querySelector('#subtitle').textContent""")
            assert len(calls) == 1
        await page.evaluate("window.dispatchEvent(new Event('online'))")
        await page.wait_for_function("""() => !document.querySelector('#notice').textContent &&
          document.querySelector('#subtitle').textContent &&
          Number(document.querySelector('#mouth').getAttribute('ry')) > 1""")
        assert calls == [calls[0]] * 2, calls
        if index == 1:
            await page.screenshot(path=out / f'{locale}.png')
        await page.tap('#speak')
        assert await page.get_attribute('main', 'data-play') == 'paused'
        paused = await page.inner_text('#subtitle')
        await page.wait_for_timeout(250)
        assert paused == await page.inner_text('#subtitle')
        await page.tap('#speak')
        await page.wait_for_function("Number(document.querySelector('#mouth').getAttribute('ry')) > 1")
        await page.tap('#halt')
        assert not await page.inner_text('#subtitle')
        assert not errors, errors
        assert await page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        result = dict(book=index, locale=locale, bundle=path, requests=len(calls),
                      page=await page.inner_text('#folio'), passed=True)
    except Exception as exc:
        result = dict(book=index, locale=locale, passed=False, error=repr(exc),
                      requests=calls, errors=errors)
        await page.screenshot(path=out / f'fail-{index}-{locale}.png')
    finally:
        await page.close()
    print(result, flush=True)
    (out / f'{index}-{locale}.json').write_text(json.dumps(result))
    return result['passed']


async def main():
    async with async_playwright() as pw:
        browser = await pw.chromium.launch(executable_path=shutil.which('chromium'),
            args=['--no-sandbox', '--disable-background-timer-throttling'])
        page = await browser.new_page()
        await page.goto(base + '#paper', wait_until='domcontentloaded', timeout=90000)
        await page.wait_for_selector('#paper li', timeout=90000)
        links = await page.locator('#paper li a').evaluate_all('els => els.map(e => e.href)')
        assert len(set(links)) == 20
        await page.close()
        limit = asyncio.Semaphore(int(os.getenv('STORY_WORKERS', '3')))

        async def run(i, link, locale):
            async with limit:
                return await exercise(browser, i, link, locale)

        checks = await asyncio.gather(*(run(i, link, locale)
            for i, link in enumerate(links, 1) for locale in locales))
        await browser.close()
        assert all(checks), f'{sum(checks)} / {len(checks)} passed'


if __name__ == '__main__':
    asyncio.run(main())
