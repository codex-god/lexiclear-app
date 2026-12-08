// The passage chooser in the sidebar: the library (the Wikipedia passage fetched on load and three public-domain
// texts), a pasted passage, or a plain-text file. The carriage-return tabs switch between the three.
import React from 'react';
import { LibraryBig, ClipboardPaste, FileUp, Leaf, Bird, Landmark, BookHeart, FileText, Upload, ScanText } from 'lucide-react';
import { Part } from '../part_slot.jsx';
import StatusButton from '../parts/an3-status-button/animata/button/status-button';
import { CarriageReturn } from '../parts/awm-ns-tabs-carriage/registry/core/tabs-carriage/component';

const ICONS = { 1: Bird, 2: Landmark, 3: BookHeart };
const iconFor = t => (t.live ? Leaf : ICONS[t.id] || FileText);
// the author and the year, from a source line such as "Charles Darwin, On the Origin of Species, chapter IV (1859)"
const byline = t => {
  if (t.live) return 'from Wikipedia';
  const who = t.source.split(',')[0];
  const year = (/\((\d{4})\)/.exec(t.source) || [])[1];
  return year && who.length + year.length < 20 ? `${who}, ${year}` : who;
};

export function SourcePanel({ tab, setTab, library, current, onPick, draft, onDraft, onAnalyze, busy, checked, openFile, fileError }) {
  const tabs = [
    { id: 'library', label: <><LibraryBig aria-hidden="true" />Library</>, content: <ul className="shelf">{library.map(t => {
      const on = t === current || (t.id && t.text === current.text);
      const Icon = iconFor(t);
      return <li key={t.id || t.source}><button type="button" id={t.id ? `pick-${t.id}` : undefined} className={`shelf__item${on ? ' is-on' : ''}`} aria-current={on ? 'true' : undefined} onClick={() => onPick(t)}>
        <span className="shelf__icon"><Icon size={19} strokeWidth={2} aria-hidden="true" /></span>
        <span className="shelf__text"><span className="shelf__title">{t.title || t.source}</span><span className="shelf__src" title={t.source}>{t.live && <span className="live"><i aria-hidden="true" />Live</span>}{byline(t)}</span></span>
      </button></li>;
    })}</ul> },
    { id: 'paste', label: <><ClipboardPaste aria-hidden="true" />Paste</>, content: <form className="paste" onSubmit={e => { e.preventDefault(); onAnalyze(); }}>
      <label htmlFor="input" className="sr-only">Reading assignment</label>
      <textarea id="input" rows={7} value={draft} placeholder="Paste a paragraph from a school reading assignment" onChange={e => onDraft(e.target.value)} required />
      <Part id="an3-status-button" role="control" className="paste__go"><StatusButton label="Analyze passage" icon={<ScanText aria-hidden="true" className="h-4 w-4" />} type="submit" busy={busy} checked={checked} disabled={!draft.trim()} /></Part>
    </form> },
    { id: 'file', label: <><FileUp aria-hidden="true" />File</>, content: <div className="filepick">
      <label className="filepick__drop">
        <span className="filepick__icon"><Upload size={22} strokeWidth={2} aria-hidden="true" /></span>
        <span className="filepick__title">Open a plain-text assignment</span>
        <span className="filepick__hint">A .txt file stays in this browser. Only up to 45 of its words are sent to Datamuse.</span>
        <input type="file" accept=".txt,text/plain" onChange={openFile} />
      </label>
      {fileError && <p role="alert" className="filepick__err">{fileError}</p>}
    </div> }
  ];
  return <>
    <p className="side__label">Passages</p>
    <Part id="awm-ns-tabs-carriage" role="navigation" className="tabs"><CarriageReturn tabs={tabs} active={tab} onActiveChange={setTab} label="Choose a passage" /></Part>
  </>;
}
