import { useState } from 'react';
import { Check, ChevronRight } from 'lucide-react';
import { useApp } from '../store/AppStore';
import { dayKey } from '../lib/date';
import { zhDate } from '../lib/calendar';
import { ofWay, tasksOf, WAYS } from '../data/tasks';
import Badge from './Badge';
import Sheet from './Sheet';

function Tasks({ list, done, earned, onToggle }) {
  return (
    <ul className="divide-y divide-line/10">
      {list.map((x) => {
        const on = done.includes(x.id);
        return (
          <li key={x.id}>
            <button className="row no-press !min-h-[72px]" aria-pressed={on} onClick={() => onToggle(x.id)}>
              <Badge glyph={x.id} on={on || !!earned?.[x.id]} className="w-[54px] shrink-0" />
              <span className="min-w-0 flex-1">
                <span className="block text-t17 font-semibold">{x.t}</span>
                <span className="block text-t15 leading-snug text-mute">{x.s}</span>
              </span>
              <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full ${on ? 'bg-ink text-bg' : 'border-2 border-mute/40'}`}>{on && <Check size={18} />}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/** 今日任務：每日三件小事，完成即可獲得徽章 */
export default function TodayTasks({ date }) {
  const { state, patch } = useApp();
  const [all, setAll] = useState(false);
  const done = state.tasks[date] || [];
  const list = tasksOf(date);
  const n = list.filter((x) => done.includes(x.id)).length;
  const toggle = (id) => patch('tasks', (t) => {
    const cur = t[date] || [];
    const { [date]: _, ...rest } = t;
    const next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
    return next.length ? { ...rest, [date]: next } : rest;
  });
  const props = { done, earned: state.earned, onToggle: toggle };
  return (
    <section className="card !pb-2" aria-label="今日任務">
      <div className="flex items-baseline justify-between">
        <h2 className="text-t18">{date === dayKey() ? '今日任務' : `${zhDate(date)}的任務`}</h2>
        <span className="text-t14 text-mute">{n === 3 ? '三事圓滿，隨喜' : '完成可得徽章'}</span>
      </div>
      <Tasks list={list} {...props} />
      <button className="flex h-12 w-full items-center justify-center gap-0.5 border-t hairline text-t15 font-medium" onClick={() => setAll(true)}>全部任務<ChevronRight size={17} /></button>
      <Sheet open={all} onClose={() => setAll(false)} tall title="全部任務">
        <p className="text-t15 text-mute">按佛陀所教的六度，在生活中做一件小事。完成哪一項都可以。</p>
        {WAYS.map(([t, s], i) => (
          <section key={t} className="mt-6">
            <h3 className="text-t17">{t}<span className="ml-2 text-t14 font-normal text-mute">{s}</span></h3>
            <Tasks list={ofWay(i)} {...props} />
          </section>
        ))}
      </Sheet>
    </section>
  );
}
