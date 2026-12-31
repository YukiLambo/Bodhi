/**
 * 液態玻璃按壓：手指按下時，按鈕微微脹起，上面浮出一塊玻璃，放手後彈回。
 * 全 App 共用一個監聽器；底部導覽列與開關自有動畫，不在此處理。
 */
const HOLD = 60; // 稍等才升起，捲動頁面時不會誤閃

export function startPress() {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  let now = null;

  const raise = (p) => {
    p.raised = true;
    // 圖示加文字的按鈕，玻璃只套在圓形圖示上
    const face = p.el.querySelector(':scope > .rounded-full') || p.el;
    const r = face.getBoundingClientRect();
    const small = r.width < 290 && r.height < 72;
    const zoom = small ? 1 + Math.min(0.12, 5 / Math.max(r.width, r.height)) : 1.012;
    p.zoom = zoom;
    p.el.animate([{ transform: 'scale(1)' }, { transform: `scale(${zoom})` }], { duration: 170, easing: 'cubic-bezier(0.2, 0.9, 0.3, 1.3)', fill: 'forwards', id: 'press' });
    if (!small) return;
    const g = document.createElement('span');
    g.className = 'press-glass';
    g.setAttribute('aria-hidden', 'true');
    const radius = getComputedStyle(face).borderRadius;
    const pad = 3;
    Object.assign(g.style, { left: `${r.left - pad}px`, top: `${r.top - pad}px`, width: `${r.width + pad * 2}px`, height: `${r.height + pad * 2}px`, borderRadius: parseFloat(radius) ? radius : `${r.height / 2}px` });
    document.body.append(g);
    g.animate([{ opacity: 0, transform: 'scale(0.86)' }, { opacity: 1, transform: `scale(${zoom})` }], { duration: 170, easing: 'cubic-bezier(0.2, 0.9, 0.3, 1.3)', fill: 'forwards' });
    p.glass = g;
  };

  const drop = (p) => {
    const { el, zoom, glass } = p;
    el.getAnimations().filter((a) => a.id === 'press').forEach((a) => a.cancel());
    el.animate([{ transform: `scale(${zoom})` }, { transform: `scale(${1 - (zoom - 1) * 0.35})`, offset: 0.45 }, { transform: 'scale(1)' }], { duration: 360, easing: 'ease-out' });
    if (!glass) return;
    glass.animate([{ opacity: 1, transform: `scale(${zoom})` }, { opacity: 0, transform: `scale(${zoom * 1.05})` }], { duration: 280, easing: 'ease-out', fill: 'forwards' }).finished.finally(() => glass.remove());
  };

  const release = (tapped) => {
    const p = now;
    if (!p) return;
    now = null;
    clearTimeout(p.timer);
    // 很快的一點也看得見效果
    if (!p.raised && tapped) raise(p);
    if (p.raised) setTimeout(() => drop(p), tapped ? 110 : 0);
  };

  document.addEventListener('pointerdown', (e) => {
    release(false);
    if (e.button || calm.matches) return;
    const el = e.target.closest?.('button, a[href]');
    if (!el || el.disabled || el.closest('.nav-bar, .no-press') || el.getAttribute('role') === 'switch') return;
    now = { el, raised: false };
    now.timer = setTimeout(raise, HOLD, now);
  }, { passive: true });
  document.addEventListener('pointerup', () => release(true), { passive: true });
  document.addEventListener('pointercancel', () => release(false), { passive: true });
}
