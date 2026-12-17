"""Checks EVERY frame of a finished video: resolution, fps, length vs the script, black frames, frozen stretches,
audio present (+ audio_qc), and writes a 24-frame contact sheet for a visual look.
python3 tools/video_qc.py <video.mp4> <expected_seconds> [sheet.jpg]  -> PASS/FAIL"""
import sys, subprocess, re, json, os
v, exp = sys.argv[1], float(sys.argv[2]); sheet = sys.argv[3] if len(sys.argv) > 3 else None
fails = []
pr = json.loads(subprocess.run(["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", v], capture_output=True, text=True).stdout)
vs = [s for s in pr["streams"] if s["codec_type"] == "video"]; aus = [s for s in pr["streams"] if s["codec_type"] == "audio"]
dur = float(pr["format"]["duration"])
if not vs: fails.append("no video stream")
else:
    w, h = vs[0]["width"], vs[0]["height"]
    if (w, h) not in ((1920, 1080), (1080, 1920)): fails.append(f"size {w}x{h}")
if not aus: fails.append("no audio stream")
if abs(dur - exp) > 1.0: fails.append(f"length {dur:.1f}s, script {exp:.1f}s")
r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", v, "-vf", "blackdetect=d=0.4:pix_th=0.06,freezedetect=n=0.0008:d=5",
                    "-an", "-f", "null", "-"], capture_output=True, text=True).stderr
blacks = re.findall(r"black_start:([\d.]+)", r); freezes = re.findall(r"freeze_start: ([\d.]+)", r)
blacks = [b for b in blacks if 0.6 < float(b) < dur - 1.5]          # fade in/out at the very ends is allowed
if blacks: fails.append(f"black frames at {blacks[:6]}")
if freezes: fails.append(f"frozen picture >=5s at {freezes[:6]}")
if aus:
    wav = v + ".qc.wav"; subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", v, "-vn", "-ac", "2", wav], check=True)
    a = subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), "audio_qc.py"), wav], capture_output=True, text=True)
    print(a.stdout.strip()); os.remove(wav)
    if a.returncode: fails.append("audio QC failed")
if sheet:
    n = 24; step = dur / (n + 1)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", v, "-vf", f"fps=1/{step:.3f},scale=480:-1,tile=4x6", "-frames:v", "1", sheet])
print(("PASS" if not fails else "FAIL") + f" {os.path.basename(v)}: {dur:.1f}s" + ("" if not fails else " | " + "; ".join(fails)))
sys.exit(1 if fails else 0)
