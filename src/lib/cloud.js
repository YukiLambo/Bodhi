/**
 * Firebase：每日一偈的讚、分享、留言（所有使用者共用）。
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
      await au.authStateReady();
      return { auth, au, fs, db: fs.getFirestore(a) };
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
  await auth.signInWithPopup(au, new auth.GoogleAuthProvider());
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
