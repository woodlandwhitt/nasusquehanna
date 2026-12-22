// Saves today's meeting list into the app so it works offline from the first launch.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const cfg = readFileSync(new URL('../src/lib/config.ts', import.meta.url), 'utf8');
const root = /BMLT_ROOT = '([^']+)'/.exec(cfg)[1];
const id = /SERVICE_BODY_ID = (\d+)/.exec(cfg)[1];
const url = `${root}client_interface/json/?switcher=GetSearchResults&services=${id}&recursive=1&get_used_formats=1&sort_keys=weekday_tinyint,start_time`;

try {
  const res = await fetch(url, { signal: AbortSignal.timeout(30_000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  if (!Array.isArray(data.meetings) || data.meetings.length === 0) throw new Error('the list came back empty');
  mkdirSync(new URL('../public', import.meta.url), { recursive: true });
  writeFileSync(new URL('../public/seed.json', import.meta.url), JSON.stringify(data));
  console.log(`Saved ${data.meetings.length} meetings and ${data.formats?.length ?? 0} formats`);
} catch (err) {
  // Not fatal: the app loads the live list itself when it opens.
  console.log(`::warning::Could not save a starter meeting list: ${err.message}`);
}
