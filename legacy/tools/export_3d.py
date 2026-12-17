"""Export an episode's acting data for the Remotion/three.js 3D renderer (remotion3d/).
Python keeps story, voices, music, lip-sync, emotions, turns, clay body; three.js does the real 3D world (lights, shadows, DOF, camera).

python3 tools/export_3d.py episodes/<id>/episode.json --start 0 --end 10
 -> remotion3d/public/mix.wav, remotion3d/public/chars/<name>/<frame>.png, remotion3d/src/timeline.json
"""
import argparse, json, math, os, shutil, subprocess, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0, ROOT)
import numpy as np
from PIL import Image
from cbstudio import render as R, ball, lipsync

FPS = 30
DQ = 420          # sprite raster diameter


def _fix_exit_enter(lst):
    """Owner bug 2026-12-04: an `exit` and an `enter` of the same ball inside one `together` (scene change) hid the ball for
    the whole next scene (exit's hide lands after enter's show). The enter already repositions the ball, so drop that exit."""
    def enters(L):
        out = set()
        for x in L:
            if isinstance(x, dict):
                if "enter" in x: out.add(x["enter"])
                if "together" in x: out |= enters(x["together"])
        return out
    n = 0
    for st in lst:
        if isinstance(st, dict) and isinstance(st.get("together"), list):
            n += _fix_exit_enter(st["together"])
            ent = enters(st["together"])
            keep = [x for x in st["together"] if not (isinstance(x, dict) and "exit" in x and x["exit"] in ent)]
            n += len(st["together"]) - len(keep); st["together"] = keep
    if n: print(f"[spec] removed {n} exit(s) that would hide re-entering balls", flush=True)
    return n


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("spec"); ap.add_argument("--start", type=float, default=0.0)
    ap.add_argument("--end", type=float, default=None); ap.add_argument("--out", default=os.path.join(ROOT, "remotion3d"))
    a = ap.parse_args()
    spec = json.load(open(a.spec))
    _fix_exit_enter(spec.get("script", []))
    ep = R.Episode(spec, os.path.dirname(os.path.abspath(a.spec)))
    end = a.end or ep.duration
    pub = os.path.join(a.out, "public"); os.makedirs(pub, exist_ok=True)
    wav = os.path.join(pub, "mix_full.wav"); ep.mix_audio(wav)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(a.start), "-t", str(end - a.start), "-i", wav, os.path.join(pub, "mix.wav")], check=True)
    os.remove(wav)
    if os.path.exists(wav + ".music_used.json") and spec.get("music_lib"):   # CC BY credits for tools/add_music_credits.py + final_gate
        os.makedirs(os.path.join(ROOT, "output"), exist_ok=True)
        shutil.copyfile(wav + ".music_used.json", os.path.join(ROOT, "output", spec.get("id", os.path.basename(os.path.dirname(os.path.abspath(a.spec)))) + ".mp4.audio.wav.music_used.json"))
    cdir = os.path.join(pub, "chars"); shutil.rmtree(cdir, ignore_errors=True)
    ball.LIT = True
    pdir = os.path.join(pub, "props"); shutil.rmtree(pdir, ignore_errors=True); os.makedirs(pdir)
    fxdir = os.path.join(pub, "fx"); shutil.rmtree(fxdir, ignore_errors=True); os.makedirs(fxdir)
    saved = {}
    def prop_img(p):
        key = p.get("emoji") or p.get("image")
        if key not in saved:
            im = R._emoji(p["emoji"], 512) if "emoji" in p else Image.open(os.path.join(ep.base, p["image"])).convert("RGBA")
            fn = f"p{len(saved)}.png"; im.save(os.path.join(pdir, fn)); saved[key] = (fn, im.width / max(im.width, im.height), im.height / max(im.width, im.height))
        return saved[key]
    V3 = spec.get("engine") == "v3"
    if V3:
        from cbstudio import face3
        faces = {n: face3.Face3(n, FPS) for n in ep.chars}
    frames = []
    nF = int(round((end - a.start) * FPS))
    for k in range(nF):
        t = a.start + k / FPS
        fi = min(int(round(t * ep.fps)), 10 ** 9)
        cam0 = ep.camera(t)
        scn = ep._scene_at(t)
        fr = {"t": round(t, 4), "scene": scn[0] if scn else None, "chars": {}}
        for name, c in ep.chars.items():
            st = ep.char_state(name, t, cam0)
            if not st: continue
            x, y, size = st
            amp = 0.0
            for (t0, env, who) in ep.talk:
                if who == name and t0 - 0.2 <= t < t0 + len(env) / ep.fps + 0.25:
                    ks = [int((t - t0) * ep.fps) + o for o in range(-9, 10, 3)]
                    amp = max(amp, sum(float(env[q]) for q in ks if 0 <= q < len(env)) / len(ks))
            ph = (R._h(name) % 628) / 100.0
            ftl = ep.face_tl.get(name)
            face = ftl[min(len(ftl) - 1, max(0, fi))] if ftl else 1
            turn = ep._turn(name, t, face, amp, ph)
            P = R._acting(c, t)
            hz, hsq = ep._hop_at(name, t)
            br = math.sin(6.283 * P["bf"] * t + ph) * 0.7 + R._sn(t * 0.4, R._h(name) % 997 + 5) * 0.3
            sq = 0.94 * P["hscale"] * (1 + P["breath"] * br) * (1 + hsq * P["bounce"])
            emo = c["emo"].at(t)
            tl = ep.mouth_tl.get(name)
            vis = tl[min(len(tl) - 1, max(0, fi))] if tl else None
            mouth = vis or lipsync.REST.get(emo, "line")
            wk = 0.0; lean_w = 0.0
            if V3:
                hop_w, sq_w, dirn, wk = faces[name].walk(t, x, size * min(R.W, R.H))
                if wk > 0.25: turn = turn + (0.7 * dirn - turn) * min(1.0, (wk - 0.25) * 2.5)
                sq *= 1 + sq_w; hz = hz + hop_w / max(0.3, P["bounce"]); lean_w = 0.14 * dirn * min(1.0, wk)
                fp, mp, special, edx, edy = faces[name].step(t, emo, amp, vis, min(1.0, hz / 0.08) if wk < 0.1 else 0.0)
                spr, pad = ball.render_ball_v3(c["flagT"].at(t), DQ, fp, turn, c["cfg"].get("shape", "ball"), c["acc"].at(t), mp, special, edx, edy)
            else:
                spr, pad = ball.render_ball(c["flagT"].at(t), DQ, emo, turn, c["cfg"].get("shape", "ball"), c["acc"].at(t), (round(turn * 0.8, 1), 0.0), mouth)
            spr = spr.resize((spr.width, max(1, round(spr.height * sq))), Image.BICUBIC)
            sd = R._h(name) % 997
            spr = R._plasticine(spr, int(pad * sq), t, sd, sq, amp, lean_px=DQ * (P["lean"] * (1 if turn >= 0 else -1) * (0.5 + amp) + 0.05 * R._sn(t * 0.45, sd + 3) + lean_w), wob_amp=P["wob"])
            os.makedirs(os.path.join(cdir, name), exist_ok=True)
            spr.save(os.path.join(cdir, name, f"{k}.png"), optimize=False, compress_level=1)
            fr["chars"][name] = {"x": round(x / R.W, 4), "y": round(y / R.H, 4), "size": round(size * P["scale"], 4),
                                 "hop": round(hz * P["bounce"], 4), "w": spr.width / DQ, "h": spr.height / DQ, "emo": emo, "talk": round(amp, 3), "walk": round(wk, 3)}
        fr["props"] = []
        for p in ep.props:
            if not (p["t0"] <= t < p["t1"]) or "to" in p or not isinstance(p.get("at"), (list, tuple)): continue
            fn, pw, ph = prop_img(p)
            kk = R.ease("back", min(1, (t - p["t0"]) / 0.25))
            fr["props"].append({"id": p.get("id", fn), "img": fn, "x": round(p["at"][0], 4), "y": round(p["at"][1], 4),
                                "size": round(float(p.get("size", 0.18)) * kk, 4), "w": round(pw, 3), "h": round(ph, 3),
                                "rot": round(math.sin((t - p["t0"]) * 3) * p.get("wobble", 6) * 0.5, 2)})
        if any(0 <= t - b["t"] < 2.2 for b in ep.booms):      # cartoon explosion = screen overlay frame
            ov = Image.new("RGBA", (R.W, R.H), (0, 0, 0, 0))
            for b in ep.booms:
                if 0 <= t - b["t"] < 2.2: R._draw_boom(ov, t - b["t"], b)
            ov.resize((R.W // 2, R.H // 2), Image.LANCZOS).save(os.path.join(fxdir, f"{k}.png"), compress_level=1); fr["fx"] = 1
        frames.append(fr)
    caps = [{"t0": round(t0 - a.start, 3), "t1": round(t1 - a.start, 3), "who": who, "words": [[w, round(x0 - a.start, 3), round(x1 - a.start, 3)] for (w, x0, x1) in words]}
            for (t0, t1, words, who) in ep.captions if t1 > a.start and t0 < end]
    texts = [{"t0": round(t0 - a.start, 3), "t1": round(t1 - a.start, 3), "text": txt} for (t0, t1, txt, yy, sz, col) in ep.texts if t1 > a.start and t0 < end]
    grades = [{"t0": round(g[0] - a.start, 3), "t1": round(g[1] - a.start, 3), "kind": g[2], "fade": g[3]} for g in ep.grades if g[1] > a.start and g[0] < end]
    shakes = [[round(a0 - a.start, 3), round(a1 - a.start, 3), amp] for (a0, a1, amp) in getattr(ep, "cam_shakes", []) if a1 > a.start and a0 < end] if V3 else []
    flashes = [[round(f[0] - a.start, 3), round(f[1] - a.start, 3)] for f in getattr(ep, "flashes", []) if f[1] > a.start and f[0] < end] if V3 else []
    shakes += [[fl[0], round(fl[0] + 0.7, 3), 0.008] for fl in flashes]
    json.dump({"v3": V3, "shakes": shakes, "flashes": flashes, "fps": FPS, "format": spec.get("format", "short"), "frames": frames, "captions": caps, "texts": texts, "grades": grades, "duration": round(end - a.start, 3)},
              open(os.path.join(a.out, "src", "timeline.json"), "w"))
    print("exported", nF, "frames,", sum(len(f["chars"]) for f in frames), "sprites")


if __name__ == "__main__":
    main()
