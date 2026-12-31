import { useEffect, useRef, useState } from 'react';
import { Heart, MessageCircle, Share, Bookmark, Bell, BellPlus, X, ChevronRight, ChevronLeft, Check, PenLine, Flag, Trash2 } from 'lucide-react';
import { getISOWeek } from 'date-fns';
import { useApp } from '../store/AppStore';
import Sheet from '../components/Sheet';
import kit from '../data/emergencyKit.json';
import practices from '../data/microPractices.json';
import scriptures from '../data/scriptures.json';
import { dayKey, weekDays, weekdayZh } from '../lib/date';
import { addDay, dayInfo, daysBetween, upcoming, zhDate } from '../lib/calendar';
import { shareText } from '../lib/share';
import { streak, activePlans, planStatus } from '../lib/progress';
import { verseLines, verseOf } from '../lib/verse';
import { askPermission } from '../lib/reminders';
import { dailyQuestion } from '../lib/question';
import * as cloud from '../lib/cloud';

function greeting() {
  const h = new Date().getHours();
  return h < 5 ? '夜深了' : h < 11 ? '早安' : h < 18 ? '午安' : '晚安';
}
const short = (n) => (n >= 10000 ? `${(n / 10000).toFixed(1)}萬` : n.toLocaleString());

/* ───────── 每日一偈 ───────── */
function DailyVerse() {
  const { state, patch, toggleFavorite, notify } = useApp();
  const today = dayKey();
  const [day, setDay] = useState(today);
  const [talk, setTalk] = useState(false);
  const [n, setN] = useState(null);
  const v = verseOf(day);
  const mine = state.verse[day] || {};
  const fav = state.favorites.some((f) => f.id === v.id);
  const tip = state.settings.verseTip && !state.reminders.verse.on;
  const { updateSettings } = useApp();
  const lunar = dayInfo(day).lunar;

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
  const share = async () => {
    const r = await shareText({ title: '每日一偈', text: `${v.text}\n${v.source}` });
    if (r === 'copied') notify('已複製，可貼上分享');
    if (r !== 'shared' && r !== 'copied') return;
    if (!mine.shared) bump('shares', 1);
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
    { Icon: Share, act: share, label: '分享', text: n ? short(n.shares) : '分享' },
    { Icon: Bookmark, on: fav, act: () => notify(toggleFavorite({ id: v.id, text: v.text, source: v.source }) ? '已收藏' : '已取消收藏'), label: '收藏', text: fav ? '已收藏' : '收藏' },
  ];

  return (
    <section aria-label="每日一偈" className="rounded-[26px] bg-gradient-to-b from-[#76777a] from-0% via-[#6b6c6f] via-55% to-[#121315] to-100% p-5 text-white shadow-[0_6px_28px_rgb(0_0_0/0.14)]">
      <div className="flex items-start justify-between">
        <div className="min-w-0">
          <div className="text-[15px]">{day === today ? '每日一偈' : zhDate(day)}{lunar && `　農曆${lunar}`}</div>
          <h2 className="mt-0.5 text-[20px]">{v.source}</h2>
        </div>
        <div className="-mr-3 -mt-2 flex shrink-0">
          <button className="btn-icon" aria-label="前一日的偈語" onClick={() => setDay(addDay(day, -1))} disabled={daysBetween(day, today) >= 6} style={{ opacity: daysBetween(day, today) >= 6 ? 0.35 : 1 }}><ChevronLeft size={20} /></button>
          <button className="btn-icon" aria-label="後一日的偈語" onClick={() => setDay(addDay(day, 1))} disabled={day === today} style={{ opacity: day === today ? 0.35 : 1 }}><ChevronRight size={20} /></button>
        </div>
      </div>
      <p className="my-7 flex min-h-[84px] flex-col justify-center font-serif text-[24px] leading-[1.7]">
        {verseLines(v.text).map((l, i) => <span key={i}>{l}</span>)}
      </p>
      <div className="grid grid-cols-4">
        {actions.map(({ Icon, on, act, label, text }) => (
          <button key={label} onClick={act} aria-label={label} aria-pressed={on === undefined ? undefined : !!on} className="flex h-14 flex-col items-center justify-center gap-1.5 text-[14px] font-medium">
            <Icon size={24} strokeWidth={1.8} fill={on ? 'currentColor' : 'none'} />
            <span className="num">{text}</span>
          </button>
        ))}
      </div>
      {tip && (
        <div className="mt-3 flex h-12 overflow-hidden rounded-full bg-[#f4f4f5] text-[#111214]">
          <button onClick={remind} className="flex flex-1 items-center justify-center gap-2 text-[15px] font-medium"><BellPlus size={20} /> 每日提醒我</button>
          <button onClick={() => updateSettings({ verseTip: false })} aria-label="不再顯示提醒建議" className="grid w-14 place-items-center border-l border-black/20"><X size={20} /></button>
        </div>
      )}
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
      <p className="sutra mb-5 border-b hairline pb-5 text-[17px]">{verse.text}</p>
      {!online && <p className="mb-4 text-[14px] text-mute">暫時未能連接共用留言，現在寫下的留言只有你自己看得見。</p>}
      {online && !list ? <p className="py-6 text-center text-mute">載入中</p> : !items.length ? <p className="py-6 text-center text-mute">尚未有留言</p> : (
        <ul className="space-y-5">
          {items.map((m) => (
            <li key={m.id} className="flex gap-3">
              <span className="fill grid h-10 w-10 shrink-0 place-items-center rounded-full text-[15px] font-semibold">{[...(m.name || '同')][0]}</span>
              <div className="min-w-0 flex-1">
                <div className="text-[14px] text-mute">{m.name}{m.at && `　${zhDate(dayKey(new Date(m.at)))}`}</div>
                <p className="mt-0.5 break-words text-[16px]">{m.text}</p>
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

/* ───────── 情緒急救 ───────── */
function Breathing({ onDone }) {
  const [round, setRound] = useState(0);
  const [t, setT] = useState(0);
  useEffect(() => {
    setT(0);
    const start = Date.now();
    const id = setInterval(() => {
      const s = (Date.now() - start) / 1000;
      setT(Math.min(10, s));
      if (s >= 10) clearInterval(id);
    }, 100);
    return () => clearInterval(id);
  }, [round]);
  const over = t >= 10;
  const [label, sub] = over ? ['很好', '感受此刻的身體'] : t < 4 ? ['吸氣', '慢慢吸滿'] : t < 6 ? ['屏息', '停留在這裡'] : ['吐氣', '把緊繃輕輕放下'];
  return (
    <div className="py-6 text-center">
      <div className="text-[34px] font-bold">{label}</div>
      <div className="mt-1 text-[16px] text-mute">{sub}</div>
      <div className="fill mx-auto mt-8 h-2 max-w-[260px] overflow-hidden rounded-full"><div className="h-full rounded-full bg-ink" style={{ width: `${t * 10}%` }} /></div>
      <div className="num mt-3 text-[14px] text-mute">{Math.ceil(10 - t)} 秒</div>
      <div className="mt-8 flex justify-center gap-3">
        <button className="btn-ghost disabled:opacity-40" onClick={() => setRound((r) => r + 1)} disabled={!over}>再一輪</button>
        <button className="btn-primary disabled:opacity-40" onClick={onDone} disabled={!over}>繼續</button>
      </div>
    </div>
  );
}

function SOSFlow({ open, onClose }) {
  const { logActivity, go, toggleFavorite, state, notify } = useApp();
  const [step, setStep] = useState(1);
  const [emotion, setEmotion] = useState(null);
  useEffect(() => {
    if (open) setStep(1);
  }, [open]);
  const favId = emotion ? `sos-${emotion.id}` : '';
  const fav = state.favorites.some((f) => f.id === favId);
  return (
    <Sheet open={open} onClose={onClose} eyebrow={`第 ${step} 步，共 3 步`} title={['此刻，你感覺如何？', '先一起呼吸十秒', '給此刻的你'][step - 1]}>
      {step === 1 && (
        <ul className="divide-y divide-line/10">
          {kit.map((e) => (
            <li key={e.id}>
              <button onClick={() => { setEmotion(e); setStep(2); }} className="row">
                <span className="flex-1"><span className="block text-[17px] font-semibold">{e.emotion}</span><span className="text-[14px] text-mute">{e.hint}</span></span>
                <ChevronRight size={20} className="text-mute" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {step === 2 && <Breathing onDone={() => { logActivity({ sos: emotion.id }); setStep(3); }} />}
      {step === 3 && emotion && (
        <div className="space-y-6">
          <div>
            <p className="sutra text-[21px]">{emotion.verse}</p>
            <p className="mt-1 text-[14px] text-mute">{emotion.verseSource}</p>
          </div>
          <p className="text-[16px]">{emotion.insight}</p>
          <div className="fill rounded-2xl p-4">
            <div className="mb-1 text-[15px] font-semibold">現在可以做的一小步</div>
            <p className="text-[16px]">{emotion.microAction}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button className="btn-ghost" onClick={() => notify(toggleFavorite({ id: favId, text: emotion.verse, source: emotion.verseSource }) ? '已收藏' : '已取消收藏')}>
              <Bookmark size={18} className="icon" fill={fav ? 'currentColor' : 'none'} /> 收藏
            </button>
            <button className="btn-ghost" onClick={() => { onClose(); go('journal', { emotion: emotion.emotion }); }}><PenLine size={18} className="icon" /> 寫下來</button>
            <button className="btn-primary ml-auto" onClick={onClose}>完成</button>
          </div>
        </div>
      )}
    </Sheet>
  );
}

function Tile({ eyebrow, title, sub, action, onClick, aside }) {
  return (
    <button onClick={onClick} className="card flex w-full items-center gap-4 text-left">
      <span className="flex min-w-0 flex-1 flex-col items-start gap-1">
        <span className="eyebrow">{eyebrow}</span>
        <span className="text-[19px] font-bold leading-snug">{title}</span>
        {sub && <span className="text-[15px] text-mute">{sub}</span>}
        {action && <span className="fill mt-1.5 rounded-full px-5 py-2 text-[15px] font-medium">{action}</span>}
      </span>
      {aside || (!action && <ChevronRight size={20} className="shrink-0 text-mute" />)}
    </button>
  );
}

const DateBox = ({ k }) => (
  <span className="fill grid h-[84px] w-[84px] shrink-0 place-content-center rounded-2xl text-center">
    <span className="text-[14px] text-mute">{+k.slice(5, 7)} 月</span>
    <span className="num text-[32px] font-bold leading-tight">{+k.slice(8)}</span>
  </span>
);

function Week() {
  const { state, logActivity, notify } = useApp();
  const p = practices[(getISOWeek(new Date()) - 1) % practices.length];
  const today = dayKey();
  const plans = activePlans(state);
  const { go } = useApp();
  return (
    <div className="space-y-4 pt-5">
      <section className="card">
        <div className="eyebrow">本週微練習</div>
        <h2 className="mt-1 text-[20px]">{p.title}</h2>
        <p className="mt-1.5 text-[16px] text-mute">{p.description}</p>
        <div className="mt-4 grid grid-cols-7">
          {weekDays().map((d) => {
            const k = dayKey(d);
            const on = !!state.activity[k]?.practice;
            return (
              <button key={k} disabled={k > today} aria-pressed={on} aria-label={weekdayZh(d)} onClick={() => { logActivity({ practice: !on }, k); if (!on) notify('已記下，隨喜'); }} className="grid h-11 place-items-center text-[15px] font-medium disabled:opacity-35">
                <span className={`grid h-9 w-9 place-items-center rounded-full ${on ? 'bg-ink text-bg' : 'fill'} ${k === today && !on ? 'ring-2 ring-ink' : ''}`}>{on ? <Check size={17} /> : weekdayZh(d).slice(2)}</span>
              </button>
            );
          })}
        </div>
      </section>
      <section className="card">
        <h2 className="text-[20px]">進行中的計劃</h2>
        {plans.length ? (
          <ul className="mt-2 divide-y divide-line/10">
            {plans.map((x) => {
              const s = planStatus(x, state.plans[x.id]);
              return (
                <li key={x.id}>
                  <button className="row" onClick={() => go('plans', { id: x.id })}>
                    <span className="flex-1"><span className="block text-[17px] font-semibold">{x.t}</span><span className="text-[14px] text-mute">{s.due ? (s.doneToday ? '今日已完成' : s.step) : s.next ? `下一次：${zhDate(s.next)}` : ''}</span></span>
                    <span className="num text-[14px] text-mute">{s.count} / {s.total}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <>
            <p className="mt-1.5 text-[16px] text-mute">尚未開始計劃。選一個與自己相應的，由一小步開始。</p>
            <button className="btn-ghost mt-3" onClick={() => go('plans')}>尋找計劃</button>
          </>
        )}
      </section>
    </div>
  );
}

export default function Home() {
  const { state, go } = useApp();
  const [tab, setTab] = useState(0);
  const [sos, setSos] = useState(false);
  const today = dayKey();
  const n = streak(state);
  const last = state.lastRead;
  const guide = scriptures.find((s) => s.id === last?.id) || scriptures[0];
  const read = last?.kind === 'canon'
    ? { t: last.t, s: `卷 ${last.j}`, open: { canon: { w: last.id, j: last.j } } }
    : { t: guide.title, s: last ? `第 ${(last.i ?? 0) + 1} 段，共 ${guide.sections.length} 段` : `共 ${guide.sections.length} 段，附白話導讀`, open: { scriptureId: guide.id, sectionIndex: last?.i } };
  const now = dayInfo(today).items.find((x) => x.kind !== 'temple');
  const next = now ? { ...now, k: today } : upcoming(today, 1, ['feast', 'half'])[0];
  const q = dailyQuestion(today);

  return (
    <div className="pt-[calc(env(safe-area-inset-top)+10px)]">
      <div className="flex gap-7" role="tablist">
        {['今日', '本週'].map((t, i) => (
          <button key={t} role="tab" aria-selected={tab === i} onClick={() => setTab(i)} className={`h-12 border-b-[3px] text-[19px] font-bold ${tab === i ? 'border-ink' : 'border-transparent text-mute'}`}>{t}</button>
        ))}
      </div>
      {tab === 1 ? <Week /> : (
        <>
          <div className="flex h-[68px] items-center">
            <h1 className="mr-auto truncate text-[24px]">{greeting()}{state.settings.name && `，${state.settings.name}`}</h1>
            {n > 0 && <button onClick={() => go('mine')} className="px-2 text-[15px] font-medium">連續 {n} 日</button>}
            <button className="btn-icon -mr-2" onClick={() => go('remind')} aria-label="禮佛提醒"><Bell size={24} className="icon" /></button>
          </div>
          <DailyVerse />
          <div className="mt-4 space-y-3.5">
            <Tile eyebrow={last ? '繼續讀經' : '開始讀經'} title={read.t} sub={read.s} onClick={() => go('scriptures', read.open)} />
            {next && <Tile eyebrow={next.k === today ? '今日佛日' : '臨近佛日'} title={next.t} sub={`農曆${dayInfo(next.k).lunar}${next.k === today ? '' : `，尚有 ${daysBetween(today, next.k)} 日`}`} aside={<DateBox k={next.k} />} onClick={() => go('journal', { date: next.k })} />}
            <Tile eyebrow="情緒急救" title="心亂了？先一起呼吸十秒" action="開始" onClick={() => setSos(true)} />
            <Tile eyebrow="今日一問" title={q.prompt} action="寫下來" onClick={() => go('journal', { prompt: q.prompt, from: q.from })} />
          </div>
        </>
      )}
      <SOSFlow open={sos} onClose={() => setSos(false)} />
    </div>
  );
}
