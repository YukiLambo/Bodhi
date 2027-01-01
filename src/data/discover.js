/** 探索頁的資料。封面圖在 public/covers，以 id 命名；未列出的封面用白字 */
const BROWN = '#3b2413';
export const DARK_INK = {
  a08: '#2f4232', a09: '#4a2c14', a12: '#1d3b4f', b03: '#7a2018', p2: '#34483a', p7: '#3a3222', p8: '#2c4315', diamond: '#1c3f55', heart: '#5c1f1f', breath: '#1f4a3b', bow: BROWN,
};

/** 計劃封面的題字，id 與 plans.js 相同 */
export const PLAN_COVERS = {
  vow5: ['五戒', '二十一日'], veg: ['素食', '初一、十五'], six: ['六齋日', '每月六天'], diamond: ['金剛經', '三十二日'], heart: ['心經', '二十一日'],
  buddha: ['念佛', '一百日'], breath: ['安般念', '七日'], bow: ['每日三拜', '二十一日'], metta: ['慈心祝福', '七日'],
};

/** Podcast：全部由各機構公開發佈，App 只以 Apple Podcasts 官方播放器播放，不轉存聲音檔 */
export const PODCASTS = [
  { id: 'p1', apple: 1544216753, t: '聖嚴法師有聲書（粵語版）', by: '法鼓山香港道場', lang: '粵語', cover: ['聖嚴法師', '有聲書．粵語'], about: '以粵語朗讀聖嚴法師的著作，適合在路上或睡前聆聽。' },
  { id: 'p2', apple: 1505189765, t: '和立小築', by: '湛遠法師', lang: '粵語', cover: ['和立小築', '佛法與禪修'], about: '分享佛法與正念，包括印順導師著作「青草湖畔」的粵語有聲書，以及禪修引導。節目於二〇二〇至二〇二一年製作。' },
  { id: 'p3', apple: 1572801371, t: '聖嚴法師經典學院', by: '法鼓山', lang: '國語', cover: ['經典學院', '聖嚴法師講經'], about: '聖嚴法師逐集講解佛教經典，共三百多集，適合想有系統地聽經的人。' },
  { id: 'p4', apple: 1625607680, t: '108 自在語', by: '聖嚴教育基金會', lang: '國語', cover: ['108 自在語', '一句一安心'], about: '聖嚴法師的自在語，每則簡短，可作為一日的提醒。' },
  { id: 'p5', apple: 1575603534, t: '人間萬事', by: '國際佛光會傳燈分會', lang: '國語', cover: ['人間萬事', '生活裏的佛法'], about: '由星雲大師的《人間萬事》出發，談日常生活中的關係、信仰與選擇。' },
  { id: 'p6', apple: 1564013606, t: '見輝法師說故事', by: '見輝法師', lang: '國語', cover: ['法師說故事', '見輝法師'], about: '由《大智度論》的故事談起，也有《圓覺經》等經典的講解，共一百八十多集。' },
  { id: 'p7', apple: 1599084796, t: '佛教入門：成佛之道', by: '中道佛學會', lang: '國語', cover: ['佛教入門', '成佛之道'], about: '如源法師依印順導師《成佛之道》講授的入門課程，配合原書聆聽更佳。' },
  { id: 'p8', apple: 1579910767, t: 'The Way Out Is In', by: 'Plum Village 梅村', lang: '英語', cover: ['出路在內', 'The Way Out Is In'], about: '梅村法印法師與 Jo Confino 對談，以一行禪師的教導面對恐懼、憤怒與日常生活。' },
  { id: 'p9', apple: 1871904658, t: '菩提好聲音', by: 'Infinite Metta', lang: '國語', cover: ['菩提好聲音', '經典朗讀'], about: '溫和地朗讀佛法經典、正念文章與生活省思，適合早晚靜心時聆聽。' },
];

/**
 * 主題：v 為每日一偈的編號，a 為文章，plan 為計劃，calm 為當下覺察的感受。
 */
export const TOPICS = [
  { id: 'anxiety', t: '焦慮', bg: '#2f7186', cover: 'a14', s: '心飄到未來時，先回到這一口氣。', v: ['v02', 'f391', 'j075'], a: ['a14', 'a12', 'a08'], plan: 'breath', calm: 'anxiety' },
  { id: 'anger', t: '憤怒', bg: '#b5372a', cover: 'a01', s: '在火氣與行動之間，留一段空隙。', v: ['f119', 'f154', 'f428'], a: ['a01', 'a14', 'b01'], plan: 'metta', calm: 'anger' },
  { id: 'loss', t: '失落', bg: '#3d4a6b', cover: 'a03', s: '允許悲傷，也允許它慢慢過去。', v: ['f003', 'v01', 'f483'], a: ['a03', 'a05', 'b02'], plan: 'heart', calm: 'grief' },
  { id: 'tired', t: '疲倦', bg: '#5c7350', cover: 'a08', s: '最需要的不一定是努力，可能是停下。', v: ['f394', 'f599', 'x26'], a: ['a08', 'a05', 'b06'], plan: 'breath', calm: 'fatigue' },
  { id: 'lonely', t: '孤單', bg: '#5b4a86', cover: 'metta', s: '願人平安的時候，心裏便有了人。', v: ['f325', 'f777', 'x32'], a: ['a11', 'a10', 'a13'], plan: 'metta' },
  { id: 'blame', t: '自責', bg: '#a2605c', cover: 'a05', s: '過失可以改，自己不必丟棄。', v: ['f307', 'f188', 'x06'], a: ['a05', 'a01', 'b02'], plan: 'bow', calm: 'self-doubt' },
  { id: 'thanks', t: '感恩', bg: '#b0762a', cover: 'a09', s: '看見本來就在的好處。', v: ['j087', 'f770', 'x05'], a: ['a09', 'a13', 'a06'], plan: 'bow' },
  { id: 'bond', t: '關係', bg: '#c4566a', cover: 'a10', s: '慈悲由一句柔軟的話開始。', v: ['f138', 'f137', 'f120'], a: ['a10', 'a11', 'a06'], plan: 'metta' },
];
