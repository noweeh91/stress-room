from playwright.sync_api import sync_playwright
import time, os, json, base64
FONT = open('/workspace/prototypes/stress-room/public/fonts/NotoSansCJKkr-Regular.ttf','rb').read()
OUT='/workspace/downloads/stress-room-qa'
os.makedirs(OUT, exist_ok=True)
errs=[]
tag='v14'

def shot(page, path, tries=4):
    for i in range(tries):
        try:
            page.screenshot(path=path); return True
        except Exception:
            page.wait_for_timeout(600)
    print('SHOTFAIL', path); return False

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
    page.goto('http://127.0.0.1:3100/', wait_until='networkidle')
    page.wait_for_timeout(900); kr(page); page.wait_for_timeout(300)
    shot(page, f'{OUT}/{tag}-01-gate.png')
    page.click('#enterBtn'); page.wait_for_timeout(1400)
    shot(page, f'{OUT}/{tag}-02-enter.png')

    # tag sticker
    page.click('#tagBtn'); page.wait_for_timeout(400)
    page.fill('#tagInput', '월요일 회의')
    page.click('#tagApply'); page.wait_for_timeout(900)
    tagState = page.evaluate("() => { const t=window.__sr.stage().target(); return {tag: !!t.tagMesh}; }")
    shot(page, f'{OUT}/{tag}-03-tag.png')

    # dummy name (localStorage only)
    page.click('#nameTagBtn'); page.wait_for_timeout(400)
    page.fill('#dummyNameInput', '김대리')
    page.click('#dummyNameApply'); page.wait_for_timeout(700)
    nameState = page.evaluate("() => ({ls: localStorage.getItem('sr.dummyName'), badge: !!window.__sr.stage().target().badge})")

    # party button from main room -> creates new room + copies
    page.click('#partyBtn'); page.wait_for_timeout(900)
    roomState = page.evaluate("() => ({search: location.search, ws: !!window.Net})")
    shot(page, f'{OUT}/{tag}-04-party.png')

    # stress stages
    for v,n in [(8,'s1'),(45,'s2'),(70,'s3'),(92,'s4')]:
        page.evaluate(f"() => window.__sr.setStress({v})"); page.wait_for_timeout(500)
        shot(page, f'{OUT}/{tag}-05-{n}.png')
    page.evaluate("() => window.__sr.setStress(40)"); page.wait_for_timeout(400)

    # finisher
    page.evaluate("() => window.__sr.setStress(100)"); page.wait_for_timeout(500)
    page.evaluate("() => document.getElementById('finisherBtn').click()"); page.wait_for_timeout(700)
    shot(page, f'{OUT}/{tag}-06-finisher.png')

    # glass shatter
    page.evaluate("() => window.__sr.spawn('glass')"); page.wait_for_timeout(900)
    shot(page, f'{OUT}/{tag}-07-glass.png')
    page.evaluate("() => { const it=window.__sr.item(); if(it) it.hp=2; }")
    page.mouse.click(195, 470); page.wait_for_timeout(900)
    shot(page, f'{OUT}/{tag}-08-glass-broken.png')

    # dummy KO
    page.evaluate("() => window.__sr.spawn('dummy')"); page.wait_for_timeout(1000)
    page.evaluate("() => { const it=window.__sr.item(); if(it) it.hp=2; }")
    page.mouse.click(195, 470); page.wait_for_timeout(900)
    shot(page, f'{OUT}/{tag}-09-ko.png')

    # stats + card
    page.click('#statsBtn'); page.wait_for_timeout(500)
    shot(page, f'{ OUT }/{tag}-10-stats.png')
    page.evaluate("() => document.getElementById('shareBtn').click()"); page.wait_for_timeout(1500)
    shot(page, f'{OUT}/{tag}-11-card-sheet.png')
    data = page.evaluate("() => document.getElementById('shareImg').src")
    if data.startswith('data:image'):
        open(f'{OUT}/{tag}-card.png','wb').write(base64.b64decode(data.split(',',1)[1]))
    page.evaluate("() => document.querySelector('#shareSheet .sheet-cancel').click()"); page.wait_for_timeout(300)
    page.evaluate("() => document.querySelector('#statsSheet .sheet-cancel').click()"); page.wait_for_timeout(300)

    # waves
    page.click('#waveChip'); page.wait_for_timeout(900)
    shot(page, f'{OUT}/{tag}-12-wave.png')

    print('TAG', json.dumps(tagState, ensure_ascii=False))
    print('NAME', json.dumps(nameState, ensure_ascii=False))
    print('ROOM', json.dumps(roomState, ensure_ascii=False))
    print('NUDGE', page.evaluate("() => document.getElementById('nudgeTitle').textContent"))
    print('ERRORS', json.dumps(errs, ensure_ascii=False))
    b.close()
