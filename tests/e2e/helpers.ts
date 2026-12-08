import { expect, type Locator, type Page } from "@playwright/test";

export const tiles = (page: Page): Locator => page.locator("#board button");
export const scores = (page: Page): Locator => page.locator("#scores .sc");
export const clue = (page: Page): Locator => page.locator("#modal");

/** Opens the page, optionally names the players, and starts a random board. */
export async function startGame(page: Page, names: string[] = []): Promise<void> {
  await page.goto("/");
  // Setup starts with three players; match the list to the names given.
  for (let i = 3; i < names.length; i++) await page.getByRole("button", { name: "+ Add player" }).click();
  if (names.length === 2) await page.locator("#playerList button").last().click();
  for (const [i, name] of names.entries()) await page.locator("#playerList input").nth(i).fill(name);
  await page.getByRole("button", { name: "Random 6" }).click();
  await page.locator("#startGame").click();
  await expect(tiles(page)).toHaveCount(36);
}

/** Tile at a board position; the grid lists tiles row by row. */
export const tile = (page: Page, col: number, row: number): Locator => tiles(page).nth(row * 6 + col);

/** Fails unless the element lies fully inside the viewport, i.e. reachable without scrolling. */
export async function expectInViewport(page: Page, target: Locator): Promise<void> {
  await expect(target).toBeVisible();
  const box = await target.boundingBox();
  const view = page.viewportSize();
  if (!box || !view) throw new Error("no box or viewport");
  expect(box.width, "has width").toBeGreaterThan(0);
  expect(box.height, "has height").toBeGreaterThan(0);
  expect(box.x, "left edge").toBeGreaterThanOrEqual(0);
  expect(box.y, "top edge").toBeGreaterThanOrEqual(0);
  expect(box.x + box.width, "right edge").toBeLessThanOrEqual(view.width + 0.5);
  expect(box.y + box.height, "bottom edge").toBeLessThanOrEqual(view.height + 0.5);
}
