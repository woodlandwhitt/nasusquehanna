import { useState } from 'react';
import { Sheet } from './Sheet';
import { KeyTagShape } from './River';
import { daysBetween, milestones, toLocalDate, todayIso } from '../lib/clean';
import { setClean, toast, useStore } from '../lib/store';

const long = (iso: string) => toLocalDate(iso).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

export function CleanSheet({ onClose }: { onClose: () => void }) {
  const { clean } = useStore();
  const today = todayIso();
  const [date, setDate] = useState(clean || today);
  const valid = /^\d{4}-\d\d-\d\d$/.test(date) && date <= today && date > '1940-01-01';
  const tags = clean ? milestones(clean, today) : [];
  const save = async () => {
    await setClean(date);
    toast('Clean date saved');
    onClose();
  };
  return (
    <Sheet title="Clean time" onClose={onClose}>
      <label className="field">
        <span>Clean date</span>
        <input type="date" value={date} max={today} onChange={(e) => setDate(e.target.value)} />
      </label>
      {!valid && <p className="field-error">Choose today or an earlier date.</p>}
      <div className="actions">
        <button className="btn primary" disabled={!valid || date === clean} onClick={() => void save()}>Save date</button>
        {clean && <button className="btn" onClick={() => { void setClean(''); onClose(); }}>Remove date</button>}
      </div>
      <p className="set-hint">Your clean date stays on this phone. It is never sent anywhere.</p>
      {tags.length > 0 && (
        <ul className="tag-list" aria-label="Key tags">
          {tags.map((t) => {
            const left = daysBetween(today, t.date);
            return (
              <li key={t.label} className={left > 0 ? 'ahead' : ''}>
                <svg viewBox="-2 -2 28 50" width="20" height="36" aria-hidden><KeyTagShape color={t.color} /></svg>
                <b>{t.label}</b>
                <span>{long(t.date)}</span>
                <span className="tag-left">{left > 0 ? `${left.toLocaleString()} ${left === 1 ? 'day' : 'days'} to go` : 'Earned'}</span>
              </li>
            );
          })}
        </ul>
      )}
    </Sheet>
  );
}
