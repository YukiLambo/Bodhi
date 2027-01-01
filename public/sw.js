/* 菩提 Bodhi Service Worker：App 殼層快取優先，支援離線使用 */
const CACHE = 'bodhi-v12';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/icon.svg', './icons/favicon.svg', './icons/seal.svg', './gold.jpg', './xuan.webp', './avatar.webp', './breath/closed.jpg', './breath/open.jpg', './splash/start.jpg', './splash/end.jpg'];
const VIDEOS = ['./splash/light.mp4', './breath/lotus.mp4'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'no-cache' })))).then(() => self.skipWaiting()));
  // 開場影片另行快取，失敗亦不妨礙安裝
  [...VIDEOS, './splash/dawn.mp4', './breath/lotus-slow.mp4'].forEach((v) => caches.open(CACHE).then((c) => c.add(v)).catch(() => {}));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

// 影片以 Range 分段請求，須由快取的完整檔案切出 206 回應（Safari 必需）
async function videoResponse(req) {
  const hit = await caches.match(req.url);
  if (!hit) return fetch(req);
  const m = /^bytes=(\d+)-(\d*)$/.exec(req.headers.get('range') || '');
  if (!m) return hit;
  const blob = await hit.blob();
  const start = Number(m[1]);
  const end = m[2] ? Math.min(Number(m[2]), blob.size - 1) : blob.size - 1;
  if (start > end) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${blob.size}` } });
  return new Response(blob.slice(start, end + 1), {
    status: 206,
    headers: {
      'Content-Type': 'video/mp4',
      'Content-Length': String(end - start + 1),
      'Content-Range': `bytes ${start}-${end}/${blob.size}`,
      'Accept-Ranges': 'bytes',
    },
  });
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin && url.pathname.endsWith('.mp4')) {
    e.respondWith(videoResponse(req));
    return;
  }
  // 頁面導覽：網路優先，離線時回退快取
  if (req.mode === 'navigate') {
    // no-cache：每次向伺服器核對，避免 GitHub Pages 的 10 分鐘快取令人看到舊版
    e.respondWith(
      fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' })
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put('./index.html', copy));
          return res;
        })
        .catch(() => caches.match('./index.html')),
    );
    return;
  }
  // 同源靜態資源與 Google Fonts：快取優先
  if (url.origin === location.origin || url.hostname.endsWith('googleapis.com') || url.hostname.endsWith('gstatic.com')) {
    e.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok || res.type === 'opaque') {
              const copy = res.clone();
              caches.open(CACHE).then((c) => c.put(req, copy));
            }
            return res;
          }),
      ),
    );
  }
});
