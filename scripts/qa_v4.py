from playwright.sync_api import sync_playwright
import time, os, json
FONT = open('/workspace/prototypes/stress-room/public/fonts/NotoSansCJKkr-Regular.ttf','rb').read()
OUT='/workspace/downloads/stress-room-qa'
os.makedirs(OUT, exist_ok=True)
errs=[]
tag='v9'

def shot(page, path, tries=4):
    for i in range(tries):
        try:
            page.screenshot(path=path)
            return True
        except Exception as e:
            page.wait_for_timeout(500)
    print('SHOTFAIL', path)
    return False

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
    page.goto('http://127.0.0.1:3100/?room=qa4', wait_until='networkidle')
    page.wait_for_timeout(1000)
    kr(page); page.wait_for_timeout(400)
    shot(page, f'{OUT}/{tag}-01-gate.png')
    page.click('#enterBtn'); page.wait_for_timeout(1500)
    shot(page, f'{OUT}/{tag}-02-dummy.png')
    # swing mid-air with bat
    page.mouse.move(195, 470); page.wait_for_timeout(80)
    page.mouse.click(195, 470); page.wait_for_timeout(120)
    shot(page, f'{OUT}/{tag}-03-bat-swing.png')
    page.wait_for_timeout(400)
    # hammer swing
    page.click('[data-weapon="hammer"]'); page.wait_for_timeout(500)
    page.mouse.click(195, 470); page.wait_for_timeout(160)
    shot(page, f'{OUT}/{tag}-04-hammer-swing.png')
    page.wait_for_timeout(600)
    # glove + pan
    page.click('[data-weapon="glove"]'); page.wait_for_timeout(500)
    page.mouse.click(195, 470); page.wait_for_timeout(90)
    shot(page, f'{OUT}/{tag}-05-glove.png')
    page.wait_for_timeout(500)
    page.click('[data-weapon="pan"]'); page.wait_for_timeout(500)
    page.mouse.click(195, 470); page.wait_for_timeout(130)
    shot(page, f'{OUT}/{tag}-06-pan.png')
    page.wait_for_timeout(500)
    # dummy KO -> nudge
    page.click('[data-weapon="hammer"]'); page.wait_for_timeout(400)
    page.evaluate("() => window.__sr.spawn('dummy')"); page.wait_for_timeout(900)
    page.evaluate("() => { const it=window.__sr.item(); if(it) it.hp = 3; }")
    page.mouse.click(195, 470); page.wait_for_timeout(500)
    if not page.evaluate("() => document.getElementById('shareNudge').classList.contains('show')"):
        page.evaluate("() => window.__sr.nudge()")
    page.wait_for_timeout(500)
    shot(page, f'{OUT}/{tag}-07-ko-nudge.png')
    nudge = page.evaluate("() => ({show: document.getElementById('shareNudge').classList.contains('show'), text: document.getElementById('nudgeTitle').textContent})")
    print('NUDGE', json.dumps(nudge, ensure_ascii=False))
    # open share card
    page.click('#nudgeCard'); page.wait_for_timeout(1400)
    shot(page, f'{OUT}/{tag}-08-card.png')
    img_ok = page.evaluate("() => { const i=document.getElementById('shareImg'); return i.src.slice(0,30)+'|'+i.naturalWidth; }")
    print('CARDIMG', img_ok)
    # save card as file for inspection
    data = page.evaluate("() => document.getElementById('shareImg').src")
    if data.startswith('data:image'):
        import base64
        raw = base64.b64decode(data.split(',',1)[1])
        open(f'{OUT}/{tag}-card.png','wb').write(raw)
    page.click('#shareSheet .sheet-cancel'); page.wait_for_timeout(400)
    # party room
    page.click('#partyBtn'); page.wait_for_timeout(900)
    url = page.evaluate("() => location.search")
    print('ROOMURL', url)
    shot(page, f'{OUT}/{tag}-09-party.png')
    # glass
    page.click('[data-target="glass"]'); page.wait_for_timeout(900)
    shot(page, f'{OUT}/{tag}-10-glass.png')
    for i in range(3):
        page.mouse.click(170+i*30, 430+(i%2)*30); page.wait_for_timeout(240)
    page.wait_for_timeout(150)
    shot(page, f'{OUT}/{tag}-11-glass-hit.png')
    page.mouse.move(140, 520); page.mouse.down(); page.mouse.move(320, 350, steps=2); page.wait_for_timeout(200)
    page.mouse.up(); page.wait_for_timeout(500)
    shot(page, f'{OUT}/{tag}-12-glass-power.png')
    # stats sheet
    page.click('#statsBtn'); page.wait_for_timeout(500)
    shot(page, f'{OUT}/{tag}-13-stats.png')
    page.click('#statsSheet .sheet-cancel'); page.wait_for_timeout(300)
    # desktop
    d=b.new_context(viewport={'width':1280,'height':900}, device_scale_factor=1)
    dp=d.new_page()
    dp.on('pageerror', lambda e: errs.append('DESKTOP '+str(e)))
    dp.on('console', lambda m: errs.append('DESKTOP-CONSOLE '+m.text) if m.type=='error' else None)
    dp.goto('http://127.0.0.1:3100/?room=desk4', wait_until='networkidle')
    dp.wait_for_timeout(1000); kr(dp); dp.wait_for_timeout(300)
    dp.click('#enterBtn'); dp.wait_for_timeout(1500)
    shot(dp, f'{OUT}/{tag}-14-desktop.png')
    print('ERRORS', json.dumps(errs, ensure_ascii=False))
    b.close()
