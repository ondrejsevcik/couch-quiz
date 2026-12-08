import { expect, test } from "vitest";
import { clueKey } from "../../src/game/clues.ts";
import { BOARD_SIZE } from "../../src/game/constants.ts";
import { CATEGORIES } from "../../src/questions/index.ts";
import { SOFT_HYPHENS } from "../../src/ui/labels.ts";

test("there are enough categories for a board, with unique names", () => {
  expect(CATEGORIES.length).toBeGreaterThanOrEqual(BOARD_SIZE);
  expect(new Set(CATEGORIES.map(c => c.name)).size).toBe(CATEGORIES.length);
});

test.each(CATEGORIES.map(c => [c.name, c] as const))("%s: pool shape", (_name, cat) => {
  const perLevel = [1, 2, 3].map(level => cat.pool.filter(q => q[0] === level).length);
  expect(perLevel, "100 questions: 34/33/33 across levels").toEqual([34, 33, 33]);
  for (const q of cat.pool) {
    expect(q.length === 4 && q.slice(1).every(s => typeof s === "string" && s.trim()), `[level, question, answer, Estonian]: ${q[1]}`).toBe(true);
    expect(q[1], "English line is a question").toContain("?");
    expect(q[3], `Estonian line is a question: ${q[1]}`).toContain("?");
  }
  expect(new Set(cat.pool.map(clueKey)).size, "question keys unique").toBe(cat.pool.length);
});

test("long category words have soft hyphens (phone columns)", () => {
  const longWords = CATEGORIES.flatMap(c => c.name.match(/[A-Za-z]{9,}/g) ?? []).filter(w => !SOFT_HYPHENS[w]);
  expect(longWords).toEqual([]);
});

test("soft hyphen entries spell their word", () => {
  for (const [word, hyphenated] of Object.entries(SOFT_HYPHENS)) {
    expect(hyphenated.replace(/\u00AD/g, "")).toBe(word);
    expect(hyphenated).not.toBe(word);
  }
});
