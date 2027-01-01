import { useEffect, useMemo, useState } from 'react';
import { Copy, Download, Share } from 'lucide-react';
import { useApp } from '../store/AppStore';
import { downloadBlob } from '../lib/share';
import { LOOKS, SIZES, sentences, shareImage } from '../lib/shareImage';
import Sheet from './Sheet';

const Pick = ({ on, children, ...p }) => <button aria-pressed={on} className={`btn flex-1 !px-2 ${on ? 'bg-ink text-bg' : 'bead'}`} {...p}>{children}</button>;

/** 把經句製成圖片分享。item：{ text, source }；day：風景取自哪一日，預設今日；brush：經句用書法字（只收錄每日一偈的字）；onShared 於分享、儲存或複製後呼叫 */
export default function ShareSheet({ open, item, day, brush = false, onClose, onShared }) {
  const { notify } = useApp();
  const parts = useMemo(() => sentences(item?.text || ''), [item?.text]);
  const [on, setOn] = useState([]);
  const [size, setSize] = useState('story');
  const [look, setLook] = useState('scene');
  const [out, setOut] = useState(null); // { url, file, fits }
  const [error, setError] = useState(false);

  // 短句全選；長文先選第一句，由使用者挑選
  useEffect(() => {
    if (open) setOn(parts.map((_, i) => item.text.length <= 90 || i === 0));
  }, [open, parts]); // eslint-disable-line react-hooks/exhaustive-deps

  // 不相連的句子之間加省略號，表示中間有刪節
  const text = parts.reduce((s, p, i) => (on[i] ? s + (s && !on[i - 1] ? '\n……\n' : '') + p : s), '');

  useEffect(() => {
    if (!open || !text) return setOut(null);
    let live = true;
    let url;
    setError(false);
    const t = setTimeout(() => {
      shareImage({ text, source: item.source, size, look, day, brush }).then(({ blob, fits }) => {
        if (!live) return;
        url = URL.createObjectURL(blob);
        setOut({ url, blob, fits, file: new File([blob], '菩提-經句.png', { type: 'image/png' }) });
      }, () => live && setError(true));
    }, 120);
    return () => {
      live = false;
      clearTimeout(t);
      setOut(null);
      if (url) URL.revokeObjectURL(url);
    };
  }, [open, text, item?.source, size, look, day, brush]);

  const canFile = !!out && !!navigator.canShare?.({ files: [out.file] });
  const save = () => {
    downloadBlob(out.blob, out.file.name);
    notify('圖片已儲存');
    onShared?.();
  };
  const send = async () => {
    try {
      await navigator.share({ files: [out.file] });
      onShared?.();
      onClose();
    } catch (e) {
      if (e?.name !== 'AbortError') notify('未能開啟分享，請改為儲存圖片');
    }
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${text}\n${item.source}`);
      notify('文字已複製');
      onShared?.();
    } catch {
      notify('未能複製');
    }
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      tall
      title="分享經句"
      footer={
        <>
          <div className="flex gap-2">
            {canFile && <button className="btn-primary flex-1" onClick={send}><Share size={18} /> 分享圖片</button>}
            <button className={`${canFile ? 'btn-ghost' : 'btn-primary'} flex-1`} disabled={!out} onClick={save}><Download size={18} /> 儲存圖片</button>
            <button className="btn-ghost" disabled={!text} onClick={copy} aria-label="複製文字"><Copy size={18} /></button>
          </div>
          <p className="mt-2 text-center text-t12 text-mute">{canFile ? '按「分享圖片」後，可選擇 Instagram、微信等 App' : '儲存圖片後，可上載至 Instagram、微信朋友圈等'}</p>
        </>
      }
    >
      <div className="grid h-[42dvh] place-items-center">
        {out ? <img src={out.url} alt="分享圖片預覽" className="max-h-[42dvh] rounded-2xl shadow-soft" /> : <p className="text-t15 text-mute">{error ? '未能製作圖片，請再試一次' : text ? '製作圖片中…' : '請在下方選擇句子'}</p>}
      </div>
      {out && !out.fits && <p className="mt-2 text-center text-t13 text-dai">文字太長，未能全部顯示，請減少句子</p>}
      <div className="mt-4 flex gap-2">{Object.entries(SIZES).map(([k, v]) => <Pick key={k} on={size === k} onClick={() => setSize(k)}>{v[2]}</Pick>)}</div>
      <div className="mt-2 flex gap-2">{Object.entries(LOOKS).map(([k, v]) => <Pick key={k} on={look === k} onClick={() => setLook(k)}>{v}</Pick>)}</div>
      {parts.length > 1 && (
        <>
          <h3 className="mt-5 text-t15">選擇句子</h3>
          <div className="mt-2 space-y-1">
            {parts.map((p, i) => (
              <button key={i} aria-pressed={!!on[i]} onClick={() => setOn((a) => a.map((v, k) => (k === i ? !v : v)))} className={`block w-full rounded-xl px-3 py-2.5 text-left ${brush ? 'font-brush text-t20' : 'font-serif text-t16'} leading-body ${on[i] ? 'bg-gold/20' : 'text-mute'}`}>{p}</button>
            ))}
          </div>
        </>
      )}
    </Sheet>
  );
}
