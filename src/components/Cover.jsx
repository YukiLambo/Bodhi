import { DARK_INK } from '../data/discover';

export const coverUrl = (id) => `${import.meta.env.BASE_URL}covers/${id}.webp`;

/** 封面：插畫不含文字，題字由 App 排上，放大縮小都清晰。wide 為文章頁首的橫幅 */
export default function Cover({ id, lines, className = '', wide = false }) {
  const ink = DARK_INK[id];
  const [main, sub] = lines;
  const size = wide ? 8.4 : main.length > 7 ? 10 : main.length > 5 ? 12.5 : main.length > 4 ? 15 : 18;
  return (
    <span aria-hidden="true" className={`relative block overflow-hidden ${className}`} style={{ aspectRatio: wide ? '16 / 10' : '1', containerType: 'inline-size', background: '#3a2a16' }}>
      <img src={coverUrl(id)} alt="" loading="lazy" decoding="async" draggable="false" className="absolute inset-0 h-full w-full object-cover" style={{ objectPosition: wide ? '50% 88%' : '50% 50%' }} />
      <span className="absolute inset-x-0 top-0 flex flex-col" style={{ padding: wide ? '5cqw 6cqw' : '8.5cqw 8.5cqw', gap: '2cqw', color: ink || '#fffaf0', textShadow: ink ? 'none' : '0 1px 10px rgb(0 0 0 / 0.28)' }}>
        <span className="font-bold leading-[1.15]" style={{ fontSize: `${size}cqw`, letterSpacing: '0.02em' }}>{main}</span>
        {sub && <span className="font-medium leading-tight" style={{ fontSize: wide ? '4cqw' : '7.6cqw', opacity: 0.92 }}>{sub}</span>}
      </span>
    </span>
  );
}
