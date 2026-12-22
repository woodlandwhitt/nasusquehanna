import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Lightbulb, Pin, Trash2 } from 'lucide-react';
import { useBack } from '../lib/hooks';
import { NOTE_KINDS, PROMPTS, type Note } from '../lib/journal';
import { deleteNote, saveNote, useStore } from '../lib/store';

export function NoteEditor({ note, onClose }: { note: Note; onClose: () => void }) {
  const known = useStore().notes.some((n) => n.id === note.id);
  const [n, setN] = useState(note);
  const latest = useRef(n);
  const dirty = useRef(false);
  const area = useRef<HTMLTextAreaElement>(null);
  const turn = useRef(Math.floor(Math.random() * 20));
  latest.current = n;

  const flush = () => {
    if (!dirty.current) return;
    dirty.current = false;
    if (latest.current.text.trim()) void saveNote({ ...latest.current, updated: Date.now() });
  };
  // Saves shortly after typing stops, and right away if the app is put aside.
  useEffect(() => {
    if (!dirty.current) return;
    const t = setTimeout(flush, 600);
    return () => clearTimeout(t);
  }, [n]);
  useEffect(() => {
    const hide = () => document.hidden && flush();
    document.addEventListener('visibilitychange', hide);
    if (!note.text) area.current?.focus();
    return () => {
      document.removeEventListener('visibilitychange', hide);
      flush();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    const el = area.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [n.text]);

  const edit = (patch: Partial<Note>) => { dirty.current = true; setN((x) => ({ ...x, ...patch })); };
  const prompt = () => {
    const list = PROMPTS[n.kind];
    turn.current++;
    edit({ prompt: list[turn.current % list.length] });
    area.current?.focus();
  };
  const remove = () => {
    dirty.current = false;
    if (known) deleteNote(n);
    onClose();
  };
  useBack(onClose);

  return (
    <div className="full note-edit" role="dialog" aria-modal="true" aria-label="Note">
      <header className="full-bar">
        <button className="icon-btn" aria-label="Done" onClick={onClose}><ArrowLeft size={24} aria-hidden /></button>
        <span className="grow">{new Date(n.created).toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</span>
        <button className="icon-btn" aria-label="Suggest a prompt" onClick={prompt}><Lightbulb size={22} aria-hidden /></button>
        <button className={`icon-btn${n.pinned ? ' lit' : ''}`} aria-pressed={n.pinned} aria-label="Pin to the top" onClick={() => edit({ pinned: !n.pinned })}><Pin size={21} aria-hidden /></button>
        <button className="icon-btn" aria-label="Delete note" onClick={remove}><Trash2 size={21} aria-hidden /></button>
      </header>
      <div className="full-body">
        <div className="chips tight one-line">
          {NOTE_KINDS.map((k) => <button key={k.id} aria-pressed={n.kind === k.id} onClick={() => edit({ kind: k.id })}>{k.label}</button>)}
        </div>
        {n.prompt && <p className="prompt">{n.prompt}</p>}
        <textarea ref={area} className="paper" aria-label="Note text" placeholder={n.prompt ? 'Start writing' : 'Write anything. The light bulb has ideas if you are stuck.'} value={n.text} onChange={(e) => edit({ text: e.target.value })} />
      </div>
    </div>
  );
}
