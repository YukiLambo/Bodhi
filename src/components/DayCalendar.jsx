import { useEffect, useState } from 'react';
import { addMonths, format, getDaysInMonth, parseISO } from 'date-fns';
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from 'lucide-react';
import { useApp } from '../store/AppStore';
import BodhiLeaf from './BodhiLeaf';
import { dayKey } from '../lib/date';
import { addDay, dayInfo, zhDate } from '../lib/calendar';
import { isEntryMeaningful } from '../store/schema';
import { MOODS } from '../data/moods';

/** 月曆：預設只顯示一週，點按月份展開全月 */
export default function DayCalendar({ date, setDate, onFeasts }) {
  const { state } = useApp();
  const [month, setMonth] = useState(date.slice(0, 7));
  const [wide, setWide] = useState(false);
  useEffect(() => setMonth(date.slice(0, 7)), [date]);
  const first = `${month}-01`;
  const d0 = parseISO(first);
  const lead = d0.getDay();
  const today = dayKey();
  const days = Array.from({ length: getDaysInMonth(d0) }, (_, i) => addDay(first, i));
  const weekStart = addDay(date, -parseISO(date).getDay());
  const cells = wide ? [...Array(lead).fill(null), ...days] : Array.from({ length: 7 }, (_, i) => addDay(weekStart, i));
  const move = (n) => (wide ? setMonth(format(addMonths(d0, n), 'yyyy-MM')) : setDate(addDay(date, n * 7)));
  const fold = () => {
    if (wide && !date.startsWith(month)) setDate(first);
    setWide(!wide);
  };
  return (
    <section className="card !px-3 !py-2.5" aria-label="月曆">
      <div className="flex items-center justify-between pl-2">
        <button className="flex h-11 items-center gap-1" onClick={fold} aria-expanded={wide} aria-label={wide ? '收起月曆' : '展開全月'}>
          <h2 className="num text-t18">{+month.slice(0, 4)} 年 {+month.slice(5)} 月</h2>{wide ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </button>
        <div className="flex">
          <button className="btn-icon" onClick={() => move(-1)} aria-label={wide ? '上一個月' : '上一週'}><ChevronLeft size={21} /></button>
          <button className="btn-icon" onClick={() => move(1)} aria-label={wide ? '下一個月' : '下一週'}><ChevronRight size={21} /></button>
        </div>
      </div>
      <div className="grid grid-cols-7 text-center text-t13 text-mute">{[...'日一二三四五六'].map((w) => <div key={w} className="py-1.5">{w}</div>)}</div>
      <div className="grid grid-cols-7 gap-y-1">
        {cells.map((k, i) => {
          if (!k) return <span key={`x${i}`} />;
          const f = dayInfo(k);
          const m = state.moods[k];
          const colour = MOODS.find((x) => x[0] === m?.mood)?.[1];
          const wrote = isEntryMeaningful(state.entries[k]);
          const on = k === date;
          return (
            <button key={k} onClick={() => setDate(k)} aria-pressed={on} aria-label={`${zhDate(k)}${f.lunar && `，農曆${f.lunar}`}${f.items.length ? `，${f.items.map((x) => x.t).join('、')}` : ''}${m?.mood ? `，心情${m.mood}` : ''}${wrote ? '，已寫日記' : ''}`} className="relative flex h-[56px] flex-col items-center">
              <span className={`num grid h-9 w-9 place-items-center rounded-full text-t16 ${on && colour ? 'font-bold ring-[3px] ring-ink' : on ? 'bg-ink font-semibold text-bg' : k === today ? 'font-bold ring-2 ring-ink' : wrote ? 'font-bold' : ''}`} style={colour ? { background: colour, color: '#111214' } : undefined}>{+k.slice(8)}</span>
              <span className={`mt-0.5 text-t11 leading-tight ${f.special ? 'font-medium text-ink' : 'text-mute'}`}>{f.short}</span>
              {f.special && <BodhiLeaf className="absolute left-[calc(50%-28px)] top-[-4px] h-[15px] w-[15px] text-gold" />}
              {f.mark && <i className="absolute right-[calc(50%-20px)] top-0 h-2 w-2 rounded-full bg-gold ring-2 ring-card" />}
            </button>
          );
        })}
      </div>
      {wide && (
        <div className="mt-2 flex items-center justify-between pl-2 text-t13 text-mute">
          <span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-gold" /> 佛日<BodhiLeaf className="ml-2.5 h-[15px] w-[15px] text-gold" /> 齋日</span>
          <button className="flex h-11 items-center gap-0.5 px-2 text-t15 font-medium text-ink" onClick={onFeasts}>佛日一覽<ChevronRight size={17} /></button>
        </div>
      )}
    </section>
  );
}
