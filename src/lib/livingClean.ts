import { SPAD_BY_DATE } from './config';
import { pickForDay, validExcerpt, type Reflection } from './daily';
import { getJson } from './http';
import { parseReading, readingDay } from './readings';

// Dates of short epigraphs credited to Living Clean in A Spiritual Principle a Day.
// These are references, not the text of the book. The phone fetches the passage.
export const LIVING_DATES = [
  '2026-12-27', '2026-07-03', '2026-11-12', '2026-08-28', '2026-12-18', '2026-04-07',
  '2026-11-19', '2026-05-27', '2026-02-08', '2026-07-11', '2026-03-31', '2026-06-04',
  '2026-09-24', '2026-04-16', '2026-11-28', '2026-03-07', '2026-03-08', '2026-03-27',
  '2026-05-11', '2026-07-28', '2026-07-02', '2026-06-09', '2026-01-12', '2026-04-29',
  '2026-08-06', '2026-01-10', '2026-05-04', '2026-11-01', '2026-09-12', '2026-06-07',
  '2026-10-18', '2026-02-01', '2026-12-08', '2026-04-26', '2026-05-13', '2026-09-15',
  '2026-04-13',
];

export const livingDate = (day: string) => pickForDay(LIVING_DATES, day);

export function parseLivingClean(data: unknown, expected: string): Reflection {
  const r = data as { date?: unknown; html?: unknown } | null;
  if (r?.date !== expected || typeof r.html !== 'string') throw new Error('Missing dated reading');
  const { date, source, quote } = parseReading(r.html);
  const credit = /^Living Clean, (Chapter [1-7]\b.*)$/i.exec(source);
  if (!credit || readingDay(date) !== expected || !validExcerpt(quote)) throw new Error('Unexpected source or date');
  return { id: 'living:' + expected, kind: 'living', title: 'Living Clean', detail: credit[1].replace(/,$/, ''), text: quote };
}

// Only carry the short excerpt and its attribution over to local storage.
export async function fetchLivingClean(day: string): Promise<Reflection> {
  const sourceDay = livingDate(day);
  return parseLivingClean(await getJson(SPAD_BY_DATE + sourceDay), sourceDay);
}
