# Couch Quiz

A trivia board quiz for 2–6 players sharing one screen — phone, iPad or
desktop. Hosted on Cloudflare Workers. Don't name the TV quiz show it's modelled
on anywhere in the repo, UI, clues or GitHub description — it's a trademark.

## Architecture

Vanilla TypeScript built with Vite, deployed to Cloudflare Workers as static
assets (`wrangler.jsonc` serves `dist/`; Cloudflare builds on every push to
`main`). There is no server code and no multi-device sync: one shared device.

```
index.html            markup only; loads src/styles.css and src/main.ts
public/               copied as-is: icons, manifest, link-preview image,
                      _headers (CSP and other headers Cloudflare sends)
src/main.ts           wires localStorage + questions + UI together
src/game/             rules and state, no DOM access (unit-tested in Node)
  game.ts             Game class: all state, every action, subscribe()
  draw.ts             random category pick, drawing clues for a board
  clues.ts            clueKey (storage hash), clash (clues naming each other)
  storage.ts          save/load, validation of saved games
  constants.ts, types.ts
src/ui/               DOM rendering; reads Game's fields, calls its methods
  app.ts              mountApp: control wiring and the render loop
  setup.ts, board.ts, clue.ts, dom.ts
  labels.ts           SOFT_HYPHENS; screen.ts: the phone breakpoint
src/questions/        one file per category, listed in index.ts
src/styles.css
tests/unit/           Vitest: game logic and question-pool shape
tests/e2e/            Playwright: real browsers at four viewports
scripts/leak-check.ts answer-leak report
scripts/make-images.ts renders the PNGs in public/
```

Every `Game` action saves to storage and notifies subscribers; the UI then
re-renders everything from `Game`'s public fields. Keep that one direction:
`src/game/` must never import from `src/ui/` or touch `document`.

## Hard constraints

- **No runtime dependencies.** Nothing from npm or a CDN ships to players;
  the browser gets only this repo's own code. Dev tooling (Vite, TypeScript,
  Vitest, Playwright) is fine, but keep it short: every package is supply-chain
  surface. `.npmrc` disables install scripts, requires packages to be a week
  old, and refuses npm older than 11.10 (which would ignore that rule); don't
  loosen it. The exact `packageManager` version in `package.json` is how
  Cloudflare's build picks its npm; removing it breaks the deploy. `wrangler`
  is a dev dependency only so deploys use the locked
  version instead of whatever is newest.
- **No framework.** The UI is small render functions; that was a deliberate
  choice over React/Preact/Svelte.
- **Imports use the `.ts` extension** and types use `import type`, so Node can
  run `scripts/` directly (type stripping) with no extra tool.
- **One shared device.** No server, no multi-device sync.

## Game rules

A setup screen comes first: edit player names (2–6, blank defaults show
"Player N" — no real names in the public repo), then pick exactly 6 categories
from the pool or hit "Random 6", which prefers categories not played yet.
Players agree out loud who answers, then tap that player's button. There are
no buzzers.

Because the screen is shared, **revealing the answer reveals it to everyone**.
So there are no steals: pick a player → answer is revealed → Correct (+value)
or Wrong (−value) → back to the board either way. Wrong answers go negative.

"Nobody knows" reveals the answer without changing any score.

"New board" returns to setup; scores carry over. Adding a player starts them at
0 and removing one drops only their score, so scores stay aligned with names.
Player names, played categories, seen questions and the game in progress
(including an open clue, so a reload can't replay a seen answer) are saved in `localStorage` so a
mobile browser discarding the tab doesn't lose the game.

The board is 6 categories x 6 clues, valued 100-600. Each category has a pool
of questions; every new board draws 2 per level for each column, preferring
questions not shown before, so boards don't repeat. No final round and no
bonus wager tiles (not requested; both would need wager entry).

## Layout

The whole board must fit the viewport without scrolling on every device —
people play from a couch and won't scroll to reach the 600 row. Board rows use
`1fr` sizing and fonts use `clamp()` against both `vw` and `vh`. Two media
queries matter: `max-width: 600px` (portrait phone, tight columns) and
`max-height: 500px` (landscape phone: title hidden, scores inline, compact
clue screen so the judge buttons stay in view). Category names must be short —
max ~12 characters per word. Any word of 9+ letters needs an entry in
`SOFT_HYPHENS` in `src/ui/labels.ts` (tests enforce it) or it breaks
mid-letter in a phone column.

The e2e suite checks this at 390x844, 844x390, 1024x768 and 1440x900: no page
scroll, every tile in view, and the longest clue in the pool with six
long-named players still showing its buttons.

## Editing questions

One file per category in `src/questions/`, each exporting a `Category`. To add
a category, create its file and add it to the `CATEGORIES` list in
`src/questions/index.ts` (that order is the order on the setup screen). Each
category has a `pool` of **100 questions**, each `[level, "question", "answer", "Estonian
question"]`: 34 at level 1 (100/200), 33 at level 2 (300/400), 33 at level 3
(500/600). Tests enforce the shape and counts.

The questions were written from scratch for this repo. Don't import questions
from trivia datasets or websites — licensing was the reason to write our own.

The category list (30 at last count) should stay broad — classic trivia,
tech & internet, culture & lifestyle — so there's always something fresh to
pick. Grow it by adding whole categories; no country- or group-specific
categories (Denmark was dropped for that reason).

### Estonian translation

Some players read Estonian more easily than English, so every entry carries its
question in Estonian as the fourth element. The clue screen shows the English question with the Estonian one smaller beneath it
(side by side on landscape phones). Only the questions are translated: the UI,
category names and answers stay English. Tests require it on every entry, so a
new or edited clue needs its Estonian line too.

Translate in plain everyday Estonian, keep the facts and difficulty identical,
and never let the translation give away the answer (the leak check covers `et`).
Use established Estonian titles and place names only when sure; otherwise keep
the original. Have a fresh subagent review translations for accuracy before
committing.

### Wording: plain English, direct questions

Clues are ordinary questions that ask for the answer — "Which country…?",
"What is…?", "Who…?" — not the answer-first statement style ("This country…").
Many players are not native English speakers, so use simple, common words and
short sentences; avoid idioms, wordplay and rare vocabulary. Level 3 clues get
their difficulty from the facts, not from the phrasing.

### Difficulty

**Easy to medium.** Super hard or niche questions kill the game: if nobody
knows, nobody has fun. (An earlier "aim high" policy was reversed for exactly
this reason.) Most clues on a board should get answered by someone.

- **Level 1**: almost everyone at the table gets it.
- **Level 2**: most people get it, maybe after a moment's thought.
- **Level 3**: a well-read adult or casual fan knows it; about half the room.

Nothing harder than level 3: no obscure names, dates or numbers nobody can
reason their way to. If unsure whether a clue is too hard, it is. Avoid
trivia only one country would know.

### Every question change requires a fact-check

**Any time you add or edit a clue, fact-check the answers before committing.**
Not optional, and not "it looks right" — verify with a web search. Dispatch a
subagent with fresh context so it can't inherit assumptions from whoever wrote
the clue. Past rounds caught a river that wasn't the longest, a race that
stopped finishing in Paris, and a word credited to the wrong brother.

**Keep it fast — aim for ~90% accuracy in about a minute, not 100% in six.**
This is a party game, not a publication. A wrong clue costs an argument, not a
correction notice. So:

- Run the check on `model: haiku`. Full-strength models spend minutes writing
  prose nobody reads.
- Send a **numbered list of only the risky claims**, not "check all 36 clues".
  Pre-identify what's likely wrong; skip anything you're confident about.
- Demand terse output: `N. OK` or `N. WRONG: ... -> FIX: ...`. Explicitly ban
  preamble and summaries.
- State your own suspicion in the prompt ("I think X is wrong, verify"). It
  focuses the search and catches the cases that matter.

Watch especially for **time-sensitive claims** — "most", "largest",
"best-selling", current record holders. These were true once and rot silently.
Prefer settled history (founding dates, acquisitions, firsts) over current
standings.

Clues must also have **exactly one defensible answer**. A clue with several
valid answers causes arguments mid-game, which is the thing to avoid.

### No answer leakage

A clue must not contain its own answer, or an obvious translation or cognate of
it. Real examples that were caught and fixed:

- "This Czech beer style, born in **Plzen** in 1842" → answer *Pilsner*
- "This German brand's name means **'people's car'**" → answer *Volkswagen*
- "calls its communities **subreddits** and its users **redditors**" → *Reddit*

Also avoid one clue naming another clue's answer anywhere on the board.

Run `npm run leaks` to catch the first automatically: it reports exact-word
leaks and stem matches in the English and Estonian lines. Clues that name each
other's answers are kept off the same board at runtime (`clash()` in
`src/game/clues.ts`, with a test that deals 30 boards). The leak report
over-reports (short words like
"world" or "engine" trip it), so read the output rather than trusting the count.

### Song lyrics

Do not put song lyrics in clues — not even a single line. Build music clues
from authorship, performers, year, chart history, and background instead.

## Testing

```
npm run check        # everything below except the leak report
npm run typecheck    # tsc
npm test             # Vitest: game logic, storage, question-pool shape
npm run test:e2e     # Playwright: builds, then plays the game in real browsers
npm run leaks        # answer leakage report (read it, don't count it)
```

Run `npm run check` before every commit that touches code. The first e2e run
on a machine needs `npx playwright install chromium webkit`.

The unit tests cover rules without a DOM, so they cannot see rendering bugs: a
missing `show` class once made every clue invisible while the logic suite
passed. The e2e suite exists for that. It runs against the production build in
WebKit (phone portrait, phone landscape, tablet) and Chromium (desktop). Any
new UI behaviour needs an e2e test; any new rule needs a unit test.

In e2e tests, select the Start button by `#startGame`: the accessible name
"Start" also matches the "Startups" category chip.

## Commits

Conventional Commits. Commit after each meaningful change rather than batching.
