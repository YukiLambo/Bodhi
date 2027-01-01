import { PenLine } from 'lucide-react';

/** 螢光色：色值在 index.css（.hl-*），兩種外觀各有一套柔和色 */
export const HUES = [['gold', '暖黃'], ['peach', '杏橙'], ['rose', '粉紅'], ['lilac', '淡紫'], ['sky', '天藍'], ['sage', '淺綠']];

/** 舊資料的 hl 只有 true，視為暖黃 */
export const hueOf = (mark) => (mark?.hl === true ? 'gold' : mark?.hl || null);

export const markClass = (mark) => `${hueOf(mark) ? `hl hl-${hueOf(mark)}` : ''} ${mark?.ul ? 'mark-ul' : ''}`;

/** 有沒有標示（整段，或其中幾句） */
export const isMarked = (m) => !!(m?.hl || m?.ul || Object.keys(m?.spans || {}).length);

/** 筆記：[{ on: 句子鍵 | null（整段）, text }]；舊資料只有一則 note，視為整段的筆記 */
export const notesOf = (m) => m?.notes || (m?.note ? [{ on: null, text: m.note }] : []);

/** 分句：句號、問號、歎號、分號或換行為界，標點與引號留在句末 */
export const sentences = (text) => text.match(/[^。？！；\n]*(?:[。？！；]+[」』）]*|\n|$)\s*/g).reduce((out, x) => {
  if (!x) return out;
  if (/[^\s「」『』。？！；]/.test(x) || !out.length) out.push(x);
  else out[out.length - 1] += x;
  return out;
}, []);

/** 各句的記錄鍵：句子文字；同段重複的句子加上次序，以免一起變色 */
export function keysOf(text) {
  const seen = {};
  return sentences(text).map((x) => {
    const k = x.trimEnd();
    seen[k] = (seen[k] || 0) + 1;
    return seen[k] > 1 ? `${k}#${seen[k]}` : k;
  });
}

/** 逐句顯示，各句可有不同標示；標示按句子文字記錄，原文與白話互不影響 */
export function Sentences({ text, mark, selected }) {
  const keys = keysOf(text);
  const notes = notesOf(mark);
  const noted = (k) => notes.some((n) => !n.on || n.on.includes(k));
  return sentences(text).map((x, i) => {
    const body = x.trimEnd();
    return (
      <span key={i}>
        <span data-s={i} className={`${markClass({ hl: mark?.hl, ul: mark?.ul, ...mark?.spans?.[keys[i]] })} ${noted(keys[i]) ? 'mark-note' : ''} ${selected?.includes(i) ? 'mark-sel' : ''}`}>{body}</span>
        {x.slice(body.length)}
      </span>
    );
  });
}

/** 筆記卡：平時收起，點按有底線的經文才出現；再點按卡片即可修改 */
export function NoteCard({ note, onEdit, className = '' }) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onEdit();
      }}
      className={`no-press fill flex gap-2.5 rounded-2xl px-3.5 py-3 text-left font-sans text-t15 leading-body tracking-normal ${className}`}
    >
      <PenLine size={16} className="mt-1 shrink-0 text-gold" aria-hidden="true" />
      <span className="min-w-0">
        <span className="block text-t13 text-mute">我的筆記</span>
        <span className="block whitespace-pre-line break-words">{note}</span>
      </span>
    </button>
  );
}
