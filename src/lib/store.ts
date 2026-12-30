import { useSyncExternalStore } from 'react';
import { Preferences } from '@capacitor/preferences';
import { FEED_URL, JFT_URL, SPAD_URL } from './config';
import { mergeKnown, parseFeed } from './bmlt';
import { decodeSaved, getHtml, getJson } from './http';
import { parseReading, readingDay } from './readings';
import { todayIso } from './clean';
import { readBookmark, type Reflection } from './daily';
import { fetchLivingClean, livingDate } from './livingClean';
import type { Format, Known, Meeting, Reading, Saved, Settings } from './types';
import { addDaysIso, blankNote, newId, type Goal, type Note, type Person, type Sitting, type Visit } from './journal';
import { ensurePermission, hasPermission, syncAlerts } from './notify';

export type ReadingKey = 'jft' | 'spad';
type ReadingSlot = { day: string; reading: Reading | null; status: 'idle' | 'loading' | 'ready' | 'error' };

export interface State {
  ready: boolean;
  meetings: Meeting[];
  formats: Record<string, Format>;
  /** When the live list was last loaded, ms. 0 means we only have the built-in copy. */
  updated: number;
  loading: boolean;
  failed: boolean;
  known: Known;
  saved: Record<string, Saved>;
  settings: Settings;
  clean: string;
  welcomed: boolean;
  readings: Record<ReadingKey, ReadingSlot>;
  livingClean: { day: string; item: Reflection | null; status: ReadingSlot['status'] };
  bookmarks: Reflection[];
  notes: Note[];
  goals: Goal[];
  visits: Visit[];
  sittings: Sitting[];
  people: Person[];
  /** The journal has been unlocked since the app last came to the front */
  unlocked: boolean;
  toast: { text: string; id: number; undo?: () => void } | null;
}

/** Everything the person made themselves, which is also what a backup holds. */
export const MINE = ['notes', 'goals', 'visits', 'sittings', 'people', 'bookmarks'] as const;
export type Mine = Pick<State, (typeof MINE)[number]>;

const emptySlot = (): ReadingSlot => ({ day: '', reading: null, status: 'idle' });

let state: State = {
  ready: false,
  meetings: [],
  formats: {},
  updated: 0,
  loading: false,
  failed: false,
  known: {},
  saved: {},
  settings: { newMeetings: false, lead: 30, daily: false, dailyTime: '07:00', milestones: false, theme: 'system', lock: false, textSize: 1, sound: 'river', voice: true },
  clean: '',
  welcomed: false,
  readings: { jft: emptySlot(), spad: emptySlot() },
  livingClean: { day: '', item: null, status: 'idle' },
  bookmarks: [],
  notes: [],
  goals: [],
  visits: [],
  sittings: [],
  people: [],
  unlocked: false,
  toast: null,
};

const listeners = new Set<() => void>();
const set = (patch: Partial<State>) => {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
};
export const getState = () => state;
export function useStore(): State {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
  );
}

const save = (key: string, value: unknown) => Preferences.set({ key, value: JSON.stringify(value) });
async function load<T>(key: string, fallback: T): Promise<T> {
  try {
    const { value } = await Preferences.get({ key });
    return value ? (JSON.parse(value) as T) : fallback;
  } catch {
    return fallback;
  }
}

let toastId = 0;
export function toast(text: string, undo?: () => void) {
  const id = ++toastId;
  set({ toast: { text, id, undo } });
  setTimeout(() => state.toast?.id === id && set({ toast: null }), undo ? 6000 : 3500);
}
export const clearToast = () => set({ toast: null });

const resync = () => syncAlerts(state).catch((e) => console.warn('Could not update alerts', e));

export async function init() {
  const [feed, known, saved, settings, clean, welcomed] = await Promise.all([
    load('feed', { raw: null as unknown, at: 0 }),
    load<Known>('known', {}),
    load<Record<string, Saved>>('saved', {}),
    load<Partial<Settings>>('settings', {}),
    load('clean', ''),
    load('welcomed', false),
  ]);
  const mine = Object.fromEntries(await Promise.all(MINE.map(async (k) => [k, await load<unknown[]>(k, [])]))) as unknown as Mine;
  let raw = feed.raw;
  if (!raw) raw = await fetch('./seed.json').then((r) => r.json()).catch(() => null);
  let list: Pick<State, 'meetings' | 'formats'> = { meetings: [], formats: {} };
  try {
    if (raw) list = parseFeed(raw);
  } catch (e) {
    console.warn('Saved list could not be read', e);
  }
  set({
    ...list, updated: feed.at, known, saved, clean, welcomed, ...mine,
    settings: { ...state.settings, ...settings }, ready: true,
  });
  void clearOldReadings();
  window.addEventListener('online', () => void catchUp());
  await refresh();
  resync();
  // Phones often open an app a moment before the connection is ready.
  for (const pause of [3_000, 10_000]) {
    if (!state.failed && !readingFailed()) break;
    await new Promise((r) => setTimeout(r, pause));
    await catchUp();
  }
}

const readingFailed = () => [state.readings.jft, state.readings.spad, state.livingClean].some((s) => s.status === 'error');

/** Loads whatever is missing or out of date. */
async function catchUp() {
  const stale = state.failed || Date.now() - state.updated > 60 * 60_000;
  await Promise.all([stale ? refresh() : null, loadReading('jft'), loadReading('spad'), loadLivingClean()]);
}

/** Called when the app comes back to the front. */
export async function resume() {
  if (!state.ready) return;
  // The background checker may have written while the app was closed.
  set({ known: await load<Known>('known', state.known) });
  await catchUp();
  resync();
}

export async function refresh(): Promise<boolean> {
  if (state.loading) return false;
  set({ loading: true, failed: false });
  try {
    const raw = await getJson(FEED_URL);
    const { meetings, formats } = parseFeed(raw);
    if (meetings.length === 0) throw new Error('The list came back empty');
    const now = Date.now();
    const { known, added } = mergeKnown(state.known, meetings, now);
    set({ meetings, formats, known, updated: now, loading: false });
    await Promise.all([save('feed', { raw, at: now }), save('known', known)]);
    if (added.length) toast(added.length === 1 ? `New meeting: ${added[0].name}` : `${added.length} new meetings added`);
    return true;
  } catch (e) {
    console.warn('Meeting list refresh failed', e);
    set({ loading: false, failed: true });
    return false;
  }
}

export async function toggleSaved(m: Meeting) {
  const saved = { ...state.saved };
  if (saved[m.id]) {
    const before = saved[m.id];
    delete saved[m.id];
    toast(`Removed ${m.name}`, () => {
      const back = { ...state.saved, [m.id]: before };
      set({ saved: back });
      void save('saved', back).then(resync);
    });
  } else {
    const remind = await hasPermission();
    saved[m.id] = { remind };
    toast(remind ? `Saved. Reminder set ${state.settings.lead} min before.` : `Saved ${m.name}`);
  }
  set({ saved });
  await save('saved', saved);
  resync();
}

export async function setReminder(m: Meeting, remind: boolean) {
  if (remind && !(await ensurePermission())) {
    toast('Allow notifications for this app in Android settings first.');
    return;
  }
  const saved = { ...state.saved, [m.id]: { remind } };
  set({ saved });
  await save('saved', saved);
  resync();
}

export async function updateSettings(patch: Partial<Settings>) {
  if ((patch.newMeetings || patch.daily || patch.milestones) && !(await ensurePermission())) {
    toast('Allow notifications for this app in Android settings first.');
    return;
  }
  const settings = { ...state.settings, ...patch };
  set({ settings });
  await save('settings', settings);
  resync();
}

export async function setClean(clean: string) {
  set({ clean });
  await save('clean', clean);
  resync();
}

export async function finishWelcome() {
  set({ welcomed: true });
  await save('welcomed', true);
}

/* Notes, goals and the rest of the journal */

async function put<K extends (typeof MINE)[number]>(key: K, list: State[K]) {
  set({ [key]: list } as unknown as Partial<State>);
  await save(key, list);
}
const upsert = <T extends { id: string }>(list: T[], item: T): T[] =>
  list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? item : x)) : [item, ...list];
const without = <T extends { id: string }>(list: T[], id: string): T[] => list.filter((x) => x.id !== id);

export const saveNote = (n: Note) => put('notes', upsert(state.notes, n));
export function deleteNote(n: Note) {
  void put('notes', without(state.notes, n.id));
  if (n.text.trim()) toast('Note deleted', () => void saveNote(n));
}

export async function saveGoal(g: Goal) {
  if (g.remind && g.kind === 'habit' && !(await ensurePermission())) {
    toast('Saved without a reminder. Allow notifications in Android settings to add one.');
    g = { ...g, remind: '' };
  }
  await put('goals', upsert(state.goals, g));
  resync();
}
export async function deleteGoal(g: Goal) {
  await put('goals', without(state.goals, g.id));
  resync();
  toast('Goal deleted', () => void saveGoal(g));
}
export function tickHabit(g: Goal, date: string) {
  const days = g.days.includes(date) ? g.days.filter((d) => d !== date) : [...g.days, date].sort();
  return put('goals', upsert(state.goals, { ...g, days }));
}
export const bumpGoal = (g: Goal, by: number) => put('goals', upsert(state.goals, { ...g, count: Math.max(0, g.count + by) }));
export const tickStep = (g: Goal, i: number) =>
  put('goals', upsert(state.goals, { ...g, steps: g.steps.map((x, k) => (k === i ? { ...x, done: !x.done } : x)) }));

export async function addVisit(v: Omit<Visit, 'id'>) {
  const visit = { ...v, id: newId() };
  await put('visits', [visit, ...state.visits].sort((a, b) => b.date.localeCompare(a.date)));
  toast(`Checked in to ${v.name}`, () => void put('visits', without(state.visits, visit.id)));
}
export function removeVisit(v: Visit) {
  void put('visits', without(state.visits, v.id));
  toast('Check-in removed', () => void put('visits', upsert(state.visits, v).sort((a, b) => b.date.localeCompare(a.date))));
}
export const addSitting = (x: Omit<Sitting, 'id'>) => put('sittings', [{ ...x, id: newId() }, ...state.sittings]);

export const savePerson = (p: Person) =>
  put('people', state.people.some((x) => x.id === p.id) ? upsert(state.people, p) : [...state.people, p]);
export function deletePerson(p: Person) {
  void put('people', without(state.people, p.id));
  toast(`Removed ${p.name}`, () => void savePerson(p));
}

export const setUnlocked = (unlocked: boolean) => set({ unlocked });

export async function toggleBookmark(item: Reflection) {
  const add = () => put('bookmarks', upsert(state.bookmarks, item));
  if (state.bookmarks.some((b) => b.id === item.id)) {
    await put('bookmarks', without(state.bookmarks, item.id));
    toast('Removed from saved reflections', () => void add());
  } else {
    await add();
    toast('Saved to reflections');
  }
}

/** Adds a backup to what is here. Where both have the same item, the newer note or the backup's copy wins. */
export async function restore(b: Partial<Mine> & { saved?: State['saved']; clean?: string }) {
  const notes = [...state.notes];
  for (const n of b.notes ?? []) {
    const i = notes.findIndex((x) => x.id === n.id);
    if (i < 0) notes.push(blankNote(n));
    else if (n.updated > notes[i].updated) notes[i] = n;
  }
  const merge = <T extends { id: string }>(mine: T[], theirs: T[] = []) => theirs.reduce((all, x) => upsert(all, x), mine);
  const byDate = <T extends { date: string }>(list: T[]) => [...list].sort((x, y) => y.date.localeCompare(x.date));
  const saved = { ...b.saved, ...state.saved };
  set({ saved, clean: state.clean || b.clean || '' });
  await Promise.all([
    put('notes', notes), put('goals', merge(state.goals, b.goals)), put('people', merge(state.people, b.people)),
    put('bookmarks', merge(state.bookmarks, b.bookmarks?.slice().reverse())),
    put('visits', byDate(merge(state.visits, b.visits))), put('sittings', byDate(merge(state.sittings, b.sittings))),
    save('saved', saved), save('clean', state.clean),
  ]);
  resync();
}

const READING_URLS: Record<ReadingKey, string> = { jft: JFT_URL, spad: SPAD_URL };

// Use the local day for expiration, the source date for attribution.
async function excerptFor(day: string) {
  const key = 'reading.living.' + day;
  const id = 'living:' + livingDate(day);
  const cached = readBookmark(await load(key, null));
  if (cached?.id === id) return cached;
  const item = await fetchLivingClean(day);
  await save(key, item).catch(() => {}); // A full cache shouldn't prevent reading.
  return item;
}

const pending = new Map<string, Promise<Reflection>>();
function getExcerpt(day: string) {
  const active = pending.get(day);
  if (active) return active;
  const request = excerptFor(day).finally(() => pending.delete(day));
  pending.set(day, request);
  return request;
}

export async function loadLivingClean() {
  const day = todayIso();
  const slot = state.livingClean;
  if (slot.day === day && slot.status === 'loading') return;
  if (slot.day !== day || !slot.item) {
    set({ livingClean: { day, item: null, status: 'loading' } });
    const item = await getExcerpt(day).catch(() => null);
    if (day !== state.livingClean.day) return;
    set({ livingClean: { day, item, status: item ? 'ready' : 'error' } });
    if (!item) return;
  }
  // A failed prefetch must never block today's page. Retry on resume or reconnect.
  void getExcerpt(addDaysIso(day, 1)).catch(() => {});
}

/**
 * Today's page. na.org sometimes answers with another day's, so pages are kept by the
 * date printed on them, and a wrong one is asked for again. The background checker
 * saves them too, under "page.", which usually means today's is already here.
 */
export async function loadReading(key: ReadingKey, force = false) {
  const slot = state.readings[key];
  const day = todayIso();
  if (slot.status === 'loading' || (!force && slot.reading && readingDay(slot.reading.date) === day)) return;
  const show = (s: ReadingSlot) => set({ readings: { ...state.readings, [key]: s } });
  // A page for the wrong day stays up while a better one is looked for.
  const other = slot.day === day ? slot.reading : null;
  show({ day, reading: other, status: 'loading' });
  const kept = await keptReading(key, day);
  if (kept) return show({ day, reading: kept, status: 'ready' });
  let found: Reading | null = other;
  for (const pause of [0, 800, 2500]) {
    await new Promise((r) => setTimeout(r, pause));
    try {
      // The date in the address steers around an out-of-step copy; the page itself ignores it.
      const reading = parseReading(await getHtml(pause ? `${READING_URLS[key]}?day=${day}` : READING_URLS[key]));
      const printed = readingDay(reading.date);
      if (printed >= day) await save(`reading.${key}.${printed}`, reading);
      found = reading;
      if (printed === day) break;
    } catch (e) {
      console.warn('Reading failed to load', key, e);
      break;
    }
  }
  show({ day, reading: found, status: found ? 'ready' : 'error' });
}

async function keptReading(key: ReadingKey, day: string): Promise<Reading | null> {
  const mine = await load<Reading | null>(`reading.${key}.${day}`, null);
  if (mine) return mine;
  const page = await load<{ type: string; body: string } | null>(`page.${key}.${day}`, null);
  try {
    return page && parseReading(decodeSaved(page));
  } catch {
    return null;
  }
}

/** Past readings are not kept. */
async function clearOldReadings() {
  const today = todayIso();
  const { keys } = await Preferences.keys();
  const old = keys.filter((k) => /^(reading|page)\./.test(k) && k.slice(-10) < today);
  await Promise.all([...old, 'readings'].map((key) => Preferences.remove({ key })));
}
