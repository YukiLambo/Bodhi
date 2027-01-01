"""每日一偈的書法字型：由 Yuji Boku（SIL OFL 1.1）取出 365 偈用到的字。

用法：python3 scripts/fonts/brush.py <YujiBoku-Regular.ttf>
需要：pip install fonttools brotli skia-pathops
字型：https://github.com/google/fonts/tree/main/ofl/yujiboku

原字型缺 24 個繁體字：10 個借用同一字的傳統寫法（內→内、說→説），
14 個以原字型的偏旁拼合。有字未能處理時即中止，不會靜靜留下缺字。
"""
import json
import sys
from pathlib import Path

import pathops
from fontTools import subset
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parents[2]
verses = json.loads((ROOT / 'src/data/dailyVerses.json').read_text())
need = {c for v in verses for c in v['text'] if not c.isspace()}
font = TTFont(sys.argv[1])
cmap = font.getBestCmap()
glyphs = font.getGlyphSet()

SAME = dict(zip('內喻戶歲污眾絕脫說產', '内喩戸歳汚衆絶脱説産'))
W, E = -100, 1100


def path(ch):
    p = pathops.Path()
    glyphs[cmap[ord(ch)]].draw(p.getPen(glyphSet=glyphs))
    p.simplify()
    return p


def part(ch, x0=W, x1=E, y0=W - 100, y1=E):
    """取出 ch 在方框內的部分"""
    box = pathops.Path()
    pen = box.getPen()
    pen.moveTo((x0, y0)); pen.lineTo((x1, y0)); pen.lineTo((x1, y1)); pen.lineTo((x0, y1)); pen.closePath()
    return pathops.op(path(ch), box, pathops.PathOp.INTERSECTION)


def clean(p, least=2500):
    """去掉切割後留下的碎片"""
    out = pathops.Path()
    for c in p.contours:
        if abs(c.area) >= least:
            c.draw(out.getPen())
    return out


def fit(p, x0, x1, y0, y1):
    """縮放至指定範圍"""
    a, b, c, d = p.bounds
    sx, sy = (x1 - x0) / (c - a), (y1 - y0) / (d - b)
    out = pathops.Path()
    p.draw(TransformPen(out.getPen(), (sx, 0, 0, sy, x0 - a * sx, y0 - b * sy)))
    return out


MAKE = {
    '洹': lambda: [clean(part('洋', x1=310)), fit(path('亘'), 345, 975, 0, 715)],
    '泆': lambda: [clean(part('洋', x1=310)), fit(path('失'), 325, 985, -70, 785)],
    '憍': lambda: [clean(part('悟', x1=325)), fit(part('橋', x0=400), 350, 975, -90, 815)],
    '嬈': lambda: [fit(part('妙', x1=440), 10, 420, -60, 775), fit(part('燒', x0=440), 410, 985, -60, 795)],
    '炤': lambda: [fit(path('火'), 5, 415, 0, 760), fit(path('召'), 400, 960, -40, 745)],
    '曀': lambda: [fit(path('日'), 45, 325, 60, 715), fit(path('壹'), 355, 985, -40, 810)],
    '坌': lambda: [fit(path('分'), 40, 960, 300, 805), fit(path('土'), 120, 890, -60, 330)],
    '慼': lambda: [fit(path('戚'), 60, 950, 215, 810), fit(path('心'), 130, 890, -80, 215)],
    '憃': lambda: [fit(path('舂'), 40, 960, 225, 810), fit(path('心'), 130, 890, -80, 215)],
    '罣': lambda: [part('罪', y0=500), fit(path('圭'), 90, 920, -60, 475)],
    '鬀': lambda: [fit(path('髟'), 50, 950, 345, 800), fit(path('弟'), 170, 850, -85, 375)],
    '辦': lambda: [fit(part('辨', x1=375), 5, 370, -60, 785), fit(path('力'), 335, 665, 20, 640), fit(part('辨', x0=640), 635, 995, -80, 775)],
    '麤': lambda: [fit(path('鹿'), 190, 830, 365, 815), fit(path('鹿'), 10, 500, -80, 385), fit(path('鹿'), 505, 990, -80, 385)],
    '蠲': lambda: [fit(path('益'), 15, 470, 10, 760), fit(path('蜀'), 480, 985, -70, 780)],
}

missing = {c for c in need if ord(c) not in cmap}
left = missing - SAME.keys() - MAKE.keys()
if left:
    sys.exit('未有字形：' + ''.join(sorted(left)))

made = {}
for ch in missing & MAKE.keys():
    merged = pathops.Path()
    for p in MAKE[ch]():
        p.draw(merged.getPen())
    merged.simplify()
    pen = TTGlyphPen(None)
    merged.draw(Cu2QuPen(pen, 1.0))
    made[ch] = pen.glyph()
order = font.getGlyphOrder()[:]
for ch, g in made.items():
    name = f'bodhi{ord(ch):04X}'
    order.append(name)
    font['glyf'][name] = g
    g.recalcBounds(font['glyf'])
    font['hmtx'][name] = (1000, g.xMin)
    if 'vmtx' in font:
        font['vmtx'][name] = (1000, 880 - g.yMax)
font.setGlyphOrder(order)
font['maxp'].numGlyphs = len(order)
for t in font['cmap'].tables:
    if t.isUnicode():
        for ch in made:
            t.cmap[ord(ch)] = f'bodhi{ord(ch):04X}'
        for ch in missing & SAME.keys():
            t.cmap[ord(ch)] = cmap[ord(SAME[ch])]

# 標點移至字框中央，合乎香港與台灣的排法（原字型為日文排法，偏左下）
for ch in '，。、；：':
    if ch in need:
        name = cmap[ord(ch)]
        a, b, c, d = path(ch).bounds
        pen = TTGlyphPen(None)
        fit(path(ch), 500 - (c - a) / 2, 500 + (c - a) / 2, 360 - (d - b) / 2, 360 + (d - b) / 2).draw(Cu2QuPen(pen, 1.0))
        g = font['glyf'][name] = pen.glyph()
        g.recalcBounds(font['glyf'])
        font['hmtx'][name] = (1000, g.xMin)

# 依 OFL 改名，避免與原字型混淆
for n in font['name'].names:
    if n.nameID in (1, 3, 4, 6, 16):
        n.string = 'BodhiBrush' if n.nameID == 6 else 'Bodhi Brush'
opt = subset.Options(layout_features=[], hinting=False, flavor='woff2', name_IDs=['*'], notdef_outline=True)
s = subset.Subsetter(opt)
s.populate(text=''.join(need))
s.subset(font)
out = ROOT / 'public/fonts/brush.woff2'
subset.save_font(font, str(out), opt)
have = TTFont(out).getBestCmap()
assert all(ord(c) in have for c in need)
print(len(need), '字', out.stat().st_size // 1024, 'KB；拼合', ''.join(made))
