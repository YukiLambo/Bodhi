import { isMarked } from '../components/Marks';
import PLANS from '../data/plans';
import TASKS, { tasksOf } from '../data/tasks';
import { activeDays, longest, planStatus } from './progress';
import { learned, learnedAll, levels, TOTAL } from './quiz';
import { dayInfo } from './calendar';
import { isEntryMeaningful } from '../store/schema';

export const GROUPS = [['days', '日日精進'], ['task', '今日任務'], ['plan', '修行計劃'], ['read', '深入經藏'], ['quiz', '聞思修慧'], ['heart', '觀照自心'], ['work', '修持功課'], ['feast', '佛日殊勝'], ['give', '廣結善緣']];

/** 佛學問答五個程度的徽章名稱 */
const QUIZ_NAMES = { 1: '初聞法音', 2: '信解生根', 3: '如理思惟', 4: '依教修習', 5: '通達無礙' };

/** 修行計劃的專屬圖案；未有專屬圖案的新計劃用通用的「幡」 */
const PLAN_ART = { vow5: 'pvow5', veg: 'pveg', six: 'psix', diamond: 'pdiamond', heart: 'pheart', buddha: 'pbuddha', breath: 'pbreath', bow: 'pbow', metta: 'pmetta' };
const planBadge = (p, rec) => {
  const s = planStatus(p, rec);
  const goal = p.kind === 'days' ? p.n : { half: 2, six: 6 }[p.on] || 1; // 全年計劃沒有完結日，修滿一個月的次數便算
  return ['plan', PLAN_ART[p.id] || 'plan', p.t, p.kind === 'days' ? '圓滿這個計劃' : `修持 ${goal} 次`, s.count, goal, `plan-${p.id}`];
};

/** 修行徽章：由本機記錄計算；曾經獲得的記在 state.earned，不會因記錄改動而失去。每項為 [類別, 圖案, 名稱, 條件, 目前, 目標, 識別碼（預設為圖案）] */
export function badges(state) {
  const days = activeDays(state);
  const best = longest(days);
  const entries = Object.values(state.entries).filter(isEntryMeaningful);
  const acts = Object.values(state.activity);
  const marks = Object.values(state.marks);
  const verse = Object.values(state.verse);
  const plans = PLANS.filter((p) => state.plans[p.id]);
  const reads = acts.filter((a) => a.read?.length);
  const merit = (tag) => entries.filter((e) => e.merits?.tags?.includes(tag)).length;
  const kind = entries.filter((e) => e.merits?.tags?.length || e.merits?.note?.trim()).length;
  const moods = Object.values(state.moods).filter((m) => m.mood).length;
  const answers = entries.reduce((n, e) => n + (e.answers?.filter((a) => a.answer?.trim()).length || 0), 0);
  const ended = plans.filter((p) => planStatus(p, state.plans[p.id]).finished).length;
  const holy = days.map(dayInfo);
  const feast = (name) => holy.filter((d) => d.items.some((x) => x.kind === 'feast' && x.t.includes(name))).length;
  const texts = new Set(reads.flatMap((a) => a.read)).size;
  const tasks = Object.entries(state.tasks).filter(([, ids]) => ids.length);
  const did = tasks.flatMap(([, ids]) => ids);
  const kinds = TASKS.filter((x) => did.includes(x.id));
  const sum = (list, f) => list.reduce((n, x) => n + (Number(f(x)) || 0), 0);
  return [
    ['days', 'sprout', '初發心', '完成第一日修持', best, 1],
    ['days', 'dew', '安住三日', '連續修持 3 日', best, 3],
    ['days', 'bud', '七日精進', '連續修持 7 日', best, 7],
    ['days', 'lotus', '三七圓滿', '連續修持 21 日', best, 21],
    ['days', 'bloom', '七七圓滿', '連續修持 49 日', best, 49],
    ['days', 'sunrise', '百日精進', '連續修持 100 日', best, 100],
    ['days', 'months', '月月常新', '在 12 個不同月份修持', new Set(days.map((k) => k.slice(0, 7))).size, 12],
    ['days', 'stupa', '積沙成塔', '累積修持 365 日', days.length, 365],
    ['days', 'thousand', '千日不退', '累積修持 1,000 日', days.length, 1000],

    ...TASKS.map((x) => ['task', x.id, x.t, x.s, did.filter((i) => i === x.id).length, 1]),
    ['task', 'trio', '三事圓滿', '完成同一日的三項任務', tasks.filter(([k, ids]) => tasksOf(k).every((x) => ids.includes(x.id))).length, 1],
    ['task', 'sixways', '六度齊修', '六度各完成一項任務', new Set(kinds.map((x) => x.way)).size, 6],
    ['task', 'orchard', '積善成林', '累積完成 49 項任務', did.length, 49],
    ['task', 'wreath', '百八善行', '累積完成 108 項任務', did.length, 108],
    ['task', 'solar', '萬行莊嚴', '做過全部 24 項任務', kinds.length, TASKS.length],

    ...PLANS.map((p) => planBadge(p, state.plans[p.id])),

    ['read', 'book', '開卷', '第一次讀經', reads.length, 1],
    ['read', 'week', '七日聞經', '連續讀經 7 日', longest(Object.keys(state.activity).filter((k) => state.activity[k].read?.length).sort()), 7],
    ['read', 'scroll', '讀誦受持', '讀經 30 日', reads.length, 30],
    ['read', 'hundred', '百日聞法', '讀經 100 日', reads.length, 100],
    ['read', 'shelf', '遍覽典籍', '讀過 10 部典籍', texts, 10],
    ['read', 'ocean', '深入法海', '讀過 30 部典籍', texts, 30],
    ['read', 'leaf', '法語在心', '標示 10 段經文', marks.filter((m) => isMarked(m)).length, 10],
    ['read', 'brush', '筆下生慧', '寫下 10 則筆記', marks.filter((m) => m.note?.trim()).length, 10],
    ['read', 'torch', '智慧火炬', '寫下 50 則筆記', marks.filter((m) => m.note?.trim()).length, 50],
    ['read', 'jewel', '珍藏法寶', '收藏 10 則法語', state.favorites.length, 10],

    ['quiz', 'qfirst', '初叩法門', '完成第一輪佛學問答', state.quiz.rounds, 1],
    ...levels.map((l) => ['quiz', `q${l.id}`, QUIZ_NAMES[l.id], `答對「${l.name}」全部 ${l.items.length} 題`, learned(state.quiz, l), l.items.length]),
    ['quiz', 'qfull', '字字分明', '一輪問答全部答對', state.quiz.full, 1],
    ['quiz', 'qfull10', '了了分明', '10 輪問答全部答對', state.quiz.full, 10],
    ['quiz', 'qdays', '日日聞思', '在 21 日完成佛學問答', Object.keys(state.quiz.days).length, 21],
    ['quiz', 'qall', '聞思圓滿', `答對全部 ${TOTAL} 題`, learnedAll(state.quiz), TOTAL],

    ['heart', 'mirror', '初次照見', '寫下第一篇日記', entries.length, 1],
    ['heart', 'moon', '心如明月', '寫下 30 篇日記', entries.length, 30],
    ['heart', 'journey', '心路百篇', '寫下 100 篇日記', entries.length, 100],
    ['heart', 'cloud', '觀心', '記錄心情 21 日', moods, 21],
    ['heart', 'hundredMind', '雲散見月', '記錄心情 100 日', moods, 100],
    ['heart', 'heart', '知恩', '記下 30 件感恩的事', sum(entries, (e) => e.gratitude?.filter((g) => g.trim()).length), 30],
    ['heart', 'gratitude', '常懷感恩', '記下 108 件感恩的事', sum(entries, (e) => e.gratitude?.filter((g) => g.trim()).length), 108],
    ['heart', 'turn', '轉念', '寫下 10 次轉念', sum(entries, (e) => e.reflections?.filter((r) => r.reframe?.trim()).length), 10],
    ['heart', 'question', '提燈自問', '回答 21 次每日提問', answers, 21],
    ['heart', 'drop', '安住當下', '完成 10 次當下覺察', sum(acts, (a) => a.sos?.length), 10],

    ['work', 'lamp', '立願', '開始一個修行計劃', plans.length, 1],
    ['work', 'three', '三願並行', '開始 3 個修行計劃', plans.length, 3],
    ['work', 'wheel', '願行圓滿', '完成一個修行計劃', ended, 1],
    ['work', 'knot', '願願相續', '完成 3 個修行計劃', ended, 3],
    ['work', 'daily', '生活即修行', '完成微練習 21 日', acts.filter((a) => a.practice).length, 21],
    ['work', 'bell', '晨鐘', '早課 21 次', entries.filter((e) => e.rituals?.morning).length, 21],
    ['work', 'drum', '暮鼓', '晚課 21 次', entries.filter((e) => e.rituals?.evening).length, 21],
    ['work', 'daynight', '晨昏不輟', '同日完成早課與晚課 49 日', entries.filter((e) => e.rituals?.morning && e.rituals?.evening).length, 49],
    ['work', 'precept', '五戒自省', '五戒逐一回顧 21 日', entries.filter((e) => Object.keys(e.precepts || {}).length >= 5).length, 21],
    ['work', 'mala', '念念相續', '持誦 10,800 聲', sum(entries, (e) => e.recitation), 10800],
    ['work', 'myriad', '十萬洪名', '持誦 100,000 聲', sum(entries, (e) => e.recitation), 100000],

    ['feast', 'incense', '佛日虔誠', '在 10 個佛日修持', holy.filter((d) => d.special || d.mark).length, 10],
    ['feast', 'halfmoon', '朔望禮佛', '在 12 個初一、十五修持', holy.filter((d) => d.half).length, 12],
    ['feast', 'fast', '六齋清淨', '在 24 個六齋日修持', holy.filter((d) => d.six).length, 24],
    ['feast', 'bathe', '浴佛清心', '在佛誕當日修持', feast('佛誕'), 1],
    ['feast', 'guanyin', '慈航普渡', '在觀世音菩薩紀念日修持', feast('觀世音'), 1],
    ['feast', 'enlighten', '菩提樹下', '在佛陀成道日修持', feast('釋迦牟尼佛成道日'), 1],
    ['feast', 'joy', '諸佛歡喜', '在 12 個佛菩薩紀念日修持', holy.filter((d) => d.mark).length, 12],

    ['give', 'flower', '隨喜讚歎', '讚好 7 則每日一偈', verse.filter((v) => v.liked).length, 7],
    ['give', 'praise', '處處隨喜', '讚好 49 則每日一偈', verse.filter((v) => v.liked).length, 49],
    ['give', 'conch', '法音流布', '分享 7 則每日一偈', verse.filter((v) => v.shared).length, 7],
    ['give', 'spread', '廣傳法音', '分享 49 則每日一偈', verse.filter((v) => v.shared).length, 49],
    ['give', 'bowl', '日行一善', '記下善行 21 日', kind, 21],
    ['give', 'virtue', '眾善奉行', '記下善行 100 日', kind, 100],
    ['give', 'filial', '孝親報恩', '記下孝親 7 日', merit('孝親'), 7],
    ['give', 'life', '愛護生靈', '記下護生 7 日', merit('護生'), 7],
    ['give', 'offer', '歡喜布施', '記下布施 7 日', merit('布施'), 7],
    ['give', 'merit', '普皆迴向', '記下誦經迴向 21 日', merit('誦經迴向'), 21],
  ].map(([kind, glyph, t, s, n, goal, id = glyph]) => ({ id, kind, glyph, t, s, n: Math.min(n, goal), goal, on: n >= goal || !!state.earned?.[id], at: state.earned?.[id] || 0 }));
}
