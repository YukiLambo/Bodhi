#!/usr/bin/env python3
"""把 CBETA XML P5 轉成 App 可讀的靜態經文資料庫（只用 Python 標準函式庫）。

用法：python3 build.py <xml-p5 目錄> <輸出目錄> [--only T08,X01] [--jobs N]

輸出（皆為 gzip 壓縮的 JSON，副檔名 .bin，由瀏覽器端解壓）：
  catalog.bin                 {version, tree, works}
  t/<典籍編號>/<卷>.bin        {b:[[類型, 文字, 行號], ...], n:[[註標, 校注], ...]}
                              註標與 CBETA 相同：原書每頁的校注號；CBETA 所加為 A1、A2…；＊ 為同前之校注
  t/<典籍編號>/toc.bin         [[層級, 標題, 卷, 區塊序], ...]
  t/<典籍編號>/header.bin      原始 teiHeader（CBETA 要求轉載時保留檔頭；僅略去缺字表與修訂紀錄）
  NOTICE.txt                  版權宣告與來源版本

區塊文字中的標記（原始經文不含這些符號，建置時會檢查）：
  ⸨…⸩ 夾注   ⁅n⁆ 第 n 條校注（n 列的次序，非註標）   ⟦編號:替代字形⟧ Unicode 未收字、悉曇字或圖
"""
import argparse, gzip, json, os, re, sys
import xml.etree.ElementTree as ET
from glob import glob
from multiprocessing import Pool

HERE = os.path.dirname(os.path.abspath(__file__))
T, C = '{http://www.tei-c.org/ns/1.0}', '{http://www.cbeta.org/ns/1.0}'
XID = '{http://www.w3.org/XML/1998/namespace}id'
# CBETA 版權宣告中「不屬創用 CC」的四部現代著作集：只收目錄，全文連回 CBETA
RESTRICTED = {'Y': '印順法師佛學著作集', 'TX': '太虛大師全書', 'YP': '演培法師全集', 'LC': '呂澂佛學著作集'}
NOTICE = '''經文資料來源：財團法人佛教電子佛典基金會（CBETA）XML P5，https://github.com/cbeta-org/xml-p5
來源版本：{version}
版權宣告：https://www.cbeta.org/copyright
授權：除另有標示者外，採創用 CC「姓名標示－非商業性－相同方式分享 4.0 國際」（CC BY-NC-SA 4.0）。僅限非營利使用。
轉換說明：由 XML 轉為 JSON 以供閱讀，經文文字未作更動；正文採 CBETA 校訂用字，原書用字見校注。
印順法師佛學著作集、太虛大師全書、演培法師全集、呂澂佛學著作集不屬創用 CC，本資料庫只收目錄，不收全文。
'''
DELIMS = '⸨⸩⁅⁆⟦⟧'
FILE_RE = re.compile(r'^([A-Z]+)(\d+)n(.+)\.xml$')
BLOCKS = {T + 'p': 'p', T + 'head': 'h', T + 'byline': 'b', T + 'lg': 'v', T + 'item': 'i', T + 'row': 'r',
          T + 'trailer': 'j', T + 'form': 'p', T + 'def': 'p', T + 'entry': 'p', T + 'label': 'p', T + 'list': 'p',
          T + 'table': 'p', T + 'figure': 'p', T + 'cit': 'p', C + 'div': 'p', C + 'juan': 'j', C + 'docNumber': 'd',
          C + 'sp': 'p', C + 'dialog': 'p', C + 'event': 'p', T + 'body': 'p'}
LATIN = r"[A-Za-z\u00c0-\u024f\u1e00-\u1eff0-9,.;:'’)\]]"
WRAP = re.compile(rf'(?<={LATIN})[ \t]*\n\s*(?=[A-Za-z\u00c0-\u024f\u1e00-\u1eff(\[])')


def is_pua(s):
    return any(0xE000 <= ord(c) <= 0xF8FF or ord(c) >= 0xF0000 for c in s)


def is_apparatus(el):
    """校勘資料：不屬經文正文，改收於校注。"""
    if el.tag == T + 'note':
        return el.get('place') not in ('inline', 'interlinear') and (el.get('type') not in (None, 'authorial') or el.get('n') is not None)
    if el.tag in (T + 'rdg', T + 'figDesc', T + 'sic', C + 'mulu'):
        return True
    return el.tag in (T + 'foreign', C + 't') and 'foot' in (el.get('place'), el.get(C + 'place'))


def tidy(s):
    """去除 XML 排版換行；西文跨行處補回空格。"""
    s = WRAP.sub(' ', s)
    return re.sub(r'[\n\t\r]+', '', s)


class Doc:
    def __init__(self, root):
        self.glyphs = {}
        for ch in root.iter(T + 'char'):
            props = {p.findtext(T + 'localName'): p.findtext(T + 'value') for p in ch.iter(T + 'charProp')}
            self.glyphs[ch.get(XID)] = (props.get('composition') or props.get('Romanized form in Unicode transcription') or props.get('rjchar') or '')
        self.notes = {}
        back = root.find(f'{T}text/{T}back')
        for note in back.iter(T + 'note') if back is not None else ():
            if note.get('rend') == 'hide':
                continue
            for tgt in (note.get('target') or '').split():
                m = re.match(r'#nkr_note_(orig|mod|add|equivalent|rest|foreign|cf\.?)_(.+)', tgt)
                if m:
                    txt = tidy(self.inline(note, top=True)).strip()
                    if txt:
                        self.notes.setdefault(m[2], {}).setdefault(m[1], txt)
        # 星號：同一校注重複出現之處，經 app 的 corresp 指回原校注
        self.stars = {}
        for app in back.iter(T + 'app') if back is not None else ():
            if app.get('corresp'):
                self.stars[(app.get('from') or '')[1:]] = app.get('corresp').split()[0][1:]
        self.juans, self.toc = {}, []
        self.cur = self.start_juan(1, implicit=True)
        self.buf, self.kind, self.depth, self.line, self.at = [], 'p', 0, '', ''
        self.last_key = None

    # ---- 行內文字（校注、目次用） ----
    def inline(self, el, top=False):
        if not top and is_apparatus(el):
            return ''
        if el.tag == T + 'g':
            return self.glyph(el)
        if el.tag == T + 'space':
            return '\u3000' * int(el.get('quantity') or 0)
        out = [el.text or '']
        for c in el:
            out.append(self.inline(c))
            out.append(c.tail or '')
        return ''.join(out)

    def glyph(self, el):
        t = el.text or ''
        if t and not is_pua(t):
            return t
        i = el.get('ref')[1:]
        return f'⟦{i}:{self.glyphs.get(i, "")}⟧'

    # ---- 正文 ----
    def start_juan(self, n, implicit=False):
        j = self.juans.get(n)
        if j is None:
            j = self.juans[n] = {'b': [], 'n': [], 'added': 0, 'implicit': implicit}
        return j

    def put(self, s):
        if s:
            if not self.at and s.strip():
                self.at = self.line
            self.buf.append(s)

    def text(self, s):
        if s:
            assert not any(d in s for d in DELIMS), f'原文含保留符號：{s[:40]}'
            self.put(s)

    def mark(self, s):
        self.put(s)

    def flush(self):
        s = ''.join(self.buf)
        if self.kind == 'v' or '\x01' in s:
            s = '\n'.join(tidy(x) for x in s.split('\x01'))
        else:
            s = tidy(s)
        s = s.strip(' \n').replace('⸨⸩', '')
        if s and s != '⸨':
            if self.depth:
                s += '⸩' * self.depth
            self.cur['b'].append([self.kind, s, self.at])
        self.buf, self.at = ['⸨' * self.depth] if self.depth else [], ''

    def label(self, key):
        """校注鍵為「頁碼四位＋該頁序號」；CBETA 自加者為「頁欄行序」，另依卷編 A1、A2…"""
        rest = key[4:]
        if m := re.fullmatch(r'(\d{3})([A-Za-z]?|-n?\d+)', rest):
            return f'{int(m[1])}{m[2]}'
        if m := re.fullmatch(r'([kbj])(\d{2})', rest):  # 卍續藏的科文、標註、解
            return {'k': '科', 'b': '標', 'j': '解'}[m[1]] + str(int(m[2]))
        self.cur['added'] += 1
        return f'A{self.cur["added"]}'

    def ref(self, key, star=False):
        found = self.notes.get(key)
        if not found or (key == self.last_key and not star) or key + 'a' in self.notes:  # 分拆為 a、b 者只取分拆後的校注
            return
        self.last_key = key
        main = found.get('mod') or found.get('add') or found.get('orig')
        parts = ([main] if main else []) + [v for k, v in found.items() if k not in ('mod', 'add', 'orig')]
        self.cur['n'].append(['＊' if star else self.label(key), '；'.join(parts)])
        self.mark(f'⁅{len(self.cur["n"])}⁆')

    def walk(self, el):
        tag = el.tag
        if tag == C + 'mulu':
            title = tidy(self.inline(el, top=True)).strip()
            if title:
                self.toc.append([int(el.get('level') or 1), title, self.cur, len(self.cur['b']) + (1 if ''.join(self.buf).strip() else 0)])
            return
        if is_apparatus(el):
            return
        if tag == T + 'lb':
            if el.get('type') != 'old' and el.get('ed') == self.canon:
                self.line = el.get('n')
            return
        if tag == T + 'anchor':
            m = re.match(r'nkr_note_(?:orig|mod|add|equivalent|rest|foreign|cf\.?)_(.+)', el.get(XID) or '')
            if m:
                self.ref(m[1])
            elif el.get('type') == 'star' and el.get(XID) in self.stars:
                self.ref(self.stars[el.get(XID)], star=True)
            return
        if tag == T + 'milestone' and el.get('unit') == 'juan':
            self.flush()
            n = int(re.match(r'\d+', el.get('n'))[0])
            only = self.juans.get(1)
            if n != 1 and only and only['implicit'] and len(self.juans) == 1:
                # 卷首之前的內容併入第一個出現的卷
                self.juans = {n: only}
            self.cur = self.start_juan(n)
            self.cur['implicit'] = False
            return
        if tag == T + 'g':
            g = self.glyph(el)
            return self.mark(g) if g.startswith('⟦') else self.text(g)
        if tag == T + 'space':
            return self.text('\u3000' * int(el.get('quantity') or 0))
        if tag == T + 'caesura':
            return self.text('\u3000')
        if tag == T + 'graphic':
            return self.mark(f'⟦圖:{os.path.basename(el.get("url") or "")}⟧')
        if tag == T + 'ptr':
            return self.text(el.get('target'))
        if tag == T + 'unclear' and not (''.join(el.itertext()).strip()):
            return self.text('▆')
        note = tag in (T + 'note', C + 'sg')
        kind = BLOCKS.get(tag)
        prev = self.kind
        if kind:
            self.flush()
            self.kind = kind
        if tag in (T + 'l', T + 'cell', C + 'ttr') and ''.join(self.buf).strip('⸨ \n\t'):
            self.put('\x01')
        if note:
            self.mark('⸨')
            self.depth += 1
        self.text(el.text)
        for c in el:
            self.walk(c)
            self.text(c.tail)
        if note:
            self.depth -= 1
            self.mark('⸩')
        if kind:
            self.flush()
            self.kind = prev


def work_id(path):
    canon, vol, no = FILE_RE.match(os.path.basename(path)).groups()
    return canon, int(vol), canon + no


def dump(path, obj):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'wb') as f:
        f.write(gzip.compress(json.dumps(obj, ensure_ascii=False, separators=(',', ':')).encode(), 9, mtime=0))


def build_work(job):
    wid, canon, paths, out = job
    title = author = None
    juans, toc, chars, headers = {}, [], {}, []
    for path in paths:
        root = ET.parse(path).getroot()
        if title is None:
            tag = root.find(f'.//{T}titleStmt')
            title = ''.join(next(t for t in tag.findall(T + 'title') if t.get('level') == 'm').itertext()).strip()
            title = re.sub(r'\(第.+?卷\)$', '', title)  # 跨冊典籍的分冊註記
            author = (tag.findtext(T + 'author') or '').strip()
        raw = open(path, encoding='utf-8').read()
        head = re.search(r'<teiHeader>.*?</teiHeader>', raw, re.S)[0]
        headers.append(re.sub(r'\s*<(charDecl|revisionDesc)>.*?</\1>', '', head, flags=re.S))
        doc = Doc(root)
        chars.update({k: v for k, v in doc.glyphs.items() if k.startswith('CB')})
        chars.update({k: m.text for k, m in ((c.get(XID), c.find(f'{T}mapping[@type="unicode"]')) for c in root.iter(T + 'char')) if m is not None and k.startswith('CB')})
        doc.canon = canon
        doc.walk(root.find(f'{T}text/{T}body'))
        doc.flush()
        base = {}
        for n, j in doc.juans.items():
            if not j['b'] and j['implicit']:
                continue
            if n in juans:  # 同一卷跨冊：接續並重排校注編號
                old = juans[n]
                shift = len(old['n'])
                base[id(j)] = (n, len(old['b']))
                old['b'] += [[k, re.sub(r'⁅(\d+)⁆', lambda m: f'⁅{int(m[1]) + shift}⁆', s), a] for k, s, a in j['b']]
                added = sum(x.startswith('A') for x, _ in old['n'])
                old['n'] += [[f'A{int(x[1:]) + added}' if x.startswith('A') else x, t] for x, t in j['n']]
            else:
                base[id(j)] = (n, 0)
                juans[n] = {'b': j['b'], 'n': j['n']}
        for lv, t, j, i in doc.toc:
            if id(j) in base:
                n, off = base[id(j)]
                toc.append([lv, t, n, off + i])
    if canon not in RESTRICTED:
        for n, j in juans.items():
            dump(f'{out}/t/{wid}/{n:03d}.bin', j)
        dump(f'{out}/t/{wid}/toc.bin', toc)
        dump(f'{out}/t/{wid}/header.bin', headers)
    size = sum(len(b[1]) for j in juans.values() for b in j['b'])
    vol = FILE_RE.match(os.path.basename(paths[0]))[2]
    return wid, {'t': title, 'a': author, 'j': sorted(juans), 'c': size, 'v': vol}, chars


# ---- 部類目錄（CBETA 官方 bulei.txt） ----
def split_id(w):
    m = re.match(r'([A-Z]+)([A-Za-z]?)(\d+)([A-Za-z]?)$', w)
    return m.groups() if m else None


def sort_key(w):
    c, p, n, s = split_id(w)
    return c, p, int(n), s


def parse_bulei(works, chars):
    def name(s):
        def rep(m):
            v = chars.get(m[1], '')
            return chr(int(v[2:], 16)) if v.startswith('U+') else v or '□'
        return re.sub(r'&(\w+);', rep, s)

    order = sorted(works, key=sort_key)
    root = {'c': []}
    stack = [(-1, root)]
    missing = []
    lines = [x.rstrip() for x in open(f'{HERE}/bulei.txt', encoding='utf-8-sig') if x.strip()]
    depths = [len(x) - len(x.lstrip('\t')) for x in lines] + [0]
    for k, line in enumerate(lines):
        depth, s = depths[k], line.strip()
        folder = depths[k + 1] > depth  # 有下層者一律為類目，即使以經號開頭
        if s.startswith('help/'):
            continue
        while stack[-1][0] >= depth:
            stack.pop()
        parent = stack[-1][1].setdefault('c', [])
        first, _, rest = s.partition(' ')
        m_ref = re.match(r'([A-Z]+)\d+n([A-Za-z]?\d+[A-Za-z]?)_p(\w+)$', first)
        m_juan = re.match(r'([A-Z]+[A-Za-z]?\d+[A-Za-z]?)_(\d+)(?:\.\.\d+)?$', first)
        nodes = None
        if folder:
            pass
        elif depth and m_ref:
            nodes = [{'w': m_ref[1] + m_ref[2], 'n': rest, 'l': m_ref[3]}]
        elif depth and m_juan:
            nodes = [{'w': m_juan[1], 'n': rest, 'j': int(m_juan[2])}]
        elif depth and all(split_id(p) for q in first.split(',') for p in q.split('..')) and first.split(',')[0].split('..')[0] in works:
            ids = []
            for q in first.split(','):
                lo, _, hi = q.partition('..')
                if hi:
                    a, b = sort_key(lo), sort_key(hi)
                    ids += [w for w in order if a <= sort_key(w) and (sort_key(w)[:3] <= b[:3]) and sort_key(w)[:2] == a[:2]]
                else:
                    ids.append(lo)
            nodes = [{'w': i} for i in ids]
        elif split_id(first) and first not in works and re.search(r'卷$', s):
            missing.append(s)
        if nodes:
            nodes = [n for n in nodes if n['w'] in works or missing.append(n['w'])]
            for n in nodes:
                if 'n' in n:
                    n['n'] = re.sub(r'^[A-Z]+\w*\d+\w?\s+', '', name(n['n']))
            parent += nodes
            stack.append((depth, {}))
        else:
            node = {'n': name(s), 'c': []}
            parent.append(node)
            stack.append((depth, node))
    return root['c'], missing


def leaves(nodes):
    for n in nodes:
        if 'w' in n:
            yield n['w']
        else:
            yield from leaves(n['c'])


def prune(nodes):
    out = []
    for n in nodes:
        if 'c' in n:
            n['c'] = prune(n['c'])
        if 'w' in n or n['c']:
            out.append(n)
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('src')
    ap.add_argument('out')
    ap.add_argument('--only', help='只處理指定藏別冊，如 T08,X01（測試用）')
    ap.add_argument('--jobs', type=int, default=os.cpu_count())
    ap.add_argument('--version', default='dev')
    a = ap.parse_args()
    groups = {}
    for p in sorted(glob(f'{a.src}/*/*/*.xml')):
        canon, vol, wid = work_id(p)
        if a.only and not any(os.path.basename(p).startswith(o + 'n') for o in a.only.split(',')):
            continue
        groups.setdefault(wid, (canon, []))[1].append((vol, p))
    jobs = [(w, c, [p for _, p in sorted(ps)], a.out) for w, (c, ps) in groups.items()]
    jobs.sort(key=lambda j: -sum(os.path.getsize(p) for p in j[2]))
    works, chars = {}, {}
    with Pool(a.jobs) as pool:
        for wid, meta, ch in pool.imap_unordered(build_work, jobs):
            works[wid] = meta
            chars.update(ch)
    tree, missing = parse_bulei(works, chars)
    tree = prune(tree)
    placed = set(leaves(tree))
    rest = sorted(set(works) - placed, key=sort_key)
    if rest:
        tree.append({'n': '其他（部類目錄未列）', 'c': [{'w': w} for w in rest]})
    for w, m in works.items():
        if split_id(w)[0] in RESTRICTED:
            m['x'] = 1
    dump(f'{a.out}/catalog.bin', {'version': a.version, 'tree': tree, 'works': dict(sorted(works.items(), key=lambda kv: sort_key(kv[0])))})
    with open(f'{a.out}/NOTICE.txt', 'w', encoding='utf-8') as f:
        f.write(NOTICE.format(version=a.version))
    full = [m for m in works.values() if 'x' not in m]
    print(json.dumps({'典籍': len(works), '全文典籍': len(full), '卷': sum(len(m['j']) for m in full), '字元': sum(m['c'] for m in full),
                      '部類未列': rest[:20], '部類未列數': len(rest), '目錄有而無檔': missing[:20] if not a.only else len(missing)}, ensure_ascii=False, indent=1))


if __name__ == '__main__':
    main()
