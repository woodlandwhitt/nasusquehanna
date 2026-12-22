import type { Reading } from './types';

const text = (s: string) => s.replace(/\s+/g, ' ').replace(/(\S)--(?=\S)/g, '$1\u2014').trim();

/**
 * Both daily pages are a one-column table: date, title, page, quote, source,
 * body, sometimes a dashed rule, then the closing line.
 */
export function parseReading(html: string): Reading {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const cells = [...doc.querySelectorAll('td')]
    .filter((td) => !td.querySelector('td'))
    .map((td) => ({ td, t: text(td.textContent ?? '') }))
    .filter((c) => c.t && !/^[\s\u2014\u2013_-]+$/.test(c.t));
  if (cells.length < 6) throw new Error('Reading page has a new layout');
  const [date, title, page, quote, source, body, ...rest] = cells;
  const paragraphs = body.td.innerHTML
    .split(/(?:<br\s*\/?>\s*)+|<\/p>/i)
    .map((chunk) => text(new DOMParser().parseFromString(chunk, 'text/html').body.textContent ?? ''))
    .filter(Boolean);
  const closing = rest.find((c) => !/copyright|all rights reserved/i.test(c.t))?.t ?? '';
  return {
    date: date.t,
    title: title.t,
    page: page.t,
    quote: quote.t.replace(/^["\u201c]|["\u201d]$/g, ''),
    source: source.t,
    body: paragraphs,
    closing: closing.replace(/^just for today:\s*/i, ''),
  };
}

const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
/** "December 22, 2026" to "2026-12-22", or '' when it isn't a date. */
export function readingDay(date: string): string {
  const m = /([a-z]+)\s+(\d{1,2}),?\s+(\d{4})/i.exec(date);
  const month = m ? MONTHS.indexOf(m[1].toLowerCase()) + 1 : 0;
  return m && month ? `${m[3]}-${String(month).padStart(2, '0')}-${m[2].padStart(2, '0')}` : '';
}
