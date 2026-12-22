import { Check, Plus } from 'lucide-react';
import { addDaysIso, countNow, goalStatus, habitDays, type Goal } from '../lib/journal';
import { bumpGoal, tickHabit, tickStep, useStore } from '../lib/store';

export function GoalRow({ goal: g, today, onOpen }: { goal: Goal; today: string; onOpen: (g: Goal) => void }) {
  const s = useStore();
  const { text, ratio, reached } = goalStatus(g, s, today);
  const days = g.kind === 'habit' ? habitDays(g, s) : null;
  const doneToday = Boolean(days?.has(today));
  const nextStep = g.kind === 'list' ? g.steps.findIndex((x) => !x.done) : -1;
  return (
    <li className={`goal${reached || g.finished ? ' reached' : ''}`}>
      {g.kind === 'habit' && (
        <button
          className="tick" aria-pressed={doneToday} disabled={g.source !== 'tap'}
          aria-label={`${g.title}, ${doneToday ? 'done today' : 'mark done today'}`} onClick={() => void tickHabit(g, today)}
        ><i>{doneToday && <Check size={20} strokeWidth={3} aria-hidden />}</i></button>
      )}
      {nextStep >= 0 && (
        <button className="tick" aria-pressed={false} aria-label={`Mark done: ${g.steps[nextStep].text}`} onClick={() => void tickStep(g, nextStep)}><i /></button>
      )}
      <button className="goal-main" onClick={() => onOpen(g)}>
        <span className="goal-title">{nextStep >= 0 ? g.steps[nextStep].text : g.title}</span>
        {nextStep >= 0 && <span className="goal-sub">{g.title}</span>}
        {days ? (
          <span className="goal-week">
            {Array.from({ length: 7 }, (_, i) => addDaysIso(today, i - 6)).map((d) => <i key={d} className={days.has(d) ? 'on' : ''} />)}
            <span>{text}</span>
          </span>
        ) : (
          <span className="goal-bar"><span className="track"><i style={{ width: `${ratio * 100}%` }} /></span><span>{reached ? 'Reached' : text}</span></span>
        )}
      </button>
      {g.kind === 'count' && g.source === 'tap' && !reached && (
        <button className="plus" aria-label={`Add one to ${g.title}, now ${countNow(g, s)}`} onClick={() => void bumpGoal(g, 1)}><Plus size={22} aria-hidden /></button>
      )}
    </li>
  );
}
