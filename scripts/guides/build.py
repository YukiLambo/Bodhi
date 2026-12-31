#!/usr/bin/env python3
"""產生 src/data/scriptures.json：經文與古德註疏逐字取自 CBETA，白話與見解取自本目錄。
用法：python3 scripts/guides/build.py <cbeta 資料夾>（即 npm run cbeta 產生的 public/cbeta）"""
import gzip, json, os, re, sys
from heart import HEART
from eight import EIGHT
from amita import AMITA
from vajra import VAJRA

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
OUT = os.path.join(ROOT, 'src/data/scriptures.json')
CB = sys.argv[1]
load = lambda p: json.loads(gzip.open(os.path.join(CB, p)).read())
works = load('catalog.bin')['works']

def clean(s):
    s = re.sub(r'⁅\d+⁆', '', s)
    assert not re.search('[⟦⸨]', s), s
    return s

cache = {}
def juans(w):
    if w not in cache:
        cache[w] = {j: [re.sub(r'⁅\d+⁆', '', b[1]) for b in load(f't/{w}/{j:03d}.bin')['b']] for j in works[w]['j']}
    return cache[w]

def quote(w, q):
    for j, bs in juans(w).items():
        for i, t in enumerate(bs):
            if q in t:
                return dict(text=q, by=works[w]['a'], title=works[w]['t'], open=dict(w=w, j=j, i=i))
    raise SystemExit(f'{w} 找不到引文：{q}')

guides = json.load(open(OUT))
heart = next(g for g in guides if g['id'] == 'heart-sutra')
heart['cbeta'] = 'T0251'
for s, (notes, (w, _, q)) in zip(heart['sections'], HEART, strict=True):
    s['notes'], s['ancient'] = notes, quote(w, q)

def make(g):
    text = juans(g['cbeta'])[1]
    out, last = [], None
    for a, b, title, plain, notes, insight, ask, q in g['sections']:
        assert last is None or a == last + 1, (g['id'], a)
        last = b
        orig = clean('\n'.join(text[a:b + 1]))
        for n in notes:  # 註釋的詞須見於本段經文，否則列出供人手檢查
            if not any(p in orig + title for p in re.split('、', n[0])): print('註外詞', g['shortTitle'], a, n[0])
        s = dict(title=title, original=orig, plain=plain, coreInsight=insight, reflectionPrompt=ask, notes=notes)
        if q: s['ancient'] = quote(g['comm'], q)
        out.append(s)
    return {**{k: v for k, v in g.items() if k not in ('comm', 'sections')}, 'sections': out}

data = [heart] + [make(g) for g in (VAJRA, AMITA, EIGHT)]
json.dump(data, open(OUT, 'w'), ensure_ascii=False, indent=1)
print({g['shortTitle']: len(g['sections']) for g in data}, os.path.getsize(OUT))
