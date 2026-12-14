import json
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    b = p.chromium.launch()
    # --- mobile fever + ghost ---
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
    page = ctx.new_page()
    errs = []
    page.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)))
    page.goto('http://localhost:3100/?room=qa2', wait_until='networkidle')
    page.click('#enterBtn')
    page.wait_for_timeout(500)
    page.click('[data-weapon="glove"]')
    for i in range(32):
        page.mouse.click(195 + (i % 4) * 12 - 18, 420 + (i % 3) * 14)
        page.wait_for_timeout(60)
    page.wait_for_timeout(150)
    st = page.evaluate("() => ({combo: window.__sr.state.combo, fever: window.__sr.state.fever, broken: window.__sr.state.broken})")
    page.screenshot(path='browser/qa-11-fever.png')
    fever_class = page.evaluate("() => document.body.classList.contains('fever')")

    ctx2 = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
    p2 = ctx2.new_page()
    p2.goto('http://localhost:3100/?room=qa2', wait_until='networkidle')
    p2.click('#enterBtn')
    p2.wait_for_timeout(800)
    for i in range(10):
        p2.mouse.click(150 + i * 8, 400)
        p2.wait_for_timeout(110)
    page.wait_for_timeout(120)
    page.screenshot(path='browser/qa-12-ghost.png')
    live = page.inner_text('#liveText')

    # --- desktop ---
    ctx3 = b.new_context(viewport={'width': 1280, 'height': 800}, device_scale_factor=1)
    p3 = ctx3.new_page()
    p3.goto('http://localhost:3100/?room=qa2', wait_until='networkidle')
    p3.click('#enterBtn')
    p3.wait_for_timeout(700)
    for i in range(6):
        p3.mouse.click(640, 380)
        p3.wait_for_timeout(140)
    p3.wait_for_timeout(200)
    p3.screenshot(path='browser/qa-13-desktop.png')

    print(json.dumps({'state': st, 'feverClass': fever_class, 'live': live, 'errors': errs}, ensure_ascii=False))
    b.close()
