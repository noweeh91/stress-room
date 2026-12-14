from playwright.sync_api import sync_playwright
from PIL import Image
with sync_playwright() as p:
    b = p.chromium.launch()
    for w, h, name in [(390, 844, '390'), (360, 780, '360'), (320, 568, '320'), (430, 932, '430')]:
        ctx = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, is_mobile=True, has_touch=True)
        pg = ctx.new_page()
        pg.goto('http://localhost:3100/', wait_until='networkidle')
        pg.wait_for_timeout(400)
        box = pg.evaluate("() => { const r = document.querySelector('.gate-card').getBoundingClientRect(); return [r.left, r.right, window.innerWidth]; }")
        print(name, box)
        pg.screenshot(path=f'/workspace/browser/gate-{name}.png')
        ctx.close()
    b.close()
