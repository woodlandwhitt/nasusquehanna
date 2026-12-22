import { useState } from 'react';
import { ChevronRight, MessageSquare, Phone, Plus } from 'lucide-react';
import { Sheet } from './Sheet';
import { MeetingRow } from './MeetingRow';
import { HELPLINE } from '../lib/config';
import { newId, type Person } from '../lib/journal';
import { SESSIONS } from '../lib/sessions';
import { nextStart } from '../lib/time';
import { useUi } from '../lib/ui';
import { deletePerson, savePerson, useStore } from '../lib/store';

const digits = (p: string) => p.replace(/[^\d+]/g, '');

export function People() {
  const { people } = useStore();
  const [editing, setEditing] = useState<Person | null>(null);
  return (
    <>
      <ul className="people">
        {people.map((p) => (
          <li key={p.id}>
            <button className="person" onClick={() => setEditing(p)}><b>{p.name}</b><span>{p.role || p.phone}</span></button>
            <a className="btn" href={`sms:${digits(p.phone)}`} aria-label={`Text ${p.name}`}><MessageSquare size={20} aria-hidden /></a>
            <a className="btn primary" href={`tel:${digits(p.phone)}`} aria-label={`Call ${p.name}`}><Phone size={20} aria-hidden /></a>
          </li>
        ))}
      </ul>
      <button className="btn wide" onClick={() => setEditing({ id: '', name: '', role: '', phone: '' })}><Plus size={18} aria-hidden />Add someone to call</button>
      {editing && <PersonSheet person={editing} onClose={() => setEditing(null)} />}
    </>
  );
}

function PersonSheet({ person, onClose }: { person: Person; onClose: () => void }) {
  const [p, setP] = useState(person);
  const ok = p.name.trim() !== '' && digits(p.phone).length >= 7;
  return (
    <Sheet
      title={person.id ? 'Edit' : 'Someone to call'} onClose={onClose}
      footer={
        <>
          <button className="btn" onClick={() => { if (person.id) deletePerson(person); onClose(); }}>{person.id ? 'Remove' : 'Cancel'}</button>
          <button className="btn primary" disabled={!ok} onClick={() => { void savePerson({ ...p, id: p.id || newId(), name: p.name.trim() }); onClose(); }}>Save</button>
        </>
      }
    >
      <label className="field"><span>Name</span><input value={p.name} autoComplete="off" maxLength={40} onChange={(e) => setP({ ...p, name: e.target.value })} /></label>
      <label className="field"><span>Phone number</span><input type="tel" value={p.phone} autoComplete="off" maxLength={24} onChange={(e) => setP({ ...p, phone: e.target.value })} /></label>
      <h3>Who are they to you?</h3>
      <div className="chips">
        {['Sponsor', 'Home group', 'Friend', 'Family', 'Counselor'].map((r) => <button key={r} aria-pressed={p.role === r} onClick={() => setP({ ...p, role: p.role === r ? '' : r })}>{r}</button>)}
      </div>
      <p className="set-hint gap">Names and numbers stay on this phone.</p>
    </Sheet>
  );
}

/** Opened when someone is struggling, so the fastest help comes first. */
export function HelpSheet({ now, onClose }: { now: Date; onClose: () => void }) {
  const s = useStore();
  const ui = useUi();
  const next = s.meetings
    .filter((m) => !m.formats.includes('ASM'))
    .map((m) => ({ m, at: nextStart(m, now).getTime() }))
    .sort((a, b) => a.at - b.at)
    .slice(0, 3);
  return (
    <Sheet title="Having a hard moment?" onClose={onClose}>
      <p className="where">You do not have to get through it alone. Pick any one of these.</p>
      <a className="helpline flush" href={`tel:${digits(HELPLINE)}`}>
        <Phone size={20} aria-hidden />
        <span><b>Call the NA helpline</b>{HELPLINE}, any time of day</span>
      </a>
      <h3>Call someone</h3>
      <People />
      <h3>Get through the next few minutes</h3>
      <ul className="picks">
        {SESSIONS.filter((x) => x.kind === 'hard').map((x) => (
          <li key={x.id}><button onClick={() => { onClose(); ui.play(x); }}><b>{x.title}</b><span>{x.blurb}</span><ChevronRight size={20} aria-hidden /></button></li>
        ))}
      </ul>
      {next.length > 0 && <h3>Be around people</h3>}
      <ul className="rows flush">{next.map(({ m }) => <MeetingRow key={m.id} m={m} now={now} countdown onOpen={(id) => { onClose(); ui.openMeeting(id); }} />)}</ul>
      <h3>If you are in danger</h3>
      <p className="where">If you are thinking about suicide, call or text 988, day or night. For an overdose or an emergency, call 911.</p>
      <div className="actions">
        <a className="btn" href="tel:988"><Phone size={18} aria-hidden />Call 988</a>
        <a className="btn" href="tel:911"><Phone size={18} aria-hidden />Call 911</a>
      </div>
    </Sheet>
  );
}
