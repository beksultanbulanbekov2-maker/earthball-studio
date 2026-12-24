"""One command per episode (cloud or the owner's RTX laptop, Windows or Linux):
voices -> word timing -> director (timeline + mix) -> three.js render on the GPU -> master audio (two-pass loudnorm)
-> 1080p60 + 720p60 MP4 -> automatic QC report.

python tools/make_ep.py episodes/ep51_zombie_airport/episode.json [--start 0 --end 20] [--lite] [--name test20]
Output: out/<id>[_<name>]/  (video.mp4 = silent render, <id>_1080p.mp4, <id>_720p.mp4, QC.txt)
"""
import argparse, json, os, re, shutil, subprocess, sys, time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
R3 = os.path.join(ROOT, "remotion3d")
WIN = os.name == "nt"
sys.path.insert(0, os.path.join(ROOT, "tools"))


def run(cmd, **kw):
    print(">", " ".join(cmd), flush=True)
    subprocess.run(cmd, check=True, shell=False, **kw)


def venv_py():
    p = os.path.join(ROOT, ".venv-cb", "Scripts" if WIN else "bin", "python.exe" if WIN else "python")
    if not os.path.exists(p): raise SystemExit("voice environment missing: run tools/setup (see README) first")
    return p


def npx():
    return shutil.which("npx.cmd" if WIN else "npx") or "npx"


def has_gpu():
    try: return subprocess.run(["nvidia-smi"], capture_output=True).returncode == 0
    except Exception: return False


def has_nvenc():
    r = subprocess.run(["ffmpeg", "-v", "error", "-f", "lavfi", "-i", "color=c=black:s=256x256:d=0.2", "-c:v", "h264_nvenc", "-f", "null", "-"],
                       capture_output=True)
    return r.returncode == 0


def voice_jobs(spec, base):
    import eb4
    jobs = []
    def walk(steps):
        for st in steps:
            if "together" in st: walk(st["together"])
            elif "say" in st:
                name = st["say"]; c = spec["cast"][name]
                lid = eb4.Episode.line_id(None, name, st["text"])
                jobs.append({"id": lid, "text": st["text"], "voice": {**c["voice"], **st.get("voice_ov", {})}, "emo": st.get("emo", "normal"),
                             "delivery": st.get("delivery", ""), "takes": int(spec.get("voice_takes", 2)),
                             "out": os.path.join(base, "voices", lid + ".wav")})
    walk(spec["script"])
    uniq = {j["id"]: j for j in jobs}
    return list(uniq.values())


def loudnorm(src, dst, I=-14.0, TP=-1.5):
    """two-pass linear loudnorm. If the peaks would not allow the gain (linear mode would silently fall back or stay quiet,
    EP51 came out at -15.5 LUFS), first lift by the missing gain through our own true-peak limiter (tools/peak_limit.py)."""
    r = subprocess.run(["ffmpeg", "-hide_banner", "-i", src, "-af", f"loudnorm=I={I}:TP={TP}:LRA=11:print_format=json", "-f", "null", "-"],
                       capture_output=True, text=True)
    m = json.loads(r.stderr[r.stderr.rfind("{"):])
    need = I - float(m["input_i"])
    if float(m["input_tp"]) + need > TP - 0.2:
        import soundfile as sf
        w, sr = sf.read(src, dtype="float32"); w = w * (10 ** ((need + 0.6) / 20))
        pre = dst + ".pre.wav"; lim = dst + ".lim.wav"; sf.write(pre, w, sr, subtype="FLOAT")
        run([sys.executable, os.path.join(ROOT, "tools", "peak_limit.py"), pre, lim, str(TP - 0.5)])
        os.remove(pre); _loudnorm2(lim, dst, I, TP); os.remove(lim); return
    _loudnorm2(src, dst, I, TP)


def _loudnorm2(src, dst, I, TP):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-i", src, "-af", f"loudnorm=I={I}:TP={TP}:LRA=11:print_format=json", "-f", "null", "-"],
                       capture_output=True, text=True)
    m = json.loads(r.stderr[r.stderr.rfind("{"):])
    af = (f"loudnorm=I={I}:TP={TP}:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}"
          f":measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true,aresample=48000")
    run(["ffmpeg", "-v", "error", "-y", "-i", src, "-af", af, "-ar", "48000", "-c:a", "pcm_s16le", dst])


def true_peak(path):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", path, "-af", "ebur128=peak=true", "-vn", "-f", "null", "-"], capture_output=True, text=True).stderr
    tp = re.findall(r"Peak:\s+(-?[\d.]+) dBFS", r)
    return float(tp[-1]) if tp else 0.0


def mux(vid, wav, out, enc, gain_db=0.0):
    run(["ffmpeg", "-v", "error", "-y", "-i", vid, "-i", wav, "-map", "0:v", "-map", "1:a", "-r", "60"] + enc +
        ["-pix_fmt", "yuv420p", "-af", f"volume={gain_db}dB", "-c:a", "aac", "-b:a", "256k", "-ar", "48000", "-shortest", "-movflags", "+faststart", out])


def qc(path, report):
    lines = []
    def ff(args):
        return subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", path] + args + ["-f", "null", "-"], capture_output=True, text=True).stderr
    pr = json.loads(subprocess.run(["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", path], capture_output=True, text=True).stdout)
    v = next(s for s in pr["streams"] if s["codec_type"] == "video"); a = next((s for s in pr["streams"] if s["codec_type"] == "audio"), None)
    lines.append(f"file: {os.path.basename(path)}  {v['width']}x{v['height']}  fps {v['r_frame_rate']}  dur {float(pr['format']['duration']):.2f}s  "
                 f"size {int(pr['format']['size']) / 1e6:.1f} MB  audio {a['codec_name'] if a else 'NONE'} {a.get('sample_rate') if a else ''}")
    blk = re.findall(r"black_start:([\d.]+) black_end:([\d.]+)", ff(["-vf", "blackdetect=d=0.4:pix_th=0.08", "-an"]))
    frz = re.findall(r"freeze_start: ([\d.]+)", ff(["-vf", "freezedetect=n=0.002:d=2.5", "-an"]))
    sil = re.findall(r"silence_start: ([\d.]+)", ff(["-af", "silencedetect=n=-50dB:d=2.0", "-vn"]))
    eb = ff(["-af", "ebur128=peak=true", "-vn"])
    I = re.findall(r"I:\s+(-?[\d.]+) LUFS", eb); TP = re.findall(r"Peak:\s+(-?[\d.]+) dBFS", eb)
    # blackouts written in the script (timeline "black", <= 1.5 s) are story cuts, not render failures
    try:
        tl = json.load(open(os.path.join(R3, "public", "v4", "timeline.json"))); fps = tl["fps"]
        planned = [(a / fps, b / fps) for a, b in tl.get("black", [])]
    except Exception: planned = []
    intended = [b for b in blk if any(abs(float(b[0]) - a) < 0.25 and float(b[1]) <= e + 0.25 and e - a <= 1.5 for a, e in planned)]
    if intended: lines.append(f"planned blackouts (script, not errors): {intended}")
    blk = [b for b in blk if b not in intended]
    ok = not blk and not frz and not sil and I and abs(float(I[-1]) + 14) <= 1.0 and TP and float(TP[-1]) <= -1.0 and a is not None
    lines += [f"black segments: {blk or 'none'}", f"frozen >2.5s: {frz or 'none'}", f"silence >2s: {sil or 'none'}",
              f"loudness: {I[-1] if I else '?'} LUFS (target -14 +/-1), true peak {TP[-1] if TP else '?'} dBFS (max -1.0)",
              "AUTO QC: " + ("PASS" if ok else "FAIL")]
    open(report, "a", encoding="utf-8").write("\n".join(lines) + "\n\n")
    print("\n".join(lines), flush=True)
    return ok


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("spec"); ap.add_argument("--start", type=float, default=0.0)
    ap.add_argument("--end", type=float, default=None); ap.add_argument("--lite", action="store_true")
    ap.add_argument("--name", default=""); ap.add_argument("--frames", default=None, help="render only a frame range a-b (preview)")
    ap.add_argument("--concurrency", default=None); ap.add_argument("--skip-voices", action="store_true")
    ap.add_argument("--skip-render", action="store_true", help="reuse out/.../video.mp4, only redo audio + deliveries + QC")
    a = ap.parse_args()
    T0 = time.time()
    spec_p = os.path.abspath(a.spec); spec = json.load(open(spec_p, encoding="utf-8")); base = os.path.dirname(spec_p)
    eid = spec["id"]; out = os.path.join(ROOT, "out", eid + (f"_{a.name}" if a.name else "")); os.makedirs(out, exist_ok=True)
    # 1) voices + word timings (cached per line)
    if not a.skip_voices:
        jobs = voice_jobs(spec, base); os.makedirs(os.path.join(base, "voices"), exist_ok=True)
        jp = os.path.join(base, "voices", "jobs.json"); json.dump(jobs, open(jp, "w", encoding="utf-8"), indent=1)
        run([venv_py(), os.path.join(ROOT, "tools", "voices.py"), jp])
        run([venv_py(), os.path.join(ROOT, "tools", "align.py"), jp])
    # 2) director
    cmd = [sys.executable, os.path.join(ROOT, "tools", "eb4.py"), spec_p, "--start", str(a.start)]
    if a.end: cmd += ["--end", str(a.end)]
    run(cmd)
    # 3) GPU render (silent), audio is mastered separately
    gpu = has_gpu()
    gl = "angle" if WIN else "angle-egl"      # angle-egl on Linux: GPU, or multi-threaded llvmpipe (10x faster than swangle)
    conc = a.concurrency or str(max(1, (os.cpu_count() or 4) // (2 if gpu else 1)))
    vid = os.path.join(out, "video.mp4")
    props = json.dumps({"lite": bool(a.lite)})
    rc = [npx(), "remotion", "render", "src/index.ts", "EB", vid, f"--gl={gl}", f"--concurrency={conc}", "--muted",
          "--codec=h264", "--crf=16", "--timeout=300000", "--pixel-format=yuv420p", f"--props={props}", "--log=error"]
    if a.frames: rc.append(f"--frames={a.frames}")
    if not (a.skip_render and os.path.exists(vid)): run(rc, cwd=R3)
    # 4) master audio + deliveries
    mix = os.path.join(R3, "public", "v4", "mix.wav"); master = os.path.join(out, "master.wav")
    loudnorm(mix, master, TP=-2.0)
    enc = (["-c:v", "h264_nvenc", "-preset", "p6", "-rc", "vbr", "-cq", "19", "-b:v", "0", "-maxrate", "12M", "-bufsize", "24M"] if has_nvenc()
           else ["-c:v", "libx264", "-preset", "slow", "-crf", "18", "-maxrate", "12M", "-bufsize", "24M"])
    f1080 = os.path.join(out, f"{eid}{'_' + a.name if a.name else ''}_1080p.mp4"); f720 = f1080.replace("_1080p", "_720p")
    # AAC overshoot is not monotonic in gain (EP52: 0 dB -> -0.6 dBTP, -0.7 dB -> +1.9 dBTP), so never loop full video encodes.
    # Instead: oversampled limiter on the master, test-encode the AUDIO only, pick the first setting that passes, encode video once.
    best = None
    for vol, lim in ((0.0, 0.70), (0.6, 0.63), (1.0, 0.60), (1.4, 0.56), (0.0, 0.50)):
        cand = master + f".v{vol}.wav"; m4a = cand + ".m4a"
        run(["ffmpeg", "-v", "error", "-y", "-i", master, "-af", f"volume={vol}dB,aresample=192000,alimiter=limit={lim}:attack=0.5:release=50:level=false,aresample=48000",
             "-c:a", "pcm_s16le", cand])
        run(["ffmpeg", "-v", "error", "-y", "-i", cand, "-c:a", "aac", "-b:a", "320k", "-ar", "48000", m4a])
        eb = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", m4a, "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
        I = float(re.findall(r"I:\s+(-?[\d.]+) LUFS", eb)[-1]); tp = float(re.findall(r"Peak:\s+(-?[\d.]+) dBFS", eb)[-1])
        print(f"audio test vol {vol:+.1f} lim {lim}: {I:.1f} LUFS, {tp:.1f} dBTP", flush=True)
        if tp <= -1.2 and -15.0 <= I <= -13.0: best = m4a; break
    best = best or m4a
    run(["ffmpeg", "-v", "error", "-y", "-i", vid, "-i", best, "-map", "0:v", "-map", "1:a", "-r", "60"] + enc +
        ["-pix_fmt", "yuv420p", "-c:a", "copy", "-shortest", "-movflags", "+faststart", f1080])
    run(["ffmpeg", "-v", "error", "-y", "-i", f1080, "-vf", ("scale=1280:-2:flags=lanczos" if spec.get("format", "landscape") == "landscape" else "scale=720:-2:flags=lanczos"), "-r", "60", "-c:v", "libx264", "-preset", "slow",
         "-crf", "21", "-pix_fmt", "yuv420p", "-c:a", "copy", "-movflags", "+faststart", f720])
    rep = os.path.join(out, "QC.txt"); open(rep, "w").write(f"EARTHBALL auto QC {eid} {time.strftime('%Y-%m-%d %H:%M')}\n\n")
    ok = qc(f1080, rep) & qc(f720, rep)
    print(f"\nDONE in {(time.time() - T0) / 60:.1f} min -> {f1080}\n{'QC PASS' if ok else 'QC FAIL: see ' + rep}")


if __name__ == "__main__":
    main()
