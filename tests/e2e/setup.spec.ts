import { expect, test } from "@playwright/test";
import { scores, startGame, tiles } from "./helpers.ts";

test("first visit shows setup; Start unlocks once six categories are picked", async ({ page }) => {
  await page.goto("/");
  const start = page.locator("#startGame");
  const heading = page.locator("#catHead");
  await expect(page.locator("#setup")).toBeVisible();
  await expect(heading).toHaveText("Pick 6 categories");
  await expect(start).toBeDisabled();
  await expect(page.locator("#playerList input")).toHaveCount(3);

  const chips = page.locator("#catGrid .chip");
  expect(await chips.count()).toBeGreaterThanOrEqual(6);
  for (let i = 0; i < 5; i++) await chips.nth(i).click();
  await expect(heading).toHaveText("Pick 1 more category");
  await expect(start).toBeDisabled();
  await chips.nth(5).click();
  await expect(heading).toHaveText("Categories ready");
  // A seventh pick is ignored.
  await chips.nth(6).click();
  await expect(page.locator("#catGrid .chip.on")).toHaveCount(6);

  await page.getByRole("button", { name: "Clear" }).click();
  await expect(page.locator("#catGrid .chip.on")).toHaveCount(0);
  await page.getByRole("button", { name: "Random 6" }).click();
  await expect(page.locator("#catGrid .chip.on")).toHaveCount(6);

  await start.click();
  await expect(page.locator("#setup")).toBeHidden();
  await expect(page.locator("#board .cat")).toHaveCount(6);
  await expect(tiles(page)).toHaveCount(36);
  await expect(tiles(page).first()).toHaveText("100");
  await expect(tiles(page).last()).toHaveText("600");
});

test("players: 2 to 6, typed names show on the scoreboard, blanks become Player N", async ({ page }) => {
  await page.goto("/");
  const inputs = page.locator("#playerList input");
  const add = page.getByRole("button", { name: "+ Add player" });
  await add.click();
  await add.click();
  await add.click();
  await expect(inputs).toHaveCount(6);
  await expect(add).toBeDisabled();
  for (let i = 0; i < 4; i++) await page.locator("#playerList button").first().click();
  await expect(inputs).toHaveCount(2);
  await expect(page.locator("#playerList button").first()).toBeDisabled();

  await inputs.first().fill("Ann");
  // Typing must not re-render the list, or the input would lose focus mid-word.
  await expect(inputs.first()).toBeFocused();
  await expect(page.getByRole("button", { name: "Remove Ann" })).toBeVisible();
  await page.getByRole("button", { name: "Random 6" }).click();
  await page.locator("#startGame").click();
  await expect(page.locator("#scores .nm")).toHaveText(["Ann", "Player 2"]);
  await expect(scores(page)).toHaveText(["0", "0"]);
});

test("new board returns to setup, marks played categories and keeps scores", async ({ page }) => {
  await startGame(page, ["Ann", "Bo", "Cy"]);
  await tiles(page).first().click();
  await page.getByRole("button", { name: "Bo", exact: true }).click();
  await page.getByRole("button", { name: /^Correct/ }).click();
  await expect(scores(page)).toHaveText(["0", "100", "0"]);

  await page.getByRole("button", { name: "New board" }).click();
  await expect(page.locator("#setup")).toBeVisible();
  await expect(page.locator("#catGrid .chip .tag")).toHaveCount(6);
  await expect(page.locator("#catGrid .chip.on")).toHaveCount(0);

  // Back to game leaves the board as it was.
  await page.getByRole("button", { name: "Back to game" }).click();
  await expect(tiles(page).first()).toBeDisabled();

  await page.getByRole("button", { name: "New board" }).click();
  await page.getByRole("button", { name: "Random 6" }).click();
  // Random prefers categories that have not been played.
  await expect(page.locator("#catGrid .chip.on .tag")).toHaveCount(0);
  await expect(page.locator("#startGame")).toHaveText("Start (keep scores)");
  await page.locator("#startGame").click();
  await expect(scores(page)).toHaveText(["0", "100", "0"]);
  await expect(page.locator("#board button:disabled")).toHaveCount(0);
});

test("reset scores asks first", async ({ page }) => {
  await startGame(page);
  await tiles(page).first().click();
  await page.getByRole("button", { name: "Player 1" }).click();
  await page.getByRole("button", { name: /^Wrong/ }).click();
  await expect(scores(page)).toHaveText(["-100", "0", "0"]);

  page.once("dialog", dialog => dialog.dismiss());
  await page.getByRole("button", { name: "Reset scores" }).click();
  await expect(scores(page)).toHaveText(["-100", "0", "0"]);

  page.once("dialog", dialog => dialog.accept());
  await page.getByRole("button", { name: "Reset scores" }).click();
  await expect(scores(page)).toHaveText(["0", "0", "0"]);
});
