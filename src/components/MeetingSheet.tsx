import { Navigation, Phone, Share2, Star, Video } from 'lucide-react';
import { Sheet } from './Sheet';
import { SwitchRow } from './Switch';
import { DAYS, clockText, untilText } from '../lib/time';
import { describe } from '../lib/tags';
import { address, directions, openUrl, shareMeeting } from '../lib/open';
import { setReminder, toggleSaved, useStore } from '../lib/store';
import type { Meeting } from '../lib/types';

export function MeetingSheet({ meeting: m, now, onClose }: { meeting: Meeting; now: Date; onClose: () => void }) {
  const { saved, settings, formats } = useStore();
  const mine = saved[m.id];
  const notes = [m.comments, m.info].filter(Boolean);
  return (
    <Sheet title={m.name} onClose={onClose}>
      <p className="when">
        <b>{m.weeks.length ? DAYS[m.day] : `${DAYS[m.day]}s`}, {clockText(m.start)} to {clockText(m.start + m.duration)}</b>
        <span>{untilText(m, now)}</span>
      </p>
      <p className="where">
        {m.venue && <b>{m.venue}</b>}
        {address(m)}
      </p>
      {notes.map((n) => <p className="note" key={n}>{n}</p>)}
      <div className="actions">
        {m.inPerson && <button className="btn primary" onClick={() => directions(m)}><Navigation size={18} aria-hidden />Directions</button>}
        {m.link && <button className={`btn${m.inPerson ? '' : ' primary'}`} onClick={() => openUrl(m.link)}><Video size={18} aria-hidden />Join online</button>}
        {m.phone && <a className="btn" href={`tel:${m.phone.replace(/[^\d+,#*]/g, '')}`}><Phone size={18} aria-hidden />Dial in</a>}
        <button className={`btn${mine ? ' on' : ''}`} aria-pressed={Boolean(mine)} onClick={() => void toggleSaved(m)}><Star size={18} aria-hidden />{mine ? 'Saved' : 'Save'}</button>
        <button className="btn" onClick={() => void shareMeeting(m)}><Share2 size={18} aria-hidden />Share</button>
      </div>
      <SwitchRow
        label="Remind me" hint={`${settings.lead} minutes before it starts`}
        on={Boolean(mine?.remind)} onChange={(v) => void setReminder(m, v)}
      />
      <dl className="formats">
        {describe(m, formats).map((f) => (
          <div key={f.key}><dt>{f.name}</dt><dd>{f.description}</dd></div>
        ))}
      </dl>
    </Sheet>
  );
}
