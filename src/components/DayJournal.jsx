import { useMemo, useState } from 'react';
import { Check, ChevronDown, ChevronRight, ChevronUp, Lock, Plus, Users, X } from 'lucide-react';
import { useApp } from '../store/AppStore';
import { Composer } from './Community';
import Sheet from './Sheet';
import { dayKey } from '../lib/date';
import { zhDate } from '../lib/calendar';
import { dailyQuestion } from '../lib/question';
import { cloudOn } from '../lib/cloud';
import { HABIT_TAGS, PRECEPTS, RITUALS } from '../store/schema';

/*
 * 日記與「今日」同在一頁。各項直接讀寫同一份記錄，輸入即儲存；
 * 由其他頁面帶來的提問或感受，寫下第一個字後才會存入。
 */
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

/** 今日一問：答案隨寫隨存，只留在本機；選「分享到同修」並按「發表」後才會公開 */
export function Question({ date, incoming, onReview }) {
  const { getEntry, saveEntry, notify } = useApp();
  const [share, setShare] = useState(null);
  const entry = getEntry(date);
  const [asked, setAsked] = useState(incoming?.prompt ? [{ prompt: incoming.prompt, from: incoming.from, answer: '' }] : []);
  const [shift, setShift] = useState(0);
  const answers = [...entry.answers, ...asked.filter((a) => !entry.answers.some((x) => x.prompt === a.prompt))];
  const dayPrompt = dailyQuestion(date, shift);
  const set = ({ answers: list }) => {
    setAsked(list.filter((a) => !a.answer));
    const written = list.filter((a) => a.answer);
    if (written.length || entry.answers.length) saveEntry(date, { ...entry, answers: written });
  };
  return (
    <section className="card">
      <div className="flex min-h-[44px] items-center justify-between">
        <h2 className="text-t19">{date === dayKey() ? '今日一問' : '當日一問'}</h2>
        {!answers.length && <button className="btn-ghost" onClick={() => setShift((n) => n + 1)}>換一題</button>}
      </div>
      <div className="mt-1 space-y-5">
        {answers.map((a, i) => (
          <div key={a.prompt}>
            <div className="flex items-start gap-2">
              <p className="flex-1 text-t17">{a.prompt}</p>
              <button className="btn-icon -mr-2 -mt-2 text-mute" onClick={() => set({ answers: answers.filter((_, j) => j !== i) })} aria-label="移除提問"><X size={18} /></button>
            </div>
            {a.from && <div className="mt-0.5 text-t14 text-mute">{a.from}</div>}
            <AutoTextarea className="mt-2.5" aria-label="我的回答" value={a.answer} placeholder="我的回答" onChange={(e) => set({ answers: answers.map((x, j) => (j === i ? { ...x, answer: e.target.value } : x)) })} />
            {a.answer.trim() && (
              <div className="mt-2.5 flex gap-2">
                <button className="btn-primary flex-1 !px-3" onClick={() => notify('已記下，只有你看得見')}><Lock size={17} className="icon" /> 只記下</button>
                {cloudOn && <button className="btn-ghost flex-1 !px-3" onClick={() => setShare(a)}><Users size={18} className="icon" /> {a.shared ? '再次分享' : '分享到同修'}</button>}
              </div>
            )}
          </div>
        ))}
        {!answers.length && (
          <div>
            <p className="text-t17">{dayPrompt.prompt}</p>
            <p className="mt-1 text-t14 text-mute">{dayPrompt.verse}{dayPrompt.from}</p>
            <button className="field mt-2.5 text-left text-mute" onClick={() => set({ answers: [{ prompt: dayPrompt.prompt, from: dayPrompt.from, answer: '' }] })}>寫下我的回答</button>
          </div>
        )}
      </div>
      <button className="-mb-2 mt-3 flex h-11 items-center gap-1 text-t15 font-medium" onClick={onReview}>回顧以前的回答<ChevronRight size={17} /></button>
      {share && <Composer seed={{ quote: share.prompt, text: share.answer }} onClose={() => setShare(null)} onDone={() => { set({ answers: answers.map((x) => (x.prompt === share.prompt ? { ...x, shared: true } : x)) }); setShare(null); }} />}
    </section>
  );
}

/** 更多日記：省察、功課與自訂項目 */
export function MoreJournal({ date, emotion }) {
  const { state, getEntry, saveEntry } = useApp();
  const { template, scoring, customItems } = state.settings;
  const entry = getEntry(date);
  const [fresh, setFresh] = useState(emotion ? [{ tag: '', event: `當下感到「${emotion}」：`, reframe: '' }] : []);
  const reflections = [...entry.reflections, ...fresh];
  const set = (p) => {
    if (p.reflections) setFresh([]);
    saveEntry(date, { ...entry, ...p });
  };
  const score = useMemo(() => {
    const merit = Math.floor((entry.recitation || 0) / 108) + entry.merits.tags.length + Object.values(entry.rituals).filter(Boolean).length + Object.values(entry.precepts).filter((v) => v === 'good').length;
    const aware = entry.reflections.filter((r) => r.tag || r.event.trim()).length + Object.values(entry.precepts).filter((v) => v === 'notice').length;
    return { merit, aware };
  }, [entry]);
  const count = (n) => (n ? `已記 ${n} 則` : '');
  return (
    <div className="card divide-y divide-line/10 !py-1.5">
      <Block title="省察與轉念" hint="看見習氣不是失敗，而是轉化的開始" startOpen={!!emotion} done={count(reflections.length)}>
        <div className="space-y-4">
          {reflections.map((r, i) => (
            <div key={i} className="space-y-2.5 rounded-2xl border hairline p-3.5">
              <div className="flex items-center justify-between">
                <span className="text-t14 text-mute">習氣標籤</span>
                <button className="btn-icon text-mute" onClick={() => set({ reflections: reflections.filter((_, j) => j !== i) })} aria-label="移除這則">
                  <X size={15} className="icon" />
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {HABIT_TAGS.map((t) => (
                  <button key={t} className={`chip ${r.tag === t ? 'chip-on' : ''}`} onClick={() => set({ reflections: reflections.map((x, j) => (j === i ? { ...x, tag: x.tag === t ? '' : t } : x)) })}>
                    {t}
                  </button>
                ))}
              </div>
              <AutoTextarea value={r.event} placeholder="發生了什麼事？當時身心的感受？" onChange={(e) => set({ reflections: reflections.map((x, j) => (j === i ? { ...x, event: e.target.value } : x)) })} />
              <AutoTextarea value={r.reframe} placeholder="可以轉念的地方：下次我可以怎麼看、怎麼做？" onChange={(e) => set({ reflections: reflections.map((x, j) => (j === i ? { ...x, reframe: e.target.value } : x)) })} />
            </div>
          ))}
          <button className="btn-ghost" onClick={() => set({ reflections: [...reflections, { tag: '', event: '', reframe: '' }] })}>
            <Plus size={14} className="icon" /> 新增一則省察
          </button>
        </div>
      </Block>

      {template === 'devoted' && (
        <>
          <Block title="早晚課、誦經與持咒">
            <div className="flex flex-wrap gap-2">
              {RITUALS.map((r) => (
                <button key={r.key} className={`chip !px-4 !py-2 !text-t15 ${entry.rituals[r.key] ? 'chip-on' : ''}`} onClick={() => set({ rituals: { ...entry.rituals, [r.key]: !entry.rituals[r.key] } })}>
                  {entry.rituals[r.key] && <Check size={14} className="icon" />} {r.label}
                </button>
              ))}
            </div>
            <div className="mt-4 border-t hairline pt-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-t15">持咒／念佛計數</div>
                  <div className="text-t14 text-mute">一串念珠為 108 遍</div>
                </div>
                <div className="num text-t30 text-accent">{entry.recitation || 0}</div>
              </div>
              <div className="mt-3 flex gap-2">
                <button className="btn-ghost flex-1" onClick={() => set({ recitation: Math.max(0, (entry.recitation || 0) - 1) })}>−1</button>
                <button className="btn-ghost flex-1" onClick={() => set({ recitation: (entry.recitation || 0) + 1 })}>+1</button>
                <button className="btn-ghost flex-1" onClick={() => set({ recitation: (entry.recitation || 0) + 21 })}>+21</button>
                <button className="btn-primary flex-1" onClick={() => set({ recitation: (entry.recitation || 0) + 108 })}>+108</button>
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
                      <button key={v} className={`chip ${entry.precepts[i] === v ? 'chip-on' : ''}`} onClick={() => set({ precepts: { ...entry.precepts, [i]: entry.precepts[i] === v ? undefined : v } })}>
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
                <button key={c.id} className={`chip !px-4 !py-2 !text-t15 ${entry.custom[c.id] ? 'chip-on' : ''}`} onClick={() => set({ custom: { ...entry.custom, [c.id]: !entry.custom[c.id] } })}>
                  {entry.custom[c.id] && <Check size={14} className="icon" />} {c.label}
                </button>
              ))}
            </div>
          )}
        </Block>
      )}
    </div>
  );
}

/** 回顧以前每日一問的回答 */
export function PastAnswers({ onClose, onPick }) {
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
