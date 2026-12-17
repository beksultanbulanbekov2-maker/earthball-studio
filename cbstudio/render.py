"""Episode renderer v2: JSON script -> 1080x1920 / 60 fps MP4.

Map + countryballs (established style) with animator-grade motion: spring squash&stretch, anticipation,
velocity lean, blinks, motion blur, living camera (drift / punch-zoom / whip-pan), particles,
word-by-word captions, original score + layered CC0 SFX + natural Kokoro voices, stereo mix, -14 LUFS.
See EPISODE_FORMAT.md.
"""
import json, math, os, subprocess, hashlib, time, colorsys, zlib
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from . import geo, ball, tts, sfx, music, limbs, lipsync, scenes

import os as _os
W, H = (1920, 1080) if _os.environ.get("CB_FORMAT") == "landscape" else (1080, 1920)
U = min(W, H)                     # character/prop size unit (same pixels in both formats)

def _h(name):
    """stable per-name hash (Python's hash() differs between processes -> flicker with spawn workers on Windows)"""
    return zlib.crc32(str(name).encode())
def fontpath(p):
    """system font on Linux; the copy shipped in assets/fonts on Windows/macOS (same file, OFL)"""
    if os.path.exists(p): return p
    q = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "assets", "fonts", os.path.basename(p))
    return q if os.path.exists(q) else p
FONT_CAP = fontpath("/usr/share/fonts/opentype/inter/InterDisplay-Black.otf")
EMOJI = "/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf"
EMOJI_PNG = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "assets", "emoji_png")
OCEAN = (38, 150, 230)

OWNER_COLORS = {
    "us": (232, 190, 40), "ca": (140, 22, 28), "mx": (60, 190, 70), "gb": (200, 40, 60), "fr": (60, 80, 210),
    "es": (240, 200, 40), "cu": (70, 60, 200), "gl": (235, 235, 245), "dk": (200, 50, 60), "bs": (40, 180, 190),
    "us-tx": (200, 60, 40), "us-ca": (70, 140, 230), "us-fl": (250, 140, 60), "us-ak": (110, 170, 220),
    "us-ny": (120, 80, 200), "us-hi": (240, 100, 150), "us-ri": (250, 210, 60),
}

def owner_color(key):
    if key in OWNER_COLORS: return OWNER_COLORS[key]
    h = int(hashlib.md5(key.encode()).hexdigest()[:6], 16)
    r, g, b = colorsys.hsv_to_rgb((h % 360) / 360, 0.5 + (h >> 9) % 30 / 100, 0.62 + (h >> 4) % 30 / 100)
    return (int(r * 255), int(g * 255), int(b * 255))

# ---------------- easing / tracks ----------------
def ease(name, x):
    x = min(max(x, 0.0), 1.0)
    if name == "linear": return x
    if name == "in": return x * x * x
    if name == "out": return 1 - (1 - x) ** 3
    if name == "expo": return 1 - 2 ** (-10 * x) if x < 1 else 1
    if name == "back":
        c1 = 1.70158; c3 = c1 + 1
        return 1 + c3 * (x - 1) ** 3 + c1 * (x - 1) ** 2
    if name == "elastic":
        return 1 if x >= 1 else 2 ** (-9 * x) * math.sin((x * 10 - 0.75) * 2 * math.pi / 3) + 1
    return 4 * x ** 3 if x < .5 else 1 - (-2 * x + 2) ** 3 / 2

class Track:
    def __init__(self, v):
        self.segs = []; self.v0 = v
    def set(self, t, v): self.segs.append((t, t, None, v, "linear", True))
    def anim(self, t0, t1, v1, e="inout"): self.segs.append((t0, t1, None, v1, e, False))
    def sort(self): self.segs.sort(key=lambda s: s[0])
    def at(self, t):
        v = self.v0
        for (t0, t1, _, b, e, step) in self.segs:
            if t < t0: break
            if step or t >= t1: v = b
            else:
                k = ease(e, (t - t0) / (t1 - t0))
                return tuple(s + (bb - s) * k for s, bb in zip(v, b)) if isinstance(b, tuple) else v + (b - v) * k
        return v

def spring(dt, amp, freq=3.2, damp=6.0):
    """damped oscillation used for squash & stretch after impacts / landings."""
    if dt < 0 or dt > 1.5: return 0.0
    return amp * math.exp(-damp * dt) * math.cos(2 * math.pi * freq * dt)

# ---------------- episode ----------------
class Episode:
    def __init__(self, spec, base_dir="."):
        self.spec = spec; self.base = base_dir
        self.fps = int(spec.get("fps", 60))
        self.idx, self.lines, self.meta = geo.load()
        self.regions = self.meta["regions"]
        self.key2rid = {r["key"]: i for i, r in enumerate(self.regions)}
        self._pyramid()
        self.chars = {}
        self.audio = []        # (t, mono array, gain, pan or char name)
        self.captions = []     # (t0, t1, words[(w,a,b)], char)
        self.talk = []         # (t0, env, char)
        self.flips = []        # (t, rid, owner)
        self.marks = []        # (t0, t1, char, kind)
        self.props = []
        self.texts = []        # (t0, t1, text, y, size, color)
        self.shakes = []       # (t0, t1, char, amp)
        self.cam_shakes = []   # (t0, t1, amp)
        self.flashes = []      # (t0, t1, color)
        self.grades = []       # (t0, t1, name, fade)  mood colour grade over the whole frame (2026-11-30 reference study)
        self.booms = []        # dict(t, at, size, seed)  cartoon explosion: flash -> fireball -> smoke
        self.impulses = []     # (t, char, amp, freq, damp)  squash springs (+ = stretch tall)
        self.bursts = []       # dict(t, x, y, kind, n, seed, char)
        self.punches = []      # (t0, t1, amount)
        self.music_cues = []   # (t, mood, intensity)
        self.whips = []        # (t0, t1)  force motion blur
        self.overlays = []
        self.labels = []       # (t0, t1, char, text)
        self.actions = []      # (t0, t1, kind) map/visual events -> the director keeps them in a wide or two-shot
        self.night = Track(float(spec.get("night", 0.0)))
        self.scene_cues = [(0.0, spec["scene"], "cut", 0.0)] if spec.get("scene") else []   # (t, name, transition, dur)
        self.ropes = []        # (t0, t1, charA, charB)
        self.speech = {}       # char -> [(word, a, b)] absolute times (captions)
        self.mouth_lines = {}  # char -> [(t0, envelope@fps, text)]  audio-driven lip-sync
        self.amb_cues = []     # (t, sound array or None, volume)
        self.music_tracks = [] # (t, stereo array, volume)
        owners = [r.get("country", r["key"]) for r in self.regions]
        for sel, own in spec.get("owners", {}).items():
            for rid in self.select(sel): owners[rid] = own
        self.initial_owners = owners
        self.colors = {k: tuple(v) for k, v in spec.get("colors", {}).items()}
        cam = spec.get("camera", {"center": "us", "view": 1500})
        cx, cy = self.point(cam["center"])
        self.cam = Track((cx, cy, float(cam.get("view", 1500))))
        for name, c in spec["characters"].items():
            self.chars[name] = {
                "cfg": c, "flag": c.get("flag", name), "owner": c.get("owner", c.get("flag", name)),
                "pos": Track((0.5, 0.4)), "size": Track(float(c.get("size", 0.34))), "vis": Track(0.0),
                "emo": Track(c.get("emotion", "normal")), "face": Track(c.get("face", "auto")),
                "acc": Track(c.get("accessory")), "rot": Track(0.0), "anchor": Track(None),
                "hop": Track(0.0), "last_emo": c.get("emotion", "normal"),
                "gest": [(0.0, limbs.EMO_POSE.get(c.get("emotion", "normal"), "idle"))], "held": Track(c.get("hold")),
                "flagT": Track(c.get("flag", name)),
            }
        self.t = 0.0
        self._prefetch_voices(spec["script"])
        self.compile(spec["script"])
        for c in self.chars.values():
            for k in ("pos", "size", "vis", "emo", "face", "acc", "rot", "anchor", "hop", "held", "flagT"): c[k].sort()
            c["gest"].sort(key=lambda e: e[0])
        self.cam.sort(); self.night.sort()
        self.duration = self.t + float(spec.get("tail", 0.8))
        self.shots = self._direct() if spec.get("director", True) else []
        self.mouth_tl = {n: self._mouth_from_audio(L) for n, L in self.mouth_lines.items()}
        self.face_tl = self._face_timeline()
        self.duration = self.t + float(spec.get("tail", 0.8))
        self._blinks = {n: self._blink_times(n) for n in self.chars}

    def _pyramid(self):
        self.idx_lv, self.lines_lv = [self.idx], [self.lines]
        for _ in range(3):
            i = self.idx_lv[-1][::2, ::2]
            self.idx_lv.append(i)
            self.lines_lv.append(self.lines_lv[-1].resize((i.shape[1], i.shape[0]), Image.BOX))

    def select(self, sel):
        if isinstance(sel, list):
            out = []
            for s in sel: out += self.select(s)
            return out
        if sel in self.key2rid: return [self.key2rid[sel]]
        return [i for i, r in enumerate(self.regions) if r.get("country") == sel]

    def point(self, p):
        if isinstance(p, (list, tuple)): return geo.project(p[0], p[1])
        if hasattr(self, "chars") and p in self.chars: p = self.chars[p]["owner"]
        rids = [r for r in self.select(p) if "cx" in self.regions[r]]
        if not rids: raise ValueError(f"unknown map place: {p}")
        rids.sort(key=lambda r: -self.regions[r]["area"])
        main = [r for r in rids if self.regions[r]["area"] > self.regions[rids[0]]["area"] * 0.05]
        if p == "us": main = [r for r in main if self.regions[r]["key"] not in ("us-ak", "us-hi")]
        a = sum(self.regions[r]["area"] for r in main)
        return (sum(self.regions[r]["cx"] * self.regions[r]["area"] for r in main) / a,
                sum(self.regions[r]["cy"] * self.regions[r]["area"] for r in main) / a)

    def _prefetch_voices(self, steps):
        """Walk the script once to know each line's emotion, then synthesise all emotional lines in one batch."""
        emo = {n: c.get("emotion", "normal") for n, c in self.spec["characters"].items()}
        lines = []
        def walk(sts):
            for st in sts:
                if "together" in st: walk(st["together"]); continue
                if "emotion" in st and isinstance(st["emotion"], dict): emo.update(st["emotion"])
                if "enter" in st and "emotion" in st: emo[st["enter"]] = st["emotion"]
                if "hit" in st and "emotion" in st["hit"]: emo[st["hit"]["target"]] = st["hit"]["emotion"]
                if "say" in st:
                    n = st["say"]
                    if "emotion" in st: emo[n] = st["emotion"]
                    e = emo[n]
                    auto = {"angry": "shout", "sad": "sad", "crying": "sad", "smug": "smug", "scared": "fast"}.get(e, "normal")
                    lines.append((st["text"], st.get("voice", self.spec["characters"][n].get("voice", "am_michael")), st.get("delivery", auto), e))
                    if "then" in st: emo[n] = st["then"]
        walk(steps)
        tts.prefetch(lines)

    def _face_timeline(self, min_hold=0.5):
        """Which way each character looks, per frame, decided once (no per-frame flipping):
        listeners look at the speaker, the speaker looks at whoever spoke last / speaks next; nearest character
        otherwise. Uses layout positions (not shot space), with a minimum hold so faces never flicker."""
        n = int((self.duration + 1) * self.fps) + 2
        talk = sorted((t0, t0 + len(env) / self.fps, who) for who, L in self.mouth_lines.items() for (t0, env, _) in L)
        def speaker(t):
            for a, b, w in talk:
                if a - 0.15 <= t < b + 0.25: return w
            return None
        def last_other(t, me):
            prev = [w for a, b, w in talk if b <= t and w != me]
            nxt = [w for a, b, w in talk if a > t and w != me]
            return prev[-1] if prev else (nxt[0] if nxt else None)
        out = {}
        step = max(1, self.fps // 20)
        for name in self.chars:
            res = []; cur = 1; held = 0.0
            for i in range(0, n, step):
                t = i / self.fps
                cam = self.camera(t); me = self.char_state(name, t, cam)
                if not me: res += [cur] * step; continue
                sp = speaker(t)
                tgt = sp if sp and sp != name else last_other(t, name)
                st = self.char_state(tgt, t, cam) if tgt else None
                if not st:
                    vis = [(o, self.char_state(o, t, cam)) for o in self.chars if o != name]
                    vis = [(o, s_) for o, s_ in vis if s_]
                    st = min(vis, key=lambda z: abs(z[1][0] - me[0]))[1] if vis else None
                want = cur
                if st and abs(st[0] - me[0]) > 8: want = 1 if st[0] > me[0] else -1
                if want != cur and held >= min_hold: cur = want; held = 0.0
                held += step / self.fps
                res += [cur] * step
            out[name] = res[:n]
        return out

    def _mouth_from_audio(self, lines, min_hold=5, thr=0.14):
        """Audio-driven lip-sync: the mouth is open exactly while the voice sounds (no lag), and the shapes follow
        the line's phonemes spread over the voiced frames. Short dips are bridged, every shape holds >= min_hold frames."""
        n = int((self.duration + 1) * self.fps) + 2
        out = [None] * n
        for (t0, env, text) in lines:
            seq = []
            for w in text.split():
                vs = list(lipsync.visemes(w))
                if seq and vs and seq[-1] == vs[0]: vs = vs[1:]
                seq += vs
            if not seq: continue
            f0 = int(round(t0 * self.fps))
            voiced = env > thr
            # bridge dips shorter than 0.12 s inside the line
            idx = np.where(voiced)[0]
            if len(idx) == 0: continue
            v2 = voiced.copy(); gap_max = int(0.12 * self.fps)
            for a_, b_ in zip(idx[:-1], idx[1:]):
                if 1 < b_ - a_ <= gap_max: v2[a_:b_] = True
            nv = int(v2.sum()); k = 0
            for i in range(len(env)):
                fi = f0 + i
                if fi >= n: break
                if v2[i]:
                    sh = seq[min(len(seq) - 1, int(k * len(seq) / max(1, nv)))]; k += 1
                    if env[i] < 0.30 and sh in ("A", "O"): sh = "E" if sh == "A" else "U"      # quiet -> smaller opening
                    out[fi] = sh
                elif idx[0] < i < idx[-1]:
                    out[fi] = "MBP"                                                            # pause inside the line
        runs = []
        for v in out:
            if runs and runs[-1][0] == v: runs[-1][1] += 1
            else: runs.append([v, 1])
        merged = []
        for v, c in runs:
            if merged and c < min_hold and v is not None and merged[-1][0] is not None: merged[-1][1] += c
            else: merged.append([v, c])
        res = []
        for v, c in merged: res += [v] * c
        return res[:n]

    def _mouth_timeline(self, words, min_hold=5):
        """per-frame mouth shapes: short gaps between words are bridged (no flicker to the rest pose),
        every shape is held at least `min_hold` frames (~83 ms at 60 fps, like hand-drawn mouth timing)."""
        n = int((self.duration + 1) * self.fps) + 2
        raw = [lipsync.at(words, i / self.fps) for i in range(n)]
        out = list(raw); i = 0
        while i < n:
            if out[i] is None:
                j = i
                while j < n and raw[j] is None: j += 1
                gap = (j - i) / self.fps
                if 0 < i and j < n and gap < 0.30:          # inside a sentence
                    fill = out[i - 1] if gap < 0.10 else "MBP"
                    for k in range(i, j): out[k] = fill
                i = j
            else: i += 1
        runs = []                                            # enforce minimum hold
        for v in out:
            if runs and runs[-1][0] == v: runs[-1][1] += 1
            else: runs.append([v, 1])
        merged = []
        for v, c in runs:
            if merged and c < min_hold and v is not None and merged[-1][0] is not None: merged[-1][1] += c
            elif merged and merged[-1][1] < min_hold and merged[-1][0] is not None and v is not None:
                merged[-1][0] = v; merged[-1][1] += c
            else: merged.append([v, c])
        res = []
        for v, c in merged: res += [v] * c
        return res[:n]

    def _blink_times(self, name):
        rng = np.random.default_rng(_h(name) % 10000)
        t, out = rng.uniform(0.5, 2.0), []
        while t < self.duration:
            out.append(t); t += rng.uniform(2.2, 4.8)
            if rng.random() < 0.15: out.append(t - rng.uniform(2.0, 2.1) + 0.25)  # occasional double blink
        nb = self.spec.get("no_blink", [])          # [[t0, t1], ...] windows with no automatic blinks (e.g. staring contest)
        return sorted(b for b in out if not any(a - 0.15 <= b <= z for a, z in nb))

    def sfx(self, t, name, gain=1.0, pan=0.0):
        if self.spec.get("sound_pack") == "v2":     # opt-in sound library v2 (cbstudio/sfx.py get_v2); variants rotate per name
            n = getattr(self, "_v2n", None)
            if n is None: n = self._v2n = {}
            k = n.get(name, 0); n[name] = k + 1
            self.audio.append((t, sfx.get_v2(name, k), gain, pan)); return
        self.audio.append((t, sfx.get(name), gain, pan))

    # ---------------- compiler ----------------
    def compile(self, steps):
        for st in steps:
            d = self.step(st, self.t)
            if not st.get("async"): self.t += d

    def _emo(self, name, t, e, sting=True):
        c = self.chars[name]
        if e != c["last_emo"] and sting:
            if self.spec.get("music_engine") == "orchestra":      # original orchestral emotion stinger (cbstudio/orchestra.py)
                if not hasattr(self, "orch_stings"): self.orch_stings = []
                if not self.orch_stings or t - self.orch_stings[-1][0] > 1.2: self.orch_stings.append((t, e))
            else:
                for (nm, g) in sfx.EMOTION_STINGS.get(e, []): self.sfx(t, nm, g, name)
            if e == "angry": self.impulses.append((t, name, 0.10, 4.0, 7.0))
            if e in ("surprised", "shock"): self.impulses.append((t, name, 0.16, 3.5, 6.0)); self.marks.append((t, t + 0.8, name, "!"))
            if e == "scared": self.shakes.append((t, t + 0.5, name, 0.006))
            if e == "sad": self.impulses.append((t, name, -0.08, 1.5, 4.0))
        c["emo"].set(t, e); c["last_emo"] = e
        c["gest"].append((t, limbs.EMO_POSE.get(e, "idle")))

    def step(self, st, t):
        d = self._step(st, t)
        for key, kind in (("camera", "map"), ("conquer", "map"), ("overlay", "map"), ("night", "map"), ("enter", "stage"), ("exit", "stage"),
                          ("hit", "stage"), ("spin", "stage"), ("flag", "stage"), ("move", "stage"), ("resize", "stage")):
            if key in st and "together" not in st:
                dur = float(st.get("dur", 0.6)) if key not in ("overlay",) else float(st["overlay"].get("dur", 2.0)) + 1.0
                self.actions.append((t, t + max(dur, 0.4), kind))
        if "prop" in st and "to" in st["prop"]: self.actions.append((t, t + float(st["prop"].get("dur", 2.0)), "stage"))
        if "particles" in st and st["particles"].get("kind") == "confetti": self.actions.append((t, t + 1.4, "stage"))
        return d

    def _step(self, st, t):
        S = self
        if "together" in st: return max([S.step(s, t) for s in st["together"]] + [0])
        if "wait" in st: return float(st["wait"])
        if "music" in st:
            S.music_cues.append((t, st["music"], float(st.get("intensity", 1.0)))); return 0.0
        if "say" in st:
            name = st["say"]; c = S.chars[name]
            if "emotion" in st: S._emo(name, t, st["emotion"])
            if "face" in st: c["face"].set(t, st["face"])
            emo_now = c["last_emo"]
            auto = {"angry": "shout", "sad": "sad", "crying": "sad", "smug": "smug", "scared": "fast"}.get(emo_now, "normal")
            a, _, words = tts.speak(st["text"], st.get("voice", c["cfg"].get("voice", "am_michael")), st.get("delivery", auto), emo_now)
            if st.get("radio"): a = _radio(a)
            dur = len(a) / tts.SR
            lead = 0.06
            S.audio.append((t + lead, a, float(st.get("vol", 1.0)), name, "voice"))
            env = np.asarray(tts.envelope(a, S.fps), np.float32)
            if len(env) > 5: env = np.convolve(env, np.ones(5) / 5, mode='same')    # no frame-to-frame jitter
            S.talk.append((t + lead, env, name))
            S.mouth_lines.setdefault(name, []).append((t + lead, np.asarray(tts.envelope(a, S.fps), np.float32), tts.clean_text(st["text"])))
            S.captions.append((t + lead, t + lead + dur + 0.15, [(w, t + lead + a0, t + lead + b0) for (w, a0, b0) in words], name))
            S.speech.setdefault(name, []).extend([(w, t + lead + a0, t + lead + b0) for (w, a0, b0) in words])
            S.impulses.append((t, name, 0.03, 2.0, 9.0))          # small anticipation pulse (soft: no bouncing faces)
            if "mark" in st: S.marks.append((t, t + min(dur, 1.4), name, st["mark"]))
            if st.get("shake"): S.shakes.append((t, t + dur, name, 0.010))
            if st.get("punch"): S.punches.append((t, t + dur + 0.1, float(st.get("punch_amt", 0.10))))
            if "sfx" in st:
                for s in (st["sfx"] if isinstance(st["sfx"], list) else [st["sfx"]]):
                    nm, off = (s, 0.0) if isinstance(s, str) else (s[0], float(s[1]))
                    S.sfx(t + off, nm, 1.0, name)
            if "gesture" in st:
                c["gest"].append((t + 0.001, st["gesture"]))
                c["gest"].append((t + lead + dur, limbs.EMO_POSE.get(c["last_emo"], "idle")))
            if "then" in st: S._emo(name, t + dur, st["then"], sting=False)
            return lead + dur + float(st.get("gap", 0.18))
        if "enter" in st:
            name = st["enter"]; c = S.chars[name]
            dur = float(st.get("dur", 0.5))
            at = st.get("at", [0.5, 0.42])
            if isinstance(at, str):
                c["anchor"].set(t, S.point(at.lstrip("@"))); pos = (0.0, 0.0)
            else:
                c["anchor"].set(t, None); pos = tuple(at)
            if "size" in st: c["size"].set(t, float(st["size"]))
            if "emotion" in st: S._emo(name, t, st["emotion"], sting=False)
            if "face" in st: c["face"].set(t, st["face"])
            if "accessory" in st: c["acc"].set(t, st["accessory"])
            frm = st.get("from", "pop")
            off = {"left": (-0.85, 0), "right": (0.85, 0), "top": (0, -0.75), "bottom": (0, 0.85)}.get(frm)
            c["vis"].set(t, 1.0)
            lab = st.get("label", c["cfg"].get("label") if not c.get("labelled") else None)
            if lab:
                S.labels.append((t + dur * 0.6, t + dur + 2.6, name, lab)); c["labelled"] = True
            if frm == "drop":                                     # falls from the sky and lands
                c["pos"].set(t, (pos[0], pos[1] - 0.8)); c["pos"].anim(t, t + dur, pos, "in")
                S.impulses.append((t + dur, name, -0.28, 3.0, 6.5)); S.sfx(t + dur, "slam", 0.8)
                S.bursts.append(dict(t=t + dur, char=name, kind="dust", n=14, seed=len(S.bursts)))
                S.cam_shakes.append((t + dur, t + dur + 0.25, 0.004)); S.sfx(t, "whoosh", 0.5)
            elif off:
                c["pos"].set(t, (pos[0] + off[0], pos[1] + off[1])); c["pos"].anim(t, t + dur, pos, "back")
                c["rot"].set(t, -12.0 * (1 if off[0] > 0 else -1) if off[0] else 0.0); c["rot"].anim(t, t + dur + 0.15, 0.0, "back")
                S.impulses.append((t + dur * 0.85, name, -0.14, 3.0, 7.0))
                S.sfx(t, "whoosh", 0.7, -0.6 if frm == "left" else (0.6 if frm == "right" else 0))
            else:
                c["pos"].set(t, pos)
                sz = c["size"].at(t + 1e-6); c["size"].set(t, 0.0); c["size"].anim(t, t + dur, sz, "back")
                S.sfx(t, "pop", 0.8)
            return dur
        if "exit" in st:
            name = st["exit"]; c = S.chars[name]; dur = float(st.get("dur", 0.4))
            to = st.get("to", "pop")
            off = {"left": (-0.95, 0), "right": (0.95, 0), "top": (0, -0.9), "bottom": (0, 0.95)}.get(to)
            p = c["pos"].at(t)
            if off:
                S.impulses.append((t, name, 0.12, 2.0, 6.0))        # anticipation crouch
                c["pos"].anim(t + 0.12, t + dur + 0.12, (p[0] + off[0], p[1] + off[1]), "in")
                S.sfx(t + 0.1, "zip", 0.7)
            else:
                c["size"].anim(t, t + dur, 0.0, "in"); S.sfx(t, "pop", 0.6)
            c["vis"].set(t + dur + 0.12, 0.0)
            return dur + 0.12
        if "move" in st:
            name = st["move"]; c = S.chars[name]; dur = float(st.get("dur", 0.6))
            to = st["to"]
            if isinstance(to, str): c["anchor"].set(t, S.point(to.lstrip("@"))); c["pos"].set(t, (0.0, 0.0))
            else: c["pos"].anim(t, t + dur, tuple(to), st.get("ease", "inout"))
            if st.get("hop"):
                c["hop"].anim(t, t + dur / 2, 0.06, "out"); c["hop"].anim(t + dur / 2, t + dur, 0.0, "in")
                S.impulses.append((t + dur, name, -0.18, 3.0, 7.0)); S.sfx(t, "boing", 0.6)
            return dur
        if "jump" in st:
            name = st["jump"]; c = S.chars[name]; dur = float(st.get("dur", 0.55)); hgt = float(st.get("height", 0.07))
            S.impulses.append((t, name, -0.15, 3.0, 9.0))
            c["hop"].anim(t + 0.08, t + 0.08 + dur / 2, hgt, "out"); c["hop"].anim(t + 0.08 + dur / 2, t + 0.08 + dur, 0.0, "in")
            S.impulses.append((t + 0.08 + dur, name, -0.2, 3.2, 7.0))
            S.sfx(t + 0.05, st.get("sound", "boing"), 0.6, name)
            return float(st.get("block", dur + 0.1))
        if "hit" in st:   # slapstick: attacker lunges, bonks target, target recoils (no injury)
            h = st["hit"]; a, b = S.chars[h["by"]], S.chars[h["target"]]
            pa, pb = a["pos"].at(t), b["pos"].at(t)
            mid = (pa[0] + (pb[0] - pa[0]) * 0.62, pa[1] + (pb[1] - pa[1]) * 0.62)
            S.impulses.append((t, h["by"], 0.14, 2.0, 5.0))       # wind-up
            a["pos"].anim(t + 0.12, t + 0.24, mid, "in"); a["pos"].anim(t + 0.32, t + 0.62, pa, "out")
            th = t + 0.24
            back = (pb[0] + (pb[0] - pa[0]) * 0.18, pb[1] + (pb[1] - pa[1]) * 0.1)
            b["pos"].anim(th, th + 0.12, back, "out"); b["pos"].anim(th + 0.3, th + 0.65, pb, "inout")
            b["rot"].anim(th, th + 0.1, 18.0 * (1 if pb[0] > pa[0] else -1), "out"); b["rot"].anim(th + 0.2, th + 0.7, 0.0, "elastic")
            S.impulses.append((th, h["target"], -0.3, 3.5, 6.0)); S.impulses.append((th, h["by"], -0.18, 3.5, 7.0))
            S.sfx(th, h.get("sound", "bonk"), 1.0); S.sfx(th, "impact", 0.5)
            S.bursts.append(dict(t=th, char=h["target"], kind="stars", n=10, seed=len(S.bursts)))
            S.cam_shakes.append((th, th + 0.3, 0.006)); S.flashes.append((th, th + 0.08, (255, 255, 255)))
            if "emotion" in h: S._emo(h["target"], th, h["emotion"], sting=False)
            return float(st.get("dur", 0.9))
        if "resize" in st:
            name = st["resize"]; c = S.chars[name]; dur = float(st.get("dur", 0.6))
            cur = c["size"].at(t); new = float(st["size"])
            c["size"].anim(t, t + dur, new, st.get("ease", "back"))
            S.sfx(t, "slide_down" if new < cur else "energy", 0.7)
            return dur
        if "emotion" in st:
            for name, e in st["emotion"].items(): S._emo(name, t, e)
            return float(st.get("dur", 0.0))
        if "face" in st:
            for name, f in st["face"].items(): S.chars[name]["face"].set(t, f)
            return float(st.get("dur", 0.0))
        if "accessory" in st:
            for name, a in st["accessory"].items():
                S.chars[name]["acc"].set(t, a); S.impulses.append((t, name, 0.12, 3.0, 6.0))
            S.sfx(t, "pop", 0.7)
            return float(st.get("dur", 0.3))
        if "flag" in st:      # transform a character into another flag (mixer machine etc.)
            for name, f in st["flag"].items():
                S.chars[name]["flagT"].set(t, f); S.impulses.append((t, name, 0.2, 3.0, 6.0))
            S.sfx(t, st.get("sound", "energy"), 0.7)
            return float(st.get("block", 0.0))
        if "scene" in st:     # painted cartoon location (owner 2026-11-20): cut / whip / fade between scenes
            tr = st.get("transition", "cut"); dur = float(st.get("dur", 0.5 if tr == "fade" else 0.24))
            S.scene_cues.append((t, st["scene"], tr, dur)); S.scene_cues.sort(key=lambda c: c[0])
            if tr == "whip": S.whips.append((t - dur / 2, t + dur / 2)); S.sfx(t - dur / 2, "whip", 0.8)
            if st.get("sound"): S.sfx(t, st["sound"], float(st.get("vol", 0.7)))
            return float(st.get("block", 0.0))
        if "night" in st:
            dur = float(st.get("dur", 1.0)); S.night.anim(t, t + dur, float(st["night"]), "inout")
            return float(st.get("block", 0.0))
        if "rope" in st:
            a, b = st["rope"]; S.ropes.append((t, t + float(st.get("dur", 5.0)), a, b))
            return float(st.get("block", 0.0))
        if "gesture" in st:
            for name, g in st["gesture"].items():
                c = S.chars[name]; c["gest"].append((t, g))
                if "dur" in st: c["gest"].append((t + float(st["dur"]), limbs.EMO_POSE.get(c["last_emo"], "idle")))
            return float(st.get("block", 0.0))
        if "hold" in st:
            for name, it in st["hold"].items():
                S.chars[name]["held"].set(t, (it if isinstance(it, dict) else {"item": it}) if it else None)
            S.sfx(t, "grab", 0.6)
            return float(st.get("block", 0.2))
        if "spin" in st:
            c = S.chars[st["spin"]]; dur = float(st.get("dur", 0.6))
            r = c["rot"].at(t); c["rot"].anim(t, t + dur, r + 360.0 * st.get("turns", 1), "inout")
            S.sfx(t, "whoosh", 0.5)
            return dur
        if "shake" in st:
            dur = float(st.get("dur", 0.6)); S.shakes.append((t, t + dur, st["shake"], float(st.get("amp", 0.012))))
            return float(st.get("block", dur))
        if "mark" in st:
            dur = float(st.get("dur", 1.0)); kind = st.get("kind", "!")
            S.marks.append((t, t + dur, st["mark"], kind))
            S.sfx(t, {"!": "reveal", "?": "squeak", "!!": "reveal", "?!": "reveal", "sweat": "squeak", "anger": "slam", "heart": "chime", "...": "tiptoe"}.get(kind, "pop"), 0.5)
            return float(st.get("block", 0.3))
        if "camera" in st:
            cam = st["camera"]; dur = float(st.get("dur", 1.0))
            cur = S.cam.at(t)
            cx, cy = S.point(cam["center"]) if "center" in cam else cur[:2]
            view = float(cam.get("view", cur[2]))
            if dur <= 0: S.cam.set(t, (cx, cy, view))
            else:
                e = cam.get("ease", "expo" if cam.get("whip") else "inout")
                S.cam.anim(t, t + dur, (cx, cy, view), e)
                if cam.get("whip"):
                    S.whips.append((t, t + dur * 0.7)); S.sfx(t, "whip", 0.8)
                elif dur >= 0.7: S.sfx(t, "whoosh", 0.35)
            return float(st.get("block", dur))
        if "punch" in st:
            dur = float(st.get("dur", 0.5)); S.punches.append((t, t + dur, float(st["punch"])))
            S.sfx(t, "impact", 0.6); return float(st.get("block", 0.0))
        if "camshake" in st:
            dur = float(st.get("dur", 0.5)); S.cam_shakes.append((t, t + dur, float(st["camshake"])))
            S.sfx(t, st.get("sound", "boom"), 0.8)
            return float(st.get("block", 0.0))
        if "conquer" in st:
            q = st["conquer"]; dur = float(st.get("dur", 2.0))
            by = q["by"]; owner = S.chars[by]["owner"] if by in S.chars else by
            rids = S.select(q["regions"])
            order = q.get("order", "west")
            keyf = {"west": lambda r: S.regions[r].get("cx", 0), "east": lambda r: -S.regions[r].get("cx", 0),
                    "north": lambda r: S.regions[r].get("cy", 0), "south": lambda r: -S.regions[r].get("cy", 0)}
            if order == "random": np.random.default_rng(len(rids)).shuffle(rids)
            elif order == "from":
                ox, oy = S.point(q["from"])
                rids.sort(key=lambda r: math.hypot(S.regions[r].get("cx", 0) - ox, S.regions[r].get("cy", 0) - oy))
            elif order != "all": rids.sort(key=keyf[order])
            n = max(1, len(rids))
            for i, r in enumerate(rids):
                tt = t if order == "all" else t + dur * (i / n) ** 0.85
                S.flips.append((tt, r, owner))
                if order == "all" or i % max(1, n // 10) == 0:
                    S.sfx(tt, "tick", 0.8)
                    if "cx" in S.regions[r]:
                        S.bursts.append(dict(t=tt, world=(S.regions[r]["cx"], S.regions[r]["cy"]), kind="spark", n=6, seed=len(S.bursts), color=owner_color(owner)))
            S.sfx(t, q.get("sound", "drum") if order != "all" else "impact", 0.5)
            return 0.0 if st.get("async") else dur
        if "overlay" in st:   # true-scale size comparison: lift a region's shape and move it onto another place
            o = dict(st["overlay"]); dur = float(o.get("dur", 2.0))
            o["t0"], o["t1"], o["t2"] = t, t + dur, t + dur + float(o.get("hold", 3.0))
            o["img"], o["src"] = self._region_sprite(o["region"], tuple(o.get("color", owner_color(o["region"]))))
            o["dst"] = S.point(o["to"]) if "to" in o else o["src"]
            lat_s, lat_t = geo.lat_of_y(o["src"][1]), geo.lat_of_y(o["dst"][1])
            o["scale"] = math.cos(math.radians(lat_s)) / math.cos(math.radians(lat_t)) if o.get("true_scale", True) else 1.0
            S.overlays.append(o); S.sfx(t, "whoosh", 0.6); S.sfx(t + dur, "slam", 0.6)
            return float(st.get("block", dur))
        if "particles" in st:
            p = dict(st["particles"]); p.setdefault("seed", len(S.bursts)); p["t"] = t
            if p.get("kind") == "confetti": S.sfx(t, "sparkler", 0.5)
            S.bursts.append(p); return float(st.get("block", 0.0))
        if "prop_off" in st:   # remove props with this id from now on
            for p in S.props:
                if p.get("id") == st["prop_off"] and p["t0"] <= t < p["t1"]: p["t1"] = t
            return float(st.get("block", 0.0))
        if "prop" in st:
            p = dict(st["prop"]); dur = float(p.get("dur", 2.0)); p["t0"], p["t1"] = t, t + dur
            S.props.append(p)
            if p.get("sfx", "pop"): S.sfx(t, p.get("sfx", "pop"), 0.7)   # "sfx": "" = silent re-appear
            return float(st.get("block", 0.4))
        if "text" in st:
            dur = float(st.get("dur", 2.0))
            S.texts.append((t, t + dur, st["text"], float(st.get("y", 0.13)), int(st.get("size", 86)), tuple(st.get("color", [255, 255, 255]))))
            if st.get("sound"): S.sfx(t, st["sound"], 0.7)
            return float(st.get("block", 0.0))
        if "ambience" in st:
            a = st["ambience"]
            if a in (None, "off"): S.amb_cues.append((t, None, 0.0))
            elif S.spec.get("sound_pack") == "v2" and not isinstance(a, dict):    # v2 beds: stereo, levelled in mix_audio
                snd = sfx.ambience_v2(a, int(S.spec.get("seed", 1)))
                if snd is not None: S.amb_cues.append((t, snd, float(st.get("vol", 0.16))))
            else:
                if isinstance(a, list):          # licensed ambience library by tags (assets/audio_lib)
                    from . import musiclib
                    e = musiclib.pick("ambience", a, int(S.spec.get("seed", 1)))
                    snd = musiclib._load(os.path.join(musiclib.LIB, e["file"])).mean(axis=1) if e else None
                    if snd is None: return float(st.get("block", 0.0))
                else:
                    snd = _el_sound(a.get("el"), a.get("dur", 20), loop=True) if isinstance(a, dict) else sfx.get(a)
                S.amb_cues.append((t, snd, float(st.get("vol", 0.16))))
            return float(st.get("block", 0.0))
        if "music_el" in st:
            from . import eleven
            mp3 = eleven.music(st["music_el"], float(st.get("dur", 20)))
            S.music_tracks.append((t, _load_stereo(mp3), float(st.get("vol", 0.30))))
            return float(st.get("block", 0.0))
        if "sfx" in st and isinstance(st["sfx"], dict):
            S.audio.append((t, _el_sound(st["sfx"]["el"], st["sfx"].get("dur")), float(st.get("vol", 1.0)), 0.0))
            return float(st.get("block", 0.0))
        if "sfx" in st:
            S.sfx(t, st["sfx"], float(st.get("vol", 1.0))); return float(st.get("block", 0.0))
        if "flash" in st:
            dur = float(st.get("dur", 0.3)); S.flashes.append((t, t + dur, tuple(st.get("color", [255, 255, 255]))))
            return float(st.get("block", 0.0))
        if "squash" in st:     # big cartoon squash/stretch on a character (scream, shock, landing)
            for who, amp in st["squash"].items(): S.impulses.append((t, who, float(amp), 3.2, 5.5))
            return float(st.get("block", 0.0))
        if "grade" in st:      # mood grade: danger / night / ruin / memory / gold / cold
            dur = float(st.get("dur", 3.0)); S.grades.append((t, t + dur, st["grade"], float(st.get("fade", 0.25))))
            return float(st.get("block", 0.0))
        if "explode" in st:    # cartoon explosion (never on a character, nobody gets hurt)
            e = st["explode"] if isinstance(st["explode"], dict) else {}
            at = e.get("at", [0.5, 0.5]); size = float(e.get("size", 0.35))
            S.booms.append({"t": t, "at": at, "size": size, "seed": int(t * 1000) % 99991})
            S.flashes.append((t, t + 0.18, (255, 255, 240))); S.cam_shakes.append((t, t + 0.7, float(e.get("shake", 14))))
            S.sfx(t, "boom", float(e.get("vol", 0.9)))
            return float(st.get("block", 0.0))
        raise ValueError(f"unknown step: {st}")

    def _region_sprite(self, key, color):
        rids = self.select(key)
        m = np.isin(self.idx, rids)
        ys, xs = np.nonzero(m)
        if xs.max() - xs.min() > m.shape[1] / 2:     # crosses the antimeridian (Aleutians): keep the main side
            keep = xs < m.shape[1] / 2 if np.sum(xs < m.shape[1] / 2) > len(xs) / 2 else xs >= m.shape[1] / 2
            m = m.copy(); m[ys[~keep], xs[~keep]] = False; ys, xs = ys[keep], xs[keep]
        y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
        sub = m[y0:y1, x0:x1]
        mask = Image.fromarray((sub * 255).astype(np.uint8))
        edge = mask.filter(ImageFilter.MaxFilter(7))
        img = Image.new("RGBA", mask.size, (0, 0, 0, 0))
        img.paste(Image.new("RGBA", mask.size, (255, 255, 255, 255)), (0, 0), edge)
        img.paste(Image.new("RGBA", mask.size, color + (215,)), (0, 0), mask)
        cx = float(xs.mean()); cy = float(ys.mean())
        img.info["off"] = (cx - x0, cy - y0)
        return img, (cx, cy)

    def _draw_overlays(self, frame, t, cam):
        for o in self.overlays:
            if not (o["t0"] <= t < o["t2"]): continue
            u = ease("inout", (t - o["t0"]) / (o["t1"] - o["t0"]))
            wx = o["src"][0] + (o["dst"][0] - o["src"][0]) * u
            wy = o["src"][1] + (o["dst"][1] - o["src"][1]) * u
            sc = (1 + (o["scale"] - 1) * u) * (1 + 0.06 * math.sin(min(1, u) * math.pi))
            k = W / cam[2] * sc
            img = o["img"]; w, h = max(1, int(img.width * k)), max(1, int(img.height * k))
            if w > 4 * W or h > 4 * H: continue
            im = img.resize((w, h), Image.BILINEAR)
            sx, sy = self.w2s(wx, wy, cam)
            ox, oy = img.info["off"]
            fade = min(1, (o["t2"] - t) / 0.3)
            if fade < 1: im.putalpha(im.getchannel("A").point(lambda v: int(v * fade)))
            _paste_clip(frame, im, int(sx - ox * k), int(sy - oy * k))


    # ---------------- auto director (cinema editing grammar, learned from the owner's Orbitville project) ----------------
    def _direct(self):
        """Shot list: (t0, t1, kind, focus). kinds: wide, two, cu, ecu, ots, react. Hard cuts between shots."""
        caps = sorted(self.captions, key=lambda c: c[0])
        def busy(a, b, kinds=("map", "stage")):
            return [k for (x, y, k) in self.actions if x < b and y > a and k in kinds]
        shots, prev_speaker, i = [], None, 0
        cur_t = 0.0
        for n, (t0, t1, words, who) in enumerate(caps):
            if t0 > cur_t + 0.05: shots.append([cur_t, t0, "wide", None])
            text = " ".join(w[0] for w in words)
            loud = any(w[0].isupper() and len(w[0]) > 2 for w in words) or text.rstrip().endswith(("!?", "?!")) or text.count("!") >= 2
            act = busy(t0, t1)
            if "map" in act: kind = "wide"
            elif act: kind = "two"
            elif loud: kind = "ecu"
            elif who == prev_speaker and shots and shots[-1][3] == who: kind = shots[-1][2]
            else:
                rot = ["two", "ots", "two", "cu", "ots", "two"] if self.spec.get("ball_style") == "lit" else ["cu", "ots", "cu", "two", "ots", "cu"]
                kind = rot[i % 6]; i += 1           # lit/reference style: characters share the frame much more often
            if n == 0 and t0 < 1.2: kind = "two" if kind in ("cu", "ots") else kind
            if shots and shots[-1][2] == kind and shots[-1][3] == who and abs(shots[-1][1] - t0) < 0.06:
                shots[-1][1] = t1
            else:
                shots.append([t0, t1, kind, who])
            end = t1
            nxt = caps[n + 1][0] if n + 1 < len(caps) else self.duration
            gap = nxt - t1
            if gap >= 0.45 and not busy(t1, t1 + gap) and kind != "wide":
                rl = min(gap, 0.9); shots.append([t1, t1 + rl, "react", who]); end = t1 + rl
            cur_t = end; prev_speaker = who
        if cur_t < self.duration: shots.append([cur_t, self.duration + 1, "wide", None])
        return [tuple(s) for s in shots]

    def shot_at(self, t, states):
        """-> (sx, sy, k, fg_name, kind) in layout space; (W/2, H/2, 1) means wide."""
        sh = None
        for s in self.shots:
            if s[0] <= t < s[1]: sh = s; break
        if not sh or sh[2] == "wide": return (W / 2, H / 2, 1.0, None, "wide", 0.0)
        t0, t1, kind, who = sh
        vis = {n: s for n, s in states.items() if s}
        if who not in vis: return (W / 2, H / 2, 1.0, None, "wide", 0.0)
        others = [n for n in vis if n != who]
        sx_, sy_, sz = vis[who]
        lis = min(others, key=lambda n: math.hypot(vis[n][0] - sx_, vis[n][1] - sy_)) if others else None
        if kind == "react" and lis: who, lis = lis, who; sx_, sy_, sz = vis[who]
        u = t - t0
        seed = int(t0 * 10) % 4
        side = (1 if (vis[lis][0] if lis else W / 2) < sx_ else -1)           # +1: listener is on the left -> speaker sits right
        D = sz * U
        if kind == "two" and lis:
            lx, ly, lsz = vis[lis]
            span = abs(lx - sx_) + (D + lsz * U) * 0.75
            k = max(1.0, min(1.55, W * 0.82 / max(span, 1)))
            cx, cy = (sx_ + lx) / 2, (sy_ + ly) / 2 + 0.03 * H / k
        else:
            kmap = {"cu": 1.9, "ecu": 2.6, "ots": 1.6, "react": 2.05, "two": 1.25}
            k = kmap.get(kind, 1.8) * min(1.6, max(0.75, 0.30 / max(sz, 0.08)))   # small characters get a bigger zoom
            k = max(1.15, min(3.4, k))
            px = {"cu": 0.11, "ecu": 0.0, "ots": 0.15, "react": 0.08}.get(kind, 0.1) * side
            cx = sx_ - px * W / k
            cy = sy_ + 0.05 * H / k
        # inside-shot motion: settle-in crash zoom on ECU, slow push on others, small whip into OTS
        if kind == "ecu": k *= 1 + 0.18 * (1 - ease("out", u / 0.3))
        else: k *= 1 + 0.07 * ease("inout", min(1, u / max(0.5, t1 - t0)))
        dxw = 0.0
        if kind == "ots" and seed % 2 == 0: dxw = -side * W * 0.22 * (1 - ease("back", u / 0.42)) / k
        fg = lis if kind in ("ots", "cu", "react") else None
        return (cx + dxw, cy, k, fg, kind, u)

    # ---------------- frame ----------------
    def color_of(self, owner): return self.colors.get(owner) or owner_color(owner)

    def build_lut(self, t):
        owners = list(self.initial_owners); recent = {}
        for (tt, r, o) in self.flips:
            if tt <= t:
                owners[r] = o
                if t - tt < 0.35: recent[r] = 1 - (t - tt) / 0.35
        lut = np.array([self.color_of(o) for o in owners], np.float32)
        lut[0] = OCEAN
        for r, k in recent.items(): lut[r] = lut[r] + (255 - lut[r]) * 0.6 * k
        return lut.astype(np.uint8)

    def camera(self, t):
        cx, cy, view = self.cam.at(t)
        # living camera: slow breathing zoom + gentle drift (never fully static during story)
        view *= 1.0 - 0.012 * math.sin(t * 0.35) - 0.006 * t / max(1.0, self.duration)
        cx += math.sin(t * 0.23) * view * 0.006; cy += math.cos(t * 0.19) * view * 0.005
        for (t0, t1, amt) in self.punches:
            if t0 <= t < t1 + 0.25:
                k = ease("out", (t - t0) / 0.12) if t < t1 else 1 - ease("inout", (t - t1) / 0.25)
                view *= 1 - amt * k
        for (t0, t1, amp) in self.cam_shakes:
            if t0 <= t < t1:
                k = 1 - (t - t0) / (t1 - t0)
                cx += math.sin(t * 93) * amp * view * k * 3; cy += math.cos(t * 71) * amp * view * k * 3
        return cx, cy, view

    def render_map(self, t, lut, cam=None):
        cx, cy, view = cam if cam else self.camera(t)
        vh = view * H / W; lv = 0
        while lv < 3 and view / (2 ** (lv + 1)) >= W * 0.9: lv += 1
        s = 2 ** lv; idx, lines = self.idx_lv[lv], self.lines_lv[lv]
        x0, y0 = (cx - view / 2) / s, (cy - vh / 2) / s
        cw, ch = int(math.ceil(view / s)) + 3, int(math.ceil(vh / s)) + 3
        ix0, iy0 = int(math.floor(x0)), int(math.floor(y0))
        hh, ww = idx.shape
        sub = np.zeros((ch, cw), np.uint16)
        sx0, sy0, sx1, sy1 = max(0, ix0), max(0, iy0), min(ww, ix0 + cw), min(hh, iy0 + ch)
        if sx1 > sx0 and sy1 > sy0: sub[sy0 - iy0:sy1 - iy0, sx0 - ix0:sx1 - ix0] = idx[sy0:sy1, sx0:sx1]
        rgb = Image.fromarray(lut[sub]).convert("RGBA")
        rgb.alpha_composite(lines.crop((ix0, iy0, ix0 + cw, iy0 + ch)))
        fx, fy = x0 - ix0, y0 - iy0
        return rgb.resize((W, H), Image.BILINEAR, box=(fx, fy, fx + view / s, fy + vh / s)), (cx, cy, view)

    def _scene_at(self, t):
        """-> (name, prev_name, k_fade, whip_u) or None"""
        cur = None; prev = None
        for c in self.scene_cues:
            if c[0] <= t + (c[3] / 2 if c[2] == "whip" else 0): prev, cur = cur, c
        if not cur:     # before the first cue (t<0 sub-frames / motion-blur samples): use the first scene, never the old map
            if not self.scene_cues: return None
            cur = self.scene_cues[0]; return (cur[1], None, 1.0, None)
        if cur[2] == "fade" and prev and t < cur[0] + cur[3]:
            return (cur[1], prev[1], max(0.0, (t - cur[0]) / cur[3]), None)
        if cur[2] == "whip" and abs(t - cur[0]) < cur[3] / 2:
            return (cur[1] if t >= cur[0] else (prev[1] if prev else cur[1]), None, 1.0, (t - cur[0]) / cur[3])
        return (cur[1], None, 1.0, None)

    def _render_scene(self, scn, t, sx, sy, K):
        name, prev, kf, wu = scn
        seed = int(self.spec.get("seed", 0))
        if wu is not None:      # whip: background slides fast sideways (motion blur comes from the whip sub-frames)
            sx = sx + (wu * 2.2) * W * 0.9
        def _r(nm):
            if nm.startswith("pano_"):          # painted CC0 360° panorama with a real 3D camera (cbstudio/panos.py)
                from . import panos
                return panos.render(nm, sx, sy, K, t, seed)
            return scenes.render(nm, sx, sy, K, t, seed)
        fr = _r(name)
        if prev:
            fr = Image.blend(_r(prev), fr, ease("inout", kf))
        return fr

    def w2s(self, wx, wy, cam):
        cx, cy, view = cam; k = W / view
        return (wx - cx) * k + W / 2, (wy - cy) * k + H / 2

    def char_state(self, name, t, cam, others_x=None):
        c = self.chars[name]
        if c["vis"].at(t) < 0.5: return None
        size = c["size"].at(t)
        if size <= 0.005: return None
        anchor = c["anchor"].at(t)
        if anchor: x, y = self.w2s(anchor[0], anchor[1], cam)
        else: px, py = c["pos"].at(t); x, y = px * W, py * H
        y -= c["hop"].at(t) * H
        return x, y, size

    def _turn(self, name, t, face, amp_s, ph):
        ftl = self.face_tl.get(name)
        tgt = 0.62 * face
        if ftl:
            fi = min(len(ftl) - 1, max(0, int(round(t * self.fps))))
            cur = ftl[fi]; j = fi
            lim = int(0.3 * self.fps)
            while j > 0 and fi - j < lim and ftl[j - 1] == cur: j -= 1
            if j > 0 and fi - j < lim and ftl[j - 1] != cur:
                k = (fi - j) / (0.24 * self.fps)
                tgt = 0.62 * (ftl[j - 1] + (cur - ftl[j - 1]) * ease("back", min(1.0, k)))
            else: tgt = 0.62 * cur
        tgt += 0.2 * math.sin(2 * math.pi * 1.15 * t + ph) * min(1.0, amp_s * 3.0) + 0.14 * _sn(t * 0.23, _h(name) % 997 + 31)
        return round(max(-0.85, min(0.85, tgt)) * 50) / 50          # fine steps -> the face glides, no stepping

    def _hop_at(self, name, t):
        """syllable hops (agents G1/G3): rise 6-14 % of D in 2 frames@24 (ease-out), fall over 5 frames (ease-in),
        squash +1.5 % at take-off/landing, stretch at the top; hops >= 0.3 s apart, triggered by voice onsets."""
        if not hasattr(self, "_hops"): self._hops = {}
        if name not in self._hops:
            ev = []
            for (t0, env, who) in self.talk:
                if who != name or len(env) < 4: continue
                e = np.convolve(np.asarray(env, np.float32), np.ones(3) / 3, "same"); pk = float(e.max()) or 1.0
                last = -9.0
                for i in range(2, len(e) - 1):
                    tt = t0 + i / self.fps
                    if e[i] > 0.45 * pk and e[i - 2] < 0.6 * e[i] and tt - last >= 0.3:
                        ev.append((tt, 0.025 + 0.045 * min(1.0, e[i:i + 6].max() / pk))); last = tt
            strong = [a for (c0, c1, words, who) in self.captions if who == name for (w, a, b) in words
                      if (len(w) > 1 and w.strip(".,!?").isupper()) or w.endswith("!")]
            ev = [(te, A * (1.9 if any(abs(te - a) < 0.18 for a in strong) else 1.0)) for (te, A) in ev]
            self._hops[name] = ev
        z = 0.0; s = 0.0; R, F = 3 / 24, 7 / 24
        for (te, A) in self._hops[name]:
            dt = t - te
            if dt < -3 / 24 or dt > 0.6: continue
            # anticipation squash 2 fr -> stretch 2 fr -> settle 5 fr (H/W ~0.85 -> 1.05 -> 1.0), width kept constant
            A3, S3, T8 = 3 / 24, 3 / 24, 8 / 24
            if -A3 <= dt < 0: k = (dt + A3) / A3; s = min(s, -0.12 * (0.5 - 0.5 * math.cos(math.pi * k)))
            elif dt < S3: k = dt / S3; s = -0.12 + 0.17 * (0.5 - 0.5 * math.cos(math.pi * k))
            elif dt < S3 + T8: k = (dt - S3) / T8; s = 0.05 * math.cos(math.pi * k * 1.5) * (1 - k)
            if 0 <= dt < R: k = dt / R; z = max(z, A * (1 - (1 - k) ** 2))
            elif R <= dt < R + F: k = (dt - R) / F; z = max(z, A * (1 - k * k))
        return z, s

    def render_raw(self, t, shot_t=None):
        lut = self.build_lut(t)
        cam0 = self.camera(t)
        states = {n: self.char_state(n, t, cam0) for n in self.chars}
        sx, sy, K, fg, kind, su = self.shot_at(shot_t if shot_t is not None else t, states) if self.shots else (W / 2, H / 2, 1.0, None, "wide", 0)
        if self.spec.get("handheld"):     # frame study: camera never locks; 2-6 px/frame S-curves every 10-20 frames
            hk = float(self.spec["handheld"])
            sx += (math.sin(t * 1.9 + 0.7) * 0.6 + math.sin(t * 3.1 + 2.1) * 0.4) * W * 0.010 * hk / max(1.0, K) ** 0.5
            sy += (math.sin(t * 1.6 + 1.3) * 0.6 + math.sin(t * 2.7 + 0.4) * 0.4) * W * 0.007 * hk / max(1.0, K) ** 0.5
            for (t0, t1, amp) in self.cam_shakes:      # shakes also move the painted-scene camera (random every frame)
                if t0 <= t < t1:
                    k_ = 1 - (t - t0) / (t1 - t0); rr = np.random.default_rng(int(t * self.fps))
                    sx += rr.uniform(-1, 1) * amp * W * 0.06 * k_; sy += rr.uniform(-1, 1) * amp * W * 0.06 * k_
        cam = (cam0[0] + (sx - W / 2) * cam0[2] / W, cam0[1] + (sy - H / 2) * cam0[2] / W, cam0[2] / K)
        self._sh = (sx, sy, K)
        scn = self._scene_at(t)
        if scn:
            frame = self._render_scene(scn, t, sx, sy, K)
        else:
            frame, cam = self.render_map(t, lut, cam)
        base_dof = float(self.spec.get("bg_blur", 0.0))
        if K > 1.2 or base_dof > 0:     # depth of field: background soft behind the characters (stronger in close-ups)
            rad = max(base_dof * W / 1080, min(9.0, 4.5 * (K - 1.0)) if K > 1.2 else 0.0)
            small = frame.resize((W // 3, H // 3), Image.BILINEAR).filter(ImageFilter.GaussianBlur(rad / 3))
            frame = small.resize((W, H), Image.BILINEAR)
        ball.LIT = bool(self.spec.get("ball_style") == "lit"); _TITLE_COMIC[0] = self.spec.get("caption_style") == "comic"
        if self.spec.get("bg_grade"): frame = _bg_grade(frame, self.spec["bg_grade"])
        self._atk = None
        if self.spec.get("atmos") and scn:
            from . import atmos
            nm = scn[0]
            kind = next((v for k, v in (("stage", "stage"), ("festival", "stage"), ("night", "city_night"), ("tokyo", "city_night"),
                                        ("nyc", "city_day"), ("city", "city_day"), ("desert", "desert"), ("outback", "desert"),
                                        ("snow", "snow"), ("iceland", "snow"), ("space", "space"), ("moon", "space"), ("beach", "beach"),
                                        ("harbour", "beach"), ("meadow", "meadow")) if k in nm), "default")
            self._atk = (kind, (sx - W / 2, sy - H / 2, K))
            frame = atmos.apply_back(frame, t, kind, W, H, seed=int(self.spec.get("seed", 0)), cam=self._atk[1], strength=float(self.spec["atmos"]))
        if not scn: self._draw_overlays(frame, t, cam)
        nv = self.night.at(t)
        if nv > 0.01:                 # night: deep-blue grade + stars over the map (characters stay bright)
            frame.alpha_composite(Image.new("RGBA", (W, H), (8, 12, 40, int(200 * nv))))
            frame.alpha_composite(_stars(int(255 * nv)))
        def T_(s): return ((s[0] - sx) * K + W / 2, (s[1] - sy) * K + H / 2, s[2] * K) if s else None
        if scn and str(scn[0]).startswith("pano_") and self.spec.get("ball_style") == "lit":
            # characters STAND on the 3D floor: their feet are pinned to a world direction of the panorama, so camera pans/zooms move
            # them exactly like the floor under them (no sliding sticker). Layout space = the neutral wide camera.
            from . import panos
            c0 = panos.camera(scn[0], W / 2, H / 2, 1.0, t); c1 = panos.camera(scn[0], sx, sy, K, t)
            f0 = (W / 2) / math.tan(math.radians(c0[2]) / 2); f1 = (W / 2) / math.tan(math.radians(c1[2]) / 2)
            def _pin(s):
                if not s: return None
                D0 = s[2] * U; fx, fy = s[0], s[1] + D0 * 0.47
                lon, lat = _pano_s2w(fx, fy, c0, f0)
                pr = _pano_w2s(lon, lat, c1, f1)
                if pr is None: return None
                sc = f1 / f0
                return (pr[0], pr[1] - D0 * sc * 0.47, s[2] * sc)
            states = {n: _pin(s) for n, s in states.items()}
        else:
            states = {n: T_(s) for n, s in states.items()}
        drawn = sorted([(s[1], n) for n, s in states.items() if s], key=lambda z: z[0])
        if fg and fg in states and states[fg]:      # foreground (over-the-shoulder) character is drawn last
            drawn = [d for d in drawn if d[1] != fg] + [(states[fg][1], fg)]
        positions = {}
        shadow_layer = None
        LIT_ = self.spec.get("ball_style") == "lit"
        env_rgb = np.asarray(frame.convert("RGB").resize((4, 4), Image.BOX), np.float32).reshape(-1, 3).mean(0) if LIT_ else None
        for (_, name) in drawn:
            c = self.chars[name]; x, y, size = states[name]
            if LIT_:      # never a sticker: each character wanders/weight-shifts on its own non-repeating noise
                sd = _h(name) % 997
                x += _sn(t * 0.33, sd) * size * U * 0.10 * (1.0 if name != fg else 0.4)
                y += _sn(t * 0.27, sd + 7) * size * U * 0.025
                P = _acting(c, t)                       # body acting follows the line's emotion (smoothed over 0.3 s)
                size *= P["scale"]
                x += math.sin(t * 6.283 * 11 + sd) * P["tremble"] * size * U
            amp = 0.0
            for (t0, env, who) in self.talk:
                if who == name and t0 <= t < t0 + len(env) / self.fps:
                    amp = float(env[min(len(env) - 1, int((t - t0) * self.fps))])
            # smooth "alive" motion (owner: must breathe and move while talking, but never jitter):
            # heavy low-pass of the voice envelope -> slow bounce / sway; breathing; all continuous in time
            amp_s = 0.0
            for (t0, env, who) in self.talk:
                if who == name and t0 - 0.2 <= t < t0 + len(env) / self.fps + 0.25:
                    ks = [int((t - t0) * self.fps) + o for o in range(-9, 10, 3)]
                    amp_s = max(amp_s, sum(float(env[k]) for k in ks if 0 <= k < len(env)) / len(ks))
            ph = (_h(name) % 628) / 100.0
            breath = math.sin(2 * math.pi * 0.32 * t + ph)
            bob = math.sin(t * 2.3 + _h(name) % 7) * 0.004 * H * min(K, 1.4) - amp_s * 0.018 * size * U * (0.6 + 0.4 * math.sin(2 * math.pi * 1.9 * t + ph))
            alive = 0.016 * breath + 0.022 * amp_s * math.sin(2 * math.pi * 1.9 * t + ph + 0.8)
            imp = 0.0
            for (ti, who, a, f, d) in self.impulses:
                if who == name: imp += spring(t - ti, a, f, d)
            imp = max(-0.4, min(0.5, imp)) / max(1.0, K) ** 1.3          # impact springs: calmer in close-ups
            sq = 1 + imp + alive / max(1.0, K) ** 0.4                    # breathing/talk stays visible in close-ups
            if self.spec.get("talk_style") == "hop":                      # frame study: hops on stressed syllables, no sine bob
                hz, hsq = self._hop_at(name, t)
                Pb = _acting(c, t)["bounce"] if self.spec.get("ball_style") == "lit" else 1.0
                bob = -hz * size * U * Pb; sq = 1 + imp + hsq * Pb
            jx = 0.0
            for (t0, t1, who, a) in self.shakes:
                if who == name and t0 <= t < t1: jx += math.sin(t * 75) * a * W * K
            # velocity lean (secondary motion)
            prev = T_(self.char_state(name, t - 1 / self.fps, cam0))
            vx = ((x - prev[0]) if prev else 0.0) / max(K, 1)
            lean = max(-14, min(14, -vx * 0.35)) / max(1.0, K)
            face = c["face"].at(t)
            if face == "auto":
                ftl = self.face_tl.get(name)
                face = ftl[min(len(ftl) - 1, max(0, int(round(t * self.fps))))] if ftl else 1
            else: face = {"left": -1, "right": 1, "front": 0}.get(face, 1)
            if self.spec.get("ball_style") == "lit":       # pseudo-3D: smooth eased turns (overshoot) + small turns while talking
                face = self._turn(name, t, face, amp_s, ph)
            emo = c["emo"].at(t)
            if emo not in ("closed", "dead", "happy") and any(0 <= t - b < 0.11 for b in self._blinks[name]): emo = "closed"
            Df = max(8.0, min(2400.0, size * U))          # exact (float) on-screen size -> smooth zooms, no 2 px steps
            D = int(Df)
            Dq = D if D <= 360 else min(900, int(math.ceil(D / 24.0) * 24))   # raster size (cache hits); final scale is exact
            mouth = None
            if c["cfg"].get("mouth", self.spec.get("mouths", True)):
                tl = self.mouth_tl.get(name)
                vis = tl[min(len(tl) - 1, max(0, int(round(t * self.fps))))] if tl else None
                mouth = vis or lipsync.REST.get(c["emo"].at(t), "line")
            look = (round(face * 0.8, 1), 0.0)          # pupils look toward the character being addressed
            spr, pad = ball.render_ball(c["flagT"].at(t), Dq, emo, face, c["cfg"].get("shape", "ball"), c["acc"].at(t), look, mouth)
            lit = self.spec.get("ball_style") == "lit"
            if lit:
                P = _acting(c, t)
                br = math.sin(6.283 * P["bf"] * t + ph) * 0.7 + _sn(t * 0.4, _h(name) % 997 + 5) * 0.3
                sq *= 0.94 * P["hscale"] * (1 + P["breath"] * br)              # visible chest breathing, emotion-dependent
            if abs(sq - 1) > 0.004:                       # squash at raster scale (big -> rounding invisible)
                if lit: spr = spr.resize((spr.width, max(1, round(spr.height * sq))), Image.BICUBIC)   # width constant, bottom fixed
                else: spr = spr.resize((max(1, round(spr.width / math.sqrt(sq))), max(1, round(spr.height * sq))), Image.BICUBIC)
            talk_face = c["face"].at(t)
            if lit:
                sd = _h(name) % 997
                fs = 1 if face >= 0 else -1
                spr = _plasticine(spr, pad, t, sd, sq, amp_s, lean_px=Dq * (P["lean"] * fs * (0.5 + amp_s) + 0.05 * _sn(t * 0.45, sd + 3)),
                                  wob_amp=P["wob"])
                spr = _env_tint(spr, env_rgb, 0.03)          # flag colours stay true (owner 2026-12-01)
                rot = c["rot"].at(t) + lean * 0.5 + 2.2 * _sn(t * 0.6, sd + 11) * (0.4 + amp_s)
            else:
                rot = c["rot"].at(t) + lean + amp_s * 3.2 * math.sin(2 * math.pi * 0.9 * t + ph) + 1.2 * math.sin(2 * math.pi * 0.21 * t + ph)
            if abs(rot) > 0.4: spr = spr.rotate(-rot, Image.BICUBIC, expand=True)
            f_ = Df / Dq
            hop = 0.0
            cxp, cyp = x + jx, y + bob - hop
            if self.spec.get("ball_style") == "lit": cyp += D * (1 - sq) * 0.5     # keep the bottom on the ground
            if self.spec.get("ball_style") == "lit" and name == fg and K > 1.3:     # blurred foreground blocker (sigma ~18-23 px)
                spr = spr.filter(ImageFilter.GaussianBlur(max(2, D * 0.025)))
            # soft contact shadow (depth), stays on the "ground" while the ball hops
            gy = y + bob + D * 0.47
            hopk = 1 - min(1, c["hop"].at(t) * 6)
            sw_, sh_ = (int(D * 0.95 * (0.6 + 0.4 * hopk)), int(D * 0.07 * (0.6 + 0.4 * hopk))) if self.spec.get("talk_style") == "hop" else (int(D * 0.75 * (0.6 + 0.4 * hopk)), int(D * 0.14 * (0.6 + 0.4 * hopk)))
            if shadow_layer is None: shadow_layer = Image.new("L", (W, H), 0)
            ImageDraw.Draw(shadow_layer).ellipse([x + jx - sw_ / 2 + D * 0.06, gy - sh_ / 2, x + jx + sw_ / 2 + D * 0.06, gy + sh_ / 2], fill=int(70 * (0.5 + 0.5 * hopk)))
            if self.spec.get("ball_style") == "lit":       # contact occlusion: dark, tight, right under the body -> it STANDS on the floor
                ao_w, ao_h = D * 0.62 * (0.5 + 0.5 * hopk), D * 0.045 * (0.5 + 0.5 * hopk)
                ImageDraw.Draw(shadow_layer).ellipse([x + jx - ao_w / 2, gy - ao_h / 2 - D * 0.01, x + jx + ao_w / 2, gy + ao_h / 2 - D * 0.01],
                                                     fill=int(165 * hopk))
            wf, hf = spr.width * f_, spr.height * f_
            bxf = cxp - wf / 2; byf = cyp - hf / 2 - pad * f_ * sq / 2
            bx, by = math.floor(bxf), math.floor(byf)
            fx, fy = bxf - bx, byf - by                  # sub-pixel placement: characters glide with the camera (no 1 px ticks)
            spr = spr.transform((int(math.ceil(wf + fx)) + 1, int(math.ceil(hf + fy)) + 1), Image.AFFINE,
                                (1 / f_, 0, -fx / f_, 0, 1 / f_, -fy / f_), resample=Image.BILINEAR)
            pad = int(pad * f_)
            if name == fg and K > 1.3: spr = spr.filter(ImageFilter.GaussianBlur(min(10, 3.5 * K)))   # OTS foreground out of focus
            speed = abs(vx) + (abs(y - prev[1]) if prev else 0.0)
            positions[name] = (cxp, cyp, D, (bx, by, spr), dict(face=face, amp=amp, speed=speed, hopk=hopk, sq=sq))
        if shadow_layer is not None:
            sh = shadow_layer.filter(ImageFilter.GaussianBlur(10))
            frame.paste(Image.new("RGBA", (W, H), (0, 0, 0, 255)), (0, 0), sh)
        for (t0, t1, a, b) in self.ropes:     # tug-of-war rope between two characters
            if t0 <= t < t1 and a in positions and b in positions:
                (xa, ya, Da), (xb, yb, Db) = positions[a][:3], positions[b][:3]
                dr = ImageDraw.Draw(frame); sag = 18 + 10 * math.sin(t * 6)
                pts = [(xa + (xb - xa) * k / 20, ya + Da * 0.15 + (yb - ya + (Db - Da) * 0.15) * k / 20 + math.sin(math.pi * k / 20) * sag) for k in range(21)]
                dr.line(pts, fill=(25, 15, 5, 255), width=22); dr.line(pts, fill=(196, 140, 70, 255), width=14)
        for p in self.props:          # scenery props sit BEHIND the characters
            if p["t0"] <= t < p["t1"] and "to" not in p and not (isinstance(p.get("at"), str) and not str(p.get("at")).startswith("@")):
                self._draw_prop(frame, p, t, positions, cam)
        for (_, name) in drawn:
            cxp, cyp, D, (bx, by, spr), ex = positions[name]
            c = self.chars[name]; noLimbs = c["cfg"].get("limbs") is False
            if not noLimbs and not (name == fg and K > 1.3) and self.spec.get("ball_style") != "lit":
                limbs.draw_feet(frame, cxp, cyp + D * (ex["sq"] - 1) * 0.5, D, c["flagT"].at(t), t, ex["speed"], ex["hopk"], _paste_clip)
            if self.spec.get("ball_style") == "lit" and getattr(self, "_atk", None) and self._atk[0] == "stage" and name != fg and not str(self._scene_at(t)[0] if self._scene_at(t) else "").startswith("pano_"):
                refl = spr.transpose(Image.FLIP_TOP_BOTTOM)
                g = np.linspace(0.22, 0.0, refl.height, dtype=np.float32) ** 1.4
                al = (np.asarray(refl.getchannel("A"), np.float32) * g[:, None]).astype(np.uint8)
                refl.putalpha(Image.fromarray(al)); refl = refl.filter(ImageFilter.GaussianBlur(max(1, D * 0.012)))
                _paste_clip(frame, refl, bx, by + spr.height - int(D * 0.06))
            _paste_clip(frame, spr, bx, by)
            if not noLimbs and not (name == fg and K > 1.3):
                limbs.draw_hands(frame, cxp, cyp, D, c["flagT"].at(t), ex["face"], c["gest"], t, ex["amp"], _h(name) % 11,
                                 c["held"].at(t), _paste_clip, _emoji)
        for (t0, t1, who, text) in self.labels:
            if t0 <= t < t1 and who in positions:
                x, y, D = positions[who][:3]
                a = min(1, (t - t0) / 0.2, (t1 - t) / 0.25)
                _label(frame, text, x, y + D * 0.62 + 34, a)
        self._draw_particles(frame, t, positions, cam)
        for (t0, t1, who, kind) in self.marks:
            if t0 <= t < t1 and who in positions:
                x, y, D = positions[who][:3]
                k = min(1, (t - t0) / 0.15); ms = max(4, int(D * 0.36 * ease("back", k)))
                wob = math.sin((t - t0) * 12) * 4
                _paste_clip(frame, ball.mark_image(kind, ms), int(x + D * 0.3 - ms / 2 + wob), int(y - D * 0.66 - ms / 2))
        for p in self.props:          # flying / character-held props in FRONT
            if p["t0"] <= t < p["t1"] and ("to" in p or (isinstance(p.get("at"), str) and not str(p.get("at")).startswith("@"))):
                self._draw_prop(frame, p, t, positions, cam)
        if self._atk and self._atk[0] == "stage" and self.spec.get("ball_style") == "lit":
            lay = Image.new("RGBA", (W, H), (0, 0, 0, 0)); dl = ImageDraw.Draw(lay)
            off = -(self._atk[1][0]) * 1.6
            for i in range(9):
                hx = (i * W / 6.5 + off + (i % 3) * 37) % (W * 1.45) - W * 0.2
                hr = W * (0.085 + 0.02 * ((i * 7) % 3)); hy = H * 1.0 - hr * 0.55 + (i % 2) * hr * 0.25
                dl.ellipse([hx - hr, hy - hr, hx + hr, hy + hr * 1.6], fill=(14, 8, 10, 235))
            frame.alpha_composite(lay.filter(ImageFilter.GaussianBlur(W * 0.018)))
        if self._atk:
            from . import atmos
            avoid = [(v[0], v[1] - v[2] * 0.05, v[2] * 0.45) for v in positions.values()]
            kind_f = {"base": self._atk[0], "filter": {"mul": (1.0, 1.0, 1.0), "lift": (0, 0, 0), "contrast": 1.0},
                      "bloom": {"threshold": 0.92, "amount": 0.06}}          # no colour filter over the characters: true flag colours
            frame = atmos.apply_front(frame, t, kind_f, W, H, seed=int(self.spec.get("seed", 0)), cam=self._atk[1],
                                      strength=float(self.spec["atmos"]), avoid=avoid)
            if frame.mode != "RGBA": frame = frame.convert("RGBA")
        return frame, positions, cam

    def needs_blur(self, t):
        if any(t0 <= t < t1 for (t0, t1) in self.whips): return 3
        a, b = self.camera(t), self.camera(t + 1 / self.fps)
        speed = math.hypot(a[0] - b[0], a[1] - b[1]) * W / a[2] + abs(a[2] - b[2]) / a[2] * W
        cs = 0.0
        cam = a
        for n in self.chars:
            s0, s1 = self.char_state(n, t, cam), self.char_state(n, t + 1 / self.fps, cam)
            if s0 and s1: cs = max(cs, math.hypot(s0[0] - s1[0], s0[1] - s1[1]))
        m = max(speed, cs)
        return 3 if m > 9 else (2 if m > 4 else 1)

    def render_frame(self, fi):
        t = fi / self.fps
        n = self.needs_blur(t)
        if n == 1:
            frame, positions, cam = self.render_raw(t)
        else:   # 180° shutter motion blur: average sub-frames
            acc = None
            for k in range(n):
                dt = (k / (n - 1) - 0.5) * 0.5 / self.fps
                f, positions, cam = self.render_raw(t + dt, shot_t=t)
                a = np.asarray(f.convert("RGB"), np.float32)
                acc = a if acc is None else acc + a
            frame = Image.fromarray((acc / n).astype(np.uint8)).convert("RGBA")
        for b in self.booms:
            if 0 <= t - b["t"] < 2.2: _draw_boom(frame, t - b["t"], b)
        frame = _post_grade(frame, t, self.grades, float(self.spec.get("bloom", 0.0)), float(self.spec.get("punch_grade", 0.0)))
        if self.spec.get("ball_style") == "lit":
            for (w0, w1) in self.whips:                # frame study: whip = strong horizontal box blur (up to ~55 % of width) + ghosts
                if w0 <= t < w1:
                    k = 1 - abs((t - (w0 + w1) / 2) / ((w1 - w0) / 2))
                    if k > 0.05:
                        sw = max(8, int(W / (1 + 40 * k)))
                        frame = frame.resize((sw, H), Image.BOX).resize((W, H), Image.BILINEAR)
            if self.spec.get("bottom_vignette"):      # separate bottom-only darkening layer over the whole frame
                frame = _bottom_vig(frame, float(self.spec["bottom_vignette"]))
        for (t0, t1, col) in self.flashes:
            if t0 <= t < t1:
                if self.spec.get("ball_style") == "lit" and t - t0 < 2 / 24:     # hard 2-frame white flash
                    frame.alpha_composite(Image.new("RGBA", (W, H), col + (255,)))
                elif self.spec.get("ball_style") != "lit":
                    frame.alpha_composite(Image.new("RGBA", (W, H), col + (int(200 * (1 - (t - t0) / (t1 - t0))),)))
        frame.alpha_composite(_vignette())
        for (t0, t1, txt, yy, sz, colr) in self.texts:
            if t0 <= t < t1:
                k_in, k_out = min(1, (t - t0) / 0.22), min(1, (t1 - t) / 0.18)
                _title(frame, txt, yy * H - (1 - ease("back", k_in)) * 60, sz, colr, min(k_in * 3, k_out * 3, 1), t - t0)
        if self.spec.get("captions", True):
            for (t0, t1, words, who) in self.captions:
                if t0 <= t < t1:
                    if self.spec.get("caption_style") == "comic": _comic_caption(frame, words, t)
                    else: _word_caption(frame, words, t, H * float(self.spec.get("caption_y", 0.70)), who == self.spec.get("main"))
        return frame.convert("RGB")

    def _draw_particles(self, frame, t, positions, cam):
        d = ImageDraw.Draw(frame)
        for p in self.bursts:
            dt = t - p["t"]; life = 1.4 if p.get("kind") == "confetti" else 0.75
            if dt < 0 or dt > life * (2.2 if p.get("kind") == "confetti" else 1): continue
            if "world" in p: ox, oy = self.w2s(*p["world"], cam); D = 120
            elif "char" in p and p["char"] in positions: ox, oy, D = positions[p["char"]][:3]
            elif "at" in p:
                sx_, sy_, K_ = getattr(self, "_sh", (W / 2, H / 2, 1.0))
                ox, oy, D = (p["at"][0] * W - sx_) * K_ + W / 2, (p["at"][1] * H - sy_) * K_ + H / 2, 300 * K_
            else: continue
            rng = np.random.default_rng(p["seed"]); kind = p.get("kind", "stars"); n = int(p.get("n", 10))
            for i in range(n):
                ang = rng.uniform(0, 2 * math.pi); sp = rng.uniform(0.6, 1.4)
                if kind == "confetti":
                    x = rng.uniform(0, W) + math.sin(dt * 3 + i) * 30; y = -40 + dt * rng.uniform(380, 700)
                    col = [(232, 60, 60), (255, 255, 255), (60, 90, 220), (255, 210, 60)][i % 4]
                    s = 14; a = dt * 8 + i
                    pts = [(x + math.cos(a + q * math.pi / 2) * s * (1 if q % 2 else 0.5), y + math.sin(a + q * math.pi / 2) * s * (1 if q % 2 else 0.5)) for q in range(4)]
                    d.polygon(pts, fill=col + (255,)); continue
                k = dt / life; fade = 1 - k
                if kind == "stars":
                    r = D * (0.55 + 0.5 * ease("out", k)) * sp
                    x, y = ox + math.cos(ang) * r, oy + math.sin(ang) * r * 0.8 - D * 0.1
                    s = D * 0.07 * fade * sp
                    star = [(x + math.cos(a * math.pi / 4) * (s if a % 2 == 0 else s * 0.35), y + math.sin(a * math.pi / 4) * (s if a % 2 == 0 else s * 0.35)) for a in range(8)]
                    d.polygon(star, fill=(255, 235, 90, int(255 * fade)), outline=(0, 0, 0, int(255 * fade)))
                elif kind == "dust":
                    r = D * (0.4 + 0.5 * ease("out", k)) * sp
                    x, y = ox + math.cos(ang) * r, oy + D * 0.42 + abs(math.sin(ang)) * r * 0.15
                    s = D * 0.06 * (0.6 + k) * sp
                    d.ellipse([x - s, y - s, x + s, y + s], fill=(235, 230, 220, int(170 * fade)))
                elif kind == "snow":
                    x = ox + (rng.uniform(-1, 1) * D * 1.2) + math.sin(dt * 3 + i) * 10
                    y = oy - D * 0.9 + (dt * rng.uniform(120, 220) + rng.uniform(0, D * 0.3)) % (D * 1.6)
                    s = rng.uniform(4, 9)
                    d.ellipse([x - s, y - s, x + s, y + s], fill=(255, 255, 255, int(230 * min(1, fade * 2))))
                elif kind == "bubbles":
                    x = ox + rng.uniform(-0.4, 0.4) * D + math.sin(dt * 5 + i) * 8
                    y = oy - D * 0.3 - dt * rng.uniform(150, 260)
                    s = rng.uniform(6, 16) * (0.6 + 0.4 * k)
                    d.ellipse([x - s, y - s, x + s, y + s], outline=(230, 245, 255, int(255 * fade)), width=3)
                elif kind == "lava":
                    r_ = D * 0.9 * ease("out", k) * sp
                    x = ox + math.cos(ang) * r_ * 0.6; y = oy - abs(math.sin(ang)) * r_ + dt * dt * 500
                    s = 9 * fade + 2
                    d.ellipse([x - s, y - s, x + s, y + s], fill=(255, int(120 + 100 * fade), 30, int(255 * fade)))
                elif kind == "spark":
                    r = D * 0.5 * ease("out", k) * sp
                    x, y = ox + math.cos(ang) * r, oy + math.sin(ang) * r
                    s = 7 * fade + 1
                    col = tuple(min(255, v + 90) for v in p.get("color", (255, 255, 255)))
                    d.ellipse([x - s, y - s, x + s, y + s], fill=col + (int(230 * fade),))

    def _draw_prop(self, frame, p, t, positions, cam):
        sx_, sy_, K_ = getattr(self, "_sh", (W / 2, H / 2, 1.0))
        TS = lambda x, y: ((x - sx_) * K_ + W / 2, (y - sy_) * K_ + H / 2)
        size = int(float(p.get("size", 0.18)) * U * (K_ if not (isinstance(p.get("at"), str) and p.get("at") in positions) else 1.0))
        k = ease("back", min(1, (t - p["t0"]) / 0.25)); s = max(4, min(1800, int(size * k)))
        img = _emoji(p["emoji"], s) if "emoji" in p else Image.open(os.path.join(self.base, p["image"])).convert("RGBA").resize((s, s))
        rot = p.get("rot", 0) + math.sin((t - p["t0"]) * 3) * p.get("wobble", 6)
        img = img.rotate(rot, Image.BICUBIC, expand=True)
        at = p.get("at", [0.5, 0.5])
        if isinstance(at, str) and at in positions:
            x, y, D = positions[at][:3]; ox, oy = p.get("offset", [0.55, 0.0]); x += ox * D; y += oy * D
        elif isinstance(at, str): x, y = self.w2s(*self.point(at.lstrip("@")), cam)
        else: x, y = TS(at[0] * W, at[1] * H)
        if "to" in p:
            u = ease("inout", min(1, (t - p["t0"]) / float(p.get("fly", p["t1"] - p["t0"]))))
            to = p["to"]
            tx, ty = (positions[to][0], positions[to][1]) if isinstance(to, str) and to in positions else TS(to[0] * W, to[1] * H)
            x, y = x + (tx - x) * u, y + (ty - y) * u - math.sin(u * math.pi) * H * 0.08
        _paste_clip(frame, img, int(x - img.width / 2), int(y - img.height / 2))

    # ---------------- audio ----------------
    def mix_audio(self, path):
        n = int((self.duration + 0.3) * tts.SR)
        mix = np.zeros((2, n), np.float32)
        voice_mask = np.zeros(n, np.float32)
        def pan_of(p, t):
            if isinstance(p, str):
                c = self.chars.get(p)
                if c:
                    st = self.char_state(p, t, self.camera(t))
                    return ((st[0] / W) - 0.5) * 0.5 if st else 0.0
                return 0.0
            return float(p)
        for (t0, env, who) in self.talk:
            i = int(t0 * tts.SR); voice_mask[i:i + len(env) * tts.SR // self.fps] = 1
        if self.spec.get("sound_pack") == "v2":   # same moving average as below, computed with a cumulative sum (seconds instead of minutes)
            w = int(0.25 * tts.SR); c = np.concatenate([[0.0], np.cumsum(voice_mask, dtype=np.float64)])
            i = np.arange(n); a0 = np.clip(i - w // 2, 0, n); a1 = np.clip(i - w // 2 + w, 0, n)
            duck = ((c[a1] - c[a0]) / (0.25 * tts.SR)).astype(np.float32)
        else:
            duck = np.convolve(voice_mask, np.ones(int(0.25 * tts.SR)) / (0.25 * tts.SR), "same")
        for item in self.audio:
            t, a, g, p = item[:4]; is_voice = len(item) > 4
            i = int(t * tts.SR); j = min(n, i + len(a))
            if i >= n or j <= i: continue
            pn = max(-1, min(1, pan_of(p, t)))
            l, r = math.cos((pn + 1) * math.pi / 4) * 1.414, math.sin((pn + 1) * math.pi / 4) * 1.414
            seg = a[:j - i] * g
            if is_voice:   # every line levelled to the same loudness (dialogue always on top)
                act = seg[np.abs(seg) > 0.01]
                if len(act): seg = seg * (10 ** (-15.5 / 20) / (np.sqrt(np.mean(act ** 2)) + 1e-9))
                seg = np.clip(seg, -0.98, 0.98)
            else:
                seg = seg * (1 - 0.35 * np.clip(duck[i:j], 0, 1))   # SFX step back a little under dialogue
            mix[0, i:j] += seg * l; mix[1, i:j] += seg * r
        v2 = self.spec.get("sound_pack") == "v2"
        if v2: self._v2_beds(n, duck, mix)
        # scene ambience beds with 1.2 s crossfades (owner #20: background changes with the story)
        if self.amb_cues and not v2:
            cues = sorted(self.amb_cues, key=lambda c: c[0]) + [(n / tts.SR, None, 0.0)]
            for (ta, snd, vol), (tb, _, _) in zip(cues, cues[1:]):
                if snd is None: continue
                i0, i1 = int(ta * tts.SR), min(n, int((tb + 1.2) * tts.SR))
                L = i1 - i0
                if L <= 0: continue
                bed = np.tile(snd, L // len(snd) + 1)[:L] * vol
                env = np.ones(L); f = min(L, int(1.2 * tts.SR)); env[:f] = np.linspace(0, 1, f)
                tail = min(L, int(1.2 * tts.SR)); env[-tail:] *= np.linspace(1, 0, tail)
                bed = bed * env * (1 - 0.4 * np.clip(duck[i0:i1], 0, 1))
                mix[0, i0:i1] += bed; mix[1, i0:i1] += np.roll(bed, 613)
        for (tm, trk, vol) in self.music_tracks:
            i0 = int(tm * tts.SR); L = min(trk.shape[1], n - i0)
            if L > 0:
                g = vol * (1 - 0.65 * np.clip(duck[i0:i0 + L], 0, 1))
                env = np.ones(L); f = min(L, int(0.8 * tts.SR)); env[-f:] = np.linspace(1, 0, f)
                mix[:, i0:i0 + L] += trk[:, :L] * g * env
        if self.music_tracks and not self.music_cues:
            cues = [(0.0, "silence", 1.0)]
        else:
            cues = self.music_cues or [(0.0, self.spec.get("music_mood", "bouncy"), 1.0)]
        if self.spec.get("music_file"):
            mp = os.path.join(self.base, self.spec["music_file"]); tmp = path + ".m.wav"
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-stream_loop", "-1", "-i", mp, "-t", str(n / tts.SR), "-ac", "2", "-ar", str(tts.SR), tmp], check=True)
            import wave
            with wave.open(tmp) as wf: m = np.frombuffer(wf.readframes(wf.getnframes()), np.int16).astype(np.float32).reshape(-1, 2).T / 32768
            os.remove(tmp)
        elif self.spec.get("music_engine") == "orchestra" and not (v2 and self.spec.get("music_lib")):   # our own composed score, real GM instruments (no Content ID risk)
            from . import orchestra
            ms = [(tt, e) for (tt, e) in getattr(self, "orch_stings", []) if e in orchestra.STINGERS or e in orchestra.STINGER_ALIAS]
            m, info = orchestra.compose(cues, n / tts.SR, seed=int(self.spec.get("seed", 1)), stingers=ms,
                                        midi_out=path + ".score.mid")
        elif self.spec.get("music_lib"):       # licensed library (assets/audio_lib), attribution recorded for YouTube
            from . import musiclib
            mm, used = musiclib.compose(cues, n / tts.SR, seed=int(self.spec.get("seed", 1)), pack="v2" if v2 else None)
            m = mm.T
            self.music_used = used
            json.dump([{k: e.get(k) for k in ("id", "file", "licence", "attribution", "source")} for e in used],
                      open(path + ".music_used.json", "w"), indent=1)
            if not used: m, _ = music.compose(cues, n / tts.SR, seed=int(self.spec.get("seed", 1)))
        else:
            m, _ = music.compose(cues, n / tts.SR, seed=int(self.spec.get("seed", 1)))
        vol = float(self.spec.get("music_volume", 0.30))
        g = vol * (1 - 0.82 * np.clip(duck, 0, 1))
        k = min(m.shape[1], n)
        mix[:, :k] += m[:, :k] * g[:k]
        amb = self.spec.get("ambience")
        if v2: amb = None                      # pack v2: the spec-level bed was already mixed by _v2_beds
        if isinstance(amb, list):              # ambience from the licensed library by tags, e.g. ["crowd", "murmur"]
            from . import musiclib
            bed, e = musiclib.ambience(amb, n / tts.SR, int(self.spec.get("seed", 1)))
            if bed is not None:
                k = min(len(bed), n); mix[:, :k] += bed[:k].T * float(self.spec.get("ambience_volume", 0.12))
            amb = None
        if amb:
            a = sfx.get(amb); reps = n // len(a) + 1; bed = np.tile(a, reps)[:n] * float(self.spec.get("ambience_volume", 0.12))
            mix[0] += bed; mix[1] += np.roll(bed, 997)
        mix = np.tanh(mix * 0.9) / 0.9
        import wave
        with wave.open(path, "wb") as wf:
            wf.setnchannels(2); wf.setsampwidth(2); wf.setframerate(tts.SR)
            wf.writeframes((np.clip(mix.T, -1, 1) * 32767).astype(np.int16).tobytes())

    def _v2_beds(self, n, duck, mix):
        """sound pack v2 location beds (stereo).  Explicit ambience cues win; otherwise every scene gets the bed of its theme
        (sfx.scene_theme: pano_tokyo_station -> station, pano_courtroom -> courtroom ...).  Each bed is levelled to
        spec "ambience_db" (default -33 dBFS RMS, scaled by a cue's "vol" relative to 0.16), ducked about 6 dB under
        dialogue (dialogue sits at -15.5 dBFS RMS, so the bed is about 24-27 dB under it) and crossfaded 1.5 s at changes."""
        SR = tts.SR; target = float(self.spec.get("ambience_db", -33.0)); xf = 1.5
        cues = list(self.amb_cues)
        if not cues and self.spec.get("ambience") not in (None, "off"):
            a = self.spec.get("ambience"); snd = sfx.ambience_v2(a, int(self.spec.get("seed", 1)))
            if snd is not None: cues = [(0.0, snd, float(self.spec.get("ambience_volume", 0.16)))]
        if not cues and self.spec.get("ambience") != "off" and self.spec.get("auto_ambience", True):
            last = None
            for (tc, scene, _tr, _d) in sorted(self.scene_cues, key=lambda c: c[0]):
                th = sfx.scene_theme(scene)
                if th == last: continue
                last = th
                cues.append((tc, sfx.ambience_v2(th) if th else None, 0.16))
        self.v2_ambience_used = []
        cues = sorted(cues, key=lambda c: c[0]) + [(n / SR, None, 0.0)]
        for k, ((ta, snd, vol), (tb, _, _)) in enumerate(zip(cues, cues[1:])):
            if snd is None: continue
            i0, i1 = max(0, int(ta * SR)), min(n, int((tb + xf) * SR))
            L = i1 - i0
            if L <= 0: continue
            if snd.ndim == 1: snd = np.stack([snd, np.roll(snd, 613)], 1)
            off = (int(self.spec.get("seed", 1)) * 7919 + k * 104729) % max(1, len(snd))     # each scene starts somewhere else in the loop
            bed = np.tile(snd, (L // len(snd) + 2, 1))[off:off + L].T.astype(np.float32)
            r = float(np.sqrt(np.mean(bed ** 2)) + 1e-9)
            g = 10 ** ((target + 20 * np.log10(max(vol, 1e-3) / 0.16)) / 20) / r
            env = np.ones(L, np.float32); f = min(L, int(xf * SR)); env[:f] = np.linspace(0, 1, f)
            env[-f:] *= np.linspace(1, 0, f)
            mix[:, i0:i1] += bed * g * env * (1 - 0.5 * np.clip(duck[i0:i1], 0, 1))
            self.v2_ambience_used.append((round(ta, 2), round(tb, 2)))

    def render(self, out, preview=False, start=0.0, end=None):
        os.makedirs(os.path.dirname(os.path.abspath(out)) or ".", exist_ok=True)
        wav = out + ".audio.wav"; self.mix_audio(wav)
        f0 = int(start * self.fps); f1 = int((end or self.duration) * self.fps)
        enc = video_encoder(preview)
        cmd = ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(self.fps), "-i", "-",
               "-ss", str(start), "-t", str((f1 - f0) / self.fps), "-i", wav] + enc + [
               "-pix_fmt", "yuv420p", "-r", str(self.fps), "-c:a", "aac", "-b:a", "192k",
               "-af", MASTER, "-ar", "48000", "-movflags", "+faststart", out]
        p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
        t0 = time.time()
        global _EP; _EP = self
        import multiprocessing as mp
        workers = max(1, os.cpu_count() or 2)
        if "fork" in mp.get_all_start_methods():
            pool = mp.get_context("fork").Pool(workers)
        else:   # Windows: each worker rebuilds the episode from the JSON (TTS is cached, so this is quick)
            pool = mp.get_context("spawn").Pool(workers, initializer=_init_worker, initargs=(self.spec, self.base))
        with pool:
            for i, buf in enumerate(pool.imap(_render_worker, range(f0, f1), chunksize=4)):
                p.stdin.write(buf)
                if i % (self.fps * 5) == 0: print(f"  frame {i}/{f1 - f0}  ({time.time() - t0:.0f}s)", flush=True)
        p.stdin.close(); p.wait(); os.remove(wav)
        print(f"[done] {out}  {(f1 - f0) / self.fps:.1f}s in {time.time() - t0:.0f}s  encoder={enc[1]}")

# mastering chain: glue compression -> limiter -> loudness for phones (YouTube normalises to about -14 LUFS)
MASTER = "acompressor=threshold=-20dB:ratio=2.5:attack=8:release=120:makeup=2,alimiter=limit=0.93:attack=3:release=60,loudnorm=I=-13:TP=-1.0:LRA=9"

def _load_stereo(path):
    import wave, tempfile
    tmp = path + ".st.wav"
    if not os.path.exists(tmp):
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", path, "-ac", "2", "-ar", str(tts.SR), tmp], check=True)
    with wave.open(tmp) as wf:
        return np.frombuffer(wf.readframes(wf.getnframes()), np.int16).astype(np.float32).reshape(-1, 2).T / 32768

def _el_sound(prompt, dur=None, loop=False):
    from . import eleven
    mp3 = eleven.sfx(prompt, dur, loop=loop)
    st = _load_stereo(mp3)
    return st.mean(0).astype(np.float32)

_EP = None
def _render_worker(fi): return _EP.render_frame(fi).tobytes()
def _init_worker(spec, base):
    global _EP; _EP = Episode(spec, base)

_ENC = None
def video_encoder(preview=False):
    """Prefer NVIDIA NVENC (RTX laptop), fall back to libx264."""
    global _ENC
    if _ENC is None:
        ok = False
        try:
            r = subprocess.run(["ffmpeg", "-v", "error", "-f", "lavfi", "-i", "color=c=black:s=256x256:d=0.1", "-c:v", "h264_nvenc", "-f", "null", "-"], capture_output=True, timeout=20)
            ok = r.returncode == 0
        except Exception: pass
        _ENC = ok
    if _ENC: return ["-c:v", "h264_nvenc", "-preset", "p6", "-tune", "hq", "-rc", "vbr", "-cq", "18", "-b:v", "0", "-profile:v", "high"]
    return ["-c:v", "libx264", "-preset", "veryfast" if preview else "slow", "-crf", "18", "-profile:v", "high"]

# ---------------- drawing utils ----------------
def _radio(a):
    """walkie-talkie voice: band-pass 350-3200 Hz, light drive, faint static + a squelch click at both ends."""
    from scipy.signal import butter, sosfilt
    sos = butter(4, [350, 3200], btype="band", fs=tts.SR, output="sos")
    y = sosfilt(sos, a).astype(np.float32)
    y = np.tanh(y * 3.0) / np.tanh(3.0)
    y = y / (np.abs(y).max() + 1e-6) * 0.9
    noise = np.random.default_rng(len(a)).standard_normal(len(y)).astype(np.float32) * 0.012
    y = y + sosfilt(sos, noise).astype(np.float32)
    click = np.random.default_rng(1).standard_normal(int(0.06 * tts.SR)).astype(np.float32) * np.linspace(0.25, 0, int(0.06 * tts.SR))
    y[:len(click)] += click[:len(y)]
    return np.concatenate([y, click]).astype(np.float32)


def _paste_clip(frame, im, x, y):
    l, t = max(0, -x), max(0, -y); r, b = min(im.width, W - x), min(im.height, H - y)
    if r > l and b > t: frame.alpha_composite(im.crop((l, t, r, b)), (x + l, y + t))

_VIG = None
_ACT = {   # emotion -> body acting (breath amp, breath Hz, body scale, height, lean toward listener (frac D), tremble, hop bounce, clay wobble)
    "normal":    dict(breath=0.05, bf=0.32, scale=1.00, hscale=1.00, lean=0.03, tremble=0.000, bounce=1.0, wob=0.05),
    "happy":     dict(breath=0.06, bf=0.45, scale=1.02, hscale=1.03, lean=0.04, tremble=0.000, bounce=1.5, wob=0.07),
    "love":      dict(breath=0.06, bf=0.30, scale=1.02, hscale=1.02, lean=0.05, tremble=0.000, bounce=1.2, wob=0.06),
    "smug":      dict(breath=0.04, bf=0.25, scale=1.03, hscale=1.02, lean=-0.05, tremble=0.000, bounce=0.6, wob=0.04),
    "angry":     dict(breath=0.08, bf=0.70, scale=1.06, hscale=0.97, lean=0.09, tremble=0.006, bounce=1.4, wob=0.06),
    "surprised": dict(breath=0.05, bf=0.60, scale=1.03, hscale=1.07, lean=-0.03, tremble=0.003, bounce=1.2, wob=0.05),
    "shock":     dict(breath=0.06, bf=0.80, scale=1.04, hscale=1.09, lean=-0.06, tremble=0.008, bounce=1.3, wob=0.06),
    "scared":    dict(breath=0.07, bf=0.95, scale=0.92, hscale=0.95, lean=-0.07, tremble=0.012, bounce=0.7, wob=0.04),
    "sad":       dict(breath=0.04, bf=0.22, scale=0.96, hscale=0.92, lean=0.02, tremble=0.000, bounce=0.5, wob=0.03),
    "crying":    dict(breath=0.07, bf=0.55, scale=0.95, hscale=0.93, lean=0.00, tremble=0.006, bounce=0.6, wob=0.05),
    "closed":    dict(breath=0.04, bf=0.25, scale=1.00, hscale=0.99, lean=0.00, tremble=0.000, bounce=0.8, wob=0.04),
    "dead":      dict(breath=0.00, bf=0.20, scale=0.95, hscale=0.85, lean=0.00, tremble=0.000, bounce=0.2, wob=0.02),
}

def _acting(c, t):
    ps = [_ACT.get(c["emo"].at(t - d), _ACT["normal"]) for d in (0.0, 0.1, 0.2, 0.3)]
    return {k: sum(p[k] for p in ps) / len(ps) for k in ps[0]}


def _pano_s2w(x, y, cam, f):
    yaw, pitch, _ = cam
    X, Y, Z = x - (W - 1) / 2, y - (H - 1) / 2, f
    n = math.sqrt(X * X + Y * Y + Z * Z); rx, ry, rz = X / n, Y / n, Z / n
    cp, sp = math.cos(math.radians(pitch)), math.sin(math.radians(pitch))
    y2 = ry * cp - rz * sp; z2 = ry * sp + rz * cp
    return math.atan2(rx, z2) + math.radians(yaw), math.asin(max(-1.0, min(1.0, -y2)))


def _pano_w2s(lon, lat, cam, f):
    yaw, pitch, _ = cam
    dl = lon - math.radians(yaw)
    rx = math.cos(lat) * math.sin(dl); y2 = -math.sin(lat); z2 = math.cos(lat) * math.cos(dl)
    cp, sp = math.cos(math.radians(pitch)), math.sin(math.radians(pitch))
    ry = cp * y2 + sp * z2; rz = -sp * y2 + cp * z2
    if rz <= 0.05: return None
    return rx / rz * f + (W - 1) / 2, ry / rz * f + (H - 1) / 2


def _sn(t, seed):
    """smooth non-repeating noise in [-1, 1] (3 incommensurate sines, per-seed phases)."""
    r = (seed * 2654435761) & 0xffffffff
    p1, p2, p3 = (r % 628) / 100, ((r >> 10) % 628) / 100, ((r >> 20) % 628) / 100
    return (math.sin(t * 6.283 + p1) * 0.55 + math.sin(t * 6.283 * 1.618 + p2) * 0.3 + math.sin(t * 6.283 * 2.718 + p3) * 0.15)


def _plasticine(spr, pad, t, seed, sq, amp, lean_px=0.0, wob_amp=0.045):
    """squishy clay body: the top wobbles/sways while the bottom stays planted; squash bulges the middle (volume);
    talking adds a fast jiggle. Never a rigid sticker."""
    import cv2
    w, h = spr.size
    m = int(w * 0.12)
    a = np.zeros((h, w + 2 * m, 4), np.uint8); a[:, m:m + w] = np.asarray(spr)
    H2, W2 = a.shape[:2]
    yy, xx = np.mgrid[0:H2, 0:W2].astype(np.float32)
    body0 = pad / max(1, h)
    v = np.clip((yy / H2 - body0) / max(1e-3, 1 - body0), 0, 1)             # 0 = top of the body, 1 = bottom
    wob = _sn(t * 0.85, seed + 21)
    s = (1 + wob_amp * wob * (1 - v) ** 1.5
         + max(0.0, 1 - sq) * 0.55 * np.sin(np.pi * v)                       # squash -> belly bulges
         + 0.025 * amp * math.sin(t * 6.283 * 3.1 + seed) * np.sin(np.pi * v))
    dx = lean_px * (1 - v) ** 1.3
    cx = W2 / 2
    mapx = cx + (xx - cx - dx) / s
    out = cv2.remap(a, mapx, yy, cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=(0, 0, 0, 0))
    return Image.fromarray(out)          # stays centred (symmetric margin) -> no horizontal jitter


def _env_tint(spr, env, k):
    """scene light colours the character a little (no 'pasted sticker' look)."""
    if env is None: return spr
    a = np.asarray(spr, np.float32).copy()
    e = env / max(1.0, env.max())
    a[..., :3] = a[..., :3] * (1 - k) + a[..., :3] * e[None, None, :] * k + env[None, None, :] * (k * 0.25)
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


def _draw_boom(frame, dt, b):
    """cartoon explosion: white star burst (0-0.15 s) -> orange/yellow fireball (0-0.6 s) -> purple-grey smoke (0.3-2.2 s)."""
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    cx, cy = b["at"][0] * W, b["at"][1] * H; R = b["size"] * W
    rng = np.random.default_rng(b["seed"])
    if dt < 0.22:                                   # spikes
        k = dt / 0.22
        for i in range(14):
            a = i / 14 * 2 * math.pi + rng.uniform(-0.1, 0.1); r1 = R * (0.3 + 1.1 * k); r2 = r1 * rng.uniform(0.35, 0.6)
            p = [(cx + math.cos(a) * r1, cy + math.sin(a) * r1), (cx + math.cos(a + 0.12) * r2, cy + math.sin(a + 0.12) * r2),
                 (cx + math.cos(a - 0.12) * r2, cy + math.sin(a - 0.12) * r2)]
            d.polygon(p, fill=(255, 250, 210, int(255 * (1 - k))))
    if dt < 0.75:                                   # fireball blobs
        k = dt / 0.75; g = 1 - (1 - k) ** 3
        for i in range(9):
            a = rng.uniform(0, 2 * math.pi); off = R * 0.35 * g * rng.uniform(0.2, 1)
            x, y = cx + math.cos(a) * off, cy + math.sin(a) * off - R * 0.15 * g
            r = R * (0.35 + 0.45 * g) * rng.uniform(0.6, 1.0)
            al = int(255 * (1 - k) ** 0.7)
            d.ellipse([x - r, y - r, x + r, y + r], fill=(255, 120 + int(60 * (1 - k)), 30, al))
            d.ellipse([x - r * 0.6, y - r * 0.6, x + r * 0.6, y + r * 0.6], fill=(255, 225, 90, al))
    if 0.3 < dt < 2.2:                              # smoke puffs drifting up
        k = (dt - 0.3) / 1.9
        for i in range(10):
            a = rng.uniform(0, 2 * math.pi); off = R * (0.4 + 0.8 * k) * rng.uniform(0.3, 1)
            x, y = cx + math.cos(a) * off, cy + math.sin(a) * off * 0.6 - R * 0.9 * k
            r = R * (0.3 + 0.5 * k) * rng.uniform(0.6, 1.1)
            d.ellipse([x - r, y - r, x + r, y + r], fill=(78, 62, 96, int(200 * (1 - k) ** 1.3)))
    lay = lay.filter(ImageFilter.GaussianBlur(max(1, R / 60)))
    frame.alpha_composite(lay)


_BGV = {}
def _bg_grade(frame, g):
    """reference look (2026-12-01 pixel study): the BACKGROUND is darker, richer and vignetted so the pure-colour characters pop.
    Characters themselves are never graded: pure 255 whites, pure 0 outlines, full-saturation flag colours."""
    a = np.asarray(frame.convert("RGB"), np.float32) / 255.0
    m = a.mean(axis=2, keepdims=True)
    a = m + (a - m) * float(g.get("sat", 1.15))                   # richer colour
    a = 0.5 + (a - 0.5) * float(g.get("contrast", 1.12))          # more contrast
    a = a * float(g.get("dim", 0.82))                             # darker than the characters
    key = (W, H, float(g.get("vignette", 0.45)))
    if key not in _BGV:
        yy, xx = np.mgrid[0:H, 0:W]
        r = np.sqrt(((xx - W / 2) / (W / 2)) ** 2 + ((yy - H * 0.45) / (H / 2)) ** 2)
        _BGV[key] = (1 - key[2] * np.clip((r - 0.35) / 0.9, 0, 1) ** 1.6)[..., None].astype(np.float32)
    a = a * _BGV[key]
    return Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).convert("RGBA")


_GRADES = {"danger": (1.08, 0.42, 0.40, 0.92), "night": (0.55, 0.66, 1.05, 0.85), "gold": (1.10, 0.96, 0.62, 1.04),
           "cold": (0.82, 0.95, 1.12, 1.0), "ruin": None, "memory": None}

def _post_grade(frame, t, grades, bloom, punch):
    """mood grade (fades in/out) + bloom + contrast/saturation punch (reference study 2026-11-30)."""
    act = []
    for (t0, t1, name, fd) in grades:
        if t0 <= t < t1:
            a = min(1.0, (t - t0) / max(fd, 1e-3), (t1 - t) / max(fd, 1e-3)); act.append((name, a))
    if not act and bloom <= 0 and punch <= 0: return frame
    a = np.asarray(frame.convert("RGB"), np.float32) / 255.0
    if punch > 0:      # contrast S-curve + saturation + slight warmth
        m = a.mean(axis=2, keepdims=True)
        a = m + (a - m) * (1 + 0.35 * punch)
        a = 0.5 + (a - 0.5) * (1 + 0.18 * punch)
        a[..., 0] *= 1 + 0.03 * punch; a[..., 2] *= 1 - 0.03 * punch
    for name, k in act:
        if name == "ruin":
            g = a.mean(axis=2, keepdims=True); a = a * (1 - 0.75 * k) + g * 0.85 * 0.75 * k
        elif name == "memory":
            g = a.mean(axis=2, keepdims=True); sep = np.concatenate([g * 1.08, g * 0.98, g * 0.82], axis=2)
            a = a * (1 - 0.55 * k) + sep * 0.55 * k
            yy, xx = np.mgrid[0:a.shape[0], 0:a.shape[1]]
            r = np.sqrt(((xx - a.shape[1] / 2) / (a.shape[1] / 2)) ** 2 + ((yy - a.shape[0] / 2) / (a.shape[0] / 2)) ** 2)
            edge = np.clip((r - 0.62) / 0.45, 0, 1)[..., None] * k
            a = a * (1 - edge) + edge
        else:
            gr = _GRADES.get(name)
            if gr: mul = np.array(gr[:3], np.float32); a = a * (1 - k) + a * mul * gr[3] * k
    if bloom > 0:
        img = Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8))
        small = img.resize((W // 4, H // 4), Image.BILINEAR)
        s = np.asarray(small, np.float32) / 255.0
        hi = np.clip((s - 0.72) / 0.28, 0, 1) * s
        hi_img = Image.fromarray((hi * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(W / 160)).resize((W, H), Image.BILINEAR)
        hb = np.asarray(hi_img, np.float32) / 255.0
        a = 1 - (1 - a) * (1 - hb * bloom)      # screen blend
    return Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).convert("RGBA")


_BV = {}
def _bottom_vig(frame, s):
    key = (W, H, s)
    if key not in _BV:
        y = np.linspace(0, 1, H, dtype=np.float32)
        m = 1 - s * np.clip((y - 0.45) / 0.55, 0, 1) ** 1.8
        _BV[key] = np.repeat(m[:, None], W, axis=1)[..., None]
    a = np.asarray(frame.convert("RGB"), np.float32) * _BV[key]
    return Image.fromarray(a.astype(np.uint8)).convert("RGBA")


def _vignette():
    global _VIG
    if _VIG is None:
        y, x = np.mgrid[0:H, 0:W]
        d = np.hypot((x - W / 2) / (W * 0.75), (y - H / 2) / (H * 0.62))
        a = (np.clip(d - 0.55, 0, 1) ** 1.6 * 150).astype(np.uint8)
        _VIG = Image.fromarray(np.dstack([np.zeros_like(a)] * 3 + [a]), "RGBA")
    return _VIG

_fonts = {}
def _font(sz):
    if sz not in _fonts: _fonts[sz] = ImageFont.truetype(FONT_CAP, sz)
    return _fonts[sz]

_emoji_cache = {}
def _emoji(ch, size):
    if ch not in _emoji_cache:
        png = os.path.join(EMOJI_PNG, "-".join(f"{ord(c):x}" for c in ch) + ".png")
        if os.path.exists(png):                      # pre-rendered Noto emoji (same look on every OS)
            _emoji_cache[ch] = Image.open(png).convert("RGBA")
        else:
            win = r"C:\Windows\Fonts\seguiemj.ttf"
            fp, fs = (EMOJI, 109) if os.path.exists(EMOJI) else (win, 96)
            im = Image.new("RGBA", (160, 160), (0, 0, 0, 0))
            try:
                ImageDraw.Draw(im).text((80, 80), ch, font=ImageFont.truetype(fp, fs), embedded_color=True, anchor="mm")
            except Exception:
                ImageDraw.Draw(im).ellipse([30, 30, 130, 130], fill=(255, 210, 60, 255))
            _emoji_cache[ch] = im.crop(im.getbbox() or (0, 0, 160, 160))
    e = _emoji_cache[ch]; s = size / max(e.width, e.height)
    return e.resize((max(1, int(e.width * s)), max(1, int(e.height * s))), Image.LANCZOS)

_STARS = {}
def _stars(a):
    if "img" not in _STARS:
        rng = np.random.default_rng(3); im = Image.new("RGBA", (W, H)); d = ImageDraw.Draw(im)
        for _ in range(160):
            x, y, s = rng.uniform(0, W), rng.uniform(0, H * 0.65), rng.uniform(1.5, 4)
            d.ellipse([x - s, y - s, x + s, y + s], fill=(255, 255, 240, 255))
        _STARS["img"] = im
    im = _STARS["img"].copy(); im.putalpha(im.getchannel("A").point(lambda v: v * a // 255)); return im

def _label(frame, text, x, y, alpha):
    """Name tag under a character on first appearance (viewer always knows who is who)."""
    f = _font(40); d = ImageDraw.Draw(frame)
    w = d.textlength(text, font=f) + 44; h = 60
    lay = Image.new("RGBA", (int(w) + 8, h + 8)); ld = ImageDraw.Draw(lay)
    ld.rounded_rectangle([4, 4, 4 + w, 4 + h], radius=30, fill=(12, 18, 40, 225), outline=(255, 255, 255, 255), width=4)
    ld.text((4 + w / 2, 4 + h / 2), text, font=f, anchor="mm", fill=(255, 255, 255, 255))
    if alpha < 1: lay.putalpha(lay.getchannel("A").point(lambda v: int(v * alpha)))
    _paste_clip(frame, lay, int(x - lay.width / 2), int(min(H - 300, y) - lay.height / 2))

_FIT_CACHE = {}
_TITLE_COMIC = [False]
def _fit_title(text, size, max_frac=0.92):
    """Never let a title/fact run off the screen (2026-11-28 audit): shrink to fit, else wrap into 2 lines."""
    key = (text, size, W)
    if key in _FIT_CACHE: return _FIT_CACHE[key]
    d = ImageDraw.Draw(Image.new("RGBA", (8, 8)))
    def width(t, s):
        f = _font(s); sw = max(4, s // 8)
        return max(d.textbbox((0, 0), ln, font=f, stroke_width=sw)[2] for ln in t.split("\n"))
    lim = W * max_frac; out = (size, text)
    if width(text, size) > lim:
        s = size
        while s > int(size * 0.75) and width(text, s) > lim: s -= 2
        if width(text, s) <= lim: out = (s, text)
        elif "\n" not in text:
            ws = text.split(); best = None
            for i in range(1, len(ws)):
                t2 = " ".join(ws[:i]) + "\n" + " ".join(ws[i:])
                w2 = width(t2, size)
                if best is None or w2 < best[0]: best = (w2, t2)
            t2 = best[1]; s = size
            while s > 20 and width(t2, s) > lim: s -= 2
            out = (s, t2)
        else:
            while s > 20 and width(text, s) > lim: s -= 2
            out = (s, text)
    _FIT_CACHE[key] = out
    return out

def _title(frame, text, y, size, color, alpha, age):
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    size, text = _fit_title(text, size)
    f = _comic_font(int(size * 1.25)) if _TITLE_COMIC[0] else _font(size); lines = text.split("\n")
    for i, ln in enumerate(lines):
        yy = y + i * size * 1.1
        rot_lay = None
        d.text((W / 2, yy), ln, font=f, anchor="mm", fill=color + (255,), stroke_width=max(4, size // 8), stroke_fill=(0, 0, 0, 255))
    if alpha < 1: lay.putalpha(lay.getchannel("A").point(lambda v: int(v * alpha)))
    tilt = math.sin(age * 2.2) * 1.2
    lay = lay.rotate(tilt, Image.BICUBIC, center=(W / 2, y))
    frame.alpha_composite(lay)

_COMIC_F = {}
def _comic_font(sz):
    if sz not in _COMIC_F:
        p = _os.path.join(_os.path.dirname(_os.path.dirname(_os.path.abspath(__file__))), "assets", "fonts", "Bangers-Regular.woff")
        _COMIC_F[sz] = ImageFont.truetype(p if _os.path.exists(p) else fontpath("/usr/share/fonts/opentype/inter/InterDisplay-BlackItalic.otf"), sz)
    return _COMIC_F[sz]

def _comic_caption(frame, words, t):
    """reference-study captions (2026-11-30): the line BUILDS word by word in a tilted comic block at the top-left,
    white heavy italic with a thick black outline; the newest word pops in. Max 3 lines, then it restarts."""
    shown = [w for w in words if w[1] <= t + 0.02]
    if not shown: return
    sz = int(W * 0.105); f = _comic_font(sz); d0 = ImageDraw.Draw(Image.new("RGBA", (8, 8)))
    maxw = W * 0.8; lines, cur = [], []
    for w in shown:
        trial = " ".join(x[0].upper() for x in cur + [w])
        if cur and d0.textlength(trial, font=f) > maxw: lines.append(cur); cur = [w]
        else: cur.append(w)
    if cur: lines.append(cur)
    lines = lines[-3:] if len(lines) <= 3 else lines[(len(lines) - 1) // 3 * 3:]
    lay = Image.new("RGBA", (W, int(H * 0.36)), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    x0, y0 = W * 0.06, H * 0.02
    newest = shown[-1]; pop = min(1.0, (t - newest[1]) / 0.12)
    for i, ln in enumerate(lines):
        x = x0
        for w in ln:
            s = w[0].upper(); k = 1.0
            fs = _comic_font(max(10, int(sz * k)))
            px, py = x, y0 + i * sz * 0.98 + (sz - fs.size) * 0.5
            ext = max(4, sz // 14)                                   # 3D black extrusion down-right (reference look)
            for e in range(ext, 0, -1):
                d.text((px + e, py + e), s, font=fs, fill=(0, 0, 0, 255), stroke_width=max(5, sz // 11), stroke_fill=(0, 0, 0, 255))
            d.text((px, py), s, font=fs, fill=(255, 255, 255, 255), stroke_width=max(5, sz // 11), stroke_fill=(0, 0, 0, 255))
            x += d.textlength(s + " ", font=f)
    lay = lay.rotate(6, Image.BICUBIC, center=(W * 0.3, H * 0.1))
    frame.alpha_composite(lay, (0, int(H * 0.035)))

def _word_caption(frame, words, t, y, main):
    """Shorts-style: 2-3 word chunks, active word highlighted & bumped. Layout is fixed per chunk (no jitter/overlap)."""
    chunks, cur = [], []
    for w in words:
        cur.append(w)
        if len(cur) >= 3 or w[0][-1:] in ".,!?":
            chunks.append(cur); cur = []
    if cur: chunks.append(cur)
    chunk = next((ch for ch in chunks if t < ch[-1][2] + 0.05), chunks[-1])
    base = 76
    f = _font(base); d = ImageDraw.Draw(frame)
    txts = [w[0].upper() for w in chunk]
    while True:
        gap = d.textlength(" ", font=f) * 1.25
        widths = [d.textlength(s, font=f) * 1.12 for s in txts]
        total = sum(widths) + gap * (len(txts) - 1)
        if total <= W * 0.86 or base <= 44: break
        base -= 4; f = _font(base)
    x = W / 2 - total / 2
    hl = (255, 220, 40) if main else (120, 230, 255)
    for (w, a, b), s, wd in zip(chunk, txts, widths):
        active = a <= t < b + 0.04
        sz = int(base * 1.12) if active else base
        col = hl if active else ((255, 255, 255) if a <= t else (225, 225, 225))
        d.text((x + wd / 2, y), s, font=_font(sz), anchor="mm", fill=col + (255,), stroke_width=max(6, sz // 9), stroke_fill=(0, 0, 0, 255))
        x += wd + gap

def render_file(path, out=None, preview=False, start=0.0, end=None):
    spec = json.load(open(path))
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    out = out or os.path.join(root, "output", spec.get("id", os.path.basename(os.path.dirname(os.path.abspath(path)))) + ".mp4")
    ep = Episode(spec, os.path.dirname(os.path.abspath(path)))
    print(f"[episode] {spec.get('title', path)}  ->  {ep.duration:.1f}s @ {ep.fps}fps")
    ep.render(out, preview, start, end)
    return out
