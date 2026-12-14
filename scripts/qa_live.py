import json, os, sys
from playwright.sync_api import sync_playwright

OUT = '/workspace/downloads/stress-room-qa'
FONT = open('/workspace/prototypes/stress-room/public/fonts/NotoSansCJKkr-Regular.ttf', 'rb').read()
os.makedirs(OUT, exist_ok=True)
BASE = 'https://stress-room.onrender.com'
W, H = 390, 844
errors = []

def kr(page):
    page.route('**/fonts/**', lambda r: r.fulfill(status=200, body=FONT, content_type='font/ttf'))
    page.add_style_tag(content="""
    @font-face{font-family:'PR';src:url('/fonts/kr.ttf');font-weight:100 900;}
    body,.hud-num,.combo-num span,.stage-banner b,.finisher-label,.stress-pct b,.sheet-card h2,.stats-grid b,.gate-card h1,.gate-enter span,.stress-pick button span,.stress-label b,.gate-stress-head b{font-family:'PR'!important;}
    """)

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=2, is_mobile=True, has_touch=True)
    page = ctx.new_page()
    page.set_default_timeout(120000)
    page.on('pageerror', lambda e: errors.append('PAGEERROR ' + str(e)))
    page.on('console', lambda m: errors.append('CONSOLE ' + m.text) if m.type == 'error' and 'vibrate' not in m.text.lower() else None)
    page.goto(BASE + '/?room=live-qa', wait_until='domcontentloaded', timeout=120000)
    page.wait_for_selector('#enterBtn', timeout=120000)
    kr(page)
    page.wait_for_timeout(800)
    page.screenshot(path=f'{OUT}/live-01-gate.png')

    page.click('#enterBtn')
    page.wait_for_timeout(1100)
    page.screenshot(path=f'{OUT}/live-02-room.png')

    for i in range(5):
        page.mouse.click(190 + (i % 3 - 1) * 28, 400 + (i % 2) * 34)
        page.wait_for_timeout(150)
    page.screenshot(path=f'{OUT}/live-03-dummy-hit.png')

    # name tag
    page.click('#nameTagBtn')
    page.wait_for_timeout(450)
    page.fill('#dummyNameInput', '박과장')
    page.click('#dummyNameApply')
    page.wait_for_timeout(500)
    page.screenshot(path=f'{OUT}/live-04-nameplate.png')

    # glass + power swipe
    page.click('[data-target="glass"]')
    page.wait_for_timeout(600)
    for i in range(2):
        page.mouse.click(170 + i * 40, 400)
        page.wait_for_timeout(190)
    page.mouse.move(140, 500)
    page.mouse.down()
    page.mouse.move(330, 320, steps=2)
    page.wait_for_timeout(140)
    page.screenshot(path=f'{OUT}/live-05-power.png')
    page.mouse.up()
    page.wait_for_timeout(700)
    page.screenshot(path=f'{OUT}/live-06-glass.png')

    # stress stages
    for v, name in [(8, 's1'), (68, 's3'), (93, 's4')]:
        page.evaluate(f"() => window.__sr.setStress({v})")
        page.wait_for_timeout(450)
        page.screenshot(path=f'{OUT}/live-07-{name}.png')

    # stats sheet
    page.click('#statsBtn')
    page.wait_for_timeout(500)
    page.screenshot(path=f'{OUT}/live-08-stats.png')
    page.locator('.sheet-cancel[data-close="statsSheet"]').click()
    page.wait_for_timeout(300)

    # desktop
    d = b.new_context(viewport={'width': 1280, 'height': 900})
    dp = d.new_page()
    dp.set_default_timeout(120000)
    dp.on('pageerror', lambda e: errors.append('DESKTOP ' + str(e)))
    dp.goto(BASE + '/?room=live-qa2', wait_until='domcontentloaded', timeout=120000)
    dp.wait_for_selector('#enterBtn', timeout=120000)
    kr(dp)
    dp.wait_for_timeout(600)
    dp.click('#enterBtn')
    dp.wait_for_timeout(1000)
    dp.screenshot(path=f'{OUT}/live-09-desktop.png')

    # touch swipe test on mobile
    print(json.dumps(page.evaluate("""() => ({
      stress: Math.round(window.__sr.state.stress),
      score: window.__sr.state.score,
      mood: window.__sr.state.mood,
      dummyName: window.__sr.state.dummyName,
      ls: localStorage.getItem('sr.dummyName'),
      item: window.__sr.item() && window.__sr.item().def.id
    })"""), ensure_ascii=False))
    b.close()

print('ERRORS', json.dumps(errors, ensure_ascii=False))
