import { useMemo, useState } from 'react';
import { ChevronRight, Trash2 } from 'lucide-react';
import { useApp } from '../store/AppStore';
import PageHeader from '../components/PageHeader';
import Segmented from '../components/Segmented';
import { ArticleSheet } from './Knowledge';
import articles from '../data/articles.json';
import kit from '../data/emergencyKit.json';
import { TAG_TO_ARTICLE } from '../store/schema';
import { activeDays, longest, streak } from '../lib/progress';
import { dayKey } from '../lib/date';
import { zhDate } from '../lib/calendar';

const Stat = ({ n, label }) => <div><div className="num text-t30 font-bold leading-tight">{n}</div><div className="text-t14 text-mute">{label}</div></div>;
const Link = ({ title, sub, onClick }) => (
  <button className="row" onClick={onClick}>
    <span className="flex-1 text-t17 font-medium">{title}</span>
    {sub && <span className="num text-t15 text-mute">{sub}</span>}
    <ChevronRight size={18} className="shrink-0 text-mute" />
  </button>
);
const Empty = ({ children }) => <p className="py-8 text-center text-t16 text-mute">{children}</p>;

function timeline(state) {
  const out = [];
  const day = (t) => dayKey(new Date(t));
  Object.entries(state.marks).forEach(([id, m]) => {
    out.push({ id, type: m.note ? '筆記' : '標示', k: day(m.at), at: m.at, src: m.source, text: m.note || m.text, open: ['scriptures', m.open] });
  });
  Object.entries(state.entries).forEach(([k, e]) => {
    const text = [e.insight, ...(e.answers || []).map((a) => a.answer), ...(e.gratitude || []), e.merits?.note, ...(e.reflections || []).map((r) => r.event)].find((x) => x?.trim());
    if (text) out.push({ id: k, type: '日記', k, at: Date.parse(e.updatedAt || k), src: '日記', text, open: ['journal', { date: k }] });
  });
  state.favorites.forEach((f) => out.push({ id: `f${f.id}`, type: '收藏', k: day(f.savedAt), at: Date.parse(f.savedAt), src: f.source, text: f.text, open: f.open && ['scriptures', f.open] }));
  return out.sort((a, b) => b.at - a.at);
}

function Records() {
  const { state, go } = useApp();
  const [type, setType] = useState('全部');
  const [article, setArticle] = useState(null);
  const today = dayKey();
  const days = useMemo(() => activeDays(state), [state]);
  const log = useMemo(() => timeline(state), [state]);
  const list = log.filter((x) => type === '全部' || x.type === type).slice(0, 50);
  // 本月較常出現的情緒與習氣
  const top = useMemo(() => {
    const c = {};
    const add = (t) => t && (c[t] = (c[t] || 0) + 1);
    const month = today.slice(0, 7);
    Object.entries(state.entries).forEach(([k, e]) => k.startsWith(month) && e.reflections?.forEach((r) => add(r.tag)));
    Object.entries(state.activity).forEach(([k, a]) => k.startsWith(month) && a.sos?.forEach((s) => add(kit.find((x) => x.id === s)?.emotion)));
    return Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 3);
  }, [state.entries, state.activity, today]);
  const tag = top[0] && (TAG_TO_ARTICLE[top[0][0]] || kit.find((k) => k.emotion === top[0][0])?.articleTag);
  const rec = tag && articles.find((a) => a.tags.includes(tag));
  return (
    <>
      <section className="card grid grid-cols-3 text-center">
        <Stat n={streak(state)} label="連續修持日" />
        <Stat n={longest(days)} label="最長連續日" />
        <Stat n={days.filter((k) => k.startsWith(today.slice(0, 4))).length} label="今年修持日" />
      </section>
      {top.length > 0 && (
        <section className="card">
          <h2 className="text-t19">本月的心</h2>
          <p className="mt-1 text-t16">{top.map(([t, n]) => `${t} ${n} 次`).join('、')}</p>
          {rec && <button className="btn-ghost mt-3 !justify-start text-left" onClick={() => setArticle(rec)}>讀一篇：{rec.title}</button>}
        </section>
      )}
      <Segmented value={type} onChange={setType} options={['全部', '日記', '筆記', '標示', '收藏'].map((t) => ({ value: t, label: t }))} />
      <section className="card !py-1.5">
        {list.length ? (
          <ul className="divide-y divide-line/10">
            {list.map((x) => (
              <li key={x.type + x.id}>
                <button className="w-full py-4 text-left" disabled={!x.open} onClick={() => go(...x.open)}>
                  <div className="flex justify-between gap-3 text-t14 text-mute"><span className="truncate">{x.type === '日記' ? '日記' : `${x.type}，${x.src}`}</span><span className="shrink-0">{x.k === today ? '今日' : zhDate(x.k)}</span></div>
                  <p className="mt-1 line-clamp-3 text-t17">{x.text}</p>
                </button>
              </li>
            ))}
          </ul>
        ) : <Empty>尚未有記錄</Empty>}
      </section>
      <ArticleSheet article={article} onClose={() => setArticle(null)} />
    </>
  );
}

function Saved() {
  const { state, toggleFavorite, go } = useApp();
  return (
    <>
      <section className="card !py-1.5">
        {state.favorites.length ? (
          <ul className="divide-y divide-line/10">
            {state.favorites.map((f) => (
              <li key={f.id} className="flex items-start gap-2 py-4">
                <button className="min-w-0 flex-1 text-left" disabled={!f.open} onClick={() => go('scriptures', f.open)}>
                  <p className="sutra line-clamp-4 text-t18">{f.text}</p>
                  <p className="mt-1 text-t14 text-mute">{f.source}</p>
                </button>
                <button onClick={() => toggleFavorite(f)} className="btn-icon text-mute" aria-label="移除收藏"><Trash2 size={18} /></button>
              </li>
            ))}
          </ul>
        ) : <Empty>尚未有收藏</Empty>}
      </section>
      <section className="card !py-1.5"><Link title="我的典藏" sub="匯入的文字檔" onClick={() => go('knowledge', { tab: 'library' })} /></section>
    </>
  );
}

const LOOKS = [['light', '暖金'], ['dark', '夜金'], ['system', '跟隨系統']];
const SIZES = [[0.82, '小'], [0.88, '標準'], [0.97, '大'], [1.1, '特大']];

/** 外觀與字體大小，即時生效 */
function Look() {
  const { state, updateSettings } = useApp();
  const { theme, textSize } = state.settings;
  const pick = (on) => `btn !px-2 ${on ? 'bg-ink text-bg' : 'bead'}`;
  return (
    <section className="card">
      <h2 className="text-t17">字體大小</h2>
      <div className="mt-3 grid grid-cols-4 gap-2">
        {SIZES.map(([v, name]) => <button key={v} aria-pressed={textSize === v} onClick={() => updateSettings({ textSize: v })} className={pick(textSize === v)}>{name}</button>)}
      </div>
      <p className="sutra mt-3 text-t20">觀自在菩薩，照見五蘊皆空。</p>
      <h2 className="mt-5 text-t17">外觀</h2>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {LOOKS.map(([v, name]) => <button key={v} aria-pressed={theme === v} onClick={() => updateSettings({ theme: v })} className={pick(theme === v)}>{name}</button>)}
      </div>
    </section>
  );
}

function Personal() {
  const { state, updateSettings, go } = useApp();
  const on = Object.values(state.reminders).filter((r) => r.on).length;
  return (
    <>
      <section className="card">
        <label htmlFor="name" className="text-t15 font-semibold">稱呼</label>
        <input id="name" className="field mt-2" maxLength={20} value={state.settings.name} onChange={(e) => updateSettings({ name: e.target.value })} placeholder="你希望如何被稱呼" />
      </section>
      <Look />
      <section className="card divide-y divide-line/10 !py-1.5">
        <Link title="禮佛提醒" sub={on ? `已開啟 ${on} 項` : '未開啟'} onClick={() => go('remind')} />
        <Link title="布施護持" sub="籌備中" onClick={() => go('give')} />
        <Link title="設定與備份" onClick={() => go('settings')} />
      </section>
    </>
  );
}

export default function Mine() {
  const { state } = useApp();
  const [tab, setTab] = useState('log');
  return (
    <div className="space-y-4">
      <PageHeader title={state.settings.name || '我的'} />
      <Segmented value={tab} onChange={setTab} options={[{ value: 'log', label: '記錄' }, { value: 'saved', label: '收藏' }, { value: 'me', label: '個人' }]} />
      {tab === 'log' ? <Records /> : tab === 'saved' ? <Saved /> : <Personal />}
    </div>
  );
}
