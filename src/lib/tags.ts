import type { Format, Meeting } from './types';

/** Short names for the format codes people choose meetings by, in the order they matter. */
const TAGS: [string, string][] = [
  ['ASM', 'Area service'], ['C', 'Closed'], ['W', 'Women'], ['M', 'Men'], ['GL', 'LGBTQ+'], ['BEG', 'Beginners'],
  ['SPK', 'Speaker'], ['STEP', 'Step'], ['TRAD', 'Tradition'], ['BT', 'Basic Text'], ['JFT', 'Just for Today'],
  ['SPAD', 'Spiritual principle'], ['LIT', 'Literature'], ['CAN', 'Candlelight'], ['TOP', 'Topic'],
  ['DISC', 'Discussion'], ['O', 'Open'],
];

export function rowTags(m: Meeting): string[] {
  const picked = TAGS.filter(([k]) => m.formats.includes(k)).slice(0, 3).map(([, name]) => name);
  if (m.online) picked.push(m.inPerson ? 'In person and online' : 'Online');
  return picked;
}

export interface Kind {
  id: string;
  label: string;
  test: (m: Meeting) => boolean;
}
const has = (k: string) => (m: Meeting) => m.formats.includes(k);
export const KINDS: Kind[] = [
  { id: 'O', label: 'Open to anyone', test: has('O') },
  { id: 'C', label: 'Closed', test: has('C') },
  { id: 'BEG', label: 'Beginners', test: has('BEG') },
  { id: 'W', label: 'Women', test: has('W') },
  { id: 'M', label: 'Men', test: has('M') },
  { id: 'GL', label: 'LGBTQ+', test: has('GL') },
  { id: 'SPK', label: 'Speaker', test: has('SPK') },
  { id: 'STEP', label: 'Step', test: has('STEP') },
  { id: 'BT', label: 'Basic Text', test: has('BT') },
  { id: 'LIT', label: 'Literature', test: has('LIT') },
  { id: 'JFT', label: 'Just for Today', test: has('JFT') },
  { id: 'WC', label: 'Wheelchair access', test: has('WC') },
  { id: 'CW', label: 'Children welcome', test: has('CW') },
  { id: 'online', label: 'Online option', test: (m) => m.online },
];

export const describe = (m: Meeting, formats: Record<string, Format>): Format[] =>
  m.formats.map((k) => formats[k]).filter((f): f is Format => Boolean(f) && f.key !== 'ENG' && f.key !== 'F2F');
