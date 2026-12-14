import json
from playwright.sync_api import sync_playwright

W, H = 390, 844

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=2, is_mobile=True, has_touch=True)
    ctx.grant_permissions(['clipboard-read', 'clipboard-write'])
    page = ctx.new_page()
    errs = []
    page.on('pageerror', lambda e: errs.append('PAGEERROR: ' + str(e)))
    page.on('console', lambda m: errs.append('CONSOLE: ' + m.text) if m.type == 'error' and 'vibrate' not in m.text else None)

    page.goto('http://localhost:3100/?room=qa1', wait_until='networkidle')
    page.click('#enterBtn')
    page.wait_for_timeout(600)

    cx, cy = W / 2, H * 0.52
    # rapid bat taps
    for i in range(9):
        page.mouse.click(cx + (i % 3 - 1) * 40, cy + (i % 2) * 40)
        page.wait_for_timeout(105)
    page.wait_for_timeout(120)
    page.screenshot(path='browser/qa-1-combo.png')
    combo = page.inner_text('#comboNum')
    shown = page.evaluate("() => document.getElementById('combo').classList.contains('show')")

    # hammer
    page.click('[data-weapon="hammer"]')
    page.wait_for_timeout(150)
    for i in range(4):
        page.mouse.click(cx + 20, cy)
        page.wait_for_timeout(90)
        if i == 1:
            page.screenshot(path='browser/qa-2-hammer.png')
        page.wait_for_timeout(260)
    page.wait_for_timeout(300)
    body = page.evaluate("() => ({combo: window.__sr.state.combo, hits: window.__sr.state.hits, broken: window.__sr.state.broken, gauge: window.__sr.state.gauge})")

    # tag
    page.click('#tagBtn')
    page.wait_for_timeout(400)
    page.fill('#tagInput', '야근')
    page.screenshot(path='browser/qa-3-tagsheet.png')
    page.click('#tagApply')
    page.wait_for_timeout(500)
    page.screenshot(path='browser/qa-4-tagged.png')

    # break the item with hammer
    for i in range(8):
        page.mouse.click(cx, cy - 30)
        page.wait_for_timeout(360)
        if page.evaluate("() => window.__sr.state.broken") > 0:
            page.wait_for_timeout(60)
            page.screenshot(path='browser/qa-5-shatter.png')
            break
    page.wait_for_timeout(700)
    page.screenshot(path='browser/qa-6-next.png')

    # fill gauge and fire the finisher
    page.evaluate("() => { window.__sr.state.gauge = 99; }")
    page.mouse.click(cx, cy)
    page.wait_for_timeout(500)
    ready = page.evaluate("() => document.getElementById('finisherBtn').classList.contains('ready')")
    page.screenshot(path='browser/qa-7-ready.png')
    if ready:
        page.click('#finisherBtn')
        page.wait_for_timeout(120)
        page.screenshot(path='browser/qa-8-finisher.png')
        page.wait_for_timeout(600)

    # stats sheet + share
    page.click('#statsBtn')
    page.wait_for_timeout(500)
    page.screenshot(path='browser/qa-9-stats.png')
    page.click('#shareBtn')
    page.wait_for_timeout(500)
    toast = page.inner_text('#toast')

    # second player joins the same room
    ctx2 = b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=2, is_mobile=True, has_touch=True)
    p2 = ctx2.new_page()
    p2.goto('http://localhost:3100/?room=qa1', wait_until='networkidle')
    p2.click('#enterBtn')
    p2.wait_for_timeout(1200)
    live = page.inner_text('#liveText')
    for i in range(6):
        p2.mouse.click(W / 2, H * 0.55)
        p2.wait_for_timeout(140)
    page.wait_for_timeout(400)
    page.screenshot(path='browser/qa-10-shared.png')
    live2 = page.inner_text('#liveText')
    total = page.inner_text('#totalNum')
    ticker = page.inner_text('#tickerText')

    print(json.dumps({
        'comboShown': shown, 'combo': combo, 'body': body,
        'finisherReady': ready, 'toast': toast,
        'live_before2': live, 'live_after2': live2, 'total': total, 'ticker': ticker,
        'errors': errs[:8],
    }, ensure_ascii=False, indent=1))
    b.close()
