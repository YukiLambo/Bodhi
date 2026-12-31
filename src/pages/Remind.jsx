import { useState } from 'react';
import { CalendarPlus } from 'lucide-react';
import { useApp } from '../store/AppStore';
import PageHeader from '../components/PageHeader';
import Toggle from '../components/Toggle';
import { askPermission, buildICS, nextReminder } from '../lib/reminders';
import { downloadText } from '../lib/share';

const GROUPS = [
  ['每日', [['verse', '每日一偈', '每天一則偈語'], ['morning', '早上禮佛', '三拜、發願'], ['evening', '晚上禮佛', '三拜、迴向']]],
  ['農曆佛日', [['half', '初一、十五', '前一晚提醒'], ['six', '六齋日', '前一晚提醒素食'], ['feast', '佛菩薩聖誕', '前一晚提醒，全年 27 個']]],
  ['法會與計劃', [['temple', '寺院法會', '前一晚提醒，以寺院公布為準'], ['plan', '修行計劃', '當日功課未完成時提醒']]],
];

export default function Remind() {
  const { state, patch, notify, back } = useApp();
  const [perm, setPerm] = useState('Notification' in window ? Notification.permission : 'unsupported');
  const r = state.reminders;
  const set = (k, p) => patch('reminders', (all) => ({ ...all, [k]: { ...all[k], ...p } }));
  const next = nextReminder(state);
  const flip = async (k, on) => {
    set(k, { on });
    if (on && perm === 'default') setPerm(await askPermission());
  };
  const save = () => {
    const { text, count } = buildICS(state);
    if (!count) return notify('請先開啟至少一項提醒');
    downloadText(text, '菩提提醒.ics', 'text/calendar;charset=utf-8');
    notify('請打開檔案，加入手機日曆');
  };
  return (
    <div className="space-y-4">
      <PageHeader title="禮佛提醒" onBack={() => back('mine')} />
      <section className="card">
        <p className="eyebrow">下一次提醒</p>
        <p className="mt-0.5 text-[22px] font-bold">{next ? next.label : '未有提醒'}</p>
        <p className="line-clamp-2 text-[16px] text-mute">{next ? next.title : '開啟下方任何一項即可'}</p>
      </section>
      {GROUPS.map(([g, rows]) => (
        <section key={g} className="card !pb-2">
          <h2 className="text-[19px]">{g}</h2>
          <div className="divide-y divide-line/10">
            {rows.map(([k, t, s]) => (
              <div key={k} className="flex items-center gap-3 py-2.5">
                <div className="min-w-0 flex-1"><div className="text-[17px] font-semibold">{t}</div><div className="text-[15px] text-mute">{s}</div></div>
                {r[k].on && <input type="time" aria-label={`${t}的時間`} value={r[k].time} onChange={(e) => e.target.value && set(k, { time: e.target.value })} className="fill num h-11 rounded-xl px-2 text-[16px]" />}
                <Toggle on={r[k].on} onChange={(on) => flip(k, on)} label={t} />
              </div>
            ))}
          </div>
        </section>
      ))}
      <section className="card">
        <h2 className="text-[19px]">沒有打開 App 時</h2>
        <p className="mt-1 text-[16px] text-mute">App 內的提醒只在打開期間顯示。加入手機日曆後，即使沒有打開 App，手機亦會提醒你。更改時間後，請重新加入一次。修行計劃的提醒只在 App 內顯示。</p>
        <button className="btn-primary mt-4 w-full" onClick={save}><CalendarPlus size={19} className="icon" /> 加入手機日曆</button>
        {perm === 'denied' && <p className="mt-3 text-[15px] text-mute">此裝置已封鎖通知，可在瀏覽器設定中重新允許。</p>}
      </section>
    </div>
  );
}
