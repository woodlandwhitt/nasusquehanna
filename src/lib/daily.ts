import { daysBetween } from './clean';

/** One word, one question written for this app, and a related passage.
 * The wording of the quotes follows the editions listed in docs/sources.md.
 */
interface Pair {
  word: string;
  part: 'noun' | 'verb' | 'adjective';
  meaning: string;
  practice: string;
  question: string;
  author: string;
  work: string;
  quote: string;
}

export const PAIRS: Pair[] = [
  {
    word: 'Willingness', part: 'noun', meaning: 'Being open to trying something, even when you have doubts.',
    practice: 'Spend ten minutes trying a suggestion you usually turn down.',
    question: 'What could I try for just ten minutes today?',
    author: 'Laozi', work: 'Tao Te Ching, 64', quote: 'The journey of a thousand li commenced with a single step.',
  },
  {
    word: 'Reframe', part: 'verb', meaning: 'To look at the same facts from a different point of view.',
    practice: 'Write down two other explanations for something that upset you.',
    question: 'What story did I tell myself the last time someone didn’t call back? What else might have happened?',
    author: 'Epictetus', work: 'Enchiridion, 5', quote: 'Men are disturbed not by things, but by the views which they take of things.',
  },
  {
    word: 'Integrity', part: 'noun', meaning: 'The habit of acting in line with what you believe is right.',
    practice: 'Follow through on one small promise you made this week.',
    question: 'Which promise can I keep today, even if nobody notices?',
    author: 'Jane Addams', work: 'Democracy and Social Ethics, ch. 7', quote: 'For action is indeed the sole medium of expression for ethics.',
  },
  {
    word: 'Attentive', part: 'adjective', meaning: 'Giving someone or something your full attention.',
    practice: 'Put your phone away for one whole conversation.',
    question: 'Who could use five minutes of my time with my phone put away?',
    author: 'William James', work: 'The Principles of Psychology, “Attention”', quote: 'My experience is what I agree to attend to.',
  },
  {
    word: 'Solidarity', part: 'noun', meaning: 'Standing alongside someone because you share a struggle or a purpose.',
    practice: 'Greet someone who’s sitting alone before a meeting.',
    question: 'Who made space for me at my first meeting? How can I do that for someone else?',
    author: 'Marcus Aurelius', work: 'Meditations, 8.59', quote: 'Men exist for the sake of one another.',
  },
  {
    word: 'Fallible', part: 'adjective', meaning: 'Capable of making mistakes, as every person is.',
    practice: 'Own a small mistake without adding an excuse.',
    question: 'What mistake would I be kinder about if a friend had made it?',
    author: 'Rabindranath Tagore', work: 'Stray Birds, 130', quote: 'If you shut your door to all errors truth will be shut out.',
  },
  {
    word: 'Simplicity', part: 'noun', meaning: 'The quality of having just the parts that matter.',
    practice: 'Take one optional task off today’s list.',
    question: 'If I could cross one unnecessary thing off my list, what would it be?',
    author: 'Henry David Thoreau', work: 'Walden, “Where I Lived, and What I Lived For”', quote: 'Our life is frittered away by detail.',
  },
  {
    word: 'Fortitude', part: 'noun', meaning: 'The courage to keep going through something difficult.',
    practice: 'Rehearse the first sentence of a difficult conversation.',
    question: 'What hard conversation have I been putting off? How could I start it?',
    author: 'Confucius', work: 'Analects, 2.24', quote: 'To see what is right and not to do it is want of courage.',
  },
  {
    word: 'Reciprocity', part: 'noun', meaning: 'A give and take in which people support each other.',
    practice: 'Ask someone who often checks on you how they’re doing.',
    question: 'What have I learned to receive as well as give?',
    author: 'Kahlil Gibran', work: 'The Prophet, “On Giving”', quote: 'It is when you give of yourself that you truly give.',
  },
  {
    word: 'Anticipation', part: 'noun', meaning: 'A feeling of excitement or worry about what might happen next.',
    practice: 'Write down one fact and one worry. Notice the difference.',
    question: 'Which part of my worry is happening right now, and which part am I imagining?',
    author: 'Seneca', work: 'Letters to Lucilius, 13', quote: 'We suffer more often in imagination than in reality.',
  },
  {
    word: 'Practice', part: 'noun', meaning: 'Doing something repeatedly so it becomes more familiar.',
    practice: 'Practice asking for help with something small.',
    question: 'What comes naturally now that took real effort in my first week?',
    author: 'Aristotle', work: 'Nicomachean Ethics, 2.1', quote: 'By doing just actions we come to be just.',
  },
  {
    word: 'Curiosity', part: 'noun', meaning: 'A desire to find out more.',
    practice: 'Ask a follow-up question before offering advice.',
    question: 'What could I ask someone whose experience is different from mine?',
    author: 'John Stuart Mill', work: 'On Liberty, ch. 2', quote: 'He who knows only his own side of the case, knows little of that.',
  },
  {
    word: 'Equity', part: 'noun', meaning: 'Fair treatment that takes people’s different circumstances into account.',
    practice: 'Check whether someone needs a ride to a meeting.',
    question: 'What might make it easier for someone to get to my home group?',
    author: 'Mary Wollstonecraft', work: 'A Vindication of the Rights of Woman', quote: 'It is justice, not charity, that is wanting in the world!',
  },
  {
    word: 'Renewal', part: 'noun', meaning: 'A fresh start or a return of energy after a hard stretch.',
    practice: 'Step outside for a few minutes and choose how to spend the next hour.',
    question: 'If I could start today over from this minute, what would I do first?',
    author: 'Arthur Schopenhauer', work: 'Counsels and Maxims, ch. 2', quote: 'Each day is a little life.',
  },
  {
    word: 'Introspection', part: 'noun', meaning: 'Looking closely at your own thoughts, feelings and motives.',
    practice: 'Name a feeling before you describe what happened.',
    question: 'Which feeling have I been too busy to name?',
    author: 'Socrates', work: 'Plato’s Apology, 38a', quote: 'The unexamined life is not worth living.',
  },
  {
    word: 'Discernment', part: 'noun', meaning: 'The ability to notice important differences and judge carefully.',
    practice: 'Check one assumption with a person you trust.',
    question: 'Which assumption about myself could I check with someone I trust?',
    author: 'David Hume', work: 'An Enquiry Concerning Human Understanding, 10', quote: 'A wise man, therefore, proportions his belief to the evidence.',
  },
  {
    word: 'Enthusiasm', part: 'noun', meaning: 'A lively interest that makes you want to take part.',
    practice: 'Make ten minutes for a hobby you’ve missed.',
    question: 'What did I love doing before life got complicated? What would it take to try it again?',
    author: 'Ralph Waldo Emerson', work: 'Circles', quote: 'Nothing great was ever achieved without enthusiasm.',
  },
  {
    word: 'Compassion', part: 'noun', meaning: 'Caring about someone’s pain and wanting to ease it.',
    practice: 'Say something kind to a person having a rough day.',
    question: 'When I’m angry with someone, what helps me remember they might be hurting too?',
    author: 'The Buddha', work: 'Dhammapada, verse 5', quote: 'For hatred does not cease by hatred at any time: hatred ceases by love, this is an old rule.',
  },
  {
    word: 'Procrastinate', part: 'verb', meaning: 'To put something off even though you mean to do it.',
    practice: 'Spend five minutes on the task you keep moving to tomorrow.',
    question: 'What would feel lighter if I took care of it before lunch?',
    author: 'Seneca', work: 'Letters to Lucilius, 1', quote: 'While we are postponing, life speeds by.',
  },
  {
    word: 'Ambiguity', part: 'noun', meaning: 'The possibility that something has more than one meaning.',
    practice: 'Leave one question open until you have more information.',
    question: 'When did saying “I don’t know yet” give me room to learn?',
    author: 'Bertrand Russell', work: 'The Problems of Philosophy, ch. 15', quote: 'The value of philosophy is, in fact, to be sought largely in its very uncertainty.',
  },
  {
    word: 'Fellowship', part: 'noun', meaning: 'The sense of belonging that grows from sharing an experience.',
    practice: 'Tell a group member something you appreciate about them.',
    question: 'Who do I look forward to seeing at a meeting, and what do I appreciate about them?',
    author: 'Confucius', work: 'Analects, 4.25', quote: 'Virtue is not left to stand alone.',
  },
  {
    word: 'Service', part: 'noun', meaning: 'Time or effort given to help others.',
    practice: 'Offer to set up chairs or help clean up after a meeting.',
    question: 'What little job could I volunteer for at my next meeting?',
    author: 'Kahlil Gibran', work: 'The Prophet, “On Work”', quote: 'Work is love made visible.',
  },
  {
    word: 'Perspective', part: 'noun', meaning: 'The particular way you see a situation from where you stand.',
    practice: 'Describe a disagreement from the other person’s side.',
    question: 'How would someone else in the room describe yesterday’s hardest moment?',
    author: 'Rabindranath Tagore', work: 'Stray Birds, 75', quote: 'We read the world wrong and say that it deceives us.',
  },
  {
    word: 'Incremental', part: 'adjective', meaning: 'Happening in small steps that add up over time.',
    practice: 'Break a big task into steps and take the smallest one.',
    question: 'What is one small sign that my life is changing?',
    author: 'Epictetus', work: 'Enchiridion, 12', quote: 'Begin therefore with little things.',
  },
  {
    word: 'Perseverance', part: 'noun', meaning: 'Continuing to work at something through setbacks.',
    practice: 'Thank someone who helped you keep going.',
    question: 'Who helped me keep showing up when I wanted to quit?',
    author: 'Baruch Spinoza', work: 'Ethics, 5.42, scholium', quote: 'But all things excellent are as difficult as they are rare.',
  },
  {
    word: 'Autonomy', part: 'noun', meaning: 'The freedom to make your own choices.',
    practice: 'Make one small decision without polling other people.',
    question: 'What choice can I make for myself today without asking everyone to agree?',
    author: 'Michel de Montaigne', work: 'Essays, “Of Solitude”', quote: 'The greatest thing in the world is for a man to know that he is his own.',
  },
  {
    word: 'Contentment', part: 'noun', meaning: 'A quiet feeling that what you have is enough.',
    practice: 'Notice three things you already have that make today easier.',
    question: 'What ordinary part of my day would I have wished for a year ago?',
    author: 'Laozi', work: 'Tao Te Ching, 33', quote: 'He who is satisfied with his lot is rich.',
  },
  {
    word: 'Candor', part: 'noun', meaning: 'The willingness to speak honestly and directly.',
    practice: 'Tell someone you trust how you’re really doing.',
    question: 'What honest sentence would I like to say to my sponsor or a trusted friend?',
    author: 'Marcus Aurelius', work: 'Meditations, 12.17', quote: 'If it is not true, do not say it.',
  },
  {
    word: 'Resentment', part: 'noun', meaning: 'Anger that lingers after you feel you’ve been treated unfairly.',
    practice: 'Write down what still hurts in an unsent letter.',
    question: 'Which argument am I still having in my head? What do I wish someone understood?',
    author: 'Francis Bacon', work: 'Of Revenge', quote: 'A man that studieth revenge keeps his own wounds green, which otherwise would heal and do well.',
  },
  {
    word: 'Intuition', part: 'noun', meaning: 'A sense of knowing something before you can explain why.',
    practice: 'Check in with yourself before agreeing to a new commitment.',
    question: 'When did I sense I needed support before I had the words to ask for it?',
    author: 'Blaise Pascal', work: 'Pensées, 277', quote: 'The heart has its reasons, which reason does not know.',
  },
  {
    word: 'Hindsight', part: 'noun', meaning: 'The understanding that comes from looking back on an experience.',
    practice: 'Write down an early sign that you need to change course.',
    question: 'What pattern can I spot sooner now, and what helps me change course?',
    author: 'George Santayana', work: 'The Life of Reason, vol. 1', quote: 'Those who cannot remember the past are condemned to repeat it.',
  },
  {
    word: 'Savor', part: 'verb', meaning: 'To slow down and enjoy an experience fully.',
    practice: 'Spend a whole minute noticing a sound, a taste or a view.',
    question: 'What sound, smell or sight would I like to remember from today?',
    author: 'Henry David Thoreau', work: 'Walden, “Conclusion”', quote: 'Only that day dawns to which we are awake.',
  },
  {
    word: 'Deliberate', part: 'adjective', meaning: 'Chosen with care and a clear purpose.',
    practice: 'Take a breath before you answer a difficult message.',
    question: 'Where could a pause change the way I respond today?',
    author: 'René Descartes', work: 'Discourse on the Method, part 1', quote: 'For to be possessed of a vigorous mind is not enough; the prime requisite is rightly to apply it.',
  },
  {
    word: 'Confidence', part: 'noun', meaning: 'Trust in your ability to handle what comes next.',
    practice: 'Remember one hard thing you’ve already handled.',
    question: 'What did I get through recently that I once thought I couldn’t handle?',
    author: 'Ralph Waldo Emerson', work: 'Self-Reliance', quote: 'Trust thyself: every heart vibrates to that iron string.',
  },
  {
    word: 'Influence', part: 'noun', meaning: 'The effect a person or place has on how you think or act.',
    practice: 'Spend a little time with someone who brings out your best.',
    question: 'Where do I find it easiest to be honest? What makes that place different?',
    author: 'John Dewey', work: 'Democracy and Education, ch. 2', quote: 'We never educate directly, but indirectly by means of the environment.',
  },
  {
    word: 'Initiative', part: 'noun', meaning: 'The ability to take the first step without being asked.',
    practice: 'Be the first to reach out to someone you’ve missed.',
    question: 'Who could I reach out to today instead of waiting for my phone to ring?',
    author: 'Plato', work: 'Republic, book 2', quote: 'The beginning is the most important part of any work.',
  },
];

// Use calendar days, not elapsed hours, across clock changes and year boundaries.
export function pickForDay<T>(items: readonly T[], day: string): T {
  const offset = daysBetween('2026-12-29', day);
  return items[((offset % items.length) + items.length) % items.length];
}

export interface Reflection {
  id: string;
  kind: 'word' | 'philosophy' | 'living';
  title: string;
  detail: string;
  text: string;
  question?: string;
  practice?: string;
}

export function dailyPair(day: string): { word: Reflection; philosophy: Reflection } {
  const p = pickForDay(PAIRS, day);
  return {
    word: {
      id: 'word:' + p.word, kind: 'word', title: p.word, detail: p.part, text: p.meaning,
      question: p.question, practice: p.practice,
    },
    philosophy: {
      id: 'philosophy:' + p.work, kind: 'philosophy', title: p.author, detail: p.work, text: p.quote,
    },
  };
}

export function reflectionPrompt(item: Reflection) {
  if (item.kind === 'word') return `${item.title} · ${item.question}`;
  return `“${item.text}” — ${item.title}, ${item.detail}`;
}

export function validExcerpt(text: unknown): text is string {
  return typeof text === 'string' && !!text.trim() && text.length <= 200 && text.trim().split(/\s+/).length <= 25;
}

export function readBookmark(value: unknown): Reflection | null {
  const b = value as Partial<Reflection> | null;
  if (!b || typeof b.id !== 'string' || typeof b.title !== 'string' || typeof b.detail !== 'string' || typeof b.text !== 'string') return null;
  const { id, kind, title, detail, text, question, practice } = b;
  if (!title || !text || !detail || title.length > 100 || detail.length > 200 || text.length > 500) return null;
  if (kind === 'word' && id === 'word:' + title && typeof question === 'string' && question.length <= 300
    && typeof practice === 'string' && practice.length <= 200) {
    return { id, kind, title, detail, text, question, practice };
  }
  if (kind === 'philosophy' && id === 'philosophy:' + detail) return { id, kind, title, detail, text };
  if (kind === 'living' && /^living:\d{4}-\d\d-\d\d$/.test(id) && title === 'Living Clean' && /^Chapter [1-7]\b/.test(detail) && validExcerpt(text)) {
    return { id, kind, title, detail, text };
  }
  return null;
}
