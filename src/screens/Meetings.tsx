import { Suspense, lazy, useMemo, useState } from 'react';
import { List, Map as MapIcon, Search, SlidersHorizontal, X } from 'lucide-react';
import { MeetingRow } from '../components/MeetingRow';
import { Sheet } from '../components/Sheet';
import { isNew } from '../lib/bmlt';
import { locate, type Spot } from '../lib/hooks';
import { KINDS, rowTags } from '../lib/tags';
import { DAYS, DAYS_SHORT, isOver, miles } from '../lib/time';
import { refresh, toast, useStore } from '../lib/store';
import type { Meeting } from '../lib/types';
import { useUi } from '../lib/ui';

// The map library is large, so it only loads when the map is opened.
const MapScreen = lazy(() => import('./MapScreen').then((m) => ({ default: m.MapScreen })));

type View = 'all' | 'saved' | 'new';
type Day = number | 'all';
interface Filters { towns: string[]; kinds: string[]; near: boolean }
// Kept while the app is open so switching tabs doesn't lose your place.
let memory: { filters: Filters; day: Day | null; view: View; map: boolean } = { filters: { towns: [], kinds: [], near: false }, day: null, view: 'all', map: false };

interface Props {
  now: Date;
  dark: boolean;
  spot: Spot | null;
  setSpot: (s: Spot | null) => void;
}

export function Meetings({ now, dark, spot, setSpot }: Props) {
  const s = useStore();
  const { openMeeting: onOpen } = useUi();
  const [onMap, setOnMapState] = useState(memory.map);
  const [query, setQuery] = useState('');
  const [view, setViewState] = useState<View>(memory.view);
  const [picked, setPicked] = useState<Day | null>(memory.day);
  const [filters, setFiltersState] = useState(memory.filters);
  const [filtering, setFiltering] = useState(false);
  const day: Day = picked ?? now.getDay();
  const setOnMap = (map: boolean) => setOnMapState((memory = { ...memory, map }).map);
  const setView = (v: View) => setViewState((memory = { ...memory, view: v }).view);
  const setDay = (d: Day) => setPicked((memory = { ...memory, day: d }).day);
  const setFilters = (f: Filters) => setFiltersState((memory = { ...memory, filters: f }).filters);

  const distance = (m: Meeting) =>
    spot && m.lat !== null && m.lng !== null ? miles(spot.lat, spot.lng, m.lat, m.lng) : undefined;

  const matches = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    const kinds = KINDS.filter((k) => filters.kinds.includes(k.id));
    return s.meetings.filter((m) => {
      if (filters.towns.length && !filters.towns.includes(m.town)) return false;
      if (!kinds.every((k) => k.test(m))) return false;
      if (!words.length) return true;
      const hay = [m.name, m.venue, m.street, m.town, m.zip, DAYS[m.day], ...rowTags(m)].join(' ').toLowerCase();
      return words.every((w) => hay.includes(w));
    });
  }, [s.meetings, query, filters]);

  const inView = matches.filter((m) =>
    view === 'saved' ? s.saved[m.id] : view === 'new' ? isNew(s.known, m.id, now.getTime()) : true);
  const newCount = s.meetings.filter((m) => isNew(s.known, m.id, now.getTime())).length;
  const goneSaved = Object.keys(s.saved).filter((id) => !s.meetings.some((m) => m.id === id));
  const wholeWeek = day === 'all' || view !== 'all' || query.trim() !== '';
  const count = (d: number) => matches.filter((m) => m.day === d).length;
  const active = filters.towns.length + filters.kinds.length + (filters.near ? 1 : 0);

  const order = (list: Meeting[]) =>
    filters.near && spot ? [...list].sort((a, b) => (distance(a) ?? 999) - (distance(b) ?? 999)) : list;
  const rows = (list: Meeting[]) => (
    <ul className="rows">{order(list).map((m) => <MeetingRow key={m.id} m={m} now={now} onOpen={onOpen} distance={distance(m)} />)}</ul>
  );

  let list;
  if (wholeWeek) {
    const week = DAYS.map((_, i) => (now.getDay() + i) % 7).filter((d) => inView.some((m) => m.day === d));
    list = week.map((d) => (
      <section key={d}><h2>{d === now.getDay() ? 'Today' : DAYS[d]}</h2>{rows(inView.filter((m) => m.day === d))}</section>
    ));
  } else {
    const all = inView.filter((m) => m.day === day);
    const over = all.filter((m) => isOver(m, now));
    const ahead = all.filter((m) => !isOver(m, now));
    list = (
      <>
        {ahead.length > 0 && rows(ahead)}
        {over.length > 0 && <section><h2>Earlier today</h2>{rows(over)}</section>}
      </>
    );
  }
  const nothing = wholeWeek ? inView.length === 0 : !inView.some((m) => m.day === day);

  const emptyText = () => {
    if (!s.meetings.length) return s.loading ? 'Loading the meeting list.' : 'The meeting list has not loaded yet.';
    if (view === 'saved' && !Object.keys(s.saved).length) return 'Tap the star on a meeting to keep it here.';
    if (view === 'new' && !newCount) return 'Meetings added to the area list show up here for 30 days.';
    if (active || query) return 'No meetings match. Try fewer filters or another word.';
    return day === 'all' ? 'No meetings match.' : `No meetings on ${DAYS[day]}.`;
  };

  return (
    <div className={`meetings${onMap ? ' mapped' : ''}`}>
      <header className="bar">
        <div className="search-line">
          <label className="search">
            <Search size={18} aria-hidden />
            <input
              type="search" placeholder="Search name, town or church" value={query} enterKeyHint="search" aria-label="Search meetings"
              onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
            />
            {query && <button aria-label="Clear search" onClick={() => setQuery('')}><X size={18} aria-hidden /></button>}
          </label>
          <button className={`btn filter${active ? ' on' : ''}`} onClick={() => setFiltering(true)} aria-label={active ? `Filters, ${active} on` : 'Filters'}>
            <SlidersHorizontal size={18} aria-hidden />{active || ''}
          </button>
        </div>
        <div className="views" role="group" aria-label="Show">
          <button aria-pressed={view === 'all'} onClick={() => setView('all')}>All</button>
          <button aria-pressed={view === 'saved'} onClick={() => setView('saved')}>Saved <i>{Object.keys(s.saved).length}</i></button>
          <button aria-pressed={view === 'new'} onClick={() => setView('new')}>New <i>{newCount}</i></button>
          <button className="btn swap" onClick={() => setOnMap(!onMap)}>{onMap ? <List size={18} aria-hidden /> : <MapIcon size={18} aria-hidden />}{onMap ? 'List' : 'Map'}</button>
        </div>
        {view === 'all' && !query.trim() && (
          <div className="days eight" role="group" aria-label="Day">
            <button aria-pressed={day === 'all'} aria-label={`Whole week, ${matches.length} meetings`} onClick={() => setDay('all')}><span>All</span><b>{matches.length}</b></button>
            {DAYS_SHORT.map((d, i) => (
              <button key={d} aria-pressed={i === day} aria-label={`${DAYS[i]}, ${count(i)} meetings`} className={i === now.getDay() ? 'is-today' : ''} onClick={() => setDay(i)}>
                <span>{d}</span><b>{count(i)}</b>
              </button>
            ))}
          </div>
        )}
      </header>
      {onMap ? (
        <Suspense fallback={<p className="empty">Loading the map.</p>}>
          <MapScreen meetings={wholeWeek ? inView : inView.filter((m) => m.day === day)} now={now} dark={dark} spot={spot} setSpot={setSpot} />
        </Suspense>
      ) : (
      <>
      {list}
      {nothing && (
        <div className="empty">
          <p>{emptyText()}</p>
          {(active > 0 || query) && <button className="btn" onClick={() => { setQuery(''); setFilters({ towns: [], kinds: [], near: false }); }}>Clear search and filters</button>}
          {!s.meetings.length && !s.loading && <button className="btn primary" onClick={() => void refresh()}>Try again</button>}
        </div>
      )}
      {view === 'saved' && goneSaved.length > 0 && s.updated > 0 && (
        <p className="empty">
          {goneSaved.map((id) => s.known[id]?.sig.split('|').slice(2).join('|') || 'A saved meeting').join(', ')} {goneSaved.length === 1 ? 'is' : 'are'} no longer on the area list.
        </p>
      )}
      {s.meetings.length > 0 && (
        <p className="foot-note">
          {s.failed ? 'Could not reach the area list just now. ' : ''}
          {s.updated ? `List updated ${new Date(s.updated).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}.` : 'Showing the list that came with the app.'}
        </p>
      )}
      </>
      )}
      {filtering && (
        <FilterSheet
          meetings={s.meetings} filters={filters} setFilters={setFilters} shown={wholeWeek ? inView.length : matches.length}
          onNear={async (near) => {
            if (!near) return setFilters({ ...filters, near });
            const at = spot ?? (await locate());
            if (typeof at === 'string') return toast(at);
            setSpot(at);
            setFilters({ ...filters, near: true });
          }}
          onClose={() => setFiltering(false)}
        />
      )}
    </div>
  );
}

function FilterSheet({ meetings, filters, setFilters, shown, onNear, onClose }: {
  meetings: Meeting[]; filters: Filters; setFilters: (f: Filters) => void; shown: number;
  onNear: (near: boolean) => Promise<void>; onClose: () => void;
}) {
  const [finding, setFinding] = useState(false);
  const near = async () => { setFinding(true); await onNear(true); setFinding(false); };
  const towns = [...new Set(meetings.map((m) => m.town).filter(Boolean))].sort();
  const kinds = KINDS.filter((k) => meetings.some(k.test));
  const flip = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  return (
    <Sheet
      title="Filters" onClose={onClose}
      footer={
        <>
          <button className="btn" onClick={() => setFilters({ towns: [], kinds: [], near: false })}>Clear</button>
          <button className="btn primary" onClick={onClose}>Show {shown} {shown === 1 ? 'meeting' : 'meetings'}</button>
        </>
      }
    >
      <h3>Order</h3>
      <div className="chips">
        <button aria-pressed={!filters.near} onClick={() => void onNear(false)}>By time</button>
        <button aria-pressed={filters.near} disabled={finding} onClick={() => void near()}>{finding ? 'Finding you' : 'Closest first'}</button>
      </div>
      <h3>Kind of meeting</h3>
      <div className="chips">
        {kinds.map((k) => <button key={k.id} aria-pressed={filters.kinds.includes(k.id)} onClick={() => setFilters({ ...filters, kinds: flip(filters.kinds, k.id) })}>{k.label}</button>)}
      </div>
      <h3>Town</h3>
      <div className="chips">
        {towns.map((t) => <button key={t} aria-pressed={filters.towns.includes(t)} onClick={() => setFilters({ ...filters, towns: flip(filters.towns, t) })}>{t}</button>)}
      </div>
    </Sheet>
  );
}
