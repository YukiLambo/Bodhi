import { useEffect, useRef, useState } from 'react';
import { AArrowDown, AArrowUp, BookOpenText, ChevronLeft, ChevronRight, CircleQuestionMark, NotebookText } from 'lucide-react';
import { useApp } from '../store/AppStore';
import ReadPanel, { useReading } from '../components/ReadPanel';
import Sheet from '../components/Sheet';
import Canon from './Canon';
import Knowledge from './Knowledge';
import { guides, useGuides } from '../lib/guides';
import { glossaryByTerm } from '../lib/glossary';

/* ───────── 附導讀的經典 ───────── */
function Section({ s, index, picked, mode, mark, onPick, onNotes, scale }) {
  return (
    <article id={`sec-${index}`} className="scroll-mt-24">
      {s.title && <h2 className="mb-1 pt-4 text-t15 text-gold">{s.title}</h2>}
      <button onClick={() => onPick(index)} aria-pressed={picked} className={`-mx-3 flex w-[calc(100%+24px)] gap-3 rounded-2xl px-3 py-2 text-left ${picked ? 'fill' : ''}`}>
        <span className="num pt-[0.75em] text-t13 text-mute">{index + 1}</span>
        <span className="sutra flex-1 whitespace-pre-line" style={{ fontSize: `calc(${20 * scale}px * var(--fs))` }}>
          <span className={mark?.hl ? 'bg-gold/25 [box-decoration-break:clone]' : ''}>{mode === 'plain' ? s.plain : s.original}</span>
        </span>
      </button>
      {mode === 'both' && <p className="ml-6 mt-1 whitespace-pre-line text-mute" style={{ fontSize: `calc(${16 * scale}px * var(--fs))` }}>{s.plain}</p>}
      <button className="ml-3 flex min-h-[44px] items-center gap-1.5 px-3 text-t14 font-medium text-dai" onClick={() => onNotes(index)}><NotebookText size={16} /> 註釋與見解</button>
      {mark?.note && <p className="ml-6 mt-2 border-l-2 border-ink/30 pl-3 text-t15">{mark.note}</p>}
    </article>
  );
}

const MODES = [['original', '原文'], ['both', '對照'], ['plain', '白話']];

function Reader({ scripture, focusIndex }) {
  const { state, updateSettings, logActivity, patch, back, go } = useApp();
  const { fontScale, showPlain } = state.settings;
  const mode = state.settings.guideMode || (showPlain ? 'both' : 'original');
  const { picked, zen, pick, hide, close } = useReading();
  const [open, setOpen] = useState(null); // 正在看註釋的段落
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
  const n = open != null ? scripture.sections[open] : null;
  const words = n ? [...(n.glossaryKeys || []).map((k) => [k, glossaryByTerm[k].explanation]), ...(n.notes || [])] : [];
  const onPick = (i) => {
    pick(i);
    remember(i);
  };

  return (
    <div className={picked != null && !zen ? 'pb-40' : ''}>
      <div className={`sticky top-0 z-30 -mx-1 flex items-center justify-between pb-2 pt-[calc(env(safe-area-inset-top)+12px)] transition-opacity duration-300 ${zen ? 'pointer-events-none opacity-0' : ''}`}>
        <button onClick={() => back('scriptures')} className="btn-icon glass" aria-label="返回"><ChevronLeft size={22} className="icon" /></button>
        <div className="glass flex rounded-full p-1" role="group" aria-label="版本">
          {MODES.map(([k, label]) => <button key={k} aria-pressed={mode === k} onClick={() => updateSettings({ guideMode: k })} className={`h-9 rounded-full px-3.5 text-t15 ${mode === k ? 'fill font-semibold' : 'text-mute'}`}>{label}</button>)}
        </div>
        <div className="glass flex rounded-full">
          <button className="btn-icon" onClick={() => setScale(-0.1)} aria-label="縮小字體"><AArrowDown size={20} className="icon" /></button>
          <button className="btn-icon" onClick={() => setScale(0.1)} aria-label="放大字體"><AArrowUp size={20} className="icon" /></button>
        </div>
      </div>
      <header className="py-6">
        <h1 className="text-t26 leading-tight">{scripture.title}</h1>
        <p className="mt-1.5 text-t15 text-mute">{scripture.translator}</p>
        <p className="mt-4 text-t15 text-mute">{scripture.intro}</p>
        {mode !== 'original' && <p className="mt-3 text-t14 text-gold">白話由 AI 協助撰寫，請以原文為準。</p>}
      </header>
      <div className="space-y-4">
        {scripture.sections.map((x, i) => (
          <Section key={i} s={x} index={i} picked={picked === i && !zen} mode={mode} mark={state.marks[idOf(i)]} onPick={onPick} onNotes={setOpen} scale={fontScale} />
        ))}
      </div>
      <div className="space-y-2 py-10 text-t14 text-mute">
        <p>經文出處：{scripture.source}（CBETA）。{scripture.foot}</p>
        <p>白話、註釋與見解由 AI 協助撰寫，供初讀參考，不能取代法師講解；古德註疏逐字引自大藏經。</p>
        <button className="btn-ghost" onClick={() => go('scriptures', { canon: { w: scripture.cbeta, ...scripture.open } })}><BookOpenText size={18} /> 大藏經原文與歷代註疏</button>
      </div>

      {s && !zen && (
        <ReadPanel
          title={`第 ${picked + 1} 段`}
          item={{ id: idOf(picked), text: mode === 'plain' ? s.plain : s.original, source: `《${scripture.title}》${mode === 'plain' ? '白話' : ''}`, open: { scriptureId: scripture.id, sectionIndex: picked } }}
          onHide={hide}
          onClose={close}
          extra={[
            { Icon: NotebookText, label: '註釋', act: () => setOpen(picked) },
          ]}
        />
      )}
      <Sheet open={!!n} onClose={() => setOpen(null)} tall eyebrow={n?.title || `第 ${open + 1} 段`} title="註釋與見解">
        {n && (
          <div className="space-y-7 text-t16">
            <p className="sutra whitespace-pre-line text-t18">{n.original}</p>
            <section>
              <h3 className="text-t17">白話</h3>
              <p className="mt-2 whitespace-pre-line leading-body">{n.plain}</p>
            </section>
            <section>
              <h3 className="text-t17">字詞註釋</h3>
              <dl className="mt-2 space-y-3 leading-body">
                {words.map(([w, x]) => <div key={w}><dt className="font-semibold text-dai">{w}</dt><dd>{x}</dd></div>)}
              </dl>
            </section>
            <section>
              <h3 className="text-t17">見解</h3>
              <p className="mt-2 leading-body">{n.coreInsight}</p>
            </section>
            {n.ancient && (
              <section>
                <h3 className="text-t17">古德註疏</h3>
                <blockquote className="sutra mt-2 border-l-2 border-gold/60 pl-3 text-t17">{n.ancient.text}</blockquote>
                <button className="mt-1 flex min-h-[44px] items-center gap-1 text-left text-t14 text-dai" onClick={() => go('scriptures', { canon: n.ancient.open })}>{n.ancient.by}《{n.ancient.title}》<ChevronRight size={16} className="shrink-0" /></button>
              </section>
            )}
            <section className="fill rounded-2xl p-4">
              <h3 className="mb-1 flex items-center gap-1.5 text-t15"><CircleQuestionMark size={17} /> 生活一問</h3>
              <p>{n.reflectionPrompt}</p>
              <button className="btn-primary mt-3" onClick={() => go('journal', { prompt: n.reflectionPrompt, from: `《${scripture.shortTitle}》${n.title || `第 ${open + 1} 段`}` })}>寫進日記</button>
            </section>
          </div>
        )}
      </Sheet>
    </div>
  );
}

/** 打開時才載入該經的導讀 */
function GuideLoader({ id, focusIndex }) {
  const { back } = useApp();
  const { list, error, retry } = useGuides([id]);
  if (list) return <Reader scripture={list[0]} focusIndex={focusIndex} />;
  return (
    <div className="pt-[calc(env(safe-area-inset-top)+12px)]">
      <button onClick={() => back('scriptures')} className="btn-icon glass" aria-label="返回"><ChevronLeft size={22} className="icon" /></button>
      <div className="py-20 text-center text-t15 text-mute" role="status">
        {error ? <><p>未能載入導讀，請連線後再試。</p><button className="btn-ghost mt-3" onClick={retry}>重試</button></> : '正在載入…'}
      </div>
    </div>
  );
}

/** 經藏：導讀、大藏經與知識庫同在一處 */
export default function Scriptures() {
  const { nav, back } = useApp();
  const p = nav.payload || {};
  if (guides.some((s) => s.id === p.scriptureId)) return <GuideLoader key={nav.nonce} id={p.scriptureId} focusIndex={p.sectionIndex} />;
  if (p.canon) return <Canon key={nav.nonce} start={p.canon.w ? p.canon : null} onExit={() => back('scriptures')} />;
  return <Knowledge />;
}
