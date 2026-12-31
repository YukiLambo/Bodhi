#!/usr/bin/env python3
"""逐字核對：以另一套獨立的串流解析器重讀 CBETA XML，與資料庫逐卷、逐字比對。

用法：python3 verify.py <xml-p5 目錄> <build.py 的輸出目錄> [--jobs N]
比對範圍是全部經文正文（含夾注、標題、卷題、標點）；排版空白不計。任何一字不同即以非零結束。
"""
import argparse, gzip, json, os, re, sys
from collections import defaultdict
from glob import glob
from multiprocessing import Pool
from xml.parsers import expat

RESTRICTED = {'Y', 'TX', 'YP', 'LC'}
SPACE = re.compile(r'\s+')
PUA = re.compile('[\ue000-\uf8ff\U000f0000-\U0010ffff]')


class Reader:
    """只追蹤「目前是否在校勘資料內」與「目前卷次」的極簡解析器。"""

    def __init__(self):
        self.out = defaultdict(list)
        self.juan, self.skip, self.body, self.first = None, 0, False, None
        self.glyph = self.unclear = None

    def add(self, s):
        self.out[self.juan].append(s)

    def start(self, tag, a):
        if tag == 'body':
            self.body = True
        if not self.body:
            return
        place = a.get('place') or a.get('cb:place')
        drop = (tag in ('rdg', 'sic', 'figDesc', 'cb:mulu')
                or tag == 'note' and place not in ('inline', 'interlinear') and ('n' in a or a.get('type', 'authorial') != 'authorial')
                or tag in ('foreign', 'cb:t') and place == 'foot')
        if self.skip or drop:
            self.skip += 1
            return
        if tag == 'milestone' and a.get('unit') == 'juan':
            self.juan = int(re.match(r'\d+', a['n'])[0])
        elif tag == 'g':
            self.glyph = [a['ref'][1:], '']
        elif tag == 'graphic':
            self.add(f'⟦圖:{a["url"].rsplit("/", 1)[-1]}⟧')
        elif tag == 'ptr':
            self.add(a['target'])
        elif tag == 'unclear':
            self.unclear = len(self.out[self.juan]), self.juan

    def end(self, tag):
        if tag == 'body':
            self.body = False
        if not self.body:
            return
        if self.skip:
            self.skip -= 1
            return
        if tag == 'g':
            i, t = self.glyph
            self.glyph = None
            self.add(t if t and not PUA.search(t) else f'⟦{i}⟧')
        elif tag == 'unclear' and self.unclear:
            at, j = self.unclear
            if not ''.join(self.out[j][at:]).strip():
                self.add('▆')
            self.unclear = None

    def data(self, s):
        if self.body and not self.skip:
            if self.glyph is not None:
                self.glyph[1] += s
            else:
                self.add(s)


def source(path):
    r = Reader()
    p = expat.ParserCreate()
    p.buffer_text = True
    p.StartElementHandler, p.EndElementHandler, p.CharacterDataHandler = r.start, r.end, r.data
    with open(path, 'rb') as f:
        p.ParseFile(f)
    res = {j: SPACE.sub('', ''.join(v)) for j, v in r.out.items()}
    pre = res.pop(None, '')
    if pre:  # 第一個卷標記之前的文字
        first = next((j for j in r.out if j is not None), 1)
        res[first] = pre + res.get(first, '')
    return {j: s for j, s in res.items() if s}


def check(job):
    wid, paths, out = job
    want = defaultdict(str)
    for p in paths:
        for j, s in source(p).items():
            want[j] += s
    errs, chars = [], 0
    have = {int(os.path.basename(f)[:3]) for f in glob(f'{out}/t/{wid}/[0-9]*.bin')}
    if have != set(want):
        errs.append(f'{wid}: 卷數不符 {sorted(have ^ set(want))[:5]}')
    for j in have & set(want):
        doc = json.loads(gzip.open(f'{out}/t/{wid}/{j:03d}.bin').read())
        s = ''.join(b[1] for b in doc['b'])
        if [int(x) for x in re.findall(r'⁅(\d+)⁆', s)] != list(range(1, len(doc['n']) + 1)):
            errs.append(f'{wid} 卷{j}：校注與註標數目不符')
        s = re.sub(r'⁅\d+⁆|[⸨⸩]', '', s)
        s = re.sub(r'⟦((?!圖:)[^:⟧]+):[^⟧]*⟧', r'⟦\1⟧', s)
        s = SPACE.sub('', s)
        chars += len(want[j])
        if s != want[j]:
            i = next((k for k, (x, y) in enumerate(zip(s, want[j])) if x != y), min(len(s), len(want[j])))
            errs.append(f'{wid} 卷{j} 第{i}字：庫「{s[max(0, i-12):i+12]}」原「{want[j][max(0, i-12):i+12]}」')
    return errs, len(want), chars


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('src')
    ap.add_argument('out')
    ap.add_argument('--jobs', type=int, default=os.cpu_count())
    a = ap.parse_args()
    groups = defaultdict(list)
    for p in glob(f'{a.src}/*/*/*.xml'):
        canon, vol, no = re.match(r'([A-Z]+)(\d+)n(.+)\.xml', os.path.basename(p)).groups()
        if canon not in RESTRICTED:
            groups[canon + no].append((int(vol), p))
    jobs = sorted(((w, [p for _, p in sorted(ps)], a.out) for w, ps in groups.items()), key=lambda j: -sum(map(os.path.getsize, j[1])))
    errs, juans, chars = [], 0, 0
    with Pool(a.jobs) as pool:
        for e, j, c in pool.imap_unordered(check, jobs):
            errs += e
            juans += j
            chars += c
    print(f'核對 {len(jobs)} 部、{juans} 卷、{chars} 字；不符 {len(errs)} 處')
    print('\n'.join(errs[:40]))
    sys.exit(bool(errs))


if __name__ == '__main__':
    main()
