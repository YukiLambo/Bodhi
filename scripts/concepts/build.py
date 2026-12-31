#!/usr/bin/env python3
"""由已建置的大藏經資料庫（public/cbeta）整合佛學概念索引：public/cbeta/concepts.bin

用法：python3 scripts/concepts/build.py [public/cbeta]（npm run cbeta 會一併執行）
只收名目、出處與所在位置；解釋原文在 App 內直接讀取該卷，不另存一份，故與 CBETA 必然一致。

格式（gzip JSON）：
  books  [{w: 典籍編號, t: 書名, a: 作者, g: [門類, ...]}]
  list   [[名目, 開頭數句, [[書, 卷, 起, 迄, 門類, 出處, 原題], ...], [所含名目, ...]], ...]   起迄為區塊序，迄不含
"""
import gzip, json, os, re, sys

OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/cbeta')
NUM = '一二三四五六七八九十百千萬'


def load(path):
    with gzip.open(f'{OUT}/{path}') as f:
        return json.load(f)


def plain(s):
    s = re.sub(r'⁅\d+⁆|⟦圖:[^⟧]*⟧', '', s)
    s = re.sub(r'⟦([^:⟧]+):([^⟧]*)⟧', lambda m: m[2] or '□', s)
    return s.replace('⸨', '（').replace('⸩', '）').strip()


def fashu(j, b, toc):
    """三藏法數：【名目】（出某經）自成一段，其後為解釋；依法數（一、二、三……）分門。"""
    marks = [(i, t) for lv, t, jj, i in toc if lv == 2 and jj == j and re.fullmatch(f'[{NUM}]+', t)]
    group = [t for lv, t, jj, i in toc if lv == 2 and jj < j and re.fullmatch(f'[{NUM}]+', t)][-1:]
    for i, (k, t, _) in enumerate(b):
        for at, name in marks:
            if at <= i:
                group = [name]
        m = re.match(r'【([^】]+)】(?:（([^）]*)）)?$', plain(t))
        if m and group:
            yield i, i + 1, m[1], group[0], m[2] or ''


def mingyi(j, b, toc):
    """翻譯名義集：各篇以【名目】起首分段。"""
    group = None
    for i, (k, t, _) in enumerate(b):
        p = plain(t)
        if k == 'h':
            m = re.match(f'(.+?)篇?第?[{NUM}]+(（|$)', p)
            group = m[1] if m else group
        m = re.match(f'(?:[{NUM}]+、|（[^）]+）|梵語)?【([^】]+)】', p)
        if m and group:
            yield i, i, re.sub(r'（.*?）', '', m[1]), group, ''


def cidi(j, b, toc):
    """法界次第初門：每門以「某某初門第幾」為題。"""
    for i, (k, t, _) in enumerate(b):
        m = re.match(f'(.+?)初門第[{NUM}]+', plain(t))
        if m and k == 'h':
            yield i, i + 1, m[1].replace('、', ''), None, ''


def famen(j, b, toc):
    """法門名義集：各品之下，「名目　解釋」一段一條。"""
    group = None
    for i, (k, t, _) in enumerate(b):
        p = plain(t)
        if k == 'h':
            group = re.sub(r'(品)?法門名義.*', '', p)
            continue
        m = re.match(r'([^　。，]{1,12})　(?=.)', p)
        if m and group:
            yield i, i, m[1], group, ''


def members(works):
    """大明三藏法數（永樂北藏本）標明了各條所含的名目，如【一人無我】，用作搜尋與跳轉。"""
    out, title = {}, None
    for j in works['P1615']['j']:
        for k, t, _ in load(f't/P1615/{j:03d}.bin')['b']:
            m = re.match(r'([^⸨【]{1,20})⸨[^⸩]*出[^⸩]*⸩$', re.sub(r'⁅\d+⁆', '', t))
            if m:
                title = plain(m[1])
            elif title:
                for s in re.findall(r'【([^】]+)】', plain(t)):
                    s = re.sub(f'^第?[{NUM}]+(?=..)', '', s)
                    if 2 <= len(s) <= 14 and s not in out.setdefault(title, []):
                        out[title].append(s)
    return out


BOOKS = [('B0117', fashu), ('T1925', cidi), ('T2124', famen), ('T2131', mingyi)]


def snippet(b, i0, i1, title):
    s = ''.join(plain(x[1]) for x in b[i0:i1])
    s = re.sub(r'^【[^】]+】|^' + re.escape(title) + '　', '', s).lstrip('　')
    return s[:56]


def check_verses():
    """核心概念（src/data/concepts.json）所引經文須與大藏經逐字相符，否則中止建置。"""
    path = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../src/data/concepts.json')
    n = 0
    for theme in json.load(open(path, encoding='utf-8')):
        for c in theme['nodes']:
            v = c.get('verse')
            if not v:
                continue
            text = [re.sub(r'\s', '', plain(x[1])) for x in load(f't/{v["w"]}/{v["j"]:03d}.bin')['b'] if x[2] == v['l']]
            if not any(v['q'] in t for t in text):
                sys.exit(f'引文不符：{c["title"]}　{v["q"]}')
            n += 1
    return n


def main():
    works = load('catalog.bin')['works']
    books, found, stats = [], {}, {}
    inner = members(works)
    for bi, (w, parse) in enumerate(BOOKS):
        groups, n = [], 0
        toc = load(f't/{w}/toc.bin')
        for j in works[w]['j']:
            b = load(f't/{w}/{j:03d}.bin')['b']
            hits = list(parse(j, b, toc))
            heads = [i for i, x in enumerate(b) if x[0] in 'hjbd']
            for k, (head, start, title, group, src) in enumerate(hits):
                end = min([hits[k + 1][0]] if k + 1 < len(hits) else [len(b)], default=len(b))
                end = min([h for h in heads if h > head and (w != 'T1925' or h >= start)] + [end, len(b)])
                if end <= start:
                    print('無解釋：', w, j, title, file=sys.stderr)
                    continue
                if title.startswith('['):  # 悉曇「伊」字，以三點表示
                    title = '伊字三點'
                if group and group not in groups:
                    groups.append(group)
                e = found.setdefault(title, [title, snippet(b, start, end, title), [], []])
                e[2].append([bi, j, start, end, groups.index(group) if group else -1, src])
                if w == 'B0117':
                    e[3] = [x for x in inner.get(title, []) if x != title]
                n += 1
        books.append({'w': w, 't': works[w]['t'], 'a': works[w]['a'], 'g': groups})
        stats[works[w]['t']] = n
    data = {'books': books, 'list': list(found.values())}
    raw = json.dumps(data, ensure_ascii=False, separators=(',', ':')).encode()
    with open(f'{OUT}/concepts.bin', 'wb') as f:
        f.write(gzip.compress(raw, 9, mtime=0))
    subs = {s for e in found.values() for s in e[3]}
    print(json.dumps({'核對引文': check_verses(), '條目': stats, '合併後名目': len(found), '所含名目': len(subs), '有所含名目': sum(1 for e in found.values() if e[3]), 'KB': os.path.getsize(f'{OUT}/concepts.bin') // 1024}, ensure_ascii=False))


if __name__ == '__main__':
    main()
