// The index card for one flagged pair: a two-row departures board sets the passage word over its lookalike, letter
// by letter, and flips to the next pair when another word is chosen. Under it the sounds are laid side by side, the
// two edit counts are drawn as two rings, and Datamuse's frequencies as two bars.
import React, { useEffect, useMemo, useState } from 'react';
import { Part } from '../part_slot.jsx';
import SplitFlapText from '../parts/split-flap-text/split-flap-text';
import GaugeChart from '../parts/an3-gauge-chart/animata/graphs/gauge-chart';
import { align, bare, letterEdits, perMillion } from './align.js';

function Stress({ phone }) {
  const m = /^([A-Z]+)([012])?$/.exec(phone);
  if (!m) return <span>{phone}</span>;
  return <span className="ph">{m[1]}{m[2] != null && <sup>{m[2]}</sup>}</span>;
}

function SoundRow({ cols, labels }) {
  return <div className="diffrow" role="table" aria-label="Sounds in ARPABET, aligned">
    {[0, 1].map(side => <div className="diffrow__line" role="row" key={side}>
      <span className="diffrow__who" role="rowheader">{labels[side]}</span>
      {cols.map((c, i) => {
        const v = side ? c.b : c.a;
        return <span role="cell" key={i} className={`cell${c.same ? '' : ' cell--changed'}${v == null ? ' cell--gap' : ''}`}>
          {v == null ? <span className="cell__none" aria-label="no sound here" /> : <Stress phone={v} />}
        </span>;
      })}
    </div>)}
  </div>;
}

function Bar({ label, value, max }) {
  const f = value == null ? null : Math.max(0, Math.min(1, (Math.log10(value) + 2) / (Math.log10(max) + 2)));
  return <div className="freq__row">
    <span className="freq__word">{label}</span>
    <span className="freq__track" aria-hidden="true">{f != null && <span className="freq__fill" style={{ transform: `scaleX(${Math.max(0.02, f)})` }} />}</span>
    <span className="freq__num">{value == null ? 'n/a' : perMillion(value)}</span>
  </div>;
}

export function Inspector({ pair, index, count, onStep, practised, children }) {
  const letters = useMemo(() => (pair ? align([...pair.word], [...pair.neighbor]) : []), [pair]);
  const sounds = useMemo(() => (pair ? align(pair.phones[0], pair.phones[1], bare) : []), [pair]);
  // the board starts blank and flips to the first pair, then flips from pair to pair
  const [ready, setReady] = useState(false);
  useEffect(() => { const t = setTimeout(() => setReady(true), 450); return () => clearTimeout(t); }, []);
  if (!pair) return <div className="card card--empty"><p className="card__lede">No word in this passage has a spelling neighbor with different sounds among the words checked. That does not measure how hard the passage is.</p></div>;

  const width = Math.max(letters.length, 5);
  const rowA = ready ? letters.map(c => c.a ?? ' ').join('') : '';
  const rowB = ready ? letters.map(c => c.b ?? ' ').join('') : '';
  const tiles = letters.map(c => (c.same ? '' : 'flap--changed') + (c.a == null || c.b == null ? ' flap--gap' : ''));
  const edits = letterEdits(pair);
  const longest = Math.max(pair.word.length, pair.neighbor.length);
  const phonesLong = Math.max(pair.phones[0].length, pair.phones[1].length);
  const letterPct = Math.round(100 * edits / longest);
  const soundPct = Math.round(100 * pair.delta / phonesLong);
  const fmax = Math.max(10, pair.targetFrequency ?? 0, pair.frequency ?? 0);
  const tileSize = Math.min(30, Math.floor(232 / (width * 0.86)));

  return <article className="card" aria-labelledby="pair-title">
    <header className="card__head">
      <div className="card__kicker"><span>Lookalike {index + 1} of {count}</span>{practised && <span className="tag tag--ok">Practiced</span>}</div>
      <div className="card__nav">
        <button type="button" className="iconbtn" aria-label="Previous lookalike" onClick={() => onStep(-1)} disabled={count < 2}>‹</button>
        <button type="button" className="iconbtn" aria-label="Next lookalike" onClick={() => onStep(1)} disabled={count < 2}>›</button>
      </div>
    </header>
    <h2 id="pair-title" className="sr-only">{pair.word}, and the lookalike {pair.neighbor}</h2>

    <div className="board">
      <Part id="split-flap-text" role="result display" className="board__flap">
        <div className="board__row">
          <span className="board__who">Passage</span>
          <SplitFlapText text={rowA} length={width} lowercase className="flaps" tileClassName="flap" tileClassNames={tiles} />
        </div>
        <div className="board__row">
          <span className="board__who board__who--nb">Lookalike</span>
          <SplitFlapText text={rowB} length={width} lowercase className="flaps" tileClassName="flap" tileClassNames={tiles} />
        </div>
      </Part>
      <style>{`.board{--tile:${tileSize}px}`}</style>
      <div className="board__caption"><span className="dot dot--letters" /><span>{pair.edit}</span><span className="board__count">{edits} letter {edits === 1 ? 'edit' : 'edits'}</span></div>
    </div>

    <section className="card__sec" aria-label="Sounds">
      <div className="sec__label"><span className="dot dot--sounds" />Sounds, ARPABET <span className="sec__count">{pair.delta} {pair.delta === 1 ? 'edit' : 'edits'}</span></div>
      <SoundRow cols={sounds} labels={[pair.word, pair.neighbor]} />
    </section>

    <section className="card__sec dial" aria-label="How far apart the two words are">
      <Part id="an3-gauge-chart" role="result display" className="dial__rings">
        <GaugeChart size={112} gap={58} progress={letterPct} circleWidth={7} progressWidth={7} className="gauge gauge--letters" trackClassName="gauge__track" progressClassName="gauge__fill gauge__fill--letters">
          <div className="gauge__inner">
            <GaugeChart size={86} gap={42} progress={soundPct} circleWidth={7} progressWidth={7} className="gauge gauge--sounds" trackClassName="gauge__track" progressClassName="gauge__fill gauge__fill--sounds" />
          </div>
        </GaugeChart>
        <div className="dial__center" aria-hidden="true"><span className="t-letters">{edits}</span><span className="dial__slash">/</span><span className="t-sounds">{pair.delta}</span></div>
      </Part>
      <dl className="dial__legend">
        <div><dt><span className="dot dot--letters" />Letters changed</dt><dd><b>{edits}</b> of {longest}</dd></div>
        <div><dt><span className="dot dot--sounds" />Sounds changed</dt><dd><b>{pair.delta}</b> of {phonesLong}</dd></div>
        <p className="dial__note">Outer ring, letters. Inner ring, sounds. A short red arc over a long blue one is a word that looks close and sounds far.</p>
      </dl>
    </section>

    <section className="card__sec freq" aria-label="Datamuse corpus frequency">
      <div className="sec__label">Per million words, log scale <a className="sec__src" href="https://www.datamuse.com/api/">Datamuse</a></div>
      <Bar label={pair.word} value={pair.targetFrequency} max={fmax} />
      <Bar label={pair.neighbor} value={pair.frequency} max={fmax} />
    </section>
    {children}
  </article>;
}
