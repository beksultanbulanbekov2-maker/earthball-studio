#!/bin/bash
# stills at the middle of every line of every test (check before the long render)
cd /home/user/earthball-studio; D=out/history_tests/prev; mkdir -p $D
for n in 1 2 3 4 5; do
  EB_NOMIX=1 python3 tools/eb4.py episodes/history_test/t$n.json >/dev/null
  FR=$(python3 -c "
import json;tl=json.load(open('remotion3d/public/v4/timeline.json'));fps=tl['fps']
n=tl['n'];c=[int(n*k) for k in (0.45,0.62,0.8,0.95)]
print(' '.join(map(str,[60]+c)))")
  cd remotion3d && rm -rf build_h && npx remotion bundle src/index.ts --out-dir build_h --log=error >/dev/null 2>&1
  for f in $FR; do npx remotion still build_h EB ../$D/t${n}_$f.png --frame=$f --scale=0.5 --gl=angle-egl --timeout=300000 --props='{"nocaps":true}' --log=error >/dev/null 2>&1; done
  cd ..
done
echo PREVIEW_DONE
