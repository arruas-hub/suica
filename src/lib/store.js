// Tudo fica só neste aparelho. Grava na hora no armazenamento simples e guarda uma cópia por dia no banco interno.
import { today, iso } from './dates.js';
export const V = 1;
export const fresh = () => ({
  v: V, created: today(), setup: false, hideSetup: false, prefs: { hide: false, tips: {}, dayStudy: 120 }, pin: null, backup: null,
  term: { start: null, end: null, pass: 6, abs: 25, sem: null, of: null }, subs: [], off: {}, missed: {}, routines: [], items: [], logs: [],
  hc: null, steps: [], docs: [], cash: null, cashAt: null, ins: [], spends: [], recs: [], moves: [], card: null, imported: {}, bank: null,
  prof: null, week: [], hist: {}, wo: null, food: [], foods: [], menu: [[1, 1], [0, 0], [0, 2], [0, 3], [0, 4], [0, 0], [1, 1]], bought: {}, weights: [], aim: null, meas: {}, sleep: {},
  goals: [], skipped: {}, habits: [], weekOk: {}, timer: { sub: null, len: 25, left: 1500, end: null, item: null },
});
const isObj = (x) => x && typeof x === 'object' && !Array.isArray(x);
// aceita só o que tem o formato certo; campo que falta ganha o valor padrão
export const clean = (raw) => {
  if (!isObj(raw) || typeof raw.v !== 'number' || raw.v > V) return null; const base = fresh(), out = { ...base };
  for (const k in base) { const a = base[k], b = raw[k]; if (b === undefined) continue; if (Array.isArray(a) ? !Array.isArray(b) : isObj(a) ? !isObj(b) : false) return null; out[k] = isObj(a) && ['prefs', 'term', 'timer'].includes(k) ? { ...a, ...b } : b; }
  return out;
};
const KEY = 'suica', idb = () => new Promise((ok, no) => { const r = indexedDB.open('suica', 1); r.onupgradeneeded = () => { r.result.createObjectStore('dias'); r.result.createObjectStore('fotos'); }; r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
let conn = null; const open = () => (conn = conn || idb().catch((e) => { conn = null; throw e; }));
const tx = async (store, mode, fn) => { const c = await open(); return new Promise((ok, no) => { const t = c.transaction(store, mode), q = fn(t.objectStore(store)); t.oncomplete = () => ok(q && q.result); t.onerror = t.onabort = () => no(t.error); }); };
export const photos = { all: async () => { const c = await open(); return new Promise((ok, no) => { const out = {}, r = c.transaction('fotos').objectStore('fotos').openCursor(); r.onsuccess = () => { const q = r.result; if (q) { out[q.key] = q.value; q.continue(); } else ok(out); }; r.onerror = () => no(r.error); }); }, put: (k, v) => tx('fotos', 'readwrite', (s) => s.put(v, k)), del: (k) => tx('fotos', 'readwrite', (s) => s.delete(k)), clear: () => tx('fotos', 'readwrite', (s) => s.clear()) };
const snaps = async () => { const c = await open(); return new Promise((ok, no) => { const r = c.transaction('dias').objectStore('dias').getAllKeys(); r.onsuccess = () => ok(r.result.sort()); r.onerror = () => no(r.error); }); };

export const load = async () => {
  let text = null; try { text = localStorage.getItem(KEY); } catch { /* sem acesso */ }
  if (text) { try { const db = clean(JSON.parse(text)); if (db) return { db, from: 'ok' }; } catch { /* estragado: tenta a cópia do dia */ } }
  try { for (const k of (await snaps()).reverse()) { const db = clean(JSON.parse(await tx('dias', 'readonly', (s) => s.get(k)))); if (db) return { db, from: 'copia' }; } } catch { /* sem cópia */ }
  return { db: fresh(), from: text ? 'perdido' : 'novo' };
};
let wait = null, last = null, lastDay = '';
export const flush = () => {
  clearTimeout(wait); wait = null; if (!last) return true; const db = last; last = null; const text = JSON.stringify(db);
  let ok = true; try { localStorage.setItem(KEY, text); } catch { ok = false; }
  const day = iso(today()); tx('dias', 'readwrite', (s) => s.put(text, day)).then(async () => { if (day !== lastDay) { lastDay = day; for (const k of (await snaps()).slice(0, -7)) await tx('dias', 'readwrite', (s) => s.delete(k)); } }).catch(() => {});
  return ok;
};
export const save = (db, bad) => { last = db; clearTimeout(wait); wait = setTimeout(() => { if (!flush() && bad) bad(); }, 120); };
export const wipe = async () => { clearTimeout(wait); last = null; try { localStorage.removeItem(KEY); } catch { /* nada */ } try { await tx('dias', 'readwrite', (s) => s.clear()); await photos.clear(); } catch { /* nada */ } };
export const keep = async () => { try { return !!(navigator.storage && navigator.storage.persist && (await navigator.storage.persist())); } catch { return false; } };

// ---- cópia em arquivo
export const pack = (db, pics) => JSON.stringify({ app: 'suica', v: V, at: new Date().toISOString(), db: { ...db, pin: null, bank: null }, fotos: pics || {} });
export const unpack = (text) => { let q; try { q = JSON.parse(text); } catch { return null; } if (!isObj(q) || q.app !== 'suica') return null; const db = clean(q.db); return db ? { db: { ...db, pin: null, bank: null }, fotos: isObj(q.fotos) ? Object.fromEntries(Object.entries(q.fotos).filter(([k, v]) => /^\d{4}-\d{2}$/.test(k) && typeof v === 'string' && v.startsWith('data:image/'))) : {}, at: q.at } : null; };

// ---- senha: só o resumo embaralhado fica guardado, nunca os números
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
export const hashPin = async (pin, salt) => { const s = salt || hex(crypto.getRandomValues(new Uint8Array(16))), k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']); return { s, h: hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(s), iterations: 150000 }, k, 256)), n: pin.length }; };
export const checkPin = async (pin, p) => (await hashPin(pin, p.s)).h === p.h;
