// The flagged pairs in rank order. Each row shows how much of the spelling changes (coral) next to how much of the
// sound changes (blue): a short coral bar over a long blue one is a word that looks close and sounds far.
import React from 'react';
import { ListOrdered, ArrowRight, ChevronRight, CircleCheck } from 'lucide-react';
import { letterEdits } from './align.js';

export function Ranked({ pairs, pair, practised, onSelect, keyOf }) {
  return <section className="card ranked" id="ranked" aria-labelledby="ranked-title">
    <header className="card__head">
      <span className="tile tile--letters"><ListOrdered size={22} strokeWidth={2} aria-hidden="true" /></span>
      <div className="card__titles">
        <h2 id="ranked-title" className="card__title">Ranked lookalikes</h2>
        <p className="card__sub">A bigger sound gap or a more common lookalike ranks higher.</p>
      </div>
      <span className="ranked__key" aria-hidden="true"><span className="dot dot--letters" />letters<span className="dot dot--sounds" />sounds</span>
    </header>
    {pairs.length ? <ol className="rk-list">
      {pairs.map((p, i) => {
        const on = p === pair;
        const done = practised.has(keyOf(p));
        const le = letterEdits(p), lw = Math.max(p.word.length, p.neighbor.length);
        const se = p.delta, sw = Math.max(p.phones[0].length, p.phones[1].length);
        return <li key={keyOf(p)} style={{ '--r': i }}>
          <button type="button" className={`rank${on ? ' is-on' : ''}${done ? ' is-done' : ''}`} aria-pressed={on} onClick={() => onSelect(p.word)}>
            <span className="rank__n">{i + 1}</span>
            <span className="rank__pair"><span className="rank__w">{p.word}</span><ArrowRight className="arrow" size={17} strokeWidth={2.2} aria-hidden="true" /><span className="rank__nb">{p.neighbor}</span></span>
            <span className="rank__bars">
              <span className="rank__bar rank__bar--letters" aria-hidden="true"><i style={{ '--v': le / lw }} /></span>
              <span className="rank__num t-letters">{le} of {lw} letters</span>
              <span className="rank__bar rank__bar--sounds" aria-hidden="true"><i style={{ '--v': se / sw }} /></span>
              <span className="rank__num t-sounds">{se} of {sw} sounds</span>
            </span>
            {done ? <span className="rank__done"><CircleCheck size={17} strokeWidth={2.4} aria-hidden="true" />Practiced</span> : <ChevronRight className="rank__go" size={20} strokeWidth={2.2} aria-hidden="true" />}
          </button>
        </li>;
      })}
    </ol> : <p className="empty-note">No pair was flagged in the words checked.</p>}
  </section>;
}
