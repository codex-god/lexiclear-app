# LexiClear

**Lookalike words, caught before reading.** LexiClear marks the words in a real passage that a reader may mistake
for a lookalike that sounds different, such as *trail* and *trial*, and shows exactly which letters and which sounds
change, so the pair can be practised before the passage is read.

**Live app:** https://codex-god.github.io/lexiclear-app/

![LexiClear, current version](docs/v3-app-shell.png)

## Who it helps

Readers who decode slowly, including many dyslexic readers, can read a word as its lookalike (*trail* as *trial*,
*light* as *eight*) and lose the thread of a whole paragraph. A wrong guess like that is hard to undo mid-sentence.
LexiClear is for the adult who prepares the reading: a parent, caregiver or teacher who wants to know, before the
passage is read, which words in it are worth practising.

## The question it is built on

> Which words in this passage sit one spelling edit away from a common word that **sounds different**, and which
> of those pairs should be practised first?

Spelling closeness alone flags many harmless pairs: when two words are one edit apart and also sound alike, the
sound backs up the reader's guess. The pairs worth practising are the ones where the letters agree and the sounds
split. Everything in LexiClear (the coral marks, the ranking, the Compare card) follows from that one measurement.

## Run it

**In the browser.** Open the live app above. Nothing to install.

**Locally, as a static site.** The built app is committed, so any static file server works:

```bash
git clone https://github.com/codex-god/lexiclear-app.git
cd lexiclear-app
python -m http.server 8000
# open http://localhost:8000
```

**Rebuild the bundle from source** (tested with Node.js 26.14 and npm 11.21):

```bash
npm install
npm run build      # writes app.bundle.js and app.bundle.css
```

`npm run build` (`scripts/build.mjs`) runs esbuild over `src/main.jsx` and the Tailwind CLI over `index.html` and
`src/`. Run on a fresh clone with the pinned versions in `package-lock.json`, it reproduces the committed
`app.bundle.js` and `app.bundle.css` byte for byte (checked for every version in the history).

## Features

- **Reader.** The passage with every flagged word underlined in coral and its lookalike written above it. Spacing
  (Normal, Wide, Wider), four text sizes, a lookalike toggle and a line-focus ruler that follows the pointer or the
  arrow keys.
- **Passages.** Opens on the introduction of the Wikipedia article *Photosynthesis*, fetched live. A library of
  three public-domain texts (Darwin, the Declaration of Independence, Austen), a Paste tab and a plain-text File
  tab for your own passage.
- **Metric cards.** Words in the passage, words looked up, lookalikes found, pairs practised.
- **Ranked lookalikes.** The flagged pairs in rank order, each with a coral bar (how much of the spelling changes)
  next to a blue bar (how much of the sound changes): a short coral bar over a long blue one is a word that looks
  close and sounds far.
- **Compare.** A split-flap board sets the passage word over its lookalike letter by letter and flips to each new
  pair; the ARPABET sounds are aligned side by side; two rings show letters changed and sounds changed; two bars show
  how common each word is (uses per million words, from Datamuse).
- **Practice.** A read-and-point exercise, a reading-grade dial (1 to 12), *Hold to write a drill* (two practice
  sentences for the pair at that grade, see the note below), a cue of the reader's own, and a *Mark practiced*
  control with undo.
- **Timed reads.** A stopwatch for one read of the passage; enter the words missed and the session is saved with
  its words per minute and miss rate, drawn as a sparkline of the last 12 sessions.
- **Evidence.** For each flagged pair: the spelling edit, both pronunciations, and the frequencies Datamuse returned.
- **Method and credits** on the page itself, in plain language.
- **Phone layout.** The sidebar becomes a top bar with a menu sheet. Animation turns off under the
  reduced-motion setting.

> **Drill sentences need a server.** *Hold to write a drill* posts the pair and the grade to `/api/relay/model` on
> the page's own origin, where a server-side function holds the API key and calls Claude (see `relay.js`). GitHub
> Pages is a static host with no such function, so on the live demo this one control shows "The live service is not
> reachable from here right now." Everything else runs entirely in the browser.

## How it works

### Architecture

A single static page. There is no backend of its own.

| File | Role |
|---|---|
| `index.html` | The app shell (sidebar, headings, method, credits) as plain HTML, so it renders before JavaScript loads |
| `src/main.jsx` | The React app: passage view, state, lookups, mounting the cards into the shell |
| `src/engine.js` | The lookalike engine: tokenising, Datamuse lookups, spelling edits, sound distance, ranking |
| `src/ui/*.jsx` | The cards: metric cards, ranked list, Compare, Practice, timed reads, passage chooser |
| `src/ui/align.js` | Minimum-edit alignment of two letter or sound sequences, used to draw the diffs |
| `src/parts/` | Third-party UI components (see Credits), each with its `part.json` listing source and licence |
| `lexiclear.css` | The app's own styles |
| `antilag.js` | A small animation scheduler that pauses off-screen and hidden work and lowers quality on slow devices |
| `relay.js` | The client side of the optional drill server |

### The algorithm (`src/engine.js`)

1. **Pick the words.** The passage is tokenised; content words are the unique lowercase words of 4 or more letters
   that are not on a short list of function words. Up to **45** of them are looked up.
2. **Look up neighbours.** Each word is sent on its own to the Datamuse API (`sp=<word>`, `qe=sp`, `md=rf`,
   `max=40`), which returns spelling neighbours with their CMU Pronouncing Dictionary pronunciation (ARPABET) and
   their frequency in uses per million words. Lookups that fail, or take longer than 6.5 s in total, fall back to
   53 dictionary entries included in the app.
3. **Keep one-edit spellings.** A neighbour qualifies only if it is exactly one Damerau-Levenshtein edit away: one
   letter replaced, one letter added or missing, or two adjacent letters swapped (*trail* / *trial*). One
   hand-coded exception, *through* / *thorough*, is accepted at half score.
4. **Drop non-words.** Neighbours used less than **once per million words** are skipped (this removes
   misspellings and archaic forms such as *waer* for *water*).
5. **Measure the sound gap.** Stress digits are stripped from both pronunciations and the Levenshtein distance
   between the two phoneme sequences is taken. Pairs that sound the same (distance 0) are dropped.
6. **Score and rank.**

   ```
   divergence = sound edits / max(phonemes in word, phonemes in lookalike)
   boost      = clamp( log10( (f_lookalike + 0.01) / (f_word + 0.01) ) / 4 , 0 , 0.75 )
   score      = divergence + boost
   ```

   so a pair ranks higher when its sounds differ more, or when the lookalike is a word the reader meets more often
   than the passage word. Each passage word keeps its best-scoring lookalike, and the top **6** pairs are shown.

The ranking guides practice. It is not a reading assessment.

### Data sources

- [Datamuse API](https://www.datamuse.com/api/): spelling neighbours, pronunciations and word frequencies.
- [CMU Pronouncing Dictionary](https://github.com/cmusphinx/cmudict): the ARPABET notation, and the source of the
  included fallback entries.
- [Wikipedia, *Photosynthesis*](https://en.wikipedia.org/wiki/Photosynthesis) (CC BY-SA 4.0): the opening passage,
  fetched through the MediaWiki API.
- [Project Gutenberg](https://www.gutenberg.org/) (Darwin, *On the Origin of Species*; Austen, *Pride and
  Prejudice*) and the [National Archives](https://www.archives.gov/founding-docs/declaration-transcript) (the
  Declaration of Independence): the library passages.

## Metrics the app computes

Every number on screen is computed by the engine, returned by Datamuse, or entered by the reader. None is a
placeholder. The values below are what the app showed for the live *Photosynthesis* passage in browser captures
taken on 8 Dec 2026 (live data can change):

| Metric | Where | Example |
|---|---|---|
| Words in the passage | metric card | 133 |
| Words looked up with Datamuse, of those eligible | metric card | 45 of 45 |
| Lookalikes found (top pairs) | metric card | 6 |
| Pairs practised on this device | metric card | 0 of 6 |
| Letters changed, of the word's letters | Compare | *light* / *eight*: 1 of 5 |
| Sounds changed (ARPABET, stress removed), of the word's sounds | Compare | *light* / *eight*: 2 of 3 |
| Uses per million words, both words | Compare | *light* 173, *eight* 62.5 |
| Reading speed (words per minute) and words missed (%) | Timed reads | per saved session |

## How it evolved

The commit history is the real sequence of versions, each one buildable and runnable as committed:

| Commit | What changed |
|---|---|
| First working build | The passage-to-lookalike loop working end to end on live data, in a single marketing-style column. 11 third-party components. |
| Redesign: tool-first layout | Rebuilt around the tool: ranked lookalikes, the passage set as a printed page, an index-card Compare panel, practice, timed reads and evidence. Engine change: the once-per-million frequency floor. 13 components. |
| Startup app shell: sidebar, icons, larger type, animation | A full-screen app shell: sidebar with logo, icon navigation and the passage library; metric cards; Lucide icons on every card and control; larger type; motion that stops under reduced-motion settings. |

**1. First working build.** A large headline, one button and a boxed passage, with the letter and sound comparison
two scrolls down. It worked, but it left most of a wide screen empty, and its top pair here, *algae* / *aegae*,
shows the problem the next version fixed: Datamuse returns rare spellings, and the engine accepted them as
lookalikes.

![First working build](docs/v1-first-working-build.png)

**2. Redesign: tool-first layout.** Rebuilt in review rounds around the working tool. A design review of each round
found the next problem; among them the junk lookalikes, which led to the frequency floor in `src/engine.js`
(neighbours used less than once per million words are skipped). The top pair became *light* / *eight*.

![Tool-first redesign](docs/v2-tool-first-redesign.png)

**3. Startup app shell.** A second set of review rounds turned the page into a product: a night-violet sidebar
with the LexiClear mark, icon navigation with a scroll-following highlight and the passage library; four metric
cards; white working cards; Inter and Space Grotesk at larger sizes; and animation (the split-flap board, counters,
rings) that turns off under reduced-motion settings. The engine is unchanged from version 2. The screenshot at the
top of this page is this version.

| Version | `app.bundle.js` | Components on the page |
|---|---|---|
| First working build | 538,088 bytes | 11 |
| Tool-first redesign | 560,702 bytes | 13 |
| Startup app shell | 576,125 bytes | 13 |

## Privacy

- **Sent to Datamuse:** up to 45 individual words of the passage, each in its own request. Never the passage
  as a whole.
- **Fetched from Wikipedia:** the opening passage. Nothing about you is sent.
- **Sent for a drill (only when you hold the drill button, and only where a drill server is configured):** the two
  words of the chosen pair and the reading grade. Nothing else from the passage.
- **Kept in this browser only (`localStorage`):** practised pairs (`lexiclear.practiced.v1`), timed-read sessions
  (`lexiclear.reading.v1`) and view settings (`lexiclear.view.v1`). They never leave the device.
- **Pasted text and opened files** are read in the browser and not uploaded. The app has no accounts, sets no
  cookies and includes no analytics or tracking.

## Credits

Interface components from [21st.dev](https://21st.dev), each MIT licensed, copied into `src/parts/` with their
source recorded in each `part.json`:

- Split Flap Text, Detent Dial, Hold Button, Morph Popover, Undo Button and Status Island by
  [Kokonut UI](https://github.com/kokonut-labs/kokonutui)
- Gauge Chart by sanjaya22780 and Status Button by harimanok_, from [Animata](https://github.com/codse/animata)
- Number Ticker by [Magic UI](https://github.com/magicuidesign/magicui)
- Sliding Number by [Motion Primitives](https://github.com/ibelick/motion-primitives)
- Glass Lens Switch by Hamza Al-Bulushi (ham7a311), Vitrine
- Tabs Carriage and Tree Root Trace by nikolas-sapa
- The first version also used Auxin Canal, Cambium Lay and Flamegraph ASCII Frames by nikolas-sapa.

Libraries: [React](https://react.dev) (MIT), [Motion](https://motion.dev) (MIT), [Lucide](https://lucide.dev)
icons (ISC), [Tailwind CSS](https://tailwindcss.com) (MIT), [esbuild](https://esbuild.github.io) (MIT),
[rough-notation](https://roughnotation.com) (MIT, version 2 only).

Fonts (SIL Open Font License 1.1, in `fonts/` with their notices): Inter and Space Grotesk, loaded by the current
version. The fonts of version 2 (Newsreader, Geist, IBM Plex Mono, Instrument Serif) are still in `fonts/` but no
longer loaded.

Practice drills are written on request by [Claude](https://www.anthropic.com/claude) (Anthropic), through the
optional drill server.

## How this was built

Built with AI coding assistants, directed and tested by the author. Every version was checked in a real browser at
desktop and phone sizes before it was kept.

## Licence

[MIT](LICENSE) for the LexiClear code. Third-party components in `src/parts/` keep their own MIT licences, and the
fonts keep the SIL Open Font License.
