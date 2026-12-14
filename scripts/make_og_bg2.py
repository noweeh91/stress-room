from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={'width': 1200, 'height': 630}, device_scale_factor=2)
    page = ctx.new_page()
    page.goto('http://localhost:3100/', wait_until='networkidle')
    page.fill('#gateName', '월요일 브레이커')
    page.click('#enterBtn')
    page.wait_for_timeout(700)
    page.evaluate("""
      () => {
        for (const sel of ['.top', '.bottom', '.ticker', '.total-chip', '.combo-layer']) {
          const el = document.querySelector(sel);
          if (el) el.style.display = 'none';
        }
        document.getElementById('stage').style.transform = 'translateX(230px)';
        window.__sr.state.tag = '야근';
        window.__sr.spawn('monitor');
      }
    """)
    page.wait_for_timeout(600)
    # cracked but intact: hammer x2 (36*2=72 of 120hp), plus a bat tap
    page.evaluate("() => window.__sr.setWeapon('hammer', true)")
    page.mouse.click(830, 380)
    page.wait_for_timeout(500)
    page.mouse.click(830, 360)
    page.wait_for_timeout(500)
    page.mouse.click(830, 400)
    page.wait_for_timeout(650)
    page.evaluate("() => { window.__sr.state.flash = 0; window.__sr.state.shake = 0; }")
    page.wait_for_timeout(60)
    print('flash', page.evaluate("() => window.__sr.state.flash"), 'crack', page.evaluate("() => window.__sr.state.item && window.__sr.state.item.crack"))
    page.screenshot(path='/workspace/prototypes/stress-room/scripts/og-bg2.png')
    b.close()
print('ok')
