// The Compare card for one flagged pair. A night departures board sets the passage word over its lookalike, letter
// by letter, and flips to the next pair when another word is chosen. Under it the sounds are laid side by side,
// the two edit counts are drawn as two rings, and Datamuse's frequencies as two bars.
import React, { useEffect, useMemo, useState } from 'react';
import { GitCompareArrows, ChevronLeft, ChevronRight, CircleCheck, Eye, Ear, Gauge, ChartColumnBig, ExternalLink } from 'lucide-react';
import { Part } from '../part_slot.jsx';
import SplitFlapText from '../parts/split-flap-text/split-flap-text';
import GaugeChart from '../parts/an3-gauge-chart/animata/graphs/gauge-chart';
import { NumberTicker } from '../parts/mix3-magic-number-ticker/registry/magicui/number-ticker';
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
        return <span role="cell" key={i} style={{ '--c': i + side * 2 }} className={`cell${c.same ? '' : ' cell--changed'}${v == null ? ' cell--gap' : ''}`}>
          {v == null ? <span className="cell__none" aria-label="no sound here" /> : <Stress phone={v} />}
        </span>;
      })}
    </div>)}
  </div>;
}

// decimals the way perMillion prints them, so the count-up lands on the same text
const places = f => (f >= 100 ? 0 : f >= 1 ? 1 : f >= 0.01 ? 2 : 3);

function Bar({ label, value, max }) {
  const f = value == null ? null : Math.max(0, Math.min(1, (Math.log10(value) + 2) / (Math.log10(max) + 2)));
  const [shown, setShown] = useState(false);
  useEffect(() => { const t = requestAnimationFrame(() => setShown(true)); return () => cancelAnimationFrame(t); }, []);
  return <div className="freq__row">
    <span className="freq__word">{label}</span>
    <span className="freq__track" aria-hidden="true">{f != null && <span className="freq__fill" style={{ transform: `scaleX(${shown ? Math.max(0.02, f) : 0})` }} />}</span>
    <span className="freq__num">{value == null ? 'n/a' : <><span className="sr-only">{perMillion(value)}</span><NumberTicker aria-hidden="true" value={Number(perMillion(value).replace(/,/g, ''))} decimalPlaces={places(value)} immediate className="ticker" /></>}</span>
  </div>;
}

export function Inspector({ pair, index, count, onStep, practised }) {
  const letters = useMemo(() => (pair ? align([...pair.word], [...pair.neighbor]) : []), [pair]);
  const sounds = useMemo(() => (pair ? align(pair.phones[0], pair.phones[1], bare) : []), [pair]);
  // the board starts blank and flips to the first pair, then flips from pair to pair
  const [ready, setReady] = useState(false);
  useEffect(() => { const t = setTimeout(() => setReady(true), 450); return () => clearTimeout(t); }, []);

  const head = <header className="card__head">
    <span className="tile tile--brand"><GitCompareArrows size={22} strokeWidth={2} aria-hidden="true" /></span>
    <div className="card__titles">
      <h2 className="card__title">Compare</h2>
      <p className="card__sub card__kicker">{pair ? <>Lookalike {index + 1} of {count}</> : 'No lookalike found'}{practised && <span className="badge badge--ok badge--sm"><CircleCheck size={15} strokeWidth={2.4} aria-hidden="true" />Practiced</span>}</p>
    </div>
    {pair && <div className="card__nav">
      <button type="button" className="iconbtn" aria-label="Previous lookalike" onClick={() => onStep(-1)} disabled={count < 2}><ChevronLeft size={20} strokeWidth={2.2} aria-hidden="true" /></button>
      <button type="button" className="iconbtn" aria-label="Next lookalike" onClick={() => onStep(1)} disabled={count < 2}><ChevronRight size={20} strokeWidth={2.2} aria-hidden="true" /></button>
    </div>}
  </header>;

  if (!pair) return <article className="card compare" id="compare" aria-labelledby="pair-title">
    {head}
    <p id="pair-title" className="empty-note">No word in this passage has a spelling neighbor with different sounds among the words checked. That does not measure how hard the passage is.</p>
  </article>;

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
  const key = `${pair.word}:${pair.neighbor}`;

  return <article className="card compare" id="compare" aria-labelledby="pair-title">
    {head}
    <p id="pair-title" className="sr-only">{pair.word}, and the lookalike {pair.neighbor}</p>

    <div className="board" style={{ '--n': width }}>
      <div className="board__head"><Eye size={18} strokeWidth={2.2} aria-hidden="true" />What the eye sees<span className="pill pill--night">{edits} {edits === 1 ? 'edit' : 'edits'}</span></div>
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
      <div className="board__caption"><span className="dot dot--letters" />{pair.edit}</div>
    </div>

    <div className="compare__body" key={key}>
      <section className="sec" aria-labelledby="sounds-title">
        <div className="sec__head"><span className="sec__icon sec__icon--sounds"><Ear size={18} strokeWidth={2.2} aria-hidden="true" /></span><h3 id="sounds-title" className="sec__title">What the ear hears</h3><span className="pill pill--sounds">{pair.delta} {pair.delta === 1 ? 'edit' : 'edits'}</span></div>
        <SoundRow cols={sounds} labels={[pair.word, pair.neighbor]} />
      </section>

      <section className="sec" aria-labelledby="dial-title">
        <div className="sec__head"><span className="sec__icon"><Gauge size={18} strokeWidth={2.2} aria-hidden="true" /></span><h3 id="dial-title" className="sec__title">How far apart</h3></div>
        <div className="dial">
          <Part id="an3-gauge-chart" role="result display" className="dial__rings">
            <span className="dial__glow" aria-hidden="true" />
            <GaugeChart size={128} gap={64} progress={letterPct} circleWidth={9} progressWidth={9} className="gauge gauge--letters" trackClassName="gauge__track" progressClassName="gauge__fill gauge__fill--letters">
              <div className="gauge__inner">
                <GaugeChart size={98} gap={48} progress={soundPct} circleWidth={9} progressWidth={9} className="gauge gauge--sounds" trackClassName="gauge__track" progressClassName="gauge__fill gauge__fill--sounds" />
              </div>
            </GaugeChart>
            <div className="dial__center" aria-hidden="true"><span className="t-letters">{edits}</span><span className="dial__slash">/</span><span className="t-sounds">{pair.delta}</span></div>
          </Part>
          <dl className="dial__legend">
            <div><dt><span className="dot dot--letters" />Letters changed</dt><dd><b>{edits}</b> of {longest}</dd></div>
            <div><dt><span className="dot dot--sounds" />Sounds changed</dt><dd><b>{pair.delta}</b> of {phonesLong}</dd></div>
            <p className="dial__note">Outer ring, letters. Inner ring, sounds. A short coral arc over a long blue one is a word that looks close and sounds far.</p>
          </dl>
        </div>
      </section>

      <section className="sec" aria-labelledby="freq-title">
        <div className="sec__head"><span className="sec__icon"><ChartColumnBig size={18} strokeWidth={2.2} aria-hidden="true" /></span><h3 id="freq-title" className="sec__title">How common</h3><a className="sec__src" href="https://www.datamuse.com/api/">Datamuse<ExternalLink size={14} aria-hidden="true" /></a></div>
        <p className="sec__note">Times each word is used per million words, drawn on a log scale.</p>
        <Bar label={pair.word} value={pair.targetFrequency} max={fmax} />
        <Bar label={pair.neighbor} value={pair.frequency} max={fmax} />
      </section>
    </div>
  </article>;
}
