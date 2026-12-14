import json
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={'width': 1280, 'height': 800})
    page = ctx.new_page()
    page.goto('http://localhost:3100/?room=qa3', wait_until='networkidle')
    page.screenshot(path='browser/qa-20-desktop-gate.png')
    page.click('#enterBtn')
    page.wait_for_timeout(800)
    for i in range(6):
        page.mouse.click(640, 380)
        page.wait_for_timeout(160)
    page.wait_for_timeout(200)
    page.screenshot(path='browser/qa-21-desktop.png')
    page.evaluate("() => window.__sr.spawn('plates')")
    page.wait_for_timeout(500)
    page.screenshot(path='browser/qa-22-desktop-plates.png')

    # phone size on mobile again
    ctx2 = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
    p2 = ctx2.new_page()
    p2.goto('http://localhost:3100/', wait_until='networkidle')
    p2.click('#enterBtn')
    p2.wait_for_timeout(600)
    for it in ['phone', 'sandbag', 'monitor', 'printer']:
        p2.evaluate(f"() => window.__sr.spawn('{it}')")
        p2.wait_for_timeout(500)
        p2.screenshot(path=f'browser/qa-23-{it}.png')
    b.close()
print('ok')
