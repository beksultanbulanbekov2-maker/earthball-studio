# Rendering on the owner's RTX laptop (Windows) with Claude Code

The cloud session cannot control a Windows computer, so rendering on the RTX is done by a Claude Code session that runs
**on the laptop itself** (Claude desktop app → Code tab → folder `C:\EARTHBALL`). That session reads this file.

## One-time setup (the laptop Claude Code does this itself)
1. Tools (install with `winget` if missing): Git, Node.js 22 LTS, Python 3.11, FFmpeg (`Gyan.FFmpeg`), uv (`astral-sh.uv`).
2. Clone: `git clone https://github.com/beksultanbulanbekov2-maker/earthball-studio.git C:\EARTHBALL\earthball-studio`
3. Renderer: `cd remotion3d` → `npm ci`
4. Voice environment (CUDA):
   ```
   uv venv -p 3.11 .venv-cb
   uv pip install -p .venv-cb torch==2.6.0 torchaudio==2.6.0 --index-url https://download.pytorch.org/whl/cu124
   uv pip install -p .venv-cb chatterbox-tts==0.1.7 kokoro==0.9.4 soundfile scipy faster-whisper "setuptools<81" pip
   uv pip install -p .venv-cb "en_core_web_sm @ https://github.com/explosion/spacy-models/releases/download/en_core_web_sm-3.8.0/en_core_web_sm-3.8.0-py3-none-any.whl"
   ```
   (exact versions used in the cloud: `tools/requirements-voice.lock.txt`; there torch is the CPU build)
5. System Python packages for the director: `pip install numpy scipy soundfile`
6. Check: `nvidia-smi` works and `ffmpeg -hide_banner -encoders | findstr nvenc` lists h264_nvenc.

## Every render
```
git pull
python tools/make_ep.py episodes/ep51_zombie_airport/episode.json --start 0 --end 20 --name test20
python tools/make_ep.py episodes/ep51_zombie_airport/episode.json
```
- Voices already approved and committed in `episodes/<id>/voices/` are reused (never re-voiced on the laptop).
- Output: `out/<id>[_name]/<id>_1080p.mp4` and `_720p.mp4` (60 fps, +faststart) and `QC.txt` (must say AUTO QC: PASS).
- The renderer uses the GPU automatically (`--gl=angle` on Windows); NVENC for the final encode when available.
- After a render: look at frames (`ffmpeg -ss <t> -i video -frames:v 1 f.png`) for every scene before calling it done.
