import { User } from 'lucide-react';

/** 頭像：有照片用照片，否則用稱呼的首字 */
export default function Avatar({ settings, className = '', icon = 23, stroke = 1.7 }) {
  const { avatar, name } = settings;
  if (!avatar && !name) return <User size={icon} strokeWidth={stroke} />;
  return (
    <span className={`grid place-items-center overflow-hidden rounded-full border-ink ${className}`}>
      {avatar ? <img src={avatar} alt="" className="h-full w-full object-cover" /> : [...name.trim()][0]}
    </span>
  );
}
