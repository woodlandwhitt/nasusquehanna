import { describe, expect, it } from 'vitest';
import { isNew, mergeKnown, normalize, parseFeed, parseWeeks } from '../src/lib/bmlt';
import { addMonths, breakdownText, daysBetween, milestones, progress } from '../src/lib/clean';
import { blankGoal, blankNote, countNow, findNotes, goalStatus, streak } from '../src/lib/journal';
import { readBackup } from '../src/lib/backup';
import { SESSIONS, breathAt, stepAt } from '../src/lib/sessions';
import { MEDITATIONS, meditationFor } from '../src/lib/meditations';
import { buildAlerts } from '../src/lib/notify';
import { parseReading, readingDay } from '../src/lib/readings';
import { canCheckIn, clockText, isLive, isOver, miles, nextStart, reminderSlot, untilText, upcoming } from '../src/lib/time';
import type { Settings } from '../src/lib/types';

const raw = (over: Record<string, string> = {}) => ({
  id_bigint: '881', weekday_tinyint: '3', venue_type: '1', start_time: '20:00:00', duration_time: '01:00:00',
  formats: 'O,WC \u267f,F2F,LIT', longitude: '-76.33', latitude: '39.41', meeting_name: 'Anonymous  Group ',
  location_text: 'Church', location_info: '', location_street: '725 Trimble Rd.', location_municipality: 'Joppatowne',
  location_province: 'Maryland', location_postal_code_1: '21085', comments: '', virtual_meeting_link: '', phone_meeting_number: '',
  ...over,
});
const service = () => normalize(raw({ id_bigint: '3087', weekday_tinyint: '5', start_time: '19:00:00', formats: 'ASM', comments: '2nd Thursday of every month' }));
// Tuesday, December 22, 2026
const tue = (h: number, m = 0) => new Date(2026, 11, 22, h, m);
const settings: Settings = { newMeetings: false, lead: 30, daily: false, dailyTime: '07:00', milestones: false, theme: 'system', lock: false, textSize: 1, sound: 'none', voice: false };

describe('meeting feed', () => {
  it('reads a meeting', () => {
    const m = normalize(raw());
    expect(m).toMatchObject({ id: '881', day: 2, start: 1200, duration: 60, name: 'Anonymous Group', state: 'MD', inPerson: true, online: false, weeks: [] });
    expect(m.formats).toEqual(['O', 'WC', 'F2F', 'LIT']);
  });
  it('only accepts web links', () => {
    expect(normalize(raw({ virtual_meeting_link: 'javascript:alert(1)' })).link).toBe('');
  });
  it('rejects something that is not a meeting list', () => {
    expect(() => parseFeed({ error: 'x' })).toThrow();
    expect(() => parseFeed(null)).toThrow();
  });
  it('understands monthly notes', () => {
    expect(parseWeeks('2nd Thursday of every month', 4)).toEqual([2]);
    expect(parseWeeks('1st & 3rd Wednesday', 3)).toEqual([1, 3]);
    expect(parseWeeks('last Friday is a speaker', 5)).toEqual([-1]);
    expect(parseWeeks('NEW MEETING! NEEDS SUPPORT!', 2)).toEqual([]);
  });
});

describe('new meeting tracking', () => {
  const a = normalize(raw());
  const b = normalize(raw({ id_bigint: '9000', meeting_name: 'Brand New' }));
  it('treats the first list as the baseline, then flags additions', () => {
    const first = mergeKnown({}, [a], 1000);
    expect(first.added).toEqual([]);
    expect(isNew(first.known, a.id, 2000)).toBe(false);
    const now = Date.UTC(2026, 11, 22);
    const second = mergeKnown(first.known, [a, b], now);
    expect(second.added).toEqual([b]);
    expect(isNew(second.known, b.id, now + 86_400_000)).toBe(true);
    expect(isNew(second.known, b.id, now + 31 * 86_400_000)).toBe(false);
  });
  it('does not call a moved meeting new', () => {
    const first = mergeKnown({}, [a], 1);
    const moved = normalize(raw({ start_time: '19:00:00' }));
    const second = mergeKnown(first.known, [moved], 2);
    expect(second.added).toEqual([]);
    expect(second.known[a.id].sig).toBe('2|1140|Anonymous Group');
  });
});

describe('schedule', () => {
  const m = normalize(raw());
  it('knows before, during and after', () => {
    expect(nextStart(m, tue(12))).toEqual(tue(20));
    expect(isLive(m, tue(20, 30))).toBe(true);
    expect(isLive(m, tue(19, 59))).toBe(false);
    expect(isOver(m, tue(21))).toBe(true);
    expect(nextStart(m, tue(21))).toEqual(new Date(2026, 11, 29, 20));
  });
  it('handles a meeting that runs past midnight', () => {
    const late = normalize(raw({ start_time: '23:30:00', duration_time: '01:30:00' }));
    expect(isLive(late, new Date(2026, 11, 23, 0, 30))).toBe(true);
  });
  it('keeps monthly meetings to their week', () => {
    // Matches the date on the area's own website
    expect(nextStart(service(), tue(12))).toEqual(new Date(2027, 0, 14, 19));
    expect(upcoming(service(), tue(12), 3).map((d) => d.getDate())).toEqual([14, 11, 11]);
  });
  it('describes the wait', () => {
    expect(untilText(m, tue(19, 48))).toBe('In 12 min');
    expect(untilText(m, tue(9))).toBe('Tonight');
    expect(untilText(m, tue(20, 10))).toBe('Happening now');
    expect(untilText(service(), tue(12))).toBe('Jan 14');
  });
  it('formats and measures', () => {
    expect(clockText(0)).toBe('12:00 AM');
    expect(clockText(750)).toBe('12:30 PM');
    expect(miles(39.6096, -75.8257, 39.5474, -76.0914)).toBeCloseTo(14.8, 0);
  });
});

describe('alerts', () => {
  const m = normalize(raw());
  it('moves a reminder to the day before when it crosses midnight', () => {
    expect(reminderSlot(normalize(raw({ weekday_tinyint: '1', start_time: '00:15:00' })), 30)).toEqual({ day: 6, mins: 1425 });
  });
  it('schedules weekly, monthly, daily and milestone alerts', () => {
    const list = buildAlerts({
      meetings: [m, service()], saved: { '881': { remind: true }, '3087': { remind: true } },
      settings: { ...settings, daily: true, milestones: true }, clean: '2026-12-01',
      goals: [blankGoal({ title: 'Read', remind: '07:30' }), blankGoal({ title: 'Done', remind: '08:00', finished: '2026-12-01' })],
    }, tue(12));
    const weekly = list.find((n) => n.extra?.meeting === '881')!;
    expect(weekly.schedule?.on).toEqual({ weekday: 3, hour: 19, minute: 30, second: 0 });
    expect(list.filter((n) => n.extra?.meeting === '3087')).toHaveLength(3);
    expect(list.filter((n) => n.channelId === 'milestones')[0].title).toBe('30 days clean today');
    expect(list.filter((n) => n.channelId === 'goals').map((n) => n.body)).toEqual(['Read']);
    expect(new Set(list.map((n) => n.id)).size).toBe(list.length);
    expect(Math.max(...list.map((n) => n.id))).toBeLessThan(2 ** 31);
  });
  it('leaves saved meetings alone when reminders are off', () => {
    expect(buildAlerts({ meetings: [m], saved: { '881': { remind: false } }, settings, clean: '', goals: [] }, tue(12))).toEqual([]);
  });
});

describe('clean time', () => {
  it('counts days and calendar time', () => {
    expect(daysBetween('2026-12-21', '2026-12-22')).toBe(1);
    expect(breakdownText('2023-09-05', '2026-12-22')).toBe('3 years, 3 months, 17 days');
    expect(breakdownText('2026-12-22', '2026-12-22')).toBe('Day one');
  });
  it('handles short months and leap days', () => {
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28');
    expect(addMonths('2024-02-29', 12)).toBe('2025-02-28');
    expect(breakdownText('2024-02-29', '2026-02-28')).toBe('2 years');
  });
  it('finds the next key tag', () => {
    expect(progress('2026-12-22', '2026-12-22')).toMatchObject({ left: 30, ratio: 0, next: { label: '30 days' } });
    expect(progress('2026-11-22', '2026-12-22').last.label).toBe('30 days');
    expect(progress('2016-12-22', '2026-12-22')).toMatchObject({ last: { label: '10 years' }, next: { label: '11 years' } });
    expect(progress('2025-01-01', '2026-12-22').next.label).toBe('2 years');
  });
  it('keeps key tags in date order from any start', () => {
    for (const d of ['2026-01-31', '2025-08-29', '2024-02-29', '2020-06-15']) {
      const dates = milestones(d, '2026-12-22').map((x) => x.date);
      expect(dates).toEqual([...dates].sort());
    }
  });
});

describe('readings', () => {
  const page = (rule: string) => `<html><body><table>
    <tr><td align="left"><h2>December 22, 2026</h2></td></tr><tr><td align="center"><h2>Sample title</h2></td></tr>
    <tr><td align="center">Page 1</td></tr><tr><td><i>"A sample quote."</i></td></tr><tr><td align="center">Sample source</td></tr>
    <tr><td>First part--with a dash.<br><br>Second <i>part</i>.<br></td></tr>${rule}
    <tr><td><b>Just for Today: </b>A sample closing.</td></tr></table></body></html>`;
  it.each([['', 'jft'], ['<tr><td>\u2014\u2014\u2014 \u2014\u2014\u2014</td></tr>', 'spad']])('parses the na.org table layout', (rule) => {
    expect(parseReading(page(rule))).toEqual({
      date: 'December 22, 2026', title: 'Sample title', page: 'Page 1', quote: 'A sample quote.', source: 'Sample source',
      body: ['First part\u2014with a dash.', 'Second part.'], closing: 'A sample closing.',
    });
  });
  it('reads the printed date', () => {
    expect(readingDay('December 23, 2026')).toBe('2026-12-23');
    expect(readingDay('January 1, 2027')).toBe('2027-01-01');
    expect(readingDay('Just for Today')).toBe('');
  });
  it('fails loudly on a different page', () => {
    expect(() => parseReading('<html><body>Down for maintenance</body></html>')).toThrow();
  });
  it('has a different meditation every day for a month', () => {
    expect(MEDITATIONS).toHaveLength(31);
    const titles = Array.from({ length: 31 }, (_, i) => meditationFor(new Date(2026, 11, 1 + i)).title);
    expect(new Set(titles).size).toBe(31);
  });
});

describe('goals', () => {
  const visit = (date: string) => ({ id: date, date, meeting: '', name: 'x' });
  const none = { visits: [], sittings: [] };
  it('counts days in a row without punishing an unfinished today', () => {
    expect(streak(new Set(['2026-12-20', '2026-12-21']), '2026-12-22')).toBe(2);
    expect(streak(new Set(['2026-12-20', '2026-12-21', '2026-12-22']), '2026-12-22')).toBe(3);
    expect(streak(new Set(['2026-12-20']), '2026-12-22')).toBe(0);
    expect(streak(new Set(['2026-02-28', '2026-03-01']), '2026-03-01')).toBe(2);
  });
  it('counts check-ins between the start and finish dates', () => {
    const g = blankGoal({ kind: 'count', source: 'meetings', target: 2, created: '2026-12-10', due: '2026-12-31' });
    const logs = { visits: ['2026-12-09', '2026-12-10', '2026-12-22', '2027-01-01'].map(visit), sittings: [] };
    expect(countNow(g, logs)).toBe(2);
    expect(goalStatus(g, logs, '2026-12-22').reached).toBe(true);
  });
  it('describes progress', () => {
    const g = blankGoal({ kind: 'list', steps: [{ text: 'a', done: true }, { text: 'b', done: false }], due: '2026-12-23' });
    expect(goalStatus(g, none, '2026-12-22')).toEqual({ ratio: 0.5, reached: false, text: '1 of 2, 1 day left' });
    expect(goalStatus(blankGoal({ kind: 'list' }), none, '2026-12-22').reached).toBe(false);
  });
  it('allows check-in from half an hour before until the day ends', () => {
    const m = normalize(raw());
    expect(canCheckIn(m, tue(19, 29))).toBe(false);
    expect(canCheckIn(m, tue(19, 30))).toBe(true);
    expect(canCheckIn(m, tue(23, 50))).toBe(true);
    expect(canCheckIn(service(), new Date(2026, 11, 24, 19))).toBe(false);
  });
});

describe('notes and backups', () => {
  it('searches and puts pinned notes first', () => {
    const a = blankNote({ text: 'Called Mike', created: 1 });
    const b = blankNote({ text: 'Step one\ncalled it unmanageable', created: 2, kind: 'step' });
    expect(findNotes([a, b], '', 'all')).toEqual([b, a]);
    expect(findNotes([{ ...a, pinned: true }, b], 'called', 'all')[0].id).toBe(a.id);
    expect(findNotes([a, b], 'called', 'step')).toEqual([b]);
  });
  it('refuses files that are not backups and drops broken entries', () => {
    expect(() => readBackup('hello')).toThrow('not a backup');
    expect(() => readBackup('{"notes":[]}')).toThrow('not a backup');
    const b = readBackup(JSON.stringify({
      app: 'na-susquehanna', clean: 'soon', saved: { 881: { remind: true }, bad: {} },
      notes: [{ id: '1', text: 'ok' }, { id: '2' }, null], goals: [{ id: '3', title: 'x', kind: 'habit', days: ['2026-12-01', 5] }, { id: '4', title: 'y', kind: '?' }],
      visits: [{ id: '5', date: '2026-12-01' }, { id: '6', date: 'x' }],
    }));
    expect(b.clean).toBe('');
    expect(Object.keys(b.saved)).toEqual(['881']);
    expect(b.notes).toHaveLength(1);
    expect(b.notes[0].kind).toBe('note');
    expect(b.goals.map((g) => g.days)).toEqual([['2026-12-01']]);
    expect(b.visits).toHaveLength(1);
    expect(b.people).toEqual([]);
  });
});

describe('meditation sessions', () => {
  it('follows a breathing rhythm', () => {
    const box = { in: 4, hold: 4, out: 4, rest: 4 };
    expect(breathAt(box, 0)).toMatchObject({ name: 'in', left: 4, index: 0 });
    expect(breathAt(box, 4)).toMatchObject({ name: 'hold', index: 1 });
    expect(breathAt(box, 17.5)).toMatchObject({ name: 'in', left: 3, index: 4 });
    expect(breathAt({ in: 4, hold: 0, out: 6, rest: 0 }, 9.9)).toMatchObject({ name: 'out', left: 1, index: 1 });
  });
  it('shows every step in order and ends on the last', () => {
    const seen = Array.from({ length: 601 }, (_, t) => stepAt(12, t, 600));
    expect([...new Set(seen)]).toEqual(Array.from({ length: 12 }, (_, i) => i));
    expect(seen).toEqual([...seen].sort((a, b) => a - b));
  });
  it('leaves time to hear each step', () => {
    for (const s of SESSIONS) {
      expect(s.steps.length > 0 || Boolean(s.breath), s.id).toBe(true);
      const total = Math.min(...s.lengths) * 60;
      const at = Array.from({ length: total }, (_, t) => stepAt(s.steps.length, t, total));
      s.steps.forEach((text, i) => {
        const seconds = at.filter((x) => x === i).length;
        // About two words a second when read slowly aloud
        expect(seconds, `${s.id} step ${i + 1}`).toBeGreaterThan(text.split(' ').length / 2);
      });
    }
    expect(new Set(SESSIONS.map((s) => s.id)).size).toBe(SESSIONS.length);
  });
});
