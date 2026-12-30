import { afterEach, describe, expect, it, vi } from 'vitest';
import { Preferences } from '@capacitor/preferences';
import { makeBackup, readBackup } from '../src/lib/backup';
import { todayIso, toLocalDate } from '../src/lib/clean';
import { PAIRS, dailyPair, pickForDay, readBookmark, reflectionPrompt } from '../src/lib/daily';
import { addDaysIso } from '../src/lib/journal';
import { LIVING_DATES, livingDate, parseLivingClean } from '../src/lib/livingClean';
import { getState, loadLivingClean, restore, toggleBookmark } from '../src/lib/store';

const day = '2026-12-29';
const dateLabel = (d: string) => toLocalDate(d).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

// Test doubles only. No NA reading text belongs in the repository.
function page(date: string, source = 'Living Clean, Chapter 3, "Sample"', quote = 'Test excerpt.') {
  const fields = [dateLabel(date), 'Title', 'Page 2', '<i>"' + quote + '"</i>', source, 'Full reading goes here.'];
  return { date, html: '<table>' + fields.map((f) => '<tr><td>' + f + '</td></tr>').join('') + '</table>' };
}

describe('daily reflections', () => {
  it('rotates a complete month without duplicate words, quotes or reference dates', () => {
    expect(PAIRS.length).toBeGreaterThanOrEqual(31);
    const days = PAIRS.map((_, i) => addDaysIso(day, i));
    const entries = days.flatMap((d) => Object.values(dailyPair(d)));
    expect(new Set(entries.map((x) => x.id)).size).toBe(entries.length);
    expect(new Set(entries.map((x) => x.text)).size).toBe(entries.length);
    expect(new Set(LIVING_DATES).size).toBe(LIVING_DATES.length);
    expect(LIVING_DATES.length).toBeGreaterThanOrEqual(31);
    for (const ref of LIVING_DATES) expect(todayIso(toLocalDate(ref))).toBe(ref);
    for (const item of entries) {
      expect(readBookmark(item)).toEqual(item);
      expect(reflectionPrompt(item)).toContain(item.title);
      if (item.kind === 'word') {
        expect(item.question).toContain('?');
        expect(item.practice?.trim()).toBeTruthy();
      }
    }
    expect(dailyPair(addDaysIso(day, PAIRS.length))).toEqual(dailyPair(day));
    expect(livingDate(addDaysIso(day, LIVING_DATES.length))).toBe(livingDate(day));
  });

  it.each(['2024-02-28', '2024-02-29', '2026-03-08', '2026-11-01', '2026-12-31'])('uses the local calendar around %s', (d) => {
    const morning = todayIso(toLocalDate(d, 0));
    const evening = todayIso(toLocalDate(d, 23));
    expect(dailyPair(morning)).toEqual(dailyPair(evening));
    const next = addDaysIso(d, 1);
    expect(pickForDay([0, 1, 2], next)).toBe((pickForDay([0, 1, 2], d) + 1) % 3);
    expect(livingDate(next)).not.toBe(livingDate(d));
  });

  it('only accepts a short excerpt with both dates and its chapter verified', () => {
    const ref = livingDate(day);
    const result = parseLivingClean(page(ref), ref);
    expect(result).toEqual({ id: 'living:' + ref, kind: 'living', title: 'Living Clean', detail: 'Chapter 3, "Sample"', text: 'Test excerpt.' });
    expect(parseLivingClean(page(ref, 'Living Clean, Chapter 7,'), ref).detail).toBe('Chapter 7');
    expect(readBookmark(result)).toEqual(result);
    expect(() => parseLivingClean(page(ref, 'Another Book, Chapter 3'), ref)).toThrow();
    expect(() => parseLivingClean(page(ref, undefined, 'long '.repeat(26)), ref)).toThrow();
    expect(() => parseLivingClean(page(ref), day)).toThrow();
    expect(() => parseLivingClean({ ...page(day), date: ref }, ref)).toThrow();
    expect(() => parseLivingClean(null, ref)).toThrow();
  });

  it('restores bookmarks once, accepts existing backups and ignores malformed items', async () => {
    const { word, philosophy } = dailyPair(day);
    const legacy = { app: 'na-susquehanna', version: 1 };
    expect(readBackup(JSON.stringify(legacy)).bookmarks).toEqual([]);
    const b = readBackup(JSON.stringify({ ...legacy, bookmarks: [word, philosophy, { ...word, text: 7 }, null] }));
    expect(b.bookmarks).toEqual([word, philosophy]);
    await restore(b);
    await restore(b);
    expect(makeBackup().bookmarks).toEqual([word, philosophy]);
    await toggleBookmark(word);
    expect(getState().bookmarks).toEqual([philosophy]);
    getState().toast?.undo?.();
    expect(getState().bookmarks).toEqual([word, philosophy]);
  });
});

describe('offline access', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('prefetches only tomorrow, keeps the short excerpt and never shows another day on failure', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(toLocalDate(day, 11));
    const fetch = vi.fn(async (url: string) => {
      const date = new URL(url).searchParams.get('date')!;
      return { ok: true, json: async () => page(date) };
    });
    vi.stubGlobal('fetch', fetch);
    await Promise.all([loadLivingClean(), loadLivingClean()]);
    const next = addDaysIso(day, 1);
    const key = 'reading.living.' + next;
    await vi.waitFor(async () => expect((await Preferences.get({ key })).value).toContain('Test excerpt.'));
    expect((await Preferences.get({ key })).value).not.toContain('Full reading');
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(getState().livingClean.item?.id).toBe('living:' + livingDate(day));
    fetch.mockRejectedValue(new Error('offline'));
    vi.setSystemTime(toLocalDate(next));
    await loadLivingClean();
    expect(getState().livingClean.item?.id).toBe('living:' + livingDate(next));
    vi.setSystemTime(toLocalDate(addDaysIso(day, 2)));
    await loadLivingClean();
    expect(getState().livingClean).toMatchObject({ item: null, status: 'error' });
  });
});
