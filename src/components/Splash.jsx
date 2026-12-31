import { useEffect, useRef, useState } from 'react';

/**
 * 「菩提 Bodhi」開場動畫：晨光漸照佛陀（影片 8 秒）
 * 0–4.6s 光自樹間灑落 → 3.8s 底部題字浮現，「照見當下」再慢慢顯現 → 影片結束後 0.7s 淡出入頁
 * 影片未能播放（網絡緩慢、省電模式）或使用者選擇減少動態時，改以靜態完成畫面呈現。
 * 每次開啟 App（每個瀏覽器分頁工作階段）播放一次，點一下可略過（不另顯示提示）。
 */
const KEY = 'bodhi.splash';
const ASSETS = `${import.meta.env.BASE_URL}splash/`;
const TITLE_AT = 3.8; // 光照及佛陀的時刻（秒）
const START_TIMEOUT = 3000; // 影片逾時未開始即改用靜態畫面
const STILL_HOLD = 4500;
const FADE_OUT = 700;

export default function Splash() {
  const [show, setShow] = useState(() => {
    try {
      return !sessionStorage.getItem(KEY);
    } catch {
      return true;
    }
  });
  const [still, setStill] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [title, setTitle] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const video = useRef(null);

  useEffect(() => {
    if (!show) return;
    try {
      sessionStorage.setItem(KEY, '1');
    } catch {}
  }, [show]);

  // 影片遲遲未開始，或中途停滯，都不應把使用者留在開場畫面
  useEffect(() => {
    if (!show || still) return;
    let last = 0;
    const t = setInterval(() => {
      const now = video.current?.currentTime ?? 0;
      if (now === last && !video.current?.ended) setStill(true);
      last = now;
    }, START_TIMEOUT);
    return () => clearInterval(t);
  }, [show, still]);

  useEffect(() => {
    if (!show || !still) return;
    const t = setTimeout(() => setLeaving(true), STILL_HOLD);
    return () => clearTimeout(t);
  }, [show, still]);

  useEffect(() => {
    if (!leaving) return;
    const t = setTimeout(() => setShow(false), FADE_OUT);
    return () => clearTimeout(t);
  }, [leaving]);

  if (!show) return null;
  return (
    <div className={`splash ${leaving ? 'splash-leaving' : ''}`} onClick={() => setLeaving(true)} aria-hidden="true">
      <div className="splash-stage">
        {still ? (
          <img className="splash-media splash-still" src={`${ASSETS}end.jpg`} alt="" />
        ) : (
          <video
            ref={video}
            className="splash-media"
            src={`${ASSETS}light.mp4`}
            poster={`${ASSETS}start.jpg`}
            autoPlay
            muted
            playsInline
            preload="auto"
            onTimeUpdate={(e) => e.currentTarget.currentTime >= TITLE_AT && setTitle(true)}
            onEnded={() => setLeaving(true)}
            onError={() => setStill(true)}
          />
        )}
        <div className={`splash-text ${title || still ? 'splash-text-on' : ''}`}>
          <div className="flex items-center justify-center gap-3 font-serif leading-none">
            <span className="text-[19px] tracking-[0.22em]">菩提</span>
            {/* 大寫字母較字框矮，故字號略大，令高度與中文一致 */}
            <span className="-mr-[0.14em] text-[23px] tracking-[0.14em]">BODHI</span>
          </div>
          <div className="splash-motto pl-[0.6em] font-serif text-[13px] leading-none tracking-[0.6em]">照見當下</div>
        </div>
      </div>
    </div>
  );
}
