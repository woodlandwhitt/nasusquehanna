import { useEffect, useMemo, useState } from 'react';
import { ChevronRight, LifeBuoy, NotebookPen, Phone, Quote, Settings, Target } from 'lucide-react';
import { CleanSheet } from '../components/CleanSheet';
import { GoalRow } from '../components/GoalRow';
import { GoalSheet } from '../components/GoalSheet';
import { People } from '../components/HelpSheet';
import { MeetingRow } from '../components/MeetingRow';
import { River } from '../components/River';
import { breakdownText, daysBetween, progress, todayIso } from '../lib/clean';
import { dailyPair } from '../lib/daily';
import { HELPLINE } from '../lib/config';
import { blankNote, goalStatus, type Goal } from '../lib/journal';
import { meditationFor } from '../lib/meditations';
import { dailySession } from '../lib/sessions';
import { canCheckIn, nextStart } from '../lib/time';
import { addVisit, loadReading, useStore } from '../lib/store';
import { useUi } from '../lib/ui';

export function Today({ now }: { now: Date }) {
  const s = useStore();
  const { go, openMeeting: onOpen, play, help, openNote } = useUi();
  const [goal, setGoal] = useState<Goal | 'new' | null>(null);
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
  const soon = upNext.filter((x) => x.m !== mine).slice(0, 3);

  const days = s.clean ? daysBetween(s.clean, today) : 0;
  const p = s.clean ? progress(s.clean, today) : null;
  const milestoneToday = p && p.last.date === today && days > 0;

  const title = (key: 'jft' | 'spad') => {
    const slot = s.readings[key];
    if (slot.reading && slot.day === today) return slot.reading.title;
    return slot.status === 'error' ? 'Connect to the internet to load' : 'Loading';
  };
  const { word, philosophy } = dailyPair(today);
  const daily = dailySession(meditationFor(now));
  const readings = [
    { name: 'Spiritual principle', title: title('spad'), open: () => go('read', 'spad') },
    { name: 'Just for Today', title: title('jft'), open: () => go('read', 'jft') },
    { name: 'Daily meditation', title: daily.title, open: () => play(daily) },
  ];
  const goalsHidden = s.settings.lock && !s.unlocked;
  const goals = goalsHidden ? [] : s.goals.filter((g) => !g.finished && !goalStatus(g, s, today).reached).slice(0, 4);
  // Offer to check in to saved meetings first, then any that are on now.
  const here = upNext
    .map((x) => x.m)
    .filter((m) => canCheckIn(m, now) && s.saved[m.id] && !s.visits.some((v) => v.meeting === m.id && v.date === today))[0];

  return (
    <div className="today">
      <header className="hero">
        <div className="hero-top">
          <p className="hero-date">{now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</p>
          <button className="hero-btn" onClick={help}><LifeBuoy size={19} aria-hidden />Help now</button>
          <button className="icon-btn" aria-label="Settings" onClick={() => go('settings')}><Settings size={22} aria-hidden /></button>
        </div>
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

      {here && (
        <button className="here" onClick={() => void addVisit({ date: today, meeting: here.id, name: here.name })}>
          <span><b>Are you at {here.name}?</b>Add it to your meetings</span><span className="btn">Check in</span>
        </button>
      )}
      {mine && (
        <section>
          <h2>Your next meeting</h2>
          <ul className="rows"><MeetingRow m={mine} now={now} onOpen={onOpen} countdown /></ul>
        </section>
      )}
      {goals.length > 0 && (
        <section>
          <div className="head-line">
            <h2>Your goals</h2>
            <button className="link" onClick={() => go('journal')}>Journal</button>
          </div>
          <ul className="goals">{goals.map((g) => <GoalRow key={g.id} goal={g} today={today} onOpen={setGoal} />)}</ul>
        </section>
      )}
      <div className="quick">
        <button className="btn" onClick={() => openNote(blankNote())}><NotebookPen size={18} aria-hidden />Write a note</button>
        <button className="btn" onClick={() => setGoal('new')}><Target size={18} aria-hidden />New goal</button>
      </div>
      <button className="daily-preview" onClick={() => go('read', 'reflections')}>
        <span className="preview-heading">
          <span>
            <span className="kicker">Word of the day</span>
            <b>{word.title}</b>
          </span>
          <Bridge />
        </span>
        <span className="preview-meaning">{word.text}</span>
        <span className="preview-quotes">
          <Quote size={16} aria-hidden />
          <span>Quotes from <i>Living Clean</i> and {philosophy.title}</span>
          <ChevronRight size={18} aria-hidden />
        </span>
      </button>
      <section>
        <h2>Read and meditate</h2>
        <ul className="reads">
          {readings.map((r) => (
            <li key={r.name}>
              <button onClick={r.open}>
                <span><small>{r.name}</small><b>{r.title}</b></span>
                <ChevronRight size={20} aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      </section>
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
      <section className="reach">
        <h2>Reach out</h2>
        <People />
      </section>
      <a className="helpline" href={`tel:${HELPLINE.replace(/\D/g, '')}`}>
        <Phone size={20} aria-hidden />
        <span><b>Call the NA helpline</b>{HELPLINE}, any time of day</span>
      </a>
      {goal && <GoalSheet goal={goal === 'new' ? null : goal} today={today} onClose={() => setGoal(null)} />}
      {editing && <CleanSheet onClose={() => setEditing(false)} />}
    </div>
  );
}

/** The river crossing from the welcome screen, in miniature. */
function Bridge() {
  return (
    <svg className="preview-bridge" viewBox="0 0 122 68" aria-hidden>
      <circle cx="80" cy="24" r="18" fill="var(--lamp)" />
      <path d="M0 46Q21 25 51 40T122 27V49H0Z" fill="var(--water)" />
      <path d="M2 37H120M5 37L19 21H103L117 37H5M19 21L33 37L47 21L61 37L75 21L89 37L103 21M33 37V49M89 37V49"
        stroke="var(--action)" strokeWidth="2.6" strokeLinejoin="round" fill="none" />
      <path d="M7 51Q19 48 31 51T55 51T79 51T103 51T121 51M24 58Q36 55 48 58T72 58T96 58M44 64H64"
        stroke="var(--action)" strokeWidth="2" strokeLinecap="round" fill="none" />
    </svg>
  );
}
