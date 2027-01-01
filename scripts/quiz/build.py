"""由 questions.txt 產生 src/data/quiz.json，並逐題核對出處。

概念、名詞必須存在於資料庫；經文必須能在該經的導讀原文中逐字找到，否則停止。
執行：python3 scripts/quiz/build.py
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / 'src/data'
read = lambda p: json.loads((DATA / p).read_text(encoding='utf-8'))
nodes = {n['id']: n for t in read('concepts.json') for n in t['nodes']}
terms = {g['term'] for g in read('glossary.json')}
books = {s['id'] for s in read('scriptures.json')}
han = lambda s: re.sub(r'[\W_]', '', s)

levels, errors, guides = [], [], {}


def source(kind, ref):
    if kind == 'c' and ref in nodes:
        return {'c': ref}
    if kind == 'g' and ref in terms:
        return {'g': ref}
    if kind == 's':
        book, _, quote = ref.partition(':')
        if book in books:
            guides.setdefault(book, read(f'guides/{book}.json')['sections'])
            at = next((i for i, s in enumerate(guides[book]) if han(quote) in han(s['original'])), None)
            if at is not None:
                return {'s': book, 'i': at, 'v': quote}
    return None


for no, line in enumerate((Path(__file__).parent / 'questions.txt').read_text(encoding='utf-8').splitlines(), 1):
    if not line.strip() or line.startswith('#'):
        continue
    head = re.match(r'\[(\d)\] (.+?) \| (.+)', line)
    if head:
        levels.append({'id': int(head[1]), 'name': head[2], 'desc': head[3], 'items': []})
        continue
    parts = [p.strip() for p in line.split(' | ')]
    if len(parts) != 7 or not all(parts) or len(set(parts[1:5])) != 4:
        errors.append(f'第 {no} 行格式不符')
        continue
    kind, _, ref = parts[6].partition(':')
    src = source(kind, ref)
    if not src:
        errors.append(f'第 {no} 行找不到出處：{parts[6]}')
        continue
    lv = levels[-1]
    lv['items'].append({'id': f"{lv['id']}-{len(lv['items']) + 1}", 'q': parts[0], 'a': parts[1:5], 'why': parts[5], **src})

if errors:
    sys.exit('\n'.join(errors))
(DATA / 'quiz.json').write_text(json.dumps(levels, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
print('、'.join(f"{x['name']} {len(x['items'])} 題" for x in levels))
