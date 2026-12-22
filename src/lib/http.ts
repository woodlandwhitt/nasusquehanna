import { Capacitor, CapacitorHttp } from '@capacitor/core';

const TIMEOUT = 20_000;

/** Goes through native HTTP on the phone, because these sites don't allow cross-origin reads. */
export async function getJson(url: string): Promise<unknown> {
  if (!Capacitor.isNativePlatform()) {
    const r = await fetch(url);
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.json();
  }
  const r = await CapacitorHttp.get({ url, responseType: 'json', connectTimeout: TIMEOUT, readTimeout: TIMEOUT });
  if (r.status !== 200) throw new Error(`HTTP ${r.status}`);
  return typeof r.data === 'string' ? JSON.parse(r.data) : r.data;
}

/** A page the background checker saved: its content type and its bytes in base64. */
export const decodeSaved = (p: { type: string; body: string }) =>
  decode(Uint8Array.from(atob(p.body), (c) => c.charCodeAt(0)), p.type);

export async function getHtml(url: string): Promise<string> {
  if (!Capacitor.isNativePlatform()) {
    const r = await fetch(url);
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return decode(new Uint8Array(await r.arrayBuffer()), r.headers.get('content-type') ?? '');
  }
  const r = await CapacitorHttp.get({ url, responseType: 'arraybuffer', connectTimeout: TIMEOUT, readTimeout: TIMEOUT });
  if (r.status !== 200) throw new Error(`HTTP ${r.status}`);
  const bytes = Uint8Array.from(atob(String(r.data).replace(/\s/g, '')), (c) => c.charCodeAt(0));
  const type = Object.entries(r.headers ?? {}).find(([k]) => k.toLowerCase() === 'content-type')?.[1] ?? '';
  return decode(bytes, type);
}

/** Honours the page's own charset; some NA pages are not UTF-8. */
export function decode(bytes: Uint8Array, contentType: string): string {
  const head = new TextDecoder('latin1').decode(bytes.slice(0, 2048));
  const charset = /charset=["']?([\w-]+)/i.exec(contentType)?.[1] ?? /charset=["']?([\w-]+)/i.exec(head)?.[1] ?? 'utf-8';
  try {
    return new TextDecoder(charset, { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder('windows-1252').decode(bytes);
  }
}
