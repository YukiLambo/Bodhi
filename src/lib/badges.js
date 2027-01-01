import { isMarked } from '../components/Marks';
import PLANS from '../data/plans';
import { activeDays, longest, planStatus } from './progress';
import { dayInfo } from './calendar';
import { isEntryMeaningful } from '../store/schema';

export const GROUPS = [['days', '日日精進'], ['read', '深入經藏'], ['heart', '觀照自心'], ['work', '修持功課'], ['give', '廣結善緣']];

/** 修行徽章：全部由本機記錄計算，不另行儲存。每項為 [類別, 圖案, 名稱, 條件, 目前, 目標] */
export function badges(state) {
  const days = activeDays(state);
  const best = longest(days);
  const entries = Object.values(state.entries).filter(isEntryMeaningful);
  const acts = Object.values(state.activity);
  const marks = Object.values(state.marks);
  const verse = Object.values(state.verse);
  const plans = PLANS.filter((p) => state.plans[p.id]);
  const reads = acts.filter((a) => a.read?.length);
  const sum = (list, f) => list.reduce((n, x) => n + (Number(f(x)) || 0), 0);
  return [
    ['days', 'sprout', '初發心', '完成第一日修持', best, 1],
    ['days', 'bud', '七日精進', '連續修持 7 日', best, 7],
    ['days', 'lotus', '三七圓滿', '連續修持 21 日', best, 21],
    ['days', 'bloom', '七七圓滿', '連續修持 49 日', best, 49],
    ['days', 'sunrise', '百日精進', '連續修持 100 日', best, 100],
    ['days', 'stupa', '積沙成塔', '累積修持 365 日', days.length, 365],

    ['read', 'book', '開卷', '第一次讀經', reads.length, 1],
    ['read', 'scroll', '讀誦受持', '讀經 30 日', reads.length, 30],
    ['read', 'shelf', '遍覽典籍', '讀過 10 部典籍', new Set(reads.flatMap((a) => a.read)).size, 10],
    ['read', 'leaf', '法語在心', '標示 10 段經文', marks.filter((m) => isMarked(m)).length, 10],
    ['read', 'brush', '筆下生慧', '寫下 10 則筆記', marks.filter((m) => m.note?.trim()).length, 10],
    ['read', 'jewel', '珍藏法寶', '收藏 10 則法語', state.favorites.length, 10],

    ['heart', 'mirror', '初次照見', '寫下第一篇日記', entries.length, 1],
    ['heart', 'moon', '心如明月', '寫下 30 篇日記', entries.length, 30],
    ['heart', 'cloud', '觀心', '記錄心情 21 日', Object.values(state.moods).filter((m) => m.mood).length, 21],
    ['heart', 'heart', '知恩', '記下 30 件感恩的事', sum(entries, (e) => e.gratitude?.filter((g) => g.trim()).length), 30],
    ['heart', 'turn', '轉念', '寫下 10 次轉念', sum(entries, (e) => e.reflections?.filter((r) => r.reframe?.trim()).length), 10],
    ['heart', 'drop', '安住當下', '完成 10 次當下覺察', sum(acts, (a) => a.sos?.length), 10],

    ['work', 'lamp', '立願', '開始一個修行計劃', plans.length, 1],
    ['work', 'wheel', '願行圓滿', '完成一個修行計劃', plans.filter((p) => planStatus(p, state.plans[p.id]).finished).length, 1],
    ['work', 'incense', '佛日虔誠', '在 10 個佛日修持', days.filter((k) => dayInfo(k).special || dayInfo(k).mark).length, 10],
    ['work', 'bell', '晨鐘', '早課 21 次', entries.filter((e) => e.rituals?.morning).length, 21],
    ['work', 'drum', '暮鼓', '晚課 21 次', entries.filter((e) => e.rituals?.evening).length, 21],
    ['work', 'mala', '念念相續', '持誦 10,800 聲', sum(entries, (e) => e.recitation), 10800],

    ['give', 'flower', '隨喜讚歎', '讚好 7 則每日一偈', verse.filter((v) => v.liked).length, 7],
    ['give', 'conch', '法音流布', '分享 7 則每日一偈', verse.filter((v) => v.shared).length, 7],
    ['give', 'bowl', '日行一善', '記下善行 21 日', entries.filter((e) => e.merits?.tags?.length || e.merits?.note?.trim()).length, 21],
  ].map(([kind, glyph, t, s, n, goal]) => ({ kind, glyph, t, s, n: Math.min(n, goal), goal, on: n >= goal }));
}
