import { Game } from "./game/game.ts";
import type { KeyValueStore } from "./game/storage.ts";
import { CATEGORIES } from "./questions/index.ts";
import { mountApp } from "./ui/app.ts";

// Reached lazily: merely touching `localStorage` throws in some privacy modes,
// and the game catches that per call.
const store: KeyValueStore = {
  getItem: key => localStorage.getItem(key),
  setItem: (key, value) => localStorage.setItem(key, value),
};

mountApp(new Game(CATEGORIES, store));
