"""True-peak-safe lookahead limiter (numpy/scipy, no ffmpeg alimiter: alimiter produced isolated +1 dB spikes on EP49).

python tools/peak_limit.py in.wav out.wav [ceiling_dbfs=-2.0]
- measures peaks on a 4x oversampled copy (inter-sample peaks), builds a gain curve that is never above what each peak needs
  (5 ms lookahead min-filter, then a box smooth inside that window, then a 120 ms release), applies it, writes 48 kHz float WAV.
- the result can never exceed the ceiling (checked at the end on a 4x oversampled copy; exits 1 if it does).
"""
import sys
import numpy as np
import soundfile as sf
from scipy.ndimage import minimum_filter1d, uniform_filter1d
from scipy.signal import resample_poly, lfilter

OUT_SR = 48000


def true_peak(x, sr):
    up = resample_poly(x, 4, 1, axis=0)
    return float(np.abs(up).max()) if len(up) else 0.0


def limit(x, sr, ceiling):
    up = np.abs(resample_poly(x, 4, 1, axis=0)).max(axis=1)
    n = len(x)
    pk = up[: n * 4].reshape(n, 4).max(axis=1) if len(up) >= n * 4 else np.pad(up, (0, n * 4 - len(up))).reshape(n, 4).max(axis=1)
    pk = np.maximum(pk, np.abs(x).max(axis=1))
    req = np.minimum(1.0, ceiling / np.maximum(pk, 1e-9))
    la = max(3, int(0.005 * sr))                       # 5 ms lookahead
    g = minimum_filter1d(req, size=2 * la + 1, mode="nearest")
    g = uniform_filter1d(g, size=la, mode="nearest")    # smooth attack, stays inside the min window -> g <= req at every peak
    a = np.exp(-1.0 / (0.120 * sr))                    # release: gain recovers slowly, never rises above g
    rel = lfilter([1 - a], [1, -a], g)
    g = np.minimum(g, np.maximum(rel, g.min()))
    g = np.minimum(g, req)
    return x * g[:, None]


def main():
    src, dst = sys.argv[1], sys.argv[2]
    ceil_db = float(sys.argv[3]) if len(sys.argv) > 3 else -2.0
    ceiling = 10 ** (ceil_db / 20)
    x, sr = sf.read(src, dtype="float64", always_2d=True)
    if x.shape[1] == 1:
        x = np.repeat(x, 2, axis=1)
    if sr != OUT_SR:
        x = resample_poly(x, OUT_SR, sr, axis=0); sr = OUT_SR
    y = x
    for _ in range(3):                                  # resampling/smoothing can leave a hair over: repeat until clean
        y = limit(y, sr, ceiling * 0.98)
        tp = true_peak(y, sr)
        if tp <= ceiling:
            break
    sf.write(dst, y.astype(np.float32), sr, subtype="FLOAT")
    tp_db = 20 * np.log10(max(tp, 1e-9))
    print(f"peak_limit: in {20*np.log10(max(true_peak(x, sr),1e-9)):.2f} dBTP -> out {tp_db:.2f} dBTP (ceiling {ceil_db} dB)")
    sys.exit(0 if tp <= ceiling * 1.0001 else 1)


if __name__ == "__main__":
    main()
