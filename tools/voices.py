"""EARTHBALL voices (free, local): Kokoro-82M (Apache-2.0) gives every country a fixed timbre reference, Chatterbox
(Resemble AI, MIT) performs each line from that reference with emotion. Runs inside .venv-cb.

python tools/voices.py jobs.json        jobs = [{"id","text","voice","emo","delivery","out"}]
Cached: a job whose `out` exists is skipped. Uses CUDA when available (RTX laptop), else CPU.
"""
import json, os, re, sys, hashlib
import numpy as np, soundfile as sf, torch

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REFS = os.path.join(ROOT, "assets", "voice_refs")
DEV = "cuda" if torch.cuda.is_available() else "cpu"
SR_OUT = 48000

# one reference sentence per character, said in their own Kokoro voice (no real person's voice is used)
REF_TEXT = ("Okay everybody, listen to me. We have one plane, thirty minutes, and a very strange airport. "
            "Stay together, walk slowly, and nobody panic. Seriously. Nobody panic!")

# emotion -> Chatterbox exaggeration / cfg (more exaggeration = bigger acting, lower cfg = slower, more dramatic)
EMO = {"normal": (0.5, 0.5), "happy": (0.65, 0.5), "smug": (0.55, 0.45), "sad": (0.55, 0.35), "crying": (0.75, 0.3),
       "angry": (0.85, 0.45), "scared": (0.75, 0.4), "worried": (0.6, 0.4), "shock": (0.9, 0.4), "surprised": (0.8, 0.45),
       "determined": (0.65, 0.5), "sleepy": (0.45, 0.3), "yawn": (0.5, 0.3), "love": (0.6, 0.45), "closed": (0.45, 0.5)}
DELIV = {"shout": (0.25, 0.0), "whisper": (-0.15, -0.05), "fast": (0.0, 0.15), "slow": (0.0, -0.15)}

_kok = {}
def kokoro_ref(voice, lang):
    os.makedirs(REFS, exist_ok=True)
    p = os.path.join(REFS, f"{voice}.wav")
    if os.path.exists(p): return p
    from kokoro import KPipeline
    if lang not in _kok: _kok[lang] = KPipeline(lang_code=lang, repo_id="hexgrad/Kokoro-82M")
    parts = [a for (_, _, a) in _kok[lang](REF_TEXT, voice=voice, speed=1.0)]
    w = np.concatenate([np.asarray(a, dtype=np.float32) for a in parts])
    sf.write(p, w, 24000); print("ref", p, flush=True)
    return p


def clean(text):
    t = re.sub(r"\*[^*]*\*", "", text)               # stage directions
    t = t.replace("—", ", ").replace("…", "...")
    t = re.sub(r"\b([A-Z]{3,})\b", lambda m: m.group(1).capitalize(), t)   # TTS spells ALL-CAPS words (T-W-O); caps stay in captions
    t = re.sub(r"!{2,}", "!", t); t = re.sub(r"\?!+", "?", t)      # "RUN!!!" / "TIRED?!" read cleaner as one mark
    return re.sub(r"\s+", " ", t).strip()


def pitch_post(j):
    """optional voice "pitch" in semitones (EP52 Evil USA = USA voice, darker): pitch shift, same length."""
    st = float(j["voice"].get("pitch", 0.0))
    if not st or not os.path.exists(j["out"]): return
    import soundfile as sf, subprocess
    sr = sf.info(j["out"]).samplerate; k = 2 ** (st / 12); tmp = j["out"] + ".p.wav"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", j["out"], "-af", f"asetrate={sr * k:.0f},aresample={sr},atempo={1 / k:.5f}",
                    "-c:a", "pcm_s16le", tmp], check=True)
    os.replace(tmp, j["out"])


def main():
    jobs = json.load(open(sys.argv[1], encoding="utf-8"))
    todo = [j for j in jobs if not os.path.exists(j["out"])]
    if not todo: print("voices: all cached"); return
    engine = os.environ.get("EB_VOICE", "chatterbox")
    for j in todo: j["ref"] = kokoro_ref(j["voice"]["kokoro"], j["voice"].get("lang", "a"))
    if engine == "kokoro":                            # fast fallback: Kokoro speaks the line directly
        from kokoro import KPipeline
        for j in todo:
            lang = j["voice"].get("lang", "a")
            if lang not in _kok: _kok[lang] = KPipeline(lang_code=lang, repo_id="hexgrad/Kokoro-82M")
            sp = float(j["voice"].get("speed", 1.0)) * (1.12 if j.get("delivery") == "fast" else 0.9 if j.get("delivery") == "slow" else 1.0)
            w = np.concatenate([np.asarray(a, dtype=np.float32) for (_, _, a) in _kok[lang](clean(j["text"]), voice=j["voice"]["kokoro"], speed=sp)])
            write(j["out"], w, 24000); pitch_post(j)
        return
    from chatterbox.tts import ChatterboxTTS
    from faster_whisper import WhisperModel
    model = ChatterboxTTS.from_pretrained(device=DEV)
    asr = WhisperModel("base.en", device=DEV, compute_type="float16" if DEV == "cuda" else "int8")
    asr_s = None                                       # stronger check for 1-3 word lines (base.en mishears short shouts)
    for j in todo:
        ex, cfg = EMO.get(j.get("emo", "normal"), EMO["normal"])
        dx, dc = DELIV.get(j.get("delivery", ""), (0, 0))
        ex = float(np.clip(ex + dx + float(j["voice"].get("expressive", 0.0)), 0.25, 1.2)); cfg = float(np.clip(cfg + dc, 0.2, 0.7))
        best = None
        want = norm_words(j["text"])
        short = len(want) <= 3
        ntakes = max(5, int(j.get("takes", 2))) if short else int(j.get("takes", 2))
        if short:                                       # one-word shouts blur with big exaggeration: keep them clear
            ex = min(ex, 0.75)
            if asr_s is None: asr_s = WhisperModel("small.en", device=DEV, compute_type="float16" if DEV == "cuda" else "int8")
        for take in range(ntakes + 2):  # best of N takes: every word heard right, then natural length
            if take >= ntakes and best and best[0] < 0.05: break   # extra takes only if no clean take yet
            seed = int(hashlib.md5((j["id"] + str(take)).encode()).hexdigest()[:6], 16)
            torch.manual_seed(seed)
            w = model.generate(clean(j["text"]), audio_prompt_path=j["ref"], exaggeration=ex, cfg_weight=cfg, temperature=0.8)
            w = w.squeeze(0).cpu().numpy().astype(np.float32)
            exp = max(1, len(want)) / 2.6 + 0.4
            a16 = resample16(w, model.sr)
            if short: a16 = np.concatenate([np.zeros(8000, np.float32), a16, np.zeros(8000, np.float32)])
            heard = norm_words(" ".join(sg.text for sg in (asr_s if short else asr).transcribe(a16, language="en", beam_size=5)[0]))
            wer = word_error(want, heard)
            score = wer + 0.25 * abs(len(w) / model.sr - exp) / exp
            print(f"  take {take}: wer {wer:.2f} heard '{' '.join(heard)}'", flush=True)
            if best is None or score < best[0]: best = (score, w, wer)
        if short and best[2] > 0:                      # Chatterbox repeats very short texts ("how how"): try Kokoro, same timbre base
            from kokoro import KPipeline
            lang = j["voice"].get("lang", "a")
            if lang not in _kok: _kok[lang] = KPipeline(lang_code=lang, repo_id="hexgrad/Kokoro-82M")
            kw = np.concatenate([np.asarray(a, dtype=np.float32) for (_, _, a) in _kok[lang](clean(j["text"]), voice=j["voice"]["kokoro"], speed=0.95)])
            a16 = np.concatenate([np.zeros(8000, np.float32), resample16(kw, 24000), np.zeros(8000, np.float32)])
            kh = norm_words(" ".join(sg.text for sg in asr_s.transcribe(a16, language="en", beam_size=5)[0]))
            kwer = word_error(want, kh); print(f"  kokoro: wer {kwer:.2f} heard '{' '.join(kh)}'", flush=True)
            if kwer < best[2]:
                write(j["out"], kw, 24000)
                print("voice", j["id"], f"{len(kw) / 24000:.2f}s", f"wer {kwer:.2f} (kokoro)", "CHECK BY EAR" if kwer > 0.0 else "", flush=True)
                pitch_post(j); continue
        write(j["out"], best[1], model.sr); pitch_post(j)
        print("voice", j["id"], f"{len(best[1]) / model.sr:.2f}s", f"wer {best[2]:.2f}", "CHECK BY EAR" if best[2] > 0.0 else "", flush=True)


NUM = {"thirty": "30", "ten": "10", "twenty": "20", "one": "1", "two": "2", "fifty-two": "52", "fifty": "50", "forty": "40"}
def norm_words(t):
    t = re.sub(r"\*[^*]*\*", "", t).lower().replace("—", " ").replace("-", " ")
    return [NUM.get(w, w) for w in re.findall(r"[a-z0-9']+", t)]


def word_error(a, b):
    """word error rate (Levenshtein on words)"""
    d = list(range(len(b) + 1))
    for i in range(1, len(a) + 1):
        p, d[0] = d[0], i
        for k in range(1, len(b) + 1):
            p, d[k] = d[k], min(d[k] + 1, d[k - 1] + 1, p + (a[i - 1] != b[k - 1]))
    return d[len(b)] / max(1, len(a))


def resample16(w, sr):
    import scipy.signal as ss
    return ss.resample_poly(w, 16000, sr).astype(np.float32)


def write(out, w, sr):
    """trim silence, resample to 48 kHz, light fade; peak -3 dBFS (final loudness is set once on the master mix)."""
    import scipy.signal as ss
    a = np.abs(w); thr = max(1e-4, a.max() * 0.02)
    idx = np.where(a > thr)[0]
    if len(idx): w = w[max(0, idx[0] - int(0.03 * sr)): idx[-1] + int(0.08 * sr)]
    w = ss.resample_poly(w, SR_OUT, sr).astype(np.float32)
    f = int(0.008 * SR_OUT); w[:f] *= np.linspace(0, 1, f); w[-f:] *= np.linspace(1, 0, f)
    w *= 0.708 / max(1e-6, np.abs(w).max())
    os.makedirs(os.path.dirname(out), exist_ok=True); sf.write(out, w, SR_OUT)


if __name__ == "__main__":
    main()
