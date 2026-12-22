import { useState } from 'react';
import { Sheet } from './Sheet';
import { toLocalDate } from '../lib/clean';
import { clockText } from '../lib/time';
import { addVisit, useStore } from '../lib/store';

/** Adds a meeting to the log, today or earlier. */
export function VisitSheet({ today, onClose }: { today: string; onClose: () => void }) {
  const { meetings } = useStore();
  const [date, setDate] = useState(today);
  const [other, setOther] = useState('');
  const ok = /^\d{4}-\d\d-\d\d$/.test(date) && date <= today;
  const list = ok ? meetings.filter((m) => m.day === toLocalDate(date).getDay()) : [];
  const add = (meeting: string, name: string) => { void addVisit({ date, meeting, name }); onClose(); };
  return (
    <Sheet title="Log a meeting" onClose={onClose}>
      <label className="field"><span>Which day?</span><input type="date" value={date} max={today} onChange={(e) => setDate(e.target.value)} /></label>
      <div className="field"><span>Somewhere else, or online</span>
        <div className="inline">
          <input value={other} placeholder="Meeting name" aria-label="Meeting name" maxLength={80} onChange={(e) => setOther(e.target.value)} />
          <button className="btn primary" disabled={!ok || !other.trim()} onClick={() => add('', other.trim())}>Add</button>
        </div>
      </div>
      {list.length > 0 && <h3>Area meetings that day</h3>}
      <ul className="picks">
        {list.map((m) => <li key={m.id}><button onClick={() => add(m.id, m.name)}><b>{m.name}</b><span>{clockText(m.start)}, {m.town}</span></button></li>)}
      </ul>
    </Sheet>
  );
}
