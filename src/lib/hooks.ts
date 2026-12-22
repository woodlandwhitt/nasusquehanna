import { useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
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
/**
 * Asks only when the person taps something that needs it. The position never leaves the phone.
 * Tries the quick, rough fix first and falls back to GPS. Returns a message to show when neither works.
 */
export async function locate(): Promise<Spot | string> {
  try {
    if (Capacitor.isNativePlatform()) {
      let allowed = await Geolocation.checkPermissions();
      if (allowed.coarseLocation !== 'granted') allowed = await Geolocation.requestPermissions();
      if (allowed.coarseLocation !== 'granted') return 'Allow location for this app in Android settings to use this.';
    }
  } catch {
    return 'Location is turned off on this phone.';
  }
  for (const enableHighAccuracy of [false, true]) {
    try {
      const { coords } = await Geolocation.getCurrentPosition({ enableHighAccuracy, timeout: enableHighAccuracy ? 15_000 : 5_000, maximumAge: 300_000 });
      return { lat: coords.latitude, lng: coords.longitude };
    } catch {
      // Try the other way before giving up.
    }
  }
  return 'Could not find your location. Try again near a window or outside.';
}
