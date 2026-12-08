import { expect, test } from "vitest";
import { Game } from "../../src/game/game.ts";
import { CATEGORIES } from "../../src/questions/index.ts";
import { memoryStore, newGame, stateOf } from "./helpers.ts";

test("a fresh load opens setup with three blank players", () => {
  const game = new Game(CATEGORIES, memoryStore());
  expect(game.view).toBe("setup");
  expect(game.state).toBeNull();
  expect(game.players).toEqual(["", "", ""]);
  expect(game.playerName(1)).toBe("Player 2");
});

test("toggling a category twice deselects it", () => {
  const { game } = newGame();
  game.toggleCategory(CATEGORIES[0].name);
  expect(game.picked).toEqual([CATEGORIES[0].name]);
  game.toggleCategory(CATEGORIES[0].name);
  expect(game.picked).toEqual([]);
});

test("random pick gives 6 unique categories and no more can be added", () => {
  const { game } = newGame();
  game.pickRandom();
  expect(new Set(game.picked).size).toBe(6);
  const first = game.picked.slice();
  for (const c of CATEGORIES) if (!first.includes(c.name)) game.toggleCategory(c.name);
  expect(game.picked).toEqual(first);
});

test("players are limited to 2-6", () => {
  const { game } = newGame();
  for (let i = 0; i < 5; i++) game.addPlayer();
  expect(game.players.length).toBe(6);
  for (let i = 0; i < 9; i++) game.removePlayer(0);
  expect(game.players.length).toBe(2);
});

test("starting deals 6 unique columns, two questions per level in row order", () => {
  const { game } = newGame();
  game.pickRandom();
  const picked = game.picked.slice();
  game.start();
  const state = stateOf(game);
  expect(game.view).toBe("game");
  expect(state.board.map(c => c.name).sort()).toEqual(picked.slice().sort());
  expect(state.scores).toEqual([0, 0, 0]);
  expect(picked.every(n => game.played.has(n))).toBe(true);
  for (const col of state.board) {
    expect(col.clues.map(q => q[0])).toEqual([1, 1, 2, 2, 3, 3]);
    const pool = CATEGORIES.find(c => c.name === col.name)!.pool;
    expect(col.clues.every(q => pool.includes(q))).toBe(true);
  }
});

test("starting needs exactly six different categories", () => {
  const { game } = newGame();
  const names = CATEGORIES.slice(0, 6).map(c => c.name);
  game.start(names.slice(0, 5));
  game.start([...names.slice(0, 5), names[0]]);
  expect(game.state).toBeNull();
  expect(game.view).toBe("setup");
  game.start(names);
  expect(game.view).toBe("game");
});

test("random pick prefers categories not played yet", () => {
  const { game } = newGame({ started: true });
  const first = stateOf(game).board.map(c => c.name);
  game.showSetup();
  game.pickRandom();
  expect(game.picked.some(n => first.includes(n))).toBe(false);
});

test("once every category has been played, the fresh cycle starts over", () => {
  const { game } = newGame();
  for (let i = 0; i < CATEGORIES.length / 6; i++) {
    game.pickRandom();
    game.start();
  }
  expect(game.played.size).toBeLessThanOrEqual(6);
});

test("new board keeps scores and clears tiles", () => {
  const { game } = newGame({ started: true });
  game.openClue(0, 0, 100);
  game.pickPlayer(1);
  game.judge(true);
  game.showSetup();
  expect(game.view).toBe("setup");
  expect(game.picked).toEqual([]);
  game.pickRandom();
  game.start();
  expect(stateOf(game).scores).toEqual([0, 100, 0]);
  expect(stateOf(game).used).toEqual({});
});

test("removing a player drops only their score; a new player starts at 0", () => {
  const { game } = newGame({ started: true });
  stateOf(game).scores = [300, 0, -100];
  game.showSetup();
  game.removePlayer(0);
  game.addPlayer();
  expect(stateOf(game).scores).toEqual([0, -100, 0]);
  expect(game.players).toEqual(["Bo", "Cy", ""]);
  game.backToGame();
  expect(game.view).toBe("game");
  game.showSetup();
  game.pickRandom();
  game.start();
  expect(stateOf(game).scores).toEqual([0, -100, 0]);
  game.resetScores();
  expect(stateOf(game).scores).toEqual([0, 0, 0]);
});

test("every action notifies subscribers, except typing a name", () => {
  const { game } = newGame();
  let calls = 0;
  game.subscribe(() => calls++);
  game.pickRandom();
  game.start();
  expect(calls).toBe(2);
  game.renamePlayer(0, "Dee");
  expect(calls).toBe(2);
});
