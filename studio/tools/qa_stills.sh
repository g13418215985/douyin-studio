#!/bin/bash
# 用法: qa_stills.sh 名称 秒1 秒2 ... → out/名称.jpg 联系表（手机尺寸 360×640）
cd "$(dirname "$0")/.."
name=$1; shift
mkdir -p out/st
for s in "$@"; do
  f=$(python3 -c "print(int(round($s*30)))")
  npx remotion still EP001 out/st/${name}_$s.jpg --frame=$f --log=error >/dev/null 2>&1 || echo "fail $s"
done
python3 - "$name" "$@" <<'PY'
import sys
from PIL import Image, ImageDraw
name=sys.argv[1]; ts=sys.argv[2:]
ims=[Image.open(f'out/st/{name}_{t}.jpg').resize((360,640)) for t in ts]
cols=min(4,len(ims)); rows=(len(ims)+cols-1)//cols
W=Image.new('RGB',(360*cols,660*rows),'white')
d=ImageDraw.Draw(W)
for i,(im,t) in enumerate(zip(ims,ts)):
    x,y=(i%cols)*360,(i//cols)*660
    W.paste(im,(x,y+20)); d.text((x+5,y+3),f'{t}s',fill='black')
W.save(f'out/{name}.jpg',quality=88)
PY
