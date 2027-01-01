import { useEffect, useState } from 'react';
import { Bookmark, Trash2 } from 'lucide-react';
import { useApp } from '../store/AppStore';
import Sheet from './Sheet';

/** 閱讀頁右上角的書籤：記住正在看的章節，再按一次移除。at(i) 回傳該處的書籤內容 */
export function BookmarkButton({ watch, at, className = '' }) {
  const { state, patch, notify } = useApp();
  const [i, setI] = useState(0);
  useEffect(() => watch(setI), [watch]);
  const mark = at(i);
  const on = !!mark && state.bookmarks.some((b) => b.id === mark.id);
  const toggle = () => {
    patch('bookmarks', (all) => (on ? all.filter((b) => b.id !== mark.id) : [{ ...mark, savedAt: new Date().toISOString() }, ...all]));
    notify(on ? '已移除書籤' : `已加入書籤：${mark.place}`);
  };
  return (
    <button className={`btn-icon ${className}`} disabled={!mark} onClick={toggle} aria-label={on ? '移除書籤' : '加入書籤'} aria-pressed={on}>
      <Bookmark size={20} className={`icon ${on ? 'text-gold' : ''}`} fill={on ? 'currentColor' : 'none'} />
    </button>
  );
}

/** 經藏右上角：所有書籤 */
export default function Bookmarks() {
  const { state, patch, go } = useApp();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className="btn-icon glass" aria-label="書籤" onClick={() => setOpen(true)}><Bookmark size={20} className="icon" /></button>
      <Sheet open={open} onClose={() => setOpen(false)} title="書籤">
        {state.bookmarks.length ? (
          <ul className="divide-y divide-line/10">
            {state.bookmarks.map((b) => (
              <li key={b.id} className="flex items-center gap-2 py-3">
                <button className="min-w-0 flex-1 text-left" onClick={() => go('scriptures', b.open)}>
                  <span className="block text-t17 font-semibold">{b.title}</span>
                  <span className="block text-t15 text-gold">{b.place}</span>
                  <span className="sutra mt-0.5 line-clamp-1 text-t15 text-mute">{b.text}</span>
                </button>
                <button className="btn-icon shrink-0 text-mute" aria-label={`移除書籤：${b.title} ${b.place}`} onClick={() => patch('bookmarks', (all) => all.filter((x) => x.id !== b.id))}><Trash2 size={18} className="icon" /></button>
              </li>
            ))}
          </ul>
        ) : <p className="py-8 text-center text-t15 leading-body text-mute">尚未有書籤。閱讀時按右上角的書籤，便可記住想讀的章節。</p>}
      </Sheet>
    </>
  );
}
