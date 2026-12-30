import { Capacitor } from '@capacitor/core';
import { LocalNotifications, type LocalNotificationSchema, type Weekday } from '@capacitor/local-notifications';
import { milestones, toLocalDate, todayIso } from './clean';
import { clockText, reminderSlot, upcoming } from './time';
import type { State } from './store';
import type { Meeting } from './types';

const native = () => Capacitor.isNativePlatform();

// Number ranges for each kind of alert. MeetingWatchWorker.java uses 5,000 to 5,999.
const DAILY_ID = 1;
const MILESTONE_ID = 100;
const GOAL_ID = 10_000;
const WEEKLY_BASE = 1_000_000;
const DATED_BASE = 100_000_000;

export async function hasPermission(): Promise<boolean> {
  if (!native()) return false;
  return (await LocalNotifications.checkPermissions()).display === 'granted';
}

export async function ensurePermission(): Promise<boolean> {
  if (!native()) return true;
  if (await hasPermission()) return true;
  return (await LocalNotifications.requestPermissions()).display === 'granted';
}

export async function exactAllowed(): Promise<boolean> {
  if (!native()) return true;
  return (await LocalNotifications.checkExactNotificationSetting()).exact_alarm === 'granted';
}
export const askForExact = () => LocalNotifications.changeExactNotificationSetting();

async function channels() {
  // visibility 0 keeps the text off a locked screen when the phone is set to hide private content
  const make = (id: string, name: string, description: string) =>
    LocalNotifications.createChannel({ id, name, description, importance: 4, visibility: 0 });
  await make('meetings', 'Meeting reminders', 'Before meetings you asked to be reminded about');
  await make('daily', 'Daily reading', 'Once a day at the time you choose');
  await make('goals', 'Goal reminders', 'For daily goals you asked to be reminded about');
  await make('milestones', 'Clean time', 'On your clean time milestones');
}

const place = (m: Meeting) => m.venue || m.street || (m.online ? 'Online' : m.town);

export function buildAlerts(state: Pick<State, 'meetings' | 'saved' | 'settings' | 'clean' | 'goals'>, now: Date): LocalNotificationSchema[] {
  const out: LocalNotificationSchema[] = [];
  const { lead, daily, dailyTime } = state.settings;

  for (const m of state.meetings) {
    if (!state.saved[m.id]?.remind) continue;
    const base = {
      title: m.name,
      body: `Starts at ${clockText(m.start)}. ${[place(m), m.town].filter((v, i, a) => v && a.indexOf(v) === i).join(', ')}`,
      channelId: 'meetings',
      extra: { meeting: m.id },
    };
    if (m.weeks.length === 0) {
      const slot = reminderSlot(m, lead);
      out.push({
        ...base,
        id: WEEKLY_BASE + Number(m.id),
        schedule: {
          on: { weekday: (slot.day + 1) as Weekday, hour: Math.floor(slot.mins / 60), minute: slot.mins % 60, second: 0 },
          allowWhileIdle: true,
        },
      });
    } else {
      upcoming(m, now, 3).forEach((d, i) => {
        const at = new Date(d.getTime() - lead * 60_000);
        if (at > now) out.push({ ...base, id: DATED_BASE + Number(m.id) * 10 + i, schedule: { at, allowWhileIdle: true } });
      });
    }
  }

  if (daily) {
    const [hour, minute] = dailyTime.split(':').map(Number);
    out.push({
      id: DAILY_ID,
      title: 'Today\u2019s readings',
      body: 'Take a minute for today’s readings, quotes and word of the day.',
      channelId: 'daily',
      schedule: { on: { hour, minute, second: 0 }, allowWhileIdle: true },
      extra: { tab: 'read' },
    });
  }

  state.goals.filter((g) => g.kind === 'habit' && g.remind && !g.finished).forEach((g, i) => {
    const [hour, minute] = g.remind.split(':').map(Number);
    out.push({
      id: GOAL_ID + i,
      title: 'A goal for today',
      // Titles stay off the notification when the journal is locked.
      body: state.settings.lock ? 'Open your journal to see it.' : g.title,
      channelId: 'goals',
      schedule: { on: { hour, minute, second: 0 }, allowWhileIdle: true },
      extra: { tab: 'journal' },
    });
  });

  if (state.settings.milestones && state.clean) {
    milestones(state.clean, todayIso(now))
      .map((ms) => ({ ms, at: toLocalDate(ms.date, 9) }))
      .filter((x) => x.at > now)
      .slice(0, 4)
      .forEach(({ ms, at }, i) =>
        out.push({
          id: MILESTONE_ID + i,
          title: `${ms.label} clean today`,
          body: 'Pick up a key tag at a meeting.',
          channelId: 'milestones',
          schedule: { at, allowWhileIdle: true },
          extra: { tab: 'today' },
        }),
      );
  }
  return out;
}

let running: Promise<void> = Promise.resolve();

/** Replaces every scheduled alert with what the current settings call for. */
export function syncAlerts(state: State): Promise<void> {
  running = running.catch(() => {}).then(async () => {
    if (!native() || !(await hasPermission())) return;
    await channels();
    const { notifications: pending } = await LocalNotifications.getPending();
    if (pending.length) await LocalNotifications.cancel({ notifications: pending.map(({ id }) => ({ id })) });
    const wanted = buildAlerts(state, new Date());
    if (!wanted.length) return;
    // Asking for an exact alarm without permission would throw the user into system settings.
    const isExactNotification = await exactAllowed();
    await LocalNotifications.schedule({ notifications: wanted.map((n) => ({ ...n, isExactNotification })) });
  });
  return running;
}
