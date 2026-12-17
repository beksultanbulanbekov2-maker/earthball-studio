"""Face + body animator v3 (owner 2026-12-07). Per character, per frame, sequential (call step() in time order).
- emotions blend with a critically damped spring (~0.18 s), with a small overshoot "take" on big changes
- blinks every 2-5 s (and on every emotion change), double blinks sometimes
- eye darts (saccades) + slow gaze drift, so the eyes are never frozen
- brows: lift on stressed syllables, frown pulses on angry words, idle micro-moves
- mouth: viseme targets smoothed by a fast spring (fluid, not snapping), rest shape follows the emotion
- walk cycle: when a ball travels, it bounces step by step, squashes on contact, leans into the direction and faces it
"""
import math, random
from . import ball

SPECIAL = {"crying": "crying", "love": "love", "dead": "dead"}


class Spring:
    def __init__(self, x, w):
        self.x, self.v, self.w = x, 0.0, w
    def step(self, tg, dt, z=1.0):
        n = max(1, int(math.ceil(self.w * dt / 0.15)))       # sub-steps keep the spring stable at 30 fps
        h = dt / n
        for _ in range(n):
            a = self.w * self.w * (tg - self.x) - 2 * z * self.w * self.v
            self.v += a * h; self.x += self.v * h
        return self.x


class Face3:
    def __init__(self, name, fps):
        self.r = random.Random(sum(map(ord, name)) * 7919)
        self.dt = 1.0 / fps
        n = ball.EMO3["normal"]
        self.p = {k: Spring(n[k], 20.0) for k in ball.FACE_KEYS}   # owner 2026-12-07: a bit faster
        self.m = [Spring(0.0, 36.0), Spring(0.19, 30.0), Spring(0.0, 30.0)]   # mouth open, width, roundness
        self.emo = "normal"; self.emo_t = -9
        self.next_blink = self.r.uniform(0.6, 2.5); self.blink_t = -9
        self.dart = Spring(0.0, 38.0); self.darty = Spring(0.0, 38.0); self.dart_tg = (0.0, 0.0); self.next_dart = self.r.uniform(0.3, 1.0)
        self.brow_kick = Spring(0.0, 22.0); self.prev_amp = 0.0
        self.step_phase = 0.0; self.prev_x = None; self.speed = Spring(0.0, 9.0)

    def step(self, t, emo, amp, vis, stress=0.0):
        dt = self.dt
        if emo != self.emo:
            self.emo, self.emo_t = emo, t
            self.blink_t = t                                    # blink on change -> the new expression "lands"
        tg = dict(ball.EMO3.get(emo, ball.EMO3["normal"]))
        # take: in the first 0.25 s after a change, push open/brows past the target (overshoot), then settle
        tk = t - self.emo_t
        if tk < 0.22:
            k = math.sin(min(1.0, tk / 0.22) * math.pi) * 0.14
            tg["open"] *= 1 + k; tg["by"] -= k * 0.15
        # talking: brows kick up on syllable onsets, eyes widen on stressed words
        onset = max(0.0, amp - self.prev_amp); self.prev_amp = amp
        kick = self.brow_kick.step(min(1.0, onset * 6 + stress), dt, 0.55)
        sgn = 1.0 if tg["ba"] > 12 else -1.0                   # angry brows dive, others lift
        tg["by"] += -0.022 * kick if sgn < 0 else 0.010 * kick
        tg["ba"] += 6 * kick * sgn
        tg["wide"] *= 1 + 0.05 * kick + 0.04 * stress
        tg["by"] += 0.006 * math.sin(t * 1.7 + self.r.random()) * 0.5      # idle micro-move
        fp = {k: self.p[k].step(tg[k], dt, 0.8) for k in ball.FACE_KEYS}
        # blinks (not while eyes are already shut or in ^ ^)
        if t >= self.next_blink:
            self.blink_t = t
            self.next_blink = t + (0.18 if self.r.random() < 0.15 else self.r.uniform(2.0, 4.8))
        bt = t - self.blink_t
        if 0 <= bt < 0.16 and fp["arc"] < 0.5 and emo not in ("closed", "dead"):
            c = 1 - math.sin(bt / 0.16 * math.pi)          # 1 -> 0 -> 1
            fp["open"] *= max(0.06, c)
            fp["by"] += 0.012 * (1 - c)
        # eye darts + drift
        if t >= self.next_dart:
            self.dart_tg = (self.r.uniform(-0.07, 0.07), self.r.uniform(-0.018, 0.018))
            self.next_dart = t + self.r.uniform(0.5, 1.6)
        ex = self.dart.step(self.dart_tg[0], dt, 0.9); ey = self.darty.step(self.dart_tg[1], dt, 0.9)
        # mouth
        if vis and vis in ball.VIS3:
            h, w, rnd, teeth, tongue = ball.VIS3[vis]
        else:
            h, w, rnd, teeth, tongue = (tg["jaw"], 0.19 + 0.03 * abs(tg["smile"]), 0.0, 1 if tg["jaw"] > 0.05 else 0, 1 if tg["jaw"] > 0.07 else 0)
        mh = max(0.0, self.m[0].step(h, dt, 0.75)); mw = self.m[1].step(w, dt, 0.9); mr = self.m[2].step(rnd, dt, 0.9)
        mouth = (mh, mw, mr, teeth if mh > 0.05 else 0, tongue if mh > 0.09 else 0)
        return fp, mouth, SPECIAL.get(emo), ex, ey

    def walk(self, t, x_px, D_px):
        """-> (hop fraction of D, squash, direction, travel speed 0..1). Steps ~ every 0.45 D of travel."""
        if self.prev_x is None: self.prev_x = x_px
        vx = (x_px - self.prev_x) / self.dt; self.prev_x = x_px
        sp = self.speed.step(min(1.6, abs(vx) / max(1.0, D_px * 1.2)), self.dt, 1.0)
        if sp < 0.06: self.step_phase = 0.0; return 0.0, 0.0, 0, sp
        self.step_phase += abs(vx) * self.dt / (D_px * 0.42)
        ph = self.step_phase % 1.0
        hop = abs(math.sin(ph * math.pi)) * 0.085 * min(1.0, sp) * (1.25 if sp > 1.0 else 1.0)
        sq = -0.10 * max(0.0, 1 - ph / 0.18) * min(1.0, sp) + 0.05 * math.sin(ph * math.pi) * min(1.0, sp)
        return hop, sq, (1 if vx > 0 else -1), sp
