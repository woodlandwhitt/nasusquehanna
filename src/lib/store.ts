import { useSyncExternalStore } from 'react';
import { Preferences } from '@capacitor/preferences';
import { FEED_URL, JFT_URL, SPAD_URL } from './config';
import { mergeKnown, parseFeed } from './bmlt';
import { getHtml, getJson } from './http';
import { parseReading } from './readings';
import { todayIso } from './clean';
import type { Format, Known, Meeting, Reading, Saved, Settings } from './types';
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
  toast: { text: string; id: number } | null;
}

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
  settings: { newMeetings: false, lead: 30, daily: false, dailyTime: '07:00', milestones: false, theme: 'system' },
  clean: '',
  welcomed: false,
  readings: { jft: emptySlot(), spad: emptySlot() },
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
export function toast(text: string) {
  const id = ++toastId;
  set({ toast: { text, id } });
  setTimeout(() => state.toast?.id === id && set({ toast: null }), 3500);
}

const resync = () => syncAlerts(state).catch((e) => console.warn('Could not update alerts', e));

export async function init() {
  const [feed, known, saved, settings, clean, welcomed, readings] = await Promise.all([
    load('feed', { raw: null as unknown, at: 0 }),
    load<Known>('known', {}),
    load<Record<string, Saved>>('saved', {}),
    load<Partial<Settings>>('settings', {}),
    load('clean', ''),
    load('welcomed', false),
    load('readings', { jft: emptySlot(), spad: emptySlot() }),
  ]);
  let raw = feed.raw;
  if (!raw) raw = await fetch('./seed.json').then((r) => r.json()).catch(() => null);
  let list: Pick<State, 'meetings' | 'formats'> = { meetings: [], formats: {} };
  try {
    if (raw) list = parseFeed(raw);
  } catch (e) {
    console.warn('Saved list could not be read', e);
  }
  set({
    ...list, updated: feed.at, known, saved, clean, welcomed, readings,
    settings: { ...state.settings, ...settings }, ready: true,
  });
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

const readingFailed = () => state.readings.jft.status === 'error' || state.readings.spad.status === 'error';

/** Loads whatever is missing or out of date. */
async function catchUp() {
  const stale = state.failed || Date.now() - state.updated > 60 * 60_000;
  await Promise.all([stale ? refresh() : null, loadReading('jft'), loadReading('spad')]);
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
    delete saved[m.id];
    toast(`Removed ${m.name}`);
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

const READING_URLS: Record<ReadingKey, string> = { jft: JFT_URL, spad: SPAD_URL };

/** Loads today's page from na.org. Only the latest one is kept, for reading offline later that day. */
export async function loadReading(key: ReadingKey, force = false) {
  const slot = state.readings[key];
  const day = todayIso();
  if (slot.status === 'loading' || (!force && slot.day === day && slot.reading)) return;
  const put = (s: ReadingSlot) => set({ readings: { ...state.readings, [key]: s } });
  put({ day, reading: null, status: 'loading' });
  try {
    const reading = parseReading(await getHtml(READING_URLS[key]));
    put({ day, reading, status: 'ready' });
    await save('readings', {
      jft: settled(state.readings.jft),
      spad: settled(state.readings.spad),
    });
  } catch (e) {
    console.warn('Reading failed to load', key, e);
    put({ day, reading: null, status: 'error' });
  }
}
const settled = (s: ReadingSlot): ReadingSlot => (s.reading ? { ...s, status: 'ready' } : emptySlot());
