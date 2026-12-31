import { useEffect, useRef, useState } from 'react';
import { AArrowDown, AArrowUp, BookA, ChevronLeft, CircleQuestionMark, Languages, Lightbulb } from 'lucide-react';
import { useApp } from '../store/AppStore';
import GlossarySheet from '../components/GlossarySheet';
import ReadPanel, { useReading } from '../components/ReadPanel';
import Sheet from '../components/Sheet';
import Canon from './Canon';
import Knowledge from './Knowledge';
import scriptures from '../data/scriptures.json';
import { segmentText } from '../lib/glossary';

/* ───────── 附導讀的經典 ───────── */
function Section({ s, index, picked, layer, mark, onPick, scale }) {
  return (
    <article id={`sec-${index}`} className="scroll-mt-24">
      <button onClick={() => onPick(index)} aria-pressed={picked} className={`-mx-3 flex w-[calc(100%+24px)] gap-3 rounded-2xl px-3 py-2 text-left ${picked ? 'fill' : ''}`}>
        <span className="num pt-[0.75em] text-t13 text-mute">{index + 1}</span>
        <span className="sutra flex-1" style={{ fontSize: `calc(${20 * scale}px * var(--fs))` }}>
          <span className={mark?.hl ? 'bg-gold/25 [box-decoration-break:clone]' : ''}>{s.original}</span>
        </span>
      </button>
      {layer.plain && <p className="ml-6 mt-1 text-mute" style={{ fontSize: `calc(${16 * scale}px * var(--fs))` }}>{s.plain}</p>}
      {mark?.note && <p className="ml-6 mt-2 border-l-2 border-ink/30 pl-3 text-t15">{mark.note}</p>}
    </article>
  );
}

function Reader({ scripture, focusIndex }) {
  const { state, updateSettings, logActivity, patch, back, go } = useApp();
  const { fontScale, showPlain } = state.settings;
  const { picked, zen, pick, hide, close } = useReading();
  const [term, setTerm] = useState(null);
  const [sheet, setSheet] = useState(null); // insight | terms
  const logged = useRef(false);
  const idOf = (i) => `${scripture.id}-${i}`;
  const remember = (i) => patch('lastRead', { kind: 'guide', id: scripture.id, i });

  useEffect(() => {
    if (logged.current) return;
    logged.current = true;
    logActivity({ read: scripture.id });
    remember(focusIndex ?? 0);
  }); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!focusIndex) return;
    const t = setTimeout(() => document.getElementById(`sec-${focusIndex}`)?.scrollIntoView({ block: 'start' }), 80);
    return () => clearTimeout(t);
  }, [focusIndex]);

  const setScale = (d) => updateSettings({ fontScale: Math.min(1.4, Math.max(0.85, +(fontScale + d).toFixed(2))) });
  const s = picked != null ? scripture.sections[picked] : null;
  const terms = s ? segmentText(s.original, s.glossaryKeys).filter((x) => x.term).map((x) => x.term) : [];
  const onPick = (i) => {
    pick(i);
    remember(i);
  };

  return (
    <div className={picked != null && !zen ? 'pb-40' : ''}>
      <div className={`sticky top-0 z-30 -mx-1 flex items-center justify-between pb-2 pt-[calc(env(safe-area-inset-top)+12px)] transition-opacity duration-300 ${zen ? 'pointer-events-none opacity-0' : ''}`}>
        <button onClick={() => back('scriptures')} className="btn-icon glass" aria-label="返回"><ChevronLeft size={22} className="icon" /></button>
        <div className="glass flex rounded-full">
          <button className="btn-icon" onClick={() => setScale(-0.1)} aria-label="縮小字體"><AArrowDown size={20} className="icon" /></button>
          <button className="btn-icon" onClick={() => setScale(0.1)} aria-label="放大字體"><AArrowUp size={20} className="icon" /></button>
        </div>
      </div>
      <header className="py-6">
        <h1 className="text-t26 leading-tight">{scripture.title}</h1>
        <p className="mt-1.5 text-t15 text-mute">{scripture.translator}</p>
        <p className="mt-4 text-t15 text-mute">{scripture.intro}</p>
      </header>
      <div className="space-y-4">
        {scripture.sections.map((x, i) => (
          <Section key={i} s={x} index={i} picked={picked === i && !zen} layer={{ plain: showPlain }} mark={state.marks[idOf(i)]} onPick={onPick} scale={fontScale} />
        ))}
      </div>
      <p className="py-10 text-t14 text-mute">出處：{scripture.source}</p>

      {s && !zen && (
        <ReadPanel
          title={`第 ${picked + 1} 段`}
          item={{ id: idOf(picked), text: s.original, source: `《${scripture.title}》`, open: { scriptureId: scripture.id, sectionIndex: picked } }}
          onHide={hide}
          onClose={close}
          extra={[
            { Icon: Languages, label: '白話', on: showPlain, act: () => updateSettings({ showPlain: !showPlain }) },
            { Icon: Lightbulb, label: '真諦', act: () => setSheet('insight') },
            { Icon: BookA, label: '名詞', act: () => setSheet('terms') },
          ]}
        />
      )}
      <Sheet open={sheet === 'insight'} onClose={() => setSheet(null)} title="核心真諦">
        {s && (
          <div className="space-y-5 text-t16">
            <p className="sutra text-t18">{s.original}</p>
            <p>{s.coreInsight}</p>
            <div className="fill rounded-2xl p-4">
              <div className="mb-1 flex items-center gap-1.5 text-t15 font-semibold"><CircleQuestionMark size={17} /> 生活一問</div>
              <p>{s.reflectionPrompt}</p>
              <button className="btn-primary mt-3" onClick={() => go('journal', { prompt: s.reflectionPrompt, from: `《${scripture.shortTitle}》第 ${picked + 1} 段` })}>寫進日記</button>
            </div>
          </div>
        )}
      </Sheet>
      <Sheet open={sheet === 'terms'} onClose={() => setSheet(null)} title="本段名詞">
        {terms.length ? (
          <div className="flex flex-wrap gap-2">{terms.map((t) => <button key={t} className="btn-ghost" onClick={() => { setSheet(null); setTerm(t); }}>{t}</button>)}</div>
        ) : <p className="py-4 text-mute">本段沒有收錄名詞。</p>}
      </Sheet>
      <GlossarySheet term={term} onClose={() => setTerm(null)} />
    </div>
  );
}

/** 經藏：導讀、大藏經與知識庫同在一處 */
export default function Scriptures() {
  const { nav, back } = useApp();
  const p = nav.payload || {};
  const open = scriptures.find((s) => s.id === p.scriptureId);
  if (open) return <Reader key={nav.nonce} scripture={open} focusIndex={p.sectionIndex} />;
  if (p.canon) return <Canon key={nav.nonce} start={p.canon.w ? p.canon : null} onExit={() => back('scriptures')} />;
  return <Knowledge />;
}
