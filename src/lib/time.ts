import type { Meeting } from './types';

export const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const DAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MIN = 60_000;

export function clock(mins: number): { time: string; half: 'AM' | 'PM' } {
  const h = Math.floor(mins / 60) % 24;
  const m = mins % 60;
  return { time: `${h % 12 || 12}:${String(m).padStart(2, '0')}`, half: h < 12 ? 'AM' : 'PM' };
}
export const clockText = (mins: number) => {
  const c = clock(mins);
  return `${c.time} ${c.half}`;
};

function meetsInWeek(m: Meeting, date: Date): boolean {
  if (m.weeks.length === 0) return true;
  const nth = Math.ceil(date.getDate() / 7);
  const daysInMonth = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  const isLast = date.getDate() + 7 > daysInMonth;
  return m.weeks.includes(nth) || (isLast && m.weeks.includes(-1));
}

/** Next start time. A meeting that is under way counts as its own next one. */
export function nextStart(m: Meeting, now: Date): Date {
  const offset = (m.day - now.getDay() + 7) % 7;
  // Start a week back in case one that began last night is still running.
  for (let week = -1; week < 12; week++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset + week * 7, 0, m.start);
    if (d.getTime() + m.duration * MIN > now.getTime() && meetsInWeek(m, d)) return d;
  }
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset, 0, m.start);
}

export const isLive = (m: Meeting, now: Date) => nextStart(m, now).getTime() <= now.getTime();

/** True when today's meeting has already finished. */
export function isOver(m: Meeting, now: Date): boolean {
  return m.day === now.getDay() && m.start + m.duration <= now.getHours() * 60 + now.getMinutes();
}

const midnight = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

export function untilText(m: Meeting, now: Date): string {
  const at = nextStart(m, now);
  const mins = Math.ceil((at.getTime() - now.getTime()) / MIN);
  if (mins <= 0) return 'Happening now';
  if (mins < 60) return `In ${mins} min`;
  const days = Math.round((midnight(at) - midnight(now)) / 86_400_000);
  if (days === 0) return at.getHours() >= 17 ? 'Tonight' : 'Today';
  if (days === 1) return 'Tomorrow';
  if (days < 7) return DAYS[at.getDay()];
  return at.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function miles(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const r = Math.PI / 180;
  const h =
    Math.sin(((bLat - aLat) * r) / 2) ** 2 +
    Math.cos(aLat * r) * Math.cos(bLat * r) * Math.sin(((bLng - aLng) * r) / 2) ** 2;
  return 7917.5 * Math.asin(Math.sqrt(h));
}

/** Weekday and time of a reminder that goes off `lead` minutes before a weekly meeting. */
export function reminderSlot(m: Meeting, lead: number): { day: number; mins: number } {
  const t = m.start - lead;
  return t >= 0 ? { day: m.day, mins: t } : { day: (m.day + 6) % 7, mins: t + 1440 };
}

/** The next few dates for a meeting that isn't weekly. */
export function upcoming(m: Meeting, now: Date, count: number): Date[] {
  const out: Date[] = [];
  let from = now;
  while (out.length < count) {
    const d = nextStart(m, from);
    if (d.getTime() > now.getTime()) out.push(d);
    from = new Date(d.getTime() + (m.duration + 1) * MIN);
  }
  return out;
}

/** From half an hour before it starts until the end of that day. */
export function canCheckIn(m: Meeting, now: Date): boolean {
  const day = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, m.start);
  return m.day === now.getDay() && meetsInWeek(m, day) && now.getTime() >= day.getTime() - 30 * MIN;
}

/** The last time it met, today included once it is about to start. */
export function lastMet(m: Meeting, now: Date): Date {
  for (let back = 0; back < 70; back++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - back, 0, m.start);
    if (d.getDay() === m.day && meetsInWeek(m, d) && now.getTime() >= d.getTime() - 30 * MIN) return d;
  }
  return now;
}
