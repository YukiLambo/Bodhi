import { useEffect, useRef, useState } from 'react';
import { EyeOff, Flag, Heart, MessageCircle, PenLine, Send, Trash2 } from 'lucide-react';
import { useApp } from '../store/AppStore';
import Segmented from './Segmented';
import Sheet from './Sheet';
import { dayKey } from '../lib/date';
import { zhDate } from '../lib/calendar';
import { dailyQuestion } from '../lib/question';
import * as cloud from '../lib/cloud';

const when = (at) => {
  if (!at) return '剛剛';
  const m = Math.floor((Date.now() - at) / 60000);
  if (m < 1) return '剛剛';
  if (m < 60) return `${m} 分鐘前`;
  if (m < 1440) return `${Math.floor(m / 60)} 小時前`;
  return zhDate(dayKey(new Date(at)));
};
const Face = ({ name }) => <span className="fill grid h-10 w-10 shrink-0 place-items-center rounded-full text-t15 font-semibold">{[...(name || '同')][0]}</span>;
const RULES = '以善意交流，尊重不同宗派與見解。請勿發布廣告、募款、個人私隱或攻擊言論。';

/** 發表心得。seed：{ quote } 附上今日一問，{ text } 為預先填入的內容；按「發表」後才會公開 */
export function Composer({ seed, onClose, onDone }) {
  const { state, updateSettings, notify } = useApp();
  const [user, setUser] = useState(undefined);
  const [text, setText] = useState((seed.text || '').slice(0, 1000));
  const [name, setName] = useState(state.settings.name || '');
  const [topic, setTopic] = useState(seed.quote ? '修行日常' : cloud.TOPICS[0]);
  const [busy, setBusy] = useState(false);
  useEffect(() => { cloud.me().then(setUser, () => setUser(null)); }, []);
  const send = async () => {
    if (!text.trim() || busy) return;
    setBusy(true);
    try {
      await cloud.addPost({ name: name.trim() || '同修', text: text.trim(), topic, quote: seed.quote });
      if (name.trim() && !state.settings.name) updateSettings({ name: name.trim() });
      notify('已分享，隨喜功德');
      onDone();
    } catch {
      notify('未能發表，請稍後再試');
      setBusy(false);
    }
  };
  const login = () => cloud.signInGoogle().then(setUser, () => notify('未能登入，請再試一次'));
  return (
    <Sheet
      open
      tall
      onClose={onClose}
      title="分享心得"
      footer={user === undefined ? null : user ? (
        <button className="btn-primary w-full" disabled={busy || !text.trim()} onClick={send}>{busy ? '發表中' : '發表'}</button>
      ) : (
        <button className="btn-primary w-full" onClick={login}>以 Google 登入後發表</button>
      )}
    >
      {seed.quote && <p className="fill mb-4 rounded-2xl p-4 text-t16 font-medium">{seed.quote}</p>}
      <Segmented value={topic} onChange={setTopic} options={cloud.TOPICS.map((t) => ({ value: t, label: t }))} />
      <textarea className="field mt-4 min-h-[180px]" value={text} maxLength={1000} onChange={(e) => setText(e.target.value)} placeholder="今天的一點體會，或想請教同修的問題" aria-label="心得內容" />
      <div className="num mt-1 text-right text-t13 text-mute">{text.length} / 1000</div>
      <label className="mt-2 block text-t15 font-semibold" htmlFor="post-name">署名</label>
      <input id="post-name" className="field mt-2" maxLength={30} value={name} onChange={(e) => setName(e.target.value)} placeholder="同修" />
      <p className="mt-4 text-t14 text-mute">內容與署名會公開，所有同修均可看見；你的 Google 姓名和電郵不會顯示。{RULES}</p>
    </Sheet>
  );
}

function Post({ post, me, children, onLike, onOpen, onRemove, onHide, full }) {
  const { notify } = useApp();
  const own = me && post.uid === me.uid;
  const flag = () => cloud.reportPost(post.id).then(() => notify('已收到舉報，會儘快處理'), () => notify('未能送出，請稍後再試'));
  const s = post.stats;
  return (
    <article className={full ? '' : 'card'}>
      <div className="flex items-center gap-3">
        <Face name={post.name} />
        <div className="min-w-0 flex-1">
          <div className="truncate text-t16 font-semibold">{post.name}</div>
          <div className="text-t14 text-mute">{when(post.at)}，{post.topic}</div>
        </div>
        {own ? (
          <button className="btn-icon text-mute" aria-label="刪除這則分享" onClick={onRemove}><Trash2 size={18} /></button>
        ) : full && (
          <>
            <button className="btn-icon text-mute" aria-label="不再顯示此人的內容" onClick={onHide}><EyeOff size={18} /></button>
            <button className="btn-icon text-mute" aria-label="舉報這則分享" onClick={flag}><Flag size={17} /></button>
          </>
        )}
      </div>
      <button className="no-press mt-3 block w-full cursor-pointer text-left" onClick={onOpen} disabled={full}>
        {post.quote && <p className="mb-2 border-l-2 border-gold pl-3 text-t15 text-mute">{post.quote}</p>}
        <p className={`whitespace-pre-wrap break-words text-t17 ${full ? '' : 'line-clamp-6'}`}>{post.text}</p>
      </button>
      <div className="-mb-2 -ml-2 mt-2 flex gap-2 text-t15">
        <button className="flex h-11 items-center gap-1.5 rounded-full px-3" aria-pressed={!!s?.liked} onClick={onLike}><Heart size={19} className="icon" fill={s?.liked ? 'currentColor' : 'none'} /> 隨喜{s?.likes ? <span className="num">{s.likes}</span> : null}</button>
        {!full && <button className="flex h-11 items-center gap-1.5 rounded-full px-3" onClick={onOpen}><MessageCircle size={19} className="icon" /> 回覆{s?.replies ? <span className="num">{s.replies}</span> : null}</button>}
      </div>
      {children}
    </article>
  );
}

function Thread({ post, me, setMe, hidden, onClose, onCount, ...rest }) {
  const { state, notify } = useApp();
  const [list, setList] = useState(null);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let live = true;
    cloud.replies(post.id).then((r) => live && setList(r), () => live && setList([]));
    return () => { live = false; };
  }, [post.id]);
  const send = async (e) => {
    e.preventDefault();
    if (!text.trim() || busy) return;
    setBusy(true);
    try {
      await cloud.addReply(post.id, state.settings.name || '同修', text.trim());
      setText('');
      onCount(1);
      setList(await cloud.replies(post.id));
    } catch {
      notify('回覆未能送出，請稍後再試');
    }
    setBusy(false);
  };
  const remove = (r) => cloud.removePost(post.id, r.id).then(() => { setList((l) => l.filter((x) => x.id !== r.id)); onCount(-1); }, () => notify('未能刪除，請稍後再試'));
  const flag = (r) => cloud.reportPost(post.id, r.id).then(() => notify('已收到舉報，會儘快處理'), () => notify('未能送出，請稍後再試'));
  const shown = list?.filter((r) => !hidden.includes(r.uid));
  return (
    <Sheet
      open
      tall
      onClose={onClose}
      title="同修分享"
      footer={me ? (
        <form onSubmit={send} className="flex gap-2">
          <input className="field !rounded-full" value={text} maxLength={500} onChange={(e) => setText(e.target.value)} placeholder="以善意回應" aria-label="寫回覆" />
          <button className="btn-primary shrink-0 !px-4" disabled={busy} aria-label="送出回覆"><Send size={19} /></button>
        </form>
      ) : (
        <button className="btn-primary w-full" onClick={() => cloud.signInGoogle().then(setMe, () => notify('未能登入，請再試一次'))}>以 Google 登入後回覆</button>
      )}
    >
      <Post post={post} me={me} full {...rest} />
      <h3 className="mt-5 border-t hairline pt-5 text-t17">回覆</h3>
      {!shown ? <p className="py-5 text-center text-mute">載入中</p> : !shown.length ? <p className="py-5 text-center text-mute">尚未有回覆</p> : (
        <ul className="mt-4 space-y-5">
          {shown.map((r) => (
            <li key={r.id} className="flex gap-3">
              <Face name={r.name} />
              <div className="min-w-0 flex-1">
                <div className="text-t14 text-mute">{r.name}　{when(r.at)}</div>
                <p className="mt-0.5 whitespace-pre-wrap break-words text-t16">{r.text}</p>
              </div>
              {me?.uid === r.uid
                ? <button className="btn-icon text-mute" aria-label="刪除回覆" onClick={() => remove(r)}><Trash2 size={17} /></button>
                : <button className="btn-icon text-mute" aria-label="舉報回覆" onClick={() => flag(r)}><Flag size={16} /></button>}
            </li>
          ))}
        </ul>
      )}
    </Sheet>
  );
}

/** 同修：佛學心得交流區 */
export default function Community() {
  const { state, updateSettings, notify, go } = useApp();
  const q = dailyQuestion(dayKey());
  const [list, setList] = useState(null);
  const [status, setStatus] = useState('loading'); // loading | ready | off
  const [more, setMore] = useState(false);
  const [topic, setTopic] = useState('全部');
  const [me, setMe] = useState(null);
  const [write, setWrite] = useState(null);
  const [open, setOpen] = useState(null);
  const live = useRef(true);
  const hidden = state.settings.hidden || [];

  const change = (id, p) => setList((l) => l?.map((x) => (x.id === id ? { ...x, stats: { likes: 0, replies: 0, liked: false, ...x.stats, ...p(x.stats || { likes: 0, replies: 0 }) } } : x)));
  const load = async (before) => {
    try {
      if (!cloud.cloudOn) throw new Error('off');
      const r = await cloud.posts(before);
      if (!live.current) return;
      setList((l) => (before ? [...l, ...r.list] : r.list));
      setMore(r.more);
      setStatus('ready');
      r.list.forEach((x) => cloud.postStats(x.id).then((s) => live.current && change(x.id, () => s), () => {}));
    } catch {
      if (!live.current) return;
      if (before) notify('未能載入更多，請稍後再試');
      else setStatus('off');
    }
  };
  useEffect(() => {
    live.current = true;
    load();
    cloud.cloudOn && cloud.me().then((u) => live.current && setMe(u), () => {});
    return () => { live.current = false; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const like = (x) => {
    const on = !x.stats?.liked;
    const flip = (v) => change(x.id, (s) => ({ liked: v, likes: Math.max(0, s.likes + (v ? 1 : -1)) }));
    flip(on);
    cloud.likePost(x.id, on).catch(() => { flip(!on); notify('目前無法連線，請稍後再試'); });
  };
  const remove = (x) => cloud.removePost(x.id).then(() => { setList((l) => l.filter((y) => y.id !== x.id)); setOpen(null); notify('已刪除'); }, () => notify('未能刪除，請稍後再試'));
  const hide = (x) => { updateSettings({ hidden: [...new Set([...hidden, x.uid])] }); setOpen(null); notify('不會再顯示此人的內容'); };
  const acts = (x) => ({ onLike: () => like(x), onRemove: () => remove(x), onHide: () => hide(x) });
  const shown = (list || []).filter((x) => !hidden.includes(x.uid) && (topic === '全部' || x.topic === topic));
  const current = list?.find((x) => x.id === open);

  return (
    <div className="space-y-4 pt-5">
      <section className="card">
        <div className="eyebrow">今日同問</div>
        <h2 className="mt-1 text-t20">{q.prompt}</h2>
        <p className="mt-1 text-t15 text-mute">取意自{q.from}</p>
        {status === 'ready' && <button className="btn-primary mt-4" onClick={() => setWrite({ quote: q.prompt })}><PenLine size={18} className="icon" /> 分享我的體會</button>}
        {status === 'off' && <button className="btn-ghost mt-4" onClick={() => go('home', { prompt: q.prompt, from: q.from })}>先寫進日記</button>}
      </section>
      {status === 'loading' && <p className="py-8 text-center text-mute">載入中</p>}
      {status === 'off' && (
        <section className="card py-9 text-center">
          <h2 className="text-t19">交流區暫未連線</h2>
          <p className="mt-1.5 text-t16 text-mute">連線後，便可在這裏與同修分享讀經心得、互相提問。</p>
          <button className="btn-ghost mt-4" onClick={() => { setStatus('loading'); load(); }}>再試一次</button>
        </section>
      )}
      {status === 'ready' && (
        <>
          <Segmented value={topic} onChange={setTopic} options={['全部', ...cloud.TOPICS].map((t) => ({ value: t, label: t }))} />
          <button className="card flex w-full items-center gap-3 text-left" onClick={() => setWrite({})}>
            <Face name={state.settings.name} /><span className="flex-1 text-t17 text-mute">分享你的佛學心得</span><PenLine size={20} className="icon text-mute" />
          </button>
          {shown.map((x) => <Post key={x.id} post={x} me={me} onOpen={() => setOpen(x.id)} {...acts(x)} />)}
          {!shown.length && <p className="py-8 text-center text-t16 text-mute">{topic === '全部' ? '尚未有分享，歡迎你成為第一位。' : `近期未有「${topic}」的分享。`}</p>}
          {more && <button className="btn-ghost w-full" onClick={() => load(list[list.length - 1].at)}>載入更多</button>}
          <p className="px-2 pb-2 text-t14 text-mute">{RULES}{hidden.length > 0 && <button className="ml-1 underline" onClick={() => updateSettings({ hidden: [] })}>重新顯示已隱藏的同修</button>}</p>
        </>
      )}
      {write && <Composer seed={write} onClose={() => setWrite(null)} onDone={() => { setWrite(null); setTopic('全部'); load(); cloud.me().then(setMe, () => {}); }} />}
      {current && <Thread post={current} me={me} setMe={setMe} hidden={hidden} onClose={() => setOpen(null)} onCount={(d) => change(current.id, (s) => ({ replies: Math.max(0, s.replies + d) }))} {...acts(current)} />}
    </div>
  );
}
