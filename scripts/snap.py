from playwright.sync_api import sync_playwright
import time, os
FONT = open('/workspace/prototypes/stress-room/public/fonts/NotoSansCJKkr-Regular.ttf','rb').read()
OUT='/workspace/downloads/stress-room-qa'
ts=int(time.time())
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    ctx=b.new_context(viewport={'width':390,'height':844}, device_scale_factor=2, is_mobile=True, has_touch=True)
    page=ctx.new_page()
    errs=[]
    page.on('pageerror', lambda e: errs.append('PAGEERROR '+str(e)))
    page.on('console', lambda m: errs.append('CONSOLE '+m.text) if m.type=='error' else None)
    page.goto(f'http://127.0.0.1:3100/?room=snap{ts}', wait_until='networkidle')
    page.wait_for_timeout(900)
    page.route('**/fonts/**', lambda r: r.fulfill(status=200, body=FONT, content_type='font/ttf'))
    page.add_style_tag(content="@font-face{font-family:'PR';src:url('/fonts/kr.ttf');font-weight:100 900;} body,.floater{font-family:'PR'!important;}")
    page.click('#enterBtn'); page.wait_for_timeout(1800)
    page.screenshot(path=f'{OUT}/snap-{ts}.png')
    print('shot', f'{OUT}/snap-{ts}.png')
    print('errs', errs)
    b.close()
