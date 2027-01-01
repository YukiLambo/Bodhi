import { useEffect, useRef, useState } from 'react';
import Cover, { coverUrl } from './Cover';

const calmMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * 大封面輪播：每 3.5 秒自動換頁，圓點顯示進度，頁頂背景隨封面變色。
 * 手指按住、離開畫面、打開面板（paused）時暫停；系統設為減少動態時只可手動滑動。
 * items：[{ id, cover, meta, title, open }]，與 Cover 共用 public/covers/<id>.webp。
 */
export default function HeroCarousel({ items, paused = false, label = '精選' }) {
  const box = useRef(null);
  const timer = useRef(0);
  const [at, setAt] = useState(0);
  const [hold, setHold] = useState(false);
  const [seen, setSeen] = useState(true);
  const [auto] = useState(() => !calmMotion());
  const n = items.length;
  const slides = [...items, items[0]]; // 末尾重複首張，令最後一張可以繼續向前滑回第一張

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.4 });
    io.observe(box.current);
    return () => {
      io.disconnect();
      clearTimeout(timer.current);
    };
  }, []);

  const step = () => box.current.children[1].offsetLeft - box.current.children[0].offsetLeft;
  const goTo = (i, behavior = auto ? 'smooth' : 'instant') => box.current.scrollTo({ left: i * step(), behavior });
  const onScroll = () => {
    const i = Math.round(box.current.scrollLeft / step());
    setAt(i % n);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => i === n && box.current && goTo(0, 'instant'), 120);
  };
  const stop = paused || hold || !seen;

  return (
    <section aria-roledescription="輪播" aria-label={label}>
      <div aria-hidden="true" className="hero-glow">
        {items.map((x, i) => <img key={x.id} src={coverUrl(x.id)} alt="" style={{ opacity: i === at ? 1 : 0 }} />)}
      </div>
      <div
        ref={box}
        onScroll={onScroll}
        onPointerDown={() => setHold(true)}
        onPointerUp={() => setHold(false)}
        onPointerLeave={() => setHold(false)}
        onTouchStart={() => setHold(true)}
        onTouchEnd={() => setHold(false)}
        onTouchCancel={() => setHold(false)}
        onFocus={(e) => e.target.matches(':focus-visible') && setHold(true)}
        onBlur={() => setHold(false)}
        className="relative -mx-5 flex snap-x snap-mandatory scroll-px-5 gap-4 overflow-x-auto px-5 scrollbar-none"
      >
        {slides.map((x, i) => (
          <button key={i} onClick={x.open} aria-hidden={i === n || undefined} tabIndex={i === at ? 0 : -1} className="no-press w-full shrink-0 snap-start snap-always text-left">
            <Cover id={x.id} lines={x.cover} wide className="w-full rounded-[20px] shadow-glow" />
            <span className="mt-3 block truncate text-t19 font-bold leading-snug">{x.title}</span>
            <span className="mt-0.5 block truncate text-t14 text-mute">{x.meta}</span>
          </button>
        ))}
      </div>
      <div className="mt-1 flex justify-center">
        {items.map((x, i) => (
          <button key={x.id} onClick={() => goTo(i)} aria-label={`第 ${i + 1} 張：${x.title}`} aria-current={i === at || undefined} className="no-press flex h-8 items-center px-[3px]">
            <span className={`block h-[6px] overflow-hidden rounded-full transition-[width] duration-300 ${i === at ? 'w-[26px]' : 'w-[6px]'}`} style={{ background: i === at ? 'rgb(var(--ink) / 0.25)' : 'rgb(var(--ink) / 0.4)' }}>
              {i === at && <span className={`block h-full rounded-full ${auto ? 'hero-fill' : ''}`} style={{ background: 'rgb(var(--ink))', animationPlayState: stop ? 'paused' : 'running' }} onAnimationEnd={() => goTo(at + 1)} />}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
