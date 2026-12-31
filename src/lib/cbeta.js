/**
 * CBETA 大藏經資料庫：讀取 scripts/cbeta/build.py 產生的靜態檔（public/cbeta）。
 * 每卷一個 gzip JSON，讀過的卷由 Service Worker 快取，可離線重讀。
 */
const V = import.meta.env.VITE_CBETA_VERSION || 'dev';
const BASE = `${import.meta.env.BASE_URL}cbeta/`;

export async function load(path) {
  if (typeof DecompressionStream === 'undefined') throw new Error('瀏覽器版本過舊，請更新系統後再閱讀大藏經。');
  let res;
  try {
    res = await fetch(`${BASE}${path}?v=${V}`);
  } catch {
    throw new Error('目前無法連線；曾經讀過的卷可離線閱讀，其餘請連線後再試。');
  }
  // 開發伺服器對不存在的檔案會回傳 index.html
  if (!res.ok || (res.headers.get('content-type') || '').includes('text/html')) throw new Error('找不到經文資料。');
  return new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).json();
}

let catalogPromise;
export function loadCatalog() {
  catalogPromise ||= load('catalog.bin').catch((e) => {
    catalogPromise = null;
    throw e;
  });
  return catalogPromise;
}
const pad = (n) => String(n).padStart(3, '0');
export const loadJuan = (w, j) => load(`t/${w}/${pad(j)}.bin`);
export const loadToc = (w) => load(`t/${w}/toc.bin`);
export const loadHeader = (w) => load(`t/${w}/header.bin`);
export const onlineUrl = (w, j) => `https://cbetaonline.dila.edu.tw/zh/${w}${j ? `_${pad(j)}` : ''}`;

/** 部類名稱：把「T01-02,25 etc.」之類的冊號與名稱分開 */
const isCode = (t) => /^\(?=?[A-Z]{1,2}\d[\w(),\-–.&]*$/.test(t) || /^\d[\d,\-]*$/.test(t) || t === 'etc.';
export function splitLabel(name) {
  const codes = [];
  const rest = name.replace(/^\S+ \(=[^)]*\) /, (m) => (codes.push(m.trim()), '')); // 如「B0121 (=JB277 第25卷) 」
  const parts = rest.split('／').map((seg) => {
    const t = seg.split(/\s+/);
    const keep = t.filter((x) => !isCode(x.replace(/,$/, '')) || (codes.push(x), false));
    return keep.join(' ');
  });
  const label = parts.filter(Boolean).join('／');
  return label ? { label, codes: codes.join(' ') } : { label: name, codes: '' };
}

export function countWorks(node, set = new Set()) {
  if (node.w) set.add(node.w);
  node.c?.forEach((c) => countWorks(c, set));
  return set;
}

export function searchCatalog(works, q, limit = 200) {
  const terms = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) return [];
  const hits = [];
  for (const [id, m] of Object.entries(works)) {
    const hay = `${id} ${m.t} ${m.a}`.toLowerCase();
    if (terms.every((t) => hay.includes(t))) hits.push({ id, score: m.t === q.trim() ? 0 : m.t.startsWith(q.trim()) ? 1 : m.t.includes(q.trim()) ? 2 : 3 });
  }
  return hits.sort((a, b) => a.score - b.score).slice(0, limit).map((h) => h.id);
}

/** 標記轉純文字：缺字顯示組字式，校注編號略去 */
export const plain = (s) =>
  s
    .replace(/⁅\d+⁆/g, '')
    .replace(/⟦圖:[^⟧]*⟧/g, '〔圖〕')
    .replace(/⟦([^:⟧]+):([^⟧]*)⟧/g, (_, id, alt) => alt || `〔${id}〕`)
    .replace(/⸨/g, '（')
    .replace(/⸩/g, '）');

/** 將區塊文字切成 {t:'text'|'note'|'ref'|'glyph'|'fig'}，夾注可巢狀 */
export function parseInline(s) {
  const root = [];
  const stack = [root];
  for (const m of s.matchAll(/⸨|⸩|⁅(\d+)⁆|⟦([^:⟧]+):([^⟧]*)⟧|[^⸨⸩⁅⟦]+/g)) {
    const top = stack[stack.length - 1];
    if (m[0] === '⸨') {
      const n = { t: 'note', c: [] };
      top.push(n);
      stack.push(n.c);
    } else if (m[0] === '⸩') {
      if (stack.length > 1) stack.pop();
    } else if (m[1]) top.push({ t: 'ref', n: +m[1] });
    else if (m[2]) top.push(m[2] === '圖' ? { t: 'fig', id: m[3] } : { t: 'glyph', id: m[2], alt: m[3] });
    else top.push({ t: 'text', s: m[0] });
  }
  return root;
}

/** 單部典籍全文搜尋：逐卷載入並回報進度 */
export async function searchWork(w, juans, q, { onProgress, signal, limit = 200 } = {}) {
  const found = new Map();
  let done = 0;
  let total = 0;
  let next = 0;
  const worker = async () => {
    while (next < juans.length && !signal?.aborted) {
      const j = juans[next++];
      const doc = await loadJuan(w, j);
      const hits = [];
      doc.b.forEach(([, text], i) => {
        const s = plain(text);
        for (let at = s.indexOf(q); at !== -1; at = s.indexOf(q, at + q.length)) {
          total++;
          if (hits.length < limit) hits.push({ j, i, before: s.slice(Math.max(0, at - 16), at), match: q, after: s.slice(at + q.length, at + q.length + 24) });
        }
      });
      if (hits.length) found.set(j, hits);
      onProgress?.(++done / juans.length);
    }
  };
  await Promise.all(Array.from({ length: Math.min(6, juans.length) }, worker));
  return { total, hits: juans.flatMap((j) => found.get(j) || []).slice(0, limit) };
}
