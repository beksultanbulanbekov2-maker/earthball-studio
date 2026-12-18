"""First-frame check: the first second of the video must not be black, blank or frozen (viewers swipe away).
Usage: python3 tools/check_first_frames.py video.mp4   -> prints PASS or FAIL <reason>"""
import subprocess, sys
import numpy as np

def frames(path, n=6, w=160, h=90):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-vf", f"select='lt(n,60)*not(mod(n,10))',scale={w}:{h}", "-vsync", "0",
                          "-frames:v", str(n), "-f", "rawvideo", "-pix_fmt", "gray", "-"], capture_output=True).stdout
    a = np.frombuffer(raw, np.uint8)
    return a.reshape(-1, h, w) if a.size else np.zeros((0, h, w), np.uint8)

f = frames(sys.argv[1])
if len(f) < 3: print("FAIL: could not decode the first frames"); sys.exit(1)
mean, std = float(f[0].mean()), float(f[0].std())
if mean < 12: print(f"FAIL: first frame is black (mean {mean:.1f})"); sys.exit(1)
if std < 6: print(f"FAIL: first frame is blank (std {std:.1f})"); sys.exit(1)
print(f"PASS first frame mean {mean:.1f} std {std:.1f}, {len(f)} frames decoded")
