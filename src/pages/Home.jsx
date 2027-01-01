import { useEffect, useRef, useState } from 'react';
import { Heart, MessageCircle, Share, Bookmark, Bell, BellPlus, X, ChevronRight, ChevronLeft, Flag, Trash2 } from 'lucide-react';
import { useApp } from '../store/AppStore';
import Sheet from '../components/Sheet';
import Seal from '../components/Seal';
import TodayTasks from '../components/TodayTasks';
import Care from '../components/Care';
import CalmSheet from '../components/CalmSheet';
import Community from '../components/Community';
import DayCalendar from '../components/DayCalendar';
import { MoreJournal, PastAnswers, Question } from '../components/DayJournal';
import { FeastSheet, RiteSheet } from '../components/Feasts';
import { giveOn } from '../data/funds';
import scriptures from '../data/scriptures.json';
import { dayKey, weekdayZh } from '../lib/date';
import { addDay, dayInfo, daysBetween, upcoming, zhDate } from '../lib/calendar';
import { sceneOf } from '../lib/scene';
import ShareSheet from '../components/ShareSheet';
import { streak } from '../lib/progress';
import { verseLines, verseOf } from '../lib/verse';
import { askPermission } from '../lib/reminders';
import * as cloud from '../lib/cloud';

function greeting() {
  const h = new Date().getHours();
  return h < 5 ? '夜深了' : h < 11 ? '早安' : h < 18 ? '午安' : '晚安';
}
const short = (n) => (n >= 10000 ? `${(n / 10000).toFixed(1)}萬` : n.toLocaleString());

/* ───────── 每日一偈 ───────── */
function DailyVerse({ day, setDay }) {
  const { state, patch, toggleFavorite, notify } = useApp();
  const today = dayKey();
  const [talk, setTalk] = useState(false);
  const [n, setN] = useState(null);
  const v = verseOf(day);
  const mine = state.verse[day] || {};
  const fav = state.favorites.some((f) => f.id === v.id);
  const tip = state.settings.verseTip && !state.reminders.verse.on;
  const { updateSettings } = useApp();
  const { lunar } = dayInfo(day);
  const [scene, by] = sceneOf(day);

  const set = (p) => patch('verse', (all) => ({ ...all, [day]: { ...all[day], ...p } }));
  const likeRef = useRef(mine);
  likeRef.current = mine;

  useEffect(() => {
    if (!cloud.cloudOn) return;
    let live = true;
    setN(null);
    const load = () => !document.hidden && cloud.counts(day).then((c) => {
      if (!live) return;
      setN(c);
      // 連線前已按讚的，補送一次
      if (likeRef.current.liked && !likeRef.current.sent) cloud.setLike(day, true).then(() => set({ sent: true }), () => {});
    }, () => live && setN(null));
    load();
    const id = setInterval(load, 30000);
    return () => {
      live = false;
      clearInterval(id);
    };
  }, [day]); // eslint-disable-line react-hooks/exhaustive-deps

  const bump = (k, d) => setN((c) => c && { ...c, [k]: Math.max(0, c[k] + d) });

  const like = async () => {
    const on = !mine.liked;
    set({ liked: on, sent: false });
    if (!n) return; // 未能連線時只記在本機
    bump('likes', on ? 1 : -1);
    cloud.setLike(day, on).then(() => set({ sent: on }), () => {
      set({ liked: !on });
      bump('likes', on ? -1 : 1);
      notify('目前無法連線，請稍後再試');
    });
  };
  const [sharing, setSharing] = useState(false);
  const shared = () => {
    if (mine.shared) return;
    bump('shares', 1);
    set({ shared: true });
    if (n) cloud.addShare(day).catch(() => {});
  };
  const remind = async () => {
    patch('reminders', (r) => ({ ...r, verse: { ...r.verse, on: true } }));
    const p = await askPermission();
    notify(p === 'granted' ? '每日 08:00 提醒已開啟' : '提醒已開啟，會在打開 App 時顯示');
  };

  const actions = [
    { Icon: Heart, on: mine.liked, act: like, label: '讚', text: n ? short(n.likes) : mine.liked ? '已讚' : '讚' },
    { Icon: MessageCircle, act: () => setTalk(true), label: '留言', text: n ? short(n.comments) : '留言' },
    { Icon: Share, act: () => setSharing(true), label: '分享', text: n ? short(n.shares) : '分享' },
    { Icon: Bookmark, on: fav, act: () => notify(toggleFavorite({ id: v.id, text: v.text, source: v.source }) ? '已收藏' : '已取消收藏'), label: '收藏', text: fav ? '已收藏' : '收藏' },
  ];

  return (
    <section aria-label="每日一偈" style={{ '--scene': scene }} className="leaf rounded-[26px] px-5 pb-2.5 pt-4">
      <div className="flex items-start justify-between">
        <div className="min-w-0">
          <div className="text-t13 text-mute">{day === today ? '每日一偈' : zhDate(day)}{lunar && `　農曆${lunar}`}</div>
          <h2 className="text-t17">{v.source}</h2>
        </div>
        <div className="-mr-3 -mt-2 flex shrink-0">
          <button className="btn-icon" aria-label="前一日的偈語" onClick={() => setDay(addDay(day, -1))}><ChevronLeft size={20} /></button>
          <button className="btn-icon" aria-label="後一日的偈語" onClick={() => setDay(addDay(day, 1))} disabled={day === today} style={{ opacity: day === today ? 0.35 : 1 }}><ChevronRight size={20} /></button>
        </div>
      </div>
      <p className="my-5 flex min-h-[64px] flex-col justify-center font-serif text-t21 leading-[1.65]">
        {verseLines(v.text).map((l, i) => <span key={i}>{l}</span>)}
      </p>
      <div className="grid grid-cols-4">
        {actions.map(({ Icon, on, act, label, text }) => (
          <button key={label} onClick={act} aria-label={label} aria-pressed={on === undefined ? undefined : !!on} className="flex h-12 flex-col items-center justify-center gap-1 text-t12 font-medium">
            <Icon size={20} strokeWidth={1.8} fill={on ? 'currentColor' : 'none'} />
            <span className="num">{text}</span>
          </button>
        ))}
      </div>
      {tip && (
        <div className="mb-1 mt-2 flex h-11 overflow-hidden rounded-full bead">
          <button onClick={remind} className="flex flex-1 items-center justify-center gap-2 text-t14 font-medium"><BellPlus size={18} /> 每日提醒我</button>
          <button onClick={() => updateSettings({ verseTip: false })} aria-label="不再顯示提醒建議" className="grid w-14 place-items-center border-l hairline"><X size={20} /></button>
        </div>
      )}
      <div className="mt-1 text-center text-t11 opacity-75">攝影：{by}／Unsplash</div>
      <ShareSheet open={sharing} item={v} day={day} onClose={() => setSharing(false)} onShared={shared} />
      <Talk online={!!n} open={talk} onClose={() => setTalk(false)} day={day} verse={v} onCount={(d) => bump('comments', d)} />
    </section>
  );
}

/* ───────── 留言 ───────── */
function Talk({ online, open, onClose, day, verse, onCount }) {
  const { state, patch, notify } = useApp();
  const [list, setList] = useState(null);
  const [user, setUser] = useState(null);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const local = state.verse[day]?.comments || [];

  useEffect(() => {
    if (!open || !online) return;
    let live = true;
    setList(null);
    Promise.all([cloud.comments(day), cloud.me()]).then(([c, u]) => live && (setList(c), setUser(u)), () => live && setList([]));
    return () => {
      live = false;
    };
  }, [open, online, day]);

  const setLocal = (fn) => patch('verse', (all) => ({ ...all, [day]: { ...all[day], comments: fn(all[day]?.comments || []) } }));
  const send = async (e) => {
    e.preventDefault();
    const t = text.trim();
    if (!t || busy) return;
    if (!online) {
      setLocal((c) => [{ text: t, at: Date.now() }, ...c]);
      return setText('');
    }
    setBusy(true);
    try {
      await cloud.addComment(day, state.settings.name || user.name || '同修', t);
      setText('');
      onCount(1);
      setList(await cloud.comments(day));
    } catch {
      notify('留言未能送出，請稍後再試');
    }
    setBusy(false);
  };
  const login = () => cloud.signInGoogle().then(setUser, () => notify('未能登入，請再試一次'));
  const items = online ? list || [] : local.map((c, i) => ({ ...c, id: i, own: true, name: state.settings.name || '我' }));
  const remove = async (m) => {
    if (!online) return setLocal((c) => c.filter((_, i) => i !== m.id));
    try {
      await cloud.removeComment(day, m.id);
      setList((l) => l.filter((x) => x.id !== m.id));
      onCount(-1);
    } catch {
      notify('未能刪除，請稍後再試');
    }
  };

  const footer = online && !user ? (
    <button className="btn-primary w-full" onClick={login}>以 Google 登入後留言</button>
  ) : (
    <form onSubmit={send} className="flex gap-2">
      <input className="field !rounded-full" value={text} maxLength={500} onChange={(e) => setText(e.target.value)} placeholder="寫下你的體會" aria-label="寫留言" />
      <button className="btn-primary shrink-0" disabled={busy}>送出</button>
    </form>
  );
  return (
    <Sheet open={open} onClose={onClose} tall title="留言" footer={footer}>
      <p className="sutra mb-5 border-b hairline pb-5 text-t17">{verse.text}</p>
      {!online && <p className="mb-4 text-t14 text-mute">暫時未能連接共用留言，現在寫下的留言只有你自己看得見。</p>}
      {online && !list ? <p className="py-6 text-center text-mute">載入中</p> : !items.length ? <p className="py-6 text-center text-mute">尚未有留言</p> : (
        <ul className="space-y-5">
          {items.map((m) => (
            <li key={m.id} className="flex gap-3">
              <span className="fill grid h-10 w-10 shrink-0 place-items-center rounded-full text-t15 font-semibold">{[...(m.name || '同')][0]}</span>
              <div className="min-w-0 flex-1">
                <div className="text-t14 text-mute">{m.name}{m.at && `　${zhDate(dayKey(new Date(m.at)))}`}</div>
                <p className="mt-0.5 break-words text-t16">{m.text}</p>
              </div>
              {m.own || m.uid === user?.uid ? (
                <button className="btn-icon text-mute" aria-label="刪除留言" onClick={() => remove(m)}><Trash2 size={17} /></button>
              ) : (
                <button className="btn-icon text-mute" aria-label="舉報留言" onClick={() => cloud.report(day, m.id).then(() => notify('已收到舉報，會儘快處理'), () => notify('未能送出，請稍後再試'))}><Flag size={16} /></button>
              )}
            </li>
          ))}
        </ul>
      )}
    </Sheet>
  );
}

function Tile({ eyebrow, title, sub, action, onClick, aside }) {
  return (
    <button onClick={onClick} className="card flex w-full items-center gap-4 text-left">
      <span className="flex min-w-0 flex-1 flex-col items-start gap-1">
        {eyebrow && <span className="eyebrow">{eyebrow}</span>}
        <span className="text-t19 font-bold leading-snug">{title}</span>
        {sub && <span className="text-t15 text-mute">{sub}</span>}
        {action && <span className="fill mt-1.5 rounded-full px-5 py-2 text-t15 font-medium">{action}</span>}
      </span>
      {aside || (!action && <ChevronRight size={20} className="shrink-0 text-mute" />)}
    </button>
  );
}

const DateBox = ({ k }) => (
  <span className="fill grid h-[84px] w-[84px] shrink-0 place-content-center rounded-2xl text-center">
    <span className="text-t14 text-mute">{+k.slice(5, 7)} 月</span>
    <span className="num text-t32 font-bold leading-tight">{+k.slice(8)}</span>
  </span>
);

/** 當日佛日、已修持的功課與可護持項目 */
function DayInfo({ day, onRite }) {
  const { state, go } = useApp();
  const f = dayInfo(day);
  const act = state.activity[day];
  const log = [act?.read?.length && '讀經', act?.practice && '微練習', act?.sos?.length && '當下覺察', state.tasks[day]?.length && '今日任務'].filter(Boolean);
  const give = giveOn(day);
  if (!f.items.length && !log.length && !give) return null;
  return (
    <section className="card !py-4" aria-label="當日佛日">
      {f.items.length > 0 && (
        <ul className="space-y-3">
          {f.items.map((x) => (
            <li key={x.t} className="flex gap-3">
              <i className={`mt-[9px] h-2 w-2 shrink-0 rounded-full ${x.kind === 'feast' ? 'bg-gold' : 'bg-ink'}`} />
              <div>
                <div className="text-t17 font-semibold">{x.t}</div>
                <div className="text-t15 text-mute">{x.s}</div>
                {x.id && <button className="-ml-1 flex h-10 items-center gap-0.5 px-1 text-t15 font-medium" onClick={() => onRite(x.id)}>認識這個節日<ChevronRight size={16} /></button>}
              </div>
            </li>
          ))}
        </ul>
      )}
      {log.length > 0 && <p className={`text-t15 ${f.items.length ? 'mt-3' : ''}`}>已修持：{log.join('、')}</p>}
      {give && <button className="btn-ghost mt-3" onClick={() => go('give', { ev: give })}>查看可護持項目</button>}
    </section>
  );
}

/** 今日：偈語、月曆、心情與日記同在一頁；選了月曆上的另一天，整頁便顯示那一天 */
export default function Home() {
  const { state, nav, go } = useApp();
  const p = nav.payload || {};
  const today = dayKey();
  const [tab, setTab] = useState(0);
  const [sos, setSos] = useState(false);
  const [day, setDay] = useState(p.date || today);
  const [incoming, setIncoming] = useState(p.prompt || p.emotion ? p : null);
  const [feasts, setFeasts] = useState(false);
  const [rite, setRite] = useState(null);
  const [past, setPast] = useState(false);
  const write = useRef(null);

  useEffect(() => {
    const to = nav.payload || {};
    const has = to.prompt || to.emotion;
    setTab(0);
    setDay(has ? today : to.date || today);
    setIncoming(has ? to : null);
    if (!has) return;
    const t = setTimeout(() => write.current?.querySelector(to.emotion ? '[data-more]' : '[data-ask]')?.scrollIntoView({ block: 'start' }), 90);
    return () => clearTimeout(t);
  }, [nav.nonce]); // eslint-disable-line react-hooks/exhaustive-deps

  const pick = (k) => {
    setIncoming(null);
    setDay(k);
  };
  const jump = (k) => {
    setFeasts(false);
    setPast(false);
    pick(k);
    window.scrollTo({ top: 0 });
  };
  const isToday = day === today;
  const n = streak(state);
  const last = state.lastRead;
  const guide = scriptures.find((s) => s.id === last?.id) || scriptures[0];
  const read = last?.kind === 'canon'
    ? { t: last.t, s: `卷 ${last.j}`, open: { canon: { w: last.id, j: last.j } } }
    : { t: guide.title, s: last ? `第 ${(last.i ?? 0) + 1} 段，共 ${guide.count} 段` : `共 ${guide.count} 段，附白話導讀`, open: { scriptureId: guide.id, sectionIndex: last?.i } };
  const next = upcoming(addDay(today, 1), 1, ['feast', 'half'])[0];
  const formKey = `${day}-${incoming ? nav.nonce : ''}`;

  return (
    <div className="pt-[calc(env(safe-area-inset-top)+10px)]">
      <div className="flex items-center justify-between">
        <div className="flex gap-7" role="tablist">
          {['今日', '同修'].map((t, i) => (
            <button key={t} role="tab" aria-selected={tab === i} onClick={() => setTab(i)} className={`h-12 border-b-[3px] text-t19 font-bold ${tab === i ? 'border-ink' : 'border-transparent text-mute'}`}>{t}</button>
          ))}
        </div>
        <Seal className="h-10 w-10" />
      </div>
      {tab === 1 ? <Community /> : (
        <>
          <div className="flex h-[68px] items-center">
            <h1 className="mr-auto truncate text-t24">{isToday ? <>{greeting()}{state.settings.name && `，${state.settings.name}`}</> : `${zhDate(day)}　${weekdayZh(day)}`}</h1>
            {!isToday ? <button className="btn-ghost shrink-0" onClick={() => pick(today)}>回到今日</button> : (
              <>
                {n > 0 && <button onClick={() => go('mine')} className="shrink-0 px-2 text-t15 font-medium">連續 {n} 日</button>}
                <button className="btn-icon -mr-2" onClick={() => go('remind')} aria-label="禮佛提醒"><Bell size={24} className="icon" /></button>
              </>
            )}
          </div>
          <div className="space-y-3.5">
            <DayCalendar date={day} setDate={pick} onFeasts={() => setFeasts(true)} />
            <DayInfo day={day} onRite={setRite} />
            {day > today ? <p className="px-2 py-2 text-t15 text-mute">日子未到，屆時再看當日偈語和寫日記。</p> : (
              <>
                <DailyVerse day={day} setDay={pick} />
                <TodayTasks date={day} />
                <Care date={day} />
                <div ref={write} className="space-y-3.5">
                  <div data-ask className="scroll-mt-6"><Question key={`q${formKey}`} date={day} incoming={incoming} onReview={() => setPast(true)} /></div>
                  <div data-more className="scroll-mt-6"><MoreJournal key={`m${formKey}`} date={day} emotion={incoming?.emotion} /></div>
                </div>
              </>
            )}
            {isToday && (
              <>
                <Tile eyebrow={last ? '繼續閱讀' : '開始讀經'} title={read.t} sub={read.s} onClick={() => go('scriptures', read.open)} />
                <Tile title="當下覺察" sub="六十秒呼吸，隨蓮花慢慢開合" onClick={() => setSos(true)} />
                {next && <Tile eyebrow="臨近佛日" title={next.t} sub={`農曆${dayInfo(next.k).lunar}，尚有 ${daysBetween(today, next.k)} 日`} aside={<DateBox k={next.k} />} onClick={() => setFeasts(true)} />}
              </>
            )}
          </div>
        </>
      )}
      <CalmSheet open={sos} onClose={() => setSos(false)} />
      {feasts && <FeastSheet from={today} onClose={() => setFeasts(false)} onPick={jump} onRite={(id) => { setFeasts(false); setRite(id); }} />}
      {rite && <RiteSheet id={rite} onClose={() => setRite(null)} />}
      {past && <PastAnswers onClose={() => setPast(false)} onPick={jump} />}
    </div>
  );
}
