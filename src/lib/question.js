import questions from '../data/questions.json';
import verses from '../data/dailyVerses.json';
import { dayOfYear, fromKey } from './date';

/** 今日一問：365 則，每則取意於同日的「每日一偈」。shift 為「換一題」的位移。 */
export const dailyQuestion = (key, shift = 0) => {
  const v = verses[(dayOfYear(fromKey(key)) - 1 + shift * 97) % verses.length];
  return { prompt: questions[v.id], from: v.source, verse: v.text };
};
