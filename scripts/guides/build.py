#!/usr/bin/env python3
"""產生 src/data/guides/*.json（每部經典的導讀，打開時才載入）與 src/data/scriptures.json（目錄）：經文與古德註疏逐字取自 CBETA，白話與見解取自本目錄。
用法：python3 scripts/guides/build.py <cbeta 資料夾>（即 npm run cbeta 產生的 public/cbeta）"""
import gzip, json, os, re, sys
from heart import HEART
from eight import EIGHT
from amita import AMITA
from vajra import VAJRA
from pumen import PUMEN
from fortytwo import FORTYTWO
from yijiao import YIJIAO
from yaoshi import YAOSHI
from dizang import DIZANG
from guanjing import GUANJING
from yuanjue import YUANJUE
from wuliangshou import WULIANG
from tanjing import TANJING
from weimo import WEIMO
from shengman import SHENGMAN
from faju import FAJU
from lengqie import LENGQIE

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
INDEX = os.path.join(ROOT, 'src/data/scriptures.json')
OUT = os.path.join(ROOT, 'src/data/guides')
CB = sys.argv[1]
load = lambda p: json.loads(gzip.open(os.path.join(CB, p)).read())
works = load('catalog.bin')['works']

RARE = {'CB00595': '麨', 'CB00597': '䵃'}  # 有通用字可代的缺字
def clean(s):
    s = re.sub(r'⟦(\w+):[^⟧]*⟧', lambda m: RARE.get(m[1], m[0]), s)
    s = re.sub(r'⁅\d+⁆', '', s).replace('⸨', '（').replace('⸩', '）')  # 夾註
    assert not re.search('[⟦⸨]', s), s
    return s

cache, missing = {}, []
def juans(w):
    if w not in cache:
        cache[w] = {j: [re.sub(r'⁅\d+⁆', '', b[1]) for b in load(f't/{w}/{j:03d}.bin')['b']] for j in works[w]['j']}
    return cache[w]

def quote(w, q):
    for j, bs in juans(w).items():
        for i, t in enumerate(bs):
            if q in t:
                return dict(text=q, by=works[w]['a'], title=works[w]['t'], open=dict(w=w, j=j, i=i))
    missing.append(f'{w} 找不到引文：{q}')

heart = json.load(open(os.path.join(OUT, 'heart-sutra.json')))
heart['cbeta'] = 'T0251'
for s, (notes, (w, _, q)) in zip(heart['sections'], HEART, strict=True):
    s['notes'], s['ancient'] = notes, quote(w, q)

def pieces(g):
    """經文分段。舊式以段落序號起止；新式列出所用段落（卷, 序號），每節寫開首字句，自動接到下一節，確保沒有遺漏"""
    if 'blocks' not in g:
        text, last = juans(g['cbeta'])[1], None
        for a, b, *rest in g['sections']:
            assert last is None or a == last + 1, (g['id'], a)
            last = b
            yield clean('\n'.join(text[a:b + 1])), rest
        return
    texts = [clean(juans(g['cbeta'])[j][i]) for j, i in g['blocks']]
    starts = [s[0] for s in g['sections']]
    if starts[0] is None:  # 一段一節
        assert len(texts) == len(starts), (g['id'], len(texts), len(starts))
        yield from ((t, s[1:]) for t, s in zip(texts, g['sections']))
        return
    whole, at = '\n'.join(texts), []
    for x in starts:
        i = whole.find(x, at[-1] + 1 if at else 0)
        assert i >= 0, (g['id'], '找不到開首', x)
        at.append(i)
    assert at[0] == 0, (g['id'], '開首有遺漏')
    for i, s in enumerate(g['sections']):
        yield whole[at[i]:(at + [len(whole)])[i + 1]].strip(), s[1:]

def make(g):
    out = []
    for orig, (title, plain, notes, insight, ask, q) in pieces(g):
        for n in notes:  # 註釋的詞須見於本段經文，否則列出供人手檢查
            if not any(p in orig + title for p in re.split('、', n[0])): print('註外詞', g['shortTitle'], title, n[0])
        s = dict(title=title, original=orig, plain=plain, coreInsight=insight, reflectionPrompt=ask, notes=notes)
        if q: s['ancient'] = quote(g['comm'], q) if isinstance(q, str) else quote(*q)
        out.append(s)
    return {**{k: v for k, v in g.items() if k not in ('comm', 'sections', 'blocks')}, 'sections': out}

data = [heart] + [make(g) for g in (VAJRA, AMITA, EIGHT, PUMEN, FORTYTWO, YIJIAO, YAOSHI, DIZANG, GUANJING, YUANJUE, WULIANG, TANJING, WEIMO, SHENGMAN, FAJU, LENGQIE)]
if missing: raise SystemExit('\n'.join(missing))
def save(p, x): json.dump(x, open(p, 'w'), ensure_ascii=False, indent=1)
for g in data: save(os.path.join(OUT, g['id'] + '.json'), g)
save(INDEX, [{**{k: v for k, v in g.items() if k != 'sections'}, 'count': len(g['sections'])} for g in data])
print({g['shortTitle']: len(g['sections']) for g in data}, os.path.getsize(INDEX))
