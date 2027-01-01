import { useState } from 'react';
import { Check, ChevronRight, HandHeart, Lightbulb, Moon, Smile, Sprout } from 'lucide-react';
import { useApp } from '../store/AppStore';
import Sheet from './Sheet';
import CalmSheet from './CalmSheet';
import { CALM, MOODS } from '../data/moods';
import { MERIT_TAGS } from '../store/schema';
import { dayKey } from '../lib/date';

const KINDS = [
  { id: 'mood', label: '心情', title: '心情', Icon: Smile },
  { id: 'thanks', label: '感恩', title: '今天，我感謝……', Icon: HandHeart },
  { id: 'aware', label: '覺察', title: '覺察', Icon: Lightbulb },
  { id: 'good', label: '善行', title: '善行', Icon: Sprout },
];

/** 觀照：心情、感恩、覺察與善行，輸入即儲存 */
export default function Care({ date: today }) {
  const { state, patch, getEntry, saveEntry } = useApp();
  const [kind, setKind] = useState(null);
  const [calm, setCalm] = useState(false);
  const entry = getEntry(today);
  const mood = state.moods[today]?.mood || '';
  const dream = !!state.moods[today]?.dream;
  const thanks = entry.gratitude.filter((g) => g.trim());
  const merits = entry.merits || { tags: [], note: '' };
  const save = (p) => saveEntry(today, { ...entry, ...p });
  const setMood = (p) => patch('moods', (all) => {
    const next = { ...all[today], ...p };
    const { [today]: _, ...rest } = all;
    return next.mood || next.dream ? { ...rest, [today]: next } : rest;
  });

  const done = {
    mood: mood || (dream ? '有夢' : ''),
    thanks: thanks.length ? `${thanks.length} 則` : '',
    aware: entry.insight?.trim() ? '已記' : '',
    good: merits.tags.length ? `${merits.tags.length} 項` : merits.note?.trim() ? '已記' : '',
  };
  const cur = KINDS.find((k) => k.id === kind);
  const close = () => setKind(null);

  return (
    <section className="card !pb-3" aria-label="觀照">
      <h2 className="text-t18">觀照</h2>
      <div className="mt-2 grid grid-cols-4 gap-2">
        {KINDS.map(({ id, label, Icon }) => (
          <button key={id} onClick={() => setKind(id)} className="flex flex-col items-center gap-1 py-1.5">
            <span className={`grid h-12 w-12 place-items-center rounded-full ${done[id] ? 'bg-ink text-bg' : 'bead'}`}><Icon size={22} strokeWidth={1.7} /></span>
            <span className="text-t14 font-medium">{label}</span>
            <span className="h-4 text-t12 leading-4 text-mute">{done[id]}</span>
          </button>
        ))}
      </div>
      {thanks[0] && <p className="mb-2 mt-1 truncate border-t hairline pt-3 text-t15 text-mute">感恩：{thanks[thanks.length - 1]}</p>}

      <Sheet open={!!cur} onClose={close} title={cur?.title}>
        {kind === 'mood' && (
          <>
          <div className="grid grid-cols-4 gap-1">
            {MOODS.map(([t, c]) => (
              <button key={t} aria-pressed={mood === t} onClick={() => setMood({ mood: mood === t ? '' : t })} className={`flex h-[72px] flex-col items-center justify-center gap-1.5 rounded-2xl text-t14 ${mood === t ? 'fill font-semibold' : ''}`}>
                <i className="h-7 w-7 rounded-full" style={{ background: c }} />{t}
              </button>
            ))}
            <button aria-pressed={dream} onClick={() => setMood({ dream: !dream })} className={`flex h-[72px] flex-col items-center justify-center gap-1.5 rounded-2xl text-t14 ${dream ? 'fill font-semibold' : ''}`}><Moon size={26} strokeWidth={1.6} fill={dream ? 'currentColor' : 'none'} />有夢</button>
          </div>
          {today === dayKey() && mood in CALM && (
            <button className="fill mt-3 flex w-full items-center gap-3 rounded-2xl p-4 text-left" onClick={() => { close(); setCalm(true); }}>
              <span className="flex-1"><span className="block text-t17 font-semibold">先呼吸六十秒</span><span className="text-t14 text-mute">給「{mood}」的自己一點空間</span></span>
              <ChevronRight size={20} className="shrink-0 text-mute" />
            </button>
          )}
          </>
        )}
        {kind === 'thanks' && (
          <div className="space-y-2.5">
            {[0, 1, 2].slice(0, Math.min(3, thanks.length + 1)).map((i) => (
              <input key={i} autoFocus={i === 0} className="field" aria-label={`感恩第 ${i + 1} 則`} value={entry.gratitude[i] || ''} placeholder={['一個人、一件事或一個小小的美好', '還有……', '最後一則'][i]} onChange={(e) => save({ gratitude: [0, 1, 2].map((j) => (j === i ? e.target.value : entry.gratitude[j] || '')).filter((g, j) => g || j <= i) })} />
            ))}
          </div>
        )}
        {kind === 'aware' && <textarea autoFocus rows={5} className="field resize-none leading-body" aria-label="今日覺察" value={entry.insight} placeholder="此刻，我留意到自己……" onChange={(e) => save({ insight: e.target.value })} />}
        {kind === 'good' && (
          <>
            <div className="flex flex-wrap gap-2">
              {MERIT_TAGS.map((t) => {
                const on = merits.tags.includes(t);
                return <button key={t} aria-pressed={on} onClick={() => save({ merits: { ...merits, tags: on ? merits.tags.filter((x) => x !== t) : [...merits.tags, t] } })} className={`btn ${on ? 'bg-ink text-bg' : 'bead'}`}>{t}</button>;
              })}
            </div>
            <input className="field mt-3" aria-label="善行補充" value={merits.note} placeholder="想補充的話，可以寫在這裏" onChange={(e) => save({ merits: { ...merits, note: e.target.value } })} />
          </>
        )}
        <button className="btn-primary mt-5 w-full" onClick={close}><Check size={18} /> 完成</button>
        <p className="mt-2 text-center text-t13 text-mute">自動儲存，只存於這部裝置</p>
      </Sheet>
      <CalmSheet open={calm} onClose={() => setCalm(false)} start={CALM[mood]} />
    </section>
  );
}
