import { useEffect, useRef, useState } from 'react';
import { Bookmark, Check, ChevronDown, ChevronUp, Copy, PenLine, Share, Underline, X } from 'lucide-react';
import { useApp } from '../store/AppStore';
import ShareSheet from './ShareSheet';
import { HUES, hueOf, isMarked } from './Marks';

/**
 * 閱讀工具列（讀經與大藏經共用）。
 * item：{ id, text, source, open }；extra：額外按鈕 [{ Icon, label, on, act }]
 * picks：只標示所選句子時，傳入各句的鍵；onAll：選取整段
 */
export default function ReadPanel({ item, title, extra = [], picks, onAll, editing, onHide, onClose }) {
  const { state, patch, toggleFavorite, notify } = useApp();
  const mark = state.marks[item.id] || {};
  const favId = item.favId || item.id;
  const fav = state.favorites.some((f) => f.id === favId);
  const [noting, setNoting] = useState(false);
  const [note, setNote] = useState('');
  const each = picks ? picks.map((t) => ({ hl: mark.hl, ul: mark.ul, ...mark.spans?.[t] })) : [mark];
  const hue = each.every((m) => hueOf(m) === hueOf(each[0])) ? hueOf(each[0]) : null; // 所選各句同色才算已選
  const lined = each.every((m) => m.ul);
  const paint = (p) => set(picks ? { spans: { ...mark.spans, ...Object.fromEntries(picks.map((t) => [t, { ...mark.spans?.[t], ...p }])) } } : p);
  // 由筆記卡打開時，直接進入編輯
  useEffect(() => {
    setNoting(!!editing);
    if (editing) setNote(mark.note || '');
  }, [item.id, editing]); // eslint-disable-line react-hooks/exhaustive-deps

  const set = (p) =>
    patch('marks', (all) => {
      const next = { ...all[item.id], ...p, text: item.text, source: item.source, open: item.open, at: Date.now() };
      const { [item.id]: _, ...rest } = all;
            if (next.spans) next.spans = Object.fromEntries(Object.entries(next.spans).filter(([, m]) => m.hl || m.ul || next.hl || next.ul));
      return isMarked(next) || next.note ? { ...rest, [item.id]: next } : rest;
    });
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${item.text}\n${item.source}`);
      notify('已複製');
    } catch {
      notify('未能複製');
    }
  };
  const [sharing, setSharing] = useState(false);

  const tools = [
    ...extra,
    { Icon: PenLine, label: '筆記', on: !!mark.note, act: () => { setNote(mark.note || ''); setNoting(true); } },
    { Icon: Bookmark, label: '收藏', on: fav, act: () => notify(toggleFavorite({ id: favId, text: item.text, source: item.source, open: item.open }) ? '已收藏' : '已取消收藏') },
    { Icon: Copy, label: '複製', act: copy },
    { Icon: Share, label: '分享', act: () => setSharing(true) },
  ];

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 flex justify-center px-3 pb-[calc(env(safe-area-inset-bottom)+12px)]">
      <section aria-label="閱讀工具" className="glass glass-thick w-full max-w-md animate-fadeUp rounded-[30px] p-3">
        <div className="flex items-center gap-1 pl-3">
          <h2 className="mr-auto text-t16">{noting ? '這段經文的筆記' : title}</h2>
          {!noting && onAll && <button className="h-11 px-2 text-t15 font-medium" onClick={onAll}>整段</button>}
          {!noting && <button className="flex h-11 items-center gap-1 px-3 text-t15 font-medium" onClick={onHide}><ChevronDown size={18} /> 隱藏</button>}
          <button className="btn-icon" aria-label="關閉工具" onClick={noting ? () => setNoting(false) : onClose}><X size={20} /></button>
        </div>
        {noting ? (
          <div className="p-1">
            <textarea autoFocus rows={4} className="field resize-none !bg-card" value={note} onChange={(e) => setNote(e.target.value)} placeholder="寫下你的體會" aria-label="筆記" />
            <button className="btn-primary mt-2 w-full" onClick={() => { set({ note: note.trim() }); setNoting(false); notify(note.trim() ? '筆記已儲存' : '筆記已移除'); }}>儲存筆記</button>
          </div>
        ) : (
          <>
          <div className="flex items-center justify-between px-1 pb-2" role="group" aria-label="標示">
            {HUES.map(([k, label]) => (
              <button key={k} className="flex h-11 w-11 items-center justify-center" aria-label={`螢光色：${label}`} aria-pressed={hue === k} onClick={() => paint({ hl: hue === k ? null : k })}>
                <span className={`swatch swatch-${k} ${hue === k ? 'ring-2 ring-ink/60' : ''}`}>{hue === k && <Check size={16} strokeWidth={2.4} />}</span>
              </button>
            ))}
            <button className={`flex h-11 w-11 items-center justify-center rounded-full ${lined ? 'fill' : ''}`} aria-label="底線" aria-pressed={lined} onClick={() => paint({ ul: !lined })}><Underline size={20} strokeWidth={lined ? 2.4 : 1.8} /></button>
          </div>
          <div className={`grid gap-1 ${tools.length > 5 ? 'grid-cols-4' : 'grid-cols-5'}`}>
            {tools.map(({ Icon, label, on, act }) => (
              <button key={label} onClick={act} aria-pressed={on === undefined ? undefined : on} className={`flex h-[60px] flex-col items-center justify-center gap-1 rounded-2xl text-t13 font-medium ${on ? 'fill font-semibold' : ''}`}>
                <Icon size={21} strokeWidth={on ? 2.3 : 1.7} />
                {label}
              </button>
            ))}
          </div>
          </>
        )}
      </section>
      <ShareSheet open={sharing} item={item} onClose={() => setSharing(false)} />
    </div>
  );
}

/** 導覽列收起後留下的小把手 */
function NavHandle({ onOpen }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center pb-[calc(env(safe-area-inset-bottom)+6px)]">
      <button onClick={onOpen} aria-label="顯示導覽列" className="glass pointer-events-auto flex h-11 w-20 animate-fadeIn items-center justify-center rounded-full"><ChevronUp size={20} className="icon" /></button>
    </div>
  );
}

/** 選取段落、隱藏工具列的共用狀態 */
export function useReading() {
  const { setReading, notify } = useApp();
  const [picked, setPicked] = useState(null);
  const [zen, setZen] = useState(false);
  const [editing, setEditing] = useState(0);
  const [quiet, setQuiet] = useState(false); // 向下閱讀時收起導覽列
  const from = useRef(0);
  useEffect(() => {
    setReading(picked != null || zen || quiet);
  }, [picked, zen, quiet, setReading]);
  useEffect(() => {
    from.current = window.scrollY;
    if (quiet) {
      // 點按空白處即再顯示；點按經文則照常打開工具
      const tap = (e) => !e.target.closest('button, a, input, textarea, [role="dialog"], [data-pick]') && setQuiet(false);
      document.addEventListener('click', tap);
      return () => document.removeEventListener('click', tap);
    }
    const scroll = () => {
      if (window.scrollY < from.current) from.current = window.scrollY;
      else if (window.scrollY - from.current > 48) setQuiet(true);
    };
    window.addEventListener('scroll', scroll, { passive: true });
    return () => window.removeEventListener('scroll', scroll);
  }, [quiet]);
  useEffect(() => {
    document.documentElement.classList.add('reading'); // 純色背景，閱讀時沒有圖案
    return () => {
      document.documentElement.classList.remove('reading');
      setReading(false);
    };
  }, [setReading]);
  return {
    picked,
    zen,
    editing,
    handle: quiet && picked == null && !zen && <NavHandle onOpen={() => setQuiet(false)} />,
    pick: (i, edit = false) => {
      setZen(false);
      setEditing(edit ? Date.now() : 0); // 每次都是新值，重按筆記卡也會再打開編輯
      setPicked((p) => (p === i && !zen && !edit ? null : i));
    },
    hide: () => {
      setZen(true);
      notify('輕觸經文，可再顯示工具');
    },
    close: () => {
      setEditing(0);
      setPicked(null);
    },
  };
}
