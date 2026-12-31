/**
 * 佛教日曆。農曆月份以天文朔日表推算，不用瀏覽器的 Intl（2027 年正月會差一日）。
 * 涵蓋 2026-12-09 至 2028-01-25；範圍以外不顯示農曆。
 */
const MONTHS = [["2026-12-09", 11, 30], ["2027-01-08", 12, 29], ["2027-02-06", 1, 30], ["2027-03-08", 2, 30], ["2027-04-07", 3, 29], ["2027-05-06", 4, 30], ["2027-06-05", 5, 29], ["2027-07-04", 6, 29], ["2027-08-02", 7, 30], ["2027-09-01", 8, 29], ["2027-09-30", 9, 29], ["2027-10-29", 10, 30], ["2027-11-28", 11, 30], ["2027-12-28", 12, 29]];
const LAST = '2028-01-25';
const NAMES = ["", "正月", "二月", "三月", "四月", "五月", "六月", "七月", "八月", "九月", "十月", "十一月", "十二月"];
const FEAST = {"1-1": "彌勒菩薩聖誕", "1-6": "定光佛聖誕", "2-8": "釋迦牟尼佛出家日", "2-15": "釋迦牟尼佛涅槃日", "2-19": "觀世音菩薩聖誕", "2-21": "普賢菩薩聖誕", "3-16": "準提菩薩聖誕", "4-4": "文殊菩薩聖誕", "4-8": "佛誕（浴佛節）", "4-15": "衞塞節（佛吉祥日）", "4-28": "藥王菩薩聖誕", "5-13": "伽藍菩薩聖誕", "6-3": "韋馱菩薩聖誕", "6-19": "觀世音菩薩成道日", "7-13": "大勢至菩薩聖誕", "7-15": "盂蘭盆節（佛歡喜日）", "7-24": "龍樹菩薩聖誕", "7-30": "地藏菩薩聖誕", "8-15": "月光菩薩聖誕", "8-22": "燃燈佛聖誕", "9-19": "觀世音菩薩出家日", "9-30": "藥師佛聖誕", "10-5": "達摩祖師聖誕", "11-17": "阿彌陀佛聖誕", "11-19": "日光菩薩聖誕", "12-8": "釋迦牟尼佛成道日（臘八）", "12-29": "華嚴菩薩聖誕"};
// 寺院活動，以寺院公布為準（2026-12-31 整理自慈山寺及荃灣西方寺網站）
const TEMPLE = [{"s": "2026-12-31", "e": "2027-01-15", "n": "元旦供萬燈", "w": "慈山寺", "t": "09:00–18:00", "r": ""}, {"s": "2027-01-08", "e": "2027-01-14", "n": "大佛頂首楞嚴七法會", "w": "荃灣西方寺", "t": "", "r": ""}, {"s": "2027-01-09", "e": "2027-01-09", "n": "禪一", "w": "慈山寺", "t": "09:00–15:45", "r": "報名已截止"}, {"s": "2027-01-15", "e": "2027-01-15", "n": "臘八慈粥", "w": "慈山寺", "t": "09:00–18:00", "r": ""}, {"s": "2027-01-23", "e": "2027-01-23", "n": "常住法師專題講座", "w": "慈山寺", "t": "14:00–16:00", "r": ""}, {"s": "2027-02-06", "e": "2027-02-12", "n": "新春花供禮佛日", "w": "慈山寺", "t": "", "r": ""}, {"s": "2027-02-06", "e": "2027-02-06", "n": "新春如意福慧燈", "w": "荃灣西方寺", "t": "", "r": "供至農曆二月廿九日"}, {"s": "2027-02-27", "e": "2027-02-27", "n": "佛一（年內多場，首日）", "w": "慈山寺", "t": "09:00", "r": ""}, {"s": "2027-03-13", "e": "2027-03-13", "n": "八關齋戒（年內多場，首日）", "w": "慈山寺", "t": "09:00", "r": ""}];

const DAY = 864e5;
const at = (k) => Date.parse(`${k}T00:00:00Z`);
const iso = (t) => new Date(t).toISOString().slice(0, 10);
const DIG = '一二三四五六七八九十';
const dayName = (d) => (d <= 10 ? `初${DIG[d - 1]}` : d < 20 ? `十${DIG[d - 11]}` : d === 20 ? '二十' : d < 30 ? `廿${DIG[d - 21]}` : '三十');

export const inRange = (k) => k >= MONTHS[0][0] && k <= LAST;
export const addDay = (k, n) => iso(at(k) + n * DAY);

/** 某日的農曆與佛日。items：feast 佛菩薩聖誕、half 初一十五、six 六齋日、temple 寺院法會 */
export function dayInfo(k) {
  if (!inRange(k)) return { lunar: '', short: '', items: [], special: false, mark: false };
  const t = at(k);
  let row = MONTHS[0];
  for (const x of MONTHS) if (at(x[0]) <= t) row = x;
  const [first, m, n] = row;
  const d = Math.round((t - at(first)) / DAY) + 1;
  const items = [];
  const feast = FEAST[`${m}-${d}`];
  if (feast) items.push({ kind: 'feast', t: feast, s: '宜禮佛、誦經、迴向' });
  if (n === 29 && d === 29 && FEAST[`${m}-30`]) items.push({ kind: 'feast', t: FEAST[`${m}-30`], s: '本月只有廿九日，故提前一日' });
  const six = (n === 30 ? [8, 14, 15, 23, 29, 30] : [8, 14, 15, 23, 28, 29]).includes(d);
  const half = d === 1 || d === 15;
  if (half) items.push({ kind: 'half', t: d === 1 ? '初一禮佛日' : '十五禮佛日', s: '宜素食、上香、禮佛' });
  if (six) items.push({ kind: 'six', t: '六齋日', s: '宜素食，可受持八關齋戒' });
  for (const x of TEMPLE)
    if (k >= x.s && k <= x.e) items.push({ kind: 'temple', t: x.n, s: `${x.w}${x.t && `，${x.t}`}${x.r && `，${x.r}`}。以寺院公布為準`, first: x.s === k });
  return {
    lunar: NAMES[m] + dayName(d),
    short: d === 1 ? NAMES[m] : dayName(d),
    items,
    half,
    six,
    special: half || six,
    mark: items.some((x) => x.kind === 'feast' || (x.kind === 'temple' && x.first)),
  };
}

/** 由 from 的翌日起，列出接下來的佛日 */
export function upcoming(from, count, kinds = ['feast', 'half', 'temple']) {
  const out = [];
  for (let k = addDay(from, 1); inRange(k) && out.length < count; k = addDay(k, 1)) {
    const f = dayInfo(k);
    for (const x of f.items) if (kinds.includes(x.kind) && x.first !== false && out.length < count) out.push({ ...x, k, lunar: f.lunar });
  }
  return out;
}

export const daysBetween = (a, b) => Math.round((at(b) - at(a)) / DAY);
export const zhDate = (k) => `${+k.slice(5, 7)} 月 ${+k.slice(8)} 日`;
