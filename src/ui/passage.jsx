// The passage in the reader. Every flagged word gets a coral underline that sweeps in, ranked order first; its
// lookalike can be set small above it; the chosen word turns solid. Line focus holds one line in view and dims
// the rest, gliding from line to line with the pointer or the arrow keys.
import React, { useEffect, useMemo, useState } from 'react';

export function PassageText({ result, pair, practised, glosses, onSelect }) {
  const rank = useMemo(() => new Map(result.pairs.map((p, i) => [p.word, i])), [result.pairs]);
  const seen = new Set();
  let prev = 0;
  const chunks = result.tokens.flatMap(t => {
    if (!rank.has(t.word)) return [];
    const gap = result.text.slice(prev, t.at);
    prev = t.at + t.text.length;
    const r = rank.get(t.word);
    const p = result.pairs[r];
    const on = pair?.word === t.word;
    const done = practised.has(`${p.word} / ${p.neighbor}`);
    const first = !seen.has(t.word);
    seen.add(t.word);
    return [gap, <button className={`passage-word${on ? ' is-on' : ''}${done ? ' is-done' : ''}`} key={t.at} type="button" aria-pressed={on}
      style={{ '--d': `${320 + r * 120 + (first ? 0 : 60)}ms` }}
      aria-label={`${t.text}: looks like ${p.neighbor}. Compare the two words.`} onClick={() => onSelect(t.word)}>
      {glosses && <span className="gloss" aria-hidden="true">{p.neighbor}</span>}
      {t.text}
    </button>];
  });
  return <p className="passage-copy">{chunks}{result.text.slice(prev)}</p>;
}

export function Ruler({ on, host }) {
  const [top, setTop] = useState(null);
  const [lh, setLh] = useState(40);
  useEffect(() => {
    const el = host.current;
    if (!on || !el) return undefined;
    const copy = el.querySelector('.passage-copy');
    const measure = () => {
      const cs = copy ? getComputedStyle(copy) : null;
      const h = cs ? parseFloat(cs.lineHeight) : 40;
      setLh(Number.isFinite(h) ? h : 40);
      return { h: Number.isFinite(h) ? h : 40, base: copy ? copy.offsetTop : 0, lines: copy ? Math.max(1, Math.round(copy.offsetHeight / (Number.isFinite(h) ? h : 40))) : 1 };
    };
    let m = measure();
    setTop(t => t ?? m.base);
    const clamp = y => Math.max(m.base, Math.min(m.base + (m.lines - 1) * m.h, y));
    const move = e => {
      const r = el.getBoundingClientRect();
      const y = e.clientY - r.top - m.base;
      setTop(clamp(m.base + Math.max(0, Math.floor(y / m.h)) * m.h));
    };
    const key = e => {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      e.preventDefault();
      setTop(t => clamp((t ?? m.base) + (e.key === 'ArrowDown' ? m.h : -m.h)));
    };
    const ro = new ResizeObserver(() => { m = measure(); });
    ro.observe(el);
    if (copy) ro.observe(copy);
    el.addEventListener('pointermove', move);
    el.addEventListener('keydown', key);
    return () => { ro.disconnect(); el.removeEventListener('pointermove', move); el.removeEventListener('keydown', key); };
  }, [on, host]);
  if (!on || top == null) return null;
  return <div className="ruler" aria-hidden="true" style={{ top: top - 4, height: lh + 8 }} />;
}
