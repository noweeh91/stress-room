from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=3, is_mobile=True, has_touch=True)
    page = ctx.new_page()
    page.goto('http://localhost:3100/', wait_until='networkidle')
    page.click('#enterBtn')
    page.wait_for_timeout(700)
    page.locator('#weapons').screenshot(path='browser/qa-24-bar.png')
    page.screenshot(path='browser/qa-25-full.png')
    b.close()
print('ok')
