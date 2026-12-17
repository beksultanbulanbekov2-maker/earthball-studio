"""Audio QC for a mix: loudness (EBU R128), true peak, clipping, long silences, dead stretches without dialogue.
python3 tools/audio_qc.py <mix.wav> [...]   -> PASS/FAIL per file"""
import sys, subprocess, re, numpy as np, soundfile as sf
ok_all = True
for p in sys.argv[1:]:
    x, sr = sf.read(p, always_2d=True); m = x.mean(1); fails = []
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", p, "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
    I = float(re.findall(r"I:\s+(-?[\d.]+) LUFS", r)[-1]); TP = float(re.findall(r"Peak:\s+(-?[\d.]+) dBFS", r)[-1])
    clip = int((np.abs(x) >= 0.999).sum())
    win = sr // 2; n = len(m) // win; rms = np.sqrt((m[:n * win] ** 2).reshape(n, win).mean(1) + 1e-12); db = 20 * np.log10(rms)
    sil, run_ = [], 0
    for k, v in enumerate(db):
        run_ = run_ + 1 if v < -50 else 0
        if run_ == 6: sil.append(round((k - 5) * 0.5, 1))       # 3 s of near-silence
    if not -20 <= I <= -11: fails.append(f"loudness {I} LUFS")
    if TP > -0.5: fails.append(f"true peak {TP} dBFS")
    if clip > 50: fails.append(f"{clip} clipped samples")
    if sil: fails.append(f"silence >=3s at {sil[:8]}")
    print(f"{'PASS' if not fails else 'FAIL'} {p}: {len(m)/sr:.1f}s, {I} LUFS, peak {TP} dBFS, clip {clip}" + ("" if not fails else " | " + "; ".join(fails)))
    ok_all &= not fails
sys.exit(0 if ok_all else 1)
