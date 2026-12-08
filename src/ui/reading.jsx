// The timed read: a stopwatch for one complete read of the passage, the words the reader missed, and a sparkline
// of the reader's own saved sessions (words per minute), all kept on this device.
import React, { useEffect, useRef, useState } from 'react';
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
  const W = 168, H = 40, P = 4;
  if (!last.length) {
    return <svg className="spark" viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img" aria-label="No saved sessions on this device">
      <line x1={P} x2={W - P} y1={H - 10} y2={H - 10} className="spark__base" />
      {[0, 1, 2, 3, 4, 5].map(i => <circle key={i} cx={P + i * (W - 2 * P) / 5} cy={H - 10} r="1.6" className="spark__tick" />)}
    </svg>;
  }
  const v = last.map(wpm);
  const lo = Math.min(...v), hi = Math.max(...v);
  const span = Math.max(1, hi - lo);
  const x = i => (last.length === 1 ? W / 2 : P + i * (W - 2 * P) / (last.length - 1));
  const y = n => H - 12 - (n - lo) / span * (H - 20);
  const d = v.map((n, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(n).toFixed(1)}`).join(' ');
  return <svg className="spark" viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img" aria-label={`Words per minute over the last ${last.length} saved sessions: ${v.join(', ')}`}>
    {last.map((s, i) => <rect key={i} x={x(i) - 2} width="4" y={H - 4 - Math.min(10, missedPct(s) / 2)} height={Math.max(1, Math.min(10, missedPct(s) / 2))} className="spark__miss" />)}
    {last.length > 1 && <path d={d} className="spark__line" />}
    {v.map((n, i) => <circle key={i} cx={x(i)} cy={y(n)} r={i === v.length - 1 ? 3 : 1.8} className={i === v.length - 1 ? 'spark__dot spark__dot--last' : 'spark__dot'} />)}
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

  return <section className="timer" aria-labelledby="timer-title" data-live>
    <div className="timer__clock">
      <h2 id="timer-title" className="mono timer__label">Timed read</h2>
      <Part id="mix3-motion-sliding-number" role="result display" className="timer__digits" >
        <span className="sr-only">{Math.floor(seconds / 60)} minutes {seconds % 60} seconds</span>
        <span aria-hidden="true" className="timer__face">
          <SlidingNumber value={Math.floor(seconds / 60)} padStart />
          <span className="timer__colon">:</span>
          <SlidingNumber value={seconds % 60} padStart />
        </span>
      </Part>
    </div>
    <form className="timer__controls" onSubmit={save}>
      {start === null && elapsed === null && <button type="button" className="btn btn--rec" onClick={begin} disabled={!words}><span className="rec" aria-hidden="true" />Start timed read</button>}
      {start !== null && <button type="button" className="btn btn--stop" onClick={stop}><span className="stopsq" aria-hidden="true" />Stop</button>}
      {start !== null && <span className="timer__hint" role="status">Reading {words} words</span>}
      {elapsed !== null && <>
        <label className="missed">Words missed
          <span className="stepper">
            <button type="button" aria-label="One fewer" onClick={() => setErrors(n => Math.max(0, Number(n) - 1))}>−</button>
            <input type="number" min="0" max={words} step="1" required value={errors} onChange={e => setErrors(e.target.value)} />
            <button type="button" aria-label="One more" onClick={() => setErrors(n => Math.min(words, Number(n) + 1))}>+</button>
          </span>
        </label>
        <button type="submit" className="btn btn--light">Save read</button>
        <button type="button" className="btn btn--ghost" onClick={() => setElapsed(null)}>Discard</button>
      </>}
    </form>
    <div className="timer__stats">
      {sessions.length > 1 && <Spark sessions={sessions} />}
      <div className="timer__nums">
        {latest ? <>
          <span><b>{wpm(latest)}</b>wpm</span>
          <span><b>{latest.count}</b>missed</span>
          <span className={`timer__sub${notice ? ' timer__sub--ok' : ''}`}>{notice || `Last of ${sessions.length} ${sessions.length === 1 ? 'read' : 'reads'}${mine.length ? `, ${mine.length} of this text` : ''}`}</span>
        </> : <>
          <span className="timer__big"><b>0</b>reads saved</span>
          <span className="timer__sub">On this device only</span>
        </>}
      </div>
    </div>
    <p className="sr-only" role="status">{notice}</p>
  </section>;
}
