/**
 * 本機資料結構（localStorage key: "jz.v1"）
 *
 * 設計上預留串接 Firebase Firestore：
 *   users/{uid}                 → settings, favorites
 *   users/{uid}/entries/{date}  → entries[date]（日記）
 *   users/{uid}/activity/{date} → activity[date]（讀經、微練習、當下覺察紀錄）
 * 每筆 entry / activity 皆以 yyyy-MM-dd 為鍵、帶 updatedAt，便於日後增量同步。
 */
export const STORAGE_KEY = 'jz.v1';
export const SCHEMA_VERSION = 1;

export const defaultSettings = {
  theme: 'light', // light 暖金 | dark 夜金 | system
  textSize: 0.88, // 全 App 字體比例
  name: '',
  temple: '', // 我的寺院或道場
  hidden: [], // 已封鎖的人（uid）
  hiddenNames: {}, // 封鎖時的署名，供名單顯示
  reported: [], // 已檢舉的內容，不再顯示
  pact: '', // 同意交流公約的日期
  avatar: '', // 頭像（縮小後的 data URL），只存於本機
  haptics: true, // 呼吸震動
  template: 'mindful', // mindful 日常正念版 | devoted 居士精進版 | custom 完全自訂
  scoring: false, // 功過格計分（僅居士精進版）
  customItems: [
    { id: 'c1', label: '靜坐十分鐘' },
    { id: 'c2', label: '念佛一百聲' },
  ],
  fontScale: 1,
  verseTip: true, // 每日一偈卡片上的提醒建議
};

export const defaultReminders = {
  verse: { on: false, time: '08:00' }, // 每日一偈
  morning: { on: false, time: '07:00' }, // 早上禮佛
  evening: { on: false, time: '21:00' }, // 晚上禮佛
  half: { on: true, time: '20:00' }, // 初一、十五（前一晚）
  six: { on: false, time: '20:00' }, // 六齋日（前一晚）
  feast: { on: true, time: '20:00' }, // 佛菩薩聖誕（前一晚）
  plan: { on: true, time: '20:30' }, // 計劃當日功課未完成
};

export const defaultState = () => ({
  version: SCHEMA_VERSION,
  settings: { ...defaultSettings },
  favorites: [], // { id, text, source, savedAt }
  entries: {}, // [date]: Entry
  activity: {}, // [date]: { read: string[], practice: boolean, sos: string[], updatedAt }
  moods: {}, // [date]: { mood, dream }
  tasks: {}, // [date]: 已完成的今日任務 id
  earned: null, // [徽章 id]: 獲得時間；null 為尚未初始化（首次開啟時靜默補記，不彈出提示）
  marks: {}, // [段落 id]: { note（全部筆記的文字）, notes（[{ on: 句子 | null 整段, text }]）, hl（螢光色）, ul（底線）, spans（各句標示：{ 句: { hl, ul } }）, text, source, open, at }
  verse: {}, // [偈語 id]: { liked, comments: [{ text, at }] }，目前僅存於本機
  plans: {}, // [計劃 id]: { start, done: { [date]: true }, ended }
  savedPlans: [], // 計劃 id
  weekPractice: null, // 用家選了哪一週的微練習（weekKey）；過了該週便不再顯示
  reminders: { ...defaultReminders },
  reminded: {}, // [提醒 key]: date，避免同日重複提示
  gives: [], // 布施記錄
  quiz: { right: {}, miss: {}, days: {}, rounds: 0, full: 0 }, // 佛學問答進度，見 lib/quiz.js
  lastRead: null, // { kind: 'guide' | 'canon', id, i, j, t }
  bookmarks: [], // 想讀的章節：{ id, title, place, text, open, savedAt }
  places: {}, // 各典籍讀到的位置：{ 導讀 id 或 cbeta-編號: { i（段）, r（該段已讀的比例）, j（卷） } }
});

export const emptyEntry = (date) => ({
  date,
  gratitude: [''],
  merits: { tags: [], note: '' },
  reflections: [], // { tag, event, reframe }
  answers: [], // { prompt, answer }
  insight: '', // 今日覺察（自由書寫）
  rituals: { morning: false, evening: false, chanting: false },
  recitation: 0, // 持咒／念佛次數
  precepts: {}, // [index]: 'good' | 'notice'
  custom: {}, // [customItemId]: boolean
  updatedAt: null,
});

export const MERIT_TAGS = ['布施', '助人', '護生', '讚歎他人', '耐心傾聽', '環保惜物', '誦經迴向', '孝親'];
export const HABIT_TAGS = ['急躁', '焦慮', '比較', '抱怨', '貪求', '懶散', '自我批評', '執著', '妄語', '生氣'];
export const PRECEPTS = ['不殺生', '不偷盜', '不邪淫', '不妄語', '不飲酒'];
export const RITUALS = [
  { key: 'morning', label: '早課' },
  { key: 'evening', label: '晚課' },
  { key: 'chanting', label: '誦經' },
];

// 習氣標籤 → 推薦文章標籤
export const TAG_TO_ARTICLE = {
  急躁: '情緒管理', 焦慮: '情緒管理', 生氣: '情緒管理', 抱怨: '情緒管理',
  比較: '關係', 妄語: '關係',
  貪求: '無常', 執著: '無常',
  懶散: '專注',
  自我批評: '自我慈悲',
};

export const GENTLE_MESSAGES = [
  '能看見習氣生起，就是智慧的開始。',
  '誠實地看見自己，本身就是一種勇氣。',
  '烏雲來去，天空始終都在。',
  '今天的覺察，是明天轉念的種子。',
  '願你對自己，也像對好朋友一樣溫柔。',
];

export const isEntryMeaningful = (e) =>
  !!e && (
    e.gratitude?.some((g) => g.trim()) ||
    e.merits?.tags?.length || e.merits?.note?.trim() ||
    e.reflections?.some((r) => r.tag || r.event?.trim() || r.reframe?.trim()) ||
    e.answers?.some((a) => a.answer?.trim()) ||
    e.insight?.trim() ||
    Object.values(e.rituals || {}).some(Boolean) ||
    e.recitation > 0 ||
    Object.keys(e.precepts || {}).length ||
    Object.values(e.custom || {}).some(Boolean)
  );

export const isActiveDay = (state, k) =>
  isEntryMeaningful(state.entries[k]) || !!state.activity[k]?.practice || !!state.activity[k]?.read?.length || !!state.moods?.[k]?.mood || !!state.tasks?.[k]?.length || Object.values(state.plans || {}).some((p) => p.done?.[k]);
