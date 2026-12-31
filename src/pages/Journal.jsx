import { useEffect, useMemo, useRef, useState } from 'react';
import { addMonths, format, getDaysInMonth, parseISO } from 'date-fns';
import { Bell, Check, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Moon, Plus, X } from 'lucide-react';
import { useApp } from '../store/AppStore';
import BodhiLeaf from '../components/BodhiLeaf';
import PageHeader from '../components/PageHeader';
import CalmSheet from '../components/CalmSheet';
import { dayKey, weekdayZh } from '../lib/date';
import { addDay, dayInfo, upcoming, zhDate } from '../lib/calendar';
import { dailyQuestion } from '../lib/question';
import { MERIT_TAGS, HABIT_TAGS, PRECEPTS, RITUALS, isEntryMeaningful } from '../store/schema';
import { CALM, MOODS } from '../data/moods';
import { giveOn } from '../data/funds';
import RITES from '../data/rites';
import Sheet from '../components/Sheet';

/** 可展開的日記項目 */
function Block({ title, hint, done, startOpen = false, children }) {
  const [open, setOpen] = useState(startOpen);
  return (
    <section>
      <button className="row" onClick={() => setOpen(!open)} aria-expanded={open}>
        <span className="min-w-0 flex-1"><span className="block text-t17 font-semibold">{title}</span>{(done || hint) && <span className="block truncate text-t15 text-mute">{done || hint}</span>}</span>
        {open ? <ChevronUp size={20} className="shrink-0 text-mute" /> : <ChevronDown size={20} className="shrink-0 text-mute" />}
      </button>
      {open && <div className="pb-5 pt-1">{done && hint && <p className="mb-3 text-t15 text-mute">{hint}</p>}{children}</div>}
    </section>
  );
}

function AutoTextarea(props) {
  return <textarea rows={3} {...props} className={`field resize-none leading-body ${props.className || ''}`} onInput={(e) => { e.target.style.height = 'auto'; e.target.style.height = `${e.target.scrollHeight}px`; }} />;
}

/* ───────── 日記表單 ───────── */
function JournalForm({ date, incoming, onReview, children }) {
  const { state, getEntry, saveEntry } = useApp();
  const { template, scoring, customItems } = state.settings;
  const [draft, setDraft] = useState(() => {
    const base = structuredClone(getEntry(date));
    if (incoming?.prompt && !base.answers.some((a) => a.prompt === incoming.prompt)) base.answers.push({ prompt: incoming.prompt, from: incoming.from, answer: '' });
    if (incoming?.emotion) base.reflections.push({ tag: '', event: `當下感到「${incoming.emotion}」：`, reframe: '' });
    return base;
  });

  // 輸入後自動儲存
  const dirty = useRef(false);
  useEffect(() => {
    if (dirty.current) saveEntry(date, draft);
  }, [draft, date, saveEntry]);

  const set = (patch) => {
    dirty.current = true;
    setDraft((d) => ({ ...d, ...patch }));
  };
  const [shift, setShift] = useState(0);
  const dayPrompt = dailyQuestion(date, shift);

  const score = useMemo(() => {
    const merit = Math.floor((draft.recitation || 0) / 108) + draft.merits.tags.length + Object.values(draft.rituals).filter(Boolean).length + Object.values(draft.precepts).filter((v) => v === 'good').length;
    const aware = draft.reflections.filter((r) => r.tag || r.event.trim()).length + Object.values(draft.precepts).filter((v) => v === 'notice').length;
    return { merit, aware };
  }, [draft]);

  const asked = draft.answers.length > 0;
  const count = (n, unit = '則') => (n ? `已記 ${n} ${unit}` : '');

  return (
    <>
      <section className="card">
        <div className="flex min-h-[44px] items-center justify-between">
          <h2 className="text-t19">{date === dayKey() ? '今日一問' : '當日一問'}</h2>
          {!asked && <button className="btn-ghost" onClick={() => setShift((n) => n + 1)}>換一題</button>}
        </div>
        <div className="mt-1 space-y-5">
          {draft.answers.map((a, i) => (
            <div key={a.prompt}>
              <div className="flex items-start gap-2">
                <p className="flex-1 text-t17">{a.prompt}</p>
                <button className="btn-icon -mr-2 -mt-2 text-mute" onClick={() => set({ answers: draft.answers.filter((_, j) => j !== i) })} aria-label="移除提問"><X size={18} /></button>
              </div>
              {a.from && <div className="mt-0.5 text-t14 text-mute">{a.from}</div>}
              <AutoTextarea className="mt-2.5" aria-label="我的回答" value={a.answer} placeholder="我的回答" onChange={(e) => set({ answers: draft.answers.map((x, j) => (j === i ? { ...x, answer: e.target.value } : x)) })} />
            </div>
          ))}
          {!asked && (
            <div>
              <p className="text-t17">{dayPrompt.prompt}</p>
              <p className="mt-1 text-t14 text-mute">{dayPrompt.verse}{dayPrompt.from}</p>
              <button className="field mt-2.5 text-left text-mute" onClick={() => set({ answers: [...draft.answers, { prompt: dayPrompt.prompt, from: dayPrompt.from, answer: '' }] })}>寫下我的回答</button>
            </div>
          )}
        </div>
        <button className="-mb-2 mt-3 flex h-11 items-center gap-1 text-t15 font-medium" onClick={onReview}>回顧以前的回答<ChevronRight size={17} /></button>
      </section>
      {children}
    <div className="card divide-y divide-line/10 !py-1.5">
      <Block title="感恩與隨喜" hint="今天值得感謝或為他人歡喜的事，最多三條" done={count(draft.gratitude.filter((g) => g.trim()).length, '條')}>
        <div className="space-y-2">
          {draft.gratitude.map((g, i) => (
            <div key={i} className="flex items-center gap-2">
              <span className="num w-4 text-t14 text-gold">{i + 1}</span>
              <input
                className="field"
                value={g}
                placeholder={['今天，我感謝……', '我為某人歡喜，因為……', '一個小小的美好是……'][i]}
                onChange={(e) => set({ gratitude: draft.gratitude.map((x, j) => (j === i ? e.target.value : x)) })}
              />
              {draft.gratitude.length > 1 && (
                <button className="btn-icon text-mute" onClick={() => set({ gratitude: draft.gratitude.filter((_, j) => j !== i) })} aria-label="移除">
                  <X size={16} className="icon" />
                </button>
              )}
            </div>
          ))}
          {draft.gratitude.length < 3 && (
            <button className="btn-ghost" onClick={() => set({ gratitude: [...draft.gratitude, ''] })}>
              <Plus size={14} className="icon" /> 再加一條
            </button>
          )}
        </div>
      </Block>

      <Block title="今日覺察" hint="今天有哪一刻，你清楚地看見了自己的心？" done={draft.insight.trim() ? '已記錄' : ''}>
        <AutoTextarea value={draft.insight} placeholder="例如：開會時發現自己急著辯解，停下來呼吸了一次……" onChange={(e) => set({ insight: e.target.value })} />
      </Block>

      <Block title="功德善行" hint="一件善行也很好，點選標籤並補充說明" done={draft.merits.tags.join('、')}>
        <div className="flex flex-wrap gap-1.5">
          {MERIT_TAGS.map((t) => {
            const on = draft.merits.tags.includes(t);
            return (
              <button key={t} className={`chip ${on ? 'chip-on' : ''}`} onClick={() => set({ merits: { ...draft.merits, tags: on ? draft.merits.tags.filter((x) => x !== t) : [...draft.merits.tags, t] } })}>
                {on && <Check size={12} className="icon" />}
                {t}
              </button>
            );
          })}
        </div>
        <AutoTextarea className="mt-3" value={draft.merits.note} placeholder="備註：做了什麼、對誰、當時的心情……" onChange={(e) => set({ merits: { ...draft.merits, note: e.target.value } })} />
      </Block>

      <Block title="省察與轉念" hint="看見習氣不是失敗，而是轉化的開始" startOpen={!!incoming?.emotion} done={count(draft.reflections.length)}>
        <div className="space-y-4">
          {draft.reflections.map((r, i) => (
            <div key={i} className="space-y-2.5 rounded-2xl border hairline p-3.5">
              <div className="flex items-center justify-between">
                <span className="text-t14 text-mute">習氣標籤</span>
                <button className="btn-icon text-mute" onClick={() => set({ reflections: draft.reflections.filter((_, j) => j !== i) })} aria-label="移除這則">
                  <X size={15} className="icon" />
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {HABIT_TAGS.map((t) => (
                  <button key={t} className={`chip ${r.tag === t ? 'chip-on' : ''}`} onClick={() => set({ reflections: draft.reflections.map((x, j) => (j === i ? { ...x, tag: x.tag === t ? '' : t } : x)) })}>
                    {t}
                  </button>
                ))}
              </div>
              <AutoTextarea value={r.event} placeholder="發生了什麼事？當時身心的感受？" onChange={(e) => set({ reflections: draft.reflections.map((x, j) => (j === i ? { ...x, event: e.target.value } : x)) })} />
              <AutoTextarea value={r.reframe} placeholder="可以轉念的地方：下次我可以怎麼看、怎麼做？" onChange={(e) => set({ reflections: draft.reflections.map((x, j) => (j === i ? { ...x, reframe: e.target.value } : x)) })} />
            </div>
          ))}
          <button className="btn-ghost" onClick={() => set({ reflections: [...draft.reflections, { tag: '', event: '', reframe: '' }] })}>
            <Plus size={14} className="icon" /> 新增一則省察
          </button>
        </div>
      </Block>

      {template === 'devoted' && (
        <>
          <Block title="早晚課、誦經與持咒">
            <div className="flex flex-wrap gap-2">
              {RITUALS.map((r) => (
                <button key={r.key} className={`chip !px-4 !py-2 !text-t15 ${draft.rituals[r.key] ? 'chip-on' : ''}`} onClick={() => set({ rituals: { ...draft.rituals, [r.key]: !draft.rituals[r.key] } })}>
                  {draft.rituals[r.key] && <Check size={14} className="icon" />} {r.label}
                </button>
              ))}
            </div>
            <div className="mt-4 border-t hairline pt-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-t15">持咒／念佛計數</div>
                  <div className="text-t14 text-mute">一串念珠為 108 遍</div>
                </div>
                <div className="num text-t30 text-accent">{draft.recitation || 0}</div>
              </div>
              <div className="mt-3 flex gap-2">
                <button className="btn-ghost flex-1" onClick={() => set({ recitation: Math.max(0, (draft.recitation || 0) - 1) })}>−1</button>
                <button className="btn-ghost flex-1" onClick={() => set({ recitation: (draft.recitation || 0) + 1 })}>+1</button>
                <button className="btn-ghost flex-1" onClick={() => set({ recitation: (draft.recitation || 0) + 21 })}>+21</button>
                <button className="btn-primary flex-1" onClick={() => set({ recitation: (draft.recitation || 0) + 108 })}>+108</button>
              </div>
            </div>
          </Block>
          <Block title="五戒自省" hint="溫和地回顧，沒有對錯，只有覺察">
            <div className="divide-y hairline">
              {PRECEPTS.map((p, i) => (
                <div key={p} className="flex items-center justify-between py-2.5">
                  <span className="text-t15">{p}</span>
                  <div className="flex gap-1.5">
                    {[
                      ['good', '守持良好'],
                      ['notice', '可以留意'],
                    ].map(([v, l]) => (
                      <button key={v} className={`chip ${draft.precepts[i] === v ? 'chip-on' : ''}`} onClick={() => set({ precepts: { ...draft.precepts, [i]: draft.precepts[i] === v ? undefined : v } })}>
                        {l}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </Block>
          {scoring && (
            <section className="flex items-center justify-around py-4 text-center">
              <div>
                <div className="num text-t30 text-accent">+{score.merit}</div>
                <div className="mt-1 text-t14 text-mute">今日功德</div>
              </div>
              <div className="h-10 w-px bg-mute/20" />
              <div>
                <div className="num text-t30 text-dai">{score.aware}</div>
                <div className="mt-1 text-t14 text-mute">覺察次數</div>
              </div>
            </section>
          )}
        </>
      )}

      {template === 'custom' && (
        <Block title="我的每日追蹤" hint="可在「設定」中新增或移除項目">
          {customItems.length === 0 ? (
            <p className="text-t15 text-mute">尚無自訂項目。</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {customItems.map((c) => (
                <button key={c.id} className={`chip !px-4 !py-2 !text-t15 ${draft.custom[c.id] ? 'chip-on' : ''}`} onClick={() => set({ custom: { ...draft.custom, [c.id]: !draft.custom[c.id] } })}>
                  {draft.custom[c.id] && <Check size={14} className="icon" />} {c.label}
                </button>
              ))}
            </div>
          )}
        </Block>
      )}
    </div>
    </>
  );
}

/* ───────── 月曆 ───────── */
function Calendar({ date, setDate }) {
  const { state } = useApp();
  const [month, setMonth] = useState(date.slice(0, 7));
  const [wide, setWide] = useState(true);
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
    <section className="card !px-3 !py-4" aria-label="月曆">
      <div className="flex items-center justify-between pl-2">
        <h2 className="num text-t19">{+month.slice(0, 4)} 年 {+month.slice(5)} 月</h2>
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
              <span className={`num grid h-9 w-9 place-items-center rounded-full text-t16 ${on ? 'bg-ink font-semibold text-bg' : k === today ? 'font-bold ring-2 ring-ink' : wrote ? 'font-bold' : ''}`} style={!on && colour ? { background: colour, color: '#111214' } : undefined}>{+k.slice(8)}</span>
              <span className={`mt-0.5 text-t11 leading-tight ${f.special ? 'font-medium text-ink' : 'text-mute'}`}>{f.short}</span>
              {f.special && <BodhiLeaf className="absolute left-[calc(50%-28px)] top-[-4px] h-[15px] w-[15px] text-gold" />}
              {f.mark && <i className="absolute right-[calc(50%-20px)] top-0 h-2 w-2 rounded-full bg-gold ring-2 ring-card" />}
            </button>
          );
        })}
      </div>
      <div className="mt-2 flex items-center justify-between pl-2 text-t13 text-mute">
        <span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-gold" /> 佛日<BodhiLeaf className="ml-2.5 h-[15px] w-[15px] text-gold" /> 齋日</span>
        <button className="flex h-11 items-center gap-1 px-2 text-t15 font-medium text-ink" onClick={fold}>{wide ? '收起' : '展開'}{wide ? <ChevronUp size={17} /> : <ChevronDown size={17} />}</button>
      </div>
    </section>
  );
}

/* ───────── 心情 ───────── */
function Moods({ date }) {
  const { state, patch } = useApp();
  const cur = state.moods[date] || {};
  const [all, setAll] = useState(false);
  const [calm, setCalm] = useState(false);
  const set = (p) => patch('moods', (m) => {
    const next = { ...m[date], ...p };
    const { [date]: _, ...rest } = m;
    return next.mood || next.dream ? { ...rest, [date]: next } : rest;
  });
  const list = all ? MOODS : MOODS.filter(([t], i) => i < 7 || t === cur.mood);
  return (
    <section className="card">
      <h2 className="text-t19">{date === dayKey() ? '今日心情' : '當日心情'}</h2>
      <div className="mt-3 grid grid-cols-4 gap-1">
        {list.map(([t, c]) => (
          <button key={t} aria-pressed={cur.mood === t} onClick={() => set({ mood: cur.mood === t ? '' : t })} className={`flex h-[74px] flex-col items-center justify-center gap-1.5 rounded-2xl text-t14 ${cur.mood === t ? 'fill font-semibold' : ''}`}>
            <i className="h-7 w-7 rounded-full" style={{ background: c }} />{t}
          </button>
        ))}
        <button aria-pressed={!!cur.dream} onClick={() => set({ dream: !cur.dream })} className={`flex h-[74px] flex-col items-center justify-center gap-1.5 rounded-2xl text-t14 ${cur.dream ? 'fill font-semibold' : ''}`}><Moon size={26} strokeWidth={1.6} fill={cur.dream ? 'currentColor' : 'none'} />有夢</button>
      </div>
      <button className="mt-1 flex h-11 w-full items-center justify-center gap-1 text-t15 font-medium" onClick={() => setAll(!all)}>{all ? '收起' : '更多心情'}{all ? <ChevronUp size={17} /> : <ChevronDown size={17} />}</button>
      {date === dayKey() && cur.mood in CALM && (
        <button className="fill mt-2 flex w-full items-center gap-3 rounded-2xl p-4 text-left" onClick={() => setCalm(true)}>
          <span className="flex-1"><span className="block text-t17 font-semibold">先呼吸六十秒</span><span className="text-t14 text-mute">給「{cur.mood}」的自己一點空間</span></span>
          <ChevronRight size={20} className="shrink-0 text-mute" />
        </button>
      )}
      <CalmSheet open={calm} onClose={() => setCalm(false)} start={CALM[cur.mood]} />
    </section>
  );
}

/** 日記：月曆、佛日、心情與日記同在一頁 */
/** 回顧以前每日一問的回答 */
function PastAnswers({ onClose, onPick }) {
  const { state } = useApp();
  const list = Object.keys(state.entries).sort().reverse()
    .map((k) => [k, (state.entries[k].answers || []).filter((a) => a.answer?.trim())])
    .filter(([, a]) => a.length);
  return (
    <Sheet open tall onClose={onClose} eyebrow="今日一問" title="以前的回答">
      {!list.length ? <p className="py-8 text-center text-t16 text-mute">尚未有回答。寫下的每一則，日後都會留在這裏。</p> : (
        <ul className="divide-y divide-line/10">
          {list.map(([k, answers]) => (
            <li key={k} className="py-4 first:pt-0">
              <div className="flex items-center justify-between">
                <span className="text-t14 text-mute">{k.slice(0, 4)} 年 {zhDate(k)}</span>
                <button className="flex h-11 items-center gap-0.5 text-t15 font-medium" onClick={() => onPick(k)}>打開當日<ChevronRight size={16} /></button>
              </div>
              {answers.map((a) => (
                <div key={a.prompt} className="mb-3 last:mb-0">
                  <p className="text-t17 font-semibold">{a.prompt}</p>
                  {a.from && <p className="mt-0.5 text-t14 text-mute">{a.from}</p>}
                  <p className="mt-2 whitespace-pre-wrap break-words text-t16">{a.answer}</p>
                </div>
              ))}
            </li>
          ))}
        </ul>
      )}
    </Sheet>
  );
}

function RiteSheet({ id, onClose }) {
  const { go } = useApp();
  const r = RITES.find((x) => x.id === id);
  if (!r) return null;
  return (
    <Sheet open onClose={onClose} eyebrow={r.when || '日期由各寺公布'} title={r.t}>
      <p className="text-t17 font-semibold">{r.s}</p>
      <p className="mt-3 text-t16">{r.about}</p>
      <button className="fill mt-5 flex w-full items-center gap-3 rounded-2xl p-4 text-left" onClick={() => { onClose(); go('scriptures', { canon: { w: r.w, j: r.j || 1 } }); }}>
        <span className="flex-1"><span className="block text-t14 text-mute">相關典籍</span><span className="text-t17 font-semibold">{r.wt}</span></span>
        <ChevronRight size={20} className="shrink-0 text-mute" />
      </button>
      <p className="mt-4 text-t14 text-mute">{r.when ? '各寺舉行法會的日子或有前後，' : '舉行日期與登記方法，'}以寺院公布為準。</p>
    </Sheet>
  );
}

export default function Journal() {
  const { nav, go, state } = useApp();
  const p = nav.payload || {};
  const today = dayKey();
  const [date, setDate] = useState(p.date || today);
  const [incoming, setIncoming] = useState(p.prompt || p.emotion ? p : null);
  const formRef = useRef(null);
  const [rite, setRite] = useState(null);
  const [past, setPast] = useState(false);

  useEffect(() => {
    if (nav.payload?.date) setDate(nav.payload.date);
    const has = nav.payload?.prompt || nav.payload?.emotion;
    setIncoming(has ? nav.payload : null);
    if (!has) return;
    setDate(today);
    const t = setTimeout(() => formRef.current?.scrollIntoView({ block: 'start' }), 80);
    return () => clearTimeout(t);
  }, [nav.nonce]); // eslint-disable-line react-hooks/exhaustive-deps

  const pick = (k) => {
    setIncoming(null);
    setDate(k);
  };
  const f = dayInfo(date);
  const soon = upcoming(date > today ? date : today, 5);
  const act = state.activity[date];
  const log = [act?.read?.length && '讀經', act?.practice && '微練習', act?.sos?.length && '當下覺察'].filter(Boolean);

  return (
    <div className="space-y-4">
      <PageHeader title="日記" right={date !== today && <button className="btn-ghost" onClick={() => pick(today)}>回到今日</button>} />
      <Calendar date={date} setDate={pick} />
      <section className="card">
        <h2 className="text-t19">{zhDate(date)}　{weekdayZh(date)}</h2>
        {f.lunar && <p className="text-t15 text-mute">農曆{f.lunar}</p>}
        {f.items.length > 0 ? (
          <ul className="mt-3 space-y-3">
            {f.items.map((x) => (
              <li key={x.t} className="flex gap-3">
                <i className={`mt-[9px] h-2 w-2 shrink-0 rounded-full ${x.kind === 'feast' ? 'bg-gold' : 'bg-ink'}`} />
                <div><div className="text-t17 font-semibold">{x.t}</div><div className="text-t15 text-mute">{x.s}</div>{x.id && <button className="-ml-1 flex h-10 items-center gap-0.5 px-1 text-t15 font-medium" onClick={() => setRite(x.id)}>認識這個節日<ChevronRight size={16} /></button>}</div>
              </li>
            ))}
          </ul>
        ) : f.lunar && <p className="mt-2 text-t15 text-mute">這天沒有佛日。</p>}
        {log.length > 0 && <p className="mt-3 text-t15">已修持：{log.join('、')}</p>}
        {giveOn(date) && <button className="btn-ghost mt-4" onClick={() => go('give', { ev: giveOn(date) })}>查看可護持項目</button>}
      </section>
      <div ref={formRef} className="scroll-mt-6 space-y-4">
        {date <= today ? (
          <JournalForm key={`${date}-${incoming ? nav.nonce : ''}`} date={date} incoming={incoming} onReview={() => setPast(true)}><Moods date={date} /></JournalForm>
        ) : <p className="px-2 text-t15 text-mute">日子未到，屆時再寫日記和記下心情。</p>}
      </div>
      <section className="card">
        <div className="flex items-center justify-between">
          <h2 className="text-t19">接下來</h2>
          <button className="btn-ghost" onClick={() => go('remind')}><Bell size={18} className="icon" /> 設定提醒</button>
        </div>
        <ul className="mt-1 divide-y divide-line/10">
          {soon.map((x) => (
            <li key={x.k + x.t}>
              <button className="row" onClick={() => { pick(x.k); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>
                <span className="w-[54px] shrink-0 text-center"><span className="block text-t13 text-mute">{+x.k.slice(5, 7)} 月</span><span className="num block text-t22 font-bold leading-tight">{+x.k.slice(8)}</span></span>
                <span className="min-w-0 flex-1"><span className="block text-t17 font-semibold">{x.t}</span><span className="text-t15 text-mute">農曆{x.lunar}</span></span>
              </button>
            </li>
          ))}
        </ul>
      </section>
      <section className="card">
        <h2 className="text-t19">認識傳統法會</h2>
        <p className="mt-1 text-t15 text-mute">以下法會沒有固定日期，由各寺自行擇日，以寺院公布為準。</p>
        <ul className="mt-1 divide-y divide-line/10">
          {RITES.filter((r) => !r.when).map((r) => (
            <li key={r.id}>
              <button className="row" onClick={() => setRite(r.id)}>
                <span className="min-w-0 flex-1"><span className="block text-t17 font-semibold">{r.t}</span><span className="text-t15 text-mute">{r.s}</span></span>
                <ChevronRight size={20} className="shrink-0 text-mute" />
              </button>
            </li>
          ))}
        </ul>
      </section>
      {past && <PastAnswers onClose={() => setPast(false)} onPick={(k) => { setPast(false); pick(k); window.scrollTo({ top: 0 }); }} />}
      <RiteSheet id={rite} onClose={() => setRite(null)} />
    </div>
  );
}
