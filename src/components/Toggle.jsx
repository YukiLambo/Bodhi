export default function Toggle({ on, onChange, label }) {
  return (
    <button role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} className="grid h-11 shrink-0 place-items-center">
      <span className={`relative block h-[31px] w-[51px] rounded-full transition-colors duration-200 ${on ? 'bg-ink' : 'bg-mute/40'}`}>
        <span className={`absolute top-[2px] h-[27px] w-[27px] rounded-full bg-bg shadow transition-all duration-200 ${on ? 'left-[22px]' : 'left-[2px]'}`} />
      </span>
    </button>
  );
}
