/** Clean time maths. Dates are plain "YYYY-MM-DD" strings so time zones never shift a clean date. */
export interface Milestone {
  label: string;
  date: string;
  /** Key tag colour, following NA key tags */
  color: string;
}

const parts = (iso: string) => iso.split('-').map(Number) as [number, number, number];
const utc = (iso: string) => {
  const [y, m, d] = parts(iso);
  return Date.UTC(y, m - 1, d);
};
const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);

export const todayIso = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const daysBetween = (a: string, b: string) => Math.round((utc(b) - utc(a)) / 86_400_000);
export const toLocalDate = (s: string, hour = 0) => {
  const [y, m, d] = parts(s);
  return new Date(y, m - 1, d, hour);
};
const addDays = (s: string, n: number) => iso(utc(s) + n * 86_400_000);

/** Adds months, landing on the last day when the month is too short (Jan 31 to Feb 28). */
export function addMonths(s: string, n: number): string {
  const [y, m, d] = parts(s);
  const last = new Date(Date.UTC(y, m - 1 + n + 1, 0)).getUTCDate();
  return iso(Date.UTC(y, m - 1 + n, Math.min(d, last)));
}

export function breakdown(clean: string, today: string) {
  let months = 0;
  while (addMonths(clean, months + 1) <= today) months++;
  return {
    years: Math.floor(months / 12),
    months: months % 12,
    days: daysBetween(addMonths(clean, months), today),
  };
}

export function breakdownText(clean: string, today: string): string {
  const b = breakdown(clean, today);
  const unit = (n: number, w: string) => (n ? `${n} ${w}${n === 1 ? '' : 's'}` : '');
  return [unit(b.years, 'year'), unit(b.months, 'month'), unit(b.days, 'day')].filter(Boolean).join(', ') || 'Day one';
}

/** Every key tag from the first day through the year after today. */
export function milestones(clean: string, today: string): Milestone[] {
  const list: Milestone[] = [
    { label: 'Welcome', date: clean, color: '#F7F7F2' },
    { label: '30 days', date: addDays(clean, 30), color: '#F28C28' },
    { label: '60 days', date: addDays(clean, 60), color: '#2E9E5B' },
    { label: '90 days', date: addDays(clean, 90), color: '#D93A3A' },
    { label: '6 months', date: addMonths(clean, 6), color: '#2F6FD0' },
    { label: '9 months', date: addMonths(clean, 9), color: '#F2D230' },
    { label: '1 year', date: addMonths(clean, 12), color: '#CFF5C4' },
    { label: '18 months', date: addMonths(clean, 18), color: '#9AA5A8' },
  ];
  const years = breakdown(clean, today).years;
  for (let y = 2; y <= Math.max(2, years + 1); y++) {
    list.push({ label: `${y} years`, date: addMonths(clean, y * 12), color: '#1B1B1B' });
  }
  return list;
}

export function progress(clean: string, today: string) {
  const all = milestones(clean, today);
  const next = all.find((m) => m.date > today)!;
  const last = all[all.indexOf(next) - 1];
  const span = daysBetween(last.date, next.date);
  const left = daysBetween(today, next.date);
  return { last, next, left, ratio: (span - left) / span, earned: all.filter((m) => m.date <= today), all };
}
