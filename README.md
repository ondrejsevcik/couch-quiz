# Couch Quiz

A trivia board for 2–6 players sharing one screen — phone, iPad or laptop.
No accounts, no server: the game runs entirely in the browser and saves its
state on the device.

On a phone, landscape gives the roomiest board; "Add to Home Screen" makes it
feel like an app.

## How to play

1. Enter player names and pick 6 of the 30 categories (or tap **Random 6**,
   which favours ones you haven't played).
2. Pick a tile. Decide out loud who answers and tap their name.
3. The answer is revealed to everyone — tap **Correct** (+value) or
   **Wrong** (−value). There are no steals. **Nobody knows** just reveals it.

Scores and the board are saved on the device, so a reload doesn't lose the
game. Each question is shown in English with an Estonian translation beneath.

## Development

Vanilla TypeScript built with [Vite](https://vite.dev). Nothing from npm ships
to players; the packages are build and test tooling only. Needs Node 22.18+ and npm 11.10+ (installs fail on older npm, because it would
ignore the package-age rule in `.npmrc`).

```
npm install
npm run dev          # local server with hot reload
npm run build        # typecheck, then build into dist/
npm run preview      # serve the built dist/
```

| Path | What lives there |
| --- | --- |
| `index.html` | Page markup |
| `src/game/` | Rules and state, no DOM: the `Game` class, clue drawing, storage |
| `src/ui/` | Rendering: setup screen, board, clue screen |
| `src/questions/` | One file per category, 100 questions each |
| `src/styles.css` | All styling |
| `public/` | Icons, web manifest, link-preview image, and `_headers` (security headers Cloudflare sends) |
| `tests/unit/` | Vitest tests for the game logic and question pools |
| `tests/e2e/` | Playwright tests that play the game in real browsers |

## Tests

```
npm run check        # typecheck + unit + end-to-end
npm test             # unit tests only (fast)
npm run test:e2e     # end-to-end only
npm run leaks        # report clues that may give away their own answer
```

The end-to-end tests build the site and play it in WebKit and Chromium at four
screen sizes (phone portrait, phone landscape, tablet, desktop). They check the
game flow, that a reload resumes where you were, and that the board and the
clue buttons fit the screen without scrolling. Before the first run, install
the browsers once:

```
npx playwright install chromium webkit
```

## Questions

Each category is a file in `src/questions/` with a pool of 100 questions,
written as `[level, "question", "answer", "Estonian question"]`. A board draws
two per level for each column, preferring questions not shown before. They are
plain-English questions ("Which country...?") that non-native speakers can
follow, kept easy to medium, and fact-checked; see `CLAUDE.md` for the rules.

## Deploying

The site is hosted on Cloudflare Workers as static assets; `wrangler.jsonc`
points Cloudflare at `dist/`. Deploys run through
[Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/), so
no credentials live in this repo. One-time setup:

1. In the Cloudflare dashboard open **Workers & Pages → Create → Import a
   repository** and pick this repo.
2. Keep the project name `couch-quiz` (it must match `name` in
   `wrangler.jsonc`).
3. Set the build command to `npm run build` and the deploy command to
   `npx wrangler deploy`. Leave the root directory as `/`.
4. Save and deploy. Every push to `main` now builds and deploys; other branches
   get preview URLs if you enable non-production branch builds.

The game is served at https://couch-quiz.ondrejsevcik.com, set by `routes` in
`wrangler.jsonc`; Cloudflare creates the DNS record and certificate on deploy.

Cloudflare's build image ships an older npm than this repo requires. The
`packageManager` field in `package.json` is what tells it which npm to use, so
keep that at an exact version of 11.10 or newer.

`wrangler.jsonc` also names `npm run build` as its own build step, so wrangler
builds `dist/` before every deploy and preview even when the dashboard's build
command is empty.

To deploy by hand instead: `npx wrangler deploy`.

`public/_headers` sets a Content-Security-Policy that only allows this site's
own files, and lets the game be embedded in a frame only on ondrejsevcik.com.
The icons and link-preview image in `public/` are rendered by
`node scripts/make-images.ts`.

## License

MIT — see [LICENSE](LICENSE).
