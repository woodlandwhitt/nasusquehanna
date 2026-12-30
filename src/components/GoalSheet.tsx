import { useState } from 'react';
import { Check, Minus, Plus, X } from 'lucide-react';
import { Sheet } from './Sheet';
import { DayGrid } from './DayGrid';
import { toLocalDate } from '../lib/clean';
import { GOAL_IDEAS, addDaysIso, blankGoal, goalStatus, habitDays, streak, type Goal, type GoalKind, type GoalSource } from '../lib/journal';
import { bumpGoal, deleteGoal, saveGoal, tickHabit, tickStep, toast, useStore } from '../lib/store';

const longDate = (iso: string) => toLocalDate(iso).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

/** `goal` null starts a new one. */
export function GoalSheet({ goal, today, onClose }: { goal: Goal | null; today: string; onClose: () => void }) {
  const { goals } = useStore();
  const [draft, setDraft] = useState<Goal | null>(null);
  const live = goal && (goals.find((g) => g.id === goal.id) ?? goal);
  if (draft) return <GoalForm start={draft} isNew={!live} today={today} onClose={() => (live ? setDraft(null) : onClose())} />;
  if (!live) return <Ideas onPick={setDraft} onClose={onClose} />;
  return <GoalView goal={live} today={today} onEdit={() => setDraft(live)} onClose={onClose} />;
}

function Ideas({ onPick, onClose }: { onPick: (g: Goal) => void; onClose: () => void }) {
  return (
    <Sheet title="New goal" onClose={onClose}>
      <button className="btn primary wide" onClick={() => onPick(blankGoal())}>Write my own</button>
      <h3>Or start from one of these</h3>
      <ul className="picks">
        {GOAL_IDEAS.map((x) => <li key={x.label}><button onClick={() => onPick(x.make())}><b>{x.label}</b><span>{x.hint}</span></button></li>)}
      </ul>
    </Sheet>
  );
}

function GoalView({ goal: g, today, onEdit, onClose }: { goal: Goal; today: string; onEdit: () => void; onClose: () => void }) {
  const s = useStore();
  const { text, ratio, reached } = goalStatus(g, s, today);
  const days = habitDays(g, s);
  const auto = g.source === 'meetings' ? 'Counts your meeting check-ins.' : g.source === 'meditation' ? 'Counts the meditations you finish.' : '';
  return (
    <Sheet title={g.title} onClose={onClose}>
      {g.why && <p className="why">{g.why}</p>}
      {g.kind === 'habit' ? (
        <>
          <p className="goal-big"><b>{streak(days, today)}</b> {streak(days, today) === 1 ? 'day' : 'days'} in a row</p>
          <DayGrid days={days} today={today} label="Last five weeks" onTap={g.source === 'tap' ? (d) => void tickHabit(g, d) : undefined} />
          <p className="set-hint">{auto || 'Tap a day to change it.'}</p>
        </>
      ) : (
        <>
          <p className="goal-big">{reached ? 'You reached it.' : text}</p>
          <div className="track big"><i style={{ width: `${ratio * 100}%` }} /></div>
          {g.kind === 'count' && g.source === 'tap' && (
            <div className="stepper">
              <button className="btn" aria-label="Take one off" onClick={() => void bumpGoal(g, -1)}><Minus size={20} aria-hidden /></button>
              <b>{g.count}</b>
              <button className="btn" aria-label="Add one" onClick={() => void bumpGoal(g, 1)}><Plus size={20} aria-hidden /></button>
            </div>
          )}
          {auto && <p className="set-hint">{auto} Started {longDate(g.created)}.</p>}
          {g.kind === 'list' && (
            <ul className="steps">
              {g.steps.map((x, i) => (
                <li key={i}>
                  <button className="check" aria-pressed={x.done} onClick={() => void tickStep(g, i)}>
                    <i>{x.done && <Check size={18} strokeWidth={3} aria-hidden />}</i><span>{x.text}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
      {g.due && <p className="set-hint">Finish by {longDate(g.due)}.</p>}
      <div className="actions">
        <button className={`btn${reached && !g.finished ? ' primary' : ''}`} onClick={() => { void saveGoal({ ...g, finished: g.finished ? '' : today }); onClose(); }}>
          {g.finished ? 'Start it again' : 'Mark finished'}
        </button>
        <button className="btn" onClick={onEdit}>Edit</button>
        <button className="btn" onClick={() => { void deleteGoal(g); onClose(); }}>Delete</button>
      </div>
    </Sheet>
  );
}

const KINDS: { id: GoalKind; label: string }[] = [
  { id: 'habit', label: 'Every day' },
  { id: 'count', label: 'Reach a number' },
  { id: 'list', label: 'Checklist' },
];
const SOURCES: { id: GoalSource; label: string }[] = [
  { id: 'tap', label: 'I mark it myself' },
  { id: 'meetings', label: 'Meeting check-ins' },
  { id: 'meditation', label: 'Meditations' },
];

export function GoalForm({ start, isNew, today, onClose }: { start: Goal; isNew: boolean; today: string; onClose: () => void }) {
  const [g, setG] = useState(start);
  const [step, setStep] = useState('');
  const edit = (patch: Partial<Goal>) => setG({ ...g, ...patch });
  const pending = step.trim() ? [...g.steps, { text: step.trim(), done: false }] : g.steps;
  const ready = g.title.trim() !== '' && (g.kind !== 'count' || g.target > 0) && (g.kind !== 'list' || pending.length > 0);
  const addStep = () => { if (step.trim()) { edit({ steps: pending }); setStep(''); } };
  const save = async () => {
    await saveGoal({ ...g, title: g.title.trim(), why: g.why.trim(), steps: pending });
    if (isNew) toast('Goal saved in Journal');
    onClose();
  };
  return (
    <Sheet
      title={isNew ? 'New goal' : 'Edit goal'} onClose={onClose}
      footer={<><button className="btn" onClick={onClose}>Cancel</button><button className="btn primary" disabled={!ready} onClick={() => void save()}>Save goal</button></>}
    >
      <label className="field"><span>What do you want to do?</span><input value={g.title} maxLength={80} onChange={(e) => edit({ title: e.target.value })} /></label>
      <h3>How will you track it?</h3>
      <div className="chips">
        {KINDS.map((k) => <button key={k.id} aria-pressed={g.kind === k.id} onClick={() => edit({ kind: k.id, source: k.id === 'list' ? 'tap' : g.source })}>{k.label}</button>)}
      </div>
      {g.kind !== 'list' && (
        <>
          <h3>What counts?</h3>
          <div className="chips">
            {SOURCES.map((x) => <button key={x.id} aria-pressed={g.source === x.id} onClick={() => edit({ source: x.id })}>{x.label}</button>)}
          </div>
        </>
      )}
      {g.kind === 'count' && (
        <label className="field"><span>Number to reach</span>
          <input type="number" inputMode="numeric" min={1} max={9999} value={g.target || ''} onChange={(e) => edit({ target: Math.min(9999, Math.max(0, Math.floor(Number(e.target.value)))) })} />
        </label>
      )}
      {g.kind === 'list' && (
        <>
          <h3>Steps</h3>
          <ul className="steps edit">
            {g.steps.map((x, i) => (
              <li key={i}>
                <textarea rows={2} aria-label={`Step ${i + 1}`} value={x.text} onChange={(e) => edit({ steps: g.steps.map((y, k) => (k === i ? { ...y, text: e.target.value } : y)) })} />
                <button className="icon-btn" aria-label={`Remove ${x.text}`} onClick={() => edit({ steps: g.steps.filter((_, k) => k !== i) })}><X size={18} aria-hidden /></button>
              </li>
            ))}
            <li>
              <input placeholder="Add a step" aria-label="Add a step" value={step} enterKeyHint="next" onChange={(e) => setStep(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addStep()} />
              <button className="icon-btn" aria-label="Add step" disabled={!step.trim()} onClick={addStep}><Plus size={20} aria-hidden /></button>
            </li>
          </ul>
        </>
      )}
      {g.kind === 'habit' ? (
        <label className="field"><span>Reminder (optional)</span>
          <input type="time" value={g.remind} onChange={(e) => edit({ remind: e.target.value })} />
        </label>
      ) : (
        <label className="field"><span>Finish by (optional)</span>
          <input type="date" value={g.due} min={isNew ? today : addDaysIso(g.created, 0)} onChange={(e) => edit({ due: e.target.value })} />
        </label>
      )}
      <label className="field"><span>Why it matters to you (optional)</span>
        <textarea rows={2} maxLength={300} value={g.why} onChange={(e) => edit({ why: e.target.value })} />
      </label>
    </Sheet>
  );
}
