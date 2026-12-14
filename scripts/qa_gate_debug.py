from playwright.sync_api import sync_playwright

FONT_BYTES = open('/workspace/prototypes/stress-room/public/fonts/NotoSansCJKkr-Regular.ttf', 'rb').read()

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
    pg = ctx.new_page()
    pg.route('**/fonts/**', lambda r: r.fulfill(status=200, body=FONT_BYTES, content_type='font/ttf'))
    pg.goto('https://stress-room.onrender.com/?room=live-qa', wait_until='networkidle', timeout=90000)
    pg.add_style_tag(content="@font-face{font-family:'PretendardKR';src:url('/fonts/kr.ttf');font-weight:100 900;} body{font-family:'PretendardKR',sans-serif;}")
    pg.evaluate("() => document.fonts.ready")
    pg.wait_for_timeout(500)
    info = pg.evaluate("""
      () => {
        const c = document.querySelector('.gate-card').getBoundingClientRect();
        const g = document.querySelector('.gate').getBoundingClientRect();
        const d = document.documentElement;
        return {card: [c.left, c.right, c.width], gate: [g.left, g.right, g.width],
                innerW: window.innerWidth, clientW: d.clientWidth, scrollW: d.scrollWidth,
                gateStyle: getComputedStyle(document.querySelector('.gate')).display,
                room: document.querySelector('.gate-room').getBoundingClientRect().width};
      }""")
    print(info)
    pg.screenshot(path='/workspace/browser/gate-live-debug.png')
    b.close()
