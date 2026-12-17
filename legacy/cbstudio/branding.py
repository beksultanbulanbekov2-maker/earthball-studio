"""Channel branding + per-episode thumbnails, rendered with the project's own engine (same art style).

python -m cbstudio.branding channel           -> channel/banner_2560x1440.png, channel/logo_800x800.png, previews
python -m cbstudio.branding ep02              -> episodes/ep02_biggest_state/publish/ thumbnails
"""
import math, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageChops
from . import geo, ball

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
F_BLACK = "/usr/share/fonts/opentype/inter/InterDisplay-Black.otf"
F_BOLD = "/usr/share/fonts/opentype/inter/InterDisplay-ExtraBold.otf"
NAME = "EARTHBALL"

def font(p, s):
    import os
    if not os.path.exists(p):
        q = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "assets", "fonts", os.path.basename(p))
        if os.path.exists(q): p = q
    return ImageFont.truetype(p, s)

# ---------- backgrounds ----------
def map_bg(w, h, lon0=-128, lat0=55, lon1=-62, lat1=22, us=(232, 190, 40), ca=(140, 22, 28), mx=(60, 190, 70),
           ocean=(38, 150, 230), extra=None):
    idx, lines, meta = geo.load()
    x0, y0 = map(int, geo.project(lon0, lat0)); x1, y1 = map(int, geo.project(lon1, lat1))
    # keep aspect of target
    cw, ch = x1 - x0, y1 - y0
    if cw / ch < w / h:
        nw = int(ch * w / h); x0 -= (nw - cw) // 2; x1 = x0 + nw
    else:
        nh = int(cw * h / w); y0 -= (nh - ch) // 2; y1 = y0 + nh
    lut = np.zeros((len(meta["regions"]), 3), np.uint8); lut[0] = ocean
    rng = np.random.default_rng(3)
    for i, r in enumerate(meta["regions"][1:], 1):
        c = r.get("country")
        lut[i] = us if c == "us" else ca if c == "ca" else mx if c == "mx" else rng.integers(70, 200, 3)
        if extra and r["key"] in extra: lut[i] = extra[r["key"]]
    sub = idx[max(0, y0):y1, max(0, x0):x1]
    im = Image.fromarray(lut[sub]).convert("RGBA")
    im.alpha_composite(lines.crop((max(0, x0), max(0, y0), max(0, x0) + sub.shape[1], max(0, y0) + sub.shape[0])))
    return im.resize((w, h), Image.LANCZOS)

def grade(im, dark=0.55, tint=(10, 20, 60), blur=0):
    if blur: im = im.filter(ImageFilter.GaussianBlur(blur))
    ov = Image.new("RGBA", im.size, tint + (int(255 * dark),))
    out = im.copy(); out.alpha_composite(ov); return out

def radial_glow(w, h, cx, cy, r, color, alpha=200):
    y, x = np.mgrid[0:h, 0:w]
    d = np.clip(1 - np.hypot(x - cx, y - cy) / r, 0, 1) ** 2
    a = (d * alpha).astype(np.uint8)
    return Image.fromarray(np.dstack([np.full((h, w), c, np.uint8) for c in color] + [a]), "RGBA")

def rays(w, h, cx, cy, n=18, alpha=40):
    lay = Image.new("RGBA", (w, h)); d = ImageDraw.Draw(lay)
    R = max(w, h) * 1.5
    for i in range(n):
        a0 = 2 * math.pi * i / n; a1 = a0 + math.pi / n * 0.55
        d.polygon([(cx, cy), (cx + R * math.cos(a0), cy + R * math.sin(a0)), (cx + R * math.cos(a1), cy + R * math.sin(a1))], fill=(255, 255, 255, alpha))
    return lay.filter(ImageFilter.GaussianBlur(6))

def sparkles(w, h, n, seed=1, area=None):
    lay = Image.new("RGBA", (w, h)); d = ImageDraw.Draw(lay); rng = np.random.default_rng(seed)
    for _ in range(n):
        x, y = rng.uniform(0, w), rng.uniform(0, h * (area or 1)); s = rng.uniform(3, 11); a = int(rng.uniform(90, 230))
        d.polygon([(x, y - s), (x + s * .3, y - s * .3), (x + s, y), (x + s * .3, y + s * .3), (x, y + s), (x - s * .3, y + s * .3), (x - s, y), (x - s * .3, y - s * .3)], fill=(255, 255, 255, a))
    return lay

def place_ball(canvas, flag, D, cx, cy, emo="normal", face=0, acc=None, shape="ball", blur=0, dim=0.0, shadow=True, rot=0):
    spr, pad = ball.render_ball(flag, int(D) - int(D) % 2, emo, face, shape, acc)
    if rot: spr = spr.rotate(rot, Image.BICUBIC, expand=True)
    if dim:
        dk = Image.new("RGBA", spr.size, (10, 20, 50, int(255 * dim))); dk.putalpha(ImageChops.multiply(dk.getchannel("A"), spr.getchannel("A")))
        spr = spr.copy(); spr.alpha_composite(dk)
    if blur: spr = spr.filter(ImageFilter.GaussianBlur(blur))
    x = int(cx - spr.width / 2); y = int(cy - (spr.height + pad) / 2)
    if shadow:
        sh = Image.new("RGBA", canvas.size); ImageDraw.Draw(sh).ellipse([cx - D * .38, cy + D * .40, cx + D * .42, cy + D * .56], fill=(0, 0, 0, 110))
        canvas.alpha_composite(sh.filter(ImageFilter.GaussianBlur(max(4, D * .05))))
    canvas.alpha_composite(spr, (x, y))

def text_fx(canvas, text, cx, cy, size, fill=(255, 255, 255), stroke=(15, 25, 70), sw=None, shadow=True, fontp=F_BLACK, grad=None, anchor="mm", tilt=0):
    f = font(fontp, size); sw = sw or max(4, size // 9)
    lay = Image.new("RGBA", canvas.size); d = ImageDraw.Draw(lay)
    if shadow:
        d.text((cx + size * .05, cy + size * .07), text, font=f, anchor=anchor, fill=(0, 0, 0, 170), stroke_width=sw, stroke_fill=(0, 0, 0, 170))
        lay = lay.filter(ImageFilter.GaussianBlur(size * .04)); d = ImageDraw.Draw(lay)
    d.text((cx, cy), text, font=f, anchor=anchor, fill=fill + (255,), stroke_width=sw, stroke_fill=stroke + (255,))
    if grad:   # vertical gradient on the glyph faces
        m = Image.new("L", canvas.size); ImageDraw.Draw(m).text((cx, cy), text, font=f, anchor=anchor, fill=255)
        bb = m.getbbox()
        if bb:
            g = Image.new("RGBA", canvas.size)
            gh = bb[3] - bb[1]
            arr = np.zeros((gh, canvas.size[0], 4), np.uint8)
            t = np.linspace(0, 1, gh)[:, None]
            for k in range(3): arr[..., k] = (grad[0][k] * (1 - t) + grad[1][k] * t).astype(np.uint8)
            arr[..., 3] = 255
            g.paste(Image.fromarray(arr, "RGBA"), (0, bb[1]))
            lay.paste(g, (0, 0), m)
    if tilt: lay = lay.rotate(tilt, Image.BICUBIC, center=(cx, cy))
    canvas.alpha_composite(lay)

# ---------- channel ----------
FRONT = ["gb", "fr", "de", "ca", "it", "br"]                          # strongest allies/neighbours (front, near USA)
MIDDLE = ["mx", "es", "au", "pl", "nl", "se", "no", "ar", "ch", "be"]  # mid
BACK = ["dk", "fi", "at", "pt", "ie", "gr", "cz", "cl", "co", "pe", "ec", "uy", "py", "bo", "ve", "cu", "jm", "bs",
        "pa", "cr", "gt", "hn", "sv", "ni", "do", "ht", "tt", "bb", "is", "nz", "ee", "lv", "lt", "hr", "si", "sk", "hu",
        "ro", "bg", "lu", "mt", "mc", "ad", "li", "sm", "va", "me", "al", "mk", "rs", "ba", "md", "cy", "fj", "pg", "bz"]

def banner(path):
    W, H = 2560, 1440
    bg = map_bg(W, H)
    bg = grade(bg, 0.50, (8, 16, 52), blur=2)
    bg.alpha_composite(rays(W, H, W / 2, 700, 22, 26))
    bg.alpha_composite(radial_glow(W, H, W / 2, 690, 900, (255, 215, 120), 120))
    bg.alpha_composite(sparkles(W, H, 160, 4))
    # back row (weakest): many small blurred balls along the horizon (depth of field)
    rng = np.random.default_rng(11)
    n = len(BACK); xs = np.linspace(140, W - 140, n)
    for i, (f, x) in enumerate(zip(BACK, xs)):
        y = 590 + (i % 2) * 40 + rng.uniform(-10, 10)
        place_ball(bg, f, 104 + rng.uniform(-6, 6), x, y, "normal", 1 if x < W / 2 else -1, blur=2.2, dim=0.35, shadow=False)
    # middle row
    mid_x = [380, 560, 740, 1820, 2000, 2180, 250, 2310, 900, 1660]
    for f, x in zip(MIDDLE, mid_x):
        emo = "happy" if f in ("mx", "br", "au") else "normal"
        place_ball(bg, f, 145, x, 720, emo, 1 if x < W / 2 else -1, blur=0.9, dim=0.15)
    # front row (strongest) flanking the USA, closest = strongest
    front_pos = [(1010, 800, 210), (1550, 800, 210), (815, 830, 185), (1745, 830, 185), (635, 850, 165), (1925, 850, 165)]
    emos = {"gb": "smug", "fr": "smug", "de": "normal", "ca": "happy", "it": "happy", "br": "happy"}
    for f, (x, y, D) in zip(FRONT, front_pos):
        place_ball(bg, f, D, x, y, emos[f], 1 if x < W / 2 else -1)
    # USA hero
    place_ball(bg, "us", 270, W / 2, 770, "closed", 0, acc="sunglasses")
    # title in safe zone (1546x423 centred: y 508..931)
    text_fx(bg, NAME, W / 2, 560, 128, fill=(255, 255, 255), stroke=(12, 22, 70), grad=((255, 255, 255), (255, 214, 70)))
    text_fx(bg, "FUNNY COUNTRYBALL STORIES  •  MADE FOR AMERICA", W / 2, 633, 38, fill=(255, 255, 255), stroke=(12, 22, 70), fontp=F_BOLD, sw=6)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    bg.convert("RGB").save(path, quality=95)
    previews(bg, os.path.dirname(path))
    return path

def previews(bg, outdir):
    """Show how the banner crops on each device (YouTube spec: TV 2560x1440, desktop 2560x423, mobile/safe 1546x423)."""
    W, H = bg.size
    tv = bg.copy()
    desk = bg.crop((0, (H - 423) // 2, W, (H + 423) // 2))
    mob = bg.crop(((W - 1546) // 2, (H - 423) // 2, (W + 1546) // 2, (H + 423) // 2))
    sheet = Image.new("RGB", (2560, 1440 // 2 + 423 + 423 + 120), (25, 25, 30))
    sheet.paste(tv.resize((1280, 720)).convert("RGB"), (640, 0))
    sheet.paste(desk.convert("RGB"), (0, 740))
    sheet.paste(mob.convert("RGB"), (507, 740 + 423 + 40))
    d = ImageDraw.Draw(sheet); f = font(F_BOLD, 36)
    d.text((20, 20), "TV (full)", font=f, fill=(255, 255, 255)); d.text((20, 700), "Desktop", font=f, fill=(255, 255, 255)); d.text((20, 1203), "Mobile / safe area", font=f, fill=(255, 255, 255))
    sheet.save(os.path.join(outdir, "banner_device_preview.jpg"), quality=88)

def logo(path):
    S = 800
    y, x = np.mgrid[0:S, 0:S]
    ang = np.arctan2(y - S / 2, x - S / 2); rad = np.hypot(x - S / 2, y - S / 2)
    stripes = (np.floor((ang + np.pi) / (2 * np.pi) * 26) % 2 == 0)
    rim = np.where(stripes[..., None], np.array([200, 30, 45]), np.array([250, 250, 250])).astype(np.uint8)
    t = np.clip(rad / (S / 2), 0, 1)[..., None]
    navy = (np.array([40, 70, 170]) * (1 - t) + np.array([12, 22, 72]) * t).astype(np.uint8)
    arr = np.where((rad > S * 0.43)[..., None], rim, navy)
    bgc = Image.fromarray(np.dstack([arr, np.full((S, S), 255, np.uint8)]), "RGBA")
    d = ImageDraw.Draw(bgc)
    d.ellipse([S * .07, S * .07, S * .93, S * .93], outline=(12, 22, 72, 255), width=10)
    bgc.alpha_composite(radial_glow(S, S, S / 2, S * .5, S * .42, (255, 220, 140), 120))
    for i in range(13):
        a = -math.pi / 2 + 2 * math.pi * i / 13; cx, cy, r = S / 2 + math.cos(a) * S * .355, S / 2 + math.sin(a) * S * .355, 17
        pts = [(cx + (r if k % 2 == 0 else r * .4) * math.cos(-math.pi / 2 + k * math.pi / 5), cy + (r if k % 2 == 0 else r * .4) * math.sin(-math.pi / 2 + k * math.pi / 5)) for k in range(10)]
        d.polygon(pts, fill=(255, 255, 255, 255))
    place_ball(bgc, "us", 430, S / 2, S * .53, "closed", 0, acc="sunglasses")
    im = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    mask = Image.new("L", (S, S), 0); ImageDraw.Draw(mask).ellipse([0, 0, S, S], fill=255)
    im.paste(bgc, (0, 0), mask)
    im.save(path); bgc.convert("RGB").save(path.replace(".png", "_square.png"))
    return path

def hat_sprite(D, rot=25):
    can = Image.new("RGBA", (D * 2 * ball.SS, D * 2 * ball.SS)); pad = int(D * ball.SS * 0.9)
    ball._accessory(can, "cowboy", D * ball.SS, pad, 0)
    can = can.crop(can.getbbox()).resize((max(1, can.getbbox()[2] - can.getbbox()[0]) // ball.SS, max(1, can.getbbox()[3] - can.getbbox()[1]) // ball.SS), Image.LANCZOS)
    return can.rotate(rot, Image.BICUBIC, expand=True)

# ---------- universal (world) branding — owner instruction #12 ----------
W_FRONT = ["cn", "ru", "in", "gb", "fr", "jp"]            # strongest powers flank the hero (closest = strongest)
W_MID = ["kr", "de", "br", "it", "tr", "ca", "au", "sa", "id", "mx", "es", "eg"]
W_BACK = ["pk", "pl", "nl", "se", "no", "ch", "ar", "za", "ng", "ke", "et", "ma", "dz", "ae", "qa", "th", "vn", "ph",
          "my", "sg", "bd", "kz", "kg", "uz", "mn", "nz", "cl", "co", "pe", "cu", "jm", "gr", "pt", "ie", "fi", "dk",
          "at", "be", "cz", "hu", "ro", "gh", "sn", "tz", "ug", "ao", "cm", "ci", "tn", "jo", "om", "kw", "lk", "np",
          "is", "ee", "hr", "bo", "ec", "uy", "pa", "cr", "fj", "mg"]

def earth_flag(size=1024):
    """Project-made 'Earth' texture from our own world map (for the Earthball mascot)."""
    p = os.path.join(ROOT, "assets/custom_flags/earth.png")
    im = map_bg(size, size, -95, 62, 25, -20, us=(80, 175, 80), ca=(80, 175, 80), mx=(80, 175, 80), ocean=(40, 120, 220))
    arr = np.asarray(im.convert("RGB")).copy()
    land = np.any(np.abs(arr.astype(int) - np.array([40, 120, 220])) > 30, axis=2)
    rng = np.random.default_rng(2)
    noise = np.asarray(Image.fromarray((rng.random((32, 32)) * 255).astype(np.uint8)).resize(land.shape[::-1], Image.BICUBIC), np.float32)[..., None] / 255
    green, desert = np.array([70, 165, 75]), np.array([170, 160, 90])
    landc = green * (1 - noise * 0.6) + desert * noise * 0.6
    out = np.where(land[..., None], landc, np.array([40, 120, 220])).astype(np.uint8)
    Image.fromarray(out).filter(ImageFilter.SMOOTH_MORE).save(p)
    ball.flag_image.cache_clear(); ball.render_ball.cache_clear()
    return "earth"

def banner_world(path, name=None):
    name = name or NAME
    W, H = 2560, 1440
    bg = map_bg(W, H, -175, 80, 185, -58)
    bg = grade(bg, 0.52, (8, 14, 48), blur=2)
    bg.alpha_composite(rays(W, H, W / 2, 700, 24, 24))
    bg.alpha_composite(radial_glow(W, H, W / 2, 700, 950, (255, 215, 130), 120))
    bg.alpha_composite(sparkles(W, H, 180, 7))
    rng = np.random.default_rng(5)
    n = len(W_BACK); xs = np.linspace(120, W - 120, n)
    for i, (f, x) in enumerate(zip(W_BACK, xs)):
        place_ball(bg, f, 98 + rng.uniform(-6, 6), x, 588 + (i % 2) * 38 + rng.uniform(-8, 8), "normal", 1 if x < W / 2 else -1, blur=2.2, dim=0.35, shadow=False)
    mid_x = [300, 450, 600, 750, 900, 1050, 1510, 1660, 1810, 1960, 2110, 2260]
    order = sorted(range(len(W_MID)), key=lambda k: abs(mid_x[k] - W / 2))
    for k, f in zip(sorted(range(12), key=lambda k: abs(mid_x[k] - W / 2)), W_MID):
        x = mid_x[k]; place_ball(bg, f, 140, x, 718, "happy" if f in ("br", "mx", "au", "id") else "normal", 1 if x < W / 2 else -1, blur=0.9, dim=0.15)
    front_pos = [(1010, 800, 205), (1550, 800, 205), (820, 822, 180), (1740, 822, 180), (645, 835, 158), (1915, 835, 158)]
    emos = {"cn": "smug", "ru": "smug", "in": "happy", "gb": "smug", "fr": "normal", "jp": "happy"}
    for f, (x, y, D) in zip(W_FRONT, front_pos):
        place_ball(bg, f, D, x, y, emos[f], 1 if x < W / 2 else -1)
    place_ball(bg, "us", 262, W / 2, 772, "closed", 0, acc="sunglasses")
    text_fx(bg, name, W / 2, 560, 128, fill=(255, 255, 255), stroke=(12, 22, 70), grad=((255, 255, 255), (255, 214, 70)))
    text_fx(bg, "FUNNY COUNTRYBALL STORIES  •  MAPS  •  HISTORY", W / 2, 633, 38, fill=(255, 255, 255), stroke=(12, 22, 70), fontp=F_BOLD, sw=6)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    bg.convert("RGB").save(path, quality=95); previews(bg, os.path.dirname(path))
    return path

def logo_world(path):
    S = 800
    earth = earth_flag()
    y, x = np.mgrid[0:S, 0:S]; rad = np.hypot(x - S / 2, y - S / 2)
    t = np.clip(rad / (S / 2), 0, 1)[..., None]
    arr = (np.array([255, 200, 70]) * (1 - t) ** 1.5 + np.array([20, 30, 90]) * (1 - (1 - t) ** 1.5)).astype(np.uint8)
    bgc = Image.fromarray(np.dstack([arr, np.full((S, S), 255, np.uint8)]), "RGBA")
    bgc.alpha_composite(rays(S, S, S / 2, S / 2, 18, 45))
    ring = ["us", "cn", "br", "in", "gb", "ng", "jp", "de", "ru", "fr", "au", "kg"]
    for i, f in enumerate(ring):
        a = -math.pi / 2 + 2 * math.pi * i / len(ring)
        place_ball(bgc, f, 132, S / 2 + math.cos(a) * S * .355, S / 2 + math.sin(a) * S * .355, "happy" if i % 3 == 0 else "normal", 0, shadow=False)
    place_ball(bgc, earth, 400, S / 2, S * .52, "happy", 0)
    im = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    mask = Image.new("L", (S, S), 0); ImageDraw.Draw(mask).ellipse([0, 0, S, S], fill=255)
    im.paste(bgc, (0, 0), mask); im.save(path); bgc.convert("RGB").save(path.replace(".png", "_square.png"))
    return path

# ---------- episode thumbnails ----------
def ep02(outdir):
    os.makedirs(outdir, exist_ok=True)
    extra = {"us-tx": (200, 60, 40), "us-ak": (110, 170, 220), "us-ri": (250, 210, 60)}
    # 1280x720
    W, H = 1280, 720
    bg = map_bg(W, H, -168, 70, -60, 20, extra=extra)
    bg = grade(bg, 0.25, (10, 20, 60))
    bg.alpha_composite(radial_glow(W, H, 930, 300, 520, (255, 230, 150), 110))
    place_ball(bg, "alaska", 470, 990, 330, "smug", -1)                       # giant looming
    place_ball(bg, "texas", 300, 470, 440, "shock", 1, rot=6)                   # humbled
    place_ball(bg, "rhode_island", 120, 760, 600, "smug", -1, acc="crown")       # tiny winner
    bg.alpha_composite(hat_sprite(300, 28), (230, 210))
    text_fx(bg, "TEXAS GOT", 330, 95, 92, fill=(255, 255, 255), stroke=(0, 0, 0), tilt=3)
    text_fx(bg, "HUMBLED", 330, 190, 112, fill=(255, 222, 40), stroke=(0, 0, 0), tilt=3)
    bg.convert("RGB").save(os.path.join(outdir, "thumbnail_1280x720.png"))
    # 1080x1920 Shorts cover
    W, H = 1080, 1920
    bg = map_bg(W, H, -165, 72, -62, 16, extra=extra)
    bg = grade(bg, 0.22, (10, 20, 60))
    bg.alpha_composite(radial_glow(W, H, 700, 640, 700, (255, 230, 150), 110))
    place_ball(bg, "alaska", 620, 700, 700, "smug", -1)
    place_ball(bg, "texas", 420, 330, 1130, "shock", 1, rot=6)
    place_ball(bg, "rhode_island", 170, 760, 1360, "smug", -1, acc="crown")
    bg.alpha_composite(hat_sprite(420, 28), (90, 790))
    text_fx(bg, "TEXAS GOT", W / 2, 210, 130, fill=(255, 255, 255), stroke=(0, 0, 0), tilt=2)
    text_fx(bg, "HUMBLED", W / 2, 345, 160, fill=(255, 222, 40), stroke=(0, 0, 0), tilt=2)
    bg.convert("RGB").save(os.path.join(outdir, "shorts_cover_1080x1920.png"))

def ep03(outdir):
    from .render import _emoji
    os.makedirs(outdir, exist_ok=True)
    east = ["us-me","us-nh","us-vt","us-ma","us-ri","us-ct","us-ny","us-nj","us-pa","us-de","us-md","us-va","us-dc","us-wv","us-nc"]
    mid = ["us-il","us-wi","us-mi","us-in","us-oh","us-ia","us-mn","us-mo","us-ks","us-ne","us-sd","us-nd"]
    extra = {**{k: (245, 130, 32) for k in east}, **{k: (65, 182, 230) for k in mid}}
    for (W, H, lon0, lat0, lon1, lat1, big, tit, pos) in [
        (1280, 720, -106, 52, -62, 26, 1.0, (330, 95, 190), "h"),
        (1080, 1920, -100, 56, -66, 22, 1.4, (540, 210, 345), "v")]:
        bg = map_bg(W, H, lon0, lat0, lon1, lat1, extra=extra)
        bg = grade(bg, 0.2, (10, 20, 60))
        if pos == "h":
            bg.alpha_composite(radial_glow(W, H, 640, 430, 520, (255, 220, 140), 120))
            place_ball(bg, "chicago", 330, 330, 460, "angry", 1)
            place_ball(bg, "nyc", 330, 950, 460, "angry", -1)
            bg.alpha_composite(_emoji("🥧", 190).rotate(10, Image.BICUBIC, expand=True), (455, 330))
            bg.alpha_composite(_emoji("🍕", 190).rotate(-12, Image.BICUBIC, expand=True), (640, 320))
            place_ball(bg, "ca", 150, 640, 230, "happy", 0)
            bg.alpha_composite(_emoji("🍍", 110), (700, 150))
            text_fx(bg, "PIZZA WAR", 640, 650, 120, fill=(255, 222, 40), stroke=(0, 0, 0))
            name = "thumbnail_1280x720.png"
        else:
            bg.alpha_composite(radial_glow(W, H, 540, 980, 700, (255, 220, 140), 120))
            place_ball(bg, "chicago", 400, 290, 1050, "angry", 1)
            place_ball(bg, "nyc", 400, 790, 1050, "angry", -1)
            bg.alpha_composite(_emoji("🥧", 230).rotate(10, Image.BICUBIC, expand=True), (300, 1300))
            bg.alpha_composite(_emoji("🍕", 230).rotate(-12, Image.BICUBIC, expand=True), (560, 1290))
            place_ball(bg, "ca", 200, 540, 640, "happy", 0)
            bg.alpha_composite(_emoji("🍍", 140), (600, 520))
            text_fx(bg, "THE GREAT", 540, 210, 130, fill=(255, 255, 255), stroke=(0, 0, 0))
            text_fx(bg, "PIZZA WAR", 540, 350, 160, fill=(255, 222, 40), stroke=(0, 0, 0))
            name = "shorts_cover_1080x1920.png"
        bg.convert("RGB").save(os.path.join(outdir, name))

def ep04(outdir):
    from .render import _emoji
    os.makedirs(outdir, exist_ok=True)
    extra = {"us-fl": (250, 160, 70), "us-ak": (230, 240, 255)}
    for (W, H, box, name) in [(1280, 720, (-165, 70, -60, 18), "thumbnail_1280x720.png"),
                              (1080, 1920, (-160, 72, -66, 16), "shorts_cover_1080x1920.png")]:
        bg = map_bg(W, H, *box, extra=extra)
        bg = grade(bg, 0.18, (10, 20, 60))
        v = H > W
        k = 1.35 if v else 1.0
        bg.alpha_composite(radial_glow(W, H, W * 0.5, H * 0.55, 600 * k, (255, 230, 160), 110))
        bg.alpha_composite(sparkles(W, int(H * 0.6), 120, 3))
        place_ball(bg, "alaska", 330 * k, W * (0.74 if not v else 0.68), H * (0.42 if not v else 0.40), "smug", -1)
        bg.alpha_composite(_emoji("⛄", int(170 * k)), (int(W * (0.80 if not v else 0.72)), int(H * (0.50 if not v else 0.46))))
        place_ball(bg, "florida", 300 * k, W * (0.30 if not v else 0.32), H * (0.60 if not v else 0.64), "crying", 1, acc="sunglasses")
        bg.alpha_composite(_emoji("💧", int(90 * k)), (int(W * (0.44 if not v else 0.50)), int(H * (0.78 if not v else 0.76))))
        if not v:
            text_fx(bg, "FLORIDA HAS NEVER", 640, 80, 70, fill=(255, 255, 255), stroke=(0, 0, 0))
            text_fx(bg, "SEEN SNOW", 360, 170, 110, fill=(120, 210, 255), stroke=(0, 0, 0), tilt=3)
        else:
            text_fx(bg, "FLORIDA HAS", 540, 200, 120, fill=(255, 255, 255), stroke=(0, 0, 0))
            text_fx(bg, "NEVER SEEN", 540, 330, 120, fill=(255, 255, 255), stroke=(0, 0, 0))
            text_fx(bg, "SNOW", 540, 480, 170, fill=(120, 210, 255), stroke=(0, 0, 0), tilt=2)
        bg.convert("RGB").save(os.path.join(outdir, name))

if __name__ == "__main__":
    what = sys.argv[1] if len(sys.argv) > 1 else "channel"
    if what == "world":
        banner_world(os.path.join(ROOT, "channel/banner_2560x1440.png")); logo_world(os.path.join(ROOT, "channel/logo_800x800.png"))
    elif what == "channel":
        banner(os.path.join(ROOT, "channel/banner_2560x1440.png")); logo(os.path.join(ROOT, "channel/logo_800x800.png"))
    elif what == "ep04":
        ep04(os.path.join(ROOT, "episodes/ep04_snow_day/publish"))
    elif what == "ep03":
        ep03(os.path.join(ROOT, "episodes/ep03_pizza_war/publish"))
    elif what == "ep02":
        ep02(os.path.join(ROOT, "episodes/ep02_biggest_state/publish"))
    print("done")
