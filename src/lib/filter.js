import { links, words } from '../data/blocked.json';

// 同一份字詞亦寫入 firestore.rules（node scripts/rules.mjs），繞過 App 也不能發布
const bad = new RegExp([...words, ...links].join('|'), 'i');

/** 內容含有不合適的字句或連結時，傳回提示；沒有問題傳回空字串 */
export function problem(...texts) {
  const t = texts.join('\n');
  if (new RegExp(links.join('|'), 'i').test(t)) return '為免廣告，內容不可包含連結，請修改後再發表';
  return bad.test(t) || bad.test(t.replace(/[\s.*_\-·，。]/g, '')) ? '內容含有不合適的字句，請修改後再發表' : '';
}
