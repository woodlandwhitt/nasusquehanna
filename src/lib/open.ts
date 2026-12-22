import { Capacitor } from '@capacitor/core';
import { Share } from '@capacitor/share';
import { DAYS, clockText } from './time';
import type { Meeting } from './types';

/** Leaves the app: browser, maps, Zoom or dialer. */
export const openUrl = (url: string) => {
  window.open(url, Capacitor.isNativePlatform() ? '_system' : '_blank', 'noopener');
};

export const address = (m: Meeting) =>
  [m.street, m.town, [m.state, m.zip].filter(Boolean).join(' ')].filter(Boolean).join(', ');

/** Uses the street address, because a few of the listed coordinates are off. */
export function directions(m: Meeting) {
  const to = m.street ? address(m) : `${m.lat},${m.lng}`;
  openUrl(`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(to)}`);
}

export async function shareMeeting(m: Meeting) {
  const text = [
    m.name,
    `${m.weeks.length ? m.comments || DAYS[m.day] : `${DAYS[m.day]}s`} at ${clockText(m.start)}`,
    [m.venue, address(m)].filter(Boolean).join(', '),
    m.link,
  ].filter(Boolean).join('\n');
  try {
    await Share.share({ title: m.name, text });
  } catch {
    // Closing the share sheet counts as an error; nothing to do.
  }
}
