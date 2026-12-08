// Optimal (Levenshtein) alignment of two sequences, for drawing a letter or sound diff column by column.
// Each column is {a, b, same}: a or b is null where that side has a gap. Only alignments with the fewest edits are
// considered, so the number of columns that are not `same` equals the edit distance: a sound diff drawn from this
// shows exactly the engine's sound edit count. Among those, vowels are paired with vowels where possible, and
// substitutions come before gaps, so the diff reads left to right (AE L JH IY over EH G pairs AE with EH).
const ARPA_VOWELS = new Set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW'.split(' '));
export const bare = phone => String(phone).replace(/[012]/g, '');
const isVowel = x => (x.length === 1 ? 'aeiouy'.includes(x.toLowerCase()) : ARPA_VOWELS.has(bare(x)));

export function align(a, b, key = x => x) {
  return alignTail([...a].reverse(), [...b].reverse(), key).reverse();
}

function alignTail(a, b, key) {
  const EDIT = 1000;
  const n = a.length, m = b.length;
  const sub = (x, y) => (key(x) === key(y) ? 0 : EDIT + (isVowel(x) === isVowel(y) ? 0 : 10));
  const d = Array.from({ length: n + 1 }, (_, i) => {
    const row = new Array(m + 1).fill(0);
    row[0] = i * EDIT;
    return row;
  });
  for (let j = 0; j <= m; j++) d[0][j] = j * EDIT;
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      d[i][j] = Math.min(d[i - 1][j - 1] + sub(a[i - 1], b[j - 1]), d[i - 1][j] + EDIT, d[i][j - 1] + EDIT);
    }
  }
  const cols = [];
  let i = n, j = m;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && d[i][j] === d[i - 1][j - 1] + sub(a[i - 1], b[j - 1])) {
      cols.push({ a: a[i - 1], b: b[j - 1], same: key(a[i - 1]) === key(b[j - 1]) });
      i--; j--;
    } else if (i > 0 && d[i][j] === d[i - 1][j] + EDIT) {
      cols.push({ a: a[i - 1], b: null, same: false });
      i--;
    } else {
      cols.push({ a: null, b: b[j - 1], same: false });
      j--;
    }
  }
  return cols.reverse();
}

// Letter edits as the engine counts them (adjacent-swap Damerau-Levenshtein): one, except the one entry the
// engine labels as an extra letter plus a swap.
export const letterEdits = pair => (pair.edit.startsWith('Extra') ? 2 : 1);

// A Datamuse frequency (occurrences per million words) printed with sensible precision.
export function perMillion(f) {
  if (f == null || !Number.isFinite(f)) return null;
  if (f >= 100) return Math.round(f).toLocaleString('en-US');
  if (f >= 1) return f.toFixed(1);
  if (f >= 0.01) return f.toFixed(2);
  return f.toFixed(3);
}
