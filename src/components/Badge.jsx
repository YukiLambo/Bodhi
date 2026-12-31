import { useId } from 'react';

/* 徽章圖案：原創線條，畫在以 (0,0) 為中心、半徑約 26 的範圍內 */
const around = (n, draw, from = 0) => Array.from({ length: n }, (_, i) => <g key={i} transform={`rotate(${from + (360 / n) * i})`}>{draw(i)}</g>);
const petal = (w, h, y = 0) => `M0 ${y}C${-w} ${y - h * 0.35} ${-w * 0.8} ${y - h * 0.75} 0 ${y - h}C${w * 0.8} ${y - h * 0.75} ${w} ${y - h * 0.35} 0 ${y}Z`;
const lean = (angles, w, h, y) => angles.map((a) => <path key={a} className="f" d={petal(w, h)} transform={`translate(0 ${y}) rotate(${a})`} />);
const wave = (y, w = 20) => <path key={y} d={`M${-w} ${y}q${w / 4} -4 ${w / 2} 0t${w / 2} 0t${w / 2} 0t${w / 2} 0`} />;

const GLYPHS = {
  sprout: <><path d="M0 20V-2" /><path className="f" d="M0 2C-4-10-14-13-21-12C-20-2-11 4 0 2Z" /><path className="f" d="M0-4C2-15 11-20 19-20C20-10 12-3 0-4Z" /><path d="M-15 20Q0 14 15 20" /></>,
  bud: <><path d="M0 24C-1 14 1 10 0 4" /><path className="f" d={petal(13, 28, 6)} /><path d="M0 6C-5-2-5-12 0-22M0 6C5-2 5-12 0-22" /><path className="f" d="M0 17C7 10 14 10 19 13C13 20 6 21 0 17Z" /></>,
  lotus: <>{lean([-62, 62, -32, 32, 0], 9, 30, 11)}{wave(19)}</>,
  bloom: <>{lean([-82, 82], 8, 27, 9)}{lean([-55, 55], 9, 30, 9)}{lean([-28, 28], 9, 32, 9)}{lean([0], 9, 33, 9)}<path d="M-20 15H20M-14 20H14" /><circle className="s" cy="-27" r="1.8" /></>,
  sunrise: <><circle className="f" cy="-3" r="8" />{[-90, -60, -30, 0, 30, 60, 90].map((a) => <path key={a} d="M0-12V-17" transform={`translate(0 -3) rotate(${a})`} />)}<path className="f" d="M-26 19L-12 4L-1 14L10 6L26 19Z" /></>,
  stupa: <><path className="f" d="M-5-11L-2-22H2L5-11Z" /><path d="M-4-14.500H4M-3-18H3" /><circle className="s" cy="-25" r="2" /><path className="f" d="M-13 6C-15-7-8-11 0-11S15-7 13 6Z" /><path className="f" d="M-17 6H17V12H-17Z" /><path className="f" d="M-22 12H22V19H-22Z" /><path d="M-4 6V1Q0-5 4 1V6" /></>,
  book: <><path className="f" d="M0-10C-7-16-16-16-23-13V14C-16 11-7 11 0 17C7 11 16 11 23 14V-13C16-16 7-16 0-10Z" /><path d="M0-10V17M-17-6Q-11-7-6-4M-17 1Q-11 0-6 3M17-6Q11-7 6-4M17 1Q11 0 6 3" /></>,
  scroll: <><path className="f" d="M-17-13H17V13H-17Z" /><path className="f" d="M-22-18H-16V18H-22ZM16-18H22V18H16Z" /><path d="M-9-7V7M-3-7V4M3-7V7M9-7V2" /></>,
  shelf: <><path className="f" d="M-20-17H-11V17H-20Z" /><path className="f" d="M-11-12H-3V17H-11Z" /><path className="f" d="M-3-19H6V17H-3Z" /><path className="f" d="M9-13L16-15L23 15L16 17Z" /><path d="M-24 20H25M-18-10H-13M-1-12H4M-9-6H-5" /></>,
  leaf: <><path className="f" d="M0 25C1 18 0 14 0 12C-14 13-22 5-21-4C-20-14-8-15 0-23C8-15 20-14 21-4C22 5 14 13 0 12" /><path d="M0 12V-14M0 5L-12-3M0 5L12-3M0-3L-8-9M0-3L8-9" /></>,
  brush: <><path className="f" d="M22-23L6-1L1-5L18-25Z" /><path className="f" d="M1-5L6-1C5 8-2 11-10 12C-6 7-6-1 1-5Z" /><path d="M-22 20C-14 14-8 22 0 18S12 15 20 19" /></>,
  jewel: <><path className="f" d="M0-20C4-12 14-7 14 3A14 14 0 0 1-14 3C-14-7-4-12 0-20Z" /><path d="M-6 5A7 7 0 0 0 1 11" /><path d="M-22 21Q0 12 22 21M-17-10L-22-14M17-10L22-14M-20 3H-25M20 3H25" /></>,
  mirror: <><circle className="f" cy="-7" r="17" /><circle cy="-7" r="12" /><path d="M-6-9Q-4-14 1-14" /><path className="f" d="M-13 22Q-12 15-4 13L0 10L4 13Q12 15 13 22Z" /></>,
  moon: <><path className="f" d="M8-21A21 21 0 1 0 20 10A17 17 0 0 1 8-21Z" /><circle className="s" cx="14" cy="-7" r="1.8" /><circle className="s" cx="20" cy="-17" r="1.3" /></>,
  heart: <><path className="f" d="M0 9C-15-1-17-9-13-15C-9-20-2-18 0-12C2-18 9-20 13-15C17-9 15-1 0 9Z" /><path d="M-23 8C-18 18-9 21 0 21S18 18 23 8M-15 8C-11 13-6 15 0 15S11 13 15 8" /></>,
  turn: <><path d="M15-13A20 20 0 1 0 20 2" /><path d="M16-22V-12H6" /><path className="f" d={petal(7, 19, 9)} /><path className="f" d={petal(6, 15, 9)} transform="rotate(-48 0 9)" /><path className="f" d={petal(6, 15, 9)} transform="rotate(48 0 9)" /></>,
  drop: <><path className="f" d="M0-25C3-16 9-12 9-5A9 9 0 0 1-9-5C-9-12-3-16 0-25Z" /><ellipse cy="14" rx="9" ry="3" /><ellipse cy="14" rx="17" ry="6" /><ellipse cy="14" rx="25" ry="9" /></>,
  cloud: <><circle className="f" cx="8" cy="-9" r="9" />{around(8, () => <path d="M0-12.5V-16" />).map((x, i) => <g key={i} transform="translate(8 -9)">{x}</g>)}<path className="f" d="M-15 15A9 9 0 0 1-14-2A11 11 0 0 1 7-1A8.500 8.500 0 0 1 12 15Z" /></>,
  lamp: <><path className="f" d="M0-24C5-17 7-14 7-10A7 7 0 0 1-7-10C-7-14-5-17 0-24Z" /><path className="f" d="M-20-1H20C18 8 10 11 5 11H-5C-10 11-18 8-20-1Z" /><path className="f" d="M-10 21L-5 11H5L10 21Z" /></>,
  wheel: <><circle className="f" r="22" /><circle r="16" />{around(8, () => <path d="M0-5V-16M0-22V-25.500" />)}<circle className="s" r="5" /></>,
  bell: <><path d="M-4-20A4 4 0 1 1 4-20" /><path className="f" d="M-9-17H9C13-9 12 4 17 14H-17C-12 4-13-9-9-17Z" /><path d="M-12-3H12M-15 8H15" /><circle className="s" cy="19" r="3" /></>,
  drum: <><ellipse className="f" cy="-9" rx="20" ry="8" /><path className="f" d="M-20-9C-24 1-22 10-18 15A19 7 0 0 0 18 15C22 10 24 1 20-9A20 8 0 0 1-20-9Z" />{[-13, -4.5, 4.5, 13].map((x) => <circle key={x} className="s" cx={x} cy={x * x * -0.012 + 5} r="1.500" />)}<path d="M8-24L-3-11M-3-11h.1" /></>,
  mala: <><g transform="translate(0 -4)">{around(14, () => <circle className="f" cy="-17" r="3.500" />, 12.86)}</g><circle className="s" cy="14" r="3.500" /><path d="M0 18V21M-4 27L0 21L4 27M0 21V27" /></>,
  incense: <><path d="M0-2V-13M-6-2V-10M6-2V-10" /><path d="M0-15C-5-19 5-22 0-27" /><path className="f" d="M-18-1H18C18 9 12 14 0 14S-18 9-18-1Z" /><path d="M-18 2H-23V-4M18 2H23V-4" /><path className="f" d="M-10 12L-13 21H-7L-4 14ZM10 12L13 21H7L4 14Z" /></>,
  flower: <>{around(6, () => <path className="f" d={petal(9, 20, -4)} />)}<circle className="s" r="4.500" /></>,
  conch: <><path className="f" d="M-4-24C12-22 21-10 17 3C14 13 4 17-6 25C-5 16-10 13-14 6C-19-5-14-13-4-24Z" /><path d="M-4-24C-1-17-7-13-14-6M-9-1C0-4 9-9 13-17M-13 7C-3 6 10 2 18-3M-1 3C1 9-1 15-5 19" /></>,
  bowl: <><path className="f" d="M-22-2H22C21 11 13 19 0 19S-21 11-22-2Z" /><path d="M-10 19V22H10V19M-19 5Q0 10 19 5" /><path className="f" d={petal(5, 15, -5)} /><path className="f" d={petal(5, 13)} transform="translate(-4 -5) rotate(-42)" /><path className="f" d={petal(5, 13)} transform="translate(4 -5) rotate(42)" /></>,
};

const ring = (n, r, d) => {
  const p = Array.from({ length: n * 12 }, (_, i) => {
    const a = (i / (n * 12)) * Math.PI * 2 - Math.PI / 2;
    const q = r + d * Math.abs(Math.cos((n * (a + Math.PI / 2)) / 2));
    return `${(Math.cos(a) * q).toFixed(1)} ${(Math.sin(a) * q).toFixed(1)}`;
  });
  return `M${p.join('L')}Z`;
};
const poly = (n, r) => `M${Array.from({ length: n }, (_, i) => { const a = ((i + 0.5) / n) * Math.PI * 2 - Math.PI / 2; return `${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`; }).join('L')}Z`;
const box = (r, c) => `M${c - r} ${-r}H${r - c}Q${r} ${-r} ${r} ${c - r}V${r - c}Q${r} ${r} ${r - c} ${r}H${c - r}Q${-r} ${r} ${-r} ${r - c}V${c - r}Q${-r} ${-r} ${c - r} ${-r}Z`;

/* 五類各有外形與金色調：[外形, 內框, 亮, 中, 暗, 線, 圖案縮放] */
const FRAMES = {
  days: [ring(12, 41, 6), ring(12, 35, 5), '#FBE7A8', '#E3B13F', '#B97C17', '#5A3706', 1],
  read: [box(42, 13), box(36, 9), '#8A5A22', '#5E3910', '#341D05', '#F7DC98', 1.05],
  heart: ['M47 0A47 47 0 1 1-47 0A47 47 0 1 1 47 0Z', 'M40 0A40 40 0 1 1-40 0A40 40 0 1 1 40 0Z', '#FFFBEC', '#F3E2B8', '#D9BB7A', '#7A4E10', 1.02],
  work: [poly(8, 49), poly(8, 42), '#EDB982', '#C17D3C', '#83481A', '#FFF1D2', 1.02],
  give: [ring(6, 38, 9), ring(6, 32, 8), '#FCDDA6', '#E79F4A', '#B4631B', '#552A06', 0.95],
};

/** 一枚徽章；未獲得時只顯示淡色輪廓 */
export default function Badge({ glyph, kind, on, className = '' }) {
  const id = useId().replace(/:/g, '');
  const [shape, inner, hi, mid, lo, line, k] = FRAMES[kind];
  return (
    <svg viewBox="-52 -52 104 104" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0.15" y1="0" x2="0.85" y2="1"><stop stopColor={hi} /><stop offset="0.5" stopColor={mid} /><stop offset="1" stopColor={lo} /></linearGradient>
        <linearGradient id={`${id}r`} x1="0.85" y1="1" x2="0.15" y2="0"><stop stopColor={hi} /><stop offset="1" stopColor={lo} /></linearGradient>
      </defs>
      {on ? <><path d={shape} fill={`url(#${id}r)`} /><path d={inner} fill={`url(#${id})`} stroke={line} strokeOpacity="0.35" strokeWidth="1" /></> : <><path d={shape} className="fill-gold/10 stroke-gold/40" strokeWidth="1.2" /><path d={inner} className="fill-none stroke-gold/25" strokeWidth="1" /></>}
      <g className={`emblem ${on ? '' : 'text-gold opacity-50'}`} style={on ? { color: line } : undefined} transform={`scale(${k})`}>{GLYPHS[glyph]}</g>
    </svg>
  );
}
