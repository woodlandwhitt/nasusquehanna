import type { SoundId } from './sound';

export interface Meeting {
  id: string;
  /** 0 = Sunday */
  day: number;
  /** Minutes after midnight */
  start: number;
  duration: number;
  name: string;
  venue: string;
  street: string;
  town: string;
  state: string;
  zip: string;
  lat: number | null;
  lng: number | null;
  info: string;
  comments: string;
  link: string;
  phone: string;
  online: boolean;
  inPerson: boolean;
  formats: string[];
  /** Weeks of the month it meets ("2nd Thursday" is [2], last is -1). Empty means weekly. */
  weeks: number[];
}

export interface Format {
  key: string;
  name: string;
  description: string;
}

export interface Feed {
  meetings: Meeting[];
  formats: Record<string, Format>;
}

/** What the app and the background checker both know about a meeting. */
export interface KnownMeeting {
  /** "day|start|name", used to spot schedule changes */
  sig: string;
  /** When it was first seen, ms. 0 means it was in the first list we loaded. */
  first: number;
  /** Set by the background checker once it has reported the meeting as gone */
  gone?: boolean;
}
export type Known = Record<string, KnownMeeting>;

export interface Saved {
  remind: boolean;
}

export interface Settings {
  newMeetings: boolean;
  lead: number;
  daily: boolean;
  dailyTime: string;
  milestones: boolean;
  theme: 'system' | 'light' | 'dark';
  /** Ask for the phone's lock before opening the journal */
  lock: boolean;
  /** Reading size, 0 to 3 */
  textSize: number;
  sound: SoundId;
  voice: boolean;
}

export interface Reading {
  date: string;
  title: string;
  page: string;
  quote: string;
  source: string;
  body: string[];
  closing: string;
}
