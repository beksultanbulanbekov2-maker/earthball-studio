"""Vertical Shorts cover 1080x1920 from a clean key frame (captions off). Each short gets its own design.
python3 tools/shorts/cover.py <design> <frame.png> <out.jpg>"""
import sys, math
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance
W, H = 1080, 1920
F = '/usr/share/fonts/opentype/inter/InterDisplay-Black.otf'
def layer(): return Image.new('RGBA', (W, H), (0, 0, 0, 0))
def zoom(im, k, cx, cy):
    w, h = W / k, H / k; x0 = max(0, min(W - w, cx - w / 2)); y0 = max(0, min(H - h, cy - h / 2))
    return im.crop((int(x0), int(y0), int(x0 + w), int(y0 + h))).resize((W, H), Image.LANCZOS)
def grade(im, tint, a=0.12):
    im = ImageEnhance.Contrast(im).enhance(1.12); im = ImageEnhance.Color(im).enhance(1.3)
    return Image.blend(im, Image.new('RGB', (W, H), tint), a)
def vignette(im, s=160):
    v = layer(); d = ImageDraw.Draw(v)
    for k in range(40): d.rectangle((k * 7, k * 12, W - k * 7, H - k * 12), outline=(0, 0, 0, int(s * (1 - k / 40) ** 2)), width=10)
    im.alpha_composite(v.filter(ImageFilter.GaussianBlur(24)))
def band(im, y0, y1, a=150):
    b = layer(); ImageDraw.Draw(b).rectangle((0, y0, W, y1), fill=(10, 6, 4, a)); im.alpha_composite(b.filter(ImageFilter.GaussianBlur(40)))
def text(im, s, size, y, fill, rot=0):
    f = ImageFont.truetype(F, size); d0 = ImageDraw.Draw(im); w = d0.textlength(s, font=f)
    while w > W - 90: size -= 4; f = ImageFont.truetype(F, size); w = d0.textlength(s, font=f)
    t = layer(); d = ImageDraw.Draw(t); x = (W - w) / 2
    sh = layer(); ImageDraw.Draw(sh).text((x + 8, y + 10), s, font=f, fill=(0, 0, 0, 220)); sh = sh.filter(ImageFilter.GaussianBlur(6))
    d.text((x, y), s, font=f, fill=fill, stroke_width=max(10, size // 9), stroke_fill='black')
    if rot: sh = sh.rotate(rot, center=(W / 2, y + size / 2), resample=Image.BICUBIC); t = t.rotate(rot, center=(W / 2, y + size / 2), resample=Image.BICUBIC)
    im.alpha_composite(sh); im.alpha_composite(t)
def ring(im, cx, cy, R, col=(255, 210, 60)):
    g = layer(); ImageDraw.Draw(g).ellipse((cx - R - 34, cy - R - 34, cx + R + 34, cy + R + 34), fill=col + (210,)); im.alpha_composite(g.filter(ImageFilter.GaussianBlur(28)))
    g = layer(); d = ImageDraw.Draw(g); d.ellipse((cx - R, cy - R, cx + R, cy + R), fill=(255, 246, 220, 255), outline=col + (255,), width=14); d.ellipse((cx - R, cy - R, cx + R, cy + R), outline=(0, 0, 0, 255), width=4); im.alpha_composite(g)
def pineapple(im, cx, cy, s):
    g = layer(); d = ImageDraw.Draw(g)
    for a in (-40, -15, 0, 15, 40):   # leaves
        r = math.radians(a - 90); x2, y2 = cx + math.cos(r) * s * 0.95, cy - s * 0.45 + math.sin(r) * s * 0.95
        d.polygon([(cx - s * 0.12, cy - s * 0.42), (x2, y2), (cx + s * 0.12, cy - s * 0.42)], fill=(56, 150, 60), outline=(23, 16, 12), width=5)
    d.ellipse((cx - s * 0.42, cy - s * 0.5, cx + s * 0.42, cy + s * 0.62), fill=(240, 176, 48), outline=(23, 16, 12), width=7)
    pat = layer(); pd = ImageDraw.Draw(pat)
    for i in range(-4, 5):
        pd.line((cx - s * 0.4 + i * s * 0.16, cy - s * 0.45, cx + s * 0.1 + i * s * 0.16, cy + s * 0.6), fill=(168, 104, 26), width=4)
        pd.line((cx + s * 0.4 + i * s * 0.16, cy - s * 0.45, cx - s * 0.1 + i * s * 0.16, cy + s * 0.6), fill=(168, 104, 26), width=4)
    m = Image.new('L', (W, H), 0); ImageDraw.Draw(m).ellipse((cx - s * 0.42, cy - s * 0.5, cx + s * 0.42, cy + s * 0.62), fill=255)
    g = Image.alpha_composite(g, Image.composite(pat, layer(), m)); d = ImageDraw.Draw(g)
    d.ellipse((cx - s * 0.42, cy - s * 0.5, cx + s * 0.42, cy + s * 0.62), outline=(23, 16, 12), width=7)
    im.alpha_composite(g)
def arrow(im, x0, y0, x1, y1, col=(255, 60, 40)):
    g = layer(); d = ImageDraw.Draw(g); a = math.atan2(y1 - y0, x1 - x0)
    d.line((x0, y0, x1, y1), fill=(0, 0, 0), width=40); d.line((x0, y0, x1, y1), fill=col, width=26)
    for w, c in ((70, (0, 0, 0)), (54, col)):
        p = [(x1 + math.cos(a) * w * 0.6, y1 + math.sin(a) * w * 0.6), (x1 + math.cos(a + 2.5) * w, y1 + math.sin(a + 2.5) * w), (x1 + math.cos(a - 2.5) * w, y1 + math.sin(a - 2.5) * w)]
        d.polygon(p, fill=c)
    im.alpha_composite(g)
design, src, out = sys.argv[1:4]
im = Image.open(src).convert('RGB')
if design == 'pizza':
    im = grade(zoom(im, 1.25, 470, 1050), (255, 150, 60)).convert('RGBA'); vignette(im)
    ring(im, 840, 330, 150); pineapple(im, 840, 345, 150)
    band(im, 1160, 1640); text(im, "PINEAPPLE", 190, 1200, 'white', rot=3); text(im, "PIZZA?!", 230, 1400, '#ffd23a', rot=3)
elif design == 'venice':
    im = grade(zoom(im, 1.3, 540, 1030), (40, 140, 170), 0.1).convert('RGBA'); vignette(im, 190)
    band(im, 1120, 1640); text(im, "NO CARS", 210, 1160, '#ffd23a', rot=-3); text(im, "IN VENICE?!", 170, 1390, 'white', rot=-3)
elif design == 'pisa':
    im = grade(zoom(im, 1.1, 480, 1180), (255, 220, 120), 0.08).convert('RGBA'); vignette(im, 170)
    arrow(im, 380, 1120, 220, 900)
    band(im, 1180, 1660); text(im, "FIX THE", 210, 1220, 'white'); text(im, "TOWER?!", 230, 1440, '#ffd23a')
im.convert('RGB').save(out, quality=92); print('wrote', out)
