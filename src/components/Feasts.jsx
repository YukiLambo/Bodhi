import { Bell, ChevronRight } from 'lucide-react';
import { useApp } from '../store/AppStore';
import Sheet from './Sheet';
import RITES from '../data/rites';
import { upcoming } from '../lib/calendar';

/** 一個節日或法會的介紹 */
export function RiteSheet({ id, onClose }) {
  const { go } = useApp();
  const r = RITES.find((x) => x.id === id);
  if (!r) return null;
  return (
    <Sheet open onClose={onClose} eyebrow={r.when || '日期由各寺公布'} title={r.t}>
      <p className="text-t17 font-semibold">{r.s}</p>
      <p className="mt-3 text-t16">{r.about}</p>
      <button className="fill mt-5 flex w-full items-center gap-3 rounded-2xl p-4 text-left" onClick={() => { onClose(); go('scriptures', { canon: { w: r.w, j: r.j || 1 } }); }}>
        <span className="flex-1"><span className="block text-t14 text-mute">相關典籍</span><span className="text-t17 font-semibold">{r.wt}</span></span>
        <ChevronRight size={20} className="shrink-0 text-mute" />
      </button>
      <p className="mt-4 text-t14 text-mute">{r.when ? '各寺舉行法會的日子或有前後，' : '舉行日期與登記方法，'}以寺院公布為準。</p>
    </Sheet>
  );
}

/** 佛日一覽：接下來的佛日，以及沒有固定日期的傳統法會 */
export function FeastSheet({ from, onClose, onPick, onRite }) {
  const { go } = useApp();
  return (
    <Sheet open tall onClose={onClose} title="佛日一覽">
      <button className="btn-ghost" onClick={() => { onClose(); go('remind'); }}><Bell size={18} className="icon" /> 設定提醒</button>
      <ul className="mt-2 divide-y divide-line/10">
        {upcoming(from, 8).map((x) => (
          <li key={x.k + x.t}>
            <button className="row" onClick={() => onPick(x.k)}>
              <span className="w-[54px] shrink-0 text-center"><span className="block text-t13 text-mute">{+x.k.slice(5, 7)} 月</span><span className="num block text-t22 font-bold leading-tight">{+x.k.slice(8)}</span></span>
              <span className="min-w-0 flex-1"><span className="block text-t17 font-semibold">{x.t}</span><span className="text-t15 text-mute">農曆{x.lunar}</span></span>
            </button>
          </li>
        ))}
      </ul>
      <h3 className="mt-6 text-t19">認識傳統法會</h3>
      <p className="mt-1 text-t15 text-mute">以下法會沒有固定日期，由各寺自行擇日，以寺院公布為準。</p>
      <ul className="mt-1 divide-y divide-line/10">
        {RITES.filter((r) => !r.when).map((r) => (
          <li key={r.id}>
            <button className="row" onClick={() => onRite(r.id)}>
              <span className="min-w-0 flex-1"><span className="block text-t17 font-semibold">{r.t}</span><span className="text-t15 text-mute">{r.s}</span></span>
              <ChevronRight size={20} className="shrink-0 text-mute" />
            </button>
          </li>
        ))}
      </ul>
    </Sheet>
  );
}
