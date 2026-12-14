from playwright.sync_api import sync_playwright
import time, os, json
FONT = open('/workspace/prototypes/stress-room/public/fonts/NotoSansCJKkr-Regular.ttf','rb').read()
OUT='/workspace/downloads/stress-room-qa'
os.makedirs(OUT, exist_ok=True)
tag='v3'
errs=[]

def kr(page):
    page.route('**/fonts/**', lambda r: r.fulfill(status=200, body=FONT, content_type='font/ttf'))
    page.add_style_tag(content="@font-face{font-family:'PR';src:url('/fonts/kr.ttf');font-weight:100 900;} "
        "body,.hud-num,.combo-num span,.stage-banner b,.finisher-label,.stress-pct b,.sheet-card h2,.stats-grid b,"
        ".gate-card h1,.gate-enter span,.stress-pick button span,.stress-label b,.gate-stress-head b,.floater{font-family:'PR'!important;}")

with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    ctx=b.new_context(viewport={'width':390,'height':844}, device_scale_factor=2, is_mobile=True, has_touch=True)
    page=ctx.new_page()
    page.on('pageerror', lambda e: errs.append('PAGEERROR '+str(e)))
    page.on('console', lambda m: errs.append('CONSOLE '+m.text) if m.type=='error' else None)
    page.goto('http://127.0.0.1:3100/?room=qa3', wait_until='networkidle')
    page.wait_for_timeout(1200)
    kr(page); page.wait_for_timeout(500)
    page.screenshot(path=f'{OUT}/{tag}-01-gate.png')
    info = page.evaluate("""() => {
      const c = document.getElementById('stage');
      return {w:c.width,h:c.height,three:typeof THREE, scene:!!(window.__sr&&window.__sr.stage&&window.__sr.stage())};
    }""")
    print('BOOT', json.dumps(info))
    page.click('#enterBtn'); page.wait_for_timeout(1600)
    page.screenshot(path=f'{OUT}/{tag}-02-dummy.png')
    for i in range(4):
        page.mouse.click(195+(i%2-0.5)*40, 420+(i%2)*30); page.wait_for_timeout(240)
    page.wait_for_timeout(200)
    page.screenshot(path=f'{OUT}/{tag}-03-dummy-hit.png')
    page.click('[data-target="glass"]'); page.wait_for_timeout(1200)
    page.screenshot(path=f'{OUT}/{tag}-04-glass.png')
    for i in range(4):
        page.mouse.click(170+i*25, 400+(i%2)*40); page.wait_for_timeout(220)
    page.wait_for_timeout(200)
    page.screenshot(path=f'{OUT}/{tag}-05-glass-crack.png')
    # weapon switching
    for w,n in [('hammer','06-hammer'),('glove','07-glove'),('pan','08-pan')]:
        page.click(f'[data-weapon="{w}"]'); page.wait_for_timeout(650)
        page.mouse.click(195, 420); page.wait_for_timeout(300)
        page.screenshot(path=f'{OUT}/{tag}-{n}.png')
    # desktop
    d=b.new_context(viewport={'width':1280,'height':900}, device_scale_factor=1)
    dp=d.new_page()
    dp.on('pageerror', lambda e: errs.append('DESKTOP '+str(e)))
    dp.on('console', lambda m: errs.append('DESKTOP-CONSOLE '+m.text) if m.type=='error' else None)
    dp.goto('http://127.0.0.1:3100/?room=desk3', wait_until='networkidle')
    dp.wait_for_timeout(1000); kr(dp); dp.wait_for_timeout(300)
    dp.click('#enterBtn'); dp.wait_for_timeout(1500)
    dp.screenshot(path=f'{OUT}/{tag}-09-desktop.png')
    print('ERRORS', json.dumps(errs, ensure_ascii=False))
    b.close()
