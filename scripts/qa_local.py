import json, os, sys
from playwright.sync_api import sync_playwright

OUT = '/workspace/downloads/stress-room-qa'
FONT = open('/workspace/prototypes/stress-room/public/fonts/NotoSansCJKkr-Regular.ttf', 'rb').read()
os.makedirs(OUT, exist_ok=True)
BASE = 'http://127.0.0.1:3100'
W, H = 390, 844
errors = []

def kr(page):
    page.route('**/fonts/**', lambda r: r.fulfill(status=200, body=FONT, content_type='font/ttf'))
    page.add_style_tag(content="""
    @font-face{font-family:'PR';src:url('/fonts/kr.ttf');font-weight:100 900;}
    @font-face{font-family:'JU';src:url('/fonts/kr.ttf');font-weight:100 900;}
    body,.gate-card h1,.hud-num,.combo-num span,.stage-banner b,.gate-enter span,.finisher-label,.stress-pct b,.sheet-card h2,.stats-grid b{font-family:'PR' !important;}
    """)

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=2, is_mobile=True, has_touch=True)
    page = ctx.new_page()
    page.on('pageerror', lambda e: errors.append('PAGEERROR: ' + str(e)))
    page.on('console', lambda m: errors.append('CONSOLE[' + m.type + ']: ' + m.text) if m.type == 'error' else None)
    page.goto(BASE + '/?room=qa', wait_until='networkidle')
    kr(page)
    page.wait_for_timeout(600)
    page.screenshot(path=f'{OUT}/local-01-gate.png')

    page.click('#enterBtn')
    page.wait_for_timeout(900)
    page.screenshot(path=f'{OUT}/local-02-room.png')

    # bat swings on the dummy (stage 1 = dummy)
    for i in range(6):
        page.mouse.click(W * 0.5 + (i % 3 - 1) * 26, H * 0.46 + (i % 2) * 34)
        page.wait_for_timeout(140)
    page.screenshot(path=f'{OUT}/local-03-bat-dummy.png')

    # glass
    page.click('[data-target="glass"]')
    page.wait_for_timeout(700)
    for i in range(5):
        page.mouse.click(W * 0.45 + i * 22, H * 0.42 + (i % 2) * 40)
        page.wait_for_timeout(150)
    page.screenshot(path=f'{OUT}/local-04-glass.png')

    # hammer + power swipe
    page.click('[data-weapon="hammer"]')
    page.wait_for_timeout(250)
    page.mouse.move(W * 0.3, H * 0.6)
    page.mouse.down()
    page.mouse.move(W * 0.55, H * 0.36, steps=3)
    page.mouse.up()
    page.wait_for_timeout(260)
    page.screenshot(path=f'{OUT}/local-05-hammer-power.png')

    # dummy again with name
    page.click('[data-target="dummy"]')
    page.wait_for_timeout(600)
    page.click('#nameTagBtn')
    page.wait_for_timeout(450)
    page.fill('#dummyNameInput', '박과장')
    page.click('#dummyNameApply')
    page.wait_for_timeout(500)
    for i in range(3):
        page.mouse.click(W * 0.5, H * 0.35 + i * 20)
        page.wait_for_timeout(150)
    page.screenshot(path=f'{OUT}/local-06-dummy-name.png')

    # stress to max
    page.evaluate("() => window.__sr.setStress(88)")
    page.wait_for_timeout(500)
    page.screenshot(path=f'{OUT}/local-07-max.png')
    page.evaluate("() => window.__sr.setStress(100)")
    page.wait_for_timeout(400)
    page.screenshot(path=f'{OUT}/local-08-finisher.png')

    # desktop
    page2 = ctx.new_page()
    page2.set_viewport_size({'width': 1280, 'height': 900})
    page2.on('pageerror', lambda e: errors.append('DESKTOP PAGEERROR: ' + str(e)))
    page2.goto(BASE + '/?room=qa2', wait_until='networkidle')
    kr(page2)
    page2.wait_for_timeout(500)
    page2.screenshot(path=f'{OUT}/local-09-desktop-gate.png')
    page2.click('#enterBtn')
    page2.wait_for_timeout(900)
    page2.screenshot(path=f'{OUT}/local-10-desktop-room.png')

    # layout metrics
    metrics = page.evaluate("""() => {
      const r = (s) => { const e = document.querySelector(s); if(!e) return null; const b = e.getBoundingClientRect(); return {x:Math.round(b.x),y:Math.round(b.y),w:Math.round(b.width),h:Math.round(b.height)}; };
      return {bottom:r('.bottom'), weapons:r('.weapons'), under:r('.under-row'), finisher:r('.finisher'), hud:r('.hud'), stress:r('.stress-row'), targets:r('.target-row'), docH: document.documentElement.scrollHeight, innerH: innerHeight};
    }""")
    print(json.dumps(metrics, ensure_ascii=False, indent=1))
    b.close()

print('ERRORS:', json.dumps(errors, ensure_ascii=False, indent=1))
