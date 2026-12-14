from PIL import Image, ImageDraw, ImageFont
import os

SRC = '/workspace/prototypes/stress-room/scripts/og-bg2.png'
OUT = '/workspace/prototypes/stress-room/public/og.png'
FONT = '/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.ttf'
W, H = 1200, 630

base = Image.open(SRC).convert('RGB').resize((W, H), Image.LANCZOS)

# left scrim
scrim = Image.new('L', (W, 1), 0)
px = scrim.load()
for x in range(W):
    if x < 600:
        a = 246
    elif x < 830:
        t = (x - 600) / 230
        a = int(246 * (1 - t) ** 1.6)
    else:
        a = 0
    px[x, 0] = a
scrim = scrim.resize((W, H))
black = Image.new('RGB', (W, H), (6, 7, 10))
base = Image.composite(black, base, scrim)

img = base.convert('RGBA')
d = ImageDraw.Draw(img)

CREAM = (255, 246, 226)
AMBER = (255, 176, 32)
DIM = (196, 190, 178)

def font(size):
    return ImageFont.truetype(FONT, size)

# eyebrow with letter spacing
eyebrow = 'ONLINE STRESS ROOM'
f_small = font(15)
x = 84
for ch in eyebrow:
    d.text((x, 128), ch, font=f_small, fill=AMBER)
    x += d.textlength(ch, font=f_small) + 9

# title
f_title = font(104)
d.text((80, 168), '스트레스방', font=f_title, fill=CREAM, stroke_width=3, stroke_fill=CREAM)

# subtitle
f_sub = font(25)
d.text((84, 320), '로그인 없이 링크만 누르면 바로.', font=f_sub, fill=DIM)
d.text((84, 360), '모니터도 접시도 다 부숴버리세요.', font=f_sub, fill=DIM)

# pill
f_pill = font(18)
label = '지금 7명이 같이 부수는 중'
tw = d.textlength(label, font=f_pill)
pill = (84, 438, 84 + tw + 62, 488)
d.rounded_rectangle(pill, radius=25, fill=(20, 22, 28, 235), outline=(255, 255, 255, 40), width=1)
d.ellipse((104, 455, 116, 467), fill=(61, 220, 132))
d.text((128, 448), label, font=f_pill, fill=(255, 230, 184))

# url
f_url = font(15)
d.text((84, 540), 'stress-room.onrender.com', font=f_url, fill=(150, 145, 136))

img.convert('RGB').save(OUT, optimize=True)
print('saved', OUT, os.path.getsize(OUT))
