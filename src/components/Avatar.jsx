/** 頭像：使用者的照片，未設定時用預設的金色禪坐圖 */
export default function Avatar({ settings, className = '' }) {
  return (
    <span className={`block overflow-hidden rounded-full border-ink ${className}`}>
      <img src={settings.avatar || `${import.meta.env.BASE_URL}avatar.webp`} alt="" className="h-full w-full object-cover" />
    </span>
  );
}
