import React, { useRef, useState } from 'react';
import { Check } from 'lucide-react';
import { Part } from './part_slot.jsx';
import UndoButton from './parts/pk3-kokonut-undo-button/components/kokonutui/undo-button';

export const PRACTICE_KEY = 'lexiclear.practiced.v1';
export function savedPairs() {
  try {
    const list = JSON.parse(localStorage.getItem(PRACTICE_KEY) || '[]');
    return Array.isArray(list) ? list : [];
  } catch { return []; }
}
// Adds one pair to the practised list on this device. Returns false when the browser would not store it.
export function storePractised(key) {
  const updated = [...new Set([...savedPairs(), key])];
  try { localStorage.setItem(PRACTICE_KEY, JSON.stringify(updated)); return { list: updated, saved: true }; }
  catch { return { list: updated, saved: false }; }
}

// Marks the pair on the card as practised. The mark waits a few seconds with an undo before it is written.
export function PracticeCheck({ pairKey, done, onCommit }) {
  const pending = useRef('');
  const [notice, setNotice] = useState('');
  if (!pairKey) return null;
  return <Part id="pk3-kokonut-undo-button" role="control" className="practice-check">
    {done ? <span className="practice-done"><Check aria-hidden="true" size={15} strokeWidth={2.4} />Practiced</span>
      : <UndoButton key={pairKey} className="practice-mark" label="Mark practiced" doneLabel="Practiced" icon={Check}
        onAction={() => { pending.current = pairKey; setNotice(''); }}
        onCommit={() => { const key = pending.current; pending.current = ''; if (key) setNotice(onCommit(key) ? `Saved ${key} as practiced on this device.` : `Marked ${key} as practiced for this visit only.`); }}
        onUndo={() => { pending.current = ''; setNotice(`Practice mark undone for ${pairKey}.`); }} />}
    <span className="sr-only" aria-live="polite">{notice}</span>
  </Part>;
}
