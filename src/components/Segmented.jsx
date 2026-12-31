export default function Segmented({ options, value, onChange, className = '' }) {
  return (
    <div className={`-mx-5 flex gap-2 overflow-x-auto px-5 scrollbar-none ${className}`} role="tablist">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            role="tab"
            aria-selected={active}
            onClick={() => onChange(o.value)}
            className={`min-h-[44px] shrink-0 whitespace-nowrap rounded-full px-5 text-[15px] font-medium ${active ? 'bg-ink text-bg' : 'fill'}`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
