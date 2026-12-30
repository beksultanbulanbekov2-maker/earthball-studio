"""Phoneme-accurate lip-sync data (free, local; runs in .venv-cb).

1. wav2vec2 (torchaudio WAV2VEC2_ASR_BASE_960H, MIT/BSD) CTC forced alignment of the SCRIPT text on the recorded line
   -> exact start/end of every word (much tighter than whisper word stamps).
2. misaki G2P (Apache-2.0, the Kokoro phonemizer) -> the English phonemes of every word.
3. Phonemes are spread over the word's time span by phoneme weight and mapped to 10 mouth shapes:
   rest A E O U M F L S TH   (M = m/b/p lips closed, F = f/v teeth on lip, U = oo/w/r pucker, L = l tongue up,
   TH = tongue between teeth, S = teeth together: s z t d n k g sh ch j ...).

python tools/phoneme_align.py episodes/<id>/voices/jobs.json  -> voices/phonemes.json {line_id: {"words": [[w,t0,t1]], "vis": [[shape,t0,t1]]}}
Cached per line id.
"""
import json, os, re, sys
import numpy as np, soundfile as sf, torch, torchaudio

VOW = {"æ": "A", "ɑ": "A", "ɐ": "A", "a": "A", "ʌ": "A", "ɒ": "O", "ɔ": "O", "o": "O", "ə": "E", "ᵊ": "E", "ɛ": "E", "e": "E", "ɜ": "E",
       "ɪ": "E", "i": "E", "ʊ": "U", "u": "U", "ɚ": "U", "ɝ": "U"}
DIPH = {"A": ["E", "E"], "I": ["A", "E"], "O": ["O", "U"], "W": ["A", "U"], "Y": ["O", "E"], "Q": ["O", "U"]}   # misaki: eɪ aɪ oʊ aʊ ɔɪ əʊ
CONS = {"m": "M", "b": "M", "p": "M", "f": "F", "v": "F", "w": "U", "ɹ": "U", "r": "U", "l": "L", "θ": "TH", "ð": "TH",
        "ʃ": "U", "ʒ": "U", "ʧ": "U", "ʤ": "U", "j": "E", "h": None}   # h keeps the next vowel shape; others -> S
STOPS = set("pbtdkgɡʔɾT")


def word_visemes(ph):
    """phoneme string of one word -> [(shape, weight)]"""
    out = []; ph = ph.replace("ˈ", "").replace("ˌ", "")
    for i, c in enumerate(ph):
        if c == "ː" and out: out[-1] = (out[-1][0], out[-1][1] + 0.5); continue
        if c in DIPH: out += [(DIPH[c][0], 0.8), (DIPH[c][1], 0.6)]; continue
        if c in VOW: out.append((VOW[c], 1.0)); continue
        if c in CONS:
            v = CONS[c]
            if v is None:                         # h: shape of the following vowel, short
                nxt = next((VOW.get(d) or (DIPH[d][0] if d in DIPH else None) for d in ph[i + 1:] if d in VOW or d in DIPH), "E")
                out.append((nxt, 0.4))
            else: out.append((v, 0.55 if v in ("M", "F") else 0.6))
            continue
        if c.isalpha() or c in "ɡŋʔɾ": out.append(("S", 0.45 if c in STOPS else 0.55))
    return out or [("E", 1.0)]


ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split()
TENS = "_ _ twenty thirty forty fifty sixty seventy eighty ninety".split()


def _num(n):
    if n < 20: return ONES[n]
    if n < 100: return TENS[n // 10] + ("" if n % 10 == 0 else " " + ONES[n % 10])
    if n < 1000: return ONES[n // 100] + " hundred" + ("" if n % 100 == 0 else " " + _num(n % 100))
    if n < 1000000: return _num(n // 1000) + " thousand" + ("" if n % 1000 == 0 else " " + _num(n % 1000))
    return str(n)


def spoken(word):
    """how a script word is said: digits are spelled out (1889 -> eighteen eighty nine, 3000 -> three thousand).
    Without this the aligner dropped every number word and captions lost "3000", "800", "500"."""
    m = re.fullmatch(r"(\D*?)(\d[\d,]*)(\D*)", word)
    if not m: return word
    n = int(m.group(2).replace(",", ""))
    if 1100 <= n <= 1999 and n % 100 != 0: sp = _num(n // 100) + " " + _num(n % 100)      # years
    else: sp = _num(n)
    return (m.group(1) + " " + sp + " " + m.group(3)).strip()


def main():
    jobs = json.load(open(sys.argv[1], encoding="utf-8"))
    out_p = os.path.join(os.path.dirname(os.path.abspath(sys.argv[1])), "phonemes.json")
    res = json.load(open(out_p)) if os.path.exists(out_p) else {}
    todo = [j for j in jobs if j["id"] not in res and os.path.exists(j["out"])]
    if not todo: print("phonemes: all cached"); return
    from misaki import en
    g2p = en.G2P(trf=False, british=False)
    bundle = torchaudio.pipelines.WAV2VEC2_ASR_BASE_960H
    model = bundle.get_model().eval(); labels = bundle.get_labels(); L = {c: i for i, c in enumerate(labels)}
    for j in todo:
        text = re.sub(r"\*[^*]*\*", "", j["text"]).replace("—", " ")
        script = [w for w in text.split() if w.strip()]
        clean = [re.sub(r"[^A-Z']", "", spoken(w).upper()) for w in script]
        keep = [i for i, c in enumerate(clean) if c]
        w, sr = sf.read(j["out"], dtype="float32")
        if w.ndim > 1: w = w.mean(axis=1)
        wav = torchaudio.functional.resample(torch.from_numpy(w)[None], sr, bundle.sample_rate)
        with torch.inference_mode():
            em, _ = model(wav); em = torch.log_softmax(em, dim=-1)
        tokens = []
        for k, i in enumerate(keep):
            tokens += [L[c] for c in clean[i] if c in L]
            if k < len(keep) - 1: tokens.append(L["|"])
        ali, scores = torchaudio.functional.forced_align(em, torch.tensor([tokens], dtype=torch.int32), blank=0)
        fps = em.shape[1] / (wav.shape[1] / bundle.sample_rate)
        spans = torchaudio.functional.merge_tokens(ali[0], scores[0].exp())     # one span per token, in order
        tok_pos = []                                                             # token -> word index (None for '|')
        for k, i in enumerate(keep):
            tok_pos += [k] * len([c for c in clean[i] if c in L])
            if k < len(keep) - 1: tok_pos.append(None)
        word_frames = {}
        for sp, k in zip(spans, tok_pos):
            if k is not None: word_frames.setdefault(k, []).extend([sp.start, sp.end])
        words, vis = [], []
        for k, i in enumerate(keep):
            fr = word_frames.get(k)
            if not fr: continue
            t0, t1 = min(fr) / fps, max(fr) / fps
            t1 = max(t1, t0 + 0.08)
            words.append([script[i], round(t0, 3), round(t1, 3)])
            ph = "".join(tk.phonemes or "" for tk in g2p(spoken(script[i]))[1] if tk.phonemes and tk.phonemes not in "!?.,;:")
            seq_v = word_visemes(ph); tot = sum(wt for _, wt in seq_v); t = t0
            for shape, wt in seq_v:
                d = (t1 - t0) * wt / tot; vis.append([shape, round(t, 3), round(t + d, 3)]); t += d
        res[j["id"]] = {"words": words, "vis": vis}
        print("phonemes", j["id"], len(words), "words", len(vis), "mouth shapes", flush=True)
    json.dump(res, open(out_p, "w"), indent=0)


if __name__ == "__main__":
    main()
