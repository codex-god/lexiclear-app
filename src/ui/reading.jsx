// The timed read: a stopwatch for one complete read of the passage, the words the reader missed, and a sparkline
// of the reader's own saved sessions (words per minute), all kept on this device.
import React, { useEffect, useRef, useState } from 'react';
import { Timer, Play, Square, Save, X, Minus, Plus, History, TrendingUp, CircleCheck } from 'lucide-react';
import { Part } from '../part_slot.jsx';
import { SlidingNumber } from '../parts/mix3-motion-sliding-number/components/core/sliding-number';

export const SESSION_KEY = 'lexiclear.reading.v1';
export function loadSessions() {
  try { const data = JSON.parse(localStorage.getItem(SESSION_KEY) || '[]'); return Array.isArray(data) ? data : []; } catch { return []; }
}
export const wpm = s => Math.round(s.words / Math.max(1, s.seconds) * 60);
export const missedPct = s => (s.words ? 100 * s.count / s.words : 0);

function Spark({ sessions }) {
  const last = sessions.slice(-12);
  const W = 176, H = 46, P = 5;
  const v = last.map(wpm);
  const lo = Math.min(...v), hi = Math.max(...v);
  const span = Math.max(1, hi - lo);
  const x = i => (last.length === 1 ? W / 2 : P + i * (W - 2 * P) / (last.length - 1));
  const y = n => H - 13 - (n - lo) / span * (H - 22);
  const d = v.map((n, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(n).toFixed(1)}`).join(' ');
  return <svg className="spark" viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img" aria-label={`Words per minute over the last ${last.length} saved sessions: ${v.join(', ')}`}>
    {last.map((s, i) => <rect key={i} x={x(i) - 2} width="4" rx="1" y={H - 4 - Math.min(10, missedPct(s) / 2)} height={Math.max(1, Math.min(10, missedPct(s) / 2))} className="spark__miss" />)}
    {last.length > 1 && <path d={d} pathLength="400" className="spark__line" />}
    {v.map((n, i) => <circle key={i} cx={x(i)} cy={y(n)} r={i === v.length - 1 ? 3.6 : 2.2} className={i === v.length - 1 ? 'spark__dot spark__dot--last' : 'spark__dot'} />)}
  </svg>;
}

export function ReadingLog({ source, words, sessions, onSave }) {
  const [start, setStart] = useState(null);
  const [now, setNow] = useState(0);
  const [elapsed, setElapsed] = useState(null);
  const [errors, setErrors] = useState(0);
  const [notice, setNotice] = useState('');
  const tick = useRef(0);
  useEffect(() => {
    if (start === null) return undefined;
    const step = () => { setNow(performance.now()); tick.current = requestAnimationFrame(step); };
    tick.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(tick.current);
  }, [start]);
  const seconds = start !== null ? Math.max(0, Math.floor((now - start) / 1000)) : elapsed ?? 0;
  const mine = sessions.filter(s => s.source === source);
  const latest = sessions.at(-1);
  const running = start !== null;

  function begin() { setNotice(''); setErrors(0); setElapsed(null); const t = performance.now(); setNow(t); setStart(t); }
  function stop() { setElapsed(Math.max(1, Math.round((performance.now() - start) / 1000))); setStart(null); }
  function save(e) {
    e.preventDefault();
    const count = Number(errors);
    if (elapsed == null || !Number.isInteger(count) || count < 0 || count > words) return;
    const ok = onSave({ at: Date.now(), source, words, count, seconds: elapsed });
    setElapsed(null);
    setNotice(ok ? 'Saved on this device.' : 'Saved for this visit only.');
  }

  return <section className={`card timer${running ? ' is-running' : ''}`} id="timed" aria-labelledby="timer-title" data-live>
    <header className="card__head">
      <span className="tile tile--sounds"><Timer size={22} strokeWidth={2} aria-hidden="true" /></span>
      <div className="card__titles">
        <h2 id="timer-title" className="card__title">Timed read</h2>
        <p className="card__sub">Time one full read of the passage, then count the words missed.</p>
      </div>
    </header>
    <div className="timer__body">
      <div className="timer__clock">
        <span className="rec-dot" aria-hidden="true" />
        <Part id="mix3-motion-sliding-number" role="result display" className="timer__digits">
          <span className="sr-only">{Math.floor(seconds / 60)} minutes {seconds % 60} seconds</span>
          <span aria-hidden="true" className="timer__face">
            <SlidingNumber value={Math.floor(seconds / 60)} padStart />
            <span className="timer__colon">:</span>
            <SlidingNumber value={seconds % 60} padStart />
          </span>
        </Part>
      </div>
      <form className="timer__controls" onSubmit={save}>
        {start === null && elapsed === null && <button type="button" className="btn btn--rec" onClick={begin} disabled={!words}><Play size={18} strokeWidth={2.4} aria-hidden="true" />Start timed read</button>}
        {running && <button type="button" className="btn btn--stop" onClick={stop}><Square size={16} strokeWidth={2.6} fill="currentColor" aria-hidden="true" />Stop</button>}
        {running && <span className="timer__hint" role="status"><span className="pulse" aria-hidden="true" />Reading {words} words</span>}
        {elapsed !== null && <>
          <label className="missed">Words missed
            <span className="stepper">
              <button type="button" aria-label="One fewer" onClick={() => setErrors(n => Math.max(0, Number(n) - 1))}><Minus size={18} strokeWidth={2.4} aria-hidden="true" /></button>
              <input type="number" min="0" max={words} step="1" required value={errors} onChange={e => setErrors(e.target.value)} />
              <button type="button" aria-label="One more" onClick={() => setErrors(n => Math.min(words, Number(n) + 1))}><Plus size={18} strokeWidth={2.4} aria-hidden="true" /></button>
            </span>
          </label>
          <button type="submit" className="btn btn--primary"><Save size={18} strokeWidth={2.2} aria-hidden="true" />Save read</button>
          <button type="button" className="btn btn--ghost" onClick={() => setElapsed(null)}><X size={18} strokeWidth={2.2} aria-hidden="true" />Discard</button>
        </>}
      </form>
      <div className="timer__stats">
        {sessions.length > 1 && <Spark sessions={sessions} />}
        <div className="timer__nums">
          {latest ? <>
            <span><TrendingUp size={17} aria-hidden="true" className="t-brand" /><b>{wpm(latest)}</b>wpm</span>
            <span><b>{latest.count}</b>missed</span>
            <span className={`timer__sub${notice ? ' timer__sub--ok' : ''}`}>{notice ? <CircleCheck size={16} aria-hidden="true" /> : <History size={16} aria-hidden="true" />}{notice || `Last of ${sessions.length} ${sessions.length === 1 ? 'read' : 'reads'}${mine.length ? `, ${mine.length} of this text` : ''}`}</span>
          </> : <>
            <span className="timer__big"><History size={18} aria-hidden="true" /><b>0</b>reads saved</span>
            <span className="timer__sub">On this device only</span>
          </>}
        </div>
      </div>
    </div>
    <p className="sr-only" role="status">{notice}</p>
  </section>;
}
