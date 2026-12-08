import { expect, test } from "@playwright/test";
import { clue, scores, startGame, tile, tiles } from "./helpers.ts";

test("correct answer: question, pick a player, answer revealed, score added, tile used", async ({ page }) => {
  await startGame(page, ["Ann", "Bo", "Cy"]);
  await tile(page, 2, 2).click();

  await expect(clue(page)).toBeVisible();
  await expect(page.locator("#mCat")).toContainText("300");
  await expect(page.locator("#mText")).toBeVisible();
  await expect(page.locator("#mText")).toContainText("?");
  // The Estonian translation sits under the English question.
  await expect(page.locator("#mTextEt")).toBeVisible();
  await expect(page.locator("#mTextEt")).toContainText("?");
  await expect(page.locator("#mAnswer")).toBeHidden();
  await expect(page.locator("#mStage .players button")).toHaveText(["Ann", "Bo", "Cy"]);

  await page.getByRole("button", { name: "Bo", exact: true }).click();
  await expect(page.locator("#mAnswer")).toBeVisible();
  await expect(page.locator("#mAnswer")).toContainText(/^Answer: \S/);
  await expect(page.locator("#mStage .hint")).toHaveText("Bo answering — was it right?");

  await page.getByRole("button", { name: /^Correct/ }).click();
  await expect(clue(page)).toBeHidden();
  await expect(scores(page)).toHaveText(["0", "300", "0"]);
  await expect(tile(page, 2, 2)).toBeDisabled();
  await expect(tile(page, 2, 2)).toHaveText("");
  await expect(page.locator("#board button:disabled")).toHaveCount(1);
});

test("wrong answer subtracts and can go negative", async ({ page }) => {
  await startGame(page);
  await tile(page, 0, 5).click();
  await page.getByRole("button", { name: "Player 3" }).click();
  await page.getByRole("button", { name: /^Wrong/ }).click();
  await expect(clue(page)).toBeHidden();
  await expect(scores(page)).toHaveText(["0", "0", "-600"]);
  await expect(scores(page).nth(2)).toHaveClass(/neg/);
});

test("nobody knows: answer shown, no score change, tile used", async ({ page }) => {
  await startGame(page);
  await tile(page, 5, 0).click();
  await page.getByRole("button", { name: /^Nobody knows/ }).click();
  await expect(page.locator("#mAnswer")).toBeVisible();
  await expect(page.getByRole("button", { name: /^(Correct|Wrong)/ })).toHaveCount(0);
  await page.getByRole("button", { name: "Back to board" }).click();
  await expect(clue(page)).toBeHidden();
  await expect(scores(page)).toHaveText(["0", "0", "0"]);
  await expect(tile(page, 5, 0)).toBeDisabled();
});

test("Escape closes a revealed answer, but not an unanswered clue", async ({ page }) => {
  await startGame(page);
  await tile(page, 1, 1).click();
  await page.keyboard.press("Escape");
  await expect(clue(page)).toBeVisible();
  await page.getByRole("button", { name: /^Nobody knows/ }).click();
  await page.keyboard.press("Escape");
  await expect(clue(page)).toBeHidden();
  await expect(tile(page, 1, 1)).toBeDisabled();
});

test("a reload keeps the board, scores and used tiles", async ({ page }) => {
  await startGame(page, ["Ann", "Bo"]);
  await tile(page, 3, 3).click();
  await page.getByRole("button", { name: "Ann", exact: true }).click();
  await page.getByRole("button", { name: /^Correct/ }).click();
  const categories = await page.locator("#board .cat").allTextContents();

  await page.reload();
  await expect(page.locator("#setup")).toBeHidden();
  await expect(page.locator("#board .cat")).toHaveText(categories);
  await expect(page.locator("#scores .nm")).toHaveText(["Ann", "Bo"]);
  await expect(scores(page)).toHaveText(["400", "0"]);
  await expect(tile(page, 3, 3)).toBeDisabled();
  await expect(page.locator("#board button:disabled")).toHaveCount(1);
});

test("a reload mid-clue reopens the same clue, so a seen answer cannot be replayed", async ({ page }) => {
  await startGame(page, ["Ann", "Bo"]);
  await tile(page, 4, 4).click();
  const question = await page.locator("#mText").textContent();

  await page.reload();
  await expect(clue(page)).toBeVisible();
  await expect(page.locator("#mText")).toHaveText(question ?? "");
  await expect(page.locator("#mAnswer")).toBeHidden();

  await page.getByRole("button", { name: "Bo", exact: true }).click();
  const answer = await page.locator("#mAnswer").textContent();
  await page.reload();
  await expect(page.locator("#mAnswer")).toHaveText(answer ?? "");
  await expect(page.locator("#mStage .hint")).toHaveText("Bo answering — was it right?");
  await page.getByRole("button", { name: /^Wrong/ }).click();
  await expect(scores(page)).toHaveText(["0", "-500"]);
});

test("every tile on the board can be played", async ({ page }) => {
  await startGame(page);
  for (let i = 0; i < 36; i++) {
    await tiles(page).nth(i).click();
    await page.getByRole("button", { name: /^Nobody knows/ }).click();
    await page.getByRole("button", { name: "Back to board" }).click();
  }
  await expect(page.locator("#board button:disabled")).toHaveCount(36);
});
