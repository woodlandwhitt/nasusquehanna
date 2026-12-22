import { useEffect, useState } from 'react';
import { Lock, Pin, Plus, Search, X } from 'lucide-react';
import { DayGrid } from '../components/DayGrid';
import { GoalRow } from '../components/GoalRow';
import { GoalSheet } from '../components/GoalSheet';
import { VisitSheet } from '../components/VisitSheet';
import { toLocalDate, todayIso } from '../lib/clean';
import { NOTE_KINDS, addDaysIso, blankNote, findNotes, notePreview, noteTitle, type Goal, type NoteKind } from '../lib/journal';
import { hideFromRecents, unlockWithPhone } from '../lib/phone';
import { removeVisit, setUnlocked, useStore } from '../lib/store';
import { useUi } from '../lib/ui';

type Page = 'notes' | 'goals' | 'meetings';
let lastPage: Page = 'notes';

export function Journal({ now }: { now: Date }) {
  const { settings, unlocked } = useStore();
  const [page, setPageState] = useState<Page>(lastPage);
  const setPage = (p: Page) => setPageState((lastPage = p));
  const locked = settings.lock && !unlocked;
  const ask = async () => { if (await unlockWithPhone('Open your journal')) setUnlocked(true); };
  useEffect(() => { if (locked) void ask(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!settings.lock) return;
    hideFromRecents(true);
    return () => hideFromRecents(false);
  }, [settings.lock]);

  if (locked) {
    return (
      <div className="locked">
        <Lock size={40} strokeWidth={1.6} aria-hidden />
        <h1>Your journal is locked</h1>
        <button className="btn primary" onClick={() => void ask()}>Unlock</button>
      </div>
    );
  }
  return (
    <div className="journal">
      <header className="bar">
        <div className="views even" role="group" aria-label="Journal">
          {([['notes', 'Notes'], ['goals', 'Goals'], ['meetings', 'My meetings']] as const).map(([id, label]) => (
            <button key={id} aria-pressed={page === id} onClick={() => setPage(id)}>{label}</button>
          ))}
        </div>
      </header>
      {page === 'notes' ? <Notes now={now} /> : page === 'goals' ? <Goals today={todayIso(now)} /> : <Log today={todayIso(now)} />}
    </div>
  );
}

const dayLabel = (ms: number, now: Date) => {
  const d = todayIso(new Date(ms));
  const today = todayIso(now);
  if (d === today) return 'Today';
  if (d === addDaysIso(today, -1)) return 'Yesterday';
  const date = new Date(ms);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', ...(date.getFullYear() === now.getFullYear() ? {} : { year: 'numeric' }) });
};

function Notes({ now }: { now: Date }) {
  const { notes } = useStore();
  const ui = useUi();
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState<NoteKind | 'all'>('all');
  const shown = findNotes(notes, query, kind);
  const used = NOTE_KINDS.filter((k) => notes.some((n) => n.kind === k.id));
  const write = () => ui.openNote(blankNote({ kind: kind === 'all' ? 'note' : kind }));
  return (
    <>
      {notes.length > 0 && (
        <div className="tools">
          <label className="search">
            <Search size={18} aria-hidden />
            <input type="search" placeholder="Search notes" aria-label="Search notes" value={query} onChange={(e) => setQuery(e.target.value)} />
            {query && <button aria-label="Clear search" onClick={() => setQuery('')}><X size={18} aria-hidden /></button>}
          </label>
          {used.length > 1 && (
            <div className="chips tight">
              <button aria-pressed={kind === 'all'} onClick={() => setKind('all')}>All</button>
              {used.map((k) => <button key={k.id} aria-pressed={kind === k.id} onClick={() => setKind(k.id)}>{k.label}</button>)}
            </div>
          )}
        </div>
      )}
      <ul className="notes">
        {shown.map((n) => (
          <li key={n.id}>
            <button onClick={() => ui.openNote(n)}>
              <span className="note-title">{n.pinned && <Pin size={15} aria-label="Pinned" />}{noteTitle(n)}</span>
              {notePreview(n) && <span className="note-text">{notePreview(n)}</span>}
              <span className="note-meta"><span>{dayLabel(n.created, now)}</span><span>{NOTE_KINDS.find((k) => k.id === n.kind)?.label}</span></span>
            </button>
          </li>
        ))}
      </ul>
      {notes.length === 0 && (
        <div className="empty first">
          <h2>A place to write it down</h2>
          <p>Step work, gratitude lists, something you heard in a meeting. Notes stay on this phone and nobody else sees them.</p>
        </div>
      )}
      {notes.length > 0 && shown.length === 0 && <p className="empty">No notes match.</p>}
      <div className="add-bar"><button className="btn primary wide" onClick={write}><Plus size={20} aria-hidden />New note</button></div>
    </>
  );
}

function Goals({ today }: { today: string }) {
  const { goals } = useStore();
  const [open, setOpen] = useState<Goal | null | 'new'>(null);
  const active = goals.filter((g) => !g.finished);
  const finished = goals.filter((g) => g.finished);
  return (
    <>
      {active.length > 0 && <ul className="goals">{active.map((g) => <GoalRow key={g.id} goal={g} today={today} onOpen={setOpen} />)}</ul>}
      {goals.length === 0 && (
        <div className="empty first">
          <h2>Pick one thing to work on</h2>
          <p>Something to do every day, a number to reach, or a short checklist. Goals can count your meeting check-ins and meditations for you.</p>
        </div>
      )}
      {finished.length > 0 && (
        <section className="banded">
          <h2>Finished</h2>
          <ul className="picks pad">
            {finished.map((g) => <li key={g.id}><button onClick={() => setOpen(g)}><b>{g.title}</b><span>{toLocalDate(g.finished).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</span></button></li>)}
          </ul>
        </section>
      )}
      <div className="add-bar"><button className="btn primary wide" onClick={() => setOpen('new')}><Plus size={20} aria-hidden />New goal</button></div>
      {open && <GoalSheet goal={open === 'new' ? null : open} today={today} onClose={() => setOpen(null)} />}
    </>
  );
}

function Log({ today }: { today: string }) {
  const { visits } = useStore();
  const [adding, setAdding] = useState(false);
  const week = visits.filter((v) => v.date > addDaysIso(today, -7)).length;
  const month = visits.filter((v) => v.date > addDaysIso(today, -30)).length;
  return (
    <>
      <div className="log-top">
        <p className="stats"><span><b>{week}</b>last 7 days</span><span><b>{month}</b>last 30 days</span><span><b>{visits.length}</b>in all</span></p>
        <DayGrid days={new Set(visits.map((v) => v.date))} today={today} label="Meetings in the last five weeks" />
      </div>
      {visits.length === 0 && <p className="empty">Open a meeting and tap Check in when you get there, or log one here.</p>}
      <ul className="visits">
        {visits.slice(0, 200).map((v) => (
          <li key={v.id}>
            <span><b>{v.name}</b><span>{toLocalDate(v.date).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}</span></span>
            <button className="icon-btn" aria-label={`Remove ${v.name}, ${v.date}`} onClick={() => removeVisit(v)}><X size={18} aria-hidden /></button>
          </li>
        ))}
      </ul>
      <div className="add-bar"><button className="btn primary wide" onClick={() => setAdding(true)}><Plus size={20} aria-hidden />Log a meeting</button></div>
      {adding && <VisitSheet today={today} onClose={() => setAdding(false)} />}
    </>
  );
}
