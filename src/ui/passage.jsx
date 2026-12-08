// The passage as a printed page: every flagged word is marked in red pencil, the chosen one is circled, its
// lookalike can be set small above it, and a reading ruler can hold one line in focus.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pencil } from './pencil.jsx';

const RED = '#c93b28';
const GREY = '#9b978d';
const PAD_ON = [3, 5];   // module constants: a new array each render would redraw every mark

export function PassageText({ result, pair, practised, glosses, layoutKey, onSelect }) {
  const rank = useMemo(() => new Map(result.pairs.map((p, i) => [p.word, i])), [result.pairs]);
  const drawn = useRef(false);
  useEffect(() => { const t = setTimeout(() => { drawn.current = true; }, 2200); return () => clearTimeout(t); }, [result]);
  let prev = 0;
  const chunks = result.tokens.flatMap(t => {
    if (!rank.has(t.word)) return [];
    const gap = result.text.slice(prev, t.at);
    prev = t.at + t.text.length;
    const p = result.pairs[rank.get(t.word)];
    const on = pair?.word === t.word;
    const done = practised.has(`${p.word} / ${p.neighbor}`);
    return [gap, <button className={`passage-word${on ? ' is-on' : ''}${done ? ' is-done' : ''}`} key={t.at} type="button" aria-pressed={on}
      aria-label={`${t.text}: looks like ${p.neighbor}. Compare the two words.`} onClick={() => onSelect(t.word)}>
      {glosses && !on && <span className="gloss" aria-hidden="true">{p.neighbor}</span>}
      <Pencil key={`${layoutKey}:${on}`} type={on ? 'circle' : 'underline'} color={done && !on ? GREY : RED} strokeWidth={on ? 1.7 : 1.5}
        padding={on ? PAD_ON : 1} delay={drawn.current ? 0 : 260 + rank.get(t.word) * 110} animate={on || !drawn.current}>{t.text}</Pencil>
    </button>];
  });
  return <p className="passage-copy">{chunks}{result.text.slice(prev)}</p>;
}

export function Ruler({ on, host }) {
  const [top, setTop] = useState(null);
  const [lh, setLh] = useState(36);
  useEffect(() => {
    const el = host.current;
    if (!on || !el) return undefined;
    const copy = el.querySelector('.passage-copy');
    const measure = () => {
      const cs = copy ? getComputedStyle(copy) : null;
      const h = cs ? parseFloat(cs.lineHeight) : 36;
      setLh(Number.isFinite(h) ? h : 36);
      return { h: Number.isFinite(h) ? h : 36, base: copy ? copy.offsetTop : 0 };
    };
    let m = measure();
    setTop(t => t ?? m.base);
    const move = e => {
      const r = el.getBoundingClientRect();
      const y = e.clientY - r.top + el.scrollTop - m.base;
      setTop(m.base + Math.max(0, Math.floor(y / m.h)) * m.h);
    };
    const key = e => {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      e.preventDefault();
      setTop(t => Math.max(m.base, (t ?? m.base) + (e.key === 'ArrowDown' ? m.h : -m.h)));
    };
    const ro = new ResizeObserver(() => { m = measure(); });
    ro.observe(el);
    el.addEventListener('pointermove', move);
    el.addEventListener('keydown', key);
    return () => { ro.disconnect(); el.removeEventListener('pointermove', move); el.removeEventListener('keydown', key); };
  }, [on, host]);
  if (!on || top == null) return null;
  return <div className="ruler" aria-hidden="true" style={{ top, height: lh }} />;
}
