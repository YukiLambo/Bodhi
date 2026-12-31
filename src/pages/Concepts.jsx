import { useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import glossary from '../data/glossary.json';
import { countAll, loadConcepts, numberOf, themes } from '../lib/concepts';

const STEP = 60;
const FIRST = 4;
const byPinyin = [...glossary].sort((a, b) => a.pinyin.localeCompare(b.pinyin));
const kept = { view: 'themes', group: {} }; // 離開閱讀經文再回來時，停在原處

function Rows({ items, onOpen }) {
  const [n, setN] = useState(STEP);
  return (
    <section className="card !py-2">
      <ul className="divide-y divide-line/10">
        {items.slice(0, n).map((x) => (
          <li key={x.title}>
            <button onClick={() => onOpen(x.title)} className="row">
              <span className="min-w-0 flex-1"><span className="block text-t17 font-semibold">{x.title}</span><span className="line-clamp-2 text-t15 text-mute">{x.sub}</span></span>
              <ChevronRight size={18} className="icon shrink-0 text-mute" />
            </button>
          </li>
        ))}
      </ul>
      {items.length > n && <button className="btn-ghost my-3 w-full" onClick={() => setN(n + STEP * 2)}>顯示更多（尚有 {items.length - n} 個）</button>}
    </section>
  );
}

function Chips({ options, value, onChange, label }) {
  return (
    <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 scrollbar-none" role="group" aria-label={label}>
      {options.map(([v, count]) => (
        <button key={v} aria-pressed={v === value} onClick={() => onChange(v)} className={`chip min-h-[40px] shrink-0 !px-4 ${v === value ? 'chip-on' : 'text-mute'}`}>
          {v} <span className="num text-t12 opacity-70">{count}</span>
        </button>
      ))}
    </div>
  );
}

function Theme({ theme, onOpen }) {
  const [all, setAll] = useState(false);
  const rest = theme.nodes.length - FIRST;
  return (
    <section className="card">
      <h2 className="text-t19">{theme.name}</h2>
      <p className="text-t15 text-mute">{theme.desc}</p>
      <ul className="mt-1 divide-y divide-line/10">
        {(all ? theme.nodes : theme.nodes.slice(0, FIRST)).map((n) => (
          <li key={n.id}>
            <button onClick={() => onOpen(n.title)} className="row">
              <span className="min-w-0 flex-1"><span className="block text-t17 font-semibold">{n.title}</span><span className="line-clamp-2 text-t15 text-mute">{n.summary}</span></span>
              <ChevronRight size={18} className="icon shrink-0 text-mute" />
            </button>
          </li>
        ))}
      </ul>
      {!all && rest > 0 && <button className="mt-1 flex min-h-[44px] w-full items-center justify-center gap-1 text-t15 font-medium text-dai" onClick={() => setAll(true)}>其餘 {rest} 個 <ChevronDown size={16} className="icon" /></button>}
    </section>
  );
}

/** 全部概念：核心概念、法數、名義、常用名詞 */
export default function Concepts({ onOpen }) {
  const [view, setView] = useState(kept.view);
  const [group, setGroup] = useState(kept.group);
  const [dict, setDict] = useState(null);
  const [error, setError] = useState(null);
  const [tries, setTries] = useState(0);
  useEffect(() => {
    kept.view = view;
    kept.group = group;
  }, [view, group]);
  useEffect(() => {
    setError(null);
    loadConcepts().then(setDict, (e) => setError(e.message));
  }, [tries]);

  // 法數依數目、名義依篇目分組，次序照原書
  const groups = useMemo(() => {
    if (!dict) return null;
    const numbers = new Map(dict.books[0].g.map((g) => [g, []]));
    const names = new Map(dict.books.find((b) => b.w === 'T2131').g.map((g) => [g, []]));
    const others = [];
    for (const e of dict.entries) {
      const x = { title: e.title, sub: e.brief };
      const seen = new Set();
      for (const [b, , , , g] of e.refs) {
        const { w, g: titles } = dict.books[b];
        const key = w === 'B0117' ? titles[g] : w === 'T2131' ? titles[g] : numberOf(e.title);
        const map = w === 'T2131' ? names : numbers;
        if (seen.has(`${w === 'T2131'}${key}`)) continue;
        seen.add(`${w === 'T2131'}${key}`);
        if (map.has(key)) map.get(key).push(x);
        else others.push(x);
      }
    }
    if (others.length) numbers.set('其他', [...new Set(others)]);
    return { numbers, names };
  }, [dict]);

  const map = groups?.[view];
  const current = map && (map.has(group[view]) ? group[view] : map.keys().next().value);
  const VIEWS = [['themes', '核心概念'], ['numbers', '法數'], ['names', '名義'], ['terms', '常用名詞']];
  const ABOUT = {
    numbers: '以數目歸類的教法，如三學、四諦、五蘊，出自《三藏法數》《法界次第初門》《法門名義集》。',
    names: '梵語譯名與專門名詞，如人名、地名、經名，出自宋代法雲《翻譯名義集》。',
    terms: `讀經常見的 ${glossary.length} 個名詞，附白話解釋，依拼音排序。`,
  };

  return (
    <div className="space-y-4">
      <p className="text-t15 text-mute">{dict ? `共 ${countAll(dict).toLocaleString()} 個概念，白話與古德解釋合於一處。` : '白話與古德解釋合於一處。'}</p>
      <div className="fill flex rounded-full p-1" role="tablist" aria-label="概念分類">
        {VIEWS.map(([v, label]) => (
          <button key={v} role="tab" aria-selected={view === v} onClick={() => setView(v)} className={`min-h-[40px] flex-1 whitespace-nowrap rounded-full text-t14 font-medium ${view === v ? 'bg-ink text-bg' : 'text-mute'}`}>{label}</button>
        ))}
      </div>
      {ABOUT[view] && <p className="text-t14 text-mute">{ABOUT[view]}</p>}
      {view === 'themes' && themes.map((t) => <Theme key={t.id} theme={t} onOpen={onOpen} />)}
      {view === 'terms' && <Rows items={byPinyin.map((g) => ({ title: g.term, sub: g.explanation }))} onOpen={onOpen} />}
      {(view === 'numbers' || view === 'names') && (
        error ? (
          <div className="card text-center"><p className="text-t15 text-mute">{error}</p><button className="btn-ghost mt-3" onClick={() => setTries((n) => n + 1)}>重試</button></div>
        ) : !map ? <p className="animate-shimmer py-16 text-center text-t15 text-mute">載入中…</p> : (
          <>
            <Chips label={view === 'numbers' ? '數目' : '篇目'} options={[...map].map(([k, v]) => [k, v.length])} value={current} onChange={(g) => setGroup((o) => ({ ...o, [view]: g }))} />
            <Rows key={`${view}${current}`} items={map.get(current)} onOpen={onOpen} />
          </>
        )
      )}
    </div>
  );
}
