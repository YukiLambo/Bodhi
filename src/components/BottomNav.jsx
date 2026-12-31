import { Fragment, useEffect, useRef, useState } from 'react';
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

export default function BottomNav() {
  const { nav, go, reading, state } = useApp();
  const bar = useRef(null);
  return (
    <nav
      aria-label="主導覽"
      className={`fixed inset-x-0 bottom-0 z-40 flex justify-center px-4 pb-[calc(env(safe-area-inset-bottom)+14px)] transition-all duration-300 ${reading ? 'invisible translate-y-full opacity-0' : ''}`}
    >
      <Lens target={bar} />
      <div ref={bar} className="glass glass-lens grid h-[70px] w-full max-w-md grid-cols-5 rounded-[35px] p-[5px]">
        {TABS.map(({ id, label, Icon, sub }) => {
          const active = nav.tab === id || sub?.includes(nav.tab);
          return (
            <button
              key={id}
              onClick={() => go(id)}
              className={`flex flex-col items-center justify-center gap-[3px] rounded-[30px] text-t12 ${active ? 'bead font-semibold' : 'font-medium'}`}
              aria-current={active ? 'page' : undefined}
            >
              {id === 'mine' ? <Avatar settings={state.settings} stroke={active ? 2.1 : 1.7} className="h-[23px] w-[23px] border-2 text-[11px] font-bold leading-none" /> : <Icon size={23} strokeWidth={active ? 2.1 : 1.7} />}
              <span>{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
