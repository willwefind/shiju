# -*- coding: utf-8 -*-
"""
把一堆信纸图片打包成拾句能导入的素材包（.json）。

    python make-pack.py <图片目录> [输出.json]

可选：图片目录里放一个 names.json，给包和每一套起名字：
    { "id": "sol-01", "name": "包的名字",
      "sets": { "文件名（不带扩展名）": { "key": "sol-ink1", "cn": "墨云", "en": "ink cloud" } } }
  · id 是这一包的身份证：同一个 id 再导一次＝整包换新，不会叠出两份。不写就用 name。
  · key 要跟别的包都不一样（加个前缀最省事），不写就用文件名。

规则：
  · 竖版和横版**成对**：文件名里带 portrait / 竖 的算竖版，带 landscape / 横 的算横版，
    去掉这些词之后名字相同的两张，算作同一套。只有一张也行：记一句 "turn"，
    拾句（0.21 起）用到另一个方向时自己把它转 90°，不多存一张图。
    更早的拾句不认 turn，会退回原样居中裁一块 —— 四角的花样会被裁掉，但不会坏。
  · 竖版建议 2160×2700（4:5），横版 2700×2160（5:4）—— 拾句的卡片就是这个尺寸，
    对上了一个像素都不用裁。
  · 输出的图统一转成 WebP，默认 q88。这种平色带纹理的纸压得极狠
    （实测 3.6MB 的 PNG 压到 25KB，1:1 看不出差别）。

需要 Pillow：  pip install pillow
"""
import sys, os, io, re, json, base64

try:
    from PIL import Image
except ImportError:
    sys.exit('需要 Pillow：pip install pillow')

QUALITY = 88
ORIENT = [(r'(portrait|竖版?|vertical)', 'portrait'),
          (r'(landscape|横版?|horizontal)', 'landscape')]


def classify(name):
    for pat, kind in ORIENT:
        if re.search(pat, name, re.I):
            return kind, re.sub(pat, '', name, flags=re.I)
    return None, name


def clean(s):
    return re.sub(r'[_\-\s]{2,}', '_', s).strip('_- ').strip() or 'paper'


def webp(im):
    buf = io.BytesIO()
    im.save(buf, 'WEBP', quality=QUALITY, method=6)
    return 'data:image/webp;base64,' + base64.b64encode(buf.getvalue()).decode()


def encode(path):
    im = Image.open(path).convert('RGB')
    mean = [round(sum(c) / len(c)) for c in zip(*im.resize((32, 32)).getdata())]
    out = (webp(im), mean, im.size)
    im.close()
    return out


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    src = sys.argv[1]
    dst = sys.argv[2] if len(sys.argv) > 2 else 'my-papers.pack.json'
    out = os.fdopen(1, 'w', encoding='utf-8', closefd=False)

    files = [f for f in sorted(os.listdir(src))
             if f.lower().endswith(('.png', '.jpg', '.jpeg', '.webp', '.bmp'))]
    if not files:
        sys.exit(f'{src} 里没找到图片')
    meta = {}
    if os.path.exists(os.path.join(src, 'names.json')):
        with open(os.path.join(src, 'names.json'), encoding='utf-8') as fh:
            meta = json.load(fh)
    names = meta.get('sets', {})

    # 先认一遍：哪几套只有一个方向（那一张要多转一份出来）
    seen = {}
    for f in files:
        stem = re.sub(r'\d{3,4}x\d{3,4}', '', os.path.splitext(f)[0])   # 去掉尺寸后缀
        kind, base = classify(stem)
        seen.setdefault(clean(base), set()).add(kind or 'portrait')

    sets = {}
    for f in files:
        stem0 = os.path.splitext(f)[0]
        stem = re.sub(r'\d{3,4}x\d{3,4}', '', stem0)
        kind, base = classify(stem)
        kind, key0 = kind or 'portrait', clean(base)
        nm = names.get(stem0, names.get(key0, {}))
        key = nm.get('key', key0)
        lone = len(seen[key0]) == 1
        data, mean, size = encode(os.path.join(src, f))
        rec = sets.setdefault(key, {'key': key, 'cn': nm.get('cn', key[:8]), 'en': nm.get('en', key), 'group': nm.get('group', 'custom')})
        rec[kind] = data
        if lone: rec['turn'] = 'landscape' if kind == 'portrait' else 'portrait'      # 缺的那个方向：拿这张转 90°
        rec['mean'] = mean
        print(f'  {f}  {size[0]}×{size[1]}  →  {key} / {kind}{"（另一向转 90°）" if lone else ""}', file=out)

    name = meta.get('name') or os.path.basename(os.path.abspath(src))
    pack = {'version': 1, 'id': meta.get('id') or name, 'name': name,
            'sets': list(sets.values())}
    with open(dst, 'w', encoding='utf-8') as fh:
        json.dump(pack, fh, ensure_ascii=False, separators=(',', ':'))

    mb = os.path.getsize(dst) / 1e6
    print(f'\n{dst}  {mb:.2f} MB  {len(sets)} 套', file=out)
    if mb > 8:
        print('⚠️ 包有点大，油猴的存储会吃力。可以调小 QUALITY 或者少放几套。', file=out)
    print('用法：拾句面板 → 纸 → 「＋包」→ 选这个 json，导一次就常驻。', file=out)


if __name__ == '__main__':
    main()
