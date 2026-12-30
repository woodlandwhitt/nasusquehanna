import { useCallback, useEffect, useMemo, useState } from 'react';
import { App as Native } from '@capacitor/app';
import { Capacitor, SystemBars, SystemBarsStyle } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { BookOpen, CalendarDays, Flower2, NotebookPen, Sunrise } from 'lucide-react';
import { goBack, useNow, type Spot } from './lib/hooks';
import { todayIso } from './lib/clean';
import type { Note } from './lib/journal';
import type { Session } from './lib/sessions';
import { clearToast, getState, loadLivingClean, resume, setUnlocked, useStore, type ReadingKey } from './lib/store';
import { UiContext, type Ui } from './lib/ui';
import { HelpSheet } from './components/HelpSheet';
import { MeetingSheet } from './components/MeetingSheet';
import { NoteEditor } from './components/NoteEditor';
import { Player } from './components/Player';
import { Welcome } from './components/Welcome';
import { Today } from './screens/Today';
import { Meetings } from './screens/Meetings';
import { Meditate } from './screens/Meditate';
import { Journal } from './screens/Journal';
import { Read } from './screens/Read';
import { SettingsScreen } from './screens/SettingsScreen';

export type Tab = 'today' | 'meetings' | 'read' | 'meditate' | 'journal' | 'settings';
export type ReadPage = ReadingKey | 'reflections';

const TABS: { id: Tab; label: string; Icon: typeof Sunrise }[] = [
  { id: 'today', label: 'Today', Icon: Sunrise },
  { id: 'meetings', label: 'Meetings', Icon: CalendarDays },
  { id: 'read', label: 'Readings', Icon: BookOpen },
  { id: 'meditate', label: 'Meditate', Icon: Flower2 },
  { id: 'journal', label: 'Journal', Icon: NotebookPen },
];

function useTheme(choice: 'system' | 'light' | 'dark') {
  const [systemDark, setSystemDark] = useState(() => matchMedia('(prefers-color-scheme: dark)').matches);
  useEffect(() => {
    const q = matchMedia('(prefers-color-scheme: dark)');
    const on = () => setSystemDark(q.matches);
    q.addEventListener('change', on);
    return () => q.removeEventListener('change', on);
  }, []);
  const dark = choice === 'dark' || (choice === 'system' && systemDark);
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  }, [dark]);
  return dark;
}

export function App() {
  const s = useStore();
  const now = useNow();
  const dark = useTheme(s.settings.theme);
  const [tab, setTab] = useState<Tab>('today');
  const [page, setPage] = useState<ReadPage>('jft');
  const [openId, setOpenId] = useState<string | null>(null);
  const [spot, setSpot] = useState<Spot | null>(null);
  const [note, setNote] = useState<Note | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [helping, setHelping] = useState(false);
  const day = todayIso(now);
  useEffect(() => { if (s.ready) void loadLivingClean(); }, [day, s.ready]);

  const go = useCallback((t: Tab, p?: ReadPage) => {
    setOpenId(null);
    setHelping(false);
    setTab(t);
    if (p) setPage(p);
  }, []);
  const ui = useMemo<Ui>(() => ({
    go, openMeeting: setOpenId, openNote: setNote, play: setSession, help: () => setHelping(true),
  }), [go]);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    // Newer WebViews draw behind the status bar, so its icons follow our header (dark on Today and Meditate).
    // Older ones sit below it, over a window that follows the phone's own theme.
    const behind = parseFloat(getComputedStyle(document.querySelector('.probe')!).height) > 0;
    const light = behind ? dark || session !== null || tab === 'today' || tab === 'meditate' : matchMedia('(prefers-color-scheme: dark)').matches;
    void SystemBars.setStyle({ style: light ? SystemBarsStyle.Dark : SystemBarsStyle.Light }).catch(() => {});
  }, [dark, tab, session, s.ready]);

  useEffect(() => {
    const handles = [
      Native.addListener('resume', () => void resume()),
      // The journal locks again as soon as the app is put aside.
      Native.addListener('pause', () => { if (getState().settings.lock) setUnlocked(false); }),
      Native.addListener('backButton', () => {
        if (goBack()) return;
        setTab((t) => {
          if (t === 'today') void Native.exitApp();
          return 'today';
        });
      }),
      LocalNotifications.addListener('localNotificationActionPerformed', ({ notification }) => {
        const extra = notification.extra as { meeting?: string; tab?: Tab } | undefined;
        if (extra?.meeting) {
          setTab('meetings');
          setOpenId(extra.meeting);
        } else if (extra?.tab) {
          go(extra.tab);
        }
      }),
    ];
    return () => handles.forEach((h) => void h.then((x) => x.remove()));
  }, [go]);

  const open = s.meetings.find((m) => m.id === openId);
  if (!s.ready) return <div className="app"><i className="probe" /></div>;

  return (
    <UiContext.Provider value={ui}>
    <div className="app">
      <i className="probe" aria-hidden />
      <main className="screen" key={tab === 'read' ? page : tab}>
        {tab === 'today' && <Today now={now} />}
        {tab === 'meetings' && <Meetings now={now} dark={dark} spot={spot} setSpot={setSpot} />}
        {tab === 'read' && <Read now={now} page={page} setPage={setPage} />}
        {tab === 'meditate' && <Meditate now={now} />}
        {tab === 'journal' && <Journal now={now} />}
        {tab === 'settings' && <SettingsScreen now={now} />}
      </main>
      <nav className="tabs" aria-label="Main">
        {TABS.map(({ id, label, Icon }) => (
          <button key={id} aria-current={tab === id ? 'page' : undefined} onClick={() => go(id)}>
            <Icon size={22} strokeWidth={tab === id ? 2.4 : 1.8} aria-hidden />
            <span>{label}</span>
          </button>
        ))}
      </nav>
      {helping && <HelpSheet now={now} onClose={() => setHelping(false)} />}
      {open && <MeetingSheet meeting={open} now={now} onClose={() => setOpenId(null)} />}
      {session && <Player key={session.id} session={session} onClose={() => setSession(null)} />}
      {note && <NoteEditor key={note.id} note={note} onClose={() => setNote(null)} />}
      {!s.welcomed && <Welcome />}
      <div className="toast-area" role="status" aria-live="polite">
        {s.toast && <div className="toast" key={s.toast.id}>{s.toast.text}{s.toast.undo && <button onClick={() => { s.toast?.undo?.(); clearToast(); }}>Undo</button>}</div>}
      </div>
    </div>
    </UiContext.Provider>
  );
}
