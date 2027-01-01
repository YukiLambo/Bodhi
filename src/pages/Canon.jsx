import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { AArrowDown, AArrowUp, BookA, BookOpenText, Star, ChevronLeft, ChevronRight, ExternalLink, Info, Library, List, Search, X } from 'lucide-react';
import { useApp } from '../store/AppStore';
import PageHeader from '../components/PageHeader';
import Sheet from '../components/Sheet';
import GlossarySheet from '../components/GlossarySheet';
import ReadPanel, { useReading } from '../components/ReadPanel';
import { BookmarkButton } from '../components/Bookmarks';
import { usePlace } from '../lib/place';
import { markClass } from '../components/Marks';
import { countWorks, loadCatalog, loadHeader, loadJuan, loadToc, onlineUrl, parseInline, plain, searchCatalog, searchWork, splitLabel } from '../lib/cbeta';
import { introOf, relatedOf } from '../lib/intro';
import { guideOf } from '../lib/guides';
import { termsIn } from '../lib/glossary';
import { SIGLA } from '../lib/sigla';

const top = () => window.scrollTo({ top: 0 });
const Loading = ({ text = '載入中…' }) => <p className="animate-shimmer py-16 text-center text-t15 text-mute">{text}</p>;

function Failed({ error, onRetry }) {
  return (
    <div className="card text-center">
      <p className="text-t15 leading-body text-mute">{error}</p>
      <button className="btn-ghost mt-4" onClick={onRetry}>重試</button>
    </div>
  );
}

/* ───────── 經文排版 ───────── */
function Inline({ nodes, onNote, w, labels }) {
  return nodes.map((n, i) => {
    if (n.t === 'text') return n.s;
    if (n.t === 'note') return <span key={i} className="text-[0.82em] text-mute">（<Inline nodes={n.c} onNote={onNote} w={w} labels={labels} />）</span>;
    if (n.t === 'ref')
      return (
        <button key={i} onClick={(e) => { e.stopPropagation(); onNote(n.n); }} className="num mx-0.5 px-0.5 align-super text-t12 leading-none tracking-normal text-dai" aria-label={`校注 ${labels[n.n - 1]?.[0] ?? n.n}`}>
          {labels[n.n - 1]?.[0] ?? n.n}
        </button>
      );
    if (n.t === 'fig') return <a key={i} onClick={(e) => e.stopPropagation()} href={onlineUrl(w)} target="_blank" rel="noreferrer" className="text-dai underline">〔圖〕</a>;
    // 悉曇、蘭札字顯示羅馬轉寫；缺字顯示組字式
    return <span key={i} title={n.id} className={/^(SD|RJ)/.test(n.id) ? 'mx-0.5 font-sans text-[0.85em] italic text-dai' : 'text-[0.85em] text-dai'}>{n.alt || `〔${n.id}〕`}</span>;
  });
}

const STYLE = {
  h: 'pt-4 font-semibold text-accent',
  j: 'py-2 text-center text-accent',
  b: 'text-right text-[0.85em] text-mute',
  d: 'num text-[0.7em] text-mute',
  v: 'pl-[1.5em]',
  i: 'pl-[1.2em] -indent-[1em]',
  r: 'border-b hairline pb-1',
};

const Block = memo(function Block({ block, labels, index, onNote, hl, w, onPick, picked, mark }) {
  const [kind, text] = block;
  const nodes = useMemo(() => parseInline(text), [text]);
  return (
    <p
      id={`cb-${index}`}
      style={{ contentVisibility: 'auto', containIntrinsicSize: 'auto 4em' }}
      data-pick
      onClick={() => onPick(index)}
      className={`sutra -mx-2 scroll-mt-28 cursor-pointer whitespace-pre-wrap break-words rounded-xl px-2 ${STYLE[kind] || ''} ${picked ? 'fill' : hl ? 'bg-gold/20' : ''}`}
    >
      <span className={`${markClass(mark)} ${mark?.note ? 'mark-note' : ''}`}><Inline nodes={nodes} onNote={onNote} w={w} labels={labels} /></span>
    </p>
  );
});

/* ───────── 閱讀器 ───────── */
function CanonReader({ id, cat, start, onBack }) {
  const meta = cat.works[id];
  const guide = guideOf(id);
  const { go, state, updateSettings, logActivity, toggleFavorite, notify, patch } = useApp();
  const { picked, zen, editing, handle, pick, hide, close } = useReading();
  const onPick = useRef(pick);
  onPick.current = pick;
  const [stablePick] = useState(() => (...a) => onPick.current(...a)); // 讓經文段落不必隨狀態重繪
  const key = `cbeta-${id}`;
  // 指定卷或段便到該處，否則返回上次讀到的地方
  const [at, setAt] = useState(() => {
    const seen = state.places[key] || (state.lastRead?.kind === 'canon' && state.lastRead.id === id && state.lastRead);
    const p = start?.j == null && start?.line == null && seen ? { ...seen, resume: true } : start;
    return { j: meta.j.includes(p?.j) ? p.j : meta.j[0], i: p?.i ?? null, r: p?.r, line: p?.line, resume: p?.resume };
  });
  const [doc, setDoc] = useState(null);
  const [error, setError] = useState(null);
  const [tries, setTries] = useState(0);
  const [note, setNote] = useState(null);
  const [panel, setPanel] = useState(null); // toc | search | info | terms | related
  const [term, setTerm] = useState(null);
  const related = useMemo(() => relatedOf(cat, id), [cat, id]);
  const [hl, setHl] = useState(null);
  const { fontScale } = state.settings;
  const pos = meta.j.indexOf(at.j);
  const favId = `cbeta-${id}`;
  const fav = state.favorites.some((f) => f.id === favId);

  useEffect(() => {
    let live = true;
    setDoc(null);
    setError(null);
    // 首卷同時載入品目，讓簡介與經文一起出現，版面不會跳動
    Promise.all([loadJuan(id, at.j), at.j === meta.j[0] ? loadToc(id).catch(() => null) : null]).then(([d, toc]) => live && setDoc({ ...d, toc, j: at.j }), (e) => live && setError(e.message));
    return () => {
      live = false;
    };
  }, [id, at.j, tries]);

  useEffect(() => {
    if (!doc || doc.j !== at.j) return;
    logActivity({ read: favId });
    updateSettings({ canonLast: { w: id, j: at.j, t: meta.t } });
    patch('lastRead', { kind: 'canon', id, j: at.j, t: meta.t });
    let i = at.i;
    if (at.line) i = Math.max(0, doc.b.findLastIndex((b) => b[2] && b[2] <= at.line));
    const to = { i: i ?? 0, r: at.r || 0 };
    patch('places', (all) => ({ ...all, [key]: { ...to, j: at.j } }));
    restore(to);
    if (i == null || at.resume) return;
    setHl(i);
    const t = setTimeout(() => setHl(null), 2600);
    return () => clearTimeout(t);
  }, [doc, at]); // eslint-disable-line react-hooks/exhaustive-deps

  const { restore, last, watch } = usePlace('cb-', doc?.j === at.j ? doc.b.length : 0, (p) => {
    if (!doc) return;
    patch('lastRead', { kind: 'canon', id, j: doc.j, t: meta.t });
    patch('places', (all) => ({ ...all, [key]: { ...p, j: doc.j } }));
  });

  const laid = useRef(fontScale);
  useEffect(() => {
    if (laid.current !== fontScale && (last.current?.i || last.current?.r)) restore(last.current); // 改變字體大小後，仍停在同一段
    laid.current = fontScale;
  }, [fontScale]); // eslint-disable-line react-hooks/exhaustive-deps

  const bookmarkAt = (here) => {
    const i = picked ?? here;
    if (!doc?.b[i]) return null;
    const title = doc.b.slice(0, i + 1).findLast((b) => b[0] === 'h'); // 所屬品目
    return { id: `${key}-${doc.j}-${i}`, title: meta.t, place: `卷 ${doc.j}${title ? `　${plain(title[1]).trim()}` : ''}`, text: plain(doc.b[i][1]).trim().slice(0, 60), open: { canon: { w: id, j: doc.j, i, r: picked == null ? last.current?.r : 0 } } };
  };

  const goTo = (j, i = null) => {
    setPanel(null);
    close();
    setAt({ j, i });
  };
  const setScale = (d) => updateSettings({ fontScale: Math.min(1.4, Math.max(0.85, +(fontScale + d).toFixed(2))) });
  const turn = (
    <div className="flex items-center justify-between py-6">
      <button className="btn-ghost disabled:opacity-30" disabled={pos <= 0} onClick={() => goTo(meta.j[pos - 1])}><ChevronLeft size={16} className="icon" /> 上一卷</button>
      <span className="num text-t13 text-mute">{pos + 1} / {meta.j.length}</span>
      <button className="btn-ghost disabled:opacity-30" disabled={pos >= meta.j.length - 1} onClick={() => goTo(meta.j[pos + 1])}>下一卷 <ChevronRight size={16} className="icon" /></button>
    </div>
  );

  return (
    <div>
      <div data-bar className={`sticky top-0 z-30 -mx-1 flex items-center justify-between gap-2 pb-2 pt-[calc(env(safe-area-inset-top)+12px)] transition-opacity duration-300 ${zen ? 'pointer-events-none opacity-0' : ''}`}>
        <button onClick={onBack} className="btn-icon glass" aria-label="返回"><ChevronLeft size={22} className="icon" /></button>
        <div className="glass flex rounded-full">
          <button className="btn-icon" onClick={() => setScale(-0.1)} aria-label="縮小字體"><AArrowDown size={20} className="icon" /></button>
          <button className="btn-icon" onClick={() => setScale(0.1)} aria-label="放大字體"><AArrowUp size={20} className="icon" /></button>
          <button className="btn-icon" onClick={() => setPanel('search')} aria-label="搜尋本典籍"><Search size={19} className="icon" /></button>
          <button className="flex h-11 items-center gap-1.5 pl-1 pr-4 text-t15 font-medium" onClick={() => setPanel('toc')}><List size={18} className="icon" /> 卷 {at.j}</button>
          <BookmarkButton watch={watch} at={bookmarkAt} className="!-ml-2" />
        </div>
      </div>

      <header className="py-6">
        <div className="num text-t13 text-mute">{id}</div>
        <h1 className="mt-2 text-t23 leading-snug tracking-[0.08em]">{meta.t}</h1>
        <div className="mt-2 text-t15 text-mute">{meta.a}</div>
        {doc && at.j === meta.j[0] && <p className="mt-4 text-t15 leading-body text-mute">{introOf(cat, id, doc.toc)}</p>}
        <div className="mt-4 flex flex-wrap gap-2">
          {guide && <button className="btn-primary" onClick={() => go('scriptures', { scriptureId: guide.id })}><BookOpenText size={18} /> {guide.open ? `〈${guide.shortTitle}〉` : ''}白話與註解</button>}
          <button className="btn-ghost" aria-pressed={fav} onClick={() => notify(toggleFavorite({ id: favId, text: meta.t, source: `${meta.a}　CBETA ${id}`, open: { canon: { w: id } } }) ? '已收藏典籍' : '已取消收藏')}><Star size={18} className="icon" fill={fav ? 'currentColor' : 'none'} /> {fav ? '已收藏' : '收藏典籍'}</button>
          {related.notes.length + related.versions.length > 0 && <button className="btn-ghost" onClick={() => setPanel('related')}><Library size={18} /> 歷代註疏與譯本</button>}
        </div>
      </header>

      {error ? <Failed error={error} onRetry={() => setTries((n) => n + 1)} /> : !doc ? <Loading /> : (
        <div className={`space-y-3 ${picked != null ? 'pb-56' : ''}`} style={{ fontSize: `calc(${18 * fontScale}px * var(--fs))` }}>
          {doc.b.map((b, i) => <Block key={`${doc.j}-${i}`} block={b} labels={doc.n} index={i} onNote={setNote} hl={hl === i} w={id} onPick={stablePick} picked={picked === i && !zen} mark={state.marks[`${favId}-${doc.j}-${i}`]} />)}
        </div>
      )}
      {turn}
      <button className="mx-auto flex items-center gap-1.5 pb-8 text-t13 text-mute" onClick={() => setPanel('info')}>
        <Info size={13} className="icon" /> 經文來源：CBETA　版權與出處
      </button>

      {handle}
      {doc && picked != null && !zen && (
        <ReadPanel
          editing={editing}
          title="已選一段"
          item={{ id: `${favId}-${at.j}-${picked}`, text: plain(doc.b[picked][1]).trim(), source: `《${meta.t}》卷 ${at.j}`, open: { canon: { w: id, j: at.j, i: picked } } }}
          onHide={hide}
          onClose={close}
          extra={[{ Icon: BookA, label: '名詞', act: () => setPanel('terms') }]}
        />
      )}
      <NoteSheet note={note != null ? doc?.n[note - 1] : null} title={meta.t} onClose={() => setNote(null)} />
      <TermsSheet open={panel === 'terms'} text={doc && picked != null ? plain(doc.b[picked][1]) : ''} onClose={() => setPanel(null)} onOpen={(t) => { setPanel(null); setTerm(t); }} />
      <GlossarySheet term={term} onClose={() => setTerm(null)} />
      <RelatedSheet open={panel === 'related'} cat={cat} title={meta.t} related={related} onClose={() => setPanel(null)} onOpen={(w) => go('scriptures', { canon: { w } })} />
      <TocSheet open={panel === 'toc'} id={id} meta={meta} current={at.j} onClose={() => setPanel(null)} onGo={goTo} />
      <SearchSheet open={panel === 'search'} id={id} meta={meta} onClose={() => setPanel(null)} onGo={goTo} />
      <InfoSheet open={panel === 'info'} id={id} meta={meta} j={at.j} onClose={() => setPanel(null)} />
    </div>
  );
}

/** 校注：註標與內容同 CBETA，另附版本略符說明 */
function NoteSheet({ note, title, onClose }) {
  const text = note ? plain(note[1]) : '';
  const used = [...new Set([...text.matchAll(/【([^】]+)】/g)].map((m) => m[1]))].filter((k) => SIGLA[k]);
  return (
    <Sheet open={!!note} onClose={onClose} eyebrow={`校注 ${note?.[0] ?? ''}`} title={title}>
      <p className="font-serif text-t17 leading-sutra">{text}</p>
      {(used.length > 0 || /－/.test(text)) && (
        <dl className="mt-5 space-y-1.5 border-t hairline pt-4 text-t14 text-mute">
          {used.map((k) => <div key={k} className="flex gap-3"><dt className="shrink-0">【{k}】</dt><dd>{SIGLA[k]}</dd></div>)}
          {/[〔［]－[〕］]/.test(text) && <div className="flex gap-3"><dt className="shrink-0">〔－〕</dt><dd>該版本沒有這些字</dd></div>}
          {text.includes('＊') && <div className="flex gap-3"><dt className="shrink-0">＊</dt><dd>下文相同之處亦同</dd></div>}
        </dl>
      )}
    </Sheet>
  );
}

function TermsSheet({ open, text, onClose, onOpen }) {
  const terms = useMemo(() => (open ? termsIn(text) : []), [open, text]);
  return (
    <Sheet open={open} onClose={onClose} title="本段名詞">
      {terms.length ? <div className="flex flex-wrap gap-2">{terms.map((t) => <button key={t} className="btn-ghost" onClick={() => onOpen(t)}>{t}</button>)}</div> : <p className="py-4 text-mute">本段沒有辭典收錄的名詞。</p>}
    </Sheet>
  );
}

function RelatedSheet({ open, cat, title, related, onClose, onOpen }) {
  return (
    <Sheet open={open} onClose={onClose} tall eyebrow="歷代註疏與譯本" title={title}>
      {[['其他譯本', related.versions], ['歷代註疏', related.notes]].map(([name, list]) => list.length > 0 && (
        <section key={name} className="mb-6">
          <h3 className="text-t17">{name}　<span className="num text-t14 font-normal text-mute">{list.length} 部</span></h3>
          <ul className="divide-y divide-line/10">{list.map((w) => <li key={w}><WorkRow id={w} meta={cat.works[w]} onOpen={() => onOpen(w)} /></li>)}</ul>
        </section>
      ))}
    </Sheet>
  );
}

function TocSheet({ open, id, meta, current, onClose, onGo }) {
  const [toc, setToc] = useState(null);
  useEffect(() => {
    if (open && !toc) loadToc(id).then(setToc, () => setToc([]));
  }, [open, id, toc]);
  return (
    <Sheet open={open} onClose={onClose} tall eyebrow="目次" title={meta.t}>
      <div className="flex flex-wrap gap-1.5">
        {meta.j.map((j) => (
          <button key={j} onClick={() => onGo(j)} className={`chip num ${j === current ? 'chip-on' : 'text-mute'}`}>{j}</button>
        ))}
      </div>
      {!toc ? <Loading /> : (
        <ul>
          {toc.map(([lv, t, j, i], k) => (
            <li key={k}>
              <button onClick={() => onGo(j, i)} className="flex w-full items-baseline justify-between gap-3 py-2 text-left text-t15" style={{ paddingLeft: `${Math.min(lv - 1, 5) * 14}px` }}>
                <span className="">{plain(t)}</span>
                <span className="num shrink-0 text-t13 text-mute">卷 {j}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Sheet>
  );
}

function SearchSheet({ open, id, meta, onClose, onGo }) {
  const [q, setQ] = useState('');
  const [res, setRes] = useState(null);
  const [progress, setProgress] = useState(null);
  const [error, setError] = useState(null);
  const ctl = useRef();
  useEffect(() => () => ctl.current?.abort(), []);
  const run = async (e) => {
    e.preventDefault();
    const s = q.trim();
    if (!s) return;
    ctl.current?.abort();
    const c = (ctl.current = new AbortController());
    setRes(null);
    setError(null);
    setProgress(0);
    try {
      const r = await searchWork(id, meta.j, s, { signal: c.signal, onProgress: (p) => !c.signal.aborted && setProgress(p) });
      if (!c.signal.aborted) setRes(r);
    } catch (err) {
      if (!c.signal.aborted) setError(err.message);
    }
    if (!c.signal.aborted) setProgress(null);
  };
  return (
    <Sheet open={open} onClose={onClose} tall eyebrow="搜尋本典籍" title={meta.t}>
      <form onSubmit={run} className="flex gap-2">
        <input className="field" value={q} onChange={(e) => setQ(e.target.value)} placeholder="輸入經文字句" enterKeyHint="search" />
        <button className="btn-primary shrink-0">搜尋</button>
      </form>
      {progress != null && <Loading text={`搜尋中 ${Math.round(progress * 100)}%`} />}
      {error && <p className="py-6 text-t15 text-mute">{error}</p>}
      {res && (
        <>
          <p className="num mt-4 text-t13 text-mute">共 {res.total} 處{res.total > res.hits.length && `，顯示前 ${res.hits.length} 處`}</p>
          <ul className="divide-y divide-line/10">
            {res.hits.map((h, k) => (
              <li key={k}>
                <button className="w-full py-3 text-left text-t15 leading-body" onClick={() => onGo(h.j, h.i)}>
                  {h.before}<mark className="bg-gold/30 text-inherit">{h.match}</mark>{h.after}
                  <span className="num ml-2 font-sans text-t13 text-mute">卷 {h.j}</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </Sheet>
  );
}

function InfoSheet({ open, id, meta, j, onClose }) {
  const [credit, setCredit] = useState('');
  useEffect(() => {
    if (!open) return;
    loadHeader(id).then((h) => {
      const x = new DOMParser().parseFromString(h[0].replace(/ (xml|cb):/g, ' '), 'text/xml');
      setCredit([...x.querySelectorAll('projectDesc p')].find((p) => p.getAttribute('lang') === 'zh-Hant')?.textContent || '');
    }, () => {});
  }, [open, id]);
  return (
    <Sheet open={open} onClose={onClose} eyebrow="版權與出處" title={meta.t}>
      <div className="space-y-3 text-t15 leading-body">
        <p>經文取自財團法人佛教電子佛典基金會（CBETA），編號 {id}。經文文字未作更動；正文採 CBETA 校訂用字，原書用字見校注。</p>
        {credit && <p className="text-mute">資料提供：{credit}</p>}
        <p className="text-mute">依創用 CC「姓名標示－非商業性－相同方式分享 4.0」授權，僅限非營利使用。</p>
        <div className="flex flex-wrap gap-2 pt-1">
          <a className="btn-ghost" href={onlineUrl(id, j)} target="_blank" rel="noreferrer">在 CBETA 線上閱讀 <ExternalLink size={14} className="icon" /></a>
          <a className="btn-ghost" href="https://www.cbeta.org/copyright" target="_blank" rel="noreferrer">版權宣告 <ExternalLink size={14} className="icon" /></a>
        </div>
      </div>
    </Sheet>
  );
}

/* ───────── 目錄 ───────── */
function WorkRow({ id, meta, label, onOpen }) {
  const body = (
    <>
      <div className="min-w-0 flex-1">
        <div className="text-t16 leading-snug">{label || meta.t}</div>
        <div className="mt-1 text-t13 text-mute"><span className="num">{id}</span> · {meta.j.length} 卷{meta.a && ` · ${meta.a}`}</div>
        {meta.x && <div className="mt-1 text-t13 text-dai">著作權保留，前往 CBETA 閱讀</div>}
      </div>
      {meta.x ? <ExternalLink size={16} className="icon shrink-0 text-mute" /> : <ChevronRight size={18} className="icon shrink-0 text-mute" />}
    </>
  );
  const cls = 'flex w-full items-center gap-3 py-3.5 text-left';
  return meta.x ? <a className={cls} href={onlineUrl(id)} target="_blank" rel="noreferrer">{body}</a> : <button className={cls} onClick={onOpen}>{body}</button>;
}

export default function Canon({ onExit, start }) {
  const { state } = useApp();
  const [cat, setCat] = useState(null);
  const [error, setError] = useState(null);
  const [tries, setTries] = useState(0);
  const [path, setPath] = useState([]); // 由部類到目前節點的索引
  const [q, setQ] = useState('');
  const [reading, setReading] = useState(start || null);
  const scroll = useRef(0);

  useEffect(() => {
    setError(null);
    loadCatalog().then(setCat, (e) => setError(e.message));
  }, [tries]);

  const counts = useMemo(() => cat?.tree.map((n) => countWorks(n).size), [cat]);
  const results = useMemo(() => (cat && q.trim() ? searchCatalog(cat.works, q) : null), [cat, q]);

  const open = (r) => {
    scroll.current = window.scrollY;
    setReading(r);
  };
  if (cat && reading && cat.works[reading.w] && !cat.works[reading.w].x)
    return (
      <CanonReader
        key={`${reading.w}-${reading.j}-${reading.i}-${reading.line}`}
        id={reading.w}
        cat={cat}
        start={reading}
        onBack={() => {
          if (start) return onExit();
          setReading(null);
          requestAnimationFrame(() => window.scrollTo({ top: scroll.current }));
        }}
      />
    );

  const chain = [];
  let nodes = cat?.tree || [];
  for (const i of path) {
    chain.push(nodes[i]);
    nodes = nodes[i].c || [];
  }
  const here = chain[chain.length - 1];
  const nameOf = (n) => splitLabel(n.n);
  const enter = (p) => {
    setPath(p);
    top();
  };
  const openLeaf = (n) => {
    const j = n.j ?? (n.l ? +(n.n?.match(/\(卷(\d+)/)?.[1] || 0) || undefined : undefined);
    open({ w: n.w, j, line: n.l });
  };
  const last = state.settings.canonLast;
  const title = here ? nameOf(here).label.replace(/^\d+ /, '') : '大藏經';

  return (
    <div className="space-y-4 pb-6">
      <PageHeader
        title={title}
        subtitle={here ? nameOf(here).codes : cat && `${Object.keys(cat.works).length.toLocaleString()} 部典籍，依部類瀏覽`}
        onBack={() => (path.length ? enter(path.slice(0, -1)) : onExit())}
      />
      {error ? <Failed error={error} onRetry={() => setTries((n) => n + 1)} /> : !cat ? <Loading /> : (
        <>
          {!path.length && (
            <div className="relative">
              <Search size={16} className="icon absolute left-4 top-1/2 -translate-y-1/2 text-mute" />
              <input className="field !pl-11 !pr-11" value={q} onChange={(e) => setQ(e.target.value)} placeholder="搜尋經名、譯者或編號" />
              {q && <button className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-mute" onClick={() => setQ('')} aria-label="清除"><X size={16} className="icon" /></button>}
            </div>
          )}
          {path.length > 1 && (
            <nav className="flex flex-wrap items-center gap-1 text-t13 text-mute">
              <button onClick={() => enter([])}>大藏經</button>
              {chain.slice(0, -1).map((n, i) => (
                <span key={i} className="flex items-center gap-1"><ChevronRight size={12} className="icon" /><button className="text-left" onClick={() => enter(path.slice(0, i + 1))}>{nameOf(n).label}</button></span>
              ))}
            </nav>
          )}
          {results ? (
            <section className="card !py-2">
              {results.length ? (
                <ul className="divide-y divide-line/10">
                  {results.map((id) => <li key={id}><WorkRow id={id} meta={cat.works[id]} onOpen={() => open({ w: id })} /></li>)}
                </ul>
              ) : <p className="py-8 text-center text-t15 text-mute">找不到相符的典籍，請以繁體字搜尋。</p>}
            </section>
          ) : (
            <>
              {!path.length && last && cat.works[last.w] && (
                <button className="card flex w-full items-center justify-between !p-4 text-left" onClick={() => open({ w: last.w })}>
                  <span className="min-w-0"><span className="eyebrow block">繼續閱讀</span><span className="mt-1 block truncate ">{last.t} · 卷 {last.j}</span></span>
                  <ChevronRight size={18} className="icon shrink-0 text-accent" />
                </button>
              )}
              <section className="card !py-2">
                <ul className="divide-y divide-line/10">
                  {nodes.map((n, i) => {
                    if (n.w) return <li key={i}><WorkRow id={n.w} meta={cat.works[n.w]} label={n.n} onOpen={() => openLeaf(n)} /></li>;
                    const { label, codes } = nameOf(n);
                    return (
                      <li key={i}>
                        <button className="flex w-full items-center gap-3 py-3.5 text-left" onClick={() => enter([...path, i])}>
                          <span className="min-w-0 flex-1">
                            <span className="block text-t16 leading-snug">{label.replace(/^\d+ /, '')}</span>
                            {codes && path.length > 0 && <span className="num mt-1 block truncate text-t13 text-mute">{codes}</span>}
                          </span>
                          <span className="num shrink-0 text-t13 text-mute">{path.length ? countWorks(n).size : counts[i]} 部</span>
                          <ChevronRight size={18} className="icon shrink-0 text-mute" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            </>
          )}
          <p className="text-center text-t13 leading-body text-mute">經文來源：<a className="underline" href="https://www.cbeta.org/copyright" target="_blank" rel="noreferrer">CBETA</a>（{cat.version} 版），CC BY-NC-SA 4.0，僅限非營利使用</p>
        </>
      )}
    </div>
  );
}
