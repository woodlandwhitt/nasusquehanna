import { useEffect } from 'react';
import { AArrowDown, AArrowUp, NotebookPen } from 'lucide-react';
import type { ReadPage } from '../App';
import { todayIso } from '../lib/clean';
import { JFT_URL, SPAD_URL } from '../lib/config';
import { blankNote } from '../lib/journal';
import { useUi } from '../lib/ui';
import { openUrl } from '../lib/open';
import { readingDay } from '../lib/readings';
import { loadReading, updateSettings, useStore, type ReadingKey } from '../lib/store';

const PAGES: { id: ReadPage; label: string }[] = [
  { id: 'spad', label: 'Spiritual principle' },
  { id: 'jft', label: 'Just for Today' },
];
const BOOK: Record<ReadingKey, { name: string; url: string }> = {
  jft: { name: 'Just for Today: Daily Meditations for Recovering Addicts', url: JFT_URL },
  spad: { name: 'A Spiritual Principle a Day', url: SPAD_URL },
};

export function Read({ now, page, setPage }: { now: Date; page: ReadPage; setPage: (p: ReadPage) => void }) {
  return (
    <div className="read">
      <header className="bar">
        <div className="views even" role="group" aria-label="Reading">
          {PAGES.map((p) => <button key={p.id} aria-pressed={page === p.id} onClick={() => setPage(p.id)}>{p.label}</button>)}
        </div>
      </header>
      <DailyPage key={page} id={page} now={now} />
    </div>
  );
}

function DailyPage({ id, now }: { id: ReadingKey; now: Date }) {
  const { readings, settings } = useStore();
  const ui = useUi();
  const slot = readings[id];
  const size = settings.textSize;
  const book = BOOK[id];
  const today = todayIso(now);
  useEffect(() => { void loadReading(id); }, [id, today]);
  const r = slot.day === today ? slot.reading : null;
  if (!r) {
    return slot.status === 'error' ? (
      <div className="empty">
        <p>Today's page could not be loaded. Check your connection and try again.</p>
        <button className="btn primary" onClick={() => void loadReading(id, true)}>Try again</button>
        <button className="btn" onClick={() => openUrl(book.url)}>Open on na.org</button>
      </div>
    ) : <p className="empty">Loading today's page.</p>;
  }
  return (
    <article className={`page size-${size}`}>
      <div className="page-top">
        <p className="page-date">{r.date}</p>
        <button className="icon-btn" aria-label="Smaller text" disabled={size <= 0} onClick={() => void updateSettings({ textSize: size - 1 })}><AArrowDown size={24} aria-hidden /></button>
        <button className="icon-btn" aria-label="Bigger text" disabled={size >= 3} onClick={() => void updateSettings({ textSize: size + 1 })}><AArrowUp size={24} aria-hidden /></button>
      </div>
      {readingDay(r.date) > today && <p className="note ahead">na.org has already turned to tomorrow's page. Yours will match the day again in the morning.</p>}
      <h1>{r.title}</h1>
      <blockquote><p>{r.quote}</p><cite>{r.source}</cite></blockquote>
      {r.body.map((p, i) => <p key={i}>{p}</p>)}
      {r.closing && <p className="closing">{id === 'jft' && <b>Just for Today: </b>}{r.closing}</p>}
      <button className="btn primary wide" onClick={() => ui.openNote(blankNote({ kind: 'reading', prompt: `${r.title}, ${r.date}` }))}><NotebookPen size={19} aria-hidden />Write about this</button>
      <footer>
        <p>{r.page} of {book.name}. Copyright © NA World Services, Inc. All rights reserved. Shown live from na.org.</p>
        <button className="btn" onClick={() => openUrl(book.url)}>Open on na.org</button>
      </footer>
    </article>
  );
}
