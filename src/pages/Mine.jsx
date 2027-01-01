import { useEffect, useMemo, useRef, useState } from 'react';
import { Bell, Bookmark, Camera, ChevronRight, Heart, Highlighter, Landmark, NotebookPen, PenLine, Send, Settings as Gear, Share, SquareCheckBig, Trash2, Zap } from 'lucide-react';
import { useApp } from '../store/AppStore';
import Avatar from '../components/Avatar';
import Badge from '../components/Badge';
import Sheet from '../components/Sheet';
import ArticleSheet from '../components/ArticleSheet';
import articles from '../data/articles.json';
import kit from '../data/emergencyKit.json';
import { TAG_TO_ARTICLE } from '../store/schema';
import { activeDays, longest, streak } from '../lib/progress';
import { dayKey } from '../lib/date';
import { zhDate } from '../lib/calendar';
import { badges, GROUPS } from '../lib/badges';
import { shareText } from '../lib/share';
import { squarePhoto } from '../lib/photo';
import PLANS from '../data/plans';

const Stat = ({ label, n, icon, foot }) => (
  <section className="card flex min-h-[148px] flex-col">
    <h2 className="text-t15 !font-medium leading-snug">{label}</h2>
    <div className="num mt-auto flex items-center gap-2 text-t34 font-bold leading-none">{n}{icon}</div>
    <p className="mt-3 min-h-[1.65em] text-t14">{foot}</p>
  </section>
);
const Link = ({ title, sub, onClick }) => (
  <button className="row" onClick={onClick}>
    <span className="flex-1 text-t17 font-medium">{title}</span>
    {sub && <span className="num text-t15 text-mute">{sub}</span>}
    <ChevronRight size={18} className="shrink-0 text-mute" />
  </button>
);
const Medals = ({ list }) => (
  <ul className="mt-3 grid grid-cols-3 gap-x-3 gap-y-5 text-center">
    {list.map((b) => (
      <li key={b.id}>
        <Badge {...b} className="mx-auto w-[88px]" />
        <p className="mt-1.5 text-t15 font-semibold">{b.t}</p>
        <p className="text-t12 leading-snug text-mute">{b.s}</p>
      </li>
    ))}
  </ul>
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
    if (text) out.push({ id: k, type: '日記', k, at: Date.parse(e.updatedAt || k), src: '日記', text, open: ['home', { date: k }] });
  });
  PLANS.forEach((p) => {
    const rec = state.plans[p.id];
    const last = Object.keys(rec?.done || {}).filter((k) => rec.done[k]).sort().pop();
    if (rec) out.push({ id: p.id, type: '計劃', k: last || rec.start, at: Date.parse(last || rec.start), src: last ? '最近修持' : '已開始', text: p.t, open: ['plans', { id: p.id }] });
  });
  state.favorites.forEach((f) => out.push({ id: `f${f.id}`, type: '收藏', k: day(f.savedAt), at: Date.parse(f.savedAt), src: f.source, text: f.text, open: f.open && ['scriptures', f.open] }));
  return out.sort((a, b) => b.at - a.at);
}

const TYPES = [['全部'], ['標示', Highlighter], ['筆記', NotebookPen], ['日記', PenLine], ['計劃', SquareCheckBig], ['收藏', Bookmark]];

function Records() {
  const { state, go, nav } = useApp();
  const [type, setType] = useState('全部');
  const [article, setArticle] = useState(null);
  const [medals, setMedals] = useState(!!nav.payload?.medals);
  useEffect(() => setMedals(!!nav.payload?.medals), [nav.nonce]); // eslint-disable-line react-hooks/exhaustive-deps
  const all = useMemo(() => badges(state), [state]);
  const got = all.filter((b) => b.on).sort((a, b) => b.at - a.at); // 最近獲得的在先
  // 卡片先列最近獲得的，再補上最接近完成的
  const near = all.filter((b) => !b.on).sort((a, b) => b.n / b.goal - a.n / a.goal);
  const row = [...got.slice(0, 4), ...near].slice(0, 4);
  const shared = Object.values(state.verse).filter((v) => v.shared).length;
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
      <div className="grid grid-cols-2 gap-3">
        <Stat label="連續修持" n={streak(state)} icon={<Zap size={26} className="icon" />} foot={`最長 ${longest(days)} 日`} />
        <Stat label="今年修持日數" n={days.filter((k) => k.startsWith(today.slice(0, 4))).length} />
      </div>
      <button className="card flex w-full items-center justify-between !py-4 text-left" onClick={() => go('home')}>
        <span><span className="num block text-t22 font-bold leading-tight">{shared}</span><span className="text-t14 text-mute">已分享的每日一偈</span></span>
        <Send size={24} className="icon" />
      </button>
      <button className="card block w-full text-left" onClick={() => setMedals(true)}>
        <span className="flex items-center">
          <span className="flex-1 text-t18 font-bold">徽章</span>
          <ChevronRight size={18} />
        </span>
        <span className="mt-3 grid grid-cols-4 gap-2 text-center">
          {row.map((b) => <span key={b.id}><Badge {...b} className="mx-auto w-full max-w-[68px]" /><span className={`mt-1 block text-t12 ${b.on ? '' : 'text-mute'}`}>{b.t}</span></span>)}
        </span>
      </button>
      {top.length > 0 && (
        <section className="card">
          <h2 className="text-t19">本月的心</h2>
          <p className="mt-1 text-t16">{top.map(([t, n]) => `${t} ${n} 次`).join('、')}</p>
          {rec && <button className="btn-ghost mt-3 !justify-start text-left" onClick={() => setArticle(rec)}>讀一篇：{rec.title}</button>}
        </section>
      )}
      <div className="-mx-5 flex gap-2 overflow-x-auto px-5 py-3 scrollbar-none">
        {TYPES.map(([t, Icon]) => (
          <button key={t} aria-pressed={type === t} onClick={() => setType(t)} className={`btn shrink-0 whitespace-nowrap !font-semibold ${type === t ? 'bg-ink text-bg' : 'bead'}`}>
            {Icon && <Icon size={18} className="icon" />}{t}
          </button>
        ))}
      </div>
      {list.length ? (
        <section className="card !py-1.5">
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
        </section>
      ) : <Empty>尚未有記錄</Empty>}
      <Sheet open={medals} onClose={() => setMedals(false)} tall title="徽章">
        <section className="mb-8">
          <h3 className="text-t17">我獲得的徽章</h3>
          {got.length ? <Medals list={got} /> : <p className="mt-2 text-t15 text-mute">尚未獲得徽章，完成下列任何一項便可獲得。</p>}
        </section>
        {GROUPS.map(([kind, name]) => (
          near.some((b) => b.kind === kind) && (
            <section key={kind} className="mb-7">
              <h3 className="text-t17">尚待獲得：{name}</h3>
              <Medals list={all.filter((b) => b.kind === kind && !b.on)} />
            </section>
          )
        ))}
      </Sheet>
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
        <label htmlFor="temple" className="mt-4 block text-t15 font-semibold">我的寺院或道場</label>
        <input id="temple" className="field mt-2" maxLength={30} value={state.settings.temple} onChange={(e) => updateSettings({ temple: e.target.value })} placeholder="例如：觀音寺" />
        {state.settings.avatar && <button className="btn-ghost mt-4" onClick={() => updateSettings({ avatar: '' })}>改用預設頭像</button>}
      </section>
      <Look />
      <section className="card divide-y divide-line/10 !py-1.5">
        <Link title="禮佛提醒" sub={on ? `已開啟 ${on} 項` : '未開啟'} onClick={() => go('remind')} />
        <Link title="布施護持" sub="籌備中" onClick={() => go('give')} />
        <Link title="設定與備份" onClick={() => go('settings')} />
        <Link title="關於菩提" sub="經文來源與授權" onClick={() => go('about')} />
      </section>
    </>
  );
}

const TABS = [['log', '記錄'], ['saved', '收藏'], ['me', '個人']];

export default function Mine() {
  const { state, go, updateSettings, notify } = useApp();
  const [tab, setTab] = useState('log');
  const file = useRef(null);
  const { name, temple } = state.settings;
  const share = async () => {
    const r = await shareText({ title: '菩提 Bodhi', text: '菩提 Bodhi：讀經、日記與日常覺察\nhttps://yukilambo.github.io/Bodhi/' });
    if (r === 'copied') notify('已複製連結，可貼上分享');
  };
  const photo = async (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    try {
      updateSettings({ avatar: await squarePhoto(f) });
    } catch {
      notify('未能讀取這張照片，請換一張');
    }
  };
  return (
    <div className="space-y-4 pt-[calc(env(safe-area-inset-top)+12px)]">
      <div className="flex items-center justify-between">
        <button className="glass flex h-[52px] items-center gap-2 rounded-full px-5 text-t17 font-medium" onClick={() => go('give')}><Heart size={23} className="icon" />布施</button>
        <div className="glass flex h-[52px] items-center gap-1.5 rounded-full px-2">
          <button className="btn-icon" aria-label="分享 App" onClick={share}><Share size={22} className="icon" /></button>
          <button className="btn-icon" aria-label="禮佛提醒" onClick={() => go('remind')}><Bell size={22} className="icon" /></button>
          <button className="btn-icon" aria-label="設定與備份" onClick={() => go('settings')}><Gear size={22} className="icon" /></button>
        </div>
      </div>
      <header className="flex items-center justify-between gap-4 pt-2">
        <div className="min-w-0">
          <h1 className="truncate text-t32 leading-tight">{name || '我的'}</h1>
          <button className="mt-1.5 flex min-h-[44px] max-w-full items-center gap-2.5 text-t15 font-medium" onClick={() => setTab('me')}>
            <Landmark size={22} className="icon shrink-0" /><span className="truncate">{temple || '填寫我的寺院或道場'}</span>
          </button>
        </div>
        <button className="relative shrink-0" aria-label="更換頭像照片" onClick={() => file.current.click()}>
          <span className="grid h-[84px] w-[84px] place-items-center rounded-full border-4 border-mute/70 text-t22 font-semibold text-mute">
            <Avatar settings={state.settings} className="h-full w-full" />
          </span>
          <span className="glass glass-thick !absolute -bottom-0.5 -right-1.5 grid h-9 w-9 place-items-center rounded-full"><Camera size={18} className="icon" /></span>
        </button>
        <input ref={file} type="file" accept="image/*" className="hidden" onChange={photo} />
      </header>
      <div className="flex gap-7 border-b hairline" role="tablist">
        {TABS.map(([v, t]) => (
          <button key={v} role="tab" aria-selected={tab === v} onClick={() => setTab(v)} className={`-mb-px h-12 border-b-[3px] text-t17 font-medium ${tab === v ? 'border-ink' : 'border-transparent text-mute'}`}>{t}</button>
        ))}
      </div>
      {tab === 'log' ? <Records /> : tab === 'saved' ? <Saved /> : <Personal />}
    </div>
  );
}
