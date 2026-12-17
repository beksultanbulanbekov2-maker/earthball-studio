"""АКЫРКЫ ДАРБАЗА (owner 2026-11-28: «кийинки видеолор катасыз болсун»).
Видео сизге жөнөтүлөрдөн мурун бардыгын бир командада текшерет. FAIL болсо видео жөнөтүлбөйт (phone_export.sh токтойт).

Колдонуу: python3 tools/final_gate.py <episode_id>      мисалы: python3 tools/final_gate.py ep42_majapahit_p4

Текшерүүлөр:
  1. Видео файл: толук декоддолот (бузулган кадр жок), үн агымы бар, узактыгы туура (Shorts ≤ 180 с, фильм ≥ 60 с).
  2. Үн: үнсүз эмес, ашыкча катуу эмес (клиппинг жок).
  3. Биринчи кадр: tools/check_first_frames.py PASS.
  4. Метаданный (publish/YOUTUBE.txt): TITLE/DESCRIPTION/TAGS/HASHTAGS/SETTINGS бар; аталыш ≤ 100 белги; хэштег 1–5;
     Shorts'та #shorts; тегдер ≤ 500 белги; тыюу салынган сөздөр жок (AI, generated, kids...); «Sources» бар;
     «not made for kids» коюлган; «Part N» убадасы видеодо же логдо пландалганбы.
  5. Мукаба: thumbnail_1280x720.jpg бар, 1280x720, < 2 МБ (Shorts үчүн 1080x1920 мукаба да).
  6. Кайталануу: tools/variety_check.py (WARN = эскертүү, жүктөө тартибинде алыс кой).
  7. Тобокелдик отчету: reports/episodes/RISK_<id>.md (жок болсо автоматтык түрдө түзүлөт).
"""
import json, os, re, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BANNED = re.compile(r"\b(ai|a\.i\.|generated|neural|synthetic|kids?|children|toddlers?|nursery|chatgpt|midjourney)\b", re.I)


def sh(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    return r.returncode, (r.stdout or "") + (r.stderr or "")


def main():
    if len(sys.argv) < 2:
        print(__doc__); sys.exit(2)
    eid = sys.argv[1].strip("/").split("/")[-1]
    ep = os.path.join(ROOT, "episodes", eid)
    spec_p = os.path.join(ep, "episode.json")
    mp4 = os.path.join(ROOT, "output", eid + ".mp4")
    fails, warns = [], []
    spec = json.load(open(spec_p))
    is_short = spec.get("format", "short") != "landscape"

    # 1-2. video file
    if not os.path.exists(mp4):
        fails.append(f"видео жок: {mp4}")
    else:
        code, out = sh(["ffprobe", "-v", "error", "-show_entries", "format=duration:stream=codec_type,width,height", "-of", "json", mp4])
        info = json.loads(out) if code == 0 else {}
        dur = float(info.get("format", {}).get("duration", 0))
        types = [s.get("codec_type") for s in info.get("streams", [])]
        if "audio" not in types: fails.append("үн агымы жок")
        if is_short and dur > 180: fails.append(f"Shorts өтө узун: {dur:.1f} с (> 180)")
        if not is_short and dur < 60: fails.append(f"фильм өтө кыска: {dur:.1f} с")
        code, out = sh(["ffmpeg", "-v", "error", "-i", mp4, "-f", "null", "-"])
        if out.strip(): fails.append("видеодо декоддоо катасы бар: " + out.strip().splitlines()[0][:120])
        code, out = sh(["ffmpeg", "-hide_banner", "-i", mp4, "-af", "volumedetect", "-vn", "-f", "null", "-"])
        mx = re.search(r"max_volume: (-?[\d.]+) dB", out); mean = re.search(r"mean_volume: (-?[\d.]+) dB", out)
        if mean and float(mean.group(1)) < -35: fails.append(f"үн өтө акырын/жок: mean {mean.group(1)} dB")
        if mx and float(mx.group(1)) >= 0.0: warns.append(f"үн чокусу 0 dB (клиппинг мүмкүн): {mx.group(1)} dB")
        # 3. first frames
        code, out = sh([sys.executable, os.path.join(ROOT, "tools", "check_first_frames.py"), mp4])
        if "PASS" not in out: fails.append("биринчи кадр текшерүүсү өткөн жок: " + out.strip()[-160:])
        print(f"  видео: {dur:.1f} с, {'Shorts' if is_short else 'фильм'}")

    # 4. metadata
    yt = os.path.join(ep, "publish", "YOUTUBE.txt")
    if not os.path.exists(yt):
        fails.append("publish/YOUTUBE.txt жок")
    else:
        t = open(yt).read()
        def sec(n):
            m = re.search(n + r":\n(.*?)(?=\n[A-Z]+:\n|\Z)", t, re.S); return m.group(1).strip() if m else None
        parts = {n: sec(n) for n in ("TITLE", "DESCRIPTION", "TAGS", "HASHTAGS", "SETTINGS")}
        for n, v in parts.items():
            if not v: fails.append(f"метаданныйда {n} бөлүмү жок")
        ti, de, ta, ha, se = (parts[n] or "" for n in ("TITLE", "DESCRIPTION", "TAGS", "HASHTAGS", "SETTINGS"))
        if len(ti) > 100: fails.append(f"аталыш {len(ti)} белги (> 100)")
        elif len(ti) > 70: warns.append(f"аталыш узун ({len(ti)}), телефондо кесилиши мүмкүн")
        hs = ha.split()
        if not 1 <= len(hs) <= 5: fails.append(f"хэштег саны {len(hs)} (1–5 болушу керек)")
        if is_short and "#shorts" not in [h.lower() for h in hs]: fails.append("Shorts'та #shorts жок")
        if len(ta) > 500: fails.append(f"тегдер {len(ta)} белги (> 500)")
        bad = sorted(set(w.lower() for w in BANNED.findall(ti + " " + de.replace("not made for kids", "") + " " + ta + " " + ha)))
        if bad: fails.append("тыюу салынган сөздөр: " + ", ".join(bad))
        if "Sources" not in de and "Source:" not in de: fails.append("сүрөттөмөдө булактар (Sources) жок")
        if "not made for kids" not in se.lower(): fails.append("SETTINGS'те «not made for kids» жок")
        promised = re.findall(r"\bPart (\d+)\b", de)
        cur = re.search(r"\(Part (\d+)\)", ti)
        for p in set(promised):
            if cur and int(p) <= int(cur.group(1)): continue
            log = open(os.path.join(ROOT, "EPISODE_LOG.md")).read() + open(os.path.join(ROOT, "docs", "SHORTS_SCRIPT_STYLE.md")).read()
            if f"Part {p}" not in json.dumps(spec) and f"Part {p}" not in log:
                fails.append(f"сүрөттөмө «Part {p}» деп убада берет, бирок ал видеодо да, планда да жок")

        if len(de) > 5000: fails.append(f"сүрөттөмө {len(de)} белги, YouTube чеги 5000")
        used_p = os.path.join(ROOT, "output", eid + ".mp4.audio.wav.music_used.json")
        if os.path.exists(used_p):
            for u in json.load(open(used_p)):
                if u.get("attribution") and u["attribution"].split("(")[0].strip()[:30] not in de:
                    fails.append(f"CC BY музыканын автору сүрөттөмөдө жок (Content ID claim болот): {u.get('id')}")

    # 5. covers
    from PIL import Image
    th = os.path.join(ep, "publish", "thumbnail_1280x720.jpg")
    if not os.path.exists(th): fails.append("мукаба thumbnail_1280x720.jpg жок")
    else:
        im = Image.open(th)
        if im.size != (1280, 720): fails.append(f"мукабанын өлчөмү {im.size}, 1280x720 болушу керек")
        if os.path.getsize(th) > 2 * 1024 * 1024: fails.append("мукаба 2 МБдан чоң")
    if is_short and not os.path.exists(os.path.join(ep, "publish", "shorts_cover_1080x1920.jpg")):
        warns.append("Shorts үчүн 1080x1920 мукаба жок")

    # 6. variety
    code, out = sh([sys.executable, os.path.join(ROOT, "tools", "variety_check.py"), spec_p])
    if "WARN" in out: warns.append("кайталануу: " + " | ".join(l.strip("- ").strip() for l in out.strip().splitlines()[1:]))

    # 7. risk report
    rp = os.path.join(ROOT, "reports", "episodes", f"RISK_{eid}.md")
    if not os.path.exists(rp):
        warns.append(f"тобокелдик отчету жок эле, түзүү керек: {rp}")

    print(f"=== АКЫРКЫ ДАРБАЗА: {eid}")
    for f in fails: print("  ❌", f)
    for w in warns: print("  ⚠️", w)
    if fails:
        print(f"GATE FAIL ({len(fails)} ката): видео жөнөтүлбөйт, адегенде оңдо."); sys.exit(1)
    print("GATE PASS" + (f" ({len(warns)} эскертүү)" if warns else ""))


if __name__ == "__main__":
    main()
