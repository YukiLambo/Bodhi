import { useCallback, useEffect, useRef, useState } from 'react';
import { BookOpenText, Check, ChevronRight, Network, X } from 'lucide-react';
import { useApp } from '../store/AppStore';
import Badge from '../components/Badge';
import ConceptSheet from '../components/ConceptSheet';
import PageHeader from '../components/PageHeader';
import { verseTarget } from '../lib/concepts';
import { dayKey } from '../lib/date';
import { guides } from '../lib/guides';
import { learned, learnedAll, levelOf, levels, newRound, ROUND, sourceOf, TOTAL } from '../lib/quiz';

const kept = {}; // 未完成的一輪：翻閱經文後返回，可接着作答

const Bar = ({ n, of, className = '' }) => (
  <span className={`fill block h-1.5 overflow-hidden rounded-full ${className}`} aria-hidden="true">
    <span className="block h-full rounded-full bg-gold transition-[width] duration-500" style={{ width: `${(n / of) * 100}%` }} />
  </span>
);

/** 經藏頁上的入口 */
export function QuizCard() {
  const { state, go } = useApp();
  const n = learnedAll(state.quiz);
  return (
    <button className="card flex w-full items-center gap-4 text-left" onClick={() => go('quiz')}>
      <Badge glyph="qfirst" on className="w-[58px] shrink-0" />
      <span className="min-w-0 flex-1">
        <span className="block text-t18 font-bold">佛學問答</span>
        <span className="block text-t15 text-mute">{n ? `已答對 ${n} 題，共 ${TOTAL} 題` : `由淺入深五個程度，共 ${TOTAL} 題`}</span>
        {n > 0 && <Bar n={n} of={TOTAL} className="mt-2" />}
      </span>
      <ChevronRight size={20} className="shrink-0 text-mute" />
    </button>
  );
}

function Levels() {
  const { state, go, back } = useApp();
  const { quiz } = state;
  return (
    <div className="space-y-4">
      <PageHeader title="佛學問答" subtitle={`每輪 ${ROUND} 題，可由任何程度開始`} onBack={() => back('scriptures')} />
      {levels.map((l) => {
        const n = learned(quiz, l);
        const all = l.items.length;
        const open = kept[l.id] && !kept[l.id].done && (kept[l.id].at > 0 || kept[l.id].items[0].pick != null);
        return (
          <button key={l.id} className="card flex w-full items-center gap-4 text-left" onClick={() => go('quiz', { level: l.id })}>
            <Badge glyph={`q${l.id}`} on={n >= all || !!state.earned?.[`q${l.id}`]} className="w-[76px] shrink-0" />
            <span className="min-w-0 flex-1">
              <span className="flex items-baseline justify-between gap-2"><span className="text-t19 font-bold">{l.name}</span><span className="num shrink-0 text-t14 text-mute">{n >= all ? '圓滿' : `${n} / ${all}`}</span></span>
              <span className="block text-t15 leading-snug text-mute">{l.desc}</span>
              <Bar n={n} of={all} className="mt-2.5" />
              {open && <span className="mt-2 block text-t14 font-medium text-dai">繼續作答，第 {kept[l.id].at + 1} 題</span>}
            </span>
          </button>
        );
      })}
      <p className="px-1 text-t14 text-mute">答錯的題目會再次出現。答對一個程度的全部題目，便可獲得該程度的徽章。題目依據經藏的概念與經文，每題都附出處。</p>
    </div>
  );
}

function Option({ text, item, onPick }) {
  const answered = item.pick != null;
  const right = answered && text === item.a[0];
  const wrong = answered && text === item.pick && !right;
  return (
    <button
      disabled={answered}
      onClick={() => onPick(text)}
      className={`flex min-h-[56px] w-full items-center gap-3 rounded-[20px] px-5 py-3 text-left text-t17 leading-snug transition-opacity duration-300 ${right ? 'quiz-right font-semibold' : wrong ? 'quiz-wrong' : 'bead'} ${answered && !right && !wrong ? 'opacity-50' : ''}`}
    >
      <span className="flex-1">{text}</span>
      {right && <><Check size={20} className="shrink-0" aria-hidden="true" /><span className="sr-only">正確答案</span></>}
      {wrong && <><X size={20} className="shrink-0" aria-hidden="true" /><span className="sr-only">你的答案</span></>}
    </button>
  );
}

function Explain({ item, onConcept }) {
  const { go } = useApp();
  const s = sourceOf(item, guides);
  const ok = item.pick === item.a[0];
  return (
    <section className="card animate-fadeUp" role="status">
      <h2 className="text-t17">{ok ? '答對了' : `正確答案：${item.a[0]}`}</h2>
      <p className="mt-1.5 text-t16 leading-body">{item.why}</p>
      {s.text && (
        <>
          <blockquote className="sutra mt-4 border-l-2 border-gold/60 pl-3 text-t17">{s.text}</blockquote>
          <p className="mt-1 pl-3 text-t14 text-mute">{s.from}</p>
        </>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        {s.text && <button className="btn-ghost" onClick={async () => go('scriptures', s.open || (await verseTarget(s.verse)))}><BookOpenText size={17} className="icon" /> 閱讀經文</button>}
        {s.concept && <button className="btn-ghost" onClick={() => onConcept(s.concept)}><Network size={17} className="icon" /> {s.concept}</button>}
      </div>
    </section>
  );
}

function Result({ round, level, onAgain }) {
  const { state, back } = useApp();
  const ok = round.items.filter((x) => x.pick === x.a[0]);
  const missed = round.items.filter((x) => x.pick !== x.a[0]);
  const n = learned(state.quiz, level);
  const all = level.items.length;
  return (
    <div className="space-y-4">
      <PageHeader title={missed.length ? `答對 ${ok.length} 題` : '全部答對'} subtitle={`${level.name}，本輪共 ${round.items.length} 題`} onBack={() => back('quiz')} />
      <section className="card flex items-center gap-4">
        <Badge glyph={`q${level.id}`} on={n >= all || !!state.earned?.[`q${level.id}`]} className="w-[76px] shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="text-t17 font-semibold">{n >= all ? `「${level.name}」已經圓滿` : `尚餘 ${all - n} 題，便可獲得徽章`}</p>
          <Bar n={n} of={all} className="mt-2.5" />
        </div>
      </section>
      {missed.length > 0 && (
        <section className="card">
          <h2 className="text-t19">再溫習一次</h2>
          <ul className="divide-y divide-line/10">
            {missed.map((x) => <li key={x.id} className="py-3.5"><p className="text-t15 text-mute">{x.q}</p><p className="mt-1 text-t17 font-semibold">{x.a[0]}</p></li>)}
          </ul>
        </section>
      )}
      <button className="btn-primary w-full !min-h-[52px] text-t17" onClick={onAgain}>再答一輪</button>
      <button className="btn-ghost w-full !min-h-[52px] text-t17" onClick={() => back('quiz')}>選擇其他程度</button>
    </div>
  );
}

function Round({ level }) {
  const { state, patch, back, setReading } = useApp();
  const [round, setRound] = useState(() => (kept[level.id] && !kept[level.id].done ? kept[level.id] : newRound(level, state.quiz)));
  const [concept, setConcept] = useState(null);
  const title = useRef(null);
  const after = useRef(null);
  kept[level.id] = round;
  const { at, done } = round;
  const item = round.items[at];
  const last = at === round.items.length - 1;
  const answered = item.pick != null;

  // 作答時收起導覽列，徽章提示也留待一輪結束才出現
  useEffect(() => {
    setReading(!done);
    return () => setReading(false);
  }, [done, setReading]);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    if (at > 0 && !done) title.current?.focus({ preventScroll: true });
  }, [at, done]);
  useEffect(() => {
    if (answered && !done) after.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [answered, at, done]);

  const pick = (text) => {
    if (answered) return;
    setRound((r) => ({ ...r, items: r.items.map((x, i) => (i === at ? { ...x, pick: text } : x)) }));
    patch('quiz', (q) => {
      const miss = { ...q.miss };
      if (text !== item.a[0]) return { ...q, miss: { ...miss, [item.id]: true } };
      delete miss[item.id];
      return { ...q, miss, right: { ...q.right, [item.id]: true } };
    });
  };
  const next = () => {
    if (!last) return setRound((r) => ({ ...r, at: at + 1 }));
    const full = round.items.every((x) => x.pick === x.a[0]);
    const day = dayKey();
    patch('quiz', (q) => ({ ...q, rounds: q.rounds + 1, full: q.full + (full ? 1 : 0), days: { ...q.days, [day]: (q.days[day] || 0) + 1 } }));
    setRound((r) => ({ ...r, done: true }));
  };
  const closeConcept = useCallback(() => setConcept(null), []);

  if (done) return <Result round={round} level={level} onAgain={() => setRound(newRound(level, state.quiz))} />;
  return (
    <div className="pb-4">
      <header className="flex items-center gap-4 pt-[calc(env(safe-area-inset-top)+16px)]">
        <button onClick={() => back('quiz')} aria-label="離開問答" className="btn-icon glass"><X size={20} className="icon" /></button>
        <Bar n={at + (answered ? 1 : 0)} of={round.items.length} className="flex-1" />
        <span className="num text-t15 text-mute" aria-label={`第 ${at + 1} 題，共 ${round.items.length} 題`}>{at + 1} / {round.items.length}</span>
      </header>
      <div key={item.id} className="animate-fadeIn">
        <p className="eyebrow mt-8">{level.name}</p>
        <h1 ref={title} tabIndex={-1} className="mt-1.5 text-t24 leading-snug outline-none">{item.q}</h1>
        <div className="mt-6 space-y-3">
          {item.options.map((o) => <Option key={o} text={o} item={item} onPick={pick} />)}
        </div>
        {answered && (
          <div ref={after} className="mt-5 scroll-mb-6 space-y-4">
            <Explain item={item} onConcept={setConcept} />
            <button className="btn-primary w-full !min-h-[52px] text-t17" onClick={next}>{last ? '查看結果' : '下一題'}</button>
          </div>
        )}
      </div>
      <ConceptSheet title={concept} onClose={closeConcept} links={false} />
    </div>
  );
}

/** 佛學問答：payload.level 為程度，沒有則顯示五個程度 */
export default function Quiz() {
  const { nav } = useApp();
  const level = levelOf(nav.payload?.level);
  return level ? <Round key={nav.nonce} level={level} /> : <Levels />;
}
