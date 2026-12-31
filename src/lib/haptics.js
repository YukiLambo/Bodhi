/**
 * 震動：
 * 1. App Store 版（Capacitor）用原生 Taptic Engine；
 * 2. Android 瀏覽器用 Vibration API；
 * 3. iPhone 網頁不能按節奏震動（iOS 26.5 起只限手指直接按下的一刻），因此不提供。
 */
const native = () => (window.Capacitor?.isNativePlatform?.() ? window.Capacitor.Plugins?.Haptics : null);
const touch = () => window.matchMedia?.('(pointer: coarse)').matches;

export const canVibrate = () => !!native() || (typeof navigator.vibrate === 'function' && !!touch());

function tick(strength) {
  const h = native();
  if (h) h.impact({ style: strength > 0.7 ? 'HEAVY' : strength > 0.4 ? 'MEDIUM' : 'LIGHT' }).catch(() => {});
  else navigator.vibrate(Math.round(8 + strength * 32));
}

/** 依節奏震動，傳回停止函式 */
export function playBeats(beats) {
  if (!canVibrate()) return () => {};
  const ids = beats.map(([ms, s]) => setTimeout(() => tick(s), ms));
  return () => {
    ids.forEach(clearTimeout);
    if (!native()) navigator.vibrate(0);
  };
}
