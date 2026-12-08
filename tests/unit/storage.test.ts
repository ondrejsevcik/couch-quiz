import { expect, test } from "vitest";
import { STORE_KEY } from "../../src/game/constants.ts";
import { Game } from "../../src/game/game.ts";
import { CATEGORIES } from "../../src/questions/index.ts";
import { memoryStore, newGame, stateOf } from "./helpers.ts";

const boot = (saved: unknown) => new Game(CATEGORIES, memoryStore(saved));

test("a reload resumes the game: board, scores, used tiles, names, seen questions", () => {
  const { game, reload } = newGame({ started: true });
  game.openClue(0, 2, 300);
  game.pickPlayer(1);
  game.judge(true);
  game.openClue(2, 5, 600);
  game.reveal();
  game.closeClue();

  const again = reload();
  expect(again.view).toBe("game");
  expect(again.players).toEqual(["Ann", "Bo", "Cy"]);
  expect(stateOf(again).scores).toEqual([0, 300, 0]);
  expect(stateOf(again).used).toEqual({ "0-2": true, "2-5": true });
  expect(stateOf(again).board).toEqual(stateOf(game).board);
  expect(again.seen).toEqual(game.seen);
  expect(again.played).toEqual(game.played);
});

test("a reload reopens a clue at the step it was on", () => {
  const { game, reload } = newGame({ started: true });
  game.openClue(3, 1, 200);
  expect(stateOf(reload())).toMatchObject({ phase: "clue", open: { cat: 3, idx: 1, value: 200 } });
  game.pickPlayer(2);
  expect(stateOf(reload())).toMatchObject({ phase: "judge", answering: 2, open: { cat: 3, idx: 1 } });
  game.closeClue();
  game.openClue(0, 0, 100);
  game.reveal();
  expect(stateOf(reload())).toMatchObject({ phase: "answer", answering: null });
});

test("typed names are saved without a re-render", () => {
  const { game, reload } = newGame();
  game.renamePlayer(0, "Dee");
  expect(reload().players[0]).toBe("Dee");
});

test("corrupt or unreadable storage falls back to defaults", () => {
  expect(boot({ played: 5, players: [1, 2] }).view).toBe("setup");
  expect(boot("{not json").players.length).toBe(3);
  expect(boot("5").players.length).toBe(3);
  expect(boot({ played: ["Denmark"] }).played.size).toBe(0);
});

test("a saved game that no longer matches falls back to setup", () => {
  const { game, store } = newGame({ started: true });
  expect(game.view).toBe("game");
  const tamper = (change: (saved: any) => void) => {
    const saved = JSON.parse(store.data[STORE_KEY]);
    change(saved);
    return boot(saved);
  };
  expect(tamper(s => (s.game.board[0].clues[0] = "gone")).view, "removed question").toBe("setup");
  expect(tamper(s => (s.game.board[0].name = "Denmark")).view, "removed category").toBe("setup");
  expect(tamper(s => s.game.board.pop()).view, "short board").toBe("setup");
  expect(tamper(s => s.game.scores.pop()).view, "scores out of step with players").toBe("setup");
  expect(tamper(s => (s.game.scores[0] = "lots")).view, "non-numeric score").toBe("setup");
  expect(tamper(() => {}).view, "untouched save still loads").toBe("game");
});

test("storage that throws does not stop the game", () => {
  const broken = {
    getItem(): string | null {
      throw new Error("denied");
    },
    setItem(): void {
      throw new Error("denied");
    },
  };
  const game = new Game(CATEGORIES, broken);
  game.pickRandom();
  game.start();
  expect(game.view).toBe("game");
});
