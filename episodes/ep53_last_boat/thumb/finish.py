"""EP53 thumbnail finish: python3 finish.py base_render.png out.jpg. Giant wave behind, shocked runners, smug captain,
a golden ticket in a glow ring (curiosity), big 2-line title (yellow + white, thick stroke). Our own characters and text."""
import sys, math
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance
W, H = 1280, 720
im = Image.open(sys.argv[1]).convert('RGB'); im = im.crop((110, 20, 1810, 976)).resize((W, H), Image.LANCZOS)
im = ImageEnhance.Contrast(im).enhance(1.18); im = ImageEnhance.Color(im).enhance(1.3)
im = im.convert('RGBA')
def layer(): return Image.new('RGBA', (W, H), (0, 0, 0, 0))
# vignette
v = layer(); d = ImageDraw.Draw(v)
for k in range(40): d.rectangle((k * 8, k * 5, W - k * 8, H - k * 5), outline=(0, 0, 0, int(150 * (1 - k / 40) ** 2)), width=8)
im.alpha_composite(v.filter(ImageFilter.GaussianBlur(20)))
# golden ticket in a glow ring (right, above the captain)
cx, cy, R = 1090, 215, 92
g = layer(); d = ImageDraw.Draw(g); d.ellipse((cx - R - 30, cy - R - 30, cx + R + 30, cy + R + 30), fill=(255, 210, 60, 200)); im.alpha_composite(g.filter(ImageFilter.GaussianBlur(26)))
g = layer(); d = ImageDraw.Draw(g); d.ellipse((cx - R, cy - R, cx + R, cy + R), outline=(255, 230, 90, 255), width=12); d.ellipse((cx - R, cy - R, cx + R, cy + R), outline=(0, 0, 0, 255), width=3)
im.alpha_composite(g)
t = Image.new('RGBA', (220, 120), (0, 0, 0, 0)); d = ImageDraw.Draw(t)
d.rounded_rectangle((6, 6, 214, 114), 14, fill=(255, 197, 46, 255), outline=(0, 0, 0, 255), width=7)
d.line((160, 14, 160, 106), fill=(122, 59, 0, 255), width=4)
f = ImageFont.truetype('/usr/share/fonts/opentype/inter/InterDisplay-Black.otf', 34); d.text((84, 60), "TICKET", font=f, fill=(122, 59, 0, 255), anchor='mm')
t = t.rotate(14, expand=True, resample=Image.BICUBIC); im.alpha_composite(t, (cx - t.width // 2, cy - t.height // 2))
# title
def text(s, size, y, fill, x=None):
    f = ImageFont.truetype('/usr/share/fonts/opentype/inter/InterDisplay-Black.otf', size); d = ImageDraw.Draw(im)
    w = d.textlength(s, font=f); x = (W - w) / 2 if x is None else x
    sh = layer(); ImageDraw.Draw(sh).text((x + 7, y + 9), s, font=f, fill=(0, 0, 0, 210)); im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(5)))
    d.text((x, y), s, font=f, fill=fill, stroke_width=max(8, size // 10), stroke_fill='black')
text("ONLY 6", 150, 14, '#ffd23a', x=70)
text("TICKETS?!", 112, 170, 'white', x=70)
im.convert('RGB').save(sys.argv[2], quality=92)
