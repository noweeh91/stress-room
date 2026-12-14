from playwright.sync_api import sync_playwright
import time, json
FONT = open('/workspace/prototypes/stress-room/public/fonts/NotoSansCJKkr-Regular.ttf','rb').read()
OUT='/workspace/downloads/stress-room-qa'
tag=str(int(time.time()))
errs=[]
def kr(page):
    page.route('**/fonts/**', lambda r: r.fulfill(status=200, body=FONT, content_type='font/ttf'))
    page.add_style_tag(content="@font-face{font-family:'PR';src:url('/fonts/kr.ttf');font-weight:100 900;} body,.hud-num,.combo-num span,.stage-banner b,.finisher-label,.stress-pct b,.sheet-card h2,.stats-grid b,.gate-card h1,.gate-enter span,.stress-pick button span,.stress-label b,.gate-stress-head b{font-family:'PR'!important;}")
with sync_playwright() as p:
    b=p.chromium.launch()
    # mobile
    ctx=b.new_context(viewport={'width':390,'height':844}, device_scale_factor=2, is_mobile=True, has_touch=True)
    page=ctx.new_page()
    page.on('pageerror', lambda e: errs.append('PAGEERROR '+str(e)))
    page.on('console', lambda m: errs.append('CONSOLE '+m.text) if m.type=='error' and 'vibrate' not in m.text.lower() else None)
    page.goto('http://127.0.0.1:3100/?room=final', wait_until='networkidle')
    kr(page); page.wait_for_timeout(400)
    page.screenshot(path=f'{OUT}/final-{tag}-01-gate.png')
    page.click('#enterBtn'); page.wait_for_timeout(800)
    page.screenshot(path=f'{OUT}/final-{tag}-02-dummy.png')
    for i in range(5):
        page.mouse.click(190+(i%3-1)*30, 400+(i%2)*40); page.wait_for_timeout(160)
    page.screenshot(path=f'{OUT}/final-{tag}-03-dummy-hit.png')
    page.click('[data-target="glass"]'); page.wait_for_timeout(650)
    for i in range(3):
        page.mouse.click(160+i*40, 400+(i%2)*40); page.wait_for_timeout(200)
    page.screenshot(path=f'{OUT}/final-{tag}-04-glass.png')
    # power swipe on glass
    page.mouse.move(140, 500); page.mouse.down(); page.mouse.move(330, 320, steps=2); page.wait_for_timeout(130)
    page.screenshot(path=f'{OUT}/final-{tag}-05-power.png')
    page.mouse.up(); page.wait_for_timeout(700)
    page.screenshot(path=f'{OUT}/final-{tag}-06-after-power.png')
    # stress stages
    for v,name in [(8,'s1'),(40,'s2'),(70,'s3'),(92,'s4')]:
        page.evaluate(f"() => window.__sr.setStress({v})"); page.wait_for_timeout(450)
        page.screenshot(path=f'{OUT}/final-{tag}-07-{name}.png')
    # wave switch: clear a stage to see banner
    page.click('#waveChip'); page.wait_for_timeout(700)
    page.evaluate("() => { const it=window.__sr.item(); if(it){it.hp=1;} }")
    page.evaluate("() => window.__sr.spawn('glass')")
    page.wait_for_timeout(500)
    page.evaluate("() => { const it=window.__sr.item(); it.hp=1; }")
    page.mouse.click(195, 400); page.wait_for_timeout(500)
    page.screenshot(path=f'{OUT}/final-{tag}-08-stage-clear.png')
    page.wait_for_timeout(1400)
    page.screenshot(path=f'{OUT}/final-{tag}-09-next-stage.png')
    # desktop
    d=b.new_context(viewport={'width':1280,'height':900}, device_scale_factor=1)
    dp=d.new_page()
    dp.on('pageerror', lambda e: errs.append('DESKTOP '+str(e)))
    dp.goto('http://127.0.0.1:3100/?room=desk', wait_until='networkidle')
    kr(dp); dp.wait_for_timeout(400)
    dp.click('#enterBtn'); dp.wait_for_timeout(800)
    dp.screenshot(path=f'{OUT}/final-{tag}-10-desktop.png')
    # tablet
    t=b.new_context(viewport={'width':768,'height':1024}, device_scale_factor=1)
    tp=t.new_page(); tp.goto('http://127.0.0.1:3100/?room=tab', wait_until='networkidle')
    kr(tp); tp.wait_for_timeout(300); tp.click('#enterBtn'); tp.wait_for_timeout(700)
    tp.screenshot(path=f'{OUT}/final-{tag}-11-tablet.png')
    print(tag)
    b.close()
print('ERRORS', json.dumps(errs, ensure_ascii=False))
