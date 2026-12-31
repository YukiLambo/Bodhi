const mask = `url(${import.meta.env.BASE_URL}icons/seal.svg) center / contain no-repeat`;

/** 佛面印章標誌：以遮罩上色，金色隨暖金／夜金外觀轉換 */
export default function Seal({ className = '' }) {
  return <span role="img" aria-label="菩提 Bodhi 標誌" className={`block shrink-0 bg-gold ${className}`} style={{ mask, WebkitMask: mask }} />;
}
