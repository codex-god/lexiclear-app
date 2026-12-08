// Starter pronunciation entries from CMUdict (ARPABET, first pronunciations).
export const DICTIONARY = 'https://github.com/cmusphinx/cmudict';
const entries = `daily D EY1 L IY0
dairy D EH1 R IY0
world W ER1 L D
word W ER1 D
even IY1 V IH0 N
ever EH1 V ER0
good G UH1 D
food F UW1 D
working W ER1 K IH0 NG
wording W ER1 D IH0 NG
being B IY1 IH0 NG
bring B R IH1 NG
life L AY1 F
live L AY1 V
equal IY1 K W AH0 L
rights R AY1 T S
lights L AY1 T S
hold HH OW1 L D
cold K OW1 L D
wife W AY1 F
truth T R UW1 TH
trust T R AH1 S T
want W AA1 N T
went W EH1 N T
minds M AY1 N D Z
mines M AY1 N Z
known N OW1 N
knows N OW1 Z
well W EH1 L
will W IH1 L
fixed F IH1 K S T
mixed M IH1 K S T
through TH R UW1
thorough TH ER1 OW0
causal K AA1 Z AH0 L
casual K AE1 ZH AH0 W AH0 L
trail T R EY1 L
trial T R AY1 AH0 L
statute S T AE1 CH UW0 T
statue S T AE1 CH UW2
ally AE1 L AY0
alley AE1 L IY0
light L AY1 T
night N AY1 T
plant P L AE1 N T
plane P L EY1 N
energy EH1 N ER0 JH IY0
leaves L IY1 V Z
leases L IY1 S IH0 Z
form F AO1 R M
from F R AH1 M
heat HH IY1 T
head HH EH1 D`;
const starter = Object.assign(Object.create(null), Object.fromEntries(entries.split('\n').map(line => {
  const [word, ...phones] = line.split(' ');
  return [word, { phones, frequency: null }];
})));
const quiet = new Set('about after again also another before could does each from have into just like more most must only other over same some such than that their them then there these they this those very what when where which while will with would your'.split(' '));
export const tokenize = text => [...text.matchAll(/[A-Za-z]+(?:['’][A-Za-z]+)*/g)].map(match => ({ word: match[0].toLowerCase(), text: match[0], at: match.index }));
function uniqueContent(tokens) {
  const words = new Set();
  for (const { word } of tokens) if (word.length >= 4 && /^[a-z]+$/.test(word) && !quiet.has(word)) words.add(word);
  return words;
}
export const contentWords = text => [...uniqueContent(tokenize(text))];
function distance(a, b) {
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  let next = new Array(prev.length);
  for (let i = 1; i <= a.length; i++) {
    next[0] = i;
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(prev[j] + 1, next[j - 1] + 1, prev[j - 1] + Number(a[i - 1] !== b[j - 1]));
    [prev, next] = [next, prev];
  }
  return prev[b.length];
}
// The distance-one case of adjacent-swap Damerau-Levenshtein, without a matrix.
function spelling(a, b) {
  if (a === b || Math.abs(a.length - b.length) > 1) return null;
  if (a.length > b.length) [a, b] = [b, a];
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  if (a.length < b.length) {
    if (a.slice(i) === b.slice(i + 1)) return 'One added or missing letter';
    return a === 'through' && b === 'thorough' ? 'Extra letter and adjacent swap' : null;
  }
  if (a.slice(i + 1) === b.slice(i + 1)) return 'One letter replaced';
  if (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2)) return 'Adjacent letters swapped';
  return null;
}
const withoutStress = phones => phones.map(p => p.replace(/[012]/g, ''));
// A lookalike must be a word a reader meets: Datamuse spelling neighbours rarer than this many uses per million words
// (often misspellings or archaic forms, such as "waer" for water) are skipped. Entries without a frequency, the
// included dictionary, are kept.
export const MIN_NEIGHBOR_FREQUENCY = 1;
export function changed(a, b) {
  let start = 0, end = 0;
  while (start < Math.min(a.length, b.length) && a[start] === b[start]) start++;
  while (end < Math.min(a.length, b.length) - start && a[a.length - 1 - end] === b[b.length - 1 - end]) end++;
  return [a, b].map(seq => [seq.slice(0, start), seq.slice(start, seq.length - end), seq.slice(seq.length - end)]);
}
export function compute(input, lookups = {}) {
  const text = input.text;
  const tokens = tokenize(text);
  const rows = [];
  for (const word of uniqueContent(tokens)) {
    const live = Object.hasOwn(lookups, word) ? lookups[word] : null;
    const target = live?.[word] ?? starter[word];
    if (!target?.phones?.length) continue;
    const lexicon = live ? { ...starter, ...live } : starter;
    const targetSounds = withoutStress(target.phones);
    let best;
    for (const [neighbor, entry] of Object.entries(lexicon)) {
      if (!entry.phones?.length) continue;
      if (entry.frequency != null && entry.frequency < MIN_NEIGHBOR_FREQUENCY) continue;
      const edit = spelling(word, neighbor);
      if (!edit) continue;
      const delta = distance(targetSounds, withoutStress(entry.phones));
      if (!delta) continue;
      const divergence = delta / Math.max(target.phones.length, entry.phones.length);
      const frequency = entry.frequency;
      const boost = frequency == null || target.frequency == null ? 0 : Math.max(0, Math.min(0.75, Math.log10((frequency + 0.01) / (target.frequency + 0.01)) / 4));
      const score = (divergence + boost) / (edit.startsWith('Extra') ? 2 : 1);
      if (!best || score > best.score) best = { word, neighbor, edit, delta, score, phones: [target.phones, entry.phones], frequency, targetFrequency: target.frequency };
    }
    if (best) rows.push(best);
  }
  rows.sort((a, b) => b.score - a.score);
  return { text, tokens, pairs: rows.slice(0, 6), lookedUp: Object.keys(lookups).length };
}
export async function getLookups(text, signal) {
  const words = contentWords(text).slice(0, 45);
  const updates = await Promise.allSettled(words.map(async word => {
    const query = new URLSearchParams({ sp: word, qe: 'sp', md: 'rf', max: '40' });
    const response = await fetch('https://api.datamuse.com/words?' + query, { signal });
    if (!response.ok) throw new Error('lookup failed');
    const data = await response.json();
    if (!Array.isArray(data)) throw new Error('unexpected lookup response');
    const entries = Object.create(null);
    for (const row of data) {
      if (typeof row?.word !== 'string' || !/^[a-z]+$/.test(row.word)) continue;
      const tags = Array.isArray(row.tags) ? row.tags.filter(t => typeof t === 'string') : [];
      const pron = tags.find(t => t.startsWith('pron:'))?.slice(5).trim().split(/\s+/);
      const phones = pron?.every(p => /^[A-Z]+[0-2]?$/.test(p)) ? pron : starter[row.word]?.phones;
      if (!phones?.length) continue;
      const f = tags.find(t => t.startsWith('f:'))?.slice(2);
      const frequency = f ? Number(f) : NaN;
      entries[row.word] = { phones, frequency: Number.isFinite(frequency) && frequency >= 0 ? frequency : null };
    }
    return [word, entries];
  }));
  return Object.fromEntries(updates.filter(r => r.status === 'fulfilled').map(r => r.value));
}
