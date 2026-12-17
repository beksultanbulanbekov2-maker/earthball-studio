"""Countryball sprite rendering: flag-in-a-circle, thick black outline, white outlined eyes with emotions.

Style rules taken from the reference videos:
  * flag fills the whole circle, thick black outline (~3.5% of diameter)
  * NO mouth, NO pupils by default - emotion is carried only by the eye SHAPE
  * eyes are white with a thick black outline, placed slightly toward the facing side
"""
import io, os, math
from functools import lru_cache
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageChops
try:
    import cairosvg          # needs the Cairo C library; on Windows we fall back to pre-rendered PNGs
except Exception:
    cairosvg = None

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FLAGS_SQ = os.path.join(ROOT, "assets/flag-icons-7.6.0/package/flags/1x1")
FLAGS_43 = os.path.join(ROOT, "assets/flag-icons-7.6.0/package/flags/4x3")
CUSTOM = os.path.join(ROOT, "assets/custom_flags")   # drop <key>.png here for states / fictional nations
SS = 2  # supersampling
LIT = False  # reference look (2026-12-01 frame study): lit outline, crescent shadow bands, bottom falloff, top glow, rim light

EMOTIONS = ["normal", "angry", "sad", "happy", "surprised", "smug", "closed", "scared", "crying", "shock", "dead", "love"]

@lru_cache(maxsize=256)
def flag_image(key, w, h, square=True):
    custom = os.path.join(CUSTOM, f"{key}.png")
    if os.path.exists(custom):
        im = Image.open(custom).convert("RGBA")
        # cover-fit
        s = max(w / im.width, h / im.height)
        im = im.resize((max(1, int(im.width * s)), max(1, int(im.height * s))), Image.LANCZOS)
        l, t = (im.width - w) // 2, (im.height - h) // 2
        return im.crop((l, t, l + w, t + h))
    path = os.path.join(FLAGS_SQ if square else FLAGS_43, f"{key}.svg")
    if not os.path.exists(path):
        im = Image.new("RGBA", (w, h), (200, 200, 200, 255))
        return im
    if cairosvg is None:
        pre = os.path.join(ROOT, "assets/flag_png", "1x1" if square else "4x3", f"{key}.png")
        return Image.open(pre).convert("RGBA").resize((w, h), Image.LANCZOS)
    png = cairosvg.svg2png(url=path, output_width=w, output_height=h)
    return Image.open(io.BytesIO(png)).convert("RGBA")

def _dilate(mask, px):
    """fast dilation (blur + threshold) - O(N) instead of MaxFilter's O(N*k^2); keeps big close-up sprites fast."""
    if px <= 0: return mask
    return mask.filter(ImageFilter.GaussianBlur(px * 0.55)).point(lambda v: 255 if v > 18 else 0)

def _outline(mask, px):
    """mask (L) -> outline ring of thickness px around it."""
    big = _dilate(mask, px)
    return big

def _eye_mask(size, emo, side):
    """One eye drawn in a size x size box. side=-1 left eye, +1 right eye (screen)."""
    m = Image.new("L", (size, size), 0)
    d = ImageDraw.Draw(m)
    w, h = size * 0.62, size * 0.80
    cx, cy = size / 2, size / 2
    box = [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2]
    if emo in ("normal", "scared", "crying", "love", "shock"):
        d.ellipse(box, fill=255)
    elif emo == "surprised":
        d.ellipse([cx - w * .6, cy - h * .6, cx + w * .6, cy + h * .6], fill=255)
    elif emo in ("angry", "sad"):
        d.ellipse(box, fill=255)
        # slanted cut: angry = inner corner low; sad = outer corner low
        inner_low = (emo == "angry")
        hi, lo = cy - h * 0.55, cy - h * 0.02
        # inner side is toward the face centre: for left eye inner = right edge
        yl = lo if (inner_low == (side > 0)) else hi
        yr = hi if (inner_low == (side > 0)) else lo
        d.polygon([(0, 0), (size, 0), (size, yr), (0, yl)], fill=0)
    elif emo == "smug":
        d.ellipse(box, fill=255)
        d.rectangle([0, 0, size, cy - h * 0.05], fill=0)
    elif emo == "happy":
        # upside-down U arc  ^ ^
        d.arc([cx - w / 2, cy - h * .25, cx + w / 2, cy + h * .55], 190, 350, fill=255, width=int(size * .16))
    elif emo == "closed":
        d.rounded_rectangle([cx - w / 2, cy - size * .05, cx + w / 2, cy + size * .05], radius=size * .05, fill=255)
    elif emo == "dead":
        lw = int(size * .12)
        d.line([cx - w / 2, cy - w / 2, cx + w / 2, cy + w / 2], fill=255, width=lw)
        d.line([cx - w / 2, cy + w / 2, cx + w / 2, cy - w / 2], fill=255, width=lw)
    return m

PUPIL = (18, 28, 70, 255); SHADE = (205, 222, 245, 255)
EYE_STYLE = "classic"     # owner #23: classic white round eyes on every video ("signature" kept but unused)

def _draw_eye(canvas, cx, cy, size, emo, side, look=(0, 0)):
    if EYE_STYLE == "classic":
        return _draw_eye_classic(canvas, cx, cy, size, emo, side, look)
    return _draw_eye_signature(canvas, cx, cy, size, emo, side, look)

def _draw_eye_classic(canvas, cx, cy, size, emo, side, look=(0, 0)):
    """Classic countryball eye: pure white, thick black outline, never any pupils or dots (owner #24)."""
    m = _eye_mask(size, emo, side)
    ol = max(2, int(size * 0.10))
    outer = _dilate(m, ol)
    x0, y0 = int(cx - size / 2), int(cy - size / 2)
    canvas.paste(Image.new("RGBA", (size, size), (0, 0, 0, 255)), (x0, y0), outer)
    if emo == "dead":
        return
    canvas.paste(Image.new("RGBA", (size, size), (255, 255, 255, 255)), (x0, y0), m)
    d = ImageDraw.Draw(canvas)      # owner #24: pure white eyes, NO black dots for any emotion
    if emo == "love":
        _heart(d, cx, cy + size * .02, size * .42, (230, 30, 60, 255))
    if emo == "crying":
        tx, ty = cx + side * size * .05, cy + size * .45
        d.ellipse([tx - size * .12, ty, tx + size * .12, ty + size * .30], fill=(90, 170, 255, 255), outline=(0, 0, 0, 255), width=max(1, int(size * .04)))

def _draw_eye_signature(canvas, cx, cy, size, emo, side, look=(0, 0)):
    """EARTHBALL signature eye (owner #22): white eye + black outline (keeps the countryball read) PLUS
    a navy pupil that looks at the other character, two shine highlights, a soft lower shade and an eyelid line."""
    m = _eye_mask(size, emo, side)
    ol = max(2, int(size * 0.09))
    outer = _dilate(m, ol)
    x0, y0 = int(cx - size / 2), int(cy - size / 2)
    canvas.paste(Image.new("RGBA", (size, size), (0, 0, 0, 255)), (x0, y0), outer)
    if emo == "dead":
        return
    eye = Image.new("RGBA", (size, size), (255, 255, 255, 255))
    ed = ImageDraw.Draw(eye)
    # soft lower shade (volume)
    ed.ellipse([size * .12, size * .55, size * .88, size * 1.05], fill=SHADE)
    pupil_ok = emo not in ("happy", "closed", "love")
    if pupil_ok:
        r = size * (0.09 if emo in ("shock", "scared") else 0.15 if emo == "surprised" else 0.13)
        px = size / 2 + look[0] * size * 0.17
        py = size / 2 + size * 0.05 + look[1] * size * 0.12
        if emo == "angry": py += size * 0.08
        if emo in ("sad", "crying"): py += size * 0.10
        ed.ellipse([px - r, py - r, px + r, py + r], fill=PUPIL)
        hs = r * 0.55
        ed.ellipse([px + r * .15, py - r * .85, px + r * .15 + hs, py - r * .85 + hs], fill=(255, 255, 255, 255))   # main shine
        ed.ellipse([px - r * .75, py + r * .25, px - r * .75 + hs * .45, py + r * .25 + hs * .45], fill=(255, 255, 255, 230))
    canvas.paste(eye, (x0, y0), m)
    d = ImageDraw.Draw(canvas)
    # eyelid line for half-lidded moods (smug / sad / angry already cut by the mask)
    if emo in ("smug",):
        d.line([x0 + size * .14, y0 + size * .47, x0 + size * .86, y0 + size * .47], fill=(0, 0, 0, 255), width=max(2, int(size * .07)))
    if emo == "love":
        _heart(d, cx, cy + size * .02, size * .42, (230, 30, 60, 255))
    if emo == "crying":
        tx, ty = cx + side * size * .05, cy + size * .45
        d.ellipse([tx - size * .12, ty, tx + size * .12, ty + size * .30], fill=(90, 170, 255, 255), outline=(0, 0, 0, 255), width=max(1, int(size * .04)))

def _heart(d, cx, cy, s, col):
    r = s * .28
    d.ellipse([cx - s / 2, cy - s * .35, cx - s / 2 + 2 * r, cy - s * .35 + 2 * r], fill=col)
    d.ellipse([cx + s / 2 - 2 * r, cy - s * .35, cx + s / 2, cy - s * .35 + 2 * r], fill=col)
    d.polygon([(cx - s / 2 + 1, cy - s * .08), (cx + s / 2 - 1, cy - s * .08), (cx, cy + s * .45)], fill=col)

def _shade(size):
    """subtle 3D shading like the reference (light top-left, darker bottom-right)."""
    y, x = np.mgrid[0:size, 0:size] / size
    hl = np.clip(1 - np.hypot(x - .32, y - .28) / .55, 0, 1) ** 2 * 60
    dk = np.clip(np.hypot(x - .5, y - .5) / .5 - .55, 0, 1) * 140
    a = np.zeros((size, size, 4), np.uint8)
    light = Image.fromarray(np.dstack([np.full((size, size), 255, np.uint8)] * 3 + [hl.astype(np.uint8)]))
    dark = Image.fromarray(np.dstack([np.zeros((size, size), np.uint8)] * 3 + [dk.astype(np.uint8)]))
    return light, dark

def _sphere_wrap(img, D, turn):
    """wrap the flag onto a sphere: stripes bend at the edges and the whole flag slides when the ball turns (frame study G2/G4)."""
    import cv2
    a = np.asarray(img.convert("RGBA"))
    y, x = np.mgrid[0:D, 0:D].astype(np.float32)
    nx = (x - D / 2) / (D / 2); ny = (y - D / 2) / (D / 2)
    rr = np.clip(nx * nx + ny * ny, 0, 0.9999)
    z = np.sqrt(1 - rr)
    lon = np.arctan2(nx, z) - turn * 0.55
    lat = np.arcsin(np.clip(ny, -1, 1))
    u = (0.5 + lon / (np.pi * 0.92)) * D
    v = (0.5 + lat / (np.pi * 0.92)) * D
    out = cv2.remap(a, u.astype(np.float32), v.astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    return Image.fromarray(out)

def _lit_shade(sprite, body, outer, D, ol):
    """frame-study shading (agents G1/G2/G3, 2026-12-01), key light upper-right, all SOFT (no cel edge):
    - flat core
    - inner darkening on the shadow side + bottom, ~25 % of D wide, down to x0.58
    - rim light on the lit edge, ~8 % of D wide, +25 % (slightly grey)
    - soft top glow
    - outline: dark warm umber (40,28,12), lifted to ~110 on the lit side, never pure flat black"""
    a = np.asarray(sprite, np.float32)
    bm = np.asarray(body, np.float32) / 255.0
    y, x = np.mgrid[0:D, 0:D].astype(np.float32) / D
    R = 0.5 - ol / D
    r = np.hypot(x - 0.5, y - 0.5)
    ang_lit = np.clip(((x - 0.5) * 0.75 - (y - 0.5)) / (r + 1e-4), -1, 1)       # +1 = toward the light (upper-right)
    depth = np.clip((R - r) / 0.25, 0, 1)                                       # 0 at the edge -> 1 at 25 % inside
    shadow_side = np.clip(-ang_lit * 0.8 + 0.35, 0, 1)                          # shadow side and bottom
    mul = 1.0 - 0.42 * (1 - depth) ** 1.6 * shadow_side
    mul *= 1.0 - 0.18 * np.clip((y - 0.7) / 0.28, 0, 1)                          # extra floor falloff
    rgb = a[..., :3] * mul[..., None]
    rimw = np.clip((r - (R - 0.08)) / 0.08, 0, 1) * np.clip(ang_lit, 0, 1) ** 1.5
    rgb = rgb + (215 - rgb) * (0.32 * rimw)[..., None]
    glow = np.clip(1 - np.hypot(x - 0.6, y - 0.22) / 0.36, 0, 1) ** 2 * 0.22
    rgb = rgb + (255 - rgb) * glow[..., None]
    a[..., :3] = np.where(bm[..., None] > 0.5, rgb, a[..., :3])
    om = (np.asarray(outer, np.float32) / 255.0 > 0.5) & (bm < 0.5)
    litk = np.clip(ang_lit, 0, 1) ** 1.4
    for c, base in zip(range(3), (40, 28, 12)):
        a[..., c] = np.where(om, base + (62 - base) * litk, a[..., c])
    sprite.paste(Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)), (0, 0))

MOUTH_INNER = (95, 18, 30, 255); TONGUE = (225, 95, 105, 255); TEETH = (255, 255, 255, 255); K = (0, 0, 0, 255)

def _mouth(img, cx, cy, D, m, emotion):
    """Mouth shapes (visemes) for lip-sync + emotion rest shapes. Owner-approved design addition (#20)."""
    d = ImageDraw.Draw(img); ol = max(3, int(D * 0.03)); D = D * 1.4    # bigger, readable on phones
    def oval(w, h, teeth=False, tongue=False):
        box = [cx - w * D / 2, cy - h * D / 2, cx + w * D / 2, cy + h * D / 2]
        d.ellipse(box, fill=MOUTH_INNER)
        if tongue or teeth:              # tongue/teeth are clipped to the mouth opening (no white corners outside it)
            clip = Image.new("L", img.size, 0); ImageDraw.Draw(clip).ellipse(box, fill=255)
            lay = Image.new("RGBA", img.size, (0, 0, 0, 0)); ld = ImageDraw.Draw(lay)
            if tongue: ld.ellipse([cx - w * D * .32, cy, cx + w * D * .32, cy + h * D * .55], fill=TONGUE)
            if teeth: ld.rectangle([cx - w * D * .5, cy - h * D / 2 - 2, cx + w * D * .5, cy - h * D * .04], fill=TEETH)
            lay.putalpha(ImageChops.multiply(lay.getchannel("A"), clip)); img.alpha_composite(lay)
        d.ellipse(box, outline=K, width=ol)
    if m == "A": oval(0.24, 0.17, teeth=True, tongue=True)
    elif m == "E": oval(0.28, 0.085, teeth=True)
    elif m == "O": oval(0.13, 0.15, tongue=True)
    elif m == "U": oval(0.09, 0.10)
    elif m == "L": oval(0.20, 0.12, teeth=True, tongue=True)
    elif m in ("TS", "FV"): oval(0.21, 0.07, teeth=True)
    elif m == "MBP": d.line([cx - D * .10, cy, cx + D * .10, cy], fill=K, width=int(ol * 1.6))
    elif m == "smile": d.arc([cx - D * .13, cy - D * .10, cx + D * .13, cy + D * .06], 20, 160, fill=K, width=int(ol * 1.4))
    elif m == "grin": oval(0.24, 0.11, teeth=True)
    elif m == "frown": d.arc([cx - D * .11, cy, cx + D * .11, cy + D * .13], 200, 340, fill=K, width=int(ol * 1.4))
    elif m == "line": d.line([cx - D * .07, cy, cx + D * .07, cy], fill=K, width=int(ol * 1.3))
    elif m == "smirk": d.arc([cx - D * .04, cy - D * .07, cx + D * .14, cy + D * .03], 20, 140, fill=K, width=int(ol * 1.3))
    elif m == "o": oval(0.08, 0.09)
    elif m == "grit":
        box = [cx - .11 * D, cy - .035 * D, cx + .11 * D, cy + .035 * D]      # clenched teeth, clipped to the mouth
        d.ellipse(box, fill=TEETH); d.line([cx - .1 * D, cy, cx + .1 * D, cy], fill=K, width=max(2, ol // 2))
        for k in (-1, 0, 1): d.line([cx + k * .045 * D, cy - .03 * D, cx + k * .045 * D, cy + .03 * D], fill=K, width=max(2, ol // 2))
        d.ellipse(box, outline=K, width=ol)

@lru_cache(maxsize=4096)
def render_ball(flag, diameter, emotion="normal", facing=1, shape="ball", accessory=None, look=(0, 0), mouth=None):
    """Return RGBA sprite (diameter x diameter, extra headroom for hats). facing: -1 left, 1 right, 0 front."""
    D = diameter * SS
    pad = int(D * 0.35)                 # headroom for accessories
    W, H = D, D + pad
    can = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ol = max(3, int(D * 0.035))
    body = Image.new("L", (D, D), 0)
    bd = ImageDraw.Draw(body)
    if shape == "rect":                 # e.g. "flag-rectangle" characters
        fh = int(D * .68)
        bd.rectangle([ol, (D - fh) // 2, D - ol, (D + fh) // 2], fill=255)
        fl = flag_image(flag, D, D, square=False)
        fl = flag_image(flag, D - 2 * ol, fh, square=False)
        flag_full = Image.new("RGBA", (D, D)); flag_full.paste(fl, (ol, (D - fh) // 2))
    else:
        bd.ellipse([ol, ol, D - ol, D - ol], fill=255)
        flag_full = flag_image(flag, D, D, square=True)
        if LIT: flag_full = _sphere_wrap(flag_full, D, float(facing))
    outer = _dilate(body, ol)
    sprite = Image.new("RGBA", (D, D), (0, 0, 0, 0))
    sprite.paste(Image.new("RGBA", (D, D), (0, 0, 0, 255)), (0, 0), outer)
    sprite.paste(flag_full, (0, 0), body)
    if shape == "ball" and LIT:
        _lit_shade(sprite, body, outer, D, ol)
    elif shape == "ball":
        light, dark = _shade(D)
        tmp = Image.new("RGBA", (D, D), (0, 0, 0, 0))
        tmp.alpha_composite(light); tmp.alpha_composite(dark)
        tmp.putalpha(ImageChops.multiply(tmp.getchannel("A"), body))
        sprite.alpha_composite(tmp)
    # eyes
    es = int(D * 0.34)
    off = facing * D * 0.08
    ey = D * 0.44
    for side in (-1, 1):
        if accessory == "sunglasses": break          # shades cover the eyes completely (no eye edges peeking out)
        if LIT and shape == "ball":                  # pseudo-3D: the face lives on the sphere (slides + far eye narrows)
            lon = float(facing) * 0.42 + side * 0.36
            ex = D / 2 + math.sin(lon) * D * 0.47
            _draw_eye(sprite, ex, ey, max(4, int(es * (0.62 + 0.38 * math.cos(lon)))), emotion, side, look)
        else:
            ex = D / 2 + off + side * D * 0.17
            _draw_eye(sprite, ex, ey, es, emotion, side, look)
    if mouth:
        mx = D / 2 + (math.sin(float(facing) * 0.42) * D * 0.45 if (LIT and shape == "ball") else off * 0.9)
        _mouth(sprite, mx, D * 0.735, D, mouth, emotion)
    can.paste(sprite, (0, pad), sprite)
    if accessory:
        _accessory(can, accessory, D, pad, facing)
    return can.resize((W // SS, H // SS), Image.LANCZOS), pad // SS

def _accessory(can, kind, D, pad, facing):
    d = ImageDraw.Draw(can)
    k = (0, 0, 0, 255); ol = max(3, int(D * .03))
    cx = D / 2
    if kind == "tophat":
        d.rectangle([cx - D * .2, pad - D * .28, cx + D * .2, pad + D * .06], fill=(25, 25, 25, 255), outline=k, width=ol)
        d.rectangle([cx - D * .2, pad - D * .04, cx + D * .2, pad + D * .02], fill=(200, 20, 30, 255))
        d.rounded_rectangle([cx - D * .34, pad + D * .02, cx + D * .34, pad + D * .1], radius=D * .03, fill=(25, 25, 25, 255), outline=k, width=ol)
    elif kind == "crown":
        y0, y1 = pad - D * .12, pad + D * .1
        pts = [(cx - D * .22, y1), (cx - D * .22, y0), (cx - D * .11, y0 + D * .1), (cx, y0 - D * .04), (cx + D * .11, y0 + D * .1), (cx + D * .22, y0), (cx + D * .22, y1)]
        d.polygon(pts, fill=(255, 205, 40, 255), outline=k, width=ol)
    elif kind == "cowboy":
        br = (150, 95, 45, 255)
        d.ellipse([cx - D * .42, pad - D * .02, cx + D * .42, pad + D * .14], fill=br, outline=k, width=ol)
        d.rounded_rectangle([cx - D * .2, pad - D * .22, cx + D * .2, pad + D * .07], radius=D * .08, fill=br, outline=k, width=ol)
        d.rectangle([cx - D * .2, pad - D * .02, cx + D * .2, pad + D * .03], fill=(60, 30, 10, 255))
    elif kind == "sunglasses":       # cool shades: lenses bigger than the eyes, ink rim, bridge, glossy shine
        y = pad + D * .44; off = facing * D * .08
        d.line([cx + off - D * .06, y - D * .07, cx + off + D * .06, y - D * .07], fill=k, width=int(ol * 1.6))
        for s in (-1, 1):
            ex = cx + off + s * D * .185
            box = [ex - D * .175, y - D * .14, ex + D * .175, y + D * .15]
            d.rounded_rectangle(box, radius=int(D * .07), fill=(14, 16, 22, 255), outline=k, width=ol)
            if box[1] + D * .07 > box[1] + ol and box[2] - ol > box[0] + ol:   # tiny balls (pop-in frames): skip the shine band
                d.rounded_rectangle([box[0] + ol, box[1] + ol, box[2] - ol, box[1] + D * .07], radius=max(0, int(D * .05)), fill=(48, 54, 70, 255))
            d.line([ex - D * .09, y + D * .07, ex + D * .02, y - D * .08], fill=(235, 240, 255, 255), width=max(2, int(D * .028)))
            d.line([ex + D * .03, y + D * .09, ex + D * .1, y - D * .01], fill=(200, 210, 235, 255), width=max(2, int(D * .016)))

def mark_image(kind, size):
    """Little reaction marks drawn above a ball: '!' '?' 'anger' 'sweat' '...'"""
    S = size * SS
    im = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    from PIL import ImageFont
    font = ImageFont.truetype("/usr/share/fonts/opentype/inter/Inter-Black.otf", int(S * .9))
    if kind == "zzz":
        f2 = ImageFont.truetype("/usr/share/fonts/opentype/inter/Inter-Black.otf", int(S * .42))
        for k, (dx, dy, sc) in enumerate(((.25, .75, .6), (.5, .48, .8), (.78, .2, 1.0))):
            fk = ImageFont.truetype("/usr/share/fonts/opentype/inter/Inter-Black.otf", int(S * .42 * sc))
            d.text((S * dx, S * dy), "Z", font=fk, anchor="mm", fill=(255, 255, 255, 255), stroke_width=int(S * .04), stroke_fill=(30, 40, 90, 255))
    elif kind in ("!", "?", "...", "!!", "?!"):
        d.text((S / 2, S / 2), kind, font=font, anchor="mm", fill=(255, 230, 0, 255) if "!" in kind else (255, 255, 255, 255),
               stroke_width=int(S * .07), stroke_fill=(0, 0, 0, 255))
    elif kind == "anger":
        c = (230, 30, 30, 255); w = int(S * .12)
        for a in range(4):
            ang = a * math.pi / 2 + math.pi / 4
            x, y = S / 2 + math.cos(ang) * S * .22, S / 2 + math.sin(ang) * S * .22
            d.arc([x - S * .2, y - S * .2, x + S * .2, y + S * .2], math.degrees(ang) + 100, math.degrees(ang) + 260, fill=c, width=w)
    elif kind == "sweat":
        d.ellipse([S * .3, S * .35, S * .7, S * .9], fill=(120, 190, 255, 255), outline=(0, 0, 0, 255), width=int(S * .05))
        d.polygon([(S * .5, S * .08), (S * .33, S * .5), (S * .67, S * .5)], fill=(120, 190, 255, 255))
    elif kind == "heart":
        _heart(d, S / 2, S / 2, S * .8, (235, 30, 70, 255))
    return im.resize((size, size), Image.LANCZOS)


# =====================================================================================================================
# FACE v3 (owner 2026-12-07: "көзү, оозу, кашы бир орунда турбасын, ары-бери кыймылдап, ар бир эмоцияны жеткирсин, плавно")
# Continuous, parametric face: every frame the eyes / brows / mouth are drawn from smooth numbers (not 12 fixed presets),
# so emotions blend into each other, eyes blink and dart, brows lift on stressed words and the mouth flows between visemes.
# Used only when the episode spec has "engine": "v3"; older episodes render exactly as before.
# =====================================================================================================================
# open: eye height x | wide: eye size x | cut: lid slant (+ angry inner-low, - sad outer-low) | top: flat upper-lid cut 0..1
# arc: 0..1 happy ^ ^ eyes | by: brow height (D units, - = higher) | ba: brow angle deg (+ = angry, inner end down)
# smile: mouth corners (+ up, - down) | jaw: rest mouth opening (shock/scared)
EMO3 = {
    "normal":    dict(open=1.00, wide=1.00, cut=0.00, top=0.00, arc=0.0, by=0.000, ba=-4,  smile=0.25, jaw=0.00),
    "angry":     dict(open=0.82, wide=0.96, cut=0.62, top=0.00, arc=0.0, by=0.035, ba=26,  smile=-0.55, jaw=0.00),
    "sad":       dict(open=0.86, wide=0.95, cut=-0.55, top=0.00, arc=0.0, by=-0.010, ba=-24, smile=-0.70, jaw=0.00),
    "happy":     dict(open=0.55, wide=1.00, cut=0.00, top=0.00, arc=1.0, by=-0.030, ba=-8,  smile=1.00, jaw=0.02),
    "surprised": dict(open=1.18, wide=1.16, cut=0.00, top=0.00, arc=0.0, by=-0.075, ba=-10, smile=0.00, jaw=0.06),
    "smug":      dict(open=0.62, wide=1.00, cut=0.00, top=0.55, arc=0.0, by=0.010, ba=10,  smile=0.65, jaw=0.00),
    "closed":    dict(open=0.06, wide=1.00, cut=0.00, top=0.00, arc=0.0, by=-0.010, ba=-6,  smile=0.35, jaw=0.00),
    "scared":    dict(open=1.10, wide=1.08, cut=-0.30, top=0.00, arc=0.0, by=-0.065, ba=-22, smile=-0.45, jaw=0.05),
    "crying":    dict(open=0.70, wide=0.98, cut=-0.62, top=0.00, arc=0.0, by=-0.020, ba=-28, smile=-0.90, jaw=0.03),
    "shock":     dict(open=1.25, wide=1.22, cut=0.00, top=0.00, arc=0.0, by=-0.090, ba=-6,  smile=-0.20, jaw=0.10),
    "dead":      dict(open=1.00, wide=1.00, cut=0.00, top=0.00, arc=0.0, by=0.000, ba=0,   smile=-0.40, jaw=0.00),
    "love":      dict(open=1.05, wide=1.08, cut=0.00, top=0.00, arc=0.0, by=-0.040, ba=-12, smile=0.90, jaw=0.02),
}
FACE_KEYS = list(EMO3["normal"].keys())
# viseme -> (open h, width w, roundness, teeth, tongue) as fractions of the mouth unit
VIS3 = {"A": (0.17, 0.24, 0.0, 1, 1), "E": (0.085, 0.28, 0.0, 1, 0), "O": (0.15, 0.14, 1.0, 0, 1), "U": (0.10, 0.10, 1.0, 0, 0),
        "L": (0.12, 0.20, 0.0, 1, 1), "TS": (0.07, 0.21, 0.0, 1, 0), "FV": (0.065, 0.20, 0.0, 1, 0), "MBP": (0.0, 0.19, 0.0, 0, 0),
        "o": (0.09, 0.09, 1.0, 0, 0), "grin": (0.11, 0.25, 0.0, 1, 0), "grit": (0.07, 0.22, 0.0, 1, 0)}


def _eye3(canvas, cx, cy, size, p, side, special):
    """one eye from continuous params, classic white + thick black outline (owner #24: no pupils)."""
    S = size * 2
    m = Image.new("L", (S, S), 0); d = ImageDraw.Draw(m)
    w = S * 0.155 * p["wide"]; h = S * 0.20 * p["wide"] * max(0.04, p["open"])
    c = S / 2
    arc = max(0.0, min(1.0, p["arc"]))
    if special == "dead":
        lw = int(S * .06); r = S * .17
        d.line([c - r, c - r, c + r, c + r], fill=255, width=lw); d.line([c - r, c + r, c + r, c - r], fill=255, width=lw)
    elif arc > 0.5:                                  # happy ^ ^ (thickness grows in as the arc forms)
        k = (arc - 0.5) * 2
        d.arc([c - w, c - h * 0.6, c + w, c + h * 1.5 + S * 0.06], 195, 345, fill=255, width=max(2, int(S * (0.05 + 0.04 * k))))
    else:
        h2 = h * (1 - arc * 0.9)
        d.ellipse([c - w, c - h2, c + w, c + h2], fill=255)
        cut = p["cut"]
        if abs(cut) > 0.02:                          # slanted lid: angry = inner corner low, sad = outer corner low
            inner_right = side < 0                   # left eye's inner edge is on its right
            dy = h2 * 1.1 * abs(cut)
            hi, lo = c - h2 - 2, c - h2 + dy * 1.6
            if cut > 0: yl, yr = (hi, lo) if inner_right else (lo, hi)
            else:       yl, yr = (lo, hi) if inner_right else (hi, lo)
            d.polygon([(0, 0), (S, 0), (S, yr), (0, yl)], fill=0)
        if p["top"] > 0.02:
            d.rectangle([0, 0, S, c - h2 + 2 * h2 * p["top"] * 0.85], fill=0)
    ol = max(2, int(S * 0.05))
    outer = _dilate(m, ol)
    x0, y0 = int(cx - S / 2), int(cy - S / 2)
    canvas.paste(Image.new("RGBA", (S, S), (0, 0, 0, 255)), (x0, y0), outer)
    if special == "dead": return
    canvas.paste(Image.new("RGBA", (S, S), (255, 255, 255, 255)), (x0, y0), m)
    dd = ImageDraw.Draw(canvas)
    if special == "love" and arc < 0.5: _heart(dd, cx, cy + S * .01, min(w, h) * 1.6, (230, 30, 60, 255))
    if special == "crying":
        tx, ty = cx + side * S * .04, cy + h * 0.9
        dd.ellipse([tx - S * .055, ty, tx + S * .055, ty + S * .15], fill=(90, 170, 255, 255), outline=(0, 0, 0, 255), width=max(1, int(S * .02)))


def _brow3(canvas, cx, top, size, p, side):
    """bold tapered brow; angle + height move every frame (angry: inner end dives into the eye)."""
    L = size * 0.62; th = size * 0.11
    ang = math.radians(p["ba"]) * (1 if side < 0 else -1)          # inner end (toward the face centre) goes down for +ba
    ux, uy = math.cos(ang), math.sin(ang)
    pts_top, pts_bot = [], []
    for i in range(9):
        u = i / 8 - 0.5                                            # -0.5 outer .. +0.5 inner for left eye
        x = cx + u * L * ux * (1 if side < 0 else -1)
        y = top + u * L * uy * (1 if side < 0 else -1) - math.sin((u + 0.5) * math.pi) * size * 0.05
        t = th * (0.55 + 0.45 * math.sin((u + 0.5) * math.pi * 0.9 + 0.15))
        pts_top.append((x, y - t / 2)); pts_bot.append((x, y + t / 2))
    ImageDraw.Draw(canvas).polygon(pts_top + pts_bot[::-1], fill=(0, 0, 0, 255))


def _mouth3(img, cx, cy, D, mp, smile):
    """continuous mouth: opening h, width w, roundness, corners (smile), teeth / tongue clipped inside."""
    U = D * 1.4; d = ImageDraw.Draw(img); ol = max(3, int(D * 0.03))
    h, w, rnd, teeth, tongue = mp
    w = w * (1 + 0.18 * smile * (1 - rnd)) ; hw = w * U / 2
    cr = -smile * U * 0.035                                         # corner lift in px (negative y = up)
    if h < 0.012:                                                   # closed: a curved line that smiles / frowns
        pts = [(cx + hw * u, cy + cr * (u * u) - cr * 0.35) for u in [i / 10 - 1 for i in range(0, 21)]]
        d.line(pts, fill=K, width=int(ol * 1.4), joint="curve"); return
    hh = h * U / 2
    n = 24; top, bot = [], []
    for i in range(n + 1):
        u = -1 + 2 * i / n
        e = math.sqrt(max(0.0, 1 - u * u)) ** (0.8 + 0.6 * rnd)
        lift = cr * (u * u)
        top.append((cx + hw * u, cy - hh * e * 0.55 + lift - cr * 0.35))
        bot.append((cx + hw * u, cy + hh * e * 1.25 + lift * 0.6 - cr * 0.35))
    poly = top + bot[::-1]
    clip = Image.new("L", img.size, 0); ImageDraw.Draw(clip).polygon(poly, fill=255)
    lay = Image.new("RGBA", img.size, (0, 0, 0, 0)); ld = ImageDraw.Draw(lay)
    ld.polygon(poly, fill=MOUTH_INNER)
    if tongue > 0.3: ld.ellipse([cx - hw * 0.6, cy + hh * 0.35, cx + hw * 0.6, cy + hh * 1.6], fill=TONGUE)
    if teeth > 0.3: ld.rectangle([cx - hw, cy - hh * 0.8 - abs(cr), cx + hw, cy - hh * 0.15], fill=TEETH)
    lay.putalpha(ImageChops.multiply(lay.getchannel("A"), clip)); img.alpha_composite(lay)
    d.line(poly + [poly[0]], fill=K, width=ol, joint="curve")


def render_ball_v3(flag, diameter, fp, facing=1.0, shape="ball", accessory=None, mouthp=None, special=None, eye_dx=0.0, eye_dy=0.0):
    """v3 sprite: same ball/flag/outline/shading as render_ball (style kept), face drawn from continuous params fp."""
    D = diameter * SS
    pad = int(D * 0.35)
    W, H = D, D + pad
    can = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ol = max(3, int(D * 0.035))
    body = Image.new("L", (D, D), 0); bd = ImageDraw.Draw(body)
    bd.ellipse([ol, ol, D - ol, D - ol], fill=255)
    flag_full = flag_image(flag, D, D, square=True)
    if LIT: flag_full = _sphere_wrap(flag_full, D, float(facing))
    outer = _dilate(body, ol)
    sprite = Image.new("RGBA", (D, D), (0, 0, 0, 0))
    sprite.paste(Image.new("RGBA", (D, D), (0, 0, 0, 255)), (0, 0), outer)
    sprite.paste(flag_full, (0, 0), body)
    if LIT: _lit_shade(sprite, body, outer, D, ol)
    es = int(D * 0.34)
    ey = D * (0.44 + eye_dy)
    for side in (-1, 1):
        if accessory == "sunglasses": break
        lon = float(facing) * 0.42 + side * 0.36 + eye_dx
        ex = D / 2 + math.sin(lon) * D * 0.47
        sz = max(4, int(es * (0.62 + 0.38 * math.cos(lon))))
        _eye3(sprite, ex, ey, sz, fp, side, special)
        if special != "dead":
            eh = sz * 0.40 * fp["wide"] * max(0.25, min(1.2, fp["open"])) if fp["arc"] < 0.5 else sz * 0.2
            _brow3(sprite, ex, ey - eh - sz * 0.16 + fp["by"] * D, sz, fp, side)
    if mouthp is not None:
        mx = D / 2 + math.sin(float(facing) * 0.42 + eye_dx * 0.6) * D * 0.45
        _mouth3(sprite, mx, D * 0.735, D, mouthp, fp["smile"])
    # keep the ball silhouette clean: anything drawn past the outline (brows at extreme turns) is clipped to the body ring
    sprite.putalpha(ImageChops.multiply(sprite.getchannel("A"), outer))
    can.paste(sprite, (0, pad), sprite)
    if accessory: _accessory(can, accessory, D, pad, facing)
    return can.resize((W // SS, H // SS), Image.LANCZOS), pad // SS
