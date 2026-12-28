"""Painted cartoon textures for the Blender assembly hall (stylised, flat, no photo detail). Owner style test 2026-12-28."""
import math, random, os, sys
from PIL import Image, ImageDraw, ImageFilter
OUT = sys.argv[1] if len(sys.argv) > 1 else "out/blender/tex"
os.makedirs(OUT, exist_ok=True)
R = random.Random(7)

def grad(w, h, stops):
    im = Image.new("RGB", (w, h)); d = ImageDraw.Draw(im)
    for y in range(h):
        t = y / (h - 1)
        for i in range(len(stops) - 1):
            a, b = stops[i], stops[i + 1]
            if a[0] <= t <= b[0]:
                k = (t - a[0]) / (b[0] - a[0] + 1e-9); c = tuple(int(a[1][j] + (b[1][j] - a[1][j]) * k) for j in range(3)); break
        d.line([(0, y), (w, y)], fill=c)
    return im

def mottle(im, n, cols, rmin, rmax, alpha):
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    for _ in range(n):
        x, y, r = R.random() * im.width, R.random() * im.height, rmin + R.random() * (rmax - rmin)
        c = R.choice(cols); d.ellipse([x - r, y - r, x + r, y + r], fill=c + (alpha,))
    lay = lay.filter(ImageFilter.GaussianBlur(rmax * 0.5))
    return Image.alpha_composite(im.convert("RGBA"), lay).convert("RGB")

# warm gold wall (painted, soft mottling)
g = grad(2048, 1024, [(0, (232, 150, 26)), (0.5, (244, 184, 44)), (1, (255, 210, 72))])
g = mottle(g, 220, [(255, 236, 150), (214, 132, 20)], 30, 110, 40)
g.save(f"{OUT}/goldwall.png")

def stone(name, base, vein, dark, seed):
    rr = random.Random(seed)
    im = Image.new("RGB", (1024, 1024), base)
    im = mottle(im, 30, [tuple(min(255, c + 30) for c in base), tuple(max(0, c - 25) for c in base)], 60, 180, 90)
    d = ImageDraw.Draw(im)
    for _ in range(24):
        x, y = rr.random() * 1024, rr.random() * 1024; pts = [(x, y)]
        for _ in range(6): x += 25 + rr.random() * 70; y += (rr.random() - 0.5) * 80; pts.append((x, y))
        d.line(pts, fill=vein, width=int(2 + rr.random() * 3), joint="curve")
    for x in range(0, 1025, 256): d.line([(x, 0), (x, 1024)], fill=dark, width=8)
    for y in range(0, 1025, 256): d.line([(0, y), (1024, y)], fill=dark, width=8)
    im.save(f"{OUT}/{name}.png")
stone("stone_green", (63, 122, 104), (205, 245, 228), (43, 90, 75), 5)
stone("stone_black", (36, 40, 42), (120, 132, 136), (20, 23, 24), 41)

# floor with ring + radial divisions
f = Image.new("RGB", (2048, 2048), (63, 122, 60)); d = ImageDraw.Draw(f)
for r in range(120, 1600, 140): d.ellipse([1024 - r, 600 - r, 1024 + r, 600 + r], outline=(53, 106, 51), width=10)
for a in range(24):
    t = a / 24 * 2 * math.pi; d.line([(1024, 600), (1024 + math.cos(t) * 2000, 600 + math.sin(t) * 2000)], fill=(53, 106, 51), width=10)
f.save(f"{OUT}/floor.png")

# gold medallion (our own star + leaves emblem)
m = Image.new("RGBA", (512, 512), (0, 0, 0, 0)); d = ImageDraw.Draw(m)
d.ellipse([16, 16, 496, 496], fill=(242, 195, 59), outline=(168, 116, 20), width=18)
d.ellipse([70, 70, 442, 442], outline=(168, 116, 20), width=8)
for i in range(14):
    a = math.pi * 0.62 + i * 0.13
    for sd in (-1, 1):
        cx, cy = 256 + sd * math.cos(a) * 165, 256 + math.sin(a) * 165 - 10
        d.ellipse([cx - 22, cy - 10, cx + 22, cy + 10], fill=(201, 146, 31))
pts = [(256 + math.cos(-math.pi / 2 + i * math.pi / 5) * (52 if i % 2 else 120), 240 + math.sin(-math.pi / 2 + i * math.pi / 5) * (52 if i % 2 else 120)) for i in range(10)]
d.polygon(pts, fill=(255, 228, 134), outline=(168, 116, 20)); d.line(pts + [pts[0]], fill=(168, 116, 20), width=8)
m.save(f"{OUT}/medal.png")

# delegate screen (globe icon) and paper
s = grad(512, 288, [(0, (31, 93, 140)), (1, (18, 58, 90))]); d = ImageDraw.Draw(s)
d.ellipse([166, 54, 346, 234], outline=(143, 211, 255), width=7); d.ellipse([216, 54, 296, 234], outline=(143, 211, 255), width=7)
d.line([(166, 144), (346, 144)], fill=(143, 211, 255), width=7); d.line([(180, 100), (332, 100)], fill=(143, 211, 255), width=6); d.line([(180, 188), (332, 188)], fill=(143, 211, 255), width=6)
s.save(f"{OUT}/screen.png")
p = Image.new("RGB", (256, 180), (247, 243, 232)); d = ImageDraw.Draw(p)
for y in range(36, 160, 30): d.line([(x, y + math.sin(x * 0.18) * 4) for x in range(24, 232, 8)], fill=(59, 79, 138), width=5)
p.save(f"{OUT}/paper.png")

# curtain folds
c = Image.new("RGB", (512, 512)); d = ImageDraw.Draw(c)
for x in range(512):
    v = 0.5 + 0.5 * math.sin(x / 512 * math.pi * 14); l = int(70 + v * 70); d.line([(x, 0), (x, 512)], fill=(int(l * 0.35), int(l * 0.7), l + 40))
c.save(f"{OUT}/curtain.png")
print("textures ok")

# countryball faces (classic reference look: white eyes, thick dark outline, dot pupils, simple mouth)
def face(name, lid_tilt, cut, mouth):
    S = 1024; im = Image.new("RGBA", (S, S), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    for side, cx in ((-1, S * 0.33), (1, S * 0.67)):
        cy, w, h = S * 0.42, S * 0.12, S * 0.15
        eye = Image.new("L", (S, S), 0); de = ImageDraw.Draw(eye); de.ellipse([cx - w - 22, cy - h - 22, cx + w + 22, cy + h + 22], fill=255)
        lidY = cy - h + 2 * h * cut; tilt = -lid_tilt * side * h * 0.95
        poly = [(cx - w * 1.7, lidY - tilt * 1.7), (cx + w * 1.7, lidY + tilt * 1.7), (cx + w * 1.7, 0), (cx - w * 1.7, 0)]
        de.polygon(poly, fill=0)
        blk = Image.new("RGBA", (S, S), (17, 17, 17, 255)); im.paste(blk, (0, 0), eye)
        eye2 = Image.new("L", (S, S), 0); d2 = ImageDraw.Draw(eye2); d2.ellipse([cx - w, cy - h, cx + w, cy + h], fill=255); d2.polygon(poly, fill=0)
        wht = Image.new("RGBA", (S, S), (252, 250, 246, 255)); im.paste(wht, (0, 0), eye2)
        d = ImageDraw.Draw(im); pr = w * 0.3; px, py = cx + side * w * 0.25, max(lidY + pr * 1.4, cy + h * 0.15)
        d.ellipse([px - pr, py - pr * 1.1, px + pr, py + pr * 1.1], fill=(17, 17, 17, 255))
        if cut > 0.02: d.line([(cx - w * 1.15, lidY - tilt * 1.15), (cx + w * 1.15, lidY + tilt * 1.15)], fill=(17, 17, 17, 255), width=30)
    d = ImageDraw.Draw(im)
    if mouth == "smile": d.arc([S * 0.36, S * 0.6, S * 0.64, S * 0.8], 20, 160, fill=(17, 17, 17, 255), width=26)
    elif mouth == "shout":
        d.ellipse([S * 0.42, S * 0.66, S * 0.58, S * 0.8], fill=(58, 13, 16, 255), outline=(17, 17, 17, 255), width=18)
        d.ellipse([S * 0.45, S * 0.73, S * 0.55, S * 0.79], fill=(224, 86, 106, 255))
    im.save(f"{OUT}/face_{name}.png")
face("angry", 0.55, 0.34, "shout")
face("smug", 0.1, 0.42, "smile")
print("faces ok")

# ---- v2 decorative textures (vibrant palette, geometric ornaments) ----
def meander(w=2048, h=128):
    im = Image.new("RGB", (w, h), (176, 104, 14)); d = ImageDraw.Draw(im)
    d.rectangle([0, 10, w, h - 10], fill=(232, 166, 40)); u = h - 40
    for x in range(0, w, u + 20):
        y0 = 30; pts = [(x, y0 + u - 20), (x, y0), (x + u, y0), (x + u, y0 + u - 30), (x + 22, y0 + u - 30), (x + 22, y0 + 22), (x + u - 22, y0 + 22)]
        d.line(pts, fill=(120, 64, 8), width=10)
    d.rectangle([0, 0, w, 10], fill=(255, 226, 120)); d.rectangle([0, h - 10, w, h], fill=(120, 64, 8))
    im.save(f"{OUT}/meander.png")
meander()

def floor2(S=2048):
    im = Image.new("RGB", (S, S), (22, 132, 92)); d = ImageDraw.Draw(im); cx, cy = S // 2, int(S * 0.3)
    for i, r in enumerate(range(1500, 100, -100)):
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(22, 132, 92) if i % 2 else (28, 150, 104))
    for a in range(32):
        t = a / 32 * 2 * math.pi; d.line([(cx, cy), (cx + math.cos(t) * 2200, cy + math.sin(t) * 2200)], fill=(18, 112, 78), width=8)
    for r in (1500, 1100, 700):
        d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=(240, 182, 48), width=14)
    pts = []                                                    # gold compass star inlay
    for i in range(16):
        t = -math.pi / 2 + i * math.pi / 8; rr = 600 if i % 2 == 0 else 220
        pts.append((cx + math.cos(t) * rr, cy + math.sin(t) * rr))
    d.polygon(pts, fill=(246, 196, 64), outline=(150, 92, 10)); d.line(pts + [pts[0]], fill=(150, 92, 10), width=10)
    d.ellipse([cx - 140, cy - 140, cx + 140, cy + 140], fill=(16, 96, 140), outline=(246, 196, 64), width=16)
    im.save(f"{OUT}/floor2.png")
floor2()

def wallpanel(w=512, h=1024):
    im = Image.new("RGB", (w, h), (238, 156, 38)); d = ImageDraw.Draw(im)
    d.rectangle([24, 24, w - 24, h - 24], outline=(196, 104, 18), width=14)
    d.rectangle([52, 52, w - 52, h - 52], outline=(255, 214, 110), width=6)
    for y in range(140, h - 120, 120):                           # diamond lattice
        for x in (w // 2,):
            d.polygon([(x, y - 50), (x + 70, y), (x, y + 50), (x - 70, y)], outline=(205, 118, 22), width=8)
            d.ellipse([x - 12, y - 12, x + 12, y + 12], fill=(140, 70, 160))
    im = mottle(im, 40, [(255, 220, 130), (210, 120, 20)], 20, 70, 50)
    im.save(f"{OUT}/wallpanel.png")
wallpanel()

def runner(w=256, h=1024):
    im = Image.new("RGB", (w, h), (214, 64, 70)); d = ImageDraw.Draw(im)
    d.rectangle([0, 0, 26, h], fill=(244, 190, 60)); d.rectangle([w - 26, 0, w, h], fill=(244, 190, 60))
    d.rectangle([34, 0, 44, h], fill=(150, 30, 46)); d.rectangle([w - 44, 0, w - 34, h], fill=(150, 30, 46))
    im.save(f"{OUT}/runner.png")
runner()

def banner(w=512, h=1024):
    im = Image.new("RGBA", (w, h), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.polygon([(0, 0), (w, 0), (w, h - 140), (w // 2, h), (0, h - 140)], fill=(20, 118, 178))
    d.polygon([(26, 26), (w - 26, 26), (w - 26, h - 156), (w // 2, h - 40), (26, h - 156)], outline=(246, 196, 64), width=14)
    cx, cy = w // 2, int(h * 0.42)
    d.ellipse([cx - 150, cy - 150, cx + 150, cy + 150], outline=(246, 196, 64), width=14)
    pts = [(cx + math.cos(-math.pi / 2 + i * math.pi / 5) * (60 if i % 2 else 130), cy + math.sin(-math.pi / 2 + i * math.pi / 5) * (60 if i % 2 else 130)) for i in range(10)]
    d.polygon(pts, fill=(255, 220, 100))
    im.save(f"{OUT}/banner.png")
banner()
stone("stone_teal", (20, 150, 140), (240, 214, 120), (12, 104, 98), 5)
stone("stone_navy", (26, 36, 66), (110, 170, 220), (14, 20, 42), 41)
print("v2 textures ok")

# ---- morning look textures (2026-12-28: bright sunny summer morning) ----
def sky(w=2048, h=1024):
    im = Image.new("RGB", (w, h)); d = ImageDraw.Draw(im)
    for y in range(h):                                   # morning gradient: warm peach horizon -> clear light blue top
        t = y / h; top = (120, 196, 245); mid = (172, 222, 250); hor = (255, 226, 180)
        c = [int(top[i] + (mid[i] - top[i]) * min(1, t * 1.6)) for i in range(3)] if t < 0.62 else \
            [int(mid[i] + (hor[i] - mid[i]) * (t - 0.62) / 0.38) for i in range(3)]
        d.line([(0, y), (w, y)], fill=tuple(c))
    rnd = random.Random(7); cl = Image.new("RGBA", (w, h), (0, 0, 0, 0)); cd = ImageDraw.Draw(cl)
    for _ in range(9):                                   # puffy cartoon clouds, warm-lit bottoms
        cx, cy, s = rnd.randint(80, w - 80), rnd.randint(90, int(h * 0.6)), rnd.randint(60, 120)
        for k in range(6):
            ox, oy, r = cx + (k - 2.5) * s * 0.55, cy + rnd.randint(-s // 3, s // 4), int(s * rnd.uniform(0.55, 0.95))
            cd.ellipse([ox - r, oy - r + 8, ox + r, oy + r + 8], fill=(255, 214, 190, 255))
        for k in range(6):
            ox, oy, r = cx + (k - 2.5) * s * 0.55, cy + rnd.randint(-s // 3, s // 4) - 6, int(s * rnd.uniform(0.5, 0.88))
            cd.ellipse([ox - r, oy - r, ox + r, oy + r], fill=(255, 255, 252, 255))
    im.paste(cl, (0, 0), cl); im.save(f"{OUT}/sky.png")
sky()
stone("stone_sky", (96, 190, 214), (255, 248, 220), (70, 160, 190), 77)
stone("stone_mint", (110, 214, 186), (255, 246, 214), (80, 186, 160), 91)
print("morning textures ok")

# ---- balanced look stones (2026-12-28: half soft / half vibrant) ----
stone("stone_sage", (104, 168, 150), (236, 228, 200), (74, 136, 120), 113)
stone("stone_blue", (58, 104, 160), (196, 214, 236), (38, 74, 122), 127)
print("balanced textures ok")
