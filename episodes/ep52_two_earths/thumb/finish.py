"""EP52 thumbnail finish: python3 finish.py base_render.png out.jpg (owner reference style: villain centre, heroes left/right,
colliding Earths behind, big green title at the bottom; our own characters and text)."""
import sys, random, math
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance, ImageChops
random.seed(52)
W, H = 1280, 720
base = Image.open(sys.argv[1]).convert('RGB').resize((W, H), Image.LANCZOS)
base = ImageEnhance.Contrast(base).enhance(1.15); base = ImageEnhance.Color(base).enhance(1.25)
im = base.convert('RGBA')
def layer(): return Image.new('RGBA', (W, H), (0, 0, 0, 0))
BALLS = ((640, 300, 168, (80, 255, 120)), (360, 413, 96, (80, 150, 255)), (917, 419, 90, (255, 70, 70)))
for cx, cy, r, c in BALLS:
    L = layer(); ImageDraw.Draw(L).ellipse((cx-r-34, cy-r-34, cx+r+34, cy+r+34), fill=c+(190,)); L = L.filter(ImageFilter.GaussianBlur(24))
    m = Image.new('L', (W, H), 255); ImageDraw.Draw(m).ellipse((cx-r+4, cy-r+4, cx+r-4, cy+r-4), fill=0)
    if r > 150: ImageDraw.Draw(m).rectangle((0, cy - 40, W, H), fill=0)          # keep the green cape (lower half) uncovered
    L.putalpha(ImageChops.multiply(L.split()[3], m)); im.alpha_composite(L)
L = layer(); d = ImageDraw.Draw(L)
for r, a in ((180, 70), (110, 120), (55, 210)): d.ellipse((640-r, 70-r*1.2, 640+r, 70+r*1.2), fill=(255, 190, 90, a))
im.alpha_composite(L.filter(ImageFilter.GaussianBlur(32)))
L = layer(); d = ImageDraw.Draw(L)
for side in (-1, 1):
    for k in range(5):
        x, y = 640+side*6, 15+k*22; pts = [(x, y)]
        for j in range(4): x += side*random.uniform(16, 36); y += random.uniform(-16, 16); pts.append((x, y))
        d.line(pts, fill=(255, 110, 20, 255), width=6); d.line(pts, fill=(255, 235, 150, 255), width=2)
im.alpha_composite(L.filter(ImageFilter.GaussianBlur(5))); im.alpha_composite(L)
L = layer(); d = ImageDraw.Draw(L)
for b in range(6):
    x, y = 640, 70; ang = [-2.8, -2.2, -0.9, -0.3, -0.05, -3.1][b]; pts = [(x, y)]
    for j in range(7): x += math.cos(ang)*random.uniform(22, 44)+random.uniform(-14, 14); y += math.sin(ang)*random.uniform(10, 26)+random.uniform(-14, 14); pts.append((x, y))
    d.line(pts, fill=(235, 245, 255, 255), width=4)
G = L.filter(ImageFilter.GaussianBlur(9)); im.alpha_composite(G); im.alpha_composite(G); im.alpha_composite(L)
L = layer(); d = ImageDraw.Draw(L)
for i in range(16):
    a = random.uniform(0, 2*math.pi); r = random.uniform(120, 380); x = 640+math.cos(a)*r*1.5; y = 70+math.sin(a)*r*0.6
    if y > 170 or y < 8: continue
    s = random.uniform(7, 15)
    d.line([(x, y), (x-math.cos(a)*s*4, y-math.sin(a)*s*2)], fill=(255, 140, 50, 170), width=int(s*0.8))
    pts = [(x+math.cos(t)*s*random.uniform(0.7, 1.2), y+math.sin(t)*s*random.uniform(0.7, 1.2)) for t in [k*1.05 for k in range(6)]]
    d.polygon(pts, fill=(70, 60, 58, 255), outline=(255, 150, 60, 255))
im.alpha_composite(L)
L = layer(); d = ImageDraw.Draw(L)
for (x0, y0, x1, y1) in ((563, 245, 613, 262), (667, 245, 717, 262)): d.ellipse((x0-18, y0-18, x1+18, y1+18), fill=(120, 255, 150, 160))
im.alpha_composite(L.filter(ImageFilter.GaussianBlur(14)))
v = Image.new('L', (W, H), 0); vd = ImageDraw.Draw(v)
for i in range(40): vd.ellipse((-200+i*12, -160+i*8, W+200-i*12, H+160-i*8), fill=int(i/40*255))
v = v.filter(ImageFilter.GaussianBlur(40)); dark = Image.new('RGBA', (W, H), (0, 0, 0, 255)); dark.putalpha(ImageChops.invert(v).point(lambda p: int(p*0.4)))
im.alpha_composite(dark)
fp = '/usr/share/fonts/opentype/inter/InterDisplay-Black.otf'
def title(txt, size, y):
    f = ImageFont.truetype(fp, size); tw = ImageDraw.Draw(layer()).textlength(txt, font=f); x = (W-tw)/2
    mask = layer(); ImageDraw.Draw(mask).text((x, y), txt, font=f, fill=(255, 255, 255, 255)); a = mask.split()[3]
    glow = Image.new('RGBA', (W, H), (60, 255, 90, 0)); glow.putalpha(a.filter(ImageFilter.MaxFilter(25)).filter(ImageFilter.GaussianBlur(20))); im.alpha_composite(glow)
    for k in range(10, 0, -1):
        e = Image.new('RGBA', (W, H), (8, 45, 15, 255)); e.putalpha(ImageChops.offset(a.filter(ImageFilter.MaxFilter(15)), 0, k)); im.alpha_composite(e)
    ol = Image.new('RGBA', (W, H), (5, 20, 8, 255)); ol.putalpha(a.filter(ImageFilter.MaxFilter(15))); im.alpha_composite(ol)
    grad = Image.new('RGBA', (W, H)); gd = ImageDraw.Draw(grad)
    for yy in range(H):
        t = min(1, max(0, (yy-y-size*0.2)/(size*0.95))); gd.line([(0, yy), (W, yy)], fill=(int(215-170*t), int(255-55*t), int(130-100*t), 255))
    grad.putalpha(a); im.alpha_composite(grad)
# owner 2026-12-24: "DOOMSDAY" title like the reference
title('2 EARTHS', 88, H-300)
title('DOOMSDAY', 180, H-222)
im.convert('RGB').filter(ImageFilter.UnsharpMask(2, 60, 2)).save(sys.argv[2], quality=93)
