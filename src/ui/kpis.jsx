// The four numbers of this passage as metric cards. Every value is computed by the engine or is the reader's own:
// words in the passage, words looked up with Datamuse, lookalikes found, and pairs practiced on this device.
import React from 'react';
import { WholeWord, SearchCheck, ScanEye, CircleCheckBig, LoaderCircle, TriangleAlert, Radio, BookA, ShieldCheck } from 'lucide-react';
import { Part } from '../part_slot.jsx';
import { NumberTicker } from '../parts/mix3-magic-number-ticker/registry/magicui/number-ticker';

function Kpi({ i, tone, icon: Icon, label, value, of, foot, loading, progress }) {
  return <div className={`kpi kpi--${tone}`} style={{ '--i': i }}>
    <span className="kpi__icon"><Icon size={24} strokeWidth={2} aria-hidden="true" /></span>
    <div className="kpi__body">
      <span className="kpi__label">{label}</span>
      <span className="kpi__value">
        {loading
          ? <span className="kpi__wait" role="img" aria-label="checking"><LoaderCircle className="spin" size={28} strokeWidth={2.4} aria-hidden="true" /></span>
          : <NumberTicker value={value} immediate className="ticker" />}
        {of != null && !loading && <span className="kpi__of">of {of}</span>}
      </span>
      <span className="kpi__foot">{foot}</span>
    </div>
    {progress != null && <span className="kpi__bar" aria-hidden="true"><i style={{ transform: `scaleX(${Math.max(0, Math.min(1, progress))})` }} /></span>}
  </div>;
}

export function Kpis({ words, lookedUp, total, pairs, practised, lexical, title }) {
  const lookFoot = {
    live: <><span className="pulse" aria-hidden="true" />Datamuse, live</>,
    partial: <><TriangleAlert size={16} aria-hidden="true" />Some words unchecked</>,
    failed: <><TriangleAlert size={16} aria-hidden="true" />Dictionary fallback used</>,
    loading: <><Radio size={16} aria-hidden="true" />Checking with Datamuse</>,
    local: <><BookA size={16} aria-hidden="true" />Included dictionary</>
  }[lexical];
  return <Part id="mix3-magic-number-ticker" role="result display" className="kpis">
    <Kpi i={0} tone="brand" icon={WholeWord} label="Words" value={words} foot={<>in this passage</>} />
    <Kpi i={1} tone="sounds" icon={SearchCheck} label="Looked up" value={lookedUp} of={total || null} loading={lexical === 'loading'} foot={lookFoot} progress={total ? lookedUp / total : null} />
    <Kpi i={2} tone="letters" icon={ScanEye} label="Lookalikes" value={pairs} foot={<>marked in coral</>} />
    <Kpi i={3} tone="ok" icon={CircleCheckBig} label="Practiced" value={practised} of={pairs} foot={<><ShieldCheck size={16} aria-hidden="true" />saved locally</>} progress={pairs ? practised / pairs : 0} />
  </Part>;
}
