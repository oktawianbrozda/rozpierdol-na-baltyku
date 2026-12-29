"""Optional local smoke test. Run with Python Playwright, no Firebase credentials."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import argparse
import functools
from playwright.sync_api import sync_playwright


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


def tap(page, action):
    page.locator(f'[data-act="{action}"]').first.tap()


def layout(page):
    tap(page, 'random')
    cells = page.locator('.hull').evaluate_all("""ships => ships.flatMap(ship=>{
      const {top,left,width,transform}=ship.style;
      const start=parseFloat(top)+parseFloat(left)/10;
      return Array.from({length:parseFloat(width)/10},
        (_,i)=>start+i*(transform ? 10 : 1))
    })""")
    assert len(set(cells)) == 20
    tap(page, 'ready')
    return cells


def play(page, url, server):
    errors, requests = [], []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('request', lambda r: requests.append(r.url) if '/comments/' in r.url else None)
    page.goto(url)
    page.wait_for_function("navigator.serviceWorker.controller !== null")
    assert not requests, 'Narrator downloaded before playback'
    tap(page, 'settings')
    page.locator('summary').tap()
    tap(page, 'testVoice')
    page.wait_for_function("performance.getEntriesByType('resource').some(e=>e.name.includes('/comments/'))")
    assert len(requests) == 1
    ms = page.evaluate("""async url=>{
       const response=await fetch(url);
       return 1000*(await new AudioContext().decodeAudioData(await response.arrayBuffer())).duration
    }""", requests[0])
    assert ms > 250
    server.shutdown()
    server.server_close()
    page.reload()
    tap(page, 'local')
    for nickname in ('Szwagier', 'Grażyna'):
        page.locator('#nick').fill(nickname)
        tap(page, 'confirm')
    tap(page, 'revealTurn')
    a = layout(page)
    tap(page, 'revealTurn')
    b = layout(page)
    tap(page, 'revealTurn')
    first = page.locator('.player strong').first.inner_text()
    enemy, own = (b, a) if first == 'Szwagier' else (a, b)
    miss = next(i for i in range(100) if i not in enemy)
    page.locator(f'#enemy [data-i="{miss}"]').tap()
    page.wait_for_selector('.cover')
    assert not page.locator('.grid').count()
    tap(page, 'var')
    page.wait_for_selector('.offside')
    tap(page, 'revealTurn')
    assert not page.locator('[data-act=var]').count()
    assert first != page.locator('.player strong').first.inner_text()
    for i in own:
        page.wait_for_function("document.querySelector('#status')?.innerText.toLowerCase().includes('twoja')")
        page.locator(f'#enemy [data-i="{i}"]').dispatch_event('click')
    page.wait_for_selector('.paper')
    tap(page, 'reveal')
    assert page.locator('dialog .hull').count() == 20
    tap(page, 'dismiss')
    tap(page, 'again')
    tap(page, 'revealTurn')
    page.wait_for_selector('.setup')
    assert not errors, errors
    print('OK • MP3, PWA offline, zasłona, VAR, zwycięstwo, obie floty, rewanż')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--browser', choices=['chromium', 'webkit'], default='chromium')
    parser.add_argument('--executable')
    args = parser.parse_args()
    root = Path(__file__).resolve().parents[1]
    handler = functools.partial(Handler, directory=str(root))
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = getattr(pw, args.browser).launch(executable_path=args.executable)
        page = browser.new_page(viewport={'width': 390, 'height': 844},
                                is_mobile=True, has_touch=True)
        play(page, f'http://127.0.0.1:{server.server_port}/', server)
        browser.close()
