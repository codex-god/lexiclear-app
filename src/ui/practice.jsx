// Practice before reading, for the pair on the Compare card: a read-and-point exercise, a reading grade, a drill
// written by Claude through the relay (hold to send, so nothing is sent by accident), a cue of the reader's own,
// and a practiced mark kept on this device.
import React from 'react';
import { Target, Volume2, GraduationCap, PenLine, Sparkles, MessageSquarePlus, StickyNote, Printer, LoaderCircle, TriangleAlert, Wand } from 'lucide-react';
import { Part } from '../part_slot.jsx';
import { PracticeCheck } from '../contrast_tools.jsx';
import DetentDial from '../parts/detent-dial/detent-dial';
import HoldButton from '../parts/pk3-kokonut-hold-button/components/kokonutui/hold-button';
import MorphPopover from '../parts/morph-popover/morph-popover';

export function Practice({ pair, pairKey, practiceKey, done, grade, onGrade, drill, onDrill, note, onNote, onCommit, revision }) {
  const head = <header className="card__head">
    <span className="tile tile--ok"><Target size={22} strokeWidth={2} aria-hidden="true" /></span>
    <div className="card__titles">
      <h2 id="practice-title" className="card__title">Practice before reading</h2>
      <p className="card__sub">{pair ? <>For <b className="t-ink">{pair.word}</b> and <b className="t-letters">{pair.neighbor}</b></> : 'Choose a passage with a lookalike'}</p>
    </div>
  </header>;
  if (!pair) return <section className="card practice" id="practice" aria-labelledby="practice-title">{head}
    <p className="empty-note">Practice opens when the passage has a lookalike. Choose another passage from the library or paste one.</p></section>;
  return <section className="card practice" id="practice" aria-labelledby="practice-title">
    {head}
    <div className="practice__body">
      <p className="practice__say"><Volume2 size={20} strokeWidth={2.2} aria-hidden="true" /><span>Read <b>{pair.word}</b>, then <b className="t-letters">{pair.neighbor}</b>. Point to the letters that change and say which word fits the passage.</span></p>
      <div className="practice__row">
        <div className="grade">
          <Part id="detent-dial" role="control" className="grade__dial"><DetentDial label="Reading grade" min={1} max={12} step={1} size={112} value={grade} onValueChange={onGrade} formatValue={value => `${value}`} /></Part>
          <span className="grade__label" aria-hidden="true"><GraduationCap size={16} strokeWidth={2.2} />Grade</span>
        </div>
        <div className="practice__actions">
          <Part id="pk3-kokonut-hold-button" role="control" className="hold"><HoldButton type="button" variant="grey" icon={PenLine} holdDuration={700} holdingLabel="Keep holding" completeLabel="Writing" resetAfter={900} onHoldComplete={onDrill} disabled={drill.loading}>{drill.loading ? 'Writing drill' : 'Hold to write a drill'}</HoldButton></Part>
          <p className="practice__fine"><Sparkles size={16} strokeWidth={2.2} aria-hidden="true" /><span>Grade {grade} sentences by Claude. Only the two words and the grade are sent.</span></p>
        </div>
      </div>
      <div className="practice__pair">
        <Part id="morph-popover" role="control" className="cue"><MorphPopover key={`${revision}:${pairKey}`} icon={<MessageSquarePlus aria-hidden="true" />} label={note ? 'Edit your cue' : 'Add a cue'} placeholder={`What helps tell ${pair.word} and ${pair.neighbor} apart?`} sentLabel="Cue added" width={300} align="start" onSubmit={onNote} /></Part>
        <PracticeCheck pairKey={practiceKey} done={done} onCommit={onCommit} />
      </div>
      {note && <p className="practice-cue" role="status"><StickyNote size={19} strokeWidth={2.2} aria-hidden="true" /><span><b>Your cue</b>{note}</span></p>}
      {(drill.text || drill.error || drill.loading) && <div className="drill-sheet" aria-live="polite">
        <div className="drill-sheet__head">
          <span>{drill.loading ? <LoaderCircle className="spin" size={17} aria-hidden="true" /> : drill.text ? <Wand size={17} aria-hidden="true" /> : <TriangleAlert size={17} aria-hidden="true" />}{drill.loading ? 'Claude is writing' : drill.text ? `Grade ${grade} drill, written by Claude` : 'Drill unavailable'}</span>
          {drill.text && <button type="button" className="linkbtn" onClick={() => window.print()}><Printer size={16} aria-hidden="true" />Print</button>}
        </div>
        {drill.loading ? <p className="drill-sheet__wait">Sending only “{pair.word}”, “{pair.neighbor}” and grade {grade}.</p>
          : drill.text ? <p style={{ whiteSpace: 'pre-line' }}>{drill.text}</p>
            : <p>{drill.why ? `${drill.why} ` : ''}Use the read-and-point exercise above, or hold again to retry.</p>}
      </div>}
    </div>
  </section>;
}
