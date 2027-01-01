import { useCallback, useEffect, useRef } from 'react';
import { flushSync } from 'react-dom';

/** 頂部按鈕以下，讀者正在看的第一行（各裝置的瀏海高度不同，故實際量度） */
const head = () => (document.querySelector('[data-bar]')?.offsetHeight || 92) + 8;

/** 正在看的段落 i，以及已讀到該段的幾分之幾 r（用比例，改變字體大小後仍對得上） */
function locate(prefix, count) {
  const box = (i) => document.getElementById(prefix + i)?.getBoundingClientRect();
  if (!count || !box(0)) return null;
  const line = head();
  let lo = 0;
  let hi = count - 1;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (box(mid).top <= line + 2) lo = mid;
    else hi = mid - 1;
  }
  const b = box(lo);
  return { i: lo, r: +Math.min(1, Math.max(0, (line - b.top) / (b.height || 1))).toFixed(4) };
}

/**
 * 記住閱讀位置。段落元素的 id 為 prefix + 序號；save(place) 在停止捲動、離開頁面或切換 App 時執行。
 * 回傳 restore({ i, r })：返回該處；版面未穩定時會再對準，讀者一觸碰便停止。
 * watch(fn)：正在看的段落改變時通知，回傳取消函式。
 */
export function usePlace(prefix, count, save) {
  const now = useRef({});
  now.current = { prefix, count, save };
  const last = useRef(null); // 最新位置
  const dirty = useRef(false);
  const busy = useRef(null); // 正在返回上次位置
  const fns = useRef(new Set());
  const timers = useRef({});
  const set = useCallback((p) => {
    last.current = p;
    fns.current.forEach((fn) => fn(p.i));
  }, []);
  const watch = useCallback((fn) => {
    fns.current.add(fn);
    fn(last.current?.i || 0);
    return () => fns.current.delete(fn);
  }, []);

  const restore = useCallback((p) => {
    busy.current?.();
    clearTimeout(timers.current.measure); // 換卷前未存的位置不再適用
    timers.current.measure = null;
    dirty.current = false;
    set(p);
    if (!p.i && !p.r) return void window.scrollTo({ top: 0, behavior: 'instant' });
    let live = true;
    let until = 0;
    const stop = () => {
      live = false;
      busy.current = null;
      ['touchstart', 'wheel', 'keydown', 'pointerdown'].forEach((e) => window.removeEventListener(e, stop));
    };
    busy.current = stop;
    ['touchstart', 'wheel', 'keydown', 'pointerdown'].forEach((e) => window.addEventListener(e, stop, { passive: true }));
    const aim = () => {
      if (!live) return;
      const b = document.getElementById(now.current.prefix + p.i)?.getBoundingClientRect();
      const d = b && b.top + b.height * (p.r || 0) - head();
      if (b && Math.abs(d) > 1) window.scrollBy({ top: d, behavior: 'instant' });
      until ||= performance.now() + 900; // 等字型與段落高度穩定
      if (performance.now() < until) requestAnimationFrame(aim);
      else stop();
    };
    requestAnimationFrame(aim);
  }, [set]);

  useEffect(() => {
    const t = timers.current;
    const flush = () => {
      clearTimeout(t.idle);
      if (dirty.current && last.current) now.current.save(last.current);
      dirty.current = false;
    };
    const read = () => {
      t.measure = null;
      if (busy.current) return;
      const p = locate(now.current.prefix, now.current.count);
      if (!p) return;
      set(p);
      dirty.current = true;
    };
    const scroll = () => {
      if (busy.current) return;
      t.measure ||= setTimeout(read, 150);
      clearTimeout(t.idle);
      t.idle = setTimeout(flush, 500);
    };
    const hide = (e) => {
      if (e.type !== 'pagehide' && document.visibilityState !== 'hidden') return;
      if (t.measure) {
        clearTimeout(t.measure);
        read();
      }
      flushSync(flush); // App 可能隨即關閉，須立刻寫入
    };
    window.addEventListener('scroll', scroll, { passive: true });
    document.addEventListener('visibilitychange', hide);
    window.addEventListener('pagehide', hide);
    return () => {
      window.removeEventListener('scroll', scroll);
      document.removeEventListener('visibilitychange', hide);
      window.removeEventListener('pagehide', hide);
      clearTimeout(t.measure);
      busy.current?.();
      flush();
    };
  }, [set]);

  return { restore, last, watch };
}
