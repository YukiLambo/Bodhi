/**
 * 佛學概念：把三個來源整合成一份，同名者合併。
 *   1. 核心概念 src/data/concepts.json：白話解釋、生活應用、經文出處
 *   2. 常用名詞 src/data/glossary.json
 *   3. 古德辭典 public/cbeta/concepts.bin：scripts/concepts/build.py 由大藏經整理的名目索引，解釋原文即時讀取該卷
 */
import themes from '../data/concepts.json';
import glossary from '../data/glossary.json';
import { glossaryByTerm } from './glossary';
import { load, loadJuan, plain } from './cbeta';
import { guideOf, loadGuide } from './guides';

export { themes };
export const nodes = themes.flatMap((t) => t.nodes.map((n) => ({ ...n, theme: t.name })));
const nodeById = Object.fromEntries(nodes.map((n) => [n.id, n]));
const nodeByTitle = Object.fromEntries(nodes.map((n) => [n.title, n]));
export const nodeOf = (id) => nodeById[id];

let promise;
export function loadConcepts() {
  promise ||= load('concepts.bin').then(
    ({ books, list }) => {
      const entries = list.map(([title, brief, refs, inner]) => ({ title, brief, refs, inner }));
      return { books, entries, byTitle: new Map(entries.map((e) => [e.title, e])) };
    },
    (e) => {
      promise = null;
      throw e;
    },
  );
  return promise;
}

/** 某一名稱在各來源的資料；dict 尚未載入時只有白話部分 */
export function lookup(title, dict) {
  const node = nodeByTitle[title];
  const gloss = glossaryByTerm[title];
  const entry = dict?.byTitle.get(title);
  return node || gloss || entry ? { title, node, gloss, entry } : null;
}

/** 讀取辭典原文：[起, 迄) 區塊，段落文字與 CBETA 相同 */
export async function loadEntryText(dict, [book, j, from, to]) {
  const doc = await loadJuan(dict.books[book].w, j);
  return doc.b.slice(from, to).map((b) => plain(b[1]).trim());
}

const han = (s) => s.replace(/[\s\p{P}]/gu, '');
/** 經文出處的閱讀位置：有白話導讀的經典開導讀，其餘開大藏經 */
export async function verseTarget(v) {
  const g = guideOf(v.w);
  const guide = g && (await loadGuide(g.id).catch(() => null));
  const i = guide ? guide.sections.findIndex((s) => han(s.original).includes(han(v.q))) : -1;
  return i >= 0 ? { scriptureId: guide.id, sectionIndex: i } : { canon: { w: v.w, j: v.j, line: v.l } };
}

/** 名目以數字起首者的法數，如「四聖諦」→「四」；沒有則為空字串 */
export const numberOf = (title) => title.match(/^[一二三四五六七八九十百千萬]+/)?.[0] || '';

/** 全部概念的總數（同名只計一次） */
export const countAll = (dict) => new Set([...nodes.map((n) => n.title), ...glossary.map((g) => g.term), ...dict.entries.map((e) => e.title)]).size;

/** 依名稱、別名、解釋搜尋；名稱最相符者在前。inside 為「見於某條之內」的名目 */
export function searchConcepts(q, dict) {
  const s = q.trim().toLowerCase();
  if (!s) return [];
  const found = new Map();
  const rank = (t) => (t === s ? 0 : t.startsWith(s) ? 1 : t.includes(s) ? 2 : 9);
  const add = (title, score, sub, open = title) => {
    const old = found.get(title);
    if (!old || score < old.score) found.set(title, { title, score, sub: old?.sub || sub, open });
  };
  for (const n of nodes) {
    const r = Math.min(rank(n.title), ...n.aka.map((a) => rank(a) + 0.5));
    if (r < 9) add(n.title, r, n.summary);
    else if (n.summary.includes(s)) add(n.title, 5, n.summary);
  }
  for (const g of glossary) {
    const r = Math.min(rank(g.term), g.pinyin.toLowerCase().includes(s) ? 3 : 9);
    if (r < 9) add(g.term, r + 0.1, g.explanation);
    else if (g.explanation.toLowerCase().includes(s)) add(g.term, 5.1, g.explanation);
  }
  for (const e of dict?.entries || []) {
    const r = rank(e.title);
    if (r < 9) add(e.title, r + 0.2, e.brief);
    for (const m of e.inner) {
      const k = rank(m);
      if (k < 3 && !dict.byTitle.has(m) && !nodeByTitle[m] && !glossaryByTerm[m]) add(m, k + 0.7, `見於「${e.title}」`, e.title);
    }
  }
  return [...found.values()].sort((a, b) => a.score - b.score || a.title.length - b.title.length);
}
