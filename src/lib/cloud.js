/**
 * Firebase：每日一偈的讚、分享、留言，以及同修交流區（所有使用者共用）。
 * 設定在 src/data/firebase.json；未填寫時 cloudOn 為 false，App 只使用本機記錄。
 * 數目以伺服器端 count 查詢取得，不設可被竄改的計數欄位。權限規則見 firestore.rules。
 */
import config from '../data/firebase.json';

export const cloudOn = !!(config.apiKey && config.projectId && config.appId);

let ready;
function sdk() {
  ready ||= Promise.all([import('firebase/app'), import('firebase/auth'), import('firebase/firestore/lite')])
    .then(async ([app, auth, fs]) => {
      const a = app.initializeApp(config);
      const au = auth.getAuth(a);
      const db = fs.getFirestore(a);
      if (import.meta.env.VITE_EMU) {
        // 只供本機測試：連接 Firebase 模擬器
        auth.connectAuthEmulator(au, 'http://127.0.0.1:9099', { disableWarnings: true });
        fs.connectFirestoreEmulator(db, '127.0.0.1', 8080);
      }
      await au.authStateReady();
      return { auth, au, fs, db };
    })
    .catch((e) => {
      ready = null;
      throw e;
    });
  return ready;
}

/** 按讚與分享用匿名身分，不需登入 */
async function uid() {
  const { auth, au } = await sdk();
  if (!au.currentUser) await auth.signInAnonymously(au);
  return au.currentUser.uid;
}

export async function me() {
  const { au } = await sdk();
  const u = au.currentUser;
  return u && !u.isAnonymous ? { uid: u.uid, name: u.displayName || '' } : null;
}

export async function signInGoogle() {
  const { auth, au } = await sdk();
  if (import.meta.env.VITE_EMU) await auth.signInWithCredential(au, auth.GoogleAuthProvider.credential(window.EMU_USER));
  else await auth.signInWithPopup(au, new auth.GoogleAuthProvider());
  return me();
}

export async function signOut() {
  const { auth, au } = await sdk();
  await auth.signOut(au);
}

export async function counts(day) {
  const { fs, db } = await sdk();
  const n = async (k) => (await fs.getCount(fs.collection(db, 'days', day, k))).data().count;
  const [likes, comments, shares] = await Promise.all([n('likes'), n('comments'), n('shares')]);
  return { likes, comments, shares };
}

export async function setLike(day, on) {
  const { fs, db } = await sdk();
  const ref = fs.doc(db, 'days', day, 'likes', await uid());
  if (on) await fs.setDoc(ref, { at: fs.serverTimestamp() });
  else await fs.deleteDoc(ref);
}

export async function addShare(day) {
  const { fs, db } = await sdk();
  await fs.setDoc(fs.doc(db, 'days', day, 'shares', await uid()), { at: fs.serverTimestamp() });
}

export async function comments(day) {
  const { fs, db } = await sdk();
  const snap = await fs.getDocs(fs.query(fs.collection(db, 'days', day, 'comments'), fs.orderBy('at', 'desc'), fs.limit(50)));
  return snap.docs.map((d) => ({ id: d.id, ...d.data(), at: d.data().at?.toMillis() }));
}

export async function addComment(day, name, text) {
  const { fs, db, au } = await sdk();
  await fs.addDoc(fs.collection(db, 'days', day, 'comments'), { uid: au.currentUser.uid, name: name.slice(0, 30), text: text.slice(0, 500), at: fs.serverTimestamp() });
}

export async function removeComment(day, id) {
  const { fs, db } = await sdk();
  await fs.deleteDoc(fs.doc(db, 'days', day, 'comments', id));
}

/* ───────── 同修交流區 ───────── */
export const TOPICS = ['讀經心得', '修行日常', '提問', '感恩'];
const rows = (snap) => snap.docs.map((d) => ({ id: d.id, ...d.data(), at: d.data().at?.toMillis() }));
const PAGE = 20;

/** 最新的分享；before 為上一頁最後一則的時間（毫秒） */
export async function posts(before) {
  const { fs, db } = await sdk();
  const more = before ? [fs.where('at', '<', fs.Timestamp.fromMillis(before))] : [];
  const list = rows(await fs.getDocs(fs.query(fs.collection(db, 'posts'), ...more, fs.orderBy('at', 'desc'), fs.limit(PAGE))));
  return { list, more: list.length === PAGE };
}

export async function addPost({ name, text, topic, quote }) {
  const { fs, db, au } = await sdk();
  await fs.addDoc(fs.collection(db, 'posts'), { uid: au.currentUser.uid, name: name.slice(0, 30), text: text.slice(0, 1000), topic, quote: (quote || '').slice(0, 80), at: fs.serverTimestamp() });
}

/** 一則分享的隨喜數、回覆數，以及自己是否已隨喜 */
export async function postStats(id) {
  const { fs, db, au } = await sdk();
  const n = async (k) => (await fs.getCount(fs.collection(db, 'posts', id, k))).data().count;
  const mine = au.currentUser ? fs.getDoc(fs.doc(db, 'posts', id, 'likes', au.currentUser.uid)).then((d) => d.exists()) : false;
  const [likes, replies, liked] = await Promise.all([n('likes'), n('replies'), mine]);
  return { likes, replies, liked };
}

export async function likePost(id, on) {
  const { fs, db } = await sdk();
  const ref = fs.doc(db, 'posts', id, 'likes', await uid());
  if (on) await fs.setDoc(ref, { at: fs.serverTimestamp() });
  else await fs.deleteDoc(ref);
}

export async function replies(id) {
  const { fs, db } = await sdk();
  return rows(await fs.getDocs(fs.query(fs.collection(db, 'posts', id, 'replies'), fs.orderBy('at'), fs.limit(100))));
}

export async function addReply(id, name, text) {
  const { fs, db, au } = await sdk();
  await fs.addDoc(fs.collection(db, 'posts', id, 'replies'), { uid: au.currentUser.uid, name: name.slice(0, 30), text: text.slice(0, 500), at: fs.serverTimestamp() });
}

/** 刪除自己的分享或回覆 */
export async function removePost(id, reply) {
  const { fs, db } = await sdk();
  await fs.deleteDoc(reply ? fs.doc(db, 'posts', id, 'replies', reply) : fs.doc(db, 'posts', id));
}

/* ───────── 檢舉、封鎖與管理 ─────────
   key 為內容的路徑，以 ~ 分隔，例如 posts~編號、posts~編號~replies~編號、days~日期~comments~編號 */
export const REASONS = ['廣告或募款', '攻擊或仇恨言論', '色情或暴力', '洩露私隱', '傷害自己或他人', '其他'];
const refOf = (fs, db, key) => fs.doc(db, ...key.split('~'));
/** 三個登入帳戶檢舉後先行隱藏，待管理員處理 */
export const held = (x) => (x.flags || 0) >= 3 && !x.ok;

export async function report(key, reason) {
  const { fs, db, au } = await sdk();
  const by = await uid();
  const ref = fs.doc(db, 'reports', `${by}~${key}`);
  const data = { key, reason, by, at: fs.serverTimestamp(), open: true };
  if (au.currentUser.isAnonymous) return fs.setDoc(ref, data);
  const batch = fs.writeBatch(db);
  batch.set(ref, data);
  batch.update(refOf(fs, db, key), { flags: fs.increment(1) });
  return batch.commit();
}

/** 封鎖名單同時存於伺服器，使被封鎖的人不能回覆自己的分享 */
export async function block(other, on) {
  const { fs, db } = await sdk();
  const ref = fs.doc(db, 'blocks', await uid(), 'to', other);
  return on ? fs.setDoc(ref, { at: fs.serverTimestamp() }) : fs.deleteDoc(ref);
}

const has = async (...path) => {
  const { fs, db, au } = await sdk();
  return !!au.currentUser && !au.currentUser.isAnonymous && (await fs.getDoc(fs.doc(db, ...path, au.currentUser.uid))).exists();
};
export const isAdmin = () => has('admins');
export const isBanned = () => has('bans');

/** 待處理的檢舉，按內容歸類，最早的在前；post 為 null 表示作者已刪除 */
export async function openReports() {
  const { fs, db } = await sdk();
  const all = rows(await fs.getDocs(fs.query(fs.collection(db, 'reports'), fs.where('open', '==', true), fs.limit(200))));
  const by = {};
  all.forEach((r) => (by[r.key] ||= []).push(r));
  const list = await Promise.all(Object.entries(by).map(async ([key, rs]) => {
    const d = await fs.getDoc(refOf(fs, db, key));
    return { key, ids: rs.map((r) => r.id), reasons: [...new Set(rs.map((r) => r.reason))], at: Math.min(...rs.map((r) => r.at)), post: d.exists() ? d.data() : null };
  }));
  return list.sort((a, b) => a.at - b.at);
}

/** how：keep 內容沒有問題｜remove 移除內容｜ban 移除內容並停止該帳戶發表 */
export async function settle(r, how) {
  const { fs, db } = await sdk();
  const batch = fs.writeBatch(db);
  r.ids.forEach((id) => batch.update(fs.doc(db, 'reports', id), { open: false, result: how, doneAt: fs.serverTimestamp() }));
  if (r.post && how === 'keep') batch.update(refOf(fs, db, r.key), { flags: 0, ok: true });
  if (r.post && how !== 'keep') batch.delete(refOf(fs, db, r.key));
  if (r.post && how === 'ban') batch.set(fs.doc(db, 'bans', r.post.uid), { name: r.post.name, at: fs.serverTimestamp() });
  return batch.commit();
}
export async function bans() {
  const { fs, db } = await sdk();
  return rows(await fs.getDocs(fs.collection(db, 'bans')));
}
export async function unban(id) {
  const { fs, db } = await sdk();
  return fs.deleteDoc(fs.doc(db, 'bans', id));
}
