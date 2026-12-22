import { useEffect, useMemo, useState } from 'react';
import { ChevronRight, Phone } from 'lucide-react';
import { CleanSheet } from '../components/CleanSheet';
import { MeetingRow } from '../components/MeetingRow';
import { River } from '../components/River';
import type { ReadPage, Tab } from '../App';
import { breakdownText, daysBetween, progress, todayIso } from '../lib/clean';
import { HELPLINE } from '../lib/config';
import { meditationFor } from '../lib/meditations';
import { nextStart } from '../lib/time';
import { loadReading, useStore } from '../lib/store';

export function Today({ now, onOpen, go }: { now: Date; onOpen: (id: string) => void; go: (t: Tab, p?: ReadPage) => void }) {
  const s = useStore();
  const [editing, setEditing] = useState(false);
  const today = todayIso(now);
  useEffect(() => {
    void loadReading('jft');
    void loadReading('spad');
  }, [today]);

  const upNext = useMemo(
    () => s.meetings
      .filter((m) => !m.formats.includes('ASM'))
      .map((m) => ({ m, at: nextStart(m, now).getTime() }))
      .sort((a, b) => a.at - b.at || a.m.name.localeCompare(b.m.name)),
    [s.meetings, now],
  );
  const mine = upNext.find((x) => s.saved[x.m.id])?.m;
  const soon = upNext.filter((x) => x.m !== mine).slice(0, 4);

  const days = s.clean ? daysBetween(s.clean, today) : 0;
  const p = s.clean ? progress(s.clean, today) : null;
  const milestoneToday = p && p.last.date === today && days > 0;

  const title = (key: 'jft' | 'spad') => {
    const slot = s.readings[key];
    if (slot.reading && slot.day === today) return slot.reading.title;
    return slot.status === 'error' ? 'Connect to the internet to load' : 'Loading';
  };
  const readings: { page: ReadPage; name: string; title: string }[] = [
    { page: 'spad', name: 'Spiritual principle', title: title('spad') },
    { page: 'jft', name: 'Just for Today', title: title('jft') },
    { page: 'meditation', name: 'Daily meditation', title: meditationFor(now).title },
  ];

  return (
    <div className="today">
      <header className="hero">
        <p className="hero-date">{now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</p>
        {p ? (
          <button className="clean" onClick={() => setEditing(true)} aria-label={`${days} days clean. Open clean time.`}>
            <span className="clean-days"><b>{days.toLocaleString()}</b> {days === 1 ? 'day' : 'days'} clean</span>
            {days >= 30 && <span className="clean-long">{breakdownText(s.clean, today)}</span>}
            <River ratio={p.ratio} color={p.next.color} />
            <span className="clean-next">
              {milestoneToday ? `${p.last.label} today. Congratulations.` : `${p.left} ${p.left === 1 ? 'day' : 'days'} to ${p.next.label}`}
            </span>
          </button>
        ) : (
          <button className="clean" onClick={() => setEditing(true)}>
            <span className="clean-set">Track your clean time</span>
            <River ratio={0} color="#F28C28" />
            <span className="clean-next">Set your clean date</span>
          </button>
        )}
      </header>

      {mine && (
        <section>
          <h2>Your next meeting</h2>
          <ul className="rows"><MeetingRow m={mine} now={now} onOpen={onOpen} countdown /></ul>
        </section>
      )}
      <section>
        <div className="head-line">
          <h2>{mine ? 'Also coming up' : 'Coming up'}</h2>
          <button className="link" onClick={() => go('meetings')}>All meetings</button>
        </div>
        {soon.length ? (
          <ul className="rows">{soon.map(({ m }) => <MeetingRow key={m.id} m={m} now={now} onOpen={onOpen} countdown />)}</ul>
        ) : (
          <p className="empty">{s.loading ? 'Loading the meeting list.' : 'No meeting list yet. Connect to the internet, then open Settings and refresh.'}</p>
        )}
      </section>
      <section>
        <h2>For today</h2>
        <ul className="reads">
          {readings.map((r) => (
            <li key={r.page}>
              <button onClick={() => go('read', r.page)}>
                <span><small>{r.name}</small><b>{r.title}</b></span>
                <ChevronRight size={20} aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      </section>
      <a className="helpline" href={`tel:${HELPLINE.replace(/\D/g, '')}`}>
        <Phone size={20} aria-hidden />
        <span><b>Call the NA helpline</b>{HELPLINE}, any time of day</span>
      </a>
      {editing && <CleanSheet onClose={() => setEditing(false)} />}
    </div>
  );
}
