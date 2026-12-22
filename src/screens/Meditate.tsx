import { useState } from 'react';
import { Bell, HeartHandshake, LifeBuoy, Moon, PersonStanding, Play, Waves, Wind } from 'lucide-react';
import { addDaysIso, streak } from '../lib/journal';
import { todayIso } from '../lib/clean';
import { meditationFor } from '../lib/meditations';
import { SESSIONS, SESSION_KINDS, TIMER, dailySession, type Session, type SessionKind } from '../lib/sessions';
import { useStore } from '../lib/store';
import { useUi } from '../lib/ui';

const ICONS: Record<SessionKind, typeof Wind> = { hard: LifeBuoy, breath: Wind, calm: Waves, body: PersonStanding, heart: HeartHandshake, sleep: Moon };
let lastKind: SessionKind | 'all' = 'all';

export function Meditate({ now }: { now: Date }) {
  const { sittings } = useStore();
  const ui = useUi();
  const [kind, setKindState] = useState(lastKind);
  const setKind = (k: SessionKind | 'all') => setKindState((lastKind = k));
  const today = todayIso(now);
  const daily = dailySession(meditationFor(now));
  const days = new Set(sittings.map((s) => s.date));
  const run = streak(days, today);
  const recent = sittings.filter((s) => s.date > addDaysIso(today, -7));
  const minutes = recent.reduce((n, s) => n + s.minutes, 0);
  const row = (s: Session, Icon = ICONS[s.kind]) => (
    <li key={s.id}>
      <button onClick={() => ui.play(s)}>
        <Icon size={24} strokeWidth={1.8} aria-hidden />
        <span><b>{s.title}</b><span>{s.blurb}</span></span>
        <span className="mins">{s.lengths[s.usual]} min</span>
      </button>
    </li>
  );
  return (
    <div className="meditate">
      <header className="hero daily">
        <p className="hero-date">Thought for today</p>
        <h1>{daily.title}</h1>
        <p className="hero-thought">{daily.blurb}</p>
        <button className="btn lamp" onClick={() => ui.play(daily)}><Play size={18} fill="currentColor" aria-hidden />Sit with this</button>
        {sittings.length > 0 && (
          <p className="hero-stat">{minutes} {minutes === 1 ? 'minute' : 'minutes'} in the last 7 days{run > 1 ? `, ${run} days in a row` : ''}</p>
        )}
      </header>
      <div className="chips scroll" role="group" aria-label="Kind of meditation">
        <button aria-pressed={kind === 'all'} onClick={() => setKind('all')}>All</button>
        {SESSION_KINDS.map((k) => <button key={k.id} aria-pressed={kind === k.id} onClick={() => setKind(k.id)}>{k.label}</button>)}
      </div>
      {SESSION_KINDS.filter((k) => kind === 'all' || kind === k.id).map((k) => (
        <section key={k.id}>
          <h2>{k.label} <span>{k.hint}</span></h2>
          <ul className="sessions">{SESSIONS.filter((s) => s.kind === k.id).map((s) => row(s))}</ul>
        </section>
      ))}
      {kind === 'all' && <section><h2>On your own</h2><ul className="sessions">{row(TIMER, Bell)}</ul></section>}
      <p className="foot-note">Written for this app. Not NA literature.</p>
    </div>
  );
}
