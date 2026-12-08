import { expect, test, type Page } from "@playwright/test";
import { clueKey } from "../../src/game/clues.ts";
import { STORE_KEY } from "../../src/game/constants.ts";
import type { Clue, Level } from "../../src/game/types.ts";
import { CATEGORIES } from "../../src/questions/index.ts";
import { expectInViewport, startGame, tiles } from "./helpers.ts";

// People play from a couch and will not scroll: the whole board, and the
// buttons on the clue screen, must fit the viewport at every size.

const SIX_LONG_NAMES = ["Maximilian", "Bartholomew", "Wilhelmina", "Christopher", "Alexandrina", "Konstantin"];

async function expectNoPageScroll(page: Page): Promise<void> {
  const overflow = await page.evaluate(() => ({
    x: document.documentElement.scrollWidth - window.innerWidth,
    y: document.documentElement.scrollHeight - window.innerHeight,
  }));
  expect(overflow.x, "horizontal overflow").toBeLessThanOrEqual(0);
  expect(overflow.y, "vertical overflow").toBeLessThanOrEqual(0);
}

const textLength = (c: Clue): number => c[1].length + c[3].length;
const longest = (pool: readonly Clue[], level: Level): Clue[] =>
  pool.filter(c => c[0] === level).sort((a, b) => textLength(b) - textLength(a)).slice(0, 2);

/** A saved game holding each category's longest questions, with the longest of all open. */
function worstCaseSave(players: string[], phase: "clue" | "judge") {
  const columns = CATEGORIES.map(cat => ({
    name: cat.name,
    clues: ([1, 2, 3] as const).flatMap(level => longest(cat.pool, level)),
  }))
    .sort((a, b) => Math.max(...b.clues.map(textLength)) - Math.max(...a.clues.map(textLength)))
    .slice(0, 6);
  const lengths = columns[0].clues.map(textLength);
  const idx = lengths.indexOf(Math.max(...lengths));
  return {
    players,
    game: {
      board: columns.map(c => ({ name: c.name, clues: c.clues.map(clueKey) })),
      used: {},
      scores: players.map(() => 0),
      open: { cat: 0, idx, value: (idx + 1) * 100 },
      answering: phase === "judge" ? 0 : null,
      phase,
    },
  };
}

async function openSaved(page: Page, save: unknown): Promise<void> {
  await page.addInitScript(([key, value]) => localStorage.setItem(key, value), [STORE_KEY, JSON.stringify(save)]);
  await page.goto("/");
  await expect(page.locator("#modal")).toBeVisible();
}

for (const names of [["Ann", "Bo"], SIX_LONG_NAMES]) {
  test(`the whole board fits without scrolling (${names.length} players)`, async ({ page }) => {
    await startGame(page, names);
    await expectNoPageScroll(page);
    for (const header of await page.locator("#board .cat").all()) await expectInViewport(page, header);
    for (const tile of await tiles(page).all()) await expectInViewport(page, tile);
    for (const score of await page.locator("#scores .player").all()) await expectInViewport(page, score);
    await expectInViewport(page, page.getByRole("button", { name: "New board" }));
  });
}

test("category names are not cut off in their columns", async ({ page }) => {
  // The longest names in the pool, which are the likeliest to overflow.
  const widest = [...CATEGORIES].sort((a, b) => b.name.length - a.name.length).slice(0, 6);
  await page.goto("/");
  // Chips are listed in pool order.
  for (const cat of widest) await page.locator("#catGrid .chip").nth(CATEGORIES.indexOf(cat)).click();
  await page.locator("#startGame").click();
  const clipped = await page.locator("#board .cat").evaluateAll(cells =>
    cells.filter(c => c.scrollWidth > c.clientWidth + 1).map(c => c.textContent),
  );
  expect(clipped).toEqual([]);
});

test("longest clue, six players: the answer buttons are reachable without scrolling", async ({ page }) => {
  await openSaved(page, worstCaseSave(SIX_LONG_NAMES, "clue"));
  await expectInViewport(page, page.locator("#mText"));
  for (const button of await page.locator("#mStage button").all()) await expectInViewport(page, button);
});

test("longest clue: the answer and both judge buttons are reachable without scrolling", async ({ page }) => {
  await openSaved(page, worstCaseSave(SIX_LONG_NAMES, "judge"));
  await expectInViewport(page, page.locator("#mAnswer"));
  await expectInViewport(page, page.getByRole("button", { name: /^Correct/ }));
  await expectInViewport(page, page.getByRole("button", { name: /^Wrong/ }));
});

test("the setup screen keeps Start in view", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Random 6" }).click();
  await expectInViewport(page, page.locator("#startGame"));
});
