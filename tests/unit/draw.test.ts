import { expect, test } from "vitest";
import { clash, clueKey } from "../../src/game/clues.ts";
import { drawClues } from "../../src/game/draw.ts";
import type { Clue } from "../../src/game/types.ts";
import { CATEGORIES } from "../../src/questions/index.ts";
import { newGame, stateOf } from "./helpers.ts";

const cat = CATEGORIES[0];
const levelOne = cat.pool.filter(q => q[0] === 1);

test("unseen questions are drawn first", () => {
  const seen = new Set(levelOne.slice(2).map(clueKey));
  expect(drawClues(cat, seen).slice(0, 2).sort()).toEqual(levelOne.slice(0, 2).sort());
});

test("a fully seen level starts over", () => {
  const seen = new Set(levelOne.map(clueKey));
  expect(drawClues(cat, seen).length).toBe(6);
  expect(levelOne.some(q => seen.has(clueKey(q)))).toBe(false);
});

test("clues clash when one names the other's answer or they share one", () => {
  const gates: Clue = [1, "Who founded Microsoft?", "Bill Gates", "?"];
  const microsoft: Clue = [1, "Which company did Bill Gates found?", "Microsoft", "?"];
  const mars: Clue = [1, "Which planet is red?", "Mars", "?"];
  const pacific: Clue = [1, "What is the largest ocean?", "The Pacific Ocean", "?"];
  const alsoMars: Clue = [2, "Which planet has the moons Phobos and Deimos?", "mars (the planet)", "?"];
  expect(clash(gates, microsoft)).toBe(true);
  expect(clash(mars, alsoMars)).toBe(true);
  expect(clash(mars, pacific)).toBe(false);
});

test("answers ending in punctuation or next to accented letters are matched as whole words", () => {
  const capital: Clue = [1, "What is the capital of the United States?", "Washington, D.C.", "?"];
  const whiteHouse: Clue = [1, "Which building in Washington, D.C. is the home of the US president?", "The White House", "?"];
  const eris: Clue = [3, "Which dwarf planet is named after a goddess of strife?", "Eris", "?"];
  const event: Clue = [2, "Which phone was shown first?", "The iPhone", "Millist telefoni näidati erisündmusel esimesena?"];
  expect(clash(capital, whiteHouse)).toBe(true);
  expect(clash(eris, event)).toBe(false);
});

test("number answers do not count as mentions", () => {
  const two: Clue = [1, "How many wheels does a bicycle have?", "Two", "?"];
  const wars: Clue = [1, "How many world wars were there? Not two hundred.", "2", "?"];
  expect(clash(two, wars)).toBe(false);
});

test("no clue on a board names another clue's answer", () => {
  const { game } = newGame();
  const clashes: string[] = [];
  for (let n = 0; n < 30; n++) {
    game.pickRandom();
    game.start();
    const all = stateOf(game).board.flatMap(c => c.clues);
    all.forEach((a, i) =>
      all.forEach((b, j) => {
        if (i < j && clash(a, b)) clashes.push(`${a[2]} / ${b[2]} | ${a[1]} | ${b[1]}`);
      }),
    );
    game.showSetup();
  }
  expect(clashes).toEqual([]);
});
