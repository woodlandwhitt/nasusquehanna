import { addDaysIso } from '../lib/journal';
import { DAYS_SHORT } from '../lib/time';
import { toLocalDate } from '../lib/clean';

/** The last five weeks, with the days something was done filled in. */
export function DayGrid({ days, today, onTap, label }: { days: Set<string>; today: string; onTap?: (date: string) => void; label: string }) {
  const weekday = toLocalDate(today).getDay();
  const first = addDaysIso(today, -weekday - 28);
  return (
    <div className="grid" role="group" aria-label={label}>
      {DAYS_SHORT.map((d) => <span className="grid-head" key={d}>{d}</span>)}
      {Array.from({ length: 35 }, (_, i) => {
        const date = addDaysIso(first, i);
        const on = days.has(date);
        const cls = `cell${on ? ' on' : ''}${date === today ? ' is-today' : ''}${date > today ? ' ahead' : ''}`;
        const text = Number(date.slice(8));
        const spoken = toLocalDate(date).toLocaleDateString('en-US', { month: 'long', day: 'numeric' });
        return onTap && date <= today ? (
          <button key={date} className={cls} aria-pressed={on} aria-label={spoken} onClick={() => onTap(date)}>{text}</button>
        ) : (
          <span key={date} className={cls} aria-label={`${spoken}${on ? ', done' : ''}`}>{text}</span>
        );
      })}
    </div>
  );
}
