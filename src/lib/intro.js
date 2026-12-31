import intros from '../data/intros.json';
import scriptures from '../data/scriptures.json';
import { splitLabel } from './cbeta';

export const guideOf = (id) => scriptures.find((s) => s.cbeta === id || s.also?.includes(id));

/** 典籍所屬部類的名稱 */
function groupOf(tree, id) {
  const has = (n) => n.w === id || n.c?.some(has);
  const top = tree.find(has);
  return top && splitLabel(top.n).label.replace(/^\d+ /, '');
}

/** 典籍簡介：常讀者為撰寫的簡介，其餘只陳述目錄所載 */
export function introOf(cat, id, toc) {
  if (intros[id]) return intros[id].i;
  const m = cat.works[id];
  const group = groupOf(cat.tree, id);
  const names = (toc || []).map((x) => x[1].match(/^(?:\d+|[一二三四五六七八九十百]+)[\s\u3000]+([^\s⟦]{1,14}品)$/)?.[1]).filter(Boolean);
  const by = m.a ? `${m.a.replace(/\u3000/g, '、')}，` : '';
  const parts = names.length > 1 ? `全書分${names.length}品，${names.length > 4 ? '包括' : '即'}${names.slice(0, 4).map((x) => `〈${x}〉`).join('')}${names.length > 4 ? '等' : ''}。` : '';
  return `${by}共${m.j.length}卷${group ? `，收於大藏經「${group}」` : ''}。${parts}`;
}

const core = (t) => t.replace(/^佛說/, '').replace(/經$/, '');
const COMMENT = /[疏註注解記義贊讚鈔抄論釋講句旨箋述略科玄]/;

/** 大藏經中同一經典的其他譯本與歷代註疏 */
export function relatedOf(cat, id) {
  const { t } = cat.works[id];
  const name = core(t);
  const keys = intros[id]?.c || (/經$/.test(t) && name.length >= 3 ? [name] : []);
  const versions = [];
  const notes = [];
  for (const [w, m] of Object.entries(cat.works)) {
    if (w === id) continue;
    if (core(m.t) === name) versions.push(w);
    else if (keys.some((k) => m.t.includes(k) && COMMENT.test(m.t.replace(k, '').replace('帝釋', '')))) notes.push(w);
  }
  return { versions, notes };
}
