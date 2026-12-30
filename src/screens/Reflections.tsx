import { useEffect, useState } from 'react';
import { ArrowLeft, Bookmark, BookMarked, NotebookPen, Search, Target, Volume2, X } from 'lucide-react';
import { GoalForm } from '../components/GoalSheet';
import { ReadingPage } from '../components/ReadingPage';
import { todayIso } from '../lib/clean';
import { dailyPair, reflectionPrompt, type Reflection } from '../lib/daily';
import { useBack } from '../lib/hooks';
import { blankGoal, blankNote, type Goal } from '../lib/journal';
import { hush, speak } from '../lib/phone';
import { loadLivingClean, toast, toggleBookmark, useStore } from '../lib/store';
import { useUi } from '../lib/ui';

export function Reflections({ now }: { now: Date }) {
  const { bookmarks, livingClean } = useStore();
  const [saved, setSaved] = useState(false);
  const today = todayIso(now);
  const { word, philosophy } = dailyPair(today);
  const item = livingClean.day === today ? livingClean.item : null;
  const failed = livingClean.day === today && livingClean.status === 'error';

  useEffect(() => {
    const stop = () => { if (document.hidden) hush(); };
    document.addEventListener('visibilitychange', stop);
    return () => {
      document.removeEventListener('visibilitychange', stop);
      hush();
    };
  }, [saved, today]);

  if (saved) return <Saved today={today} close={() => setSaved(false)} />;
  const button = (
    <button className="saved-toggle" onClick={() => setSaved(true)}>
      <BookMarked size={17} aria-hidden />Saved{bookmarks.length > 0 && ` (${bookmarks.length})`}
    </button>
  );
  return (
    <ReadingPage date={now.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })} tools={button}>
      <Entry item={word} today={today} />
      <Entry item={philosophy} today={today} />
      {item ? <Entry item={item} today={today} /> : (
        <section className="reflection unavailable">
          <h2 className="kicker">Living Clean</h2>
          <p role="status">{failed ? 'Couldn’t load the quote. Check your connection and try again.' : 'Loading the quote…'}</p>
          {failed && <button className="btn" onClick={() => void loadLivingClean()}>Try again</button>}
        </section>
      )}
      <p className="source-note"><i>Living Clean: The Journey Continues</i> © NA World Services, Inc. Excerpts come from <i>A Spiritual Principle a Day</i>. The word, activities and philosophy quotes are separate from NA literature.</p>
    </ReadingPage>
  );
}

function Saved({ today, close }: { today: string; close: () => void }) {
  const { bookmarks } = useStore();
  const [query, setQuery] = useState('');
  useBack(close);
  const terms = query.trim().toLowerCase().split(/\s+/);
  const shown = bookmarks.filter((b) => {
    const text = [b.title, b.detail, b.text, b.question, b.practice].join(' ').toLowerCase();
    return terms.every((term) => text.includes(term));
  });
  const back = <button className="saved-toggle" aria-label="Back to daily reflections" onClick={close}><ArrowLeft size={18} aria-hidden />Today</button>;
  return (
    <ReadingPage date="Saved reflections" tools={back}>
      {bookmarks.length > 0 && (
        <label className="search saved-search">
          <Search size={18} aria-hidden />
          <input type="search" placeholder="Search words, authors and quotes" aria-label="Search saved reflections" value={query} onChange={(e) => setQuery(e.target.value)} />
          {query && <button aria-label="Clear search" onClick={() => setQuery('')}><X size={18} aria-hidden /></button>}
        </label>
      )}
      {shown.map((item) => <Entry key={item.id} item={item} today={today} saved />)}
      {!bookmarks.length ? (
        <p className="empty">Tap the bookmark beside a word or quote to keep it here for later, even offline.</p>
      ) : !shown.length && <p className="empty">No saved reflections match.</p>}
    </ReadingPage>
  );
}

function Entry({ item, today, saved = false }: { item: Reflection; today: string; saved?: boolean }) {
  const { openNote } = useUi();
  const { bookmarks } = useStore();
  const [goal, setGoal] = useState<Goal | null>(null);
  const kept = bookmarks.some((b) => b.id === item.id);
  const word = item.kind === 'word';
  const label = word ? (saved ? 'Word' : 'Word of the day') :
    item.kind === 'living' ? 'Living Clean' : (saved ? 'Philosophy' : 'Philosopher of the day');
  const write = () => {
    hush();
    openNote(blankNote({ kind: 'reading', prompt: reflectionPrompt(item) }));
  };
  const practice = () => {
    if (!item.practice) return;
    hush();
    setGoal(blankGoal({
      kind: 'list', title: `Practice ${item.title.toLowerCase()}`, due: today,
      steps: [{ text: item.practice, done: false }],
    }));
  };
  const listen = async () => {
    if (!(await speak(`${item.title}. ${item.text}`))) toast('No voice is available. Check your phone’s speech settings.');
  };
  return (
    <section className={`reflection ${word ? 'word' : 'quotation'}`}>
      <div className="entry-head">
        <h2 className="kicker">{label}</h2>
        <button className="icon-btn" aria-label={`Read ${item.title} aloud`} onClick={() => void listen()}><Volume2 size={20} aria-hidden /></button>
        <button className="icon-btn mark" aria-label={`Save ${item.title}`} aria-pressed={kept} onClick={() => void toggleBookmark(item)}>
          <Bookmark size={20} aria-hidden />
        </button>
      </div>
      {word ? (
        <>
          <h3>{item.title} <span>{item.detail}</span></h3>
          <p>{item.text}</p>
          <div className="practice">
            <b>Try it today</b>
            <p>{item.practice}</p>
          </div>
        </>
      ) : (
        <blockquote>
          <p>“{item.text}”</p>
          <cite>{item.kind === 'philosophy' && <b>{item.title} · </b>}{item.detail}</cite>
        </blockquote>
      )}
      <div className="entry-actions">
        <button aria-label={`Write about ${item.title}`} onClick={write}><NotebookPen size={17} aria-hidden />Write about this</button>
        {word && <button onClick={practice}><Target size={17} aria-hidden />Make it a goal</button>}
      </div>
      {goal && <GoalForm start={goal} isNew today={today} onClose={() => setGoal(null)} />}
    </section>
  );
}
