from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=3, is_mobile=True, has_touch=True)
    page = ctx.new_page()
    page.goto('http://localhost:3100/', wait_until='networkidle')
    txt = page.evaluate("() => fetch('/js/art.js', {cache:'no-store'}).then(r => r.text())")
    print('has_new_bat:', 'g.moveTo(-3, 23)' in txt, 'len', len(txt))
    page.evaluate("() => document.querySelector('.w-art').innerHTML = ''")
    page.reload(wait_until='networkidle')
    print('page has canvas:', page.evaluate("() => !!document.querySelector('.w-art canvas')"))
    page.click('#enterBtn')
    page.wait_for_timeout(700)
    page.locator('.weapon[data-weapon=bat] .w-art').screenshot(path='browser/qa-25-bat-icon.png')
    page.locator('#weapons').screenshot(path='browser/qa-26-bar.png')
    b.close()
print('ok')
