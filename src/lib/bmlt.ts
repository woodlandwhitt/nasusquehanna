import type { Feed, Format, Known, Meeting } from './types';

type Raw = Record<string, string | undefined>;

const STATES: Record<string, string> = { maryland: 'MD', pennsylvania: 'PA', delaware: 'DE' };
const ORDINALS: Record<string, number> = {
  '1st': 1, first: 1, '2nd': 2, second: 2, '3rd': 3, third: 3,
  '4th': 4, fourth: 4, '5th': 5, fifth: 5, last: -1,
};
const DAY_NAMES = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

const clean = (v: string | undefined) => (v ?? '').replace(/\s+/g, ' ').trim();
const minutes = (hms: string | undefined) => {
  const [h = 0, m = 0] = (hms ?? '').split(':').map(Number);
  return h * 60 + m;
};
const coord = (v: string | undefined) => {
  const n = Number(v);
  return v && Number.isFinite(n) && n !== 0 ? n : null;
};

/** Reads notes like "2nd Thursday of every month" so monthly meetings aren't shown every week. */
export function parseWeeks(text: string, day: number): number[] {
  const words = 'first|second|third|fourth|fifth|1st|2nd|3rd|4th|5th|last';
  const re = new RegExp(`((?:\\b(?:${words})\\b(?:\\s*(?:,|&|and)\\s*)?)+)\\s*${DAY_NAMES[day]}`, 'i');
  const hit = re.exec(text);
  if (!hit) return [];
  const found = hit[1].toLowerCase().match(new RegExp(words, 'g')) ?? [];
  return [...new Set(found.map((w) => ORDINALS[w]))];
}

export function normalize(raw: Raw): Meeting {
  const day = Math.min(6, Math.max(0, Number(raw.weekday_tinyint ?? 1) - 1));
  const state = clean(raw.location_province);
  const info = clean(raw.location_info);
  const comments = clean(raw.comments);
  const link = clean(raw.virtual_meeting_link);
  const venueType = raw.venue_type;
  return {
    id: String(raw.id_bigint),
    day,
    start: minutes(raw.start_time),
    duration: minutes(raw.duration_time) || 60,
    name: clean(raw.meeting_name) || 'NA meeting',
    venue: clean(raw.location_text),
    street: clean(raw.location_street),
    town: clean(raw.location_municipality),
    state: STATES[state.toLowerCase()] ?? state,
    zip: clean(raw.location_postal_code_1),
    lat: coord(raw.latitude),
    lng: coord(raw.longitude),
    info,
    comments,
    link: /^https?:\/\//i.test(link) ? link : '',
    phone: clean(raw.phone_meeting_number),
    online: venueType === '2' || venueType === '3',
    inPerson: venueType !== '2',
    // The server writes the wheelchair key as "WC ♿"
    formats: clean(raw.formats).split(',').map((f) => f.split(' ')[0]).filter(Boolean),
    weeks: parseWeeks(`${comments} ${info}`, day),
  };
}

export function parseFeed(data: unknown): Feed {
  const body = data as { meetings?: Raw[]; formats?: Raw[] };
  if (!body || !Array.isArray(body.meetings)) throw new Error('Unexpected meeting list format');
  const formats: Record<string, Format> = {};
  for (const f of body.formats ?? []) {
    const key = clean(f.key_string).split(' ')[0];
    if (key) formats[key] = { key, name: clean(f.name_string), description: clean(f.description_string) };
  }
  const meetings = body.meetings
    .filter((m) => m.id_bigint)
    .map(normalize)
    .sort((a, b) => a.day - b.day || a.start - b.start || a.name.localeCompare(b.name));
  return { meetings, formats };
}

export const signature = (m: Meeting) => `${m.day}|${m.start}|${m.name}`;

/**
 * Adds unseen meetings to what we know. The first list ever loaded is the
 * baseline, so nothing in it counts as new. MeetingWatchWorker.java follows
 * the same rules in the background; keep the two in step.
 */
export function mergeKnown(known: Known, meetings: Meeting[], now: number): { known: Known; added: Meeting[] } {
  const baseline = Object.keys(known).length === 0;
  const next: Known = { ...known };
  const added: Meeting[] = [];
  for (const m of meetings) {
    const seen = known[m.id];
    if (!seen) {
      next[m.id] = { sig: signature(m), first: baseline ? 0 : now };
      if (!baseline) added.push(m);
    } else if (seen.gone || seen.sig !== signature(m)) {
      next[m.id] = { sig: signature(m), first: seen.first };
    }
  }
  return { known: next, added };
}

const NEW_FOR_DAYS = 30;
export const isNew = (known: Known, id: string, now: number) => {
  const first = known[id]?.first ?? 0;
  return first > 0 && now - first < NEW_FOR_DAYS * 86_400_000;
};
