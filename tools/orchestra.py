"""Orchestral score engine (copied from the owner's Orbitville studio, same owner; EARTHBALL uses its own seeds) (creator's rule 2026-11-22: our own music, no music service).
We write every note here (composition rules + seeded variation per episode), and a sampled orchestra plays it:
MuseScore_General soundfont (MIT / CC0 / public domain: VSCO 2 CE strings, Fluid R3) through FluidSynth (LGPL).
No generative music service is used, so the score is our own composition.
    from orchestra import render_cue; render_cue('tension', 12.0, 'out.wav', seed=5)
CLI demo: python3 SCRIPTS/sound/orchestra.py demo out.wav"""
import os, random, struct, subprocess, sys, tempfile
SF = next((p for p in ('/usr/share/sounds/sf3/MuseScore_General.sf3', '/usr/share/sounds/sf3/MuseScore_General_Full.sf3',
                       os.path.join(os.path.dirname(__file__), '..', 'assets', 'soundfonts', 'MuseScore_General.sf3'),
                       '/usr/share/sounds/sf3/default-GM.sf3', '/usr/share/sounds/sf2/FluidR3_GM.sf2',
                       os.path.join(os.path.dirname(__file__), '..', 'assets', 'soundfonts', 'FluidR3_GM.sf2'))
           if os.path.exists(p)), None)
TPQ = 480
# General MIDI programs (0-based)
STR, STR2, TREM, PIZZ, CELLO, HARP, TIMP, CHOIR, HORN, TBN, BRASS, FLUTE, PIANO, CBASS = 48, 49, 44, 45, 42, 46, 47, 52, 60, 57, 61, 73, 0, 43
def vlq(n):
    b = [n & 0x7F]; n >>= 7
    while n: b.append((n & 0x7F) | 0x80); n >>= 7
    return bytes(reversed(b))
class Score:
    def __init__(s, bpm): s.bpm = bpm; s.ev = []; s.prog = {}
    def sec(s, t): return int(round(t * s.bpm / 60 * TPQ))           # seconds -> ticks
    def inst(s, ch, prog, vol=100, pan=64, rev=60):
        s.ev += [(0, 0, bytes([0xC0 | ch, prog])), (0, 0, bytes([0xB0 | ch, 7, vol])), (0, 0, bytes([0xB0 | ch, 10, pan])),
                 (0, 0, bytes([0xB0 | ch, 91, rev])), (0, 0, bytes([0xB0 | ch, 11, 127]))]
    def note(s, ch, n, t, d, v=90):
        a, b = s.sec(t), s.sec(t + d); s.ev += [(a, 1, bytes([0x90 | ch, n, max(1, min(127, int(v)))])), (b, 0, bytes([0x80 | ch, n, 0]))]
    def chord(s, ch, ns, t, d, v=80):
        for n in ns: s.note(ch, n, t, d, v)
    def expr(s, ch, t0, t1, v0, v1, steps=24):                        # CC11 swell (crescendo/diminuendo)
        for k in range(steps + 1):
            u = k / steps; s.ev.append((s.sec(t0 + (t1 - t0) * u), 0, bytes([0xB0 | ch, 11, int(v0 + (v1 - v0) * u)])))
    def write(s, path):
        tempo = int(60e6 / s.bpm); trk = vlq(0) + b'\xff\x51\x03' + tempo.to_bytes(3, 'big'); last = 0
        for t, _, m in sorted(s.ev, key=lambda e: (e[0], e[1])): trk += vlq(t - last) + m; last = t
        trk += vlq(TPQ * 8) + b'\xff\x2f\x00'
        open(path, 'wb').write(b'MThd' + struct.pack('>IHHH', 6, 0, 1, TPQ) + b'MTrk' + struct.pack('>I', len(trk)) + trk)
def hit(sc, t, root, minor=True, big=1.):
    """full-orchestra accent: low brass + strings + timpani + bass drum + crash"""
    th = root + (3 if minor else 4)
    sc.chord(2, [root - 24, root - 12, root - 5], t, 1.8, 120 * big); sc.chord(0, [root - 12, root, th, root + 7, root + 12], t, 1.6, 115 * big)
    sc.note(3, root - 24 if root - 24 >= 40 else root - 12, t, 1.2, 127); sc.note(9, 36, t, .5, 127 * big); sc.note(9, 49, t, 2., 110 * big)
def compose(mood, dur, seed=0, t0=0., sc=None, base=None, bed=False):
    """bed=True: a loopable score bed for the episode mixer (no end hit; the mixer adds its own stingers on story events)"""
    R = random.Random(seed); sc = sc or Score(90)
    key = (base if base is not None else 50) + R.choice([0, 0, -2, 2, -3]); T = t0
    if mood == 'wonder':      # major, slow strings + harp arpeggios + flute line + soft choir
        prog = R.choice([[0, 9, 5, 7], [0, 7, 9, 5], [0, 5, 9, 7]]); L = dur / 4
        for i, d in enumerate(prog):
            r = key + d; tri = [r, r + (3 if d in (9, 4) else 4), r + 7]
            sc.chord(0, [r - 12] + tri, T + i * L, L * 1.05, 70); sc.chord(4, [n + 12 for n in tri], T + i * L, L * 1.05, 45)
            for k in range(8): sc.note(1, (tri + [n + 12 for n in tri])[k % 6] + 12, T + i * L + k * L / 8, L / 3, 62)
            sc.note(5, tri[R.randrange(3)] + 24, T + i * L + L * .25, L * .7, 72)
        sc.expr(0, T, T + dur * .5, 50, 120); sc.expr(0, T + dur * .7, T + dur, 120, 70)
    elif mood == 'tension':   # minor ostinato, rising brass, timpani, crescendo into a hit
        step = .25 * 120 / R.choice([112, 120, 128]); n = int((dur - 1.6) / step); fig = R.choice([[0, 12, 7, 12], [0, 7, 3, 7], [0, 12, 3, 10]])
        for k in range(n): sc.note(6, key - 12 + fig[k % 4], T + k * step, step * .6, 80 + 30 * k / n)
        sc.chord(0, [key - 24, key - 12, key - 5], T, dur - 1.6, 75); sc.expr(0, T, T + dur - 1.6, 40, 127)
        sc.note(2, key - 12, T + (dur - 1.6) * .45, (dur - 1.6) * .55, 95); sc.note(2, key - 5, T + (dur - 1.6) * .7, (dur - 1.6) * .3, 100)
        for k in range(int((dur - 1.6) / (step * 4))): sc.note(3, key - 24 if key - 24 >= 40 else key - 12, T + k * step * 4, .5, 70 + 50 * k * step * 4 / dur)
        if not bed: hit(sc, T + dur - 1.6, key, True)
        else: sc.expr(0, T + dur - 1.6, T + dur, 127, 60)
    elif mood == 'heart':     # warm major, legato strings + piano melody + cello counterline
        prog = R.choice([[0, 7, 9, 5], [0, 4, 5, 7], [5, 0, 7, 9]]); L = dur / 4; mel = []
        for i, d in enumerate(prog):
            r = key + 3 + d; tri = [r, r + (3 if d in (9, 4) else 4), r + 7]
            sc.chord(0, [r - 12] + tri, T + i * L, L * 1.05, 62); sc.note(7, r - 12, T + i * L, L, 70)
            for k, (o, ln) in enumerate(R.choice([[(2, .5), (1, .25), (0, .25)], [(0, .5), (1, .5)], [(1, .25), (2, .25), (1, .5)]])):
                st = T + i * L + sum(x[1] for x in mel[-k:] if k) * L if False else T + i * L + [0, .5, .75][k] * L
                sc.note(8, tri[o] + 12, st, ln * L, 70); mel.append((o, ln))
        sc.expr(0, T, T + dur * .6, 55, 110); sc.expr(0, T + dur * .75, T + dur, 110, 60)
    elif mood == 'dread':     # low tremolo cluster, horns, choir, timpani roll into a dark hit
        sc.chord(6, [key - 24, key - 17, key - 16], T, dur, 80); sc.expr(6, T, T + dur - 1.5, 30, 120)
        sc.chord(4, [key - 12, key - 11], T + dur * .25, dur * .6, 55); sc.note(2, key - 17, T + dur * .4, dur * .45, 80)
        roll = T + dur * .55
        while roll < T + dur - 1.5: sc.note(3, key - 12 if key - 12 >= 40 else key, roll, .1, 50 + 70 * (roll - T) / dur); roll += .09
        if not bed: hit(sc, T + dur - 1.5, key - 3, True, .95)
    elif mood == 'comedy':    # playful: pizzicato bass walk, staccato clarinet + bassoon, light strings
        prog = R.choice([[0, 5, 7, 0], [0, 9, 5, 7], [0, 7, 5, 7]]); L = dur / 8
        for i in range(8):
            r = key + prog[i % 4]; tri = [r, r + 4, r + 7]
            for k in range(4): sc.note(7, (r - 12 if k % 2 == 0 else r - 5), T + i * L + k * L / 4, L / 6, 90)   # pizz walk (cello ch -> pizz program below)
            fig = R.choice([[0, 1, 2, 1], [2, 1, 0, 2], [0, 2, 1, 2]])
            for k, o in enumerate(fig): sc.note(10, tri[o] + 12, T + i * L + (k + .5) * L / 4, L / 9, 78)
            if i % 2: sc.note(11, r - 12, T + i * L + L / 2, L / 5, 80)
            sc.chord(0, [r, r + 4], T + i * L, L, 45)
    elif mood == 'quirk':     # (2026-12-01, replaces the bouncy pizz 'comedy' loop where a different light colour is wanted)
        # sly tiptoe in a swung triplet feel: marimba motif with rests, muted-trumpet answers that deflate chromatically,
        # staccato tuba on 1 and 3, woodblock ticks on the swung off-beats, a comic stop every 4th bar with a glockenspiel plink.
        # No pizzicato, no clarinet/bassoon, no walking bass (deliberately not the old comedy cue).
        b = 60 / sc.bpm; bar = 4 * b; nb = max(2, int(dur / bar)); sw = (0, 2 * b / 3)   # swung eighth pair inside a beat
        prog = R.choice([[0, 5, 0, 7], [0, 3, 5, 7], [0, 5, 3, 7], [0, 10, 5, 7]])
        qual = {0: [0, 3, 7, 10], 3: [0, 4, 7], 5: [0, 4, 7, 10], 7: [0, 4, 7, 10], 10: [0, 4, 7]}
        motifs = [[(0, 2), (0, 4), (1, 1), (2, 2), (3, 0)], [(0, 0), (0, 2), (1, 3), (3, 2)], [(0, 1), (1, 2), (1, 4), (2, 3), (3, 1)]]   # (beat, chord-tone idx)
        for i in range(nb):
            T0 = T + i * bar; d = prog[i % 4]; r = key + d; tones = [r + q for q in qual.get(d, [0, 4, 7])]
            ext = tones + [x + 12 for x in tones]; stop = (i % 4 == 3)
            for bt in ((0, 2) if not stop else (0,)):   # tuba: short notes on 1 and 3 (the comic stop keeps only beat 1)
                low = r - 24 if r - 24 >= 31 else r - 12
                sc.note(2, low if bt == 0 else low + 7, T0 + bt * b, b * .38, 92 + R.randint(-6, 6))
            if i % 4 == 2 and R.random() < .7: sc.note(2, low + 11, T0 + 3.5 * b, b * .3, 80)   # chromatic lead-in to the next root
            for bt in range(4 if not stop else 2):   # woodblock on the swung 'and' of each beat, hi/lo alternating
                sc.note(9, 76 if bt % 2 == 0 else 77, T0 + bt * b + sw[1], .08, 62 + R.randint(-8, 8))
            if stop: sc.note(9, 75, T0 + 2 * b, .1, 70); sc.note(1, ext[-1] + 12, T0 + 3 * b, b * 1.2, 70)   # claves + glock plink in the gap
            if i % 2 == 0 and not stop:   # marimba motif (bars 1, 3 of each 4) with rests
                for bt, ti in R.choice(motifs):
                    for k_, o in enumerate(sw if R.random() < .5 else (0,)):
                        sc.note(5, ext[min(len(ext) - 1, ti)] + 12 - (1 if k_ == 0 and len(sw) > 1 and R.random() < .3 else 0), T0 + bt * b + o, b * .3, 84 + R.randint(-8, 8))
            elif not stop:   # muted trumpet answer: two pushed notes, then a 3-note chromatic slump (deflating)
                top = tones[2] + 12; sc.note(8, top, T0 + sw[1], b * .35, 82); sc.note(8, top + 2, T0 + b + sw[1], b * .35, 86)
                for k_ in range(3): sc.note(8, top + 1 - k_, T0 + 2 * b + k_ * b / 3, b / 3 * .95, 80 - 6 * k_)
            sc.chord(0, [tones[0] + 12, tones[1] + 12], T0, bar * (.5 if stop else .95), 34)   # a whisper of strings under it
    elif mood == 'joy':       # bright major, horns + strings + pizzicato bounce
        prog = [0, 5, 7, 0]; L = dur / 4
        for i, d in enumerate(prog):
            r = key + d; tri = [r, r + 4, r + 7]
            sc.chord(0, [r - 12] + tri, T + i * L, L, 80); sc.chord(2, [r - 12, r - 5], T + i * L, L * .9, 85)
            for k in range(8): sc.note(1, tri[k % 3] + 12, T + i * L + k * L / 8, L / 10, 75)
    return sc
SETUP = [(0, STR, 105, 64, 70), (1, HARP, 90, 40, 60), (2, BRASS, 100, 70, 60), (3, TIMP, 110, 64, 55), (4, CHOIR, 85, 88, 80),
         (5, FLUTE, 85, 80, 70), (6, TREM, 100, 54, 60), (7, CELLO, 95, 50, 60), (8, PIANO, 95, 72, 55), (10, 71, 90, 76, 55), (11, 70, 90, 52, 55)]   # 10 clarinet, 11 bassoon
def render(sc, out_wav):
    if not SF: raise SystemExit('soundfont missing: install musescore-general-soundfont (Linux) or put MuseScore_General.sf3 in SOUND/soundfonts/')
    for ch, p, v, pan, rev in getattr(sc, 'setup', SETUP): sc.inst(ch, p, v, pan, rev)
    sc.ev.append((0, 0, bytes([0xB9, 7, 100])))
    with tempfile.TemporaryDirectory() as d:
        mid = os.path.join(d, 'cue.mid'); sc.write(mid)
        subprocess.run(['fluidsynth', '-ni', '-g', '0.6', '-r', '48000', '-R', '1', '-C', '0', '-F', out_wav, SF, mid], check=True, capture_output=True)
def render_cue(mood, dur, out_wav, seed=0, base=None, bed=False):
    sc = Score(90)
    if mood == 'comedy': SETUP_ = list(SETUP); sc.setup = [(7, PIZZ, 100, 50, 50) if c[0] == 7 else c for c in SETUP_]
    if mood == 'quirk':   # 0 strings (soft), 1 glockenspiel, 2 tuba, 5 marimba, 8 muted trumpet; 9 = GM percussion (woodblock, claves)
        sc.setup = [(0, STR, 70, 64, 70), (1, 9, 80, 84, 70), (2, 58, 105, 58, 45), (5, 12, 110, 44, 55), (8, 59, 100, 86, 60)]
    render(compose(mood, dur, seed, 0., sc, base, bed), out_wav)
def episode_cues(out_dir, name, moods=('dread', 'tension', 'comedy', 'heart', 'wonder', 'joy'), dur=32.):
    """one loopable orchestral bed per mood for an episode (seeded by the episode name: every episode gets different music)"""
    import zlib; os.makedirs(out_dir, exist_ok=True); base = zlib.crc32(name.encode()) % 1000; out = {}
    for i, m in enumerate(moods):
        wav = os.path.join(out_dir, f'cue_{m}.wav'); mp3 = wav[:-4] + '.mp3'
        render_cue(m, dur, wav, seed=base + i * 17, base=48 + (base % 5), bed=True)
        subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-i', wav, '-t', f'{dur + .6:.2f}', '-af', f'highpass=f=28,afade=t=out:st={dur - .4:.2f}:d=1,loudnorm=I=-18:TP=-2:LRA=11', '-ar', '48000', '-ac', '2', '-b:a', '192k', mp3], check=True)
        os.remove(wav); out[m] = mp3
    return out
if __name__ == '__main__' and sys.argv[1:2] == ['cues']:   # python3 orchestra.py cues <out_dir> <episode_name>
    print(episode_cues(sys.argv[2], sys.argv[3]))
if __name__ == '__main__' and sys.argv[1:2] == ['demo']:
    sc = Score(90)
    for i, m in enumerate(['wonder', 'tension', 'heart', 'dread']): compose(m, 12., seed=7 + i, t0=i * 12., sc=sc)
    render(sc, sys.argv[2]); print('wrote', sys.argv[2])
def variant_cue(out_mp3, mood, seed, dur=48., base=None):
    """one extra loopable orchestral bed for a mood (Sound v3: B/C variants, so a mood that returns later in the episode
    gets a fresh phrase). Same post-processing as episode_cues (28 Hz high-pass, end fade, -18 LUFS, -2 dBTP)."""
    wav = out_mp3[:-4] + '.wav'; render_cue(mood, dur, wav, seed=seed, base=48 + seed % 5 if base is None else base, bed=True)
    subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-i', wav, '-t', f'{dur + .6:.2f}', '-af', f'highpass=f=28,afade=t=out:st={dur - .4:.2f}:d=1,loudnorm=I=-18:TP=-2:LRA=11', '-ar', '48000', '-ac', '2', '-b:a', '192k', out_mp3], check=True)
    os.remove(wav); return out_mp3
if __name__ == '__main__' and sys.argv[1:2] == ['variant']:   # python3 orchestra.py variant <out.mp3> <mood> <seed> [dur]
    print(variant_cue(sys.argv[2], sys.argv[3], int(sys.argv[4]), float(sys.argv[5]) if len(sys.argv) > 5 else 48.))
