"""EP54 thumbnail v2 (owner 2026-12-31: 'must read like History of Italy'): Italy (laurel) grinning in front of the
Colosseum with a shocked France and Spain (all in the episode), the pizza bet in a glow ring, text HISTORY OF ITALY.
Base: out/ep54_italy_history/thd/tl.json frame 4400 (custom camera). Usage: python3 finish2.py base.png out.jpg"""
import sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance
W, H = 1280, 720
im = Image.open(sys.argv[1]).convert('RGB').crop((240, 190, 1680, 1000)).resize((W, H), Image.LANCZOS)
im = ImageEnhance.Contrast(im).enhance(1.12); im = ImageEnhance.Color(im).enhance(1.3)
im = im.convert('RGBA')
def layer(): return Image.new('RGBA', (W, H), (0, 0, 0, 0))
v = layer(); d = ImageDraw.Draw(v)
for k in range(40): d.rectangle((k * 8, k * 5, W - k * 8, H - k * 5), outline=(0, 0, 0, int(150 * (1 - k / 40) ** 2)), width=8)
im.alpha_composite(v.filter(ImageFilter.GaussianBlur(20)))
# dark band behind the text so it reads on the pale floor
b = layer(); d = ImageDraw.Draw(b); d.rectangle((0, 560, W, H), fill=(20, 10, 5, 150)); im.alpha_composite(b.filter(ImageFilter.GaussianBlur(30)))
cx, cy, R = 1135, 120, 80
g = layer(); d = ImageDraw.Draw(g); d.ellipse((cx - R - 30, cy - R - 30, cx + R + 30, cy + R + 30), fill=(255, 210, 60, 210)); im.alpha_composite(g.filter(ImageFilter.GaussianBlur(24)))
g = layer(); d = ImageDraw.Draw(g); d.ellipse((cx - R, cy - R, cx + R, cy + R), fill=(255, 244, 214, 255), outline=(255, 230, 90, 255), width=11); d.ellipse((cx - R, cy - R, cx + R, cy + R), outline=(0, 0, 0, 255), width=3)
im.alpha_composite(g)
p = layer(); d = ImageDraw.Draw(p); r = 54
d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=(214, 150, 70, 255), outline=(23, 16, 12, 255), width=6)
d.ellipse((cx - r + 11, cy - r + 11, cx + r - 11, cy + r - 11), fill=(212, 52, 40, 255))
for dx, dy in ((-19, -16), (16, -21), (0, 7), (-22, 19), (21, 16)):
    d.ellipse((cx + dx - 10, cy + dy - 9, cx + dx + 10, cy + dy + 9), fill=(250, 240, 220, 255))
for dx, dy in ((-5, -26), (26, 0), (-29, 2), (7, 26)):
    d.ellipse((cx + dx - 6, cy + dy - 4, cx + dx + 6, cy + dy + 4), fill=(46, 140, 60, 255))
im.alpha_composite(p)
F = '/usr/share/fonts/opentype/inter/InterDisplay-Black.otf'
parts = [("HISTORY OF ", 'white'), ("ITALY", '#ffd23a')]
size = 118; f = ImageFont.truetype(F, size); d = ImageDraw.Draw(im)
tw = sum(d.textlength(s, font=f) for s, _ in parts); x = (W - tw) / 2; y = 572
sh = layer(); sd = ImageDraw.Draw(sh); xx = x
for s, _ in parts: sd.text((xx + 7, y + 9), s, font=f, fill=(0, 0, 0, 220)); xx += d.textlength(s, font=f)
im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(5)))
d = ImageDraw.Draw(im); xx = x
for s, c in parts: d.text((xx, y), s, font=f, fill=c, stroke_width=12, stroke_fill='black'); xx += d.textlength(s, font=f)
im.convert('RGB').save(sys.argv[2], quality=92)
