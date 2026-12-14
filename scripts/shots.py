from playwright.sync_api import sync_playwright

ITEMS = ['monitor', 'printer', 'plates', 'phone', 'pdfbox', 'sandbag']

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
    page = ctx.new_page()
    errs = []
    page.on('pageerror', lambda e: errs.append(str(e)))
    page.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'vibrate' not in m.text else None)
    page.goto('http://localhost:3100/', wait_until='networkidle')
    page.click('#enterBtn')
    page.wait_for_timeout(700)
    for it in ITEMS:
        page.evaluate(f"() => window.__sr.spawn('{it}')")
        page.wait_for_timeout(650)
        page.screenshot(path=f'browser/item-{it}.png')
    print('errors:', errs[:5])
    b.close()
