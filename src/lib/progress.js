import PLANS from '../data/plans';
import { dayInfo, addDay, inRange } from './calendar';
import { dayKey } from './date';
import { isActiveDay } from '../store/schema';

/** 連續修持日數；今天尚未修持時由昨日起計 */
export function streak(state) {
  let k = dayKey();
  if (!isActiveDay(state, k)) k = addDay(k, -1);
  let n = 0;
  while (isActiveDay(state, k)) {
    n++;
    k = addDay(k, -1);
  }
  return n;
}

export function activeDays(state) {
  const plans = Object.values(state.plans).flatMap((p) => Object.keys(p.done || {}));
  const keys = new Set([...Object.keys(state.entries), ...Object.keys(state.activity), ...Object.keys(state.moods), ...Object.keys(state.tasks), ...plans]);
  return [...keys].filter((k) => isActiveDay(state, k)).sort();
}

export function longest(days) {
  let best = 0;
  let run = 0;
  days.forEach((k, i) => {
    run = i && addDay(days[i - 1], 1) === k ? run + 1 : 1;
    best = Math.max(best, run);
  });
  return best;
}

/** 計劃在某日的狀態 */
export function planStatus(plan, rec, today = dayKey()) {
  const done = Object.keys(rec?.done || {}).filter((k) => rec.done[k]);
  const count = done.length;
  const doneToday = !!rec?.done?.[today];
  if (plan.kind === 'lunar') {
    let total = 0;
    for (let k = rec?.start || today; inRange(k) && k <= `${today.slice(0, 4)}-12-31`; k = addDay(k, 1)) if (dayInfo(k)[plan.on]) total++;
    let next = today;
    while (inRange(next) && (!dayInfo(next)[plan.on] || (next === today && doneToday))) next = addDay(next, 1);
    return { count, total, doneToday, due: !!dayInfo(today)[plan.on], next: inRange(next) ? next : null, step: plan.steps[0], finished: false };
  }
  const day = Math.min(plan.n, count + (doneToday ? 0 : 1));
  const finished = count >= plan.n;
  return { count, total: plan.n, day, doneToday, due: !finished, step: plan.steps[(day - 1) % plan.steps.length], finished };
}

export const activePlans = (state) => PLANS.filter((p) => state.plans[p.id] && !state.plans[p.id].ended && !planStatus(p, state.plans[p.id]).finished);
