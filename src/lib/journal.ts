import { daysBetween, todayIso } from './clean';

/** Notes, goals, the meeting log, meditation history and the call list. All of it stays on the phone. */
export type NoteKind = 'note' | 'gratitude' | 'step' | 'meeting' | 'reading';
export interface Note {
  id: string;
  created: number;
  updated: number;
  kind: NoteKind;
  text: string;
  /** What the note answers or is about, shown above the text */
  prompt: string;
  pinned: boolean;
}
export const NOTE_KINDS: { id: NoteKind; label: string }[] = [
  { id: 'note', label: 'Note' },
  { id: 'gratitude', label: 'Gratitude' },
  { id: 'step', label: 'Step work' },
  { id: 'meeting', label: 'Meeting' },
  { id: 'reading', label: 'Reading' },
];

/** A meeting the person went to. */
export interface Visit {
  id: string;
  date: string;
  /** Meeting id, or '' for one outside this list */
  meeting: string;
  name: string;
}
export interface Sitting {
  id: string;
  date: string;
  minutes: number;
  title: string;
}
export interface Person {
  id: string;
  name: string;
  role: string;
  phone: string;
}

export type GoalKind = 'habit' | 'count' | 'list';
/** Where progress comes from: tapping, meeting check-ins, or finished meditations. */
export type GoalSource = 'tap' | 'meetings' | 'meditation';
export interface Goal {
  id: string;
  title: string;
  why: string;
  kind: GoalKind;
  source: GoalSource;
  created: string;
  /** Habit: the days it was done */
  days: string[];
  /** Count: how far along, and the number to reach */
  count: number;
  target: number;
  /** Optional finish date */
  due: string;
  /** Checklist */
  steps: { text: string; done: boolean }[];
  /** Habit reminder, "HH:MM" or '' */
  remind: string;
  /** Date it was finished, or '' */
  finished: string;
}

export const newId = () => crypto.randomUUID();

export const blankGoal = (patch: Partial<Goal> = {}): Goal => ({
  id: newId(), title: '', why: '', kind: 'habit', source: 'tap', created: todayIso(), days: [], count: 0, target: 10,
  due: '', steps: [], remind: '', finished: '', ...patch,
});
export const blankNote = (patch: Partial<Note> = {}): Note => ({
  id: newId(), created: Date.now(), updated: Date.now(), kind: 'note', text: '', prompt: '', pinned: false, ...patch,
});

export const addDaysIso = (iso: string, n: number) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
};

export interface Logs {
  visits: Visit[];
  sittings: Sitting[];
}

/** The days a habit was done, whichever way it is tracked. */
export function habitDays(g: Goal, logs: Logs): Set<string> {
  if (g.source === 'meetings') return new Set(logs.visits.map((v) => v.date));
  if (g.source === 'meditation') return new Set(logs.sittings.map((s) => s.date));
  return new Set(g.days);
}

/** Days in a row up to today. Today not being done yet doesn't break it. */
export function streak(days: Set<string>, today: string): number {
  let n = 0;
  let d = days.has(today) ? today : addDaysIso(today, -1);
  while (days.has(d)) {
    n++;
    d = addDaysIso(d, -1);
  }
  return n;
}

export function countNow(g: Goal, logs: Logs): number {
  const inRange = (date: string) => date >= g.created && (!g.due || date <= g.due);
  if (g.source === 'meetings') return logs.visits.filter((v) => inRange(v.date)).length;
  if (g.source === 'meditation') return logs.sittings.filter((s) => inRange(s.date)).length;
  return g.count;
}

export function goalStatus(g: Goal, logs: Logs, today: string): { ratio: number; text: string; reached: boolean } {
  if (g.kind === 'habit') {
    const days = habitDays(g, logs);
    const run = streak(days, today);
    return { ratio: 0, reached: false, text: run > 1 ? `${run} days in a row` : days.has(today) ? 'Done today' : run === 1 ? 'Done yesterday' : 'Not yet today' };
  }
  const now = g.kind === 'list' ? g.steps.filter((s) => s.done).length : countNow(g, logs);
  const total = g.kind === 'list' ? g.steps.length : g.target;
  const reached = total > 0 && now >= total;
  const left = g.due ? daysBetween(today, g.due) : null;
  const when = left === null || reached ? '' : left > 1 ? `, ${left} days left` : left === 1 ? ', 1 day left' : left === 0 ? ', last day' : `, ended ${-left} ${left === -1 ? 'day' : 'days'} ago`;
  return { ratio: total ? Math.min(1, now / total) : 0, reached, text: total ? `${now} of ${total}${when}` : 'No steps yet' };
}

export const GOAL_IDEAS: { label: string; hint: string; make: () => Goal }[] = [
  {
    label: '90 meetings in 90 days', hint: 'Counts up when you check in to a meeting',
    make: () => blankGoal({ title: '90 meetings in 90 days', kind: 'count', source: 'meetings', target: 90, due: addDaysIso(todayIso(), 89) }),
  },
  { label: 'Read every morning', hint: 'Daily, with a reminder', make: () => blankGoal({ title: 'Read every morning', remind: '07:30' }) },
  { label: 'Meditate every day', hint: 'Ticks itself when you finish a session', make: () => blankGoal({ title: 'Meditate every day', source: 'meditation' }) },
  { label: 'Call my sponsor', hint: 'Daily', make: () => blankGoal({ title: 'Call my sponsor' }) },
  {
    label: 'Work the Twelve Steps', hint: 'A checklist, one step at a time',
    make: () => blankGoal({ title: 'Work the Twelve Steps', kind: 'list', steps: Array.from({ length: 12 }, (_, i) => ({ text: `Step ${i + 1}`, done: false })) }),
  },
  {
    label: 'Find a home group', hint: 'A short checklist',
    make: () => blankGoal({
      title: 'Find a home group', kind: 'list',
      steps: ['Try three different meetings', 'Go back to the one that felt right', 'Introduce myself to someone there', 'Ask how to join the group', 'Take a service commitment'].map((text) => ({ text, done: false })),
    }),
  },
];

export const PROMPTS: Record<NoteKind, string[]> = {
  note: [
    'What is taking up the most room in my head right now?',
    'What went better today than I expected?',
    'What am I putting off, and what is the first small piece of it?',
    'Who did I think about today, and have I told them?',
    'What did I need today that I did not ask for?',
    'What would I tell a newcomer who had my day?',
    'Where did I feel most like myself this week?',
    'What am I afraid of, in one plain sentence?',
  ],
  gratitude: [
    'Three things from today I would miss if they were gone.',
    'Someone who made today easier, and how.',
    'Something ordinary that used to be out of reach.',
    'A place I am glad to have in my life.',
    'Something my body did for me today.',
    'A hard thing that turned out to teach me something.',
  ],
  step: [
    'What does this step ask of me this week?',
    'Where do I see this step in how I acted today?',
    'What part of this step do I want to skip, and why?',
    'What will I bring to my sponsor about this?',
    'What has changed since the last time I worked this step?',
  ],
  meeting: [
    'What did someone share that stayed with me?',
    'What did I want to say and not say?',
    'Who did I meet, and how can I reach them?',
    'What will I do differently because of tonight?',
  ],
  reading: [
    'Which line felt like it was about me?',
    'What do I disagree with here?',
    'How could I practice this before tonight?',
  ],
};

export const noteTitle = (n: Note) => n.text.trim().split('\n')[0] || n.prompt || 'Empty note';
export const notePreview = (n: Note) => n.text.trim().split('\n').slice(1).join(' ').trim();

export function findNotes(notes: Note[], query: string, kind: NoteKind | 'all'): Note[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return notes
    .filter((n) => (kind === 'all' || n.kind === kind) && words.every((w) => `${n.text} ${n.prompt}`.toLowerCase().includes(w)))
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.created - a.created);
}
