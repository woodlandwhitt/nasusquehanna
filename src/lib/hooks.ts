import { useEffect, useRef, useState } from 'react';
import { Geolocation } from '@capacitor/geolocation';

/** The current time, refreshed often enough for "In 12 min" to stay right. */
export function useNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const tick = () => setNow(new Date());
    const timer = setInterval(tick, 20_000);
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', tick);
    };
  }, []);
  return now;
}

const backStack: { run: () => void }[] = [];
/** Lets the Android back button close whatever opened last. */
export function useBack(run: () => void) {
  const latest = useRef(run);
  latest.current = run;
  useEffect(() => {
    const entry = { run: () => latest.current() };
    backStack.push(entry);
    return () => {
      backStack.splice(backStack.indexOf(entry), 1);
    };
  }, []);
}
export function goBack(): boolean {
  const top = backStack.at(-1);
  top?.run();
  return Boolean(top);
}

export interface Spot {
  lat: number;
  lng: number;
}
/** Asks only when the person taps something that needs it. The position never leaves the phone. */
export async function locate(): Promise<Spot | null> {
  try {
    const { coords } = await Geolocation.getCurrentPosition({ enableHighAccuracy: false, timeout: 12_000, maximumAge: 300_000 });
    return { lat: coords.latitude, lng: coords.longitude };
  } catch {
    return null;
  }
}
