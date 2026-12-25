export type Scheme = 'persimmon-midnight' | 'pollen-void';
export type ModePref = 'auto' | 'light' | 'dark';
export type TodPref = 'auto' | 'dawn' | 'midday' | 'dusk' | 'night';
export type Tab = 'home' | 'meals' | 'insights' | 'shop';

export interface Prefs { scheme: Scheme; mode: ModePref; tod: TodPref; hubOpen: boolean }
export interface State extends Prefs { tab: Tab; listening: boolean; menuOpen: boolean }
export type Key = keyof State;
export type Listener = (s: Readonly<State>, changed: ReadonlySet<Key>) => void;

const STORE = 'tide.prefs.v1';
const DEFAULTS: Prefs = { scheme: 'persimmon-midnight', mode: 'auto', tod: 'auto', hubOpen: true };
const ALLOWED: Record<keyof Prefs, readonly unknown[]> = {
  scheme: ['persimmon-midnight', 'pollen-void'],
  mode: ['auto', 'light', 'dark'],
  tod: ['auto', 'dawn', 'midday', 'dusk', 'night'],
  hubOpen: [true, false],
};
const PREF_KEYS = Object.keys(ALLOWED) as (keyof Prefs)[];

function load(): Prefs {
  const out: Record<string, unknown> = { ...DEFAULTS };
  try {
    const raw = JSON.parse(localStorage.getItem(STORE) ?? '{}') as Record<string, unknown>;
    for (const k of PREF_KEYS) if (ALLOWED[k].includes(raw?.[k])) out[k] = raw[k];
  } catch { /* corrupt or blocked storage: defaults */ }
  return out as unknown as Prefs;
}

const s: State = { ...load(), tab: 'home', listening: false, menuOpen: false };
const subs = new Set<Listener>();
const root = document.documentElement;

function mirror(): void {
  root.dataset.scheme = s.scheme;
  root.dataset.tab = s.tab;
  root.dataset.open = String(s.hubOpen);
  root.dataset.listening = String(s.listening);
  root.dataset.menu = String(s.menuOpen);
}

export const state: Readonly<State> = s;

export function set(patch: Partial<State>): void {
  const changed = new Set<Key>();
  for (const k of Object.keys(patch) as Key[]) {
    if (patch[k] !== undefined && s[k] !== patch[k]) {
      (s as Record<Key, unknown>)[k] = patch[k];
      changed.add(k);
    }
  }
  if (!changed.size) return;
  mirror();
  if (PREF_KEYS.some((k) => changed.has(k))) {
    try {
      localStorage.setItem(STORE, JSON.stringify({ scheme: s.scheme, mode: s.mode, tod: s.tod, hubOpen: s.hubOpen }));
    } catch { /* storage unavailable: preference lasts for this session */ }
  }
  subs.forEach((fn) => fn(s, changed));
}

export function subscribe(fn: Listener): () => void {
  subs.add(fn);
  return () => { subs.delete(fn); };
}

mirror();
