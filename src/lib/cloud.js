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

export async function report(day, id) {
  const { fs, db } = await sdk();
  await fs.setDoc(fs.doc(db, 'reports', `${day}_${id}_${await uid()}`), { day, comment: id, at: fs.serverTimestamp() });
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

export async function reportPost(id, reply = '') {
  const { fs, db } = await sdk();
  await fs.setDoc(fs.doc(db, 'reports', `post_${id}_${reply}_${await uid()}`), { day: `post:${id}`, comment: reply, at: fs.serverTimestamp() });
}
