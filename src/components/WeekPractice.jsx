import { getISOWeek } from 'date-fns';
import { Check } from 'lucide-react';
import { useApp } from '../store/AppStore';
import practices from '../data/microPractices.json';
import { dayKey, weekDays, weekKey, weekdayZh } from '../lib/date';

/** 用家是否選了本週的微練習 */
export const practiceJoined = (state) => state.weekPractice === weekKey();

/** 本週微練習：每週一項。選擇後才可逐日點選記下，並顯示於「我的計劃」 */
export default function WeekPractice() {
  const { state, patch, logActivity, notify } = useApp();
  const joined = practiceJoined(state);
  const p = practices[(getISOWeek(new Date()) - 1) % practices.length];
  const today = dayKey();
  return (
    <section className="card">
      <div className="eyebrow">本週微練習</div>
      <h2 className="mt-1 text-t20">{p.title}</h2>
      <p className="mt-1.5 text-t16 text-mute">{p.description}</p>
      {!joined && <button className="btn-primary mt-4 w-full" onClick={() => { patch('weekPractice', weekKey()); notify('已加入「我的計劃」'); }}>加入我的計劃</button>}
      {joined && <div className="mt-4 grid grid-cols-7">
        {weekDays().map((d) => {
          const k = dayKey(d);
          const on = !!state.activity[k]?.practice;
          return (
            <button key={k} disabled={k > today} aria-pressed={on} aria-label={weekdayZh(d)} onClick={() => { logActivity({ practice: !on }, k); if (!on) notify('已記下，隨喜'); }} className="grid h-11 place-items-center text-t15 font-medium disabled:opacity-35">
              <span className={`grid h-9 w-9 place-items-center rounded-full ${on ? 'bg-ink text-bg' : 'fill'} ${k === today && !on ? 'ring-2 ring-ink' : ''}`}>{on ? <Check size={17} /> : weekdayZh(d).slice(2)}</span>
            </button>
          );
        })}
      </div>}
      {joined && <button className="btn-ghost mt-4" onClick={() => { patch('weekPractice', null); notify('已從「我的計劃」移除，記錄會保留'); }}>移除</button>}
    </section>
  );
}
