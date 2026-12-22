import { useState } from 'react';
import { SwitchRow } from './Switch';
import { useBack } from '../lib/hooks';
import { todayIso } from '../lib/clean';
import { finishWelcome, setClean, updateSettings } from '../lib/store';

export function Welcome() {
  const today = todayIso();
  const [date, setDate] = useState('');
  const [alerts, setAlerts] = useState(true);
  useBack(() => void finishWelcome());
  const done = async () => {
    if (date && date <= today) await setClean(date);
    await finishWelcome();
    if (alerts) await updateSettings({ newMeetings: true, daily: true, milestones: true });
  };
  return (
    <div className="welcome" role="dialog" aria-modal="true" aria-labelledby="welcome-title">
      <div className="welcome-art" aria-hidden>
        <svg viewBox="0 0 360 200" preserveAspectRatio="xMidYMax slice">
          <circle cx="250" cy="42" r="30" className="w-lamp" />
          <path d="M-10 118 H370 M-10 118 L30 70 L70 118 L110 70 L150 118 L190 70 L230 118 L270 70 L310 118 L350 70 L390 118 M30 70 H350" className="w-bridge" />
          <path d="M70 118 V200 M230 118 V200" className="w-pier" />
          <path d="M-10 160 C 40 148, 80 172, 130 160 S 220 148, 270 160 S 340 170, 380 158 V210 H-10 Z" className="w-water" />
        </svg>
      </div>
      <div className="welcome-body">
        <h1 id="welcome-title">NA meetings around the Susquehanna</h1>
        <p>Harford and Cecil counties, plus a few just over the Pennsylvania line.</p>
        <label className="field">
          <span>Clean date (optional)</span>
          <input type="date" value={date} max={today} onChange={(e) => setDate(e.target.value)} />
        </label>
        <SwitchRow label="Turn on alerts" hint="New meetings, a daily reading, and your clean time. Change these any time in Settings." on={alerts} onChange={setAlerts} />
        <button className="btn primary wide" onClick={() => void done()}>Find a meeting</button>
      </div>
    </div>
  );
}
