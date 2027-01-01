/* 徽章圖案由 scripts/art/badges.cjs 繪製：暖金用礦物色平塗，夜金用金線刺繡。
   未顯示的一張為 display:none，配合 lazy 便不會下載。 */
const src = (look, glyph) => `${import.meta.env.BASE_URL}badges/${look}/${glyph}.webp`;

/** 一枚徽章；未獲得時褪色顯示 */
export default function Badge({ glyph, on, className = '' }) {
  const img = (look, show) => <img src={src(look, glyph)} alt="" width="300" height="300" loading="lazy" decoding="async" draggable="false" className={`${show} h-auto w-full ${on ? '' : 'opacity-45 grayscale sepia-[.55]'}`} />;
  return <span className={`block ${className}`} aria-hidden="true">{img('light', 'block dark:hidden')}{img('dark', 'hidden dark:block')}</span>;
}
