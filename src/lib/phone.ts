import { Capacitor, registerPlugin } from '@capacitor/core';

/** Small Android features in PhoneExtrasPlugin.java. */
interface PhoneExtras {
  unlock(o: { title: string }): Promise<{ ok: boolean }>;
  canLock(): Promise<{ ok: boolean }>;
  hideFromRecents(o: { on: boolean }): Promise<void>;
  keepAwake(o: { on: boolean }): Promise<void>;
  speak(o: { text: string }): Promise<{ ok: boolean }>;
  hush(): Promise<void>;
}
const native = registerPlugin<PhoneExtras>('PhoneExtras');
const onPhone = () => Capacitor.isNativePlatform();
const quiet = (p: Promise<unknown>) => void p.catch((e) => console.warn('PhoneExtras', e));

/** Fingerprint, face or the phone's own PIN. */
export async function unlockWithPhone(title: string): Promise<boolean> {
  if (!onPhone()) return true;
  return (await native.unlock({ title }).catch(() => ({ ok: false }))).ok;
}
export async function phoneHasLock(): Promise<boolean> {
  if (!onPhone()) return true;
  return (await native.canLock().catch(() => ({ ok: false }))).ok;
}
export const hideFromRecents = (on: boolean) => { if (onPhone()) quiet(native.hideFromRecents({ on })); };
export const keepAwake = (on: boolean) => { if (onPhone()) quiet(native.keepAwake({ on })); };

/** Returns false when the phone has no voice installed. */
export async function speak(text: string): Promise<boolean> {
  if (onPhone()) return (await native.speak({ text }).catch(() => ({ ok: false }))).ok;
  if (!('speechSynthesis' in window)) return false;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.rate = 0.85;
  speechSynthesis.speak(u);
  return true;
}
export const hush = () => {
  if (onPhone()) quiet(native.hush());
  else if ('speechSynthesis' in window) speechSynthesis.cancel();
};
