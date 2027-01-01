import { useEffect, useState } from 'react';
import { Bookmark, Check, ChevronRight } from 'lucide-react';
import { useApp } from '../store/AppStore';
import PageHeader from '../components/PageHeader';
import WeekPractice, { practiceJoined } from '../components/WeekPractice';
import Segmented from '../components/Segmented';
import Sheet from '../components/Sheet';
import PLANS from '../data/plans';
import { dayKey } from '../lib/date';
import { zhDate } from '../lib/calendar';
import { planStatus } from '../lib/progress';

function PlanSheet({ plan, onClose }) {
  const { state, patch, go, notify } = useApp();
  if (!plan) return null;
  const today = dayKey();
  const rec = state.plans[plan.id];
  const s = planStatus(plan, rec);
  const active = rec && !rec.ended && !s.finished;
  const saved = state.savedPlans.includes(plan.id);
  const update = (r) => patch('plans', (all) => ({ ...all, [plan.id]: r }));
  const toggle = () => {
    const done = { ...rec.done };
    if (s.doneToday) delete done[today];
    else done[today] = true;
    update({ ...rec, done });
    if (!s.doneToday) notify(plan.kind === 'days' && s.count + 1 >= plan.n ? '計劃圓滿，隨喜功德' : '今日功課已完成，隨喜');
  };
  const steps = plan.steps.length > 1 ? plan.steps : null;
  return (
    <Sheet
      open
      tall
      onClose={onClose}
      eyebrow={`${plan.kind === 'lunar' ? '全年' : `${plan.n} 日`}，${plan.e}`}
      title={plan.t}
      footer={
        active && s.due ? (
          <button className={`w-full ${s.doneToday ? 'btn-ghost' : 'btn-primary'}`} onClick={toggle}>{s.doneToday ? <><Check size={18} /> 今日已完成</> : '完成今日功課'}</button>
        ) : active ? (
          <p className="text-center text-t15 text-mute">{s.next ? `下一次：${zhDate(s.next)}` : '今年的日子已經圓滿'}</p>
        ) : (
          <button className="btn-primary w-full" onClick={() => { update({ start: today, done: {} }); notify('已加入「我的計劃」'); }}>{s.finished ? '重新開始' : '開始計劃'}</button>
        )
      }
    >
      <p className="text-t16">{plan.intro}</p>
      {rec && (
        <div className="mt-5">
          <div className="flex justify-between text-t15"><span className="font-semibold">{s.finished ? '已圓滿' : rec.ended ? '已停止' : '進度'}</span><span className="num text-mute">{s.count} / {s.total}</span></div>
          <div className="fill mt-2 h-2 overflow-hidden rounded-full"><div className="h-full rounded-full bg-ink" style={{ width: `${s.total ? Math.min(100, (s.count / s.total) * 100) : 0}%` }} /></div>
        </div>
      )}
      {active && s.due && (
        <div className="fill mt-5 rounded-2xl p-4">
          <div className="text-t14 text-mute">今日功課{s.day && `，第 ${s.day} 日`}</div>
          <p className="mt-1 text-t17 font-semibold">{s.step}</p>
          {plan.open && <button className="btn mt-3 bg-card" onClick={() => go('scriptures', plan.id === 'heart' ? { ...plan.open, sectionIndex: (s.day - 1) % 9 } : plan.open)}>打開經文</button>}
        </div>
      )}
      {plan.every && (
        <>
          <h3 className="mt-6 text-t17">每日同時持守</h3>
          <ul className="mt-1 divide-y divide-line/10">
            {plan.every.map((x) => <li key={x} className="flex items-center gap-3 py-3 text-t16"><i className="h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />{x}</li>)}
          </ul>
        </>
      )}
      {steps && (
        <>
          <h3 className="mt-6 text-t17">內容</h3>
          <ol className="mt-1 divide-y divide-line/10">
            {steps.map((x, i) => <li key={x} className="flex gap-4 py-3 text-t16"><span className="num w-6 shrink-0 text-mute">{i + 1}</span>{x}</li>)}
          </ol>
          {plan.kind === 'days' && steps.length < plan.n && <p className="mt-2 text-t14 text-mute">以上內容依次重複，直至第 {plan.n} 日。</p>}
        </>
      )}
      <div className="mt-6 flex flex-wrap gap-2">
        <button className="btn-ghost" onClick={() => patch('savedPlans', (l) => (saved ? l.filter((x) => x !== plan.id) : [...l, plan.id]))}><Bookmark size={18} className="icon" fill={saved ? 'currentColor' : 'none'} /> {saved ? '已收藏' : '收藏'}</button>
        {active && <button className="btn-ghost" onClick={() => { update({ ...rec, ended: today }); notify('已停止計劃，記錄會保留'); }}>停止計劃</button>}
      </div>
    </Sheet>
  );
}

function PlanList({ list, onOpen }) {
  const { state } = useApp();
  return (
    <ul className="card divide-y divide-line/10 !py-1.5">
      {list.map((p) => {
        const rec = state.plans[p.id];
        const s = planStatus(p, rec);
        const on = rec && !rec.ended && !s.finished;
        return (
          <li key={p.id}>
            <button className="row !min-h-[68px]" onClick={() => onOpen(p.id)}>
              <span className="min-w-0 flex-1">
                <span className="block text-t17 font-semibold">{p.t}</span>
                <span className="text-t15 text-mute">{on ? (s.due ? (s.doneToday ? '今日已完成' : `今日：${s.step}`) : s.next ? `下一次：${zhDate(s.next)}` : '') : `${p.kind === 'lunar' ? '全年' : `${p.n} 日`}，${p.e}`}</span>
              </span>
              {on && <span className="num shrink-0 text-t15 text-mute">{s.count} / {s.total}</span>}
              <ChevronRight size={18} className="shrink-0 text-mute" />
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export default function Plans() {
  const { state, nav } = useApp();
  const rec = (p) => state.plans[p.id];
  const mine = PLANS.filter((p) => rec(p) && !rec(p).ended && !planStatus(p, rec(p)).finished);
  const practice = practiceJoined(state);
  const [tab, setTab] = useState(nav.payload?.tab || (mine.length || practice ? 'mine' : 'find'));
  const [open, setOpen] = useState(nav.payload?.id || null);
  useEffect(() => setOpen(nav.payload?.id || null), [nav.nonce]); // eslint-disable-line react-hooks/exhaustive-deps
  const groups = [...new Set(PLANS.map((p) => p.g))];
  const lists = { mine, saved: PLANS.filter((p) => state.savedPlans.includes(p.id)), done: PLANS.filter((p) => rec(p) && planStatus(p, rec(p)).finished) };
  const empty = { mine: '尚未開始計劃', saved: '尚未收藏計劃', done: '尚未完成計劃' };
  return (
    <div className="space-y-5">
      <PageHeader title="修行計劃" />
      <Segmented value={tab} onChange={setTab} options={[{ value: 'mine', label: '我的計劃' }, { value: 'find', label: '尋找計劃' }, { value: 'saved', label: '已收藏' }, { value: 'done', label: '已完成' }]} />
      {tab === 'find' ? groups.map((g) => (
        <section key={g}>
          <h2 className="mb-2.5 text-t19">{g}</h2>
          <PlanList list={PLANS.filter((p) => p.g === g)} onOpen={setOpen} />
        </section>
      )) : lists[tab].length ? <PlanList list={lists[tab]} onOpen={setOpen} /> : !(tab === 'mine' && practice) && (
        <div className="card py-10 text-center">
          <h2 className="text-t19">{empty[tab]}</h2>
          <p className="mt-1.5 text-t16 text-mute">選一個與自己相應的計劃，由今天的一小步開始。</p>
          <button className="btn-primary mt-5" onClick={() => setTab('find')}>尋找計劃</button>
        </div>
      )}
      {(tab === 'find' || (tab === 'mine' && practice)) && <WeekPractice />}
      <PlanSheet plan={PLANS.find((p) => p.id === open)} onClose={() => setOpen(null)} />
    </div>
  );
}
