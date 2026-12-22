import { useEffect, useMemo, useRef, useState } from 'react';
import * as maplibre from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import 'maplibre-gl/dist/maplibre-gl.css';
import { LocateFixed } from 'lucide-react';
import { MeetingRow } from '../components/MeetingRow';
import { Sheet } from '../components/Sheet';
import { MAP_STYLE } from '../lib/config';
import { locate, type Spot } from '../lib/hooks';
import { isLive } from '../lib/time';
import { toast, useStore } from '../lib/store';
import { useUi } from '../lib/ui';
import type { Meeting } from '../lib/types';

maplibre.setWorkerUrl(workerUrl);

interface Place { key: string; lat: number; lng: number; meetings: Meeting[] }

/** Puts meetings at the same building (within about 100 m) on one marker. */
function group(meetings: Meeting[]): Place[] {
  const places: Place[] = [];
  for (const m of meetings) {
    if (m.lat === null || m.lng === null || !m.inPerson) continue;
    const near = places.find((p) => Math.abs(p.lat - m.lat!) < 0.0009 && Math.abs(p.lng - m.lng!) < 0.0012);
    if (near) near.meetings.push(m);
    else places.push({ key: m.id, lat: m.lat, lng: m.lng, meetings: [m] });
  }
  return places;
}

type StyleJson = { layers: { id: string; type: string; paint?: Record<string, unknown> }[] };
/** Recolours the water and land so the river stands out and matches the app. */
async function loadStyle(dark: boolean): Promise<maplibre.StyleSpecification> {
  const res = await fetch(dark ? MAP_STYLE.dark : MAP_STYLE.light);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const style = (await res.json()) as StyleJson;
  const c = dark ? { land: '#0F2A33', water: '#1A5666', park: '#13353B' } : { land: '#F4F7F6', water: '#9CD0D8', park: '#E1ECE4' };
  for (const l of style.layers) {
    if (l.id === 'background') l.paint = { ...l.paint, 'background-color': c.land };
    if (l.id === 'water' && l.type === 'fill') l.paint = { ...l.paint, 'fill-color': c.water };
    if (l.id === 'park' && l.type === 'fill') l.paint = { ...l.paint, 'fill-color': c.park };
    if (l.id === 'waterway' && l.type === 'line') l.paint = { ...l.paint, 'line-color': c.water };
  }
  return style as unknown as maplibre.StyleSpecification;
}

/** Where the map was left, so it comes back to the same spot. */
let camera: { center: [number, number]; zoom: number } | null = null;
/** Once someone moves the map themselves, it only reframes when nothing would be showing. */
let moved = false;

interface Props {
  meetings: Meeting[];
  now: Date;
  dark: boolean;
  spot: Spot | null;
  setSpot: (s: Spot | null) => void;
}

export function MapScreen({ meetings, now, dark, spot, setSpot }: Props) {
  const { saved } = useStore();
  const { openMeeting: onOpen } = useUi();
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<maplibre.Map | null>(null);
  const [place, setPlace] = useState<Place | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [finding, setFinding] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const places = useMemo(() => group(meetings), [meetings.map((m) => m.id).join()]); // eslint-disable-line react-hooks/exhaustive-deps
  // Redraw pins when one starts or ends, not on every tick of the clock.
  const liveKey = places.map((p) => (p.meetings.some((m) => isLive(m, now)) ? 1 : 0)).join('');

  useEffect(() => {
    let stop = false;
    setStatus('loading');
    loadStyle(dark)
      .then((style) => {
        if (stop || !box.current) return;
        if (map.current) map.current.setStyle(style);
        else {
          map.current = new maplibre.Map({
            container: box.current, style, center: camera?.center ?? [-76.08, 39.57], zoom: camera?.zoom ?? 9.2, minZoom: 6, maxZoom: 18,
            attributionControl: { compact: true }, dragRotate: false, pitchWithRotate: false, touchPitch: false,
          });
          map.current.touchZoomRotate.disableRotation();
          const m = map.current;
          m.on('moveend', (e) => { if (e.originalEvent) moved = true; camera = { center: m.getCenter().toArray(), zoom: m.getZoom() }; });
        }
        setStatus('ready');
      })
      .catch((e) => {
        console.warn('Map style failed', e);
        if (!stop) setStatus('error');
      });
    return () => { stop = true; };
  }, [dark, attempt]);

  useEffect(() => () => { map.current?.remove(); map.current = null; }, []);

  useEffect(() => {
    const m = map.current;
    if (!m || status !== 'ready') return;
    const markers = places.map((p) => {
      const el = document.createElement('button');
      const live = p.meetings.some((x) => isLive(x, now));
      el.className = `pin${live ? ' live' : ''}${p.meetings.some((x) => saved[x.id]) ? ' starred' : ''}`;
      el.textContent = String(p.meetings.length);
      const first = p.meetings[0];
      el.setAttribute('aria-label', `${first.venue || first.street || first.name}, ${first.town}. ${p.meetings.length} meetings`);
      el.addEventListener('click', (e) => { e.stopPropagation(); setPlace(p); });
      return new maplibre.Marker({ element: el, anchor: 'bottom' }).setLngLat([p.lng, p.lat]).addTo(m);
    });
    const view = m.getBounds();
    const inside = places.filter((p) => view.contains([p.lng, p.lat])).length;
    if (places.length && (!camera || inside === 0 || (!moved && inside < places.length))) {
      const b = new maplibre.LngLatBounds();
      places.forEach((p) => b.extend([p.lng, p.lat]));
      const first = !camera;
      m.fitBounds(b, { padding: { top: 60, bottom: 40, left: 40, right: 40 }, maxZoom: 12, animate: !first });
    }
    return () => markers.forEach((k) => k.remove());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [places, status, liveKey, saved]);

  useEffect(() => {
    const m = map.current;
    if (!m || !spot || status !== 'ready') return;
    const el = document.createElement('div');
    el.className = 'me';
    const marker = new maplibre.Marker({ element: el }).setLngLat([spot.lng, spot.lat]).addTo(m);
    return () => { marker.remove(); };
  }, [spot, status]);

  const findMe = async () => {
    setFinding(true);
    const at = await locate();
    setFinding(false);
    if (typeof at === 'string') return toast(at);
    setSpot(at);
    map.current?.easeTo({ center: [at.lng, at.lat], zoom: 11 });
  };

  const shownPlace = place && { ...place, meetings: [...place.meetings].sort((a, b) => a.day - b.day || a.start - b.start) };
  const head = shownPlace?.meetings[0];
  const venue = shownPlace?.meetings.find((m) => m.venue)?.venue;

  return (
    <div className="map-screen">
      <div className="map" ref={box} />
      <button className="btn locate" disabled={finding} onClick={() => void findMe()} aria-label="Show my location"><LocateFixed size={22} aria-hidden /></button>
      {status === 'ready' && places.length === 0 && <p className="map-error">No meetings to show. Try another day or fewer filters.</p>}
      {status === 'error' && (
        <div className="map-error">
          <p>The map needs an internet connection. The list still works without one.</p>
          <button className="btn primary" onClick={() => setAttempt((n) => n + 1)}>Try again</button>
        </div>
      )}
      {shownPlace && head && (
        <Sheet title={venue || head.street || head.name} onClose={() => setPlace(null)}>
          <p className="where">{[venue && head.street, head.town].filter(Boolean).join(', ')}</p>
          <ul className="rows flush">
            {shownPlace.meetings.map((m) => <MeetingRow key={m.id} m={m} now={now} showDay onOpen={(id) => { setPlace(null); onOpen(id); }} />)}
          </ul>
        </Sheet>
      )}
    </div>
  );
}
