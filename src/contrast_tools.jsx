import React, { useRef, useState } from 'react';
import { Check } from 'lucide-react';
import { Part } from './part_slot.jsx';

const PRACTICE_KEY = 'lexiclear.practiced.v1';
function savedPairs() {
  try {
    const list = JSON.parse(localStorage.getItem(PRACTICE_KEY) || '[]');
    return Array.isArray(list) ? list : [];
  } catch { return []; }
}

export function PracticeCheck({ pairs, UndoButton }) {
  const [chosen, setChosen] = useState('');
  const [pending, setPending] = useState('');
  const pendingRef = useRef('');
  const [marked, setMarked] = useState(savedPairs);
  const [notice, setNotice] = useState('');
  const keys = pairs.map(({ word, neighbor }) => `${word} / ${neighbor}`);
  const current = pending || (keys.includes(chosen) ? chosen : keys[0]);
  if (!current) return null;
  function commit() {
    const pair = pendingRef.current;
    if (!pair) return;
    const updated = [...new Set([...savedPairs(), ...marked, pair])];
    pendingRef.current = '';
    setMarked(updated);
    setPending('');
    try {
      localStorage.setItem(PRACTICE_KEY, JSON.stringify(updated));
      setNotice(`Saved ${pair} as practiced on this device.`);
    } catch { setNotice(`Marked ${pair} as practiced for this visit only.`); }
  }
  return <Part id="pk3-kokonut-undo-button" role="control" className="practice-check">
    <h3>Check off a practiced pair</h3>
    <label>Word pair <select value={current} disabled={!!pending} onChange={e => { setChosen(e.target.value); setNotice(''); }}>
      {Array.from(new Set([current, ...keys])).map(key => <option key={key}>{key}</option>)}
    </select></label>
    {!marked.includes(current) || pending ? <UndoButton key={current} className="practice-mark" label={`Mark ${current} practiced`} doneLabel={`${current} practiced`} icon={Check}
      onAction={() => { pendingRef.current = current; setPending(current); setNotice(''); }} onCommit={commit}
      onUndo={() => { pendingRef.current = ''; setPending(''); setNotice(`Practice mark undone for ${current}.`); }} /> : <span>{current} is already practiced.</span>}
    <p aria-live="polite">{notice}</p>
  </Part>;
}
