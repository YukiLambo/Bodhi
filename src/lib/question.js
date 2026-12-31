import scriptures from '../data/scriptures.json';
import { fromKey, dayOfYear } from './date';

export const QUESTIONS = scriptures.flatMap((s) => s.sections.map((x, i) => ({ prompt: x.reflectionPrompt, from: `《${s.shortTitle}》第 ${i + 1} 段` })));
export const dailyQuestion = (key, shift = 0) => QUESTIONS[(dayOfYear(fromKey(key)) + shift) % QUESTIONS.length];
