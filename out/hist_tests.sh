#!/bin/bash
# voices -> per test: eb4 timeline+mix -> render -> mux. Resumable (skips finished clips).
cd /home/user/earthball-studio
B=episodes/history_test; O=out/history_tests; mkdir -p $O
echo VOICES_DONE
for n in 1 2 3 4 5; do
  [ -s $O/History_test_$n.mp4 ] && continue
  python3 tools/eb4.py $B/t$n.json || { echo EB4_FAIL $n; continue; }
  cd remotion3d && rm -rf build_h && npx remotion bundle src/index.ts --out-dir build_h --log=error >/dev/null 2>&1
  N=$(python3 -c "import json;print(json.load(open('public/v4/timeline.json'))['n'])")
  npx remotion render build_h EB ../$O/v$n.mp4 --gl=angle-egl --concurrency=2 --scale=0.75 --muted --codec=h264 --crf=17 --timeout=300000 --pixel-format=yuv420p --props='{"lite":false,"nocaps":true}' --log=error --frames=0-$((N-1)) \
    && ffmpeg -v error -y -i ../$O/v$n.mp4 -i public/v4/mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart ../$O/History_test_$n.mp4 && echo CLIP_DONE $n || echo RENDER_FAIL $n
  cd ..
done
echo ALL_TESTS_DONE
