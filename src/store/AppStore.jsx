import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { STORAGE_KEY, SCHEMA_VERSION, defaultState, defaultSettings, defaultReminders, emptyEntry } from './schema';
import { dayKey } from '../lib/date';

const Ctx = createContext(null);

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const s = JSON.parse(raw);
    const base = defaultState();
    return {
      ...base,
      ...s,
      settings: { ...defaultSettings, ...(s.settings || {}) },
      reminders: { ...defaultReminders, ...(s.reminders || {}) },
      favorites: (s.favorites || []).map((f) => ({ ...f, source: f.source?.replace(/　CBETA .*$/, '') })), // 舊收藏的出處格式
      version: SCHEMA_VERSION,
    };
  } catch {
    return defaultState();
  }
}

export function AppProvider({ children }) {
  const [state, setState] = useState(load);
  // 導覽狀態（不寫入 localStorage）
  const [nav, setNav] = useState({ tab: 'home', payload: null, nonce: 0, depth: 0 });
  const [reading, setReading] = useState(false); // 閱讀中：隱藏導覽列
  const [toast, setToast] = useState(null);
  const toastTimer = useRef();

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.warn('localStorage 寫入失敗', e);
    }
  }, [state]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const t = state.settings.theme;
      const dark = t === 'dark' || (t === 'system' && mq.matches);
      document.documentElement.classList.toggle('dark', dark);
      document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute('content', dark ? '#1A1107' : '#F6F1E7'));
    };
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [state.settings.theme]);

  useEffect(() => {
    document.documentElement.style.setProperty('--fs', state.settings.textSize || 0.88);
  }, [state.settings.textSize]);

  // 每次換頁寫入瀏覽記錄，讓系統的返回手勢可用
  const navRef = useRef(nav);
  navRef.current = nav;
  const show = useCallback((tab, payload, depth) => {
    setReading(false);
    setNav((n) => ({ tab, payload, depth, nonce: n.nonce + 1 }));
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);
  const go = useCallback((tab, payload = null) => {
    const depth = navRef.current.depth + 1;
    window.history.pushState({ tab, payload, depth }, '');
    show(tab, payload, depth);
  }, [show]);
  const back = useCallback((fallback = 'home') => {
    if (navRef.current.depth > 0) window.history.back();
    else show(fallback, null, 0);
  }, [show]);
  useEffect(() => {
    window.history.replaceState({ tab: 'home', payload: null, depth: 0 }, '');
    const onPop = (e) => show(e.state?.tab || 'home', e.state?.payload || null, e.state?.depth || 0);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [show]);

  const notify = useCallback((message, opts = {}) => {
    clearTimeout(toastTimer.current);
    setToast({ message, tone: opts.tone || 'default', id: Date.now() });
    toastTimer.current = setTimeout(() => setToast(null), opts.duration || 2600);
  }, []);

  const updateSettings = useCallback((patch) => {
    setState((s) => ({ ...s, settings: { ...s.settings, ...patch } }));
  }, []);

  const stateRef = useRef(state);
  stateRef.current = state;

  const toggleFavorite = useCallback((item) => {
    const exists = stateRef.current.favorites.some((f) => f.id === item.id);
    setState((s) => ({
      ...s,
      favorites: exists
        ? s.favorites.filter((f) => f.id !== item.id)
        : [{ ...item, savedAt: new Date().toISOString() }, ...s.favorites.filter((f) => f.id !== item.id)],
    }));
    return !exists;
  }, []);

  /** 更新頂層欄位；fn 收到目前的值並回傳新值 */
  const patch = useCallback((key, fn) => setState((s) => ({ ...s, [key]: typeof fn === 'function' ? fn(s[key]) : fn })), []);

  const saveEntry = useCallback((date, entry) => {
    setState((s) => ({
      ...s,
      entries: { ...s.entries, [date]: { ...entry, date, updatedAt: new Date().toISOString() } },
    }));
  }, []);

  const deleteEntry = useCallback((date) => {
    setState((s) => {
      const entries = { ...s.entries };
      delete entries[date];
      return { ...s, entries };
    });
  }, []);

  const logActivity = useCallback((patch, date = dayKey()) => {
    setState((s) => {
      const cur = s.activity[date] || { read: [], practice: false, sos: [] };
      const next = { ...cur, updatedAt: new Date().toISOString() };
      if (patch.read && !cur.read.includes(patch.read)) next.read = [...cur.read, patch.read];
      if (typeof patch.practice === 'boolean') next.practice = patch.practice;
      if (patch.sos) next.sos = [...cur.sos, patch.sos];
      return { ...s, activity: { ...s.activity, [date]: next } };
    });
  }, []);

  const importData = useCallback((data) => {
    if (!data || typeof data !== 'object' || !data.entries) throw new Error('格式不符');
    setState({
      ...defaultState(),
      ...data,
      settings: { ...defaultSettings, ...(data.settings || {}) },
      reminders: { ...defaultReminders, ...(data.reminders || {}) },
      version: SCHEMA_VERSION,
    });
  }, []);

  const resetAll = useCallback(() => {
    const theme = state.settings.theme;
    const fresh = defaultState();
    fresh.settings.theme = theme;
    setState(fresh);
  }, [state.settings.theme]);

  useEffect(() => {
    document.documentElement.style.setProperty('--fs', state.settings.textSize || 0.88);
  }, [state.settings.textSize]);

  const getEntry = useCallback((date) => ({ ...emptyEntry(date), ...state.entries[date] }), [state.entries]);

  const value = useMemo(
    () => ({
      state, nav, go, back, reading, setReading, patch, toast, notify,
      updateSettings, toggleFavorite, saveEntry, deleteEntry, getEntry, logActivity, importData, resetAll,
    }),
    [state, nav, go, back, reading, patch, toast, notify, updateSettings, toggleFavorite, saveEntry, deleteEntry, getEntry, logActivity, importData, resetAll],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useApp = () => useContext(Ctx);
