/** 當下覺察：60 秒，共 4 次呼吸。每次吸氣 6 秒、屏息 2 秒、吐氣 7 秒（蓮花影片按此剪成 15 秒） */
const IN = 6;
const HOLD = 2;
const OUT = 7;
export const CYCLE = IN + HOLD + OUT;
export const TOTAL = CYCLE * 4;

export const phaseOf = (t) => {
  if (t >= TOTAL) return 'end';
  const c = t % CYCLE;
  return c < IN ? 'in' : c < IN + HOLD ? 'hold' : 'out';
};

/** 圓形大小（0 至 1），以餘弦緩入緩出 */
export const fullness = (t) => {
  if (t >= TOTAL) return 0;
  const c = t % CYCLE;
  const ease = (x) => (1 - Math.cos(Math.PI * x)) / 2;
  return c < IN ? ease(c / IN) : c < IN + HOLD ? 1 : ease(1 - (c - IN - HOLD) / OUT);
};

/**
 * 震動節奏：[毫秒, 強度 0 至 1]。
 * 吸氣由疏至密、由輕至重；屏息安靜；吐氣相反；最後輕輕一下。
 */
export const BEATS = (() => {
  const up = [];
  for (let p = 0; p < 0.99; p += (0.62 - 0.44 * p) / IN) up.push([p, 0.2 + 0.8 * p]);
  const one = [
    ...up.map(([p, s]) => [p * IN, s]),
    ...up.map(([p, s]) => [CYCLE - p * OUT, s * 0.75]).reverse().filter(([t]) => t < CYCLE - 0.1),
  ];
  const all = [];
  for (let c = 0; c < TOTAL; c += CYCLE) one.forEach(([t, s]) => all.push([Math.round((c + t) * 1000), s]));
  return [...all, [TOTAL * 1000, 0.4]];
})();
