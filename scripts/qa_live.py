import json, os
from playwright.sync_api import sync_playwright

OUT = '/workspace/downloads/stress-room-qa'
FONT_BYTES = open('/workspace/prototypes/stress-room/public/fonts/NotoSansCJKkr-Regular.ttf', 'rb').read()


def kr_route(pg):
    # QA-only: this container has no Korean UI font, so serve one and alias it to "Pretendard"
    pg.route('**/fonts/**', lambda route: route.fulfill(status=200, body=FONT_BYTES, content_type='font/ttf'))


def kr_font(pg):
    pg.add_style_tag(content="@font-face{font-family:'PretendardKR';src:url('/fonts/kr.ttf');font-weight:100 900;} body{font-family:'PretendardKR',sans-serif;} .gate-card h1,.gate-enter span,.combo-num span{font-family:'PretendardKR',sans-serif;}")
    pg.evaluate("() => document.fonts.ready")
os.makedirs(OUT, exist_ok=True)
BASE = 'https://stress-room.onrender.com'
W, H = 390, 844
errors = []

with sync_playwright() as p:
    b = p.chromium.launch()

    # ---------- mobile ----------
    ctx = b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=2, is_mobile=True, has_touch=True)
    ctx.grant_permissions(['clipboard-read', 'clipboard-write'])
    page = ctx.new_page()
    page.on('pageerror', lambda e: errors.append('PAGEERROR ' + str(e)))
    page.on('console', lambda m: errors.append('CONSOLE ' + m.text) if m.type == 'error' and 'vibrate' not in m.text else None)
    page.set_default_timeout(90000)
    kr_route(page)
    page.goto(BASE + '/?room=live-qa', wait_until='networkidle', timeout=90000)
    kr_font(page)
    page.wait_for_timeout(800)
    page.screenshot(path=f'{OUT}/01-gate-mobile.png')

    page.click('#enterBtn')
    page.wait_for_timeout(1000)
    page.screenshot(path=f'{OUT}/02-room-mobile.png')

    # combo with the bat
    for i in range(10):
        page.mouse.click(W / 2 + (i % 3 - 1) * 34, H * 0.5 + (i % 2) * 30)
        page.wait_for_timeout(110)
    page.wait_for_timeout(150)
    page.screenshot(path=f'{OUT}/03-combo-mobile.png')
    combo = page.inner_text('#comboNum')

    # tag
    page.click('#tagBtn')
    page.wait_for_timeout(450)
    page.fill('#tagInput', '야근')
    page.screenshot(path=f'{OUT}/04-tag-sheet-mobile.png')
    page.click('#tagApply')
    page.wait_for_timeout(500)
    page.screenshot(path=f'{OUT}/05-tagged-mobile.png')

    # hammer + break
    page.click('[data-weapon="hammer"]')
    page.wait_for_timeout(200)
    broke = False
    for i in range(10):
        page.mouse.click(W / 2, H * 0.48)
        page.wait_for_timeout(180)
        if i == 0:
            page.screenshot(path=f'{OUT}/06-hammer-mobile.png')
        if page.evaluate("() => window.__sr.state.broken") > 0:
            page.wait_for_timeout(80)
            page.screenshot(path=f'{OUT}/07-shatter-mobile.png')
            broke = True
            break
        page.wait_for_timeout(240)

    # fever via glove
    page.evaluate("() => window.__sr.spawn('plates')")
    page.click('[data-weapon="glove"]')
    page.wait_for_timeout(300)
    for i in range(34):
        page.mouse.click(W / 2 + (i % 4) * 10 - 16, H * 0.5 + (i % 3) * 12)
        page.wait_for_timeout(58)
    page.wait_for_timeout(120)
    fever = page.evaluate("() => document.body.classList.contains('fever')")
    page.screenshot(path=f'{OUT}/08-fever-mobile.png')

    # finisher
    page.evaluate("() => { window.__sr.state.gauge = 99; }")
    page.mouse.click(W / 2, H * 0.5)
    page.wait_for_timeout(600)
    ready = page.evaluate("() => document.getElementById('finisherBtn').classList.contains('ready')")
    page.screenshot(path=f'{OUT}/09-finisher-ready-mobile.png')
    if ready:
        page.click('#finisherBtn')
        page.wait_for_timeout(220)
        page.screenshot(path=f'{OUT}/10-finisher-mobile.png')
        page.wait_for_timeout(800)

    # stats + share
    page.click('#statsBtn')
    page.wait_for_timeout(500)
    page.screenshot(path=f'{OUT}/11-stats-mobile.png')
    page.click('#shareBtn')
    page.wait_for_timeout(600)
    toast_text = page.inner_text('#toast')
    page.click('#statsSheet .sheet-cancel')
    page.wait_for_timeout(300)

    # second player, same room
    ctx2 = b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=2, is_mobile=True, has_touch=True)
    p2 = ctx2.new_page()
    p2.set_default_timeout(90000)
    kr_route(p2)
    p2.goto(BASE + '/?room=live-qa', wait_until='networkidle', timeout=90000)
    kr_font(p2)
    p2.click('#enterBtn')
    p2.wait_for_timeout(1500)
    for i in range(8):
        p2.mouse.click(W / 2 - 20 + i * 6, H * 0.5)
        p2.wait_for_timeout(140)
    page.wait_for_timeout(250)
    page.screenshot(path=f'{OUT}/12-shared-room-mobile.png')
    live = page.inner_text('#liveText')

    # ---------- desktop ----------
    ctx3 = b.new_context(viewport={'width': 1280, 'height': 800})
    p3 = ctx3.new_page()
    p3.set_default_timeout(90000)
    kr_route(p3)
    p3.goto(BASE + '/?room=live-qa', wait_until='networkidle', timeout=90000)
    kr_font(p3)
    p3.click('#enterBtn')
    p3.wait_for_timeout(900)
    p3.screenshot(path=f'{OUT}/13-room-desktop.png')
    for i in range(5):
        p3.mouse.click(640, 390)
        p3.wait_for_timeout(160)
    p3.wait_for_timeout(200)
    p3.screenshot(path=f'{OUT}/14-combo-desktop.png')

    print(json.dumps({
        'combo': combo,
        'broke': broke,
        'fever': fever,
        'finisherReady': ready,
        'toast': toast_text,
        'live': live,
        'state': page.evaluate("() => ({hits: window.__sr.state.hits, broken: window.__sr.state.broken, best: window.__sr.state.bestCombo})"),
        'errors': errors[:8],
    }, ensure_ascii=False))
    b.close()
