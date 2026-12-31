import { useEffect, useState } from 'react';
import { Bookmark, ChevronDown, Copy, Highlighter, PenLine, Share, X } from 'lucide-react';
import { useApp } from '../store/AppStore';
import { shareText } from '../lib/share';

/**
 * 閱讀工具列（讀經與大藏經共用）。
 * item：{ id, text, source, open }；extra：額外按鈕 [{ Icon, label, on, act }]
 */
export default function ReadPanel({ item, title, extra = [], onHide, onClose }) {
  const { state, patch, toggleFavorite, notify } = useApp();
  const mark = state.marks[item.id] || {};
  const fav = state.favorites.some((f) => f.id === item.id);
  const [noting, setNoting] = useState(false);
  const [note, setNote] = useState('');
  useEffect(() => setNoting(false), [item.id]);

  const set = (p) =>
    patch('marks', (all) => {
      const next = { ...all[item.id], ...p, text: item.text, source: item.source, open: item.open, at: Date.now() };
      const { [item.id]: _, ...rest } = all;
      return next.hl || next.note ? { ...rest, [item.id]: next } : rest;
    });
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${item.text}\n${item.source}`);
      notify('已複製');
    } catch {
      notify('未能複製');
    }
  };
  const share = async () => (await shareText({ title: item.source, text: `${item.text}\n${item.source}` })) === 'copied' && notify('已複製，可貼上分享');

  const tools = [
    ...extra,
    { Icon: PenLine, label: '筆記', on: !!mark.note, act: () => { setNote(mark.note || ''); setNoting(true); } },
    { Icon: Highlighter, label: '標示', on: !!mark.hl, act: () => set({ hl: !mark.hl }) },
    { Icon: Bookmark, label: '收藏', on: fav, act: () => notify(toggleFavorite({ id: item.id, text: item.text, source: item.source, open: item.open }) ? '已收藏' : '已取消收藏') },
    { Icon: Copy, label: '複製', act: copy },
    { Icon: Share, label: '分享', act: share },
  ];

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 flex justify-center px-3 pb-[calc(env(safe-area-inset-bottom)+12px)]">
      <section aria-label="閱讀工具" className="glass glass-thick w-full max-w-md animate-fadeUp rounded-[30px] p-3">
        <div className="flex items-center gap-1 pl-3">
          <h2 className="mr-auto text-[16px]">{noting ? '這段經文的筆記' : title}</h2>
          {!noting && <button className="flex h-11 items-center gap-1 px-3 text-[15px] font-medium" onClick={onHide}><ChevronDown size={18} /> 隱藏</button>}
          <button className="btn-icon" aria-label="關閉工具" onClick={noting ? () => setNoting(false) : onClose}><X size={20} /></button>
        </div>
        {noting ? (
          <div className="p-1">
            <textarea autoFocus rows={4} className="field resize-none !bg-card" value={note} onChange={(e) => setNote(e.target.value)} placeholder="寫下你的體會" aria-label="筆記" />
            <button className="btn-primary mt-2 w-full" onClick={() => { set({ note: note.trim() }); setNoting(false); notify(note.trim() ? '筆記已儲存' : '筆記已移除'); }}>儲存筆記</button>
          </div>
        ) : (
          <div className={`grid gap-1 ${tools.length > 5 ? 'grid-cols-4' : 'grid-cols-5'}`}>
            {tools.map(({ Icon, label, on, act }) => (
              <button key={label} onClick={act} aria-pressed={on === undefined ? undefined : on} className={`flex h-[60px] flex-col items-center justify-center gap-1 rounded-2xl text-[13px] font-medium ${on ? 'fill font-semibold' : ''}`}>
                <Icon size={21} strokeWidth={on ? 2.3 : 1.7} />
                {label}
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

/** 選取段落、隱藏工具列的共用狀態 */
export function useReading() {
  const { setReading, notify } = useApp();
  const [picked, setPicked] = useState(null);
  const [zen, setZen] = useState(false);
  useEffect(() => {
    setReading(picked != null || zen);
  }, [picked, zen, setReading]);
  useEffect(() => {
    document.documentElement.classList.add('reading'); // 較淡的背景，久讀不累
    return () => {
      document.documentElement.classList.remove('reading');
      setReading(false);
    };
  }, [setReading]);
  return {
    picked,
    zen,
    pick: (i) => {
      setZen(false);
      setPicked((p) => (p === i && !zen ? null : i));
    },
    hide: () => {
      setZen(true);
      notify('輕觸經文，可再顯示工具');
    },
    close: () => setPicked(null),
  };
}
