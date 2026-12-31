"""EP54 thumbnail finish: python3 finish.py base_render.png out.jpg. Italy (laurel) and a scared USA on top of the
Leaning Tower of Pisa while it tips (happens in the episode), a pizza slice in a glow ring (the bet), 2-line title
(yellow + white, thick stroke). Our own characters and text."""
import sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance
W, H = 1280, 720
im = Image.open(sys.argv[1]).convert('RGB')
im = im.rotate(-6, resample=Image.BICUBIC, center=(1130, 420)).crop((420, 60, 1840, 859)).resize((W, H), Image.LANCZOS)
im = ImageEnhance.Contrast(im).enhance(1.15); im = ImageEnhance.Color(im).enhance(1.3)
im = im.convert('RGBA')
def layer(): return Image.new('RGBA', (W, H), (0, 0, 0, 0))
v = layer(); d = ImageDraw.Draw(v)
for k in range(40): d.rectangle((k * 8, k * 5, W - k * 8, H - k * 5), outline=(0, 0, 0, int(140 * (1 - k / 40) ** 2)), width=8)
im.alpha_composite(v.filter(ImageFilter.GaussianBlur(20)))
# pizza in a glow ring (right top): the bet
cx, cy, R = 1120, 150, 92
g = layer(); d = ImageDraw.Draw(g); d.ellipse((cx - R - 30, cy - R - 30, cx + R + 30, cy + R + 30), fill=(255, 210, 60, 200)); im.alpha_composite(g.filter(ImageFilter.GaussianBlur(26)))
g = layer(); d = ImageDraw.Draw(g); d.ellipse((cx - R, cy - R, cx + R, cy + R), fill=(255, 244, 214, 255), outline=(255, 230, 90, 255), width=12); d.ellipse((cx - R, cy - R, cx + R, cy + R), outline=(0, 0, 0, 255), width=3)
im.alpha_composite(g)
p = layer(); d = ImageDraw.Draw(p); r = 62
d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=(214, 150, 70, 255), outline=(23, 16, 12, 255), width=6)
d.ellipse((cx - r + 12, cy - r + 12, cx + r - 12, cy + r - 12), fill=(212, 52, 40, 255))
for dx, dy in ((-22, -18), (18, -24), (0, 8), (-26, 22), (24, 18)):
    d.ellipse((cx + dx - 12, cy + dy - 10, cx + dx + 12, cy + dy + 10), fill=(250, 240, 220, 255))
for dx, dy in ((-6, -30), (30, 0), (-34, 2), (8, 30)):
    d.ellipse((cx + dx - 7, cy + dy - 4, cx + dx + 7, cy + dy + 4), fill=(46, 140, 60, 255))
im.alpha_composite(p)
def text(s, size, y, fill, x=None):
    f = ImageFont.truetype('/usr/share/fonts/opentype/inter/InterDisplay-Black.otf', size); d = ImageDraw.Draw(im)
    w = d.textlength(s, font=f); x = (W - w) / 2 if x is None else x
    sh = layer(); ImageDraw.Draw(sh).text((x + 7, y + 9), s, font=f, fill=(0, 0, 0, 210)); im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(5)))
    d.text((x, y), s, font=f, fill=fill, stroke_width=max(8, size // 10), stroke_fill='black')
text("ITALY INVENTED", 96, 462, "white", x=50)
text("EVERYTHING?!", 128, 560, '#ffd23a', x=50)
im.convert('RGB').save(sys.argv[2], quality=92)
