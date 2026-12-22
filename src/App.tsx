import { useCallback, useEffect, useState } from 'react';
import { App as Native } from '@capacitor/app';
import { Capacitor, SystemBars, SystemBarsStyle } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { BookOpen, CalendarDays, Map as MapIcon, Settings as Cog, Sunrise } from 'lucide-react';
import { goBack, useNow, type Spot } from './lib/hooks';
import { resume, useStore, type ReadingKey } from './lib/store';
import { MeetingSheet } from './components/MeetingSheet';
import { Welcome } from './components/Welcome';
import { Today } from './screens/Today';
import { Meetings } from './screens/Meetings';
import { MapScreen } from './screens/MapScreen';
import { Read } from './screens/Read';
import { SettingsScreen } from './screens/SettingsScreen';

export type Tab = 'today' | 'meetings' | 'map' | 'read' | 'settings';
export type ReadPage = ReadingKey | 'meditation';

const TABS: { id: Tab; label: string; Icon: typeof Cog }[] = [
  { id: 'today', label: 'Today', Icon: Sunrise },
  { id: 'meetings', label: 'Meetings', Icon: CalendarDays },
  { id: 'map', label: 'Map', Icon: MapIcon },
  { id: 'read', label: 'Readings', Icon: BookOpen },
  { id: 'settings', label: 'Settings', Icon: Cog },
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
  const [mapVisited, setMapVisited] = useState(false);

  const go = useCallback((t: Tab, p?: ReadPage) => {
    setOpenId(null);
    setTab(t);
    if (p) setPage(p);
    if (t === 'map') setMapVisited(true);
  }, []);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    // Newer WebViews draw behind the status bar, so its icons follow our header (always dark on Today).
    // Older ones sit below it, over a window that follows the phone's own theme.
    const behind = parseFloat(getComputedStyle(document.querySelector('.probe')!).height) > 0;
    const light = behind ? dark || tab === 'today' : matchMedia('(prefers-color-scheme: dark)').matches;
    void SystemBars.setStyle({ style: light ? SystemBarsStyle.Dark : SystemBarsStyle.Light }).catch(() => {});
  }, [dark, tab, s.ready]);

  useEffect(() => {
    const handles = [
      Native.addListener('resume', () => void resume()),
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
    <div className="app">
      <i className="probe" aria-hidden />
      <main className="screen" key={tab === 'map' ? 'map' : 'page'}>
        {tab === 'today' && <Today now={now} onOpen={setOpenId} go={go} />}
        {tab === 'meetings' && <Meetings now={now} spot={spot} setSpot={setSpot} onOpen={setOpenId} />}
        {tab === 'read' && <Read now={now} page={page} setPage={setPage} />}
        {tab === 'settings' && <SettingsScreen now={now} />}
      </main>
      {mapVisited && (
        <div className="map-layer" hidden={tab !== 'map'}>
          <MapScreen active={tab === 'map'} now={now} dark={dark} spot={spot} setSpot={setSpot} onOpen={setOpenId} />
        </div>
      )}
      <nav className="tabs" aria-label="Main">
        {TABS.map(({ id, label, Icon }) => (
          <button key={id} aria-current={tab === id ? 'page' : undefined} onClick={() => go(id)}>
            <Icon size={22} strokeWidth={tab === id ? 2.4 : 1.8} aria-hidden />
            <span>{label}</span>
          </button>
        ))}
      </nav>
      {open && <MeetingSheet meeting={open} now={now} onClose={() => setOpenId(null)} />}
      {!s.welcomed && <Welcome />}
      <div className="toast-area" role="status" aria-live="polite">
        {s.toast && <div className="toast" key={s.toast.id}>{s.toast.text}</div>}
      </div>
    </div>
  );
}
