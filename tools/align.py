"""Word timings for every voiced line (faster-whisper, MIT) -> episodes/<id>/voices/words.json {line_id: [[word, t0, t1], ...]}.
The script text stays the truth (captions show the script words); whisper only gives WHEN each word is said.
Runs inside .venv-cb.  python tools/align.py episodes/<id>/voices/jobs.json"""
import json, os, re, sys
from faster_whisper import WhisperModel

jobs = json.load(open(sys.argv[1], encoding="utf-8"))
out_p = os.path.join(os.path.dirname(sys.argv[1]), "words.json")
words = json.load(open(out_p)) if os.path.exists(out_p) else {}
todo = [j for j in jobs if j["id"] not in words]
if todo:
    import torch
    dev = "cuda" if torch.cuda.is_available() else "cpu"
    m = WhisperModel("base.en", device=dev, compute_type="float16" if dev == "cuda" else "int8")
for j in todo:
    script = [w for w in re.sub(r"\*[^*]*\*", "", j["text"]).replace("—", " ").split() if w.strip()]
    segs, _ = m.transcribe(j["out"], word_timestamps=True, language="en", beam_size=5,
                           initial_prompt=" ".join(script))
    heard = [(w.start, w.end) for s in segs for w in (s.words or [])]
    if not heard: heard = [(0.05, 0.3)]
    # map script words onto heard word slots in order (stretch when counts differ)
    res = []
    for i, w in enumerate(script):
        k = min(len(heard) - 1, int(i * len(heard) / len(script)))
        a, b = heard[k]
        if len(heard) < len(script):                 # several script words share one heard slot: split it
            grp = [q for q in range(len(script)) if min(len(heard) - 1, int(q * len(heard) / len(script))) == k]
            p = grp.index(i); a, b = a + (b - a) * p / len(grp), a + (b - a) * (p + 1) / len(grp)
        res.append([w, round(a, 3), round(b, 3)])
    words[j["id"]] = res
    print("aligned", j["id"], len(script), "words", flush=True)
json.dump(words, open(out_p, "w"), indent=0)
