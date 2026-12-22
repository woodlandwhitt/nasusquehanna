import { useEffect, useRef, useState } from 'react';
import { Pause, Play, Volume2, VolumeX, X } from 'lucide-react';
import { SwitchRow } from './Switch';
import { todayIso } from '../lib/clean';
import { useBack } from '../lib/hooks';
import { blankNote } from '../lib/journal';
import { hush, keepAwake, speak } from '../lib/phone';
import { PHASE_TEXT, breathAt, stepAt, type Session } from '../lib/sessions';
import { SOUNDS, bell, playSound } from '../lib/sound';
import { addSitting, toast, updateSettings, useStore } from '../lib/store';
import { useUi } from '../lib/ui';

type Stage = 'setup' | 'run' | 'done';

export function Player({ session: s, onClose }: { session: Session; onClose: () => void }) {
  const { settings } = useStore();
  const ui = useUi();
  const [stage, setStage] = useState<Stage>('setup');
  const [minutes, setMinutes] = useState(s.lengths[s.usual]);
  const [elapsed, setElapsed] = useState(0);
  const [paused, setPaused] = useState(false);
  const [sat, setSat] = useState(0);
  const clock = useRef({ banked: 0, since: 0 });
  const total = minutes * 60;
  const speaks = s.steps.length > 0 || Boolean(s.breath);

  const read = () => clock.current.banked + (clock.current.since ? (Date.now() - clock.current.since) / 1000 : 0);
  const running = stage === 'run' && !paused;

  const finish = (full: boolean) => {
    const mins = full ? minutes : Math.floor(read() / 60);
    playSound('none');
    hush();
    if (full) bell();
    if (mins < 1) return onClose();
    void addSitting({ date: todayIso(), minutes: mins, title: s.title });
    setSat(mins);
    setStage('done');
  };

  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => {
      const e = read();
      setElapsed(e);
      if (e >= total) finish(true);
    }, 100);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, total]);
  useEffect(() => { keepAwake(stage === 'run'); }, [stage]);
  useEffect(() => () => { playSound('none'); hush(); keepAwake(false); }, []);

  const phase = s.breath ? breathAt(s.breath, elapsed) : null;
  const step = stepAt(s.steps.length, elapsed, total);
  // Says each step, or each part of the breath, once as it comes up.
  const line = phase ? PHASE_TEXT[phase.name] : (s.steps[step] ?? '');
  const cue = phase ? phase.index : step;
  useEffect(() => {
    if (!running || !settings.voice || !line) return;
    void speak(line).then((ok) => {
      if (!ok) {
        toast('This phone has no voice installed. You can still read along.');
        void updateSettings({ voice: false });
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cue, running, settings.voice]);

  const begin = () => {
    clock.current = { banked: 0, since: Date.now() };
    setElapsed(0);
    setPaused(false);
    setStage('run');
    bell();
    playSound(settings.sound);
  };
  const toggle = () => {
    if (paused) {
      clock.current.since = Date.now();
      playSound(settings.sound);
    } else {
      clock.current = { banked: read(), since: 0 };
      playSound('none');
      hush();
    }
    setPaused(!paused);
  };
  const leave = () => (stage === 'run' ? finish(false) : onClose());
  useBack(leave);

  const left = Math.max(0, Math.ceil(total - elapsed));
  const grown = phase && (phase.name === 'in' || phase.name === 'hold');
  return (
    <div className={`full player ${stage}`} role="dialog" aria-modal="true" aria-label={s.title}>
      <Scene progress={stage === 'done' ? 1 : stage === 'setup' ? 0.45 : elapsed / total} still={Boolean(s.breath) && stage === 'run'} moving={running} />
      <header className="full-bar">
        <button className="icon-btn" aria-label={stage === 'run' ? 'End' : 'Close'} onClick={leave}><X size={24} aria-hidden /></button>
        <span className="grow">{stage === 'run' ? s.title : ''}</span>
        {stage === 'run' && speaks && (
          <button className="icon-btn" aria-pressed={settings.voice} aria-label="Voice" onClick={() => { if (settings.voice) hush(); void updateSettings({ voice: !settings.voice }); }}>
            {settings.voice ? <Volume2 size={22} aria-hidden /> : <VolumeX size={22} aria-hidden />}
          </button>
        )}
      </header>

      {stage === 'setup' && (
        <div className="player-body">
          <h1>{s.title}</h1>
          <p className="player-blurb">{s.blurb}</p>
          <h3>How long?</h3>
          <div className="chips">{s.lengths.map((n) => <button key={n} aria-pressed={n === minutes} onClick={() => setMinutes(n)}>{n} min</button>)}</div>
          <h3>Background sound</h3>
          <div className="chips">{SOUNDS.map((x) => <button key={x.id} aria-pressed={settings.sound === x.id} onClick={() => { void updateSettings({ sound: x.id }); playSound(x.id); }}>{x.label}</button>)}</div>
          {speaks && <SwitchRow label="Voice" hint="Reads it to you, so you can close your eyes" on={settings.voice} onChange={(voice) => void updateSettings({ voice })} />}
          <button className="btn lamp wide" onClick={begin}>Begin</button>
        </div>
      )}

      {stage === 'run' && (
        <>
          <div className="player-main">
            {phase ? (
              <div className="orb">
                <i className={grown ? 'big' : ''} style={{ transitionDuration: phase.name === 'in' || phase.name === 'out' ? `${phase.length}s` : '0s' }} />
                <div><b>{PHASE_TEXT[phase.name]}</b><span>{phase.left}</span></div>
              </div>
            ) : (
              <p className="spoken" key={step}>{s.steps[step]}</p>
            )}
          </div>
          <footer className="player-foot">
            <span className="time-left" aria-label="Time left">{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</span>
            <button className="btn lamp" onClick={toggle}>{paused ? <Play size={20} fill="currentColor" aria-hidden /> : <Pause size={20} fill="currentColor" aria-hidden />}{paused ? 'Resume' : 'Pause'}</button>
          </footer>
        </>
      )}

      {stage === 'done' && (
        <div className="player-body">
          <h1>{sat} {sat === 1 ? 'minute' : 'minutes'}</h1>
          <p className="player-blurb">Take a second before you get up. How is it in there?</p>
          <button className="btn lamp wide" onClick={onClose}>Done</button>
          <button className="btn wide ghost" onClick={() => { onClose(); ui.openNote(blankNote({ prompt: `After ${s.title.toLowerCase()}: what did I notice?` })); }}>Write about it</button>
        </div>
      )}
    </div>
  );
}

/** The river at the end of the day. The sun reaches the water when the time is up. */
function Scene({ progress, still, moving }: { progress: number; still: boolean; moving: boolean }) {
  const y = 40 + Math.min(1, progress) * 150;
  return (
    <svg className={`scene${still ? ' still' : ''}${moving ? ' moving' : ''}`} viewBox="0 0 390 300" preserveAspectRatio="xMidYMax slice" aria-hidden>
      <circle cx="284" cy={y} r="34" className="w-lamp" />
      <path d="M0 176 C 60 150, 120 158, 180 170 S 320 150, 390 168 V300 H0 Z" className="hill" />
      <path d="M-10 172 H400 M-10 172 L25 138 L60 172 L95 138 L130 172 L165 138 L200 172 L235 138 L270 172 L305 138 L340 172 L375 138 L410 172 M25 138 H375 M60 172 V230 M200 172 V230 M340 172 V230" className="span" />
      <g className="drift slow"><path d="M-200 206 C -150 198, -100 214, -50 206 S 50 198, 100 206 S 200 214, 250 206 S 350 198, 400 206 S 500 214, 600 206 V300 H-200 Z" className="water-1" /></g>
      <g className="drift"><path d="M-200 236 C -140 226, -90 246, -30 236 S 80 226, 130 236 S 240 246, 290 236 S 400 226, 450 236 S 550 246, 600 236 V300 H-200 Z" className="water-2" /></g>
    </svg>
  );
}
