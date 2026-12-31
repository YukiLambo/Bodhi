import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Bookmark, ChevronRight, PenLine, Phone, X } from 'lucide-react';
import { useApp } from '../store/AppStore';
import Sheet from './Sheet';
import kit from '../data/emergencyKit.json';
import { BEATS, CYCLE, TOTAL, fullness, phaseOf } from '../data/breath';
import { playBeats } from '../lib/haptics';

const WORDS = { in: ['吸氣', '慢慢吸滿'], hold: ['屏息', '停留在這裏'], out: ['吐氣', '把緊繃輕輕放下'], end: ['很好', '感受此刻的身體'] };

/** 全黑冥想畫面：蓮花影片的節奏已按 breath.js 剪好（每次 15 秒，重複 4 次） */
function Breathing({ vibrate, onDone, onClose }) {
  const [round, setRound] = useState(0);
  const [t, setT] = useState(0);
  const video = useRef(null);
  const [film, setFilm] = useState(true);
  useEffect(() => {
    const v = video.current;
    let id;
    let stop = () => {};
    let start = 0;
    let cycle = 0;
    let gone = false;
    const step = () => {
      const s = Math.min(TOTAL, (performance.now() - start) / 1000);
      setT(s);
      if (s >= TOTAL) return;
      const c = Math.floor(s / CYCLE);
      if (v && c !== cycle) {
        // 每次呼吸由合攏的蓮花重新播放，節奏不會走樣
        cycle = c;
        v.currentTime = s % CYCLE;
        v.play().catch(() => {});
      }
      id = requestAnimationFrame(step);
    };
    const begin = () => {
      if (start || gone) return;
      start = performance.now() - (v?.currentTime || 0) * 1000;
      if (vibrate) stop = playBeats(BEATS);
      step();
    };
    setT(0);
    if (v) {
      v.currentTime = 0;
      // 影片開始播放才計時；省電模式等情況不准播放時，改用靜態蓮花縮放
      v.play().then(begin).catch(() => { if (!gone) { setFilm(false); begin(); } });
    }
    const late = setTimeout(begin, v ? 2500 : 0);
    // 由其他 App 返回時，對準當下的呼吸
    const back = () => {
      if (document.hidden || !start || !v) return;
      const s = (performance.now() - start) / 1000;
      if (s < TOTAL) { v.currentTime = s % CYCLE; v.play().catch(() => {}); }
    };
    document.addEventListener('visibilitychange', back);
    return () => {
      gone = true;
      clearTimeout(late);
      cancelAnimationFrame(id);
      document.removeEventListener('visibilitychange', back);
      stop();
    };
  }, [round, vibrate]);
  // 練習期間保持螢幕亮着
  useEffect(() => {
    let lock;
    let gone = false;
    navigator.wakeLock?.request('screen').then((l) => { if (gone) l.release(); else lock = l; }).catch(() => {});
    return () => { gone = true; lock?.release().catch(() => {}); };
  }, [round]);
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener('keydown', onKey);
    };
  }, [onClose]);
  const phase = phaseOf(t);
  const over = phase === 'end';
  const [label, sub] = WORDS[phase];
  const full = fullness(t);
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="呼吸六十秒" className="dark fixed inset-0 z-50 flex animate-fadeIn flex-col items-center justify-center overflow-hidden bg-black px-6 text-[#f6e8c8]">
      <button onClick={onClose} aria-label="關閉" className="btn-icon bead absolute right-5 top-[calc(env(safe-area-inset-top)+16px)]"><X size={20} className="icon" /></button>
      <div className="relative aspect-square w-[min(112vw,62dvh)] shrink-0" aria-hidden="true">
        {film ? (
          <video ref={video} src="./breath/lotus-slow.mp4" poster="./breath/closed.jpg" muted playsInline preload="auto" onError={() => setFilm(false)} className="h-full w-full object-cover" />
        ) : (
          <img src="./breath/open.jpg" alt="" className="h-full w-full object-cover" style={{ transform: `scale(${0.8 + 0.2 * full})`, opacity: 0.65 + 0.35 * full }} />
        )}
      </div>
      <div className="relative -mt-2 text-center" aria-live="polite">
        <div className="text-t32 font-bold leading-tight">{label}</div>
        <div className="mt-1 text-t16 text-[#cdb487]">{sub}</div>
      </div>
      <div className="mt-6 flex h-[52px] items-center justify-center gap-3">
        {over ? (
          <>
            <button className="btn-ghost" onClick={() => setRound((r) => r + 1)}>再一次</button>
            <button className="btn-primary" onClick={onDone}>繼續</button>
          </>
        ) : <span className="num text-t15 text-[#cdb487]" aria-hidden="true">{Math.ceil(TOTAL - t)} 秒</span>}
      </div>
    </div>,
    document.body,
  );
}

function Hotline() {
  const ref = useRef(null);
  useEffect(() => { ref.current?.scrollIntoView({ block: 'end', behavior: 'smooth' }); }, []);
  return (
    <div ref={ref} className="fill rounded-2xl p-4">
      <div className="text-t17 font-semibold">你不必獨自承受</div>
      <p className="mt-1 text-t16">可以找一位信任的人談談，或致電香港政府的「情緒通」精神健康支援熱線，24 小時有人接聽。</p>
      <a href="tel:18111" className="btn-primary mt-3 w-full"><Phone size={18} className="icon" /> 致電 18111</a>
      <p className="mt-3 text-t14 text-mute">如有即時危險，請致電 <a className="underline" href="tel:999">999</a>。身處其他地方，請聯絡當地的緊急或支援服務。</p>
    </div>
  );
}

/** 當下覺察：選擇感受 → 呼吸六十秒 → 經文與小行動。start 為預先選定的感受 id。 */
export default function CalmSheet({ open, onClose, start }) {
  const { logActivity, go, toggleFavorite, state, notify } = useApp();
  const [step, setStep] = useState(1);
  const [id, setId] = useState(null);
  const [heavy, setHeavy] = useState(false);
  useEffect(() => {
    if (!open) return;
    setId(start || null);
    setStep(start ? 2 : 1);
    setHeavy(false);
  }, [open, start]);
  const feeling = kit.find((e) => e.id === id);
  const favId = `sos-${id}`;
  const fav = state.favorites.some((f) => f.id === favId);
  const breathed = useCallback(() => { logActivity({ sos: id }); setStep(3); }, [id, logActivity]);

  if (open && step === 2) return <Breathing vibrate={state.settings.haptics !== false} onDone={breathed} onClose={onClose} />;
  return (
    <Sheet open={open} onClose={onClose} eyebrow={`第 ${step} 步，共 3 步`} title={['此刻，你感覺如何？', '先一起呼吸六十秒', '給此刻的你'][step - 1]}>
      {step === 1 && (
        <ul className="divide-y divide-line/10">
          {kit.map((e) => (
            <li key={e.id}>
              <button onClick={() => { setId(e.id); setStep(2); }} className="row">
                <span className="flex-1"><span className="block text-t17 font-semibold">{e.emotion}</span><span className="text-t14 text-mute">{e.hint}</span></span>
                <ChevronRight size={20} className="text-mute" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {step === 3 && feeling && (
        <div className="space-y-6">
          <div>
            <p className="sutra text-t21">{feeling.verse}</p>
            <p className="mt-1 text-t14 text-mute">{feeling.verseSource}</p>
          </div>
          <p className="text-t16">{feeling.insight}</p>
          <div className="fill rounded-2xl p-4">
            <div className="mb-1 text-t15 font-semibold">現在可以做的一小步</div>
            <p className="text-t16">{feeling.microAction}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button className="btn-ghost" onClick={() => notify(toggleFavorite({ id: favId, text: feeling.verse, source: feeling.verseSource }) ? '已收藏' : '已取消收藏')}>
              <Bookmark size={18} className="icon" fill={fav ? 'currentColor' : 'none'} /> 收藏
            </button>
            <button className="btn-ghost" onClick={() => { onClose(); go('journal', { emotion: feeling.emotion }); }}><PenLine size={18} className="icon" /> 寫下來</button>
          </div>
          <div className="border-t hairline pt-5">
            <h3 className="text-t17 font-semibold">現在好一點嗎？</h3>
            <div className="mt-3 space-y-2">
              <button className="btn-primary w-full" onClick={onClose}>好一點，完成</button>
              <button className="btn-ghost w-full" onClick={() => { setHeavy(false); setStep(2); }}>再呼吸一次</button>
              {!heavy && <button className="btn-ghost w-full" onClick={() => setHeavy(true)}>仍然很難受</button>}
            </div>
          </div>
          {heavy && <Hotline />}
        </div>
      )}
    </Sheet>
  );
}
