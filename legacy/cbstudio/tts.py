"""Natural English voices (Kokoro-82M, Apache-2.0) with per-line delivery + word timings for captions.

Voice spec (in characters / say steps):
    "am_michael"                                  -> Kokoro voice id
    {"kokoro": "am_fenrir", "speed": 1.05}        -> with options
    delivery per line: "normal" | "shout" | "whisper" | "sad" | "fast" | "slow"
Banned (non-commercial licences): Piper en_US-ryan-high, MusicGen.  See ASSET_REGISTER.md.
"""
import os, wave, hashlib, subprocess, json
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KOKORO = os.path.join(ROOT, "assets/kokoro")
CACHE = os.path.join(ROOT, "cache/tts")
SR = 44100
_k = None
_whisper = None

BANNED_MODELS = {"en_US-ryan-high": "dataset CC BY-NC-SA 4.0 (non-commercial) - see ASSET_REGISTER.md"}

DELIVERY = {   # speed multiplier, gain dB, extra ffmpeg filter
    "normal":  (1.00, 0.0, ""),
    "shout":   (1.08, 3.0, ",acrusher=bits=16:mix=0.05,treble=g=2"),
    "whisper": (0.92, -5.0, ",highpass=f=300,treble=g=3"),
    "sad":     (0.88, -2.0, ",lowpass=f=7000"),
    "fast":    (1.18, 0.0, ""),
    "slow":    (0.85, 0.0, ""),
    "smug":    (0.95, 0.0, ""),
}

def _kokoro():
    global _k
    if _k is None:
        from kokoro_onnx import Kokoro
        _k = Kokoro(os.path.join(KOKORO, "model.onnx"), os.path.join(KOKORO, "voices-v1.0.bin"))
    return _k

def resolve(v):
    if isinstance(v, str):
        v = {"kokoro": v}
    v = dict(v)
    if v.get("eleven"): v.pop("ref", None)
    if "model" in v and v["model"] in BANNED_MODELS:
        raise RuntimeError(f"Voice model {v['model']} is blocked: {BANNED_MODELS[v['model']]}")
    v.setdefault("kokoro", "am_michael"); v.setdefault("speed", 1.0)
    if v.get("engine") == "kokoro": v.pop("ref", None)
    v.setdefault("lang", "en-gb" if v["kokoro"][:1] == "b" else "en-us")
    return v

# Chatterbox (MIT) emotional engine: emotion/delivery -> (exaggeration, cfg_weight)
CB_EMO = {"normal": (0.5, 0.5), "angry": (0.8, 0.35), "shout": (0.8, 0.35), "happy": (0.7, 0.4), "sad": (0.55, 0.5),
          "crying": (0.6, 0.45), "smug": (0.6, 0.45), "scared": (0.8, 0.35), "surprised": (0.8, 0.35), "shock": (0.85, 0.3),
          "whisper": (0.3, 0.5), "love": (0.6, 0.45), "closed": (0.45, 0.5), "dead": (0.4, 0.5), "slow": (0.45, 0.6), "fast": (0.7, 0.35)}
CB_PY = os.path.join(ROOT, ".venv-cb", "Scripts" if os.name == "nt" else "bin", "python.exe" if os.name == "nt" else "python")

def _key(text, v, delivery, emo):
    return hashlib.md5(json.dumps([text, v, delivery, emo if v.get("ref") else "", 4] + ([5] if v.get("ref") and (len(text.split()) <= 3 or delivery == "shout" or emo == "angry") else []), sort_keys=True).encode()).hexdigest()[:16]

def _cb_params(v, delivery, emo, text=""):
    ex, cfg = CB_EMO.get(delivery if delivery not in ("normal",) else emo, CB_EMO.get(emo, CB_EMO["normal"]))
    ex = min(1.2, ex * float(v.get("expressive", 1.0)))
    if len(clean_text(text).split()) <= 3:      # very short exclamations garble at high exaggeration -> keep them clear
        ex, cfg = min(ex, 0.6), max(cfg, 0.5)
    return ex, cfg

def prefetch(lines):
    """lines: [(text, voice, delivery, emo)] -> synthesise all Chatterbox lines in ONE worker run (model loads once)."""
    jobs = []
    for text, voice, delivery, emo in lines:
        v = resolve(voice)
        if v.get("eleven") or not v.get("ref") or not os.path.exists(CB_PY): continue
        out = os.path.join(CACHE, _key(text, v, delivery, emo) + ".wav")
        if os.path.exists(out): continue
        ex, cfg = _cb_params(v, delivery, emo, text)
        n = int(os.environ.get("CB_TAKES", v.get("takes", 1)))           # owner #41: best of several takes, chosen by listening back (speech recognition)
        for k in range(n):
            jobs.append({"text": text, "ref": os.path.join(ROOT, v["ref"]), "exaggeration": ex, "cfg": cfg,
                         "out": out + (f".t{k}.wav" if n > 1 else ".cb.wav"), "seed": int(v.get("seed", 1)) + k * 101,
                         "final": out + ".cb.wav", "takes": n})
    if jobs:
        os.makedirs(CACHE, exist_ok=True)
        print(f"[tts] Chatterbox: {len(jobs)} emotional lines ...", flush=True)
        subprocess.run([CB_PY, os.path.join(ROOT, "cbstudio", "cb_worker.py")], input=json.dumps(jobs).encode(), check=True,
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        finals = {}
        for j in jobs:
            if j["takes"] > 1: finals.setdefault(j["final"], []).append((j["out"], j["text"]))
        for final, takes in finals.items():
            best = max(takes, key=lambda tt: _take_score(tt[0], tt[1]))
            os.replace(best[0], final)
            for (o, _) in takes:
                if os.path.exists(o): os.remove(o)

def _take_score(path, text):
    """listen back: words recognised vs script (garbled/hallucinated takes lose), sane length, no clipping."""
    import difflib, re
    try:
        a = load_wav(path)
    except Exception:
        return -9
    norm = lambda s_: re.sub(r"[^a-z' ]", " ", s_.lower()).split()
    score = 0.0
    try:
        global _whisper
        if _whisper is None:
            from faster_whisper import WhisperModel
            _whisper = WhisperModel("base.en", device="cpu" if os.name == "nt" else "auto", compute_type="int8")
        a16 = np.interp(np.arange(0, len(a), SR / 16000), np.arange(len(a)), a).astype(np.float32)
        segs, _ = _whisper.transcribe(a16, language="en")
        heard = norm(" ".join(sg.text for sg in segs))
        score += 3.0 * difflib.SequenceMatcher(None, norm(clean_text(text)), heard).ratio()
    except Exception as e:
        print("[tts] take scoring without asr:", e)
    dur = len(a) / SR; exp = 0.30 * max(1, len(clean_text(text).split())) + 0.4
    score -= 0.6 * max(0.0, dur / exp - 1.8) + 0.6 * max(0.0, 0.45 - dur / exp)
    score -= 2.0 * float(np.mean(np.abs(a) > 0.985))
    return score

def speak(text, voice, delivery="normal", emo="normal"):
    """-> (float32 mono @SR, wav path, words[(word, t0, t1)])"""
    v = resolve(voice)
    spd, gain, extra = DELIVERY.get(delivery, DELIVERY["normal"])
    os.makedirs(CACHE, exist_ok=True)
    out = os.path.join(CACHE, _key(text, v, delivery, emo) + ".wav"); wj = out + ".words.json"
    if not os.path.exists(out):
        raw = out + ".raw.wav"
        cb = out + ".cb.wav"
        if v.get("eleven") and os.environ.get("ELEVEN_BUDGET"):
            from . import eleven
            mp3 = eleven.tts(text, v["eleven"], v.get("model", "eleven_v3"), v.get("settings"))
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", mp3, "-ac", "1", raw], check=True)
            spd = 1.0; extra = ""
        elif v.get("ref") and os.path.exists(CB_PY):
            if not os.path.exists(cb): prefetch([(text, voice, delivery, emo)])
            os.replace(cb, raw); spd = 1.0; extra = extra if delivery in ("shout", "whisper") else ""
        else:
            samples, sr = _kokoro().create(text, voice=v["kokoro"], speed=float(v["speed"]) * spd, lang=v["lang"])
            _write(raw, np.asarray(samples, np.float32), sr)
        ps = float(v.get("pitch", 0.0))      # per-character pitch offset in semitones (identity), small values only
        if ps:
            with wave.open(raw) as wf: rsr = wf.getframerate()
            r = 2 ** (ps / 12); extra = f",asetrate={int(rsr * r)},aresample={rsr},atempo={1 / r:.4f}" + extra
        # broadcast-style chain: trim, de-mud, presence, gentle compression, short room
        af = ("silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,"
              f"highpass=f=80,equalizer=f=250:t=q:w=1:g=-2,equalizer=f=3500:t=q:w=1.2:g=2.5{extra},"
              f"acompressor=threshold=-20dB:ratio=3:attack=4:release=80:makeup=2,volume={gain}dB,"
              "aecho=0.8:0.5:28:0.08,apad=pad_dur=0.05")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", raw, "-af", af, "-ac", "1", "-ar", str(SR), out], check=True)
        os.remove(raw)
    a = load_wav(out)
    if not os.path.exists(wj):
        json.dump(word_times(a, clean_text(text)), open(wj, "w"))
    return a, out, [tuple(w) for w in json.load(open(wj))]

def clean_text(text):
    """strip ElevenLabs v3 audio tags like [excited] from captions/timing."""
    import re
    return re.sub(r"\s+", " ", re.sub(r"\[[^\]]*\]", "", text)).strip()

def word_times(a, text):
    """word-level timestamps via faster-whisper (base.en). Falls back to proportional split."""
    words = text.split()
    try:
        global _whisper
        if _whisper is None:
            from faster_whisper import WhisperModel
            _whisper = WhisperModel("base.en", device="cpu" if os.name == "nt" else "auto", compute_type="int8")
        a16 = a[::int(SR // 16000)] if SR % 16000 == 0 else np.interp(np.arange(0, len(a), SR / 16000), np.arange(len(a)), a).astype(np.float32)
        segs, _ = _whisper.transcribe(a16, word_timestamps=True, language="en", initial_prompt=text)
        ww = [w for s in segs for w in (s.words or [])]
        if len(ww) >= max(1, len(words) // 2):
            ts = [(w.start, w.end) for w in ww]
            # map script words onto detected timings proportionally (keeps the exact script text)
            out = []
            for i, wd in enumerate(words):
                j = min(len(ts) - 1, int(i * len(ts) / len(words)))
                out.append((wd, float(ts[j][0]), float(ts[j][1])))
            return out
    except Exception as e:
        print("[tts] word timing fallback:", e)
    dur = len(a) / SR
    L = [len(w) + 2 for w in words]; tot = sum(L); t = 0.0; out = []
    for w, l in zip(words, L):
        d = dur * l / tot; out.append((w, t, t + d)); t += d
    return out

def _write(path, a, sr):
    with wave.open(path, "wb") as wf:
        wf.setnchannels(1); wf.setsampwidth(2); wf.setframerate(sr)
        wf.writeframes((np.clip(a, -1, 1) * 32767).astype(np.int16).tobytes())

def load_wav(path):
    with wave.open(path) as wf:
        a = np.frombuffer(wf.readframes(wf.getnframes()), np.int16).astype(np.float32) / 32768
        if wf.getnchannels() == 2:
            a = a.reshape(-1, 2).mean(1)
        sr = wf.getframerate()
    if sr != SR:
        a = np.interp(np.arange(0, len(a), sr / SR), np.arange(len(a)), a).astype(np.float32)
    return a

def envelope(a, fps):
    hop = SR // fps
    n = len(a) // hop + 1
    e = np.array([np.sqrt(np.mean(a[i * hop:(i + 1) * hop] ** 2) + 1e-9) for i in range(n)])
    e = np.convolve(e, np.ones(3) / 3, "same")
    return np.clip(e / (np.percentile(e, 95) + 1e-6), 0, 1)
