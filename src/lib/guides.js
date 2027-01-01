import { useEffect, useState } from 'react';
import index from '../data/scriptures.json';

/** 導讀目錄隨 App 載入；各經的內容打開時才載入，其後由 Service Worker 快取，可離線重讀 */
const files = import.meta.glob('../data/guides/*.json', { import: 'default' });
export const guides = index;
export const guideOf = (w) => index.find((s) => s.cbeta === w || s.also?.includes(w));
export const loadGuide = (id) => files[`../data/guides/${id}.json`]();

/** ids 為 null 時不載入；回傳 { list, error, retry } */
export function useGuides(ids) {
  const key = ids?.join();
  const [got, setGot] = useState({});
  const [tries, setTries] = useState(0);
  useEffect(() => {
    if (!key) return;
    let live = true;
    setGot({});
    Promise.all(key.split(',').map(loadGuide)).then((list) => live && setGot({ list }), () => live && setGot({ error: true }));
    return () => {
      live = false;
    };
  }, [key, tries]);
  return { ...got, retry: () => setTries((n) => n + 1) };
}
