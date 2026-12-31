import photos from '../data/photos.json';
import { daysBetween } from './calendar';

/** 每日一幅風景攝影，全部輪完才會重複。回傳 [CSS 圖片, 攝影師] */
export function sceneOf(day) {
  const n = photos.length;
  const i = ((daysBetween('2027-01-01', day) % n) + n) % n;
  return [`url("${new URL(`shan/${String(i + 1).padStart(3, '0')}.webp`, document.baseURI)}")`, photos[i][0]];
}
