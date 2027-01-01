import { useEffect, useState } from 'react';
import { ChevronRight, ExternalLink, FileText, Headphones, Network, Search, SquareCheckBig, X } from 'lucide-react';
import { useApp } from '../store/AppStore';
import ArticleSheet from '../components/ArticleSheet';
import CalmSheet from '../components/CalmSheet';
import Cover, { coverUrl } from '../components/Cover';
import HeroCarousel from '../components/HeroCarousel';
import PageHeader from '../components/PageHeader';
import Segmented from '../components/Segmented';
import Sheet from '../components/Sheet';
import articles from '../data/articles.json';
import verses from '../data/dailyVerses.json';
import PLANS from '../data/plans';
import { PLAN_COVERS, PODCASTS, TOPICS } from '../data/discover';

const PSYCH = articles.filter((a) => a.group === 'psych').reverse();
const BLOG = articles.filter((a) => a.group === 'blog');
const verseById = Object.fromEntries(verses.map((v) => [v.id, v]));
const planLength = (p) => (p.kind === 'lunar' ? '全年' : `${p.n} 日`);

/* 每種內容統一成 { id, cover, meta, title, open } */
const asArticle = (a, show) => ({ id: a.id, cover: a.cover, meta: `${a.readTime} 分鐘`, title: a.title, open: () => show({ article: a }) });
const asPodcast = (p, show) => ({ id: p.id, cover: p.cover, meta: `${p.lang}，${p.by}`, title: p.t, open: () => show({ podcast: p }) });
const asPlan = (p, go) => ({ id: p.id, cover: PLAN_COVERS[p.id], meta: `${planLength(p)}，${p.e}`, title: p.t, open: () => go('plans', { id: p.id, tab: 'find' }) });

/* 頂部精選六項：文章、計劃、Podcast 各兩項，每日輪換 */
const DAY = Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 864e5);
const pick = (list, k) => list[(DAY * 2 + k) % list.length];
const featured = (show, go) => [0, 1].flatMap((k) => [asArticle(pick(k ? BLOG : PSYCH, k), show), asPlan(pick(PLANS, k), go), asPodcast(pick(PODCASTS, k), show)]);

function CoverCard({ item, className = '' }) {
  return (
    <button onClick={item.open} className={`no-press flex flex-col justify-start text-left transition-transform duration-300 active:scale-[0.97] ${className}`}>
      <Cover id={item.id} lines={item.cover} className="w-full rounded-[18px] shadow-glow" />
      <span className="mt-2.5 block truncate text-t13 text-mute">{item.meta}</span>
      <span className="mt-0.5 line-clamp-2 text-t16 font-medium leading-snug">{item.title}</span>
    </button>
  );
}

function Head({ title, onAll }) {
  return (
    <div className="flex items-center justify-between">
      <h2 className="text-t21">{title}</h2>
      <button className="-mr-2 flex h-11 items-center gap-0.5 px-2 text-t15 font-medium" onClick={onAll} aria-label={`查看全部${title}`}>全部<ChevronRight size={17} /></button>
    </div>
  );
}

const RAIL = '-mx-5 flex snap-x snap-proximity scroll-px-5 gap-4 overflow-x-auto px-5 pb-1 scrollbar-none';
function Rail({ title, items, onAll }) {
  return (
    <section>
      <Head title={title} onAll={onAll} />
      <div className={`mt-1.5 ${RAIL}`}>
        {items.map((x) => <CoverCard key={x.id} item={x} className="w-[43%] max-w-[190px] shrink-0 snap-start" />)}
      </div>
    </section>
  );
}

function TopicTile({ topic, onClick, className = '' }) {
  return (
    <button onClick={onClick} className={`no-press relative h-[92px] overflow-hidden rounded-[16px] text-left transition-transform duration-300 active:scale-[0.97] ${className}`} style={{ background: topic.bg }}>
      <img src={coverUrl(topic.cover)} alt="" loading="lazy" className="absolute -right-3 top-3 h-[88px] w-[88px] rotate-[-9deg] rounded-[12px] object-cover" style={{ boxShadow: '0 4px 14px rgb(0 0 0 / 0.3)' }} />
      <span className="absolute bottom-3 left-4 text-t20 font-bold text-white" style={{ textShadow: '0 1px 6px rgb(0 0 0 / 0.35)' }}>{topic.t}</span>
    </button>
  );
}

/* ───────── Podcast ───────── */
function PodcastSheet({ podcast, onClose }) {
  if (!podcast) return null;
  const page = `https://podcasts.apple.com/podcast/id${podcast.apple}`;
  return (
    <Sheet open tall onClose={onClose} eyebrow={`Podcast，${podcast.lang}`} title={podcast.t}>
      <div className="flex gap-4">
        <Cover id={podcast.id} lines={podcast.cover} className="w-[112px] shrink-0 rounded-[16px]" />
        <div className="min-w-0"><p className="text-t15 font-medium">{podcast.by}</p><p className="mt-1 text-t15 text-mute">{podcast.about}</p></div>
      </div>
      <a className="btn-ghost mt-4 w-full" href={page} target="_blank" rel="noopener noreferrer"><ExternalLink size={17} /> 在 Apple Podcasts 開啟</a>
      {navigator.onLine ? (
        <div className="fill relative mt-4 h-[450px] overflow-hidden rounded-[14px]">
        <span className="absolute inset-x-0 top-16 text-center text-t15 text-mute">正在載入播放器…</span>
        <iframe
          title={`${podcast.t} 播放器`}
          src={`https://embed.podcasts.apple.com/us/podcast/id${podcast.apple}?theme=auto`}
          className="relative h-full w-full"
          style={{ border: 0, colorScheme: 'normal' }}
          allow="autoplay *; encrypted-media *; fullscreen *; clipboard-write"
          sandbox="allow-forms allow-popups allow-same-origin allow-scripts allow-storage-access-by-user-activation allow-top-navigation-by-user-activation"
        />
        </div>
      ) : <p className="fill mt-5 rounded-2xl p-5 text-center text-t15 text-mute">目前沒有網絡，連線後便可收聽。</p>}
      <p className="mt-4 text-t13 text-mute">節目版權屬製作單位所有。菩提只提供 Apple Podcasts 官方播放器與連結，與製作單位並無合作關係；封面為菩提自行設計。</p>
    </Sheet>
  );
}

/* ───────── 主題 ───────── */
function TopicSheet({ topic, onClose, show }) {
  const { go } = useApp();
  const [calm, setCalm] = useState(false);
  if (!topic) return null;
  const plan = PLANS.find((p) => p.id === topic.plan);
  const leave = (...to) => {
    onClose();
    go(...to);
  };
  return (
    <Sheet open tall onClose={onClose} eyebrow="主題" title={topic.t}>
      <p className="text-t17">{topic.s}</p>
      {topic.calm && (
        <button className="mt-4 flex w-full items-center gap-3 rounded-2xl p-4 text-left text-white" style={{ background: topic.bg }} onClick={() => setCalm(true)}>
          <span className="flex-1"><span className="block text-t17 font-semibold">先呼吸六十秒</span><span className="text-t14 opacity-90">當下覺察</span></span><ChevronRight size={20} className="shrink-0" />
        </button>
      )}
      <h3 className="mt-6 text-t19">經中的話</h3>
      <ul className="mt-2 space-y-3">
        {topic.v.map((id) => verseById[id]).map((v) => (
          <li key={v.id} className="fill rounded-2xl p-4"><p className="sutra text-t18">{v.text}</p><p className="mt-1 text-t14 text-mute">{v.source}</p></li>
        ))}
      </ul>
      <h3 className="mt-6 text-t19">文章</h3>
      <div className={`mt-2 ${RAIL.replace('-mx-5', '-mx-6').replace('px-5', 'px-6').replace('scroll-px-5', 'scroll-px-6')}`}>
        {topic.a.map((id) => asArticle(articles.find((a) => a.id === id), show)).map((x) => <CoverCard key={x.id} item={x} className="w-[43%] max-w-[190px] shrink-0 snap-start" />)}
      </div>
      <h3 className="mt-6 text-t19">相關計劃</h3>
      <button className="row" onClick={() => leave('plans', { id: plan.id, tab: 'find' })}>
        <Cover id={plan.id} lines={PLAN_COVERS[plan.id]} className="w-[64px] shrink-0 rounded-[12px]" />
        <span className="min-w-0 flex-1"><span className="block text-t17 font-semibold">{plan.t}</span><span className="text-t15 text-mute">{planLength(plan)}，{plan.e}</span></span>
        <ChevronRight size={20} className="shrink-0 text-mute" />
      </button>
      <CalmSheet open={calm} onClose={() => setCalm(false)} start={topic.calm} />
    </Sheet>
  );
}

/* ───────── 搜尋 ───────── */
function Results({ q, show }) {
  const { go } = useApp();
  const k = q.trim().toLowerCase();
  const has = (...f) => f.flat().join(' ').toLowerCase().includes(k);
  const groups = [
    ['主題', TOPICS.filter((t) => has(t.t, t.s)).map((t) => ({ id: t.cover, key: t.id, meta: t.s, title: t.t, open: () => show({ topic: t }) }))],
    ['文章', articles.filter((a) => has(a.title, a.summary, a.content, a.tags)).map((a) => asArticle(a, show))],
    ['Podcast', PODCASTS.filter((p) => has(p.t, p.by, p.about, p.lang)).map((p) => asPodcast(p, show))],
    ['計劃', PLANS.filter((p) => has(p.t, p.intro, p.g)).map((p) => asPlan(p, go))],
  ].filter(([, l]) => l.length);
  const lines = verses.filter((v) => has(v.text, v.source)).slice(0, 12);
  return (
    <div className="space-y-6">
      <button className="card flex w-full items-center gap-3 !py-4 text-left" onClick={() => go('scriptures', { query: q.trim() })}>
        <Search size={19} className="shrink-0" /><span className="min-w-0 flex-1 truncate text-t16 font-medium">在經藏搜尋「{q.trim()}」</span><ChevronRight size={19} className="shrink-0 text-mute" />
      </button>
      {groups.map(([t, list]) => (
        <section key={t}>
          <h2 className="text-t19">{t}</h2>
          <ul className="divide-y divide-line/10">
            {list.map((x) => (
              <li key={x.key || x.id}>
                <button className="row" onClick={x.open}>
                  <img src={coverUrl(x.id)} alt="" loading="lazy" className="h-14 w-14 shrink-0 rounded-[11px] object-cover" />
                  <span className="min-w-0 flex-1"><span className="line-clamp-2 text-t16 font-semibold leading-snug">{x.title}</span><span className="block truncate text-t14 text-mute">{x.meta}</span></span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {lines.length > 0 && (
        <section>
          <h2 className="text-t19">偈語</h2>
          <ul className="mt-2 space-y-3">{lines.map((v) => <li key={v.id} className="card !p-4"><p className="sutra text-t17">{v.text}</p><p className="text-t14 text-mute">{v.source}</p></li>)}</ul>
        </section>
      )}
      {!groups.length && !lines.length && <p className="py-4 text-center text-t15 text-mute">探索頁內沒有相關內容，可以試試在經藏搜尋。</p>}
    </div>
  );
}

/* ───────── 全部 ───────── */
const KINDS = { all: '全部', psych: '正向佛學心理學', blog: '佛教文章' };
const LANGS = ['全部', '粵語', '國語', '英語'];
function ListView({ view, kind: first, show }) {
  const { back } = useApp();
  const [kind, setKind] = useState(first || 'all');
  const [lang, setLang] = useState('全部');
  const title = { articles: '文章', podcasts: 'Podcast', topics: '主題' }[view];
  return (
    <div className="space-y-5">
      <PageHeader title={title} onBack={() => back('discover')} />
      {view === 'articles' && <Segmented value={kind} onChange={setKind} options={Object.entries(KINDS).map(([value, label]) => ({ value, label }))} />}
      {view === 'podcasts' && <Segmented value={lang} onChange={setLang} options={LANGS.map((value) => ({ value, label: value }))} />}
      <div className="grid grid-cols-2 gap-x-4 gap-y-6">
        {view === 'articles' && [...PSYCH, ...BLOG].filter((a) => kind === 'all' || a.group === kind).map((a) => <CoverCard key={a.id} item={asArticle(a, show)} />)}
        {view === 'podcasts' && PODCASTS.filter((p) => lang === '全部' || p.lang === lang).map((p) => <CoverCard key={p.id} item={asPodcast(p, show)} />)}
      </div>
      {view === 'topics' && <div className="grid grid-cols-2 gap-3">{TOPICS.map((t) => <TopicTile key={t.id} topic={t} onClick={() => show({ topic: t })} />)}</div>}
    </div>
  );
}

/** 探索：主題、Podcast、正向佛學心理學、文章與計劃 */
export default function Discover() {
  const { nav, go } = useApp();
  const p = nav.payload || {};
  const [q, setQ] = useState('');
  const [open, show] = useState({});
  useEffect(() => {
    show({});
    setQ('');
  }, [nav.nonce]);
  const close = () => show({});
  const quick = [
    [Headphones, 'Podcast', () => go('discover', { view: 'podcasts' })],
    [FileText, '文章', () => go('discover', { view: 'articles' })],
    [SquareCheckBig, '計劃', () => go('plans', { tab: 'find' })],
    [Network, '佛學概念', () => go('scriptures', { tab: 'concepts' })],
  ];
  return (
    <>
      {p.view ? <ListView key={nav.nonce} view={p.view} kind={p.kind} show={show} /> : (
        <div className="space-y-6">
          <PageHeader title="探索" />
          <div className="relative">
            <Search size={19} className="absolute left-4 top-1/2 -translate-y-1/2" />
            <input className="field !h-[52px] !rounded-full !pl-12 !pr-12" value={q} onChange={(e) => setQ(e.target.value)} placeholder="搜尋主題、文章、Podcast" aria-label="搜尋探索頁" />
            {q && <button className="btn-icon absolute right-1 top-1 text-mute" onClick={() => setQ('')} aria-label="清除搜尋"><X size={18} /></button>}
          </div>
          {q.trim() ? <Results q={q} show={show} /> : (
            <>
              <HeroCarousel items={featured(show, go)} paused={Boolean(open.topic || open.podcast || open.article)} />
              <div className="grid grid-cols-2 gap-2.5">
                {quick.map(([Icon, t, act]) => <button key={t} onClick={act} className="card flex h-[58px] items-center gap-3 !rounded-[16px] !px-4 !py-0 text-t16 font-semibold"><Icon size={22} strokeWidth={1.8} />{t}</button>)}
              </div>
              <section>
                <Head title="主題" onAll={() => go('discover', { view: 'topics' })} />
                <div className="-mx-5 mt-1.5 grid snap-x scroll-px-5 auto-cols-[40%] grid-flow-col grid-rows-2 gap-2.5 overflow-x-auto px-5 scrollbar-none">
                  {TOPICS.map((t) => <TopicTile key={t.id} topic={t} onClick={() => show({ topic: t })} className="snap-start" />)}
                </div>
              </section>
              <Rail title="正向佛學心理學" items={PSYCH.slice(0, 8).map((a) => asArticle(a, show))} onAll={() => go('discover', { view: 'articles', kind: 'psych' })} />
              <Rail title="Podcast" items={PODCASTS.map((x) => asPodcast(x, show))} onAll={() => go('discover', { view: 'podcasts' })} />
              <Rail title="佛教文章" items={BLOG.map((a) => asArticle(a, show))} onAll={() => go('discover', { view: 'articles', kind: 'blog' })} />
              <Rail title="每天一小步" items={PLANS.map((x) => asPlan(x, go))} onAll={() => go('plans', { tab: 'find' })} />
            </>
          )}
        </div>
      )}
      <TopicSheet topic={open.topic} onClose={close} show={show} />
      <PodcastSheet podcast={open.podcast} onClose={close} />
      <ArticleSheet article={open.article} onClose={close} />
    </>
  );
}
