"""罕見字字型：導讀用到、而裝置未必有的擴充區漢字，取自花園明朝（GlyphWiki，可自由使用）的小子集。
用法（在專案根目錄）：npm pack hanamin 並解開，python3 scripts/guides/rare.py <package 資料夾>；印出的字碼貼到 src/index.css 的 unicode-range"""
import glob, os, sys, tempfile
from fontTools.ttLib import TTFont
from fontTools import subset, merge
ch=set()
for f in glob.glob('src/data/guides/*.json') + glob.glob('scripts/guides/lengqie?.py') + glob.glob('src/data/*.json'):
    for x in open(f).read():
        o=ord(x)
        if 0x3400<=o<0x4dc0 or 0x20000<=o<0x40000: ch.add(o)
print(len(ch)); parts=[]; left=set(ch)
for f in sorted(glob.glob(sys.argv[1] + '/*.woff2')):
    if 'Unified' not in f: continue
    t=TTFont(f); hit=set(t.getBestCmap())&left
    if not hit: continue
    o=subset.Options(); o.layout_features=[]; o.hinting=False; o.drop_tables+=['GSUB','GPOS','vhea','vmtx','VORG']
    s=subset.Subsetter(o); s.populate(unicodes=hit); s.subset(t); t.flavor=None
    p=f'{tempfile.gettempdir()}/rare{len(parts)}.ttf'; t.save(p); parts.append(p); left-=hit
print('missing',[chr(x) for x in left],len(parts))
m=merge.Merger().merge(parts); m.flavor='woff2'; m.save('public/fonts/rare.woff2')
print(os.path.getsize('public/fonts/rare.woff2'), ','.join('U+%X'%x for x in sorted(ch-left)))
