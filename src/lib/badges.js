import PLANS from '../data/plans';
import { activeDays, longest, planStatus } from './progress';
import { isEntryMeaningful } from '../store/schema';

/** 修行徽章：全部由本機記錄計算，不另行儲存 */
export function badges(state) {
  const best = longest(activeDays(state));
  const marks = Object.values(state.marks);
  const read = Object.values(state.activity).some((a) => a.read?.length);
  const diary = Object.values(state.entries).filter(isEntryMeaningful).length;
  const done = PLANS.some((p) => state.plans[p.id] && planStatus(p, state.plans[p.id]).finished);
  return [
    ['初發心', '完成第一日修持', best >= 1],
    ['七日精進', '連續修持七日', best >= 7],
    ['三七圓滿', '連續修持二十一日', best >= 21],
    ['七七圓滿', '連續修持四十九日', best >= 49],
    ['百日不退', '連續修持一百日', best >= 100],
    ['開卷', '讀一段經文', read],
    ['法語在心', '標示或筆記十段經文', marks.length >= 10],
    ['觀照自心', '寫下十篇日記', diary >= 10],
    ['願行圓滿', '完成一個修行計劃', done],
  ].map(([t, s, on]) => ({ t, s, on: !!on }));
}
