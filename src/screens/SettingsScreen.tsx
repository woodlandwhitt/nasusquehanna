import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Download, ExternalLink, Phone, RefreshCw, Upload } from 'lucide-react';
import { CleanSheet } from '../components/CleanSheet';
import { SwitchRow } from '../components/Switch';
import { toLocalDate } from '../lib/clean';
import { AREA_SITE, EVENTS_PAGE, HELPLINE, MEETING_UPDATE_FORM } from '../lib/config';
import { askForExact, exactAllowed } from '../lib/notify';
import { openUrl } from '../lib/open';
import { readBackup, shareBackup } from '../lib/backup';
import { phoneHasLock, unlockWithPhone } from '../lib/phone';
import { getState, refresh, restore, setUnlocked, toast, updateSettings, useStore } from '../lib/store';
import { useUi } from '../lib/ui';
import { version } from '../../package.json';

const LEADS = [15, 30, 45, 60, 90];

export function SettingsScreen({ now }: { now: Date }) {
  const { settings: v, clean, saved, meetings, updated, loading } = useStore();
  const ui = useUi();
  const file = useRef<HTMLInputElement>(null);
  const [cleanOpen, setCleanOpen] = useState(false);
  const setLock = async (lock: boolean) => {
    if (lock && !(await phoneHasLock())) return toast('Set a screen lock on your phone first.');
    if (!(await unlockWithPhone(lock ? 'Turn on the journal lock' : 'Turn off the journal lock'))) return;
    setUnlocked(false);
    await updateSettings({ lock });
  };
  const backUp = async () => {
    // A backup holds the journal in plain text, so a locked journal asks first.
    if (v.lock && !(await unlockWithPhone('Back up your journal'))) return;
    await shareBackup().catch(() => toast('The backup could not be made. Try again.'));
  };
  const bringBack = async (f: File | undefined) => {
    if (!f) return;
    try {
      const b = readBackup(await f.text());
      await restore(b);
      const s = getState();
      toast(`Restored. You now have ${s.notes.length} notes and ${s.goals.length} goals.`);
    } catch (e) {
      toast(e instanceof Error ? e.message : 'That file could not be read.');
    }
  };
  const [exact, setExact] = useState(true);
  useEffect(() => { void exactAllowed().then(setExact); }, [now]);
  const reminders = meetings.filter((m) => saved[m.id]?.remind).length;
  const anyTimed = reminders > 0 || v.daily;
  return (
    <div className="settings">
      <header className="title-bar">
        <button className="icon-btn" aria-label="Back to Today" onClick={() => ui.go('today')}><ArrowLeft size={24} aria-hidden /></button>
        <h1 className="screen-title">Settings</h1>
      </header>
      <section>
        <h2>Alerts</h2>
        <SwitchRow label="New and changed meetings" hint="Checks the area list a few times a day, even when the app is closed." on={v.newMeetings} onChange={(newMeetings) => void updateSettings({ newMeetings })} />
        <SwitchRow label="Daily reading" hint="One reminder for the readings, quotes and word of the day." on={v.daily} onChange={(daily) => void updateSettings({ daily })} />
        {v.daily && (
          <label className="set-row">
            <span className="set-label">Reading time</span>
            <input type="time" value={v.dailyTime} onChange={(e) => e.target.value && void updateSettings({ dailyTime: e.target.value })} />
          </label>
        )}
        <SwitchRow label="Clean time milestones" hint={clean ? 'At 9 AM on the day of each key tag.' : 'Set a clean date to use this.'} on={v.milestones} onChange={(milestones) => void updateSettings({ milestones })} />
        <div className="set-block">
          <div className="set-label">Meeting reminders</div>
          <div className="set-hint">{reminders ? `On for ${reminders} ${reminders === 1 ? 'meeting' : 'meetings'}.` : 'Open a meeting and turn on Remind me.'} Minutes before the start:</div>
          <div className="chips">
            {LEADS.map((n) => <button key={n} aria-pressed={v.lead === n} aria-label={`${n} minutes`} onClick={() => void updateSettings({ lead: n })}>{n}</button>)}
          </div>
        </div>
        {!exact && anyTimed && (
          <div className="set-block warn">
            <div className="set-label">Reminders may run late</div>
            <div className="set-hint">Android can hold alerts back to save battery. Allow alarms for this app to get them on time.</div>
            <button className="btn" onClick={() => void askForExact()}>Allow on-time alerts</button>
          </div>
        )}
      </section>
      <section>
        <h2>You</h2>
        <button className="set-row" onClick={() => setCleanOpen(true)}>
          <span className="set-label">Clean date</span>
          <span className="set-value">{clean ? toLocalDate(clean).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Not set'}</span>
        </button>
        <div className="set-block">
          <div className="set-label">Colors</div>
          <div className="chips">
            {(['system', 'light', 'dark'] as const).map((t) => <button key={t} aria-pressed={v.theme === t} onClick={() => void updateSettings({ theme: t })}>{{ system: 'Match phone', light: 'Light', dark: 'Dark' }[t]}</button>)}
          </div>
        </div>
      </section>
      <section>
        <h2>Journal</h2>
        <SwitchRow label="Lock the journal" hint="Asks for your fingerprint, face or phone PIN. Locks again when you leave the app." on={v.lock} onChange={(lock) => void setLock(lock)} />
        <button className="set-row" onClick={() => void backUp()}>
          <span><span className="set-label">Save a backup</span><span className="set-hint">Notes, goals, check-ins, saved meetings, reflections and people to call, in one file. Anyone with the file can read it.</span></span>
          <Upload size={18} aria-hidden />
        </button>
        <button className="set-row" onClick={() => file.current?.click()}>
          <span><span className="set-label">Restore a backup</span><span className="set-hint">Adds what is in the file to what is here.</span></span>
          <Download size={18} aria-hidden />
        </button>
        <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => { void bringBack(e.target.files?.[0]); e.target.value = ''; }} />
      </section>
      <section>
        <h2>Susquehanna Area</h2>
        <a className="set-row" href={`tel:${HELPLINE.replace(/\D/g, '')}`}><span className="set-label">Helpline, 24 hours</span><span className="set-value">{HELPLINE}<Phone size={18} aria-hidden /></span></a>
        {([['Events', EVENTS_PAGE], ['Report a meeting change', MEETING_UPDATE_FORM], ['Area website', AREA_SITE]] as const).map(([label, url]) => (
          <button className="set-row" key={label} onClick={() => openUrl(url)}><span className="set-label">{label}</span><ExternalLink size={18} aria-hidden /></button>
        ))}
      </section>
      <section>
        <h2>Meeting list</h2>
        <button className="set-row" disabled={loading} onClick={async () => toast((await refresh()) ? 'Meeting list is up to date' : 'Could not reach the area list. Try again in a bit.')}>
          <span>
            <span className="set-label">{loading ? 'Refreshing' : 'Refresh now'}</span>
            <span className="set-hint">{meetings.length} meetings. {updated ? `Updated ${new Date(updated).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}.` : 'Built-in copy.'}</span>
          </span>
          <RefreshCw size={18} aria-hidden />
        </button>
      </section>
      <p className="foot-note">
        An independent app, not an official product of NA World Services or the Susquehanna Area. Meeting details come from the Free State Region's BMLT server and can change, so check with the group if you are unsure. No account, no tracking: your clean date, notes, goals and saved meetings stay on this phone unless you share a backup. Version {version}.
      </p>
      {cleanOpen && <CleanSheet onClose={() => setCleanOpen(false)} />}
    </div>
  );
}
