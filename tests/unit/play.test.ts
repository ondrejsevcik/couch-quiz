import { expect, test } from "vitest";
import { clueKey } from "../../src/game/clues.ts";
import { VALUES } from "../../src/game/constants.ts";
import { newGame, stateOf } from "./helpers.ts";

test("correct answer adds the value and consumes the tile", () => {
  const { game } = newGame({ started: true });
  const state = stateOf(game);
  game.openClue(0, 2, 300);
  expect(state.phase).toBe("clue");
  expect(game.seen.has(clueKey(state.board[0].clues[2]))).toBe(true);
  game.pickPlayer(1);
  expect(state.phase).toBe("judge");
  game.judge(true);
  expect(state.scores).toEqual([0, 300, 0]);
  expect(state.used["0-2"]).toBe(true);
  expect(state.open).toBeNull();
  expect(state.phase).toBe("board");
});

test("wrong answer subtracts the value, goes negative and returns to the board", () => {
  const { game } = newGame({ started: true });
  const state = stateOf(game);
  game.openClue(1, 0, 100);
  game.pickPlayer(0);
  game.judge(false);
  expect(state.scores).toEqual([-100, 0, 0]);
  expect(state.used["1-0"]).toBe(true);
  expect(state.phase).toBe("board");
});

test("'nobody knows' reveals without changing scores", () => {
  const { game } = newGame({ started: true });
  const state = stateOf(game);
  game.openClue(2, 5, 600);
  game.reveal();
  expect(state.phase).toBe("answer");
  game.closeClue();
  expect(state.scores).toEqual([0, 0, 0]);
  expect(state.used["2-5"]).toBe(true);
});

test("a double tap on a judge button scores once", () => {
  const { game } = newGame({ started: true });
  game.openClue(3, 1, 200);
  game.pickPlayer(2);
  game.judge(true);
  game.judge(true);
  game.closeClue();
  expect(stateOf(game).scores).toEqual([0, 0, 200]);
});

test("player actions without an open clue do nothing", () => {
  const { game } = newGame({ started: true });
  game.pickPlayer(0);
  game.reveal();
  game.judge(true);
  expect(stateOf(game).phase).toBe("board");
  expect(stateOf(game).scores).toEqual([0, 0, 0]);
});

test("all 36 tiles are playable", () => {
  const { game } = newGame({ started: true });
  for (let col = 0; col < 6; col++) {
    for (let row = 0; row < 6; row++) {
      game.openClue(col, row, VALUES[row]);
      game.closeClue();
    }
  }
  expect(Object.keys(stateOf(game).used).length).toBe(36);
});
