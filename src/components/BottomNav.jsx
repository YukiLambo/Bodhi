import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { House, SquareCheckBig, PenLine, User } from 'lucide-react';
import { useApp } from '../store/AppStore';
import Avatar from './Avatar';
import SutraIcon from './SutraIcon';

export const TABS = [
  { id: 'home', label: '今日', Icon: House },
  { id: 'scriptures', label: '經藏', Icon: SutraIcon, sub: ['knowledge'] },
  { id: 'plans', label: '計劃', Icon: SquareCheckBig },
  { id: 'journal', label: '日記', Icon: PenLine },
  { id: 'mine', label: '我的', Icon: User, sub: ['remind', 'give', 'settings'] },
];

/** 玻璃邊緣折射。只有 Chromium 能以 SVG 濾鏡處理背景，其他瀏覽器自動沿用模糊玻璃 */
function Lens({ target }) {
  const [size, setSize] = useState(null);
  useEffect(() => {
    if (!window.chrome || !window.CSS?.supports('backdrop-filter', 'url(#a)')) return;
    const ro = new ResizeObserver(() => target.current && setSize([target.current.offsetWidth, target.current.offsetHeight]));
    ro.observe(target.current);
    document.documentElement.classList.add('refract');
    return () => {
      ro.disconnect();
      document.documentElement.classList.remove('refract');
    };
  }, [target]);
  if (!size) return null;
  const [w, h] = size;
  const r = h / 2;
  const map = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><defs><linearGradient id="x"><stop stop-color="#000"/><stop offset="1" stop-color="#f00"/></linearGradient><linearGradient id="y" x2="0" y2="1"><stop stop-color="#000"/><stop offset="1" stop-color="#0f0"/></linearGradient><filter id="b"><feGaussianBlur stdDeviation="7"/></filter></defs><rect width="${w}" height="${h}" fill="url(#x)"/><rect width="${w}" height="${h}" fill="url(#y)" style="mix-blend-mode:screen"/><rect x="9" y="9" width="${w - 18}" height="${h - 18}" rx="${r - 9}" fill="#808000" filter="url(#b)"/></svg>`;
  return (
    <svg className="absolute h-0 w-0" aria-hidden="true">
      <filter id="liquid-lens" x="0" y="0" width={w} height={h} filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
        <feImage href={`data:image/svg+xml,${encodeURIComponent(map)}`} x="0" y="0" width={w} height={h} result="map" />
        {/* 三原色折射幅度略有不同，邊緣出現輕微色散 */}
        {[[-54, '1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0', 'r'], [-48, '0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0', 'g'], [-42, '0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0', 'b']].map(([scale, matrix, id]) => (
          <Fragment key={id}>
            <feDisplacementMap in="SourceGraphic" in2="map" scale={scale} xChannelSelector="R" yChannelSelector="G" result={`d${id}`} />
            <feColorMatrix in={`d${id}`} type="matrix" values={matrix} result={id} />
          </Fragment>
        ))}
        <feBlend in="r" in2="g" mode="screen" result="rg" />
        <feBlend in="rg" in2="b" mode="screen" />
      </filter>
    </svg>
  );
}

/*
 * 液態鏡片：點按或拖動時，選中的膠囊升起成一塊放大鏡片，滑到目標分頁後落下。
 * iPhone 的 Safari 不支援以濾鏡折射背景，故把整列圖示複製成多層，各層裁成由外至內的環，
 * 越近邊緣放大越多，拼成折射的彎曲；最外幾層另有偏紅、偏藍的複本，成為邊緣色散。
 */
const RIM = 11; // 折射邊緣闊度
const RINGS = [0, 0.8, 1.6, 2.5, 3.5, 4.5, 5.6, 6.8, 8.2, 9.6, RIM].map((inset, i) => {
  const zoom = 1.12 + 0.95 * (1 - inset / RIM) ** 1.9;
  const split = 0.055 * (1 - inset / RIM);
  return { inset, rows: i < 7 ? [[zoom * (1 + split), '#ff4b1f'], [zoom * (1 - split), '#1f7bff'], [zoom]] : [[zoom]] };
});
const PILL = 60; // 靜止時膠囊高度
const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function TabFace({ tab: { id, label, Icon }, on, settings }) {
  const stroke = on ? 2.1 : 1.7;
  return (
    <>
      {id === 'mine' ? <Avatar settings={settings} stroke={stroke} className="h-[23px] w-[23px] border-2 text-[11px] font-bold leading-none" /> : <Icon size={23} strokeWidth={stroke} />}
      <span>{label}</span>
    </>
  );
}
const FACE = 'flex flex-col items-center justify-center gap-[3px] rounded-[30px] text-t12';

/** 以彈簧帶動膠囊與鏡片，直接改樣式，不經 React 重繪 */
function useLiquid(bar, pill, lens, index) {
  const s = useRef({ x: null, v: 0, lift: 0, lv: 0, target: 0, up: false, drag: null, raf: 0, t: 0 }).current;

  const api = useRef(null);
  if (!api.current) {
    const geo = () => {
      const w = bar.current.clientWidth;
      const h = bar.current.clientHeight;
      return { w, h, cell: (w - 10) / TABS.length };
    };
    const centre = (i) => 5 + geo().cell * (i + 0.5);
    const paint = () => {
      const { w, h, cell } = geo();
      const L = Math.max(0, Math.min(1.15, s.lift));
      const stretch = Math.min(0.2, Math.abs(s.v) / 5200) * Math.min(1, L);
      const W = (cell + 30 * L) * (1 + stretch);
      const H = (PILL + 17 * L) * (1 - stretch * 0.55);
      const c = Math.max(W / 2 - 3, Math.min(w - W / 2 + 3, s.x)); // 兩端不超出導覽列
      const box = `translate3d(${c - W / 2}px, ${h / 2 - H / 2}px, 0)`;
      const show = Math.min(1, L * 5);
      Object.assign(pill.current.style, { width: `${W}px`, height: `${H}px`, transform: box, opacity: 1 - show });
      Object.assign(lens.current.style, { width: `${W}px`, height: `${H}px`, transform: box, opacity: show, visibility: show ? 'visible' : 'hidden' });
      if (!show) return;
      const rows = lens.current.querySelectorAll('[data-zoom]');
      for (const row of rows) {
        const z = 1 + (row.dataset.zoom - 1) * Math.min(1, L);
        row.style.width = `${w}px`;
        row.style.height = `${h}px`;
        row.style.transformOrigin = `${c}px ${h / 2}px`;
        row.style.transform = `translate3d(${W / 2 - c}px, ${H / 2 - h / 2}px, 0) scale(${z}, ${1 + (z - 1) * (row.dataset.zoom > 1.13 ? 0.5 : 1)})`;
      }
    };
    const step = (now) => {
      const dt = Math.min(0.034, (now - s.t) / 1000 || 0.016);
      s.t = now;
      for (let k = 0; k < 2; k++) {
        const d = dt / 2;
        const goal = s.drag ?? s.target;
        const [kx, cx] = s.drag === null ? [330, 27] : [900, 52];
        s.v += ((goal - s.x) * kx - s.v * cx) * d;
        s.x += s.v * d;
        // 移動途中保持升起，接近目標才落下
        const high = s.up || Math.abs(goal - s.x) > 14 ? 1 : 0;
        s.lv += ((high - s.lift) * 420 - s.lv * (high ? 30 : 34)) * d;
        s.lift += s.lv * d;
      }
      const done = !s.up && Math.abs(s.target - s.x) < 0.2 && Math.abs(s.v) < 4 && Math.abs(s.lift) < 0.01 && Math.abs(s.lv) < 0.1;
      if (done) Object.assign(s, { x: s.target, v: 0, lift: 0, lv: 0, raf: 0 });
      paint();
      if (!done) s.raf = requestAnimationFrame(step);
    };
    const run = () => {
      if (s.raf) return;
      s.t = performance.now();
      s.raf = requestAnimationFrame(step);
    };
    const settle = () => {
      cancelAnimationFrame(s.raf);
      Object.assign(s, { x: s.target, v: 0, lift: 0, lv: 0, raf: 0 });
      paint();
    };
    api.current = { centre, run, settle, nearest: (x) => Math.max(0, Math.min(TABS.length - 1, Math.floor((x - 5) / geo().cell))) };
  }

  useLayoutEffect(() => {
    const { centre, run, settle } = api.current;
    s.target = centre(index);
    if (s.x === null || still()) settle();
    else run();
  }, [index, s]);

  // 視窗大小改變時直接就位
  useEffect(() => {
    const fit = () => {
      s.target = api.current.centre(index);
      api.current.settle();
    };
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [index, s]);

  useEffect(() => () => cancelAnimationFrame(s.raf), [s]);
  return [s, api.current];
}

export default function BottomNav() {
  const { nav, go, reading, state } = useApp();
  const bar = useRef(null);
  const pill = useRef(null);
  const lens = useRef(null);
  const press = useRef({ id: null, x: 0, at: 0 });
  const index = Math.max(0, TABS.findIndex(({ id, sub }) => nav.tab === id || sub?.includes(nav.tab)));
  const [s, liquid] = useLiquid(bar, pill, lens, index);

  const local = (e) => e.clientX - bar.current.getBoundingClientRect().left;
  const down = (e) => {
    if (e.button || still()) return;
    press.current = { id: e.pointerId, x: local(e), at: 0, moved: false };
    s.up = true;
    s.target = liquid.centre(liquid.nearest(local(e)));
    liquid.run();
  };
  const move = (e) => {
    const p = press.current;
    if (p.id !== e.pointerId) return;
    const x = local(e);
    if (!p.moved && Math.abs(x - p.x) < 7) return;
    if (!p.moved) {
      p.moved = true;
      bar.current.setPointerCapture(e.pointerId);
    }
    s.drag = Math.max(liquid.centre(0) - 8, Math.min(liquid.centre(TABS.length - 1) + 8, x));
  };
  const end = (e) => {
    const p = press.current;
    if (p.id !== e.pointerId) return;
    p.id = null;
    s.up = false;
    s.drag = null;
    const to = e.type === 'pointerup' ? liquid.nearest(p.moved ? local(e) : p.x) : index;
    s.target = liquid.centre(to);
    liquid.run();
    if (e.type !== 'pointerup') return;
    p.at = Date.now();
    if (to !== index || !p.moved) go(TABS[to].id);
  };
  // 鍵盤與輔助工具只會送出 click；手指點按已在 pointerup 處理
  const click = (id) => Date.now() - press.current.at > 600 && go(id);

  return (
    <nav
      aria-label="主導覽"
      className={`fixed inset-x-0 bottom-0 z-40 flex justify-center px-4 pb-[calc(env(safe-area-inset-bottom)+14px)] transition-all duration-300 ${reading ? 'invisible translate-y-full opacity-0' : ''}`}
    >
      <Lens target={bar} />
      <div
        ref={bar}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={end}
        onPointerCancel={end}
        className="nav-bar glass glass-lens h-[70px] w-full max-w-md rounded-[35px]"
      >
        <span ref={pill} className="bead absolute left-0 top-0 rounded-full" aria-hidden="true" />
        <div className="relative grid h-full grid-cols-5 p-[5px]">
          {TABS.map((t, i) => (
            <button key={t.id} onClick={() => click(t.id)} className={`${FACE} ${i === index ? 'font-semibold' : 'font-medium'}`} aria-current={i === index ? 'page' : undefined}>
              <TabFace tab={t} on={i === index} settings={state.settings} />
            </button>
          ))}
        </div>
        <div ref={lens} className="nav-lens" aria-hidden="true">
          {RINGS.map(({ inset, rows }) => (
            <div key={inset} className="nav-lens-ring" style={{ clipPath: `inset(${inset}px round 99px)` }}>
              {rows.map(([zoom, tint]) => (
                <div key={zoom} data-zoom={zoom} className="absolute left-0 top-0 grid grid-cols-5 p-[5px]" style={tint && { color: tint, opacity: 0.8 }}>
                  {TABS.map((t) => <span key={t.id} className={`${FACE} font-semibold`}><TabFace tab={t} on settings={state.settings} /></span>)}
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </nav>
  );
}
