import { useEffect, useState } from 'react';
import { Ban, ChevronRight, Ellipsis, Flag } from 'lucide-react';
import { useApp } from '../store/AppStore';
import Sheet from './Sheet';
import contact from '../data/contact.json';
import { problem } from '../lib/filter';
import { zhDate } from '../lib/calendar';
import { dayKey } from '../lib/date';
import * as cloud from '../lib/cloud';

export const RULES = '以善意交流，尊重不同宗派與見解。請勿發布廣告、募款、個人私隱或攻擊言論。';
const PACT = [
  ['以善意交流', '尊重不同宗派與見解，可以不同意，但不攻擊、不嘲諷。'],
  ['不容許的內容', '仇恨、騷擾、色情、暴力、廣告、募款，以及任何人的個人私隱。'],
  ['違反公約', '我們不容忍不當內容和滋擾他人的用戶。收到檢舉後，會在 24 小時內處理，移除內容並停止該帳戶發表。'],
  ['保護自己', '你可以隨時檢舉內容或封鎖任何人，對方不會收到通知。'],
];

export function Pact() {
  return (
    <dl className="space-y-4">
      {PACT.map(([t, d]) => <div key={t}><dt className="text-t17 font-semibold">{t}</dt><dd className="mt-0.5 text-t15 text-mute">{d}</dd></div>)}
      {contact.email && <div><dt className="text-t17 font-semibold">聯絡我們</dt><dd className="mt-0.5 text-t15"><a className="underline" href={`mailto:${contact.email}`}>{contact.email}</a></dd></div>}
    </dl>
  );
}

/**
 * 發表前的把關：首次發表先同意公約，並過濾字句。
 * const [guard, pact] = useGuard()；guard([文字, 署名], send) 通過後才執行 send，pact 須放進畫面。
 */
export function useGuard() {
  const { state, updateSettings, notify } = useApp();
  const [next, setNext] = useState(null);
  const guard = (texts, send) => {
    const p = problem(...texts);
    if (p) return notify(p);
    if (state.settings.pact) return send();
    setNext(() => send);
  };
  const agree = () => { updateSettings({ pact: dayKey() }); setNext(null); next(); };
  return [guard, next && (
    <Sheet open onClose={() => setNext(null)} title="同修交流公約" footer={<button className="btn-primary w-full" onClick={agree}>同意並發表</button>}><Pact /></Sheet>
  )];
}

/** 發表失敗時的提示：帳戶已被停止發表的，如實告知 */
export const whyFailed = async (fallback) => ((await cloud.isBanned().catch(() => false)) ? '這個帳戶因違反交流公約，已停止發表' : fallback);

/** 不顯示的內容：已封鎖的人、自己檢舉過的，以及多人檢舉而待處理的（作者本人仍可看見） */
export function useVisible(me) {
  const { hidden = [], reported = [] } = useApp().state.settings;
  return (x, key) => !hidden.includes(x.uid) && !reported.includes(key) && (!cloud.held(x) || x.uid === me?.uid);
}
export const Held = ({ x }) => (cloud.held(x) ? <p className="fill mt-3 rounded-2xl px-4 py-2.5 text-t14">多位同修檢舉了這則內容，處理期間只有你看得見。</p> : null);

/** 每則內容旁的「⋯」：檢舉或封鎖。完成後該內容即時從畫面消失 */
export function MoreButton({ item, k, onGone }) {
  const { state, updateSettings, notify } = useApp();
  const [step, setStep] = useState(''); // '' | menu | report | block
  const [busy, setBusy] = useState(false);
  const close = () => setStep('');
  const block = () => {
    const { hidden = [], hiddenNames = {} } = state.settings;
    updateSettings({ hidden: [...new Set([...hidden, item.uid])], hiddenNames: { ...hiddenNames, [item.uid]: item.name } });
    cloud.block(item.uid, true).catch(() => {});
    notify('已封鎖，不會再顯示此人的內容');
    close();
    onGone?.();
  };
  const report = async (reason) => {
    if (busy) return;
    setBusy(true);
    try {
      await cloud.report(k, reason);
      updateSettings({ reported: [...(state.settings.reported || []), k].slice(-500) });
      notify('已收到檢舉，會在 24 小時內處理');
      close();
      onGone?.();
    } catch {
      notify('未能送出，請稍後再試');
    }
    setBusy(false);
  };
  const Item = ({ Icon, title, desc, onClick }) => (
    <button className="flex w-full items-center gap-4 border-t hairline py-4 text-left first:border-t-0" onClick={onClick}>
      <Icon size={22} className="icon shrink-0" />
      <span className="min-w-0 flex-1"><span className="block text-t17 font-semibold">{title}</span><span className="block text-t14 text-mute">{desc}</span></span>
      <ChevronRight size={18} className="shrink-0 text-mute" />
    </button>
  );
  return (
    <>
      <button className="btn-icon text-mute" aria-label="檢舉或封鎖" onClick={() => setStep('menu')}><Ellipsis size={20} /></button>
      {step === 'menu' && (
        <Sheet open onClose={close} title={item.name}>
          <div>
            <Item Icon={Flag} title="檢舉這則內容" desc="內容會即時隱藏，並交由管理員處理" onClick={() => setStep('report')} />
            <Item Icon={Ban} title="封鎖此人" desc="不再看見此人的內容，此人也不能回覆你" onClick={() => setStep('block')} />
          </div>
        </Sheet>
      )}
      {step === 'report' && (
        <Sheet open onClose={close} title="為甚麼檢舉？">
          <div>
            {cloud.REASONS.map((r) => <button key={r} disabled={busy} className="flex w-full items-center justify-between border-t hairline py-4 text-left text-t17 first:border-t-0" onClick={() => report(r)}>{r}<ChevronRight size={18} className="text-mute" /></button>)}
          </div>
          <p className="mt-3 text-t14 text-mute">檢舉是保密的，對方不會知道是誰提出。</p>
        </Sheet>
      )}
      {step === 'block' && (
        <Sheet open onClose={close} title={`封鎖「${item.name}」？`} footer={<div className="flex gap-2"><button className="btn-ghost flex-1" onClick={close}>取消</button><button className="btn-primary flex-1" onClick={block}>封鎖</button></div>}>
          <p className="text-t16 text-mute">對方不會收到通知。你可以在「設定與備份」解除封鎖。若內容違反公約，請同時檢舉。</p>
        </Sheet>
      )}
    </>
  );
}

/** 設定頁：封鎖名單、公約與聯絡方法 */
export function CommunitySettings() {
  const { state, updateSettings, notify } = useApp();
  const [pact, setPact] = useState(false);
  const { hidden = [], hiddenNames = {} } = state.settings;
  const undo = (id) => {
    updateSettings({ hidden: hidden.filter((x) => x !== id) });
    cloud.block(id, false).catch(() => {});
    notify('已解除封鎖');
  };
  return (
    <section className="card">
      <h2 className="mb-1 text-t19">同修與留言</h2>
      <button className="flex w-full items-center justify-between py-3.5 text-left text-t15" onClick={() => setPact(true)}>同修交流公約<ChevronRight size={18} className="text-mute" /></button>
      <div className="border-t hairline pt-3.5 text-t15">已封鎖的人</div>
      {!hidden.length ? <p className="mt-1 text-t13 text-mute">沒有封鎖任何人</p> : (
        <ul className="mt-1">
          {hidden.map((id) => <li key={id} className="flex items-center justify-between gap-3 py-1.5 text-t15"><span className="truncate">{hiddenNames[id] || '同修'}</span><button className="btn-ghost shrink-0 !py-2" onClick={() => undo(id)}>解除封鎖</button></li>)}
        </ul>
      )}
      {contact.email && <p className="mt-3 border-t hairline pt-3.5 text-t15">聯絡我們：<a className="underline" href={`mailto:${contact.email}`}>{contact.email}</a></p>}
      {pact && <Sheet open onClose={() => setPact(false)} title="同修交流公約"><Pact /></Sheet>}
    </section>
  );
}

/** 管理員專用：待處理檢舉。非管理員不會看見 */
export function AdminCard({ me, onChange }) {
  const { notify } = useApp();
  const [list, setList] = useState(null);
  const [out, setOut] = useState([]);
  const [open, setOpen] = useState(false);
  const [sure, setSure] = useState('');
  const load = () => Promise.all([cloud.openReports(), cloud.bans()]).then(([r, b]) => { setList(r); setOut(b); });
  useEffect(() => {
    setList(null);
    if (me) cloud.isAdmin().then((a) => a && load()).catch(() => {});
  }, [me?.uid]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!list) return null;
  const act = async (fn, done) => {
    try {
      await fn();
      await load();
      setSure('');
      notify(done);
      onChange();
    } catch {
      notify('未能處理，請稍後再試');
    }
  };
  const hours = (at) => Math.floor((Date.now() - at) / 3600000);
  return (
    <>
      <button className="card flex w-full items-center gap-3 text-left" onClick={() => setOpen(true)}>
        <Flag size={20} className="icon" /><span className="flex-1 text-t17 font-semibold">{list.length ? `有 ${list.length} 則檢舉待處理` : '沒有待處理的檢舉'}</span><ChevronRight size={18} className="text-mute" />
      </button>
      {open && (
        <Sheet open tall onClose={() => setOpen(false)} title="處理檢舉">
          {!list.length && <p className="py-5 text-center text-mute">全部已處理</p>}
          <ul className="space-y-4">
            {list.map((r) => (
              <li key={r.key} className="card">
                <div className={`text-t14 ${hours(r.at) >= 20 ? 'font-semibold text-[#B4553F]' : 'text-mute'}`}>{r.ids.length} 人檢舉：{r.reasons.join('、')}，{hours(r.at) ? `${hours(r.at)} 小時前` : '不足一小時前'}</div>
                {r.post ? <><div className="mt-2 text-t15 font-semibold">{r.post.name}</div><p className="mt-0.5 whitespace-pre-wrap break-words text-t16">{r.post.text}</p></> : <p className="mt-2 text-t16 text-mute">作者已刪除這則內容。</p>}
                {!r.post ? <button className="btn-ghost mt-3 w-full" onClick={() => act(() => cloud.settle(r, 'remove'), '已完成')}>完成</button> : sure === r.key ? (
                  <>
                    <p className="mt-3 text-t14">移除後不能復原。停止發表的帳戶可在下方恢復。</p>
                    <div className="mt-2 flex gap-2">
                      <button className="btn-ghost flex-1 !px-2" onClick={() => act(() => cloud.settle(r, 'remove'), '已移除內容')}>只移除內容</button>
                      <button className="btn-primary flex-1 !px-2" onClick={() => act(() => cloud.settle(r, 'ban'), '已移除內容，並停止該帳戶發表')}>移除並停止發表</button>
                    </div>
                  </>
                ) : (
                  <div className="mt-3 flex gap-2">
                    <button className="btn-ghost flex-1" onClick={() => act(() => cloud.settle(r, 'keep'), '已保留內容')}>沒有問題</button>
                    <button className="btn-primary flex-1" onClick={() => setSure(r.key)}>移除</button>
                  </div>
                )}
              </li>
            ))}
          </ul>
          {out.length > 0 && <h3 className="mt-7 text-t17">已停止發表的帳戶</h3>}
          {out.map((b) => <div key={b.id} className="flex items-center justify-between gap-3 py-2 text-t15"><span className="min-w-0 truncate">{b.name}<span className="ml-2 text-mute">{b.at && zhDate(dayKey(new Date(b.at)))}</span></span><button className="btn-ghost shrink-0 !py-2" onClick={() => act(() => cloud.unban(b.id), '已恢復')}>恢復</button></div>)}
        </Sheet>
      )}
    </>
  );
}
