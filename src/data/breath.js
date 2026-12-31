/** 十秒呼吸：吸氣 4 秒、屏息 2 秒、吐氣 4 秒 */
export const TOTAL = 10;
export const phaseOf = (t) => (t < 4 ? 'in' : t < 6 ? 'hold' : t < TOTAL ? 'out' : 'end');

/** 圓形大小（0 至 1），以餘弦緩入緩出 */
export const fullness = (t) => {
  const ease = (x) => (1 - Math.cos(Math.PI * Math.min(1, Math.max(0, x)))) / 2;
  return t < 4 ? ease(t / 4) : t < 6 ? 1 : ease(1 - (t - 6) / 4);
};

/**
 * 震動節奏：[毫秒, 強度 0 至 1]。
 * 吸氣由疏至密、由輕至重；屏息安靜；吐氣相反；最後輕輕一下。
 */
export const BEATS = (() => {
  const up = [];
  for (let t = 0; t < 3950; t += 520 - 380 * (t / 4000)) up.push([Math.round(t), 0.2 + 0.8 * (t / 4000)]);
  const down = up.map(([t, s]) => [6000 + 4000 - t, s * 0.75]).reverse().filter(([t]) => t < 9900);
  return [...up, ...down, [10000, 0.4]];
})();
