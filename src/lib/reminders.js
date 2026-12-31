import { useEffect } from 'react';
import { dayKey } from './date';
import { addDay, dayInfo, inRange, zhDate } from './calendar';
import { activePlans, planStatus } from './progress';
import { verseOf } from './verse';

const WINDOW = 3 * 60; // 過了時間三小時內開啟 App，仍會補回提示
const minutes = (t) => +t.slice(0, 2) * 60 + +t.slice(3);

/** 某日應有的提醒，依時間排列 */
export function remindersOn(state, day) {
  const r = state.reminders;
  const out = [];
  const add = (key, title, body) => r[key].on && out.push({ key, time: r[key].time, title, body });
  add('verse', '每日一偈', verseOf(day).text);
  add('morning', '早上禮佛', '三拜、發願');
  add('evening', '晚上禮佛', '三拜、迴向');
  const eve = dayInfo(addDay(day, 1));
  const find = (kind) => eve.items.filter((x) => x.kind === kind && x.first !== false);
  find('feast').forEach((x) => add('feast', `明日是${x.t}`, x.s));
  find('half').forEach(() => add('half', `明日是農曆${eve.lunar}`, '宜素食、上香、禮佛'));
  find('six').forEach(() => add('six', '明日是六齋日', '宜素食'));
  find('temple').forEach((x) => add('temple', `明日：${x.t}`, x.s));
  const left = activePlans(state).filter((p) => {
    const s = planStatus(p, state.plans[p.id], day);
    return s.due && !s.doneToday;
  });
  if (left.length) add('plan', '今日功課尚未完成', left.map((p) => p.t).join('、'));
  return out.sort((a, b) => a.time.localeCompare(b.time));
}

export function nextReminder(state) {
  const now = new Date();
  const t = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const today = dayKey(now);
  for (let i = 0; i < 60; i++) {
    const day = addDay(today, i);
    const hit = remindersOn(state, day).find((x) => i || x.time > t);
    if (hit) return { ...hit, day, label: `${i === 0 ? '今日' : i === 1 ? '明日' : zhDate(day)} ${hit.time}` };
  }
  return null;
}

async function push(title, body) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  const reg = await navigator.serviceWorker?.getRegistration();
  const opt = { body, icon: './icons/icon-192.png', tag: title };
  if (reg) reg.showNotification(title, opt);
  else new Notification(title, opt);
}

export const askPermission = async () => ('Notification' in window ? Notification.requestPermission() : 'unsupported');

/** App 開啟期間每半分鐘檢查一次；App 關閉時由手機日曆負責 */
export function useReminders({ state, patch, notify }) {
  useEffect(() => {
    const check = () => {
      const now = new Date();
      const today = dayKey(now);
      const m = now.getHours() * 60 + now.getMinutes();
      const due = remindersOn(state, today).filter((x) => {
        const d = m - minutes(x.time);
        return d >= 0 && d < WINDOW && state.reminded[`${x.key}:${x.title}`] !== today;
      });
      if (!due.length) return;
      patch('reminded', (r) => {
        const keep = Object.fromEntries(Object.entries(r).filter(([, d]) => d === today));
        due.forEach((x) => (keep[`${x.key}:${x.title}`] = today));
        return keep;
      });
      due.forEach((x) => push(x.title, x.body).catch(() => {}));
      notify(due.length > 1 ? `${due[0].title}，另有 ${due.length - 1} 項提醒` : due[0].title, { duration: 5000 });
    };
    const first = setTimeout(check, 1500);
    const id = setInterval(check, 30000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [state, patch, notify]);
}

/* ───────── 匯出手機日曆（.ics）───────── */
const esc = (s) => s.replace(/([,;\\])/g, '\\$1').replace(/\n/g, '\\n');
const fold = (line) => {
  // 每行不得超過 75 位元組
  const enc = new TextEncoder();
  let out = '';
  let size = 0;
  for (const ch of line) {
    const n = enc.encode(ch).length;
    if (size + n > 73) {
      out += '\r\n ';
      size = 1;
    }
    out += ch;
    size += n;
  }
  return out;
};

export function buildICS(state, from = dayKey()) {
  const r = state.reminders;
  const stamp = `${new Date().toISOString().slice(0, 19).replace(/[-:]/g, '')}Z`;
  const d8 = (k) => k.replace(/-/g, '');
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Bodhi//Buddhist Reminders//ZH', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:菩提 Bodhi'];
  let n = 0;
  const event = (uid, title, body, lines, trigger) => {
    n++;
    L.push('BEGIN:VEVENT', `UID:${uid}@bodhi`, `DTSTAMP:${stamp}`, ...lines, `SUMMARY:${esc(title)}`, `DESCRIPTION:${esc(body)}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(title)}`, `TRIGGER:${trigger}`, 'END:VALARM', 'END:VEVENT');
  };
  for (const [key, title, body] of [['verse', '每日一偈', '打開菩提 Bodhi，讀今日的偈語'], ['morning', '早上禮佛', '三拜、發願'], ['evening', '晚上禮佛', '三拜、迴向']])
    if (r[key].on) event(`daily-${key}`, title, body, [`DTSTART:${d8(from)}T${r[key].time.replace(':', '')}00`, 'DURATION:PT10M', 'RRULE:FREQ=DAILY'], 'PT0M');
  for (let k = from; inRange(k); k = addDay(k, 1)) {
    const f = dayInfo(k);
    f.items.forEach((x, i) => {
      if (!r[x.kind].on || x.first === false) return;
      const before = 24 * 60 - minutes(r[x.kind].time); // 前一晚
      event(`${k}-${x.kind}-${i}`, x.kind === 'half' ? `農曆${f.lunar}` : x.t, x.s, [`DTSTART;VALUE=DATE:${d8(k)}`, `DTEND;VALUE=DATE:${d8(addDay(k, 1))}`, 'TRANSP:TRANSPARENT'], `-PT${before}M`);
    });
  }
  L.push('END:VCALENDAR');
  return { text: `${L.map(fold).join('\r\n')}\r\n`, count: n };
}
