"""EARTHBALL sound effects + ambience beds, synthesised from scratch in numpy (our own sounds: no licence needed).
Each call gets a seed, so repeated effects are new takes (pitch / length / tone vary), never one copy-pasted sample.
get(name, seed) -> mono float32 at 48 kHz ; ambience(name, dur, seed) -> stereo (2, n)
"""
import math
import numpy as np
from scipy.signal import butter, sosfilt

SR = 48000


def _env(n, a=0.002, d=0.1, curve=4.0):
    t = np.arange(n) / SR
    e = np.minimum(1.0, t / max(a, 1e-4)) * np.exp(-np.maximum(0, t - a) / max(d, 1e-4) * curve / 4)
    return e.astype(np.float32)


def _bp(x, lo, hi, order=2):
    return sosfilt(butter(order, [lo, hi], btype="band", fs=SR, output="sos"), x).astype(np.float32)


def _lp(x, f, order=2):
    return sosfilt(butter(order, f, btype="low", fs=SR, output="sos"), x).astype(np.float32)


def _hp(x, f, order=2):
    return sosfilt(butter(order, f, btype="high", fs=SR, output="sos"), x).astype(np.float32)


def _norm(x, peak=0.7):
    return (x / max(1e-6, np.abs(x).max()) * peak).astype(np.float32)


def step(R, run=False):
    """soft rubbery ball bounce on terminal tiles: low thump + small tile tick"""
    n = int(SR * (0.14 if run else 0.18)); t = np.arange(n) / SR
    f0 = R.uniform(95, 130) * (1.15 if run else 1.0)
    body = np.sin(2 * np.pi * (f0 * t - 60 * t * t)) * _env(n, 0.002, 0.05)
    tick = _bp(R.standard_normal(n).astype(np.float32), 1800, 5200) * _env(n, 0.0005, 0.012) * 0.35
    return _norm(body + tick, 0.6)


def flip(R, rows=10):
    """split-flap departure board: rows of rapid clacks"""
    dur = 0.08 * rows + 0.4; n = int(SR * dur); out = np.zeros(n, np.float32)
    for r in range(rows):
        for k in range(R.integers(5, 9)):
            t = r * 0.08 + k * R.uniform(0.012, 0.022) + R.uniform(0, 0.004); i = int(t * SR)
            m = int(SR * 0.02); cl = _bp(R.standard_normal(m).astype(np.float32), 2200, 6500) * _env(m, 0.0003, 0.006)
            if i + m < n: out[i:i + m] += cl * R.uniform(0.5, 1.0)
    return _norm(out, 0.55)


def chime(R):
    """airport PA two-tone chime (ding-dong)"""
    n = int(SR * 1.6); t = np.arange(n) / SR; out = np.zeros(n, np.float32)
    for (f, a) in ((659.3, 0.0), (523.3, 0.45)):
        i = int(a * SR); tt = t[: n - i]
        tone = sum(np.sin(2 * np.pi * f * h * tt) / h ** 1.6 for h in (1, 2, 3)) * np.exp(-tt * 2.4)
        out[i:] += tone.astype(np.float32)
    return _norm(out, 0.5)


def zombify(R):
    """sleepy-green transformation: soft descending detuned 'wah' + airy sparkle (gentle, not scary)"""
    n = int(SR * 1.3); t = np.arange(n) / SR
    f = 520 * np.exp(-t * 1.4) + 110
    ph = 2 * np.pi * np.cumsum(f) / SR
    tone = (np.sin(ph) + 0.5 * np.sin(ph * 1.007) + 0.25 * np.sin(ph * 2.01)) * np.exp(-t * 1.6) * np.minimum(1, t / 0.04)
    air = _bp(R.standard_normal(n).astype(np.float32), 3000, 9000) * np.exp(-t * 3) * 0.08
    return _norm(tone.astype(np.float32) + air, 0.55)


def hit(R, big=1.0):
    """low cinematic 'dun' (no explosion): sub drop + soft body"""
    n = int(SR * 1.6); t = np.arange(n) / SR
    sub = np.sin(2 * np.pi * (58 * t - 9 * t * t)) * np.exp(-t * 2.2)
    body = _lp(R.standard_normal(n).astype(np.float32), 300) * np.exp(-t * 9) * 0.6
    return _norm((sub + body) * big, 0.75)


def pop(R):
    n = int(SR * 0.12); t = np.arange(n) / SR
    return _norm(np.sin(2 * np.pi * (R.uniform(500, 700) * t + 2500 * t * t)) * _env(n, 0.001, 0.03), 0.5)


def boing(R):
    n = int(SR * 0.6); t = np.arange(n) / SR
    f = 180 + 120 * np.sin(2 * np.pi * 9 * t) * np.exp(-t * 4)
    return _norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 5), 0.5)


def slurp(R):
    """coffee gulp: filtered noise bursts with a rising formant"""
    n = int(SR * 0.9); out = np.zeros(n, np.float32)
    for k in range(4):
        i = int((0.05 + k * 0.2 + R.uniform(0, 0.03)) * SR); m = int(SR * 0.16)
        g = _bp(R.standard_normal(m).astype(np.float32), 300 + 120 * k, 1400 + 200 * k) * np.hanning(m).astype(np.float32)
        if i + m < n: out[i:i + m] += g
    return _norm(out, 0.5)


def alarm(R):
    """old twin-bell alarm clock ring"""
    n = int(SR * 2.0); t = np.arange(n) / SR
    bell = sum(np.sin(2 * np.pi * f * t) for f in (2350, 2780, 3900)) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 18 * t)))
    return _norm(bell.astype(np.float32) * np.minimum(1, t / 0.01), 0.5)


def scanner(R):
    n = int(SR * 0.9); t = np.arange(n) / SR
    return _norm((np.sin(2 * np.pi * 1200 * t) * (t < 0.15) + np.sin(2 * np.pi * 1600 * t) * ((t > 0.2) & (t < 0.35))).astype(np.float32) * 0.6
                 + _lp(R.standard_normal(n).astype(np.float32), 200) * 0.2, 0.45)


GEN = {"step": lambda R: step(R), "step_run": lambda R: step(R, True), "flip": flip, "chime": chime, "zombify": zombify,
       "hit": hit, "dun": hit, "pop": pop, "boing": boing, "slurp": slurp, "alarm": alarm, "scanner": scanner}


def surge(R):
    """EP52: the sea rushing up the sand: a long swelling wash of filtered noise with a low body"""
    n = int(3.2 * SR); x = R.standard_normal(n).astype(np.float32)
    env = np.sin(np.linspace(0, np.pi, n)) ** 1.5
    w = _bp(x, 200, 2400) * env + 0.6 * _lp(x, 140) * env
    return _norm(w, 0.6)


def holo(R):
    """EP52: villain hologram switching on: rising digital buzz + glitch ticks (no whoosh)"""
    n = int(1.4 * SR); tt = np.arange(n) / SR
    f = 90 + 260 * tt / tt[-1]
    w = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.25 * _env(n, 0.05, 1.3, 1.5)
    for k in range(9):
        i = int(R.uniform(0, n - 900)); w[i:i + 900] += R.standard_normal(900) * 0.4 * _env(900, 0.001, 0.02)
    return _norm(_lp(w.astype(np.float32), 5000), 0.55)


GEN.update({"surge": surge, "holo": holo})


# ---------------- EP52 set: rocket, splash, energy, cage, thunder, boom, mask crack/shatter, portal, rise, sparkle
def _noise(R, n): return R.standard_normal(n).astype(np.float32)


def launch(R):
    """rocket lift-off: deep roar that swells then thins out as it climbs (no whoosh)"""
    n = int(3.6 * SR); tt = np.arange(n) / SR; x = _noise(R, n)
    env = np.minimum(1, tt / 0.35) * np.exp(-np.maximum(0, tt - 1.4) * 0.9)
    roar = _lp(x, 260) * 1.4 + _bp(x, 300, 1400) * 0.5 * np.exp(-tt * 0.6)
    crackle = _hp(x, 2000) * (R.random(n) < 0.004) * 6.0
    return _norm(((roar + crackle) * env).astype(np.float32), 0.75)


def splash(R):
    """something huge falls into the sea: low boom + water body + falling droplets"""
    n = int(2.6 * SR); tt = np.arange(n) / SR; x = _noise(R, n)
    boom = np.sin(2 * np.pi * (52 * tt - 6 * tt * tt)) * np.exp(-tt * 3.0)
    body = _bp(x, 200, 3000) * np.exp(-tt * 2.2)
    drops = np.zeros(n, np.float32)
    for _ in range(60):
        i = int(R.uniform(0.25, 2.3) * SR); m = 900
        if i + m < n: drops[i:i + m] += np.sin(2 * np.pi * R.uniform(700, 1800) * np.arange(m) / SR) * _env(m, 0.0005, 0.01) * R.uniform(0.05, 0.2)
    return _norm((boom + body * 0.7 + drops).astype(np.float32), 0.75)


def zap(R):
    """green energy beam: bright electric buzz with a fast sweep"""
    n = int(1.2 * SR); tt = np.arange(n) / SR
    f = 220 + 900 * np.exp(-tt * 5)
    buzz = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.3 + _bp(_noise(R, n), 2000, 6000) * 0.3
    return _norm(_lp((buzz * _env(n, 0.005, 1.0, 2.0)).astype(np.float32), 7000), 0.55)


def cage(R):
    """energy cage slams shut: metallic clang + hum"""
    n = int(1.8 * SR); tt = np.arange(n) / SR
    clang = sum(np.sin(2 * np.pi * f * tt) * np.exp(-tt * d) for f, d in ((310, 3), (787, 5), (1253, 7), (2210, 9)))
    hum = 0.2 * np.sin(2 * np.pi * 110 * tt) * np.minimum(1, tt / 0.2) * np.exp(-tt * 0.8)
    return _norm((clang * 0.6 + hum).astype(np.float32), 0.6)


def thunder(R):
    """two planets' clouds touching: crack then long rolling rumble"""
    n = int(3.5 * SR); tt = np.arange(n) / SR; x = _noise(R, n)
    crack = _hp(x, 1500) * np.exp(-tt * 18) * 1.2
    roll = _lp(x, 180) * (0.5 + 0.5 * np.sin(2 * np.pi * 1.3 * tt) ** 2) * np.exp(-tt * 0.7) * 3.0
    return _norm((crack + roll).astype(np.float32), 0.75)


def boom(R):
    """shockwave: sub drop + wide body (no gore, no guns)"""
    n = int(2.4 * SR); tt = np.arange(n) / SR; x = _noise(R, n)
    sub = np.sin(2 * np.pi * (46 * tt - 7 * tt * tt)) * np.exp(-tt * 1.6)
    body = _lp(x, 500) * np.exp(-tt * 4) * 1.2
    return _norm((sub + body).astype(np.float32), 0.8)


def crack(R):
    """a mask cracks: sharp glassy tick + creak"""
    n = int(0.7 * SR); tt = np.arange(n) / SR; x = _noise(R, n)
    tick = _hp(x, 3000) * np.exp(-tt * 60)
    creak = np.sin(2 * np.pi * np.cumsum(400 + 300 * np.sin(2 * np.pi * 7 * tt)) / SR) * np.exp(-tt * 5) * 0.4
    return _norm((tick + creak).astype(np.float32), 0.6)


def shatter(R):
    """the mask breaks: hit + bright debris tinkles"""
    n = int(1.8 * SR); tt = np.arange(n) / SR; x = _noise(R, n)
    w = _bp(x, 1500, 8000) * np.exp(-tt * 7) + np.sin(2 * np.pi * (70 * tt)) * np.exp(-tt * 6)
    for _ in range(30):
        i = int(R.uniform(0.05, 1.4) * SR); m = 1500
        if i + m < n: w[i:i + m] += np.sin(2 * np.pi * R.uniform(2500, 6000) * np.arange(m) / SR) * _env(m, 0.0005, 0.02) * R.uniform(0.05, 0.25)
    return _norm(w.astype(np.float32), 0.7)


def portal(R):
    """green portal opening: low swirl that rises in pitch, with a soft hum"""
    n = int(2.0 * SR); tt = np.arange(n) / SR
    f = 60 + 140 * tt / tt[-1]
    w = np.sin(2 * np.pi * np.cumsum(f) / SR) * (0.6 + 0.4 * np.sin(2 * np.pi * 6 * tt)) + _bp(_noise(R, n), 300, 1200) * 0.3
    return _norm((w * np.sin(np.linspace(0, np.pi, n)) ** 0.7).astype(np.float32), 0.55)


def rise(R):
    """Canada rises: warm swelling major chord"""
    n = int(3.0 * SR); tt = np.arange(n) / SR
    w = sum(np.sin(2 * np.pi * f * tt) for f in (196.0, 246.9, 293.7, 392.0)) * np.minimum(1, tt / 2.2) * np.exp(-np.maximum(0, tt - 2.4) * 4)
    return _norm(w.astype(np.float32), 0.5)


def sparkle(R):
    """light dissolving into particles: soft high bell tinkles"""
    n = int(3.0 * SR); w = np.zeros(n, np.float32)
    for _ in range(40):
        i = int(R.uniform(0, 2.4) * SR); m = int(0.5 * SR); f = R.choice([1568, 1760, 2093, 2349, 2637, 3136])
        if i + m < n: w[i:i + m] += np.sin(2 * np.pi * f * np.arange(m) / SR) * _env(m, 0.002, 0.25) * R.uniform(0.1, 0.3)
    return _norm(w, 0.45)


GEN.update({"launch": launch, "splash": splash, "zap": zap, "cage": cage, "thunder": thunder, "boom": boom, "crack": crack,
            "shatter": shatter, "portal": portal, "rise": rise, "sparkle": sparkle})


def get(name, seed=0):
    if name not in GEN: raise SystemExit(f"unknown sfx '{name}' (known: {', '.join(sorted(GEN))})")
    R = np.random.default_rng(seed)
    w = GEN[name](R)
    rate = R.uniform(0.94, 1.06)                       # each use is a new take
    idx = np.arange(0, len(w) - 1, rate)
    return np.interp(idx, np.arange(len(w)), w).astype(np.float32)


def ambience(name, dur, seed=0):
    """stereo beds at about -30 dBFS RMS. terminal_night: HVAC rumble + distant hum + far-away chimes."""
    R = np.random.default_rng(seed); n = int(dur * SR)
    if name in ("terminal_night", "terminal"):
        bed = []
        for ch in range(2):
            b = np.cumsum(R.standard_normal(n).astype(np.float32)); b -= _lp(b, 0.5)   # brown noise, DC removed
            b = _lp(b, 380) / max(1e-6, np.abs(b).max())
            hum = 0.08 * np.sin(2 * np.pi * (120 + ch * 0.4) * np.arange(n) / SR)
            bed.append(b * 0.9 + hum.astype(np.float32))
        bed = np.array(bed, np.float32)
        tt = R.uniform(4, 9)
        while tt < dur - 2:
            c = _lp(chime(R), 3000) * 0.12; i = int(tt * SR); j = min(n, i + len(c)); bed[:, i:j] += c[: j - i]
            tt += R.uniform(14, 26)
    elif name == "beach_night":          # EP52: slow waves (8-12 s swells), soft wind, campfire crackle
        tt = np.arange(n) / SR; bed = []
        for ch in range(2):
            x = R.standard_normal(n).astype(np.float32)
            sw = 0.35 + 0.65 * (0.5 + 0.5 * np.sin(2 * np.pi * tt / R.uniform(8, 12) + ch * 0.7)) ** 2
            wav = _bp(x, 150, 1800) * sw
            wind = _lp(np.cumsum(R.standard_normal(n).astype(np.float32)) * 0.02, 300)
            bed.append(wav + 0.3 * wind / max(1e-6, np.abs(wind).max()))
        bed = np.array(bed, np.float32)
        k = 0
        while k < n - 400:                                   # fire crackles
            k += int(R.uniform(0.03, 0.35) * SR); a = R.uniform(0.2, 1.0)
            c = R.standard_normal(300).astype(np.float32) * _env(300, 0.0005, 0.006) * a * 3.0
            j = min(n, k + 300); bed[:, k:j] += c[: j - k]
    elif name == "moon":                 # EP52: no air on the Moon, so a low eerie drone + far planet rumble (cinematic, not literal)
        tt = np.arange(n) / SR; bed = []
        for ch in range(2):
            b = np.cumsum(R.standard_normal(n).astype(np.float32)); b -= _lp(b, 0.5); b = _lp(b, 90) / max(1e-6, np.abs(b).max())
            drone = sum(0.05 * np.sin(2 * np.pi * (f + ch * 0.3) * tt + R.uniform(0, 6)) for f in (55.0, 82.4, 110.0))
            bed.append(b + drone.astype(np.float32) * (0.7 + 0.3 * np.sin(2 * np.pi * tt / 9.0)))
        bed = np.array(bed, np.float32)
    elif name in ("island_day", "sea", "jungle", "cave", "waterfall"):     # EP53 island beds
        tt = np.arange(n) / SR; bed = []
        for ch in range(2):
            x = R.standard_normal(n).astype(np.float32)
            if name == "cave":
                b = np.cumsum(x); b -= _lp(b, 0.5); bed.append(_lp(b, 120) / max(1e-6, np.abs(_lp(b, 120)).max()))
            elif name == "waterfall":
                bed.append(_bp(x, 200, 5000) * (0.9 + 0.1 * np.sin(2 * np.pi * tt / 3.1 + ch)))
            else:
                sw = 0.35 + 0.65 * (0.5 + 0.5 * np.sin(2 * np.pi * tt / R.uniform(6, 10) + ch * 0.7)) ** 2
                lo, hi = (120, 1500) if name == "sea" else (150, 1800)
                wind = _lp(np.cumsum(R.standard_normal(n).astype(np.float32)) * 0.02, 300)
                bed.append(_bp(x, lo, hi) * sw * (0.4 if name == "jungle" else 1.0) + 0.3 * wind / max(1e-6, np.abs(wind).max()))
        bed = np.array(bed, np.float32)
        if name in ("island_day", "jungle"):                 # birds (gull cries by the sea, chirps in the jungle)
            k = int(R.uniform(1, 3) * SR)
            while k < n - SR:
                m = int(R.uniform(0.12, 0.35) * SR); ts = np.arange(m) / SR
                f = (R.uniform(2500, 4200) if name == "jungle" else R.uniform(900, 1400)) * (1 + 0.3 * np.sin(np.pi * ts / ts[-1]))
                c = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * ts / ts[-1]) ** 2 * R.uniform(0.15, 0.4)
                ch = int(R.integers(0, 2)); j = min(n, k + m); bed[ch, k:j] += c[: j - k].astype(np.float32)
                k += int(R.uniform(0.5, 4.0 if name == "island_day" else 1.2) * SR)
        if name == "cave":                                   # water drips
            k = int(R.uniform(0.5, 2) * SR)
            while k < n - 4000:
                m = 3000; ts = np.arange(m) / SR
                c = np.sin(2 * np.pi * (R.uniform(1200, 2200) * (1 + 2 * ts)) * ts) * np.exp(-ts * 60) * 0.5
                ch = int(R.integers(0, 2)); bed[ch, k:k + m] += c.astype(np.float32); k += int(R.uniform(0.8, 3.0) * SR)
    else:
        raise SystemExit(f"unknown ambience '{name}'")
    bed *= 0.0316 / max(1e-6, np.sqrt(np.mean(bed ** 2)))
    return bed


# ---- Shorts 2026-12: balloon pop + deflate (raspberry that falls in pitch), inflate (rising rubber squeak), chomp
def deflate(R):
    n = int(SR * 2.2); t = np.arange(n) / SR
    f = 420 * np.exp(-t * 0.9) + 60 + 25 * np.sin(2 * np.pi * 7 * t)
    ph = 2 * np.pi * np.cumsum(f) / SR
    buzz = np.sign(np.sin(ph)) * 0.6 + 0.4 * np.sin(2 * ph)
    w = _bp(buzz + 0.15 * _noise(R, n), 120, 2500) * np.minimum(1, t / 0.02) * np.clip((2.2 - t) / 0.4, 0, 1)
    return _norm(w, 0.6)


def inflate(R):
    n = int(SR * 1.6); t = np.arange(n) / SR
    f = 160 + 260 * t / 1.6 + 18 * np.sin(2 * np.pi * 11 * t)
    w = np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.3 * _bp(_noise(R, n), 800, 3000)
    return _norm(w * np.minimum(1, t / 0.1) * np.clip((1.6 - t) / 0.1, 0, 1), 0.45)


def balloon(R):
    n = int(SR * 0.5); t = np.arange(n) / SR
    w = _hp(_noise(R, n), 300) * np.exp(-t * 18) + 0.8 * np.sin(2 * np.pi * 70 * t) * np.exp(-t * 10)
    return _norm(w, 0.85)


def chomp(R):
    n = int(SR * 0.35); out = np.zeros(n, np.float32)
    for k in range(3):
        i = int(k * 0.1 * SR); m = int(0.07 * SR); tt = np.arange(m) / SR
        out[i:i + m] += (_bp(_noise(R, m), 300, 2200) * np.exp(-tt * 40)).astype(np.float32)
    return _norm(out, 0.6)


GEN.update({"deflate": deflate, "inflate": inflate, "balloon": balloon, "chomp": chomp})


# ---- EP53 island: ship horn, distant wave rumble, sand dig, monkey chatter, bat wings, paper rip, wave crash
def horn(R):
    n = int(SR * 1.8); t = np.arange(n) / SR
    w = sum(a * np.sin(2 * np.pi * f * t + R.uniform(0, 6)) for f, a in ((110, 1.0), (220, 0.5), (330, 0.3), (165, 0.25)))
    env = np.minimum(1, t / 0.15) * np.clip((1.8 - t) / 0.35, 0, 1)
    return _norm(_lp(w * env, 1400), 0.7)


def rumble(R):
    n = int(SR * 3.5); t = np.arange(n) / SR
    b = np.cumsum(_noise(R, n)); b -= _lp(b, 1.0); b = _lp(b, 140)
    env = np.minimum(1, t / 0.8) * np.clip((3.5 - t) / 1.2, 0, 1)
    return _norm(b * env + 0.3 * np.sin(2 * np.pi * 38 * t) * env, 0.8)


def dig(R):
    n = int(SR * 1.2); out = np.zeros(n, np.float32)
    for k in range(5):
        i = int((k * 0.22 + R.uniform(0, 0.04)) * SR); m = int(0.12 * SR); tt = np.arange(m) / SR
        seg = _bp(_noise(R, m), 500, 4000) * np.exp(-tt * 28); j = min(n, i + m); out[i:j] += seg[: j - i]
    return _norm(out, 0.6)


def monkey(R):
    n = int(SR * 0.7); out = np.zeros(n, np.float32)
    for k in range(4):
        i = int(k * 0.15 * SR); m = int(0.11 * SR); tt = np.arange(m) / SR
        f = 900 + 500 * np.sin(np.pi * tt / tt[-1]) + R.uniform(-80, 80)
        seg = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * tt / tt[-1]) ** 2
        out[i:i + m] += seg.astype(np.float32)
    return _norm(out + 0.1 * _bp(_noise(R, n), 1000, 3000) * np.exp(-np.arange(n) / SR * 4), 0.55)


def flutter(R):
    n = int(SR * 1.6); t = np.arange(n) / SR
    am = 0.5 + 0.5 * np.sign(np.sin(2 * np.pi * (14 + 4 * np.sin(2 * np.pi * 1.3 * t)) * t))
    w = _bp(_noise(R, n), 400, 3000) * am * np.minimum(1, t / 0.1) * np.clip((1.6 - t) / 0.5, 0, 1)
    return _norm(w, 0.6)


def rip(R):
    n = int(SR * 0.55); t = np.arange(n) / SR
    crack = (R.random(n) < 0.08 + 0.2 * t / 0.55).astype(np.float32) * R.uniform(-1, 1, n)
    w = _bp(crack + 0.4 * _noise(R, n), 1200, 7000) * np.minimum(1, t / 0.02) * np.clip((0.55 - t) / 0.08, 0, 1)
    return _norm(w, 0.7)


def wave(R):
    n = int(SR * 4.5); t = np.arange(n) / SR
    roar = _bp(_noise(R, n), 80, 2200) * (np.minimum(1, t / 1.6) ** 2) * np.clip((4.5 - t) / 2.0, 0, 1)
    boom = _lp(_noise(R, n), 120) * np.exp(-np.maximum(0, t - 1.6) * 2.5) * (t > 1.6)
    return _norm(roar + 1.5 * boom, 0.9)


GEN.update({"horn": horn, "rumble": rumble, "dig": dig, "monkey": monkey, "flutter": flutter, "rip": rip, "wave": wave})
