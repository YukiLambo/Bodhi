import verses from '../data/dailyVerses.json';
import { dayOfYear, fromKey } from './date';

export const verseOf = (key) => verses[(dayOfYear(fromKey(key)) - 1) % verses.length];

/** 依標點分行：短句兩句一行，長句一句一行 */
export function verseLines(text, max = 12) {
  const out = [];
  for (const [p] of text.matchAll(/[^，。：；！？]+[，。：；！？、]*/g)) {
    const last = out[out.length - 1];
    if (last && last.length + p.length <= max) out[out.length - 1] = last + p;
    else out.push(p);
  }
  return out;
}
