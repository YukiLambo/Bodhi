/**
 * 佛學問答。題庫由 scripts/quiz/questions.txt 產生，出處已逐題核對。
 * 進度（state.quiz）：right 已答對的題目、miss 曾答錯而未答對的題目、
 * days 每日完成的輪數、rounds 總輪數、full 全部答對的輪數。
 */
import levels from '../data/quiz.json';
import { nodeOf } from './concepts';

export { levels };
export const ROUND = 10;
export const TOTAL = levels.reduce((n, l) => n + l.items.length, 0);
export const levelOf = (id) => levels.find((l) => l.id === id);
export const learned = (quiz, level) => level.items.filter((x) => quiz.right[x.id]).length;
export const learnedAll = (quiz) => levels.reduce((n, l) => n + learned(quiz, l), 0);

const shuffle = (list) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/** 出一輪題目：先溫習答錯的，再出未答過的，不足時以已答對的補上；選項次序隨機 */
export function newRound(level, quiz) {
  const rank = (x) => (quiz.miss[x.id] ? 0 : quiz.right[x.id] ? 2 : 1);
  const picked = shuffle(level.items).sort((a, b) => rank(a) - rank(b)).slice(0, ROUND);
  return { level: level.id, at: 0, done: false, items: shuffle(picked).map((x) => ({ ...x, options: shuffle(x.a), pick: null })) };
}

/** 一題的出處：經文原句、來源名稱、可打開的概念 */
export function sourceOf(item, guides) {
  const node = item.c && nodeOf(item.c);
  if (node) return { text: node.verse?.q, from: node.verse && `《${node.verse.t}》`, verse: node.verse, concept: node.title };
  if (item.g) return { concept: item.g };
  return { text: item.v, from: `《${guides.find((g) => g.id === item.s).title}》`, open: { scriptureId: item.s, sectionIndex: item.i } };
}
