"""One-command episode render for the owner's RTX laptop (Windows) — also works on Linux.
voices (Chatterbox on CUDA) -> acting export -> Remotion/three.js render on the GPU -> audio mux -> 60 fps 1080p + 720p copies + covers.

python tools/laptop_render.py ep45_pizza_court [ep46_tea_emergency ...]
Results: output/<id>.mp4 (master), output/phone/<id>_1080p.mp4 and <id>_720p.mp4, episodes/<id>/publish/*.jpg
"""
import json, os, shutil, subprocess, sys, time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
R3 = os.path.join(ROOT, "remotion3d")
WIN = os.name == "nt"


def run(cmd, **kw):
    print(">", " ".join(cmd) if isinstance(cmd, list) else cmd, flush=True)
    subprocess.run(cmd, check=True, shell=WIN and isinstance(cmd, str), **kw)


_NV = None


def has_nvenc():
    """True only if h264_nvenc really encodes (listed is not enough: old driver / no libcuda)."""
    global _NV
    if _NV is None:
        try:
            r = subprocess.run(["ffmpeg", "-v", "error", "-f", "lavfi", "-i", "color=c=black:s=256x256:d=0.2", "-c:v", "h264_nvenc",
                                "-f", "null", "-"], capture_output=True, text=True, timeout=60)
            _NV = r.returncode == 0
        except Exception:
            _NV = False
        print("encoder:", "h264_nvenc (GPU)" if _NV else "libx264 (CPU)", flush=True)
    return _NV


def enc(q1080):
    if has_nvenc():
        return ["-c:v", "h264_nvenc", "-preset", "p6", "-rc", "vbr", "-cq", "21" if q1080 else "23", "-b:v", "0",
                "-maxrate", "4500k" if q1080 else "2500k", "-bufsize", "9000k" if q1080 else "5000k"]
    return ["-c:v", "libx264", "-preset", "slow", "-crf", "22" if q1080 else "23", "-maxrate", "4500k" if q1080 else "2500k",
            "-bufsize", "9000k" if q1080 else "5000k"]


# FluidSynth downloaded by SETUP (tools/get_fluidsynth.ps1) -> on PATH for the orchestra score
for _dp, _dn, _fn in os.walk(os.path.join(ROOT, "tools", "fluidsynth")):
    if "fluidsynth.exe" in _fn or "fluidsynth" in _fn:
        os.environ["PATH"] = _dp + os.pathsep + os.environ.get("PATH", ""); break

TEST = os.environ.get("LR_TEST") == "1"      # quick self-test: 3 seconds of video


def preflight():
    bad = []
    for exe in ("ffmpeg", "ffprobe", "node", "npx"):
        if not shutil.which(exe): bad.append(exe)
    if not os.path.isdir(os.path.join(R3, "node_modules")): bad.append("remotion3d\\node_modules (SETUP_RTX_3D.bat)")
    cb = os.path.join(ROOT, ".venv-cb", "Scripts" if WIN else "bin", "python.exe" if WIN else "python")
    if not os.path.exists(cb): bad.append(".venv-cb (SETUP_RTX_3D.bat)")
    if bad:
        print("\nERROR: missing -> " + ", ".join(bad) + "\nRun SETUP_RTX_3D.bat again, then restart the computer.\n"); sys.exit(1)
    sf2 = any(os.path.isfile(q) for q in (os.path.join(ROOT, "assets", "soundfonts", "FluidR3_GM.sf2"),
                                          "/usr/share/sounds/sf2/FluidR3_GM.sf2", r"C:\soundfonts\FluidR3_GM.sf2"))
    print("preflight OK: ffmpeg, node, voices env, remotion", flush=True)
    print("music:", "orchestra (FluidSynth + FluidR3_GM)" if shutil.which("fluidsynth") and sf2
          else "WARNING backup synth (FluidSynth/SoundFont missing: run SETUP_RTX_3D.bat again)", flush=True)


def one(eid):
    t0 = time.time()
    spec_p = os.path.join(ROOT, "episodes", eid, "episode.json")
    spec = json.load(open(spec_p, encoding="utf-8"))
    land = spec.get("format") == "landscape"
    env = dict(os.environ, CB_FORMAT="landscape" if land else "")
    print(f"\n===== {eid} ({'long 16:9' if land else 'Short 9:16'}) =====", flush=True)
    # 1) voices + acting export into remotion3d/ (public/ + src/timeline.json)
    run([sys.executable, os.path.join(ROOT, "tools", "export_3d.py"), spec_p, "--out", R3] + (["--end", "3"] if TEST else []), env=env)
    # 2) GPU render
    os.makedirs(os.path.join(R3, "out"), exist_ok=True)
    vid = os.path.join(R3, "out", eid + "_video.mp4")
    cores = max(2, (os.cpu_count() or 8) // 2)
    json.dump({"lite": True}, open(os.path.join(R3, "out", "props.json"), "w"))
    fr = " --frames=0-89" if TEST else ""
    if WIN:
        run(f'npx remotion render src/index.ts Video "{vid}" --props=out/props.json --gl=angle --concurrency={cores} --muted --timeout=600000{fr}', cwd=R3)
    else:
        run(["npx", "remotion", "render", "src/index.ts", "Video", vid, "--props=out/props.json", f"--concurrency={cores}", "--muted", "--timeout=600000"] + fr.split(), cwd=R3)
    # 3) mux the mix
    os.makedirs(os.path.join(ROOT, "output", "phone"), exist_ok=True)
    master = os.path.join(ROOT, "output", eid + ".mp4")
    run(["ffmpeg", "-v", "error", "-y", "-i", vid, "-i", os.path.join(R3, "public", "mix.wav"), "-c:v", "copy", "-af", "alimiter=limit=0.85:level=false:attack=2:release=60", "-c:a", "aac", "-b:a", "192k", "-shortest", master])   # true peak <= -1 dB
    # 4) 60 fps phone/laptop copies
    common = ["-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "128k", "-ac", "2", "-ar", "44100", "-movflags", "+faststart"]
    for q, vf, prof, tag in ((True, "fps=60", "high", "_1080p"), (False, "fps=60,scale='if(gt(iw,ih),1280,720)':-2", "main", "_720p")):
        dst = os.path.join(ROOT, "output", "phone", eid + tag + ".mp4")
        try:
            run(["ffmpeg", "-v", "error", "-y", "-i", master, "-vf", vf] + enc(q) + ["-profile:v", prof] + common + [dst])
        except subprocess.CalledProcessError:
            global _NV
            _NV = False
            print("GPU encoder failed -> retry on CPU (libx264)", flush=True)
            run(["ffmpeg", "-v", "error", "-y", "-i", master, "-vf", vf] + enc(q) + ["-profile:v", prof] + common + [dst])
    # 5) covers from a real frame + gate report
    try:
        if TEST: raise RuntimeError("test run: covers are made in the full run")
        title = spec.get("cover_text") or ["", spec.get("title", "").upper()]
        mid = max(2.0, float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", master],
                                            capture_output=True, text=True).stdout or 10) * 0.45)
        run([sys.executable, os.path.join(ROOT, "tools", "frame_cover.py"), eid, f"{mid:.1f}", f"{mid:.1f}", title[0], title[1]])
    except Exception as e:
        print("cover skipped:", e)
    cu = os.path.join(ROOT, "episodes", eid, "publish", "thumbnail_custom.jpg")   # hand-made cover wins over the frame cover
    if os.path.exists(cu): shutil.copy(cu, os.path.join(ROOT, "episodes", eid, "publish", "thumbnail_1280x720.jpg"))
    try:   # YouTube sheet (if missing) + required CC BY music credits, before the gate
        sys.path.insert(0, ROOT); from cbstudio import youtube_meta
        pub = os.path.join(ROOT, "episodes", eid, "publish")
        if not os.path.exists(os.path.join(pub, "YOUTUBE.txt")) and spec.get("youtube"):
            youtube_meta.write_sheet(pub, dict(spec["youtube"], long=spec["youtube"].get("long", land)))
        run([sys.executable, os.path.join(ROOT, "tools", "add_music_credits.py"), eid])
    except Exception as e:
        print("YouTube sheet step:", e)
    ok = True
    try:   # every frame (black / frozen / length / size) + sound (loudness, peaks, silences) on the file you upload
        nfr = len(json.load(open(os.path.join(R3, "src", "timeline.json"), encoding="utf-8"))["frames"])
        run([sys.executable, os.path.join(ROOT, "tools", "video_qc.py"), os.path.join(ROOT, "output", "phone", eid + "_1080p.mp4"),
             f"{nfr / 30:.2f}", os.path.join(ROOT, "episodes", eid, "publish", "qc_sheet.jpg")])
    except Exception as e:
        ok = False; print("VIDEO/SOUND QC FAILED — send a screenshot of this window:", e)
    if TEST:
        print(f"***** TEST {'OK' if ok else 'FAILED'}: 3 seconds rendered and checked *****", flush=True)
        if not ok: sys.exit(1)
        return
    try:
        run([sys.executable, os.path.join(ROOT, "tools", "final_gate.py"), eid])
    except Exception as e:
        ok = False; print("GATE did not pass — send a screenshot of this window:", e)
    print(f"***** {eid}: {'READY FOR YOUTUBE (owner approval)' if ok else 'NOT READY - send a screenshot'} *****", flush=True)
    print(f"===== {eid} done in {(time.time() - t0) / 60:.1f} min -> output\\phone\\{eid}_1080p.mp4", flush=True)


if __name__ == "__main__":
    ids = [a.strip("\\/").split("\\")[-1].split("/")[-1] for a in sys.argv[1:]]
    if not ids:
        print(__doc__); sys.exit(2)
    preflight()
    for e in ids:
        one(e)
