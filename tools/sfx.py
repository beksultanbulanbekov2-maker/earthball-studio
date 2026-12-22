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
    else:
        raise SystemExit(f"unknown ambience '{name}'")
    bed *= 0.0316 / max(1e-6, np.sqrt(np.mean(bed ** 2)))
    return bed
