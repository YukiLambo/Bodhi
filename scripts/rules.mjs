/** 把 src/data/blocked.json 的字詞寫入 firestore.rules。修改字詞後執行：node scripts/rules.mjs，再到 Firebase 發布規則 */
import { readFileSync, writeFileSync } from 'fs';
const at = (p) => new URL(`../${p}`, import.meta.url);
const { words, links } = JSON.parse(readFileSync(at('src/data/blocked.json'), 'utf8'));
const re = [...words, ...links].join('|').toLowerCase().replaceAll('\\', '\\\\');
const s = readFileSync(at('firestore.rules'), 'utf8');
const line = /matches\('\(\?s\)\.\*\(.*\)\.\*'\); \/\/ 字詞/;
if (!line.test(s)) throw new Error('firestore.rules 找不到字詞一行');
writeFileSync(at('firestore.rules'), s.replace(line, () => `matches('(?s).*(${re}).*'); // 字詞`));
