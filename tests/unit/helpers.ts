import { STORE_KEY } from "../../src/game/constants.ts";
import { Game } from "../../src/game/game.ts";
import type { KeyValueStore } from "../../src/game/storage.ts";
import { CATEGORIES } from "../../src/questions/index.ts";

/** In-memory stand-in for localStorage; `data` is what a reload would see. */
export function memoryStore(initial?: unknown): KeyValueStore & { data: Record<string, string> } {
  const data: Record<string, string> = {};
  if (initial !== undefined) data[STORE_KEY] = typeof initial === "string" ? initial : JSON.stringify(initial);
  return {
    data,
    getItem: key => data[key] ?? null,
    setItem: (key, value) => {
      data[key] = value;
    },
  };
}

/** A game with three named players, optionally already on a random board. */
export function newGame({ started = false } = {}) {
  const store = memoryStore();
  const game = new Game(CATEGORIES, store);
  game.players = ["Ann", "Bo", "Cy"];
  if (started) {
    game.pickRandom();
    game.start();
  }
  return { game, store, reload: () => new Game(CATEGORIES, store) };
}

/** The in-progress state; fails the test if there is none. */
export function stateOf(game: Game) {
  if (!game.state) throw new Error("no game in progress");
  return game.state;
}
