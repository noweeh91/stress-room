from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
    pg = ctx.new_page()
    pg.goto('http://localhost:3100/', wait_until='networkidle')
    pg.wait_for_timeout(500)
    info = pg.evaluate("""
      () => {
        const h = document.querySelector('.gate-card h1');
        const cs = getComputedStyle(h);
        const r = h.getBoundingClientRect();
        return {rect: [r.x, r.y, r.width, r.height], overflow: cs.overflow, lh: cs.lineHeight,
                fs: cs.fontSize, ff: cs.fontFamily, clip: cs.clipPath, hh: h.scrollHeight};
      }
    """)
    print(info)
    pg.locator('.gate-card h1').screenshot(path='/workspace/browser/title-before.png')
    pg.evaluate("() => { const h = document.querySelector('.gate-card h1'); h.style.paddingBottom = '10px'; h.style.lineHeight = '1.2'; }")
    pg.wait_for_timeout(300)
    pg.locator('.gate-card h1').screenshot(path='/workspace/browser/title-after.png')
    b.close()
print('ok')
