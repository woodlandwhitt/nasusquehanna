import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { todayIso } from './clean';
import { readBookmark } from './daily';
import { blankGoal, blankNote, type Goal, type Note, type Person, type Sitting, type Visit } from './journal';
import { getState, MINE, type Mine } from './store';
import type { Saved } from './types';

const APP = 'na-susquehanna';
export interface Backup extends Mine {
  app: typeof APP;
  version: 1;
  made: string;
  clean: string;
  saved: Record<string, Saved>;
}

export function makeBackup(): Backup {
  const s = getState();
  const mine = Object.fromEntries(MINE.map((k) => [k, s[k]])) as unknown as Mine;
  return { app: APP, version: 1, made: new Date().toISOString(), clean: s.clean, saved: s.saved, ...mine };
}

const isDate = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v);
const str = (v: unknown) => (typeof v === 'string' ? v : '');
type Loose = Record<string, unknown>;

/** Checks a backup before any of it is used, and drops entries that make no sense. */
export function readBackup(text: string): Omit<Backup, 'made'> {
  let raw: Loose;
  try {
    raw = JSON.parse(text) as Loose;
  } catch {
    throw new Error('That file is not a backup from this app.');
  }
  if (raw?.app !== APP) throw new Error('That file is not a backup from this app.');
  const list = <T>(key: string, fix: (x: Loose) => T | null): T[] =>
    (Array.isArray(raw[key]) ? (raw[key] as Loose[]) : [])
      .filter((x) => x && typeof x === 'object' && str(x.id))
      .map(fix)
      .filter((x): x is T => x !== null);
  const saved: Record<string, Saved> = {};
  for (const [id, v] of Object.entries((raw.saved ?? {}) as Record<string, Saved>)) {
    if (/^\d+$/.test(id)) saved[id] = { remind: v?.remind === true };
  }
  return {
    app: APP,
    version: 1,
    clean: isDate(raw.clean) ? raw.clean : '',
    saved,
    bookmarks: list('bookmarks', readBookmark),
    notes: list<Note>('notes', (x) => (typeof x.text === 'string' ? { ...blankNote(), ...(x as Partial<Note>) } : null)),
    goals: list<Goal>('goals', (x) =>
      str(x.title) && ['habit', 'count', 'list'].includes(str(x.kind))
        ? { ...blankGoal(), ...(x as Partial<Goal>), days: Array.isArray(x.days) ? x.days.filter(isDate) : [], steps: Array.isArray(x.steps) ? (x.steps as Goal['steps']) : [] }
        : null),
    visits: list<Visit>('visits', (x) => (isDate(x.date) ? { id: str(x.id), date: x.date, meeting: str(x.meeting), name: str(x.name) || 'NA meeting' } : null)),
    sittings: list<Sitting>('sittings', (x) => (isDate(x.date) ? { id: str(x.id), date: x.date, minutes: Number(x.minutes) || 0, title: str(x.title) } : null)),
    people: list<Person>('people', (x) => (str(x.name) && str(x.phone) ? { id: str(x.id), name: str(x.name), role: str(x.role), phone: str(x.phone) } : null)),
  };
}

/** Hands the file to Android's share sheet, so the person picks where it goes. */
export async function shareBackup(): Promise<void> {
  const name = `na-susquehanna-backup-${todayIso()}.json`;
  const data = JSON.stringify(makeBackup(), null, 1);
  if (!Capacitor.isNativePlatform()) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
    a.download = name;
    a.click();
    return;
  }
  const { uri } = await Filesystem.writeFile({ path: name, data, directory: Directory.Cache, encoding: Encoding.UTF8 });
  try {
    await Share.share({ title: 'NA Susquehanna backup', files: [uri] });
  } catch {
    // Closing the share sheet counts as an error; nothing to do.
  }
}
