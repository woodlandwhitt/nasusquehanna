import { Star } from 'lucide-react';
import { DAYS_SHORT, clock, isLive, isOver, untilText } from '../lib/time';
import { isNew } from '../lib/bmlt';
import { rowTags } from '../lib/tags';
import { toggleSaved, useStore } from '../lib/store';
import type { Meeting } from '../lib/types';

interface Props {
  m: Meeting;
  now: Date;
  onOpen: (id: string) => void;
  /** Show the weekday, for lists that mix days */
  showDay?: boolean;
  /** Show "In 20 min" in place of the format line */
  countdown?: boolean;
  distance?: number;
}

export function MeetingRow({ m, now, onOpen, showDay, countdown, distance }: Props) {
  const { saved, known } = useStore();
  const t = clock(m.start);
  const live = isLive(m, now);
  const isSaved = Boolean(saved[m.id]);
  const where = [m.venue || m.street, m.town].filter(Boolean).join(', ');
  const until = live ? 'Happening now' : countdown ? untilText(m, now) : '';
  const tags = countdown ? [] : rowTags(m);
  return (
    <li className={`row${live ? ' live' : ''}${!showDay && !countdown && isOver(m, now) ? ' over' : ''}`}>
      <button className="row-main" onClick={() => onOpen(m.id)}>
        <span className="row-time">
          {showDay && <span className="row-day">{DAYS_SHORT[m.day]}</span>}
          <b>{t.time}</b>
          <span>{t.half}</span>
        </span>
        <span className="row-text">
          <span className="row-name">{m.name}{isNew(known, m.id, now.getTime()) && <em className="flag">New</em>}</span>
          <span className="row-where">{where}{distance !== undefined && <span className="row-dist">{distance < 0.1 ? 'Under 0.1' : distance.toFixed(distance < 10 ? 1 : 0)} mi</span>}</span>
          {until && <span className="row-until">{until}</span>}
          {tags.length > 0 && <span className="row-tags">{tags.map((x) => <span key={x}>{x}</span>)}</span>}
          {m.weeks.length > 0 && <span className="row-note">{m.comments || 'Not every week'}</span>}
        </span>
      </button>
      <button className="star" aria-pressed={isSaved} aria-label={isSaved ? `Remove ${m.name} from saved` : `Save ${m.name}`} onClick={() => void toggleSaved(m)}>
        <Star size={22} strokeWidth={1.8} aria-hidden />
      </button>
    </li>
  );
}
