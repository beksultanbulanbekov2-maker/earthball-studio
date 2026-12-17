"""Chatterbox (MIT) batch worker - runs inside .venv-cb.  stdin: JSON list of jobs {text, ref, exaggeration, cfg, out}."""
import json, sys, os, torch, torchaudio
from chatterbox.tts import ChatterboxTTS
dev = "cuda" if torch.cuda.is_available() else "cpu"
model = ChatterboxTTS.from_pretrained(device=dev)
jobs = json.load(sys.stdin)
for j in jobs:
    if os.path.exists(j["out"]): continue
    torch.manual_seed(j.get("seed", 1))
    wav = model.generate(j["text"], audio_prompt_path=j["ref"], exaggeration=j.get("exaggeration", 0.5), cfg_weight=j.get("cfg", 0.5), temperature=j.get("temperature", 0.8))
    torchaudio.save(j["out"], wav, model.sr)
    print("done", j["out"], flush=True)
