import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useApp } from '../store/AppStore';
import { badges } from '../lib/badges';
import Badge from './Badge';

const typing = () => /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName);

/** 獲得徽章的提示。正在打字或讀經時先不打擾，停下後才顯示。 */
export default function Award() {
  const { state, patch, reading, go } = useApp();
  const [won, setWon] = useState([]);
  const [tick, setTick] = useState(0);
  const ok = useRef(null);

  useEffect(() => {
    const later = () => setTimeout(() => setTick((n) => n + 1), 300);
    document.addEventListener('focusout', later);
    return () => document.removeEventListener('focusout', later);
  }, []);

  useEffect(() => {
    if (state.earned && (reading || typing())) return;
    const fresh = badges(state).filter((b) => b.on && !b.at);
    if (state.earned && !fresh.length) return;
    const now = Date.now();
    patch('earned', (e) => ({ ...e, ...Object.fromEntries(fresh.map((b) => [b.id, now])) }));
    if (state.earned) setWon((w) => [...w, ...fresh.filter((b) => !w.some((x) => x.id === b.id))]);
  }, [state, reading, tick, patch]);

  const open = won.length > 0;
  const close = () => setWon([]);
  useEffect(() => {
    if (!open) return;
    ok.current?.focus({ preventScroll: true });
    const onKey = (e) => e.key === 'Escape' && close();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  if (!open) return null;
  const one = won.length === 1;
  return createPortal(
    <div className="fixed inset-0 z-[70] grid place-items-center px-6" role="dialog" aria-modal="true" aria-label="獲得徽章">
      <button aria-label="關閉" className="absolute inset-0 animate-fadeIn bg-black/55" onClick={close} />
      <div className="award relative w-full max-w-sm animate-fadeUp rounded-[28px] px-6 pb-6 pt-8 text-center shadow-soft">
        <p className="text-t15 text-mute">{one ? '獲得徽章' : `獲得 ${won.length} 枚徽章`}</p>
        <ul className={one ? 'mt-3' : 'mt-4 grid max-h-[52dvh] grid-cols-2 gap-x-3 gap-y-5 overflow-y-auto'}>
          {won.map((b) => (
            <li key={b.id} className={!one && won.length % 2 && b === won[0] ? 'col-span-2' : ''}>
              <Badge glyph={b.glyph} on className={`award-badge mx-auto ${one ? 'w-[190px]' : 'w-[112px]'}`} />
              <h2 className={`mt-2 ${one ? 'text-t24' : 'text-t17'}`}>{b.t}</h2>
              <p className="mt-0.5 text-t14 leading-snug text-mute">{b.s}</p>
            </li>
          ))}
        </ul>
        <button ref={ok} className="btn-primary mt-6 w-full" onClick={close}>隨喜收下</button>
        <button className="mt-1 h-11 w-full text-t15 font-medium text-mute" onClick={() => { close(); go('mine', { medals: true }); }}>查看我的徽章</button>
      </div>
    </div>,
    document.body,
  );
}
