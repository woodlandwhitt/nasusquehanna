import { useEffect, useRef, useState } from 'react';
import type { ReadPage } from '../App';
import { todayIso } from '../lib/clean';
import { JFT_URL, SPAD_URL } from '../lib/config';
import { meditationFor } from '../lib/meditations';
import { openUrl } from '../lib/open';
import { loadReading, useStore, type ReadingKey } from '../lib/store';

const PAGES: { id: ReadPage; label: string }[] = [
  { id: 'spad', label: 'Principle' },
  { id: 'jft', label: 'Just for Today' },
  { id: 'meditation', label: 'Meditation' },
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
      {page === 'meditation' ? <Sitting now={now} /> : <DailyPage key={page} id={page} now={now} />}
    </div>
  );
}

function DailyPage({ id, now }: { id: ReadingKey; now: Date }) {
  const slot = useStore().readings[id];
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
    <article className="page">
      <p className="page-date">{r.date}</p>
      <h1>{r.title}</h1>
      <blockquote><p>{r.quote}</p><cite>{r.source}</cite></blockquote>
      {r.body.map((p, i) => <p key={i}>{p}</p>)}
      {r.closing && <p className="closing">{id === 'jft' && <b>Just for Today: </b>}{r.closing}</p>}
      <footer>
        <p>{r.page} of {book.name}. Copyright © NA World Services, Inc. All rights reserved. Shown live from na.org.</p>
        <button className="btn" onClick={() => openUrl(book.url)}>Open on na.org</button>
      </footer>
    </article>
  );
}

const IN = 4;
const OUT = 6;

function Sitting({ now }: { now: Date }) {
  const m = meditationFor(now);
  const [minutes, setMinutes] = useState(3);
  const [elapsed, setElapsed] = useState<number | null>(null);
  const began = useRef(0);
  const running = elapsed !== null && elapsed < minutes * 60;
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setElapsed(Math.floor((Date.now() - began.current) / 1000)), 250);
    return () => clearInterval(t);
  }, [running]);
  const start = () => { began.current = Date.now(); setElapsed(0); };
  const inhale = running && elapsed % (IN + OUT) < IN;
  const left = running ? minutes * 60 - elapsed : 0;
  const done = elapsed !== null && !running;
  return (
    <article className="page sitting">
      <h1>{m.title}</h1>
      <p>{m.text}</p>
      <p className="closing">{m.thought}</p>
      <div className={`breath${running ? (inhale ? ' in' : ' out') : ''}`}>
        <i aria-hidden />
        <div aria-live="off">
          <b>{running ? (inhale ? 'Breathe in' : 'Breathe out') : done ? 'Well done' : 'Sit and breathe'}</b>
          {running && <span>{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</span>}
        </div>
      </div>
      {running ? (
        <button className="btn wide" onClick={() => setElapsed(null)}>End early</button>
      ) : (
        <>
          <div className="chips center" role="group" aria-label="Length">
            {[1, 3, 5, 10].map((n) => <button key={n} aria-pressed={n === minutes} onClick={() => { setMinutes(n); setElapsed(null); }}>{n} min</button>)}
          </div>
          <button className="btn primary wide" onClick={start}>{done ? 'Sit again' : 'Begin'}</button>
        </>
      )}
      <footer><p>Written for this app. Not NA literature.</p></footer>
    </article>
  );
}
