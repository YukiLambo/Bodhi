import { ChevronLeft } from 'lucide-react';

export default function PageHeader({ title, subtitle, right, onBack }) {
  return (
    <header className="pb-1 pt-[calc(env(safe-area-inset-top)+16px)]">
      {onBack && (
        <button onClick={onBack} aria-label="返回" className="btn-icon glass mb-3">
          <ChevronLeft size={22} className="icon" />
        </button>
      )}
      <div className="flex min-h-[44px] items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-[26px] leading-tight">{title}</h1>
          {subtitle && <p className="mt-1.5 text-[15px] text-mute">{subtitle}</p>}
        </div>
        {right && <div className="shrink-0">{right}</div>}
      </div>
    </header>
  );
}
