/*
 * 成就徽章繪圖：全部紋樣由此程式以向量繪出，同一圖形輸出兩套外觀。
 *   light  礦物色平塗，配暖金外觀
 *   dark   金線刺繡，配夜金外觀
 * 執行：node scripts/art/badges.cjs [輸出資料夾] [只繪某幾枚，以逗號分隔]
 * 需要 playwright（Chromium）。輸出 public/badges/{light,dark}/<id>.webp
 */
const fs = require('fs');
const path = require('path');

/* ── 基本圖形 ── */
const f = (c, d, o = {}) => ({ c, d, ...o }); // 填色加描邊
const l = (d, o = {}) => ({ line: 1, d, w: 1.5, ...o }); // 只有線
const rope = (c, d, w = 4) => ({ rope: 1, c, d, w }); // 有描邊的粗線
const g = (t, kids) => ({ t, kids });
const dot = (x, y, r, c) => f(c, circ(x, y, r), { ow: 0.9 });
const circ = (x, y, r) => `M${x - r} ${y}A${r} ${r} 0 1 1 ${x + r} ${y}A${r} ${r} 0 1 1 ${x - r} ${y}Z`;
const around = (n, r, draw, from = 0) => Array.from({ length: n }, (_, i) => g(`rotate(${from + (360 / n) * i}) translate(0 ${-r})`, [draw(i)].flat()));
const mir = (...k) => [g('', k), g('scale(-1 1)', k)];
const at = (x, y, k, r = 0) => g(`translate(${x} ${y}) rotate(${r})`, [k].flat());
// 花瓣：尖瓣與圓瓣，由原點向上
const pet = (w, h) => `M0 0C${-w * 0.9} ${-h * 0.12} ${-w * 1.25} ${-h * 0.6} ${-w * 0.42} ${-h * 0.83}Q${-w * 0.1} ${-h * 0.91} 0 ${-h}Q${w * 0.1} ${-h * 0.91} ${w * 0.42} ${-h * 0.83}C${w * 1.25} ${-h * 0.6} ${w * 0.9} ${-h * 0.12} 0 0Z`;
const rnd = (w, h) => `M0 0C${-w * 0.7} ${-h * 0.3} ${-w * 1.3} ${-h} 0 ${-h}C${w * 1.3} ${-h} ${w * 0.7} ${-h * 0.3} 0 0Z`;
const slim = (w, h, b = 0) => `M0 0C${-w + b} ${-h * 0.35} ${-w * 0.8 + b} ${-h * 0.75} ${b * 1.6} ${-h}C${w * 0.9 + b} ${-h * 0.7} ${w + b} ${-h * 0.3} 0 0Z`;
const spiral = (x, y, r, s = 1) => `M${x - s * r} ${y}A${r} ${r} 0 0 ${s > 0 ? 1 : 0} ${x + s * r * 0.9} ${y}A${r * 0.72} ${r * 0.72} 0 0 ${s > 0 ? 1 : 0} ${x - s * r * 0.45} ${y}A${r * 0.45} ${r * 0.45} 0 0 ${s > 0 ? 1 : 0} ${x + s * r * 0.35} ${y - r * 0.05}`;
const box = (r, c, h = r) => `M${c - r} ${-h}H${r - c}Q${r - c} ${c - h} ${r} ${c - h}V${h - c}Q${r - c} ${h - c} ${r - c} ${h}H${c - r}Q${c - r} ${h - c} ${-r} ${h - c}V${c - h}Q${c - r} ${c - h} ${c - r} ${-h}Z`;

/* 外框：n 瓣，每瓣可為 o 圓、y 火焰尖、p 桃尖；R 瓣尖半徑，v 凹位半徑 */
function lobes(n, R, v, kinds) {
  const h = Math.PI / n;
  const P = (a, r) => [Math.sin(a) * r, -Math.cos(a) * r];
  let d = '';
  for (let i = 0; i < n; i++) {
    const a = 2 * h * i;
    const k = kinds[i % kinds.length];
    const r = Array.isArray(R) ? R[i % R.length] : R;
    const q = (x, y) => { const c = Math.cos(a), s = Math.sin(a); return `${(x * c - y * s).toFixed(2)} ${(x * s + y * c).toFixed(2)}`; };
    const V = P(-h, v);
    if (!i) d += `M${q(...V)}`;
    const w = -V[0];
    const c1 = k === 'o' ? [-w * 1.28, V[1] - (r + V[1]) * 0.62] : k === 'y' ? [-w * 1.2, V[1] - (r + V[1]) * 0.72] : [-w * 1.12, V[1] - (r + V[1]) * 0.5];
    const c2 = k === 'o' ? [-w * 0.72, -r] : k === 'y' ? [-w * 0.24, -r * 0.86] : [-w * 0.42, -r * 0.84];
    d += `C${q(...c1)} ${q(...c2)} ${q(0, -r)}C${q(-c2[0], c2[1])} ${q(-c1[0], c1[1])} ${q(w, V[1])}`;
  }
  return d + 'Z';
}
const frames = {
  quad: (s) => lobes(4, 57 * s, 41 * s, 'o'),
  ogee: (s) => lobes(4, 59 * s, 40 * s, 'y'),
  mix: (s) => lobes(4, [59 * s, 56 * s], 39 * s, 'yo'),
  five: (s) => lobes(5, 58 * s, 46 * s, 'y'),
  six: (s) => lobes(6, 57 * s, 47 * s, 'o'),
  sixp: (s) => lobes(6, 59 * s, 45 * s, 'y'),
  oct: (s) => lobes(8, 57 * s, 49 * s, 'o'),
  octp: (s) => lobes(8, 59 * s, 46 * s, 'p'),
  star: (s) => lobes(8, [59 * s, 54 * s], 45 * s, 'yo'),
  twelve: (s) => lobes(12, 57 * s, 51.5 * s, 'o'),
  round: (s) => circ(0, 0, 54 * s),
  tile: (s) => box(49 * s, 10 * s),
  tall: (s) => lobes(4, [59 * s, 48 * s], 42 * s, 'yo'),
};
// 多瓣尖框按比例內縮；其餘由內框向外擴出等寬色帶
const frame = (k, cols) => {
  if (['five', 'sixp', 'octp', 'star'].includes(k)) return cols.map((c, i) => f(c, frames[k]([1, cols.length > 2 ? 0.88 : 0.85, 0.78][i]), { ow: i ? 1.3 : 2 }));
  const bands = cols.length > 2 ? [7, 4.5] : [7.5];
  const base = (k === 'ogee' || k === 'mix' || k === 'tall' ? 0.92 : 1) * (57 - bands.reduce((x, y) => x + y) - 1) / 57;
  const d = frames[k](base);
  return [...bands.map((_, i) => ({ band: 1, tip: bands.length > 1 && 'ogee mix tall'.includes(k), c: cols[i], d, w: 2 * bands.slice(i).reduce((x, y) => x + y) })), f(cols[cols.length - 1], d)];
};
const fan = (c, w, h, y, angs) => angs.map((a) => at(0, y, f(c, pet(w, h)), a));
const ros = (n, w, h, c, from = 0, r = 0, fn = pet) => around(n, r, () => f(c, fn(w, h)), from);

/* ── 紋樣 ── */
const lotus = (y, k, a, b, c) => [
  ...fan(a, 9 * k, 36 * k, y, [-78, 78]), ...fan(b, 10 * k, 38 * k, y, [-52, 52]), ...fan(a, 10 * k, 40 * k, y, [-27, 27]),
  ...fan(c, 11 * k, 42 * k, y, [0]), ...fan(b, 7.5 * k, 26 * k, y, [-40, 40]), ...fan(a, 7.5 * k, 27 * k, y, [-16, 16]), ...fan(b, 6 * k, 19 * k, y, [0]),
];
const blob = (c, pts) => [...pts.map(([x, y, r]) => f(c, circ(x, y, r), { ow: 1.5 })), ...pts.map(([x, y, r]) => f(c, circ(x, y, r - 0.5), { ow: 0 }))];
const cloud = (c, k = 1) => [...blob(c, [[-20, 5, 9], [-9, -4, 11], [7, -8, 12], [20, 3, 9.5], [0, 5, 11]].map((p) => p.map((v) => v * k))),
  l(spiral(-9 * k, -3 * k, 7 * k)), l(spiral(8 * k, -7 * k, 8 * k, -1)), l(spiral(-20 * k, 6 * k, 5 * k)), l(spiral(20 * k, 4 * k, 5.5 * k, -1)), l(`M${-14 * k} ${11 * k}Q0 ${5 * k} ${14 * k} ${11 * k}`)];
const leaf = (c, w, h, b = 0) => [f(c, slim(w, h, b)), l(`M0 ${-h * 0.12}Q${b} ${-h * 0.45} ${b * 1.3} ${-h * 0.78}`, { w: 1 })];
const bodhi = (c, k = 1) => [f(c, `M0 ${24 * k}C${-9 * k} ${16 * k} ${-30 * k} ${12 * k} ${-27 * k} ${-8 * k}C${-24 * k} ${-24 * k} ${-7 * k} ${-24 * k} 0 ${-15 * k}C${7 * k} ${-24 * k} ${24 * k} ${-24 * k} ${27 * k} ${-8 * k}C${30 * k} ${12 * k} ${9 * k} ${16 * k} 0 ${24 * k}Z`)];
const ruyi = (c, k = 1, inn) => [f(c, `M0 ${10 * k}C${-6 * k} ${4 * k} ${-17 * k} ${9 * k} ${-18 * k} ${-1 * k}C${-18 * k} ${-9 * k} ${-9 * k} ${-10 * k} ${-8 * k} ${-5 * k}C${-10 * k} ${-16 * k} ${-4 * k} ${-17 * k} 0 ${-21 * k}C${4 * k} ${-17 * k} ${10 * k} ${-16 * k} ${8 * k} ${-5 * k}C${9 * k} ${-10 * k} ${18 * k} ${-9 * k} ${18 * k} ${-1 * k}C${17 * k} ${9 * k} ${6 * k} ${4 * k} 0 ${10 * k}Z`), ...(inn ? [f(inn, `M0 ${4 * k}C${-5 * k} ${-3 * k} ${-4 * k} ${-9 * k} 0 ${-13 * k}C${4 * k} ${-9 * k} ${5 * k} ${-3 * k} 0 ${4 * k}Z`, { ow: 1 })] : [])];
const curl = (s = 1) => l(`M0 0C${-2 * s} -8 ${-10 * s} -12 ${-14 * s} -7C${-16 * s} -2 ${-10 * s} 0 ${-9 * s} -4`);
const waves = (y, c, n = 3, r = 9) => Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * r * 1.7).flatMap((x) => [f(c, `M${x - r} ${y}A${r} ${r} 0 0 1 ${x + r} ${y}Z`, { ow: 1.2 }), l(`M${x - r * 0.5} ${y}A${r * 0.5} ${r * 0.5} 0 0 1 ${x + r * 0.5} ${y}`, { w: 1 })]);
const spray = (cols, n = 5) => Array.from({ length: n }, (_, i) => at(0, 26, leaf(cols[i % cols.length], 5.5, 48 - Math.abs(i - (n - 1) / 2) * 7, (i - (n - 1) / 2) * 1.5), (i - (n - 1) / 2) * 27));
const flame = (c, k) => f(c, `M0 0C${-9 * k} ${-4 * k} ${-8 * k} ${-13 * k} ${-1 * k} ${-24 * k}C${1 * k} ${-17 * k} ${9 * k} ${-12 * k} ${7 * k} ${-5 * k}Q${5 * k} 0 0 0Z`);
const blossom = (x, y, k, c, m, n = 5) => at(x, y, [...ros(n, 5 * k, 10 * k, c, 0, 0, rnd), dot(0, 0, 2.6 * k, m)]);

/* ── 各枚徽章 ── 色：T 黛青 R 硃砂 S 青瓷 A 赭金 D 沙 C 米白 K 底 */
const ART = {
  // 日日精進
  sprout: [...frame('mix', ['S', 'C', 'K']), l('M0 34C-1 18 1 8 0 -4', { w: 2.4 }), at(0, 6, leaf('T', 10, 34, -3), -58), at(0, -2, leaf('S', 10, 36, 3), 42), at(0, 20, leaf('A', 6, 20), 62), at(0, 22, leaf('A', 6, 20), -66), dot(0, -12, 4, 'R'), ...waves(37, 'D', 3, 7)],
  dew: [...frame('six', ['D', 'S']), ...ros(6, 11, 42, 'C'), ...ros(6, 7, 30, 'S', 30), f('T', 'M0 -22C11 -8 14 -1 14 6A14 14 0 0 1 -14 6C-14 -1 -11 -8 0 -22Z'), l('M-7 6A7 7 0 0 0 0 13')],
  bud: [...frame('tall', ['R', 'D', 'K']), l('M0 42C-2 30 2 24 0 12', { w: 2.4 }), at(0, 34, leaf('T', 7, 32, -2), -52), at(0, 34, leaf('S', 7, 32, 2), 52), ...fan('S', 12, 34, 16, [-30, 30]), ...fan('A', 13, 50, 16, [0]), ...fan('R', 8, 36, 16, [-13, 13]), ...fan('C', 7, 26, 16, [0])],
  lotus: [...lotus(22, 1.38, 'R', 'A', 'R'), ...mir(at(4, 30, ruyi('S', 0.8), 100)), at(0, 36, f('T', pet(9, 20)), 180), ...mir(l('M8 34C22 44 38 40 44 28C46 22 38 20 37 26'))],
  bloom: [...ros(8, 15, 58, 'S'), ...ros(8, 14, 47, 'T', 22.5), ...ros(8, 12, 38, 'A'), ...ros(8, 9, 28, 'R', 22.5), ...ros(8, 6, 18, 'C'), dot(0, 0, 6, 'A')],
  sunrise: [...frame('round', ['A', 'K']), ...around(16, 20, () => f('A', slim(2.6, 24), { ow: 0.9 })), f('R', circ(0, 0, 17)), l(spiral(0, 0, 9)), at(0, 27, [...waves(-4, 'S', 5, 10), ...waves(5, 'T', 4, 10), ...waves(13, 'S', 3, 9)])],
  stupa: [...frame('ogee', ['T', 'A', 'K']), ...[[22, 30], [17, 18], [13, 7], [9, -3]].flatMap(([w, y], i) => [f(i % 2 ? 'A' : 'R', `M${-w + 3} ${y}V${y - 8}H${w - 3}V${y}Z`), f('T', `M${-w - 4} ${y - 6}Q${-w * 0.5} ${y - 9} 0 ${y - 13}Q${w * 0.5} ${y - 9} ${w + 4} ${y - 6}Q0 ${y - 10} ${-w - 4} ${y - 6}Z`)]), f('A', 'M-3 -16L0 -38L3 -16Z'), dot(0, -36, 3, 'R'), f('S', 'M-26 30H26V36H-26Z'), ...mir(at(33, 6, cloud('S', 0.3)))],
  months: [...frame('twelve', ['C', 'T']), ...around(12, 37, (i) => [dot(0, 0, 6, 'S'), f(i % 2 ? 'A' : 'C', `M0 -4.6A4.6 4.6 0 0 1 0 4.6A${4 + (i % 6)} 6 0 0 0 0 -4.6Z`, { ow: 0.5 })]), ...ros(6, 10, 27, 'R'), ...ros(6, 7, 19, 'A', 30), dot(0, 0, 6, 'C')],
  thousand: [...frame('star', ['R', 'A']), ...ros(16, 7, 45, 'D'), ...ros(16, 6, 37, 'S', 11.25), ...ros(12, 6.5, 30, 'T'), ...ros(8, 7, 24, 'R'), ...ros(8, 5, 15, 'A', 22.5), dot(0, 0, 5, 'C')],
  // 深入經藏
  book: [...frame('tile', ['R', 'D', 'K']), ...mir(f('C', 'M0 18C10 10 24 10 33 14V-16C24 -20 10 -20 0 -12Z'), l('M6 -8Q17 -14 28 -11M6 0Q17 -6 28 -3M6 8Q17 2 28 5', { w: 1.1 }), f('T', 'M0 18C10 10 24 10 33 14V19C22 16 9 17 0 25Z')), ...fan('A', 5, 16, -14, [-35, 0, 35])],
  week: [...frame('quad', ['T', 'S', 'K']), ...[['R', -24], ['A', -12], ['S', 0], ['T', 12]].map(([c, y]) => g(`translate(0 ${y})`, [f(c, 'M-25 0H21A5.5 5.5 0 0 1 21 11H-25A5.5 5.5 0 0 1 -25 0Z'), l('M-18 5.5H14', { w: 1.1 })])), f('C', 'M-4 -25V26L0 21L4 26V-25Z')],
  scroll: [...frame('tall', ['T', 'K']), f('C', 'M-17 -28H17V28H-17Z'), ...[-9, 0, 9].map((x) => l(`M${x} -20V20`, { w: 1.3 })), ...[-31, 31].map((y) => f('R', `M-24 ${y - 4}H24A4 4 0 0 1 24 ${y + 4}H-24A4 4 0 0 1 -24 ${y - 4}Z`)), ...mir(at(31, 0, [...leaf('S', 5, 20)], 0), at(31, 2, leaf('A', 4, 16), 180))],
  hundred: [...frame('mix', ['R', 'A', 'T']), ...[0, 1, 2].map((i) => f(['C', 'D', 'C'][i], `M${-26 + i * 3} ${16 - i * 10}H${26 - i * 3}V${25 - i * 10}H${-26 + i * 3}Z`)), at(0, -6, lotus(0, 0.72, 'R', 'A', 'C')), at(0, 27, ruyi('S', 0.5), 180)],
  shelf: [...frame('tile', ['T', 'A', 'K']), ...Array.from({ length: 9 }, (_, i) => { const x = (i % 3) * 20 - 20; const y = Math.floor(i / 3) * 20 - 20; return g(`translate(${x} ${y})`, [f('RSTASCTAR'[i], box(9, 2.5)), ...(i % 2 ? ros(4, 3, 7, 'C') : [l(spiral(0, 0, 4.5))])]); })],
  ocean: [...frame('round', ['T', 'C']), at(0, -20, [f('R', circ(0, -2, 11)), ...mir(at(25, 5, cloud('S', 0.42)))]), ...waves(6, 'S', 5, 11), ...waves(17, 'T', 4, 11), ...waves(28, 'S', 4, 10), ...waves(38, 'T', 2, 10)],
  leaf: [...frame('octp', ['S', 'K']), at(0, -4, [...bodhi('T', 1.15), f('T', 'M-3 22Q0 30 7 42Q-3 34 -3 22Z'), l('M0 -14V26M0 -6Q-12 -10 -20 -8M0 4Q-12 0 -23 4M0 13Q-9 10 -16 13M0 -6Q12 -10 20 -8M0 4Q12 0 23 4M0 13Q9 10 16 13', { w: 1.2 })])],
  brush: [...frame('ogee', ['D', 'T', 'K']), at(6, -4, [f('R', 'M-4 -34H4V8H-4Z'), f('A', 'M-5 8H5V14H-5Z'), f('T', 'M-5 14C-9 24 -3 28 0 38C3 28 9 24 5 14Z'), dot(0, -36, 3, 'A')], 38), at(-10, 16, [f('S', circ(0, 8, 9)), l(spiral(0, 8, 5))]), at(18, 20, blossom(0, 0, 0.9, 'R', 'A'))],
  torch: [...frame('sixp', ['A', 'R', 'K']), ...mir(at(6, 24, leaf('S', 7, 34, 2), 58), at(6, 26, leaf('T', 6, 28, 2), 86)), f('T', 'M-9 4H9L4 38H-4Z'), f('A', 'M-13 0H13V6H-13Z'), at(0, 0, [flame('R', 1.6), flame('A', 1.05), flame('C', 0.55)])],
  jewel: [...frame('quad', ['A', 'T', 'K']), ...around(8, 24, () => flame('A', 0.72), 22.5), ...around(8, 22, () => flame('R', 0.9)), f('S', circ(0, 0, 21)), f('C', circ(0, 0, 14)), l(spiral(0, 0, 8)), ],
  // 觀照自心
  mirror: [...frame('octp', ['T', 'A', 'S']), ...ros(8, 8, 15, 'C', 0, 23, rnd), f('A', circ(0, 0, 24)), f('C', circ(0, 0, 18)), at(0, 1, lotus(8, 0.44, 'R', 'A', 'R'))],
  moon: [...frame('round', ['C', 'T']), f('A', 'M12 -36A30 30 0 1 0 30 12A25 25 0 1 1 12 -36Z'), at(12, 24, cloud('S', 0.8)), at(-22, 34, cloud('S', 0.36)), blossom(18, -10, 0.8, 'C', 'R')],
  journey: [...frame('ogee', ['S', 'T', 'K']), f('T', 'M-38 14L-20 -14L-8 2L4 -26L24 2L30 -6L40 14Z'), f('S', 'M-36 22Q-24 2 -12 12Q0 -4 14 12Q26 2 37 22Z'), f('A', 'M-34 27Q0 12 34 27Q16 42 0 41Q-16 42 -34 27Z'), f('C', 'M-4 40C10 34 -12 30 2 24C8 21 2 18 6 15C0 18 -8 20 -6 25C-4 30 -18 34 -4 40Z', { ow: 1 }), dot(-16, -24, 6, 'R')],
  cloud: [...cloudBadge()],
  hundredMind: [...frame('six', ['T', 'R', 'K']), ...around(6, 30, () => cloud('S', 0.44)), f('A', circ(0, 0, 18)), ...ros(6, 6, 16, 'C'), dot(0, 0, 4, 'R')],
  heart: [...frame('mix', ['R', 'C', 'K']), ...around(4, 23, () => ruyi('R', 0.78, 'A')), ...around(4, 18, () => f('S', pet(5, 21)), 45), ...ros(8, 5, 12, 'C'), dot(0, 0, 4, 'A')],
  gratitude: [...frame('quad', ['S', 'C', 'K']), l('M0 40V12', { w: 2.4 }), ...mir(at(0, 36, leaf('T', 7, 34, 3), 58), at(0, 30, leaf('S', 6, 28, 2), 30)), at(0, -8, [...ros(8, 10, 29, 'R', 22.5, 0, rnd), ...ros(8, 8, 21, 'A', 0, 0, rnd), ...ros(6, 5, 12, 'C', 0, 0, rnd), dot(0, 0, 3, 'R')])],
  turn: [...frame('twelve', ['A', 'K']), ...around(3, 0, () => [f('T', 'M0 0C-20 -8 -24 -34 2 -42C22 -42 24 -24 12 -20C14 -30 0 -32 -4 -22C-7 -14 -4 -6 0 0Z')]), ...around(3, 24, () => dot(0, 0, 5, 'R'), 60), ...ros(6, 5, 11, 'A'), dot(0, 0, 3.4, 'C')],
  question: [...frame('tall', ['S', 'A', 'K']), l('M0 -38V-26', { w: 2.2 }), ...mir(l('M0 -38Q10 -42 15 -34', { w: 2 })), f('R', 'M-10 -20H10C28 -14 28 14 10 20H-10C-28 14 -28 -14 -10 -20Z'), l('M-8 -19C-15 -8 -15 8 -8 19M8 -19C15 -8 15 8 8 19', { w: 1.2 }), f('T', 'M-11 -26H11V-20H-11Z'), f('T', 'M-11 20H11V26H-11Z'), ...ros(8, 4.5, 12, 'A'), dot(0, 0, 3, 'C'), l('M-5 26V38M0 26V42M5 26V38', { w: 1.6 })],
  drop: [...frame('round', ['S', 'K']), ...[40, 30, 20].map((r, i) => f(['S', 'C', 'T'][i], `M${-r} 16A${r} ${r * 0.52} 0 1 1 ${r} 16A${r} ${r * 0.52} 0 1 1 ${-r} 16Z`)), f('A', 'M0 -38C12 -20 15 -12 15 -4A15 15 0 0 1 -15 -4C-15 -12 -12 -20 0 -38Z'), ...fan('C', 4.5, 17, 8, [-24, 24, 0])],
  // 修持功課
  lamp: [...frame('ogee', ['R', 'K']), ...around(7, 30, () => f('A', slim(2, 11), { ow: 0.8 }), 231).map((x) => g('translate(0 -8)', [x])), at(0, 4, [flame('R', 1.3), flame('A', 0.75)]), f('A', 'M-25 4Q0 10 25 4Q22 20 6 21H-6Q-22 20 -25 4Z'), f('T', 'M-5 21H5L8 30H-8Z'), ...fan('S', 7, 19, 29, [-82, 82, -50, 50]), f('S', 'M-16 29H16V35H-16Z')],
  three: [...frame('sixp', ['S', 'D', 'K']), ...around(3, 20, (i) => [...ros(8, 6.5, 19, 'RAT'[i], 0, 0, rnd), ...ros(8, 4, 11, 'C', 22.5, 0, rnd), dot(0, 0, 3, 'A')]), ...around(3, 16, () => f('S', pet(6, 24)), 60), dot(0, 0, 4, 'R')],
  wheel: [...around(8, 44, () => f('A', pet(7, 15))), f('R', circ(0, 0, 46)), f('A', circ(0, 0, 39)), f('K', circ(0, 0, 31)), ...around(8, 10, () => f('A', 'M-2 0L-3.4 -21H3.4L2 0Z')), ...around(8, 17, () => f('S', pet(4.5, 14)), 22.5), ...around(16, 35, () => dot(0, 0, 1.7, 'C')), f('T', circ(0, 0, 13)), ...ros(8, 3.6, 10, 'C'), dot(0, 0, 3, 'R')],
  knot: [...frame('octp', ['T', 'S', 'K']), g('rotate(45)', [knot()]), ...around(4, 36, () => f('A', pet(4, 9))), ],
  bell: [...frame('tall', ['A', 'T', 'K']), l('M0 -36A5 5 0 1 1 0 -27', { w: 2.2 }), f('A', 'M-13 -18Q-12 -28 0 -28Q12 -28 13 -18C14 0 16 12 24 22H-24C-16 12 -14 0 -13 -18Z'), f('R', 'M-14 -8H14L15 0H-15Z', { ow: 1 }), l('M-9 6V15M0 6V15M9 6V15', { w: 1.2 }), f('T', 'M-26 22H26V28H-26Z'), dot(0, 33, 4.5, 'R'), ...mir(at(32, -2, ruyi('S', 0.42), 90))],
  drum: [...frame('quad', ['R', 'T', 'K']), f('R', 'M-26 -14V16A26 11 0 0 0 26 16V-14Z'), l('M-13 -6V24M0 -4V26M13 -6V24', { w: 1.3 }), f('C', 'M-27 -14A27 12 0 1 1 27 -14A27 12 0 1 1 -27 -14Z'), f('A', 'M-11 -14A11 5 0 1 1 11 -14A11 5 0 1 1 -11 -14Z', { ow: 1 }), ...[-20, -7, 7, 20].map((x) => dot(x, 20 - Math.abs(x) * 0.12, 2.2, 'A')), ...mir(at(34, 12, f('S', slim(5, 32)), -10))],
  daynight: [...frame('round', ['A', 'K']), f('T', 'M-46 0A46 46 0 0 0 46 0Z'), g('translate(0 -14)', [...around(11, 15, () => f('A', slim(2.4, 11), { ow: 0.8 })), f('R', circ(0, 0, 13))]), g('translate(0 24)', [f('C', 'M4 -14A14 14 0 1 0 14 5A12 12 0 1 1 4 -14Z')]), at(-25, 2, cloud('S', 0.62)), at(25, 2, cloud('S', 0.62)), at(0, 4, cloud('D', 0.55)), ...[[-22, 24], [24, 22]].map(([x, y]) => at(x, y, ros(4, 2.2, 5, 'A', 0, 0)))],
  precept: [...frame('five', ['T', 'A', 'K']), ...around(5, 15, (i) => f('RASTC'[i], pet(9, 28))), ...around(5, 15, () => f('S', pet(4.5, 20)), 36), f('A', circ(0, 0, 15)), ...ros(5, 4.5, 12, 'R'), dot(0, 0, 3, 'C')],
  mala: [...frame('oct', ['D', 'T', 'K']), ...around(20, 31, (i) => dot(0, 0, 4.7, i % 5 ? 'A' : 'R')), at(0, 0, lotus(13, 0.6, 'S', 'C', 'S'))],
  myriad: [...frame('star', ['T', 'R', 'K']), ...around(24, 39, (i) => dot(0, 0, 4, i % 3 ? 'A' : 'S')), ...ros(8, 9, 31, 'R'), ...ros(8, 7, 24, 'A', 22.5), ...ros(8, 5, 15, 'T'), dot(0, 0, 5, 'C')],
  daily: [...frame('mix', ['D', 'S', 'K']), f('C', 'M-22 -4H22C22 16 14 24 7 26V31H-7V26C-14 24 -22 16 -22 -4Z'), f('T', 'M-22 -4H22L20 6H-20Z', { ow: 1.1 }), ...ros(5, 3, 7, 'R').map((x) => g('translate(0 15)', [x])), ...[-9, 0, 9].map((x) => l(`M${x} -10C${x - 7} -18 ${x + 7} -22 ${x} -32`, { w: 1.8 })), ...mir(at(30, 22, leaf('S', 5, 24, 2), 16))],
  // 佛日殊勝
  incense: [...frame('ogee', ['A', 'S', 'K']), ...[-8, 0, 8].map((x) => f('R', `M${x - 1.3} 2V${-18 - (x ? 0 : 5)}H${x + 1.3}V2Z`, { ow: 0.8 })), at(0, -24, cloud('S', 0.5)), f('A', 'M-25 0H25C27 14 20 22 12 24H-12C-20 22 -27 14 -25 0Z'), f('T', 'M-28 -3H28V4H-28Z'), ...[-16, 0, 16].map((x) => f('A', `M${x - 3} 23H${x + 3}L${x * 1.15 + 2} 35H${x * 1.15 - 2}Z`)), at(0, 15, ruyi('R', 0.5)), ...mir(l('M26 6C36 4 36 -8 29 -10', { w: 2.4 }))],
  halfmoon: [...frame('oct', ['T', 'C', 'K']), f('T', circ(0, 0, 32)), f('A', 'M0 -32A32 32 0 0 1 0 32Z'), ...[[-16, -12], [-10, 14], [-22, 6]].map(([x, y]) => at(x, y, ros(4, 2.6, 6, 'C'))), at(15, 2, cloud('C', 0.42)), at(0, 36, ruyi('S', 0.52)), at(0, -36, ruyi('S', 0.52), 180)],
  fast: [...frame('sixp', ['T', 'S']), ...around(6, 14, (i) => f(i % 2 ? 'C' : 'S', `M0 0C-14 -8 -14 -28 0 -32C14 -28 14 -8 0 0Z`)), ...around(6, 20, () => f('T', pet(4.5, 17))), ...ros(6, 7, 19, 'A', 30), ...ros(6, 4, 11, 'R'), dot(0, 0, 3, 'C')],
  bathe: [...frame('round', ['R', 'D', 'K']), ...lotus(22, 0.95, 'S', 'C', 'S'), f('T', 'M-33 20H33C30 34 18 38 0 38C-18 38 -30 34 -33 20Z'), ...waves(27, 'S', 4, 7), ...[-20, 0, 20].map((x, i) => f('A', `M${x} ${i === 1 ? -40 : -30}c4 6 5 8 5 11a5 5 0 0 1 -10 0c0 -3 1 -5 5 -11Z`))],
  guanyin: [...frame('tall', ['S', 'C', 'K']), at(0, -14, leaf('T', 5.5, 28, -3), -26), at(0, -14, leaf('S', 5, 32, 3), 14), at(0, -14, leaf('T', 4.5, 24, 3), 48), f('C', 'M-6 -16H6L5 -8C18 0 18 16 8 26H-8C-18 16 -18 0 -5 -8Z'), f('A', 'M-8 -19H8V-14H-8Z'), ...ros(6, 4, 9, 'R').map((x) => g('translate(0 9)', [x])), dot(0, 9, 2.4, 'A'), f('R', 'M-13 26H13L16 33H-16Z')],
  enlighten: [...frame('mix', ['T', 'A', 'K']), f('A', 'M-4 40C-2 20 -6 12 -14 4L-9 1C-4 6 -1 8 0 12C1 8 5 5 10 1L14 5C6 12 3 20 5 40Z'), ...[[-22, 0], [22, 0], [-14, -17], [14, -17], [0, -29], [0, -8]].map(([x, y], i) => at(x, y, [...bodhi(i % 2 ? 'S' : 'T', 0.46), l('M0 -5V8', { w: 1 })])), ...[[-30, -14], [30, -14], [0, -19]].map(([x, y]) => dot(x, y, 2.6, 'R')), ...waves(42, 'D', 3, 6)],
  joy: [...frame('star', ['A', 'T', 'K']), ...around(8, 26, (i) => f(i % 2 ? 'S' : 'R', rnd(8, 18))), ...around(8, 22, () => f('A', pet(4, 15)), 22.5), f('T', circ(0, 0, 22)), ...ros(10, 5, 20, 'A'), ...ros(10, 3.6, 13, 'C', 18), dot(0, 0, 5, 'R')],
  // 廣結善緣
  flower: [...ros(5, 20, 56, 'A', 0, 0, rnd), ...ros(5, 15, 45, 'C', 0, 0, rnd), ...ros(5, 7, 40, 'R', 36), ...ros(5, 8, 27, 'S', 0), ...around(10, 12, () => [l('M0 0V-9', { w: 1 }), dot(0, -10, 1.8, 'A')], 18), dot(0, 0, 8, 'R'), ...ros(5, 3, 7, 'A')],
  praise: [...frame('twelve', ['R', 'D', 'K']), ...[[0, 0, 1.7, 'R', 'A'], [0, -27, 1, 'A', 'R'], [26, -8, 1, 'S', 'A'], [16, 22, 1, 'A', 'R'], [-16, 22, 1, 'S', 'A'], [-26, -8, 1, 'A', 'R']].map((a) => blossom(...a)), ...around(5, 29, () => f('T', pet(4, 11)), 36)],
  conch: [...frame('quad', ['T', 'A', 'K']), f('C', 'M-4 -36C4 -30 24 -24 27 -4C29 14 14 22 6 26C2 30 -2 36 -8 40C-8 32 -12 26 -18 18C-26 6 -20 -6 -12 -14C-8 -20 -8 -28 -4 -36Z'), f('R', 'M6 26C-4 20 -4 4 8 -4C18 -8 26 0 24 8C21 18 13 22 6 26Z'), l('M-11 -15C-2 -20 10 -18 20 -20M-8 -25C0 -28 6 -26 12 -28M-20 -2C-14 -8 -4 -10 4 -4'), ...[[-32, -8], [-34, 6]].map(([x, y]) => at(x, y, l(spiral(0, 0, 5))))],
  spread: [...frame('sixp', ['T', 'A', 'S']), ...around(6, 22, () => [f('C', slim(4, 23)), l('M0 -3V-17', { w: 1 })]), ...around(6, 20, () => ruyi('T', 0.55, 'A'), 30), f('R', circ(0, 0, 17)), ...ros(6, 5, 14, 'A'), dot(0, 0, 4, 'C')],
  bowl: [...frame('mix', ['T', 'D', 'K']), ...[[-13, -6, 8], [13, -6, 8], [0, -10, 9.5], [-6, -20, 7], [7, -20, 7]].map(([x, y, r], i) => dot(x, y, r, i % 2 ? 'A' : 'R')), at(0, -26, leaf('S', 5, 14), 25), at(0, -26, leaf('T', 4, 12), -35), f('T', 'M-29 -2H29C28 18 16 28 9 29H-9C-16 28 -28 18 -29 -2Z'), f('A', 'M-31 -5H31V2H-31Z'), at(0, 16, ruyi('S', 0.55)), f('A', 'M-11 29H11V34H-11Z')],
  virtue: [...frame('tile', ['A', 'R', 'K']), ...around(4, 0, () => [rope('R', 'M-8 -12V-34H-30V-14H-18V-24', 4)], 0), ...ros(4, 9, 24, 'S', 0), ...ros(4, 7, 19, 'A', 45), dot(0, 0, 5, 'C')],
  filial: [...frame('six', ['D', 'R', 'K']), ...[[-14, 1.15, 'T'], [15, 0.85, 'S']].flatMap(([x, k, c]) => [l(`M${x} 36V${4}`, { w: 2.2 }), ...at(x, 6, lotus(0, 0.62 * k, 'R', 'A', 'C')).kids.map((q) => g(`translate(${x} 8)`, [q])), at(x, 32, leaf(c, 5, 20, 1), x < 0 ? -50 : 50)]), ...waves(40, 'S', 3, 8)],
  life: [...frame('round', ['T', 'S', 'K']), ...[0, 180].map((r) => g(`rotate(${r})`, [fish(r ? 'A' : 'R')])), ...ros(6, 4, 9, 'C'), dot(0, 0, 2.6, 'A')],
  offer: [...frame('octp', ['R', 'A', 'K']), ...mir(f('S', 'M0 32C-12 28 -32 20 -36 -4C-28 -2 -24 6 -18 10C-12 12 -4 14 0 20Z'), l('M-30 6C-24 14 -14 18 -4 22', { w: 1.1 })), at(0, 8, [...lotus(0, 0.85, 'R', 'A', 'C')]), dot(0, -33, 3.4, 'A')],
  merit: [...frame('star', ['S', 'C', 'T']), ...[14, 23, 32].reverse().flatMap((r, i) => ros(8, r * 0.3, r + 6, 'SCA'[i], i * 22.5)), ...ros(8, 4, 13, 'R'), dot(0, 0, 4, 'C'), ...around(8, 38, () => dot(0, 0, 2.2, 'A'), 22.5)],
};
function cloudBadge() {
  return [g('translate(0 2)', [at(-6, -18, cloud('S', 1.15)), at(13, 6, cloud('T', 1.15)), at(-18, 16, cloud('A', 0.85)), at(12, 31, cloud('S', 0.72)), blossom(-34, -2, 0.9, 'R', 'C')])];
}
function knot() {
  const a = 11; const e = 20; const r = a / 2;
  const d = `M${-a} ${e}V${-e}A${r} ${r} 0 0 1 0 ${-e}V${e}A${r} ${r} 0 0 0 ${a} ${e}V${-e}C${a} -32 32 ${-a} ${e} ${-a}H${-e}A${r} ${r} 0 0 0 ${-e} 0H${e}A${r} ${r} 0 0 1 ${e} ${a}H${-e}C-32 ${a} ${-a} 32 ${-a} ${e}`;
  return rope('R', d, 4.6);
}
function fish(c) {
  return g('', [f(c, 'M-30 -2C-28 -24 -6 -36 14 -26C20 -22 24 -18 25 -12C14 -8 4 -10 -6 -6C-14 -2 -18 4 -19 12C-22 8 -27 8 -34 10C-34 4 -32 2 -30 -2Z'), f('C', 'M14 -26C20 -22 24 -18 25 -12C20 -10 16 -10 12 -10C8 -16 9 -22 14 -26Z', { ow: 1 }), dot(17, -18, 1.9, 'T'), l('M4 -24Q0 -18 3 -13M-5 -22Q-9 -16 -5 -10M-14 -16Q-17 -10 -12 -5', { w: 1.1 }), f('T', 'M-8 -29C-4 -38 6 -38 10 -30C4 -32 -2 -32 -8 -29Z', { ow: 1 })]);
}

/* ── 兩套外觀 ── */
const LIGHT = { T: '#2C4F53', R: '#84341C', S: '#93A89D', A: '#CF9A72', D: '#D8C8AF', C: '#F4EBDB', K: '#FBF6EA', edge: '#EBDCC0', line: '#EBDCC0' };
const DARK = { T: '#1F4A68', R: '#A3242B', S: '#2F7570', A: '#C98A32', D: '#8D6B38', C: '#E9DDBF', K: '#15110D' };
const pale = new Set(['C', 'K', 'D']);

function render(nodes, mode, ground = 'K') {
  let under = ground;
  return nodes.map((n) => {
    if (n.kids) return `<g transform="${n.t || 'translate(0 0)'}">${render(n.kids, mode, under)}</g>`;
    const join = 'stroke-linejoin="round" stroke-linecap="round"';
    const cord = (d, w) => `<path d="${d}" fill="none" stroke="#2A1806" stroke-width="${w + 0.9}" ${join}/><path d="${d}" fill="none" stroke="#C4934A" stroke-width="${w}" ${join}/><path d="${d}" fill="none" stroke="#F2D694" stroke-width="${w * 0.86}" stroke-dasharray="0.85 0.5"/>`;
    if (n.band) {
      const J = 'stroke-linejoin="miter" stroke-miterlimit="3"';
      const s = (c, w, x = '') => `<path d="${n.d}" fill="none" stroke="${c}" stroke-width="${w}" ${J} ${x}/>`;
      if (mode === 'light') return s(pale.has(n.c) ? '#D9BE95' : LIGHT.edge, n.w + 2.2) + s(LIGHT[n.c], n.w);
      return s('#2A1806', n.w + 4) + s('#C4934A', n.w + 3.2) + s('#F2D694', n.w + 3, 'stroke-dasharray="0.85 0.5"') + s('#2A1806', n.w + 0.5) + s(DARK[n.c], n.w) + s('url(#th)', n.w);
    }
    if (mode === 'light') {
      if (n.line) return `<path d="${n.d}" fill="none" stroke="${n.k || (pale.has(n.on || '') ? LIGHT.A : 'url(#ln)')}" stroke-width="${n.w}" ${join}/>`;
      if (n.rope) return `<path d="${n.d}" fill="none" stroke="${LIGHT.edge}" stroke-width="${n.w + 2.4}" ${join}/><path d="${n.d}" fill="none" stroke="${LIGHT[n.c]}" stroke-width="${n.w}" ${join}/>`;
      const ow = n.ow ?? 1.3;
      return `<path d="${n.d}" fill="${LIGHT[n.c]}" ${ow ? `stroke="${pale.has(n.c) ? '#D9BE95' : LIGHT.edge}" stroke-width="${ow}" ${join}` : ''}/>`;
    }
    if (n.line) return cord(n.d, n.w);
    if (n.rope) return `<path d="${n.d}" fill="none" stroke="#2A1806" stroke-width="${n.w + 3}" ${join}/><path d="${n.d}" fill="none" stroke="#DDB366" stroke-width="${n.w + 2}" ${join}/><path d="${n.d}" fill="none" stroke="${DARK[n.c]}" stroke-width="${n.w - 0.4}" ${join}/><path d="${n.d}" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="${n.w - 0.4}" stroke-dasharray="0.6 0.7"/>`;
    const ow = n.ow ?? 1.3;
    return `<path d="${n.d}" fill="${DARK[n.c]}"/>${n.c === 'K' ? '' : `<path d="${n.d}" fill="url(#th)"/>`}${ow ? cord(n.d, ow * 1.05) : ''}`;
  }).join('');
}
// 繡線：直向長短針，明暗略有參差
function threads() {
  let s = 7; const rand = () => (s = (s * 16807) % 2147483647) / 2147483647;
  let out = '';
  for (let x = 0; x < 18; x += 1) {
    out += `<rect x="${x}" width="0.42" height="36" fill="#000" opacity="${(0.22 + rand() * 0.25).toFixed(2)}"/><rect x="${x + 0.5}" width="0.34" height="36" fill="#FFE9BE" opacity="${(0.1 + rand() * 0.3).toFixed(2)}"/>`;
    out += `<rect x="${x}" y="${(rand() * 34).toFixed(1)}" width="1" height="0.6" fill="#000" opacity="0.35"/>`;
  }
  return `<pattern id="th" width="18" height="36" patternUnits="userSpaceOnUse">${out}</pattern>`;
}
// 淺色外觀的細線，落在淺底用赭色、落在深底用米色，按下方圖形決定
function tagLines(nodes, under = 'K') {
  let u = under;
  for (const n of nodes) {
    if (n.kids) { const r = tagLines(n.kids, u); if (!/scale/.test(n.t || '')) u = r; } else if (n.line) n.on = u; else if (n.c && !n.rope && !n.band && n.ow !== 0) u = n.c;
  }
  return u;
}
function svg(id, mode, size) {
  const nodes = ART[id];
  tagLines(nodes);
  const body = render(nodes, mode).replace(/url\(#ln\)/g, LIGHT.line);
  const H = nodes.some((n) => n.tip) ? 68 : 63; // 尖頂外框伸出較多，略為縮小以免裁去
  const fx = mode === 'dark'
    ? `<filter id="fx" filterUnits="userSpaceOnUse" x="-70" y="-70" width="140" height="140"><feTurbulence type="fractalNoise" baseFrequency="0.35" numOctaves="2" seed="3" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="1.1" xChannelSelector="R" yChannelSelector="G"/></filter>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-H} ${-H} ${2 * H} ${2 * H}" width="${size}" height="${size}"><defs>${threads()}${fx}</defs><g ${mode === 'dark' ? 'filter="url(#fx)"' : ''}>${body}</g></svg>`;
}

module.exports = { ART, svg };

if (require.main === module) (async () => {
  const { chromium } = require('playwright');
  const out = process.argv[2] || path.join(__dirname, '../../public/badges');
  const ids = process.argv[3] ? process.argv[3].split(',') : Object.keys(ART);
  const SIZE = 300;
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: SIZE, height: SIZE } });
  for (const mode of ['light', 'dark']) {
    fs.mkdirSync(path.join(out, mode), { recursive: true });
    for (const id of ids) {
      // 以兩倍大小繪出再縮小，線條較細緻
      const url = await p.evaluate(async ([src, S]) => {
        const im = new Image();
        im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(src);
        await im.decode();
        const c = Object.assign(document.createElement('canvas'), { width: S, height: S });
        const x = c.getContext('2d');
        x.imageSmoothingQuality = 'high';
        x.drawImage(im, 0, 0, S, S);
        return c.toDataURL('image/webp', 0.76);
      }, [svg(id, mode, SIZE * 2), SIZE]);
      fs.writeFileSync(path.join(out, mode, `${id}.webp`), Buffer.from(url.split(',')[1], 'base64'));
    }
  }
  await b.close();
})();
