/** Background sounds and the bell, made on the phone so they work offline. */
export type SoundId = 'none' | 'river' | 'rain' | 'bay' | 'night';
export const SOUNDS: { id: SoundId; label: string }[] = [
  { id: 'none', label: 'No sound' },
  { id: 'river', label: 'River' },
  { id: 'rain', label: 'Rain' },
  { id: 'bay', label: 'Bay waves' },
  { id: 'night', label: 'Summer night' },
];

let ctx: AudioContext | null = null;
let stopCurrent: (() => void) | null = null;

/** Must first run from a tap, or the phone keeps audio silent. */
function audio(): AudioContext | null {
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function noise(a: AudioContext, brown: boolean): AudioBufferSourceNode {
  const seconds = 8;
  const buffer = a.createBuffer(1, a.sampleRate * seconds, a.sampleRate);
  const d = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < d.length; i++) {
    const w = Math.random() * 2 - 1;
    last = (last + 0.02 * w) / 1.02;
    d[i] = brown ? last * 3.5 : w;
  }
  // Blend the end into the start so the loop has no click.
  const fade = Math.floor(a.sampleRate * 0.5);
  for (let i = 0; i < fade; i++) {
    const k = i / fade;
    d[d.length - fade + i] = d[d.length - fade + i] * (1 - k) + d[i] * k;
  }
  const src = a.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  src.loopStart = 0.5;
  return src;
}

function filter(a: AudioContext, type: BiquadFilterType, frequency: number, q = 0.7) {
  const f = a.createBiquadFilter();
  f.type = type;
  f.frequency.value = frequency;
  f.Q.value = q;
  return f;
}

export function playSound(id: SoundId) {
  stopCurrent?.();
  stopCurrent = null;
  if (id === 'none') return;
  const a = audio();
  if (!a) return;
  const out = a.createGain();
  out.gain.value = 0;
  out.gain.linearRampToValueAtTime(1, a.currentTime + 2);
  out.connect(a.destination);
  const sources: AudioScheduledSourceNode[] = [];
  const start = (n: AudioScheduledSourceNode) => { n.start(); sources.push(n); };
  const layer = (brown: boolean, filters: BiquadFilterNode[], level: number) => {
    const src = noise(a, brown);
    const g = a.createGain();
    g.gain.value = level;
    let node: AudioNode = src;
    for (const f of filters) { node.connect(f); node = f; }
    node.connect(g).connect(out);
    start(src);
    return g;
  };
  const sway = (target: AudioParam, seconds: number, depth: number) => {
    const lfo = a.createOscillator();
    const g = a.createGain();
    lfo.frequency.value = 1 / seconds;
    g.gain.value = depth;
    lfo.connect(g).connect(target);
    start(lfo);
  };

  if (id === 'river') {
    layer(true, [filter(a, 'lowpass', 600)], 0.5);
    const ripple = layer(false, [filter(a, 'bandpass', 1400, 0.8)], 0.035);
    sway(ripple.gain, 7, 0.015);
    sway(ripple.gain, 2.3, 0.008);
  } else if (id === 'rain') {
    layer(false, [filter(a, 'highpass', 900), filter(a, 'lowpass', 7000)], 0.07);
    layer(true, [filter(a, 'lowpass', 300)], 0.25);
  } else if (id === 'bay') {
    const wash = layer(true, [filter(a, 'lowpass', 900)], 0.4);
    sway(wash.gain, 9, 0.3);
    const foam = layer(false, [filter(a, 'highpass', 1800)], 0.012);
    sway(foam.gain, 9, 0.011);
  } else {
    layer(true, [filter(a, 'lowpass', 240)], 0.3);
    for (const [hz, rate, level] of [[4300, 0.42, 0.012], [4650, 0.55, 0.008]]) {
      const tone = a.createOscillator();
      const trill = a.createGain();
      const chirp = a.createGain();
      tone.frequency.value = hz;
      trill.gain.value = 0.5;
      chirp.gain.value = level / 2;
      sway(trill.gain, 1 / 28, 0.5);
      sway(chirp.gain, 1 / rate, level / 2);
      tone.connect(trill).connect(chirp).connect(out);
      start(tone);
    }
  }
  stopCurrent = () => {
    out.gain.cancelScheduledValues(a.currentTime);
    out.gain.setValueAtTime(out.gain.value, a.currentTime);
    out.gain.linearRampToValueAtTime(0, a.currentTime + 1.2);
    sources.forEach((s) => s.stop(a.currentTime + 1.3));
  };
}

export function bell() {
  const a = audio();
  if (!a) return;
  for (const [ratio, level, seconds] of [[1, 0.16, 6], [2.01, 0.07, 4], [2.98, 0.04, 2.6], [5.1, 0.015, 1.2]]) {
    const o = a.createOscillator();
    const g = a.createGain();
    o.frequency.value = 396 * ratio;
    g.gain.setValueAtTime(0, a.currentTime);
    g.gain.linearRampToValueAtTime(level, a.currentTime + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + seconds);
    o.connect(g).connect(a.destination);
    o.start();
    o.stop(a.currentTime + seconds);
  }
}
