import { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { useApp } from '../store/AppStore';
import PageHeader from '../components/PageHeader';
import Segmented from '../components/Segmented';
import { FUNDS, OPEN, TEMPLE } from '../data/funds';
import { dayInfo, zhDate } from '../lib/calendar';
import { dayKey } from '../lib/date';

const TITLES = { home: '布施護持', pick: '指定項目', form: '填寫護持資料', pay: '付款予觀音寺', done: '護持完成', log: '布施記錄' };
const when = (f) => (f.date ? `${zhDate(f.date)}，農曆${dayInfo(f.date).lunar}` : '全年，隨時可護持');

const Row = ({ title, sub, onClick, tag }) => (
  <button className="row !min-h-[66px]" onClick={onClick}>
    <span className="min-w-0 flex-1"><span className="block text-[17px] font-semibold">{title}</span>{sub && <span className="text-[15px] text-mute">{sub}</span>}</span>
    {tag && <span className="chip shrink-0">{tag}</span>}
    <ChevronRight size={18} className="shrink-0 text-mute" />
  </button>
);
const Pick = ({ on, children, ...p }) => <button aria-pressed={on} className={`btn ${on ? 'bg-ink text-bg' : 'fill'}`} {...p}>{children}</button>;

export default function Give() {
  const { nav, back, state, patch } = useApp();
  const start = nav.payload?.ev;
  const [step, setStep] = useState(start ? 'pick' : 'home');
  const [ev, setEv] = useState(start || 'gy');
  const [item, setItem] = useState(null); // null 為隨喜護持
  const [amt, setAmt] = useState('');
  const [who, setWho] = useState('');
  const [to, setTo] = useState('一切眾生');
  const fund = FUNDS.find((f) => f.id === ev);
  const amount = Number(amt) || 0;
  const move = (s) => {
    setStep(s);
    window.scrollTo({ top: 0 });
  };
  const prev = { pick: 'home', form: item ? 'pick' : 'home', pay: 'form', done: 'home', log: 'home' }[step];
  const what = item ? `${fund.t}　${item.t}` : '隨喜護持';
  const finish = () => {
    patch('gives', (g) => [{ what, amount, to, who: who.trim() || '無名氏', at: dayKey(), sample: !OPEN }, ...g]);
    move('done');
  };

  return (
    <div className="space-y-4">
      <PageHeader title={TITLES[step]} onBack={() => (prev ? move(prev) : back('mine'))} />
      {!OPEN && <p className="fill rounded-2xl px-4 py-3 text-[15px]">籌備中，尚未開放護持。以下為示範內容，寺院資料、項目及金額有待寺方確認。</p>}

      {step === 'home' && (
        <>
          <section className="card">
            <h2 className="text-[21px]">{TEMPLE.name}</h2>
            <p className="mt-1 text-[16px] text-mute">隨喜一分，成就一份善緣。</p>
            <div className="mt-2 divide-y divide-line/10">
              <Row title="隨喜護持" sub="由寺方靈活運用" onClick={() => { setItem(null); setAmt(''); move('form'); }} />
              <Row title="指定項目" sub="選擇法會與用途" onClick={() => move('pick')} />
            </div>
          </section>
          <section className="card">
            <h2 className="text-[19px]">法會護持</h2>
            <div className="mt-1 divide-y divide-line/10">
              {FUNDS.filter((f) => f.date).map((f) => <Row key={f.id} title={f.t} sub={when(f)} onClick={() => { setEv(f.id); move('pick'); }} />)}
            </div>
          </section>
          <button className="btn-ghost w-full" onClick={() => move('log')}>布施記錄</button>
        </>
      )}

      {step === 'pick' && (
        <>
          <Segmented value={ev} onChange={setEv} options={FUNDS.map((f) => ({ value: f.id, label: f.t }))} />
          <section className="card">
            <h2 className="text-[19px]">{fund.t}</h2>
            <p className="text-[15px] text-mute">{when(fund)}</p>
            <div className="mt-1 divide-y divide-line/10">
              {fund.items.map((x) => <Row key={x.t} title={x.t} sub={x.s} tag={x.fee ? '法事費用' : '捐款'} onClick={() => { setItem(x); setAmt(''); move('form'); }} />)}
            </div>
          </section>
          <p className="px-1 text-[14px] text-mute">「捐款」可向寺方索取收據。「法事費用」一般不可用作申請扣稅。</p>
        </>
      )}

      {step === 'form' && (
        <section className="card space-y-6">
          <h2 className="text-[19px]">{what}</h2>
          <div>
            <label htmlFor="amt" className="text-[15px] font-semibold">金額（港元）</label>
            <input id="amt" inputMode="numeric" className="field num mt-2 !text-[26px] font-bold" placeholder="0" value={amt} onChange={(e) => setAmt(e.target.value.replace(/\D/g, '').replace(/^0+/, '').slice(0, 7))} />
            <div className="mt-2 grid grid-cols-4 gap-2">{['100', '300', '500', '1000'].map((n) => <Pick key={n} on={amt === n} onClick={() => setAmt(n)}>${n}</Pick>)}</div>
          </div>
          <div>
            <label htmlFor="who" className="text-[15px] font-semibold">功德芳名</label>
            <input id="who" className="field mt-2" maxLength={30} placeholder="可留空，以無名氏護持" value={who} onChange={(e) => setWho(e.target.value)} />
          </div>
          <div>
            <div className="text-[15px] font-semibold">功德迴向</div>
            <div className="mt-2 grid grid-cols-3 gap-2">{['一切眾生', '家人', '先人'].map((t) => <Pick key={t} on={to === t} onClick={() => setTo(t)}>{t}</Pick>)}</div>
          </div>
          <button className="btn-primary w-full disabled:opacity-40" disabled={!amount} onClick={() => move('pay')}>{amount ? '下一步' : '請輸入金額'}</button>
        </section>
      )}

      {step === 'pay' && (
        <section className="card">
          <p className="text-[16px] text-mute">{what}</p>
          <p className="num text-[34px] font-bold">${amount.toLocaleString()}</p>
          <div className="fill mt-4 grid h-44 place-content-center rounded-2xl text-center"><b className="text-[17px]">轉數快二維碼</b><span className="text-[15px] text-mute">{TEMPLE.fps || '待寺方提供'}</span></div>
          <p className="mt-4 text-[15px]">款項直接存入寺院戶口，本 App 不會經手任何金錢。</p>
          <dl className="mt-3 divide-y divide-line/10 text-[16px]">
            {[['收款人', TEMPLE.legal || '待寺方提供'], ['付款備註', what], ['收據', TEMPLE.receipt || '由寺方發出']].map(([a, b]) => <div key={a} className="flex justify-between gap-4 py-3"><dt className="shrink-0 text-mute">{a}</dt><dd className="text-right">{b}</dd></div>)}
          </dl>
          <button className="btn-primary mt-4 w-full" onClick={finish}>{OPEN ? '我已完成付款' : '看示範完成頁'}</button>
        </section>
      )}

      {step === 'done' && (
        <section className="card py-10 text-center">
          <h2 className="text-[24px]">隨喜功德</h2>
          <p className="mt-2 text-[16px] text-mute">功德迴向{to}。{OPEN ? '收款及收據由寺方確認。' : '這是示範，沒有付款。'}</p>
          <p className="sutra mt-7 text-[19px]">願以此功德，普及於一切，<br />我等與眾生，皆共成佛道。</p>
          <div className="mt-8 grid gap-2"><button className="btn-primary" onClick={() => move('log')}>查看布施記錄</button><button className="btn-ghost" onClick={() => move('home')}>返回布施首頁</button></div>
        </section>
      )}

      {step === 'log' && (state.gives.length ? (
        <ul className="card divide-y divide-line/10 !py-1.5">
          {state.gives.map((g, i) => (
            <li key={i} className="py-4">
              <div className="flex justify-between gap-3 text-[17px] font-semibold"><span>{g.what}</span><span className="num">${g.amount.toLocaleString()}</span></div>
              <p className="mt-0.5 text-[15px] text-mute">{g.who}，迴向{g.to}，{zhDate(g.at)}</p>
              <p className="text-[15px] text-mute">{g.sample ? '示範記錄，沒有付款' : '待寺方確認收款'}</p>
            </li>
          ))}
        </ul>
      ) : <p className="card py-10 text-center text-[16px] text-mute">尚未有布施記錄</p>)}
    </div>
  );
}
