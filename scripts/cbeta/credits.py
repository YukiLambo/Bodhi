"""匯集各典籍檔頭所載的資料提供者，供「關於」頁集中鳴謝：python3 scripts/cbeta/credits.py <public/cbeta>"""
import collections
import glob
import gzip
import html
import json
import re
import sys

who = collections.Counter()
for f in glob.glob(sys.argv[1] + '/t/*/header.bin'):
    for head in json.loads(gzip.open(f).read()):
        desc = re.search(r'<projectDesc>(.*?)</projectDesc>', head, re.S)
        for p in re.findall(r'<p[^>]*lang="zh-Hant"[^>]*>(.*?)</p>', desc[1], re.S) if desc else []:
            p = html.unescape(re.sub(r'<[^>]+>', '', p))
            for x in re.split(r'[，、／,;；。]', p):
                x = re.sub(r'(提供|輸入|校對|初校|二校|三校|標點|掃[瞄描]|重校|之?「|之高麗藏|之 ?ZENCD|自行).*$', '', x.strip())
                x = re.sub(r'(?<!某)(大德|部份經文)$', '', x).strip()
                if x and not re.match(r'CBETA|其他|古籍酷 AI|佩君$|OCR by|財團法人佛教電子佛典|中華電子佛典協會|.*OCR$', x):
                    who[x] += 1
who['古籍酷'] += 1
json.dump([k for k, _ in who.most_common()], open('src/data/credits.json', 'w', encoding='utf-8'), ensure_ascii=False)
print(len(who), '、'.join(k for k, _ in who.most_common()))
