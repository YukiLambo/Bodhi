import { sceneOf } from './scene';
import { dayKey } from './date';

/** 分享圖片：經文排在宣紙、夜金或風景之上，附出處與標誌 */
export const SIZES = { story: [1080, 1920, '限時動態'], post: [1080, 1440, '朋友圈'] };
export const LOOKS = { scene: '當日風景', paper: '宣紙', night: '夜金' };
const INK = {
  paper: { ink: '#2b1a08', mute: '#664822', gold: '#96620a' },
  night: { ink: '#faeccd', mute: '#d0b484', gold: '#e8be60' },
  scene: { ink: '#ffffff', mute: 'rgb(255 255 255 / .86)', gold: '#ffffff' },
};
const SERIF = '"Noto Serif TC", "Songti TC", serif';
const BRUSH = `"Bodhi Brush", ${SERIF}`;
const SANS = '-apple-system, "PingFang TC", "Noto Sans TC", sans-serif';
const base = import.meta.env.BASE_URL;

const image = async (src) => {
  const img = new Image();
  img.src = src;
  await img.decode();
  return img;
};

function cover(g, img, w, h) {
  const s = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const [iw, ih] = [img.naturalWidth * s, img.naturalHeight * s];
  g.drawImage(img, (w - iw) / 2, (h - ih) / 2, iw, ih);
}

/** 斷句，供使用者挑選；引號隨句，不改動原文 */
export const sentences = (text) => text.match(/[^。！？；\n]+(?:[。！？；]+[」』）]*|\n|$)/g)?.map((s) => s.trim()).filter(Boolean) || [];

const HEAD = /[，。、；：！？」』）》〉…—]/; // 不可置於行首
const TAIL = /[「『（《〈]/; // 不可置於行尾
function wrap(g, text, max) {
  const lines = [];
  for (const para of text.split('\n')) {
    let line = '';
    for (const ch of para) {
      if (line && g.measureText(line + ch).width > max && !HEAD.test(ch)) {
        const carry = TAIL.test(line.at(-1)) ? line.at(-1) : '';
        lines.push(carry ? line.slice(0, -1) : line);
        line = carry;
      }
      line += ch;
    }
    if (line) lines.push(line);
  }
  return lines;
}

/** 回傳 { blob, fits }；文字過長、最小字級仍放不下時 fits 為 false */
export async function shareImage({ text: raw, source, size = 'story', look = 'scene', day = dayKey(), brush = false }) {
  const face = brush ? BRUSH : SERIF;
  // 偈頌與短句按句讀分行
  const clauses = raw.match(/[^，。！？；、\n]+[，。！？；、」』]*/g) || [];
  const text = raw.length <= 64 && clauses.every((x) => x.length <= 11) ? clauses.join('\n') : raw;

  const [w, h] = SIZES[size];
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  const { ink, mute, gold } = INK[look];
  await Promise.all([brush && '"Bodhi Brush"', '"Noto Serif TC"'].filter(Boolean).map((f) => document.fonts?.load(`400 60px ${f}`, text + source).catch(() => {})));

  let credit = '';
  if (look === 'paper') {
    const img = await image(`${base}xuan.webp`);
    for (let x = 0; x < w; x += img.naturalWidth) for (let y = 0; y < h; y += img.naturalHeight) g.drawImage(img, x, y);
  } else {
    let src = `${base}gold.jpg`;
    if (look === 'scene') {
      const [css, by] = sceneOf(day);
      src = css.slice(5, -2);
      credit = `攝影：${by}／Unsplash`;
    }
    cover(g, await image(src), w, h);
    if (look === 'night') g.fillStyle = 'rgb(22 14 5 / .8)';
    else {
      // 風景保持清晰，只在文字後面及底部略為調暗
      const v = g.createLinearGradient(0, 0, 0, h);
      [[0, 0.18], [0.25, 0.4], [0.6, 0.42], [0.8, 0.45], [1, 0.72]].forEach(([p, a]) => v.addColorStop(p, `rgb(18 11 3 / ${a})`));
      g.fillStyle = v;
    }
    g.fillRect(0, 0, w, h);
  }

  if (look === 'scene') {
    g.shadowColor = 'rgb(18 11 3 / .55)';
    g.shadowBlur = 18;
  }

  // 內文：由大至小，選能容納的最大字級
  const side = 120;
  const top = size === 'story' ? 270 : 130; // 限時動態上下留給介面
  const foot = size === 'story' ? 330 : 190;
  const room = h - top - foot - 230;
  const max = w - side * 2;
  let px = text.length <= 24 ? 84 : 68;
  let lines;
  let fits = false;
  for (; px >= 34; px -= 2) {
    g.font = `400 ${px}px ${face}`;
    lines = wrap(g, text, max);
    if ((fits = lines.length * px * 1.8 <= room)) break;
  }
  if (!fits) {
    px = 34;
    lines = lines.slice(0, Math.floor(room / (px * 1.8)));
  }
  const lh = px * 1.8;
  g.textBaseline = 'middle';
  g.fillStyle = ink;
  const wide = Math.max(...lines.map((l) => g.measureText(l).width));
  const x = (w - wide) / 2;
  let y = top + (room - lines.length * lh) / 2 + lh / 2;
  for (const l of lines) {
    g.fillText(l, x, y);
    y += lh;
  }
  // 出處
  g.fillStyle = gold;
  g.fillRect(x, y + 6, 56, 3);
  g.fillStyle = mute;
  let sp = 34;
  do g.font = `400 ${sp}px ${SANS}`; while (g.measureText(source).width > max && --sp > 22);
  g.fillText(source, x, y + 62);

  // 標誌：把印章圖樣染成金色
  const seal = await image(`${base}icons/seal.svg`);
  const s = document.createElement('canvas');
  s.width = s.height = 104;
  const sg = s.getContext('2d');
  sg.drawImage(seal, 0, 0, 104, 104);
  sg.globalCompositeOperation = 'source-in';
  sg.fillStyle = gold;
  sg.fillRect(0, 0, 104, 104);
  const fy = h - foot + 20;
  g.font = `500 32px ${SANS}`;
  const label = '菩提 BODHI';
  const lw = g.measureText(label).width;
  const fx = (w - 104 - 24 - lw) / 2;
  g.drawImage(s, fx, fy);
  g.fillStyle = mute;
  g.fillText(label, fx + 128, fy + 54);
  if (credit) {
    g.font = `400 20px ${SANS}`;
    g.textAlign = 'center';
    g.fillText(credit, w / 2, fy + 140);
  }
  const blob = await new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('未能製作圖片'))), 'image/png'));
  return { blob, fits };
}
