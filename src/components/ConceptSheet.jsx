import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Lightbulb, ShieldAlert } from 'lucide-react';
import Sheet from './Sheet';
import { useApp } from '../store/AppStore';
import articles from '../data/articles.json';
import library from '../data/library.json';
import { loadConcepts, loadEntryText, lookup, nodes, verseTarget } from '../lib/concepts';

const libById = Object.fromEntries(library.map((l) => [l.id, l]));

export function EmpowermentBadge() {
  return <span className="chip shrink-0 !border-[#B07A3B]/40 !px-2 !py-0 text-t12 text-[#B07A3B]">需傳承</span>;
}

export function PracticeNote({ text }) {
  return (
    <div className="flex gap-2.5 rounded-2xl border border-[#B07A3B]/30 bg-[#B07A3B]/[0.07] p-4 text-t15 leading-body">
      <ShieldAlert size={18} className="icon mt-0.5 shrink-0 text-[#B07A3B]" />
      <p>{text}</p>
    </div>
  );
}

/* 一部辭典對此名目的解釋，原文照錄 */
function Classical({ dict, refs, go }) {
  const [text, setText] = useState(null);
  const [failed, setFailed] = useState(null);
  const [all, setAll] = useState(false);
  const [book, j, from, , group, src] = refs;
  const b = dict.books[book];
  useEffect(() => {
    let live = true;
    loadEntryText(dict, refs).then((t) => live && setText(t), (e) => live && setFailed(e.message));
    return () => {
      live = false;
    };
  }, [dict, refs]);
  const long = text && text.join('').length > 420;
  return (
    <div>
      {failed ? <p className="text-t15 text-mute">{failed}</p> : !text ? <p className="animate-shimmer py-4 text-t15 text-mute">載入中…</p> : (
        <div className={`sutra space-y-2 border-l-2 border-gold/60 pl-3 text-t17 ${long && !all ? 'line-clamp-[10]' : ''}`}>
          {text.map((p, i) => <p key={i}>{p}</p>)}
        </div>
      )}
      {long && !all && <button className="min-h-[44px] pl-3 text-t15 font-medium text-dai" onClick={() => setAll(true)}>展開全文</button>}
      <button className="flex min-h-[44px] items-center gap-1 text-left text-t14 text-dai" onClick={() => go('scriptures', { canon: { w: b.w, j, i: from } })}>
        <span>{b.a.replace(/\u3000/g, '，')}《{b.t}》{group >= 0 && b.w === 'T2131' && `・${b.g[group]}`}{src && `（${src}）`}</span>
        <ChevronRight size={16} className="shrink-0" />
      </button>
    </div>
  );
}

function Names({ title, names, onOpen }) {
  if (!names.length) return null;
  return (
    <section>
      <h3 className="mb-2 text-t17">{title}</h3>
      <div className="flex flex-wrap gap-2">
        {names.map((n) => <button key={n} className="chip min-h-[40px] !px-4 text-t15" onClick={() => onOpen(n)}>{n}</button>)}
      </div>
    </section>
  );
}

/** 概念詳情。title 為名目；可在卡片內跳到相關名目，並返回上一個 */
export default function ConceptSheet({ title, onClose, onArticle, onSource }) {
  const { go } = useApp();
  const [trail, setTrail] = useState([]);
  const [dict, setDict] = useState(null);
  const [offline, setOffline] = useState(null);
  const top = useRef();
  const now = trail[trail.length - 1] || title;

  useEffect(() => setTrail([]), [title]);
  useEffect(() => {
    if (!title || dict) return;
    setOffline(null);
    loadConcepts().then(setDict, (e) => setOffline(e.message));
  }, [title, dict]);
  useEffect(() => {
    top.current?.scrollIntoView({ block: 'start' });
  }, [now]);

  const it = useMemo(() => (now ? lookup(now, dict) : null), [now, dict]);
  const node = it?.node;
  // 核心概念若與辭典名目用字不同（如四聖諦、四諦），取最相應的一條
  const entry = it?.entry || (dict && node?.aka.map((a) => dict.byTitle.get(a)).find(Boolean));
  const related = useMemo(() => {
    if (!it || !dict) return { more: [], inner: [], parents: [] };
    const known = (n) => n !== now && n !== entry?.title && lookup(n, dict);
    const inner = (entry?.inner || []).filter(known);
    return {
      more: [...nodes.filter((n) => n.aka.includes(now)).map((n) => n.title), ...(node?.aka || [])].filter((n, i, a) => known(n) && a.indexOf(n) === i),
      inner,
      parents: dict.entries.filter((e) => e.title !== now && !inner.includes(e.title) && e.inner.includes(now)).slice(0, 12).map((e) => e.title),
    };
  }, [it, dict]); // eslint-disable-line react-hooks/exhaustive-deps
  const reads = node?.articleTags ? articles.filter((a) => a.tags.some((t) => node.articleTags.includes(t))).slice(0, 3) : [];
  const open = (n) => setTrail((t) => [...t, n]);
  const leave = (tab, payload) => {
    onClose();
    go(tab, payload);
  };

  return (
    <Sheet open={!!title} onClose={onClose} tall eyebrow={node ? node.theme : it?.gloss ? it.gloss.pinyin : '古德辭典'} title={now}>
      <div ref={top} className="scroll-mt-4 space-y-7">
        {trail.length > 0 && (
          <button className="-mb-3 -ml-1 flex min-h-[44px] items-center gap-1 text-t15 text-dai" onClick={() => setTrail((t) => t.slice(0, -1))}>
            <ChevronLeft size={18} className="icon" /> 返回「{trail[trail.length - 2] || title}」
          </button>
        )}
        {(node || it?.gloss) && (
          <section>
            <p className="text-t16 leading-body">{node ? node.summary : it.gloss.explanation}</p>
            {node?.note && <div className="mt-4"><PracticeNote text={node.note} /></div>}
          </section>
        )}
        {node?.dailyUse && (
          <section className="fill rounded-2xl p-4">
            <h3 className="mb-1 flex items-center gap-1.5 text-t15"><Lightbulb size={17} className="icon" /> 生活中的應用</h3>
            <p className="text-t15 leading-body">{node.dailyUse}</p>
          </section>
        )}
        {node?.verse && (
          <section>
            <h3 className="text-t17">經文出處</h3>
            <blockquote className="sutra mt-2 border-l-2 border-gold/60 pl-3 text-t18">{node.verse.q}</blockquote>
            <button className="mt-1 flex min-h-[44px] items-center gap-1 text-left text-t14 text-dai" onClick={async () => leave('scriptures', await verseTarget(node.verse))}>
              《{node.verse.t}》卷 {node.verse.j} <ChevronRight size={16} className="shrink-0" />
            </button>
          </section>
        )}
        {entry && (
          <section>
            <h3 className="mb-2 text-t17">古德解釋{entry.title !== now && `「${entry.title}」`}</h3>
            <div className="space-y-4">
              {entry.refs.map((r) => <Classical key={`${entry.title}-${r.slice(0, 3)}`} dict={dict} refs={r} go={leave} />)}
            </div>
          </section>
        )}
        {!dict && (offline ? <p className="text-t15 text-mute">古德解釋暫時未能載入：{offline}</p> : <p className="animate-shimmer text-t15 text-mute">載入古德解釋…</p>)}
        <Names title="當中包括" names={related.inner} onOpen={open} />
        <Names title="延伸概念" names={related.more} onOpen={open} />
        <Names title="亦見於" names={related.parents} onOpen={open} />
        {reads.length > 0 && (
          <section>
            <h3 className="mb-1 text-t17">相關短文</h3>
            <ul className="divide-y divide-line/10">
              {reads.map((a) => (
                <li key={a.id}><button onClick={() => onArticle(a)} className="row text-t15"><span className="flex-1">{a.title}</span><ChevronRight size={16} className="icon shrink-0 text-mute" /></button></li>
              ))}
            </ul>
          </section>
        )}
        {node?.sources?.some((s) => libById[s]) && (
          <section>
            <h3 className="mb-1 text-t17">延伸資料</h3>
            <ul className="divide-y divide-line/10">
              {node.sources.filter((s) => libById[s]).map((s) => (
                <li key={s}><button className="row text-t15" onClick={() => onSource(s)}><span className="flex-1">{libById[s].title}</span>{libById[s].requiresEmpowerment && <EmpowermentBadge />}<ChevronRight size={16} className="icon shrink-0 text-mute" /></button></li>
              ))}
            </ul>
          </section>
        )}
        <p className="text-t13 leading-body text-mute">
          {(node || it?.gloss) && '白話解釋與生活應用由 AI 協助撰寫，供初讀參考。'}{(entry || node?.verse) && '經文與古德解釋引自 CBETA 大藏經。'}
        </p>
      </div>
    </Sheet>
  );
}
