import { clueKey } from "./clues.ts";
import { BOARD_SIZE, DEFAULT_PLAYERS, MAX_PLAYERS, MIN_PLAYERS, STORE_KEY, VALUES } from "./constants.ts";
import type { BoardColumn, Category, GameState } from "./types.ts";

/** The part of `localStorage` the game needs; tests pass an in-memory one. */
export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface Snapshot {
  players: string[];
  played: Set<string>;
  seen: Set<string>;
  state: GameState | null;
}

type Json = Record<string, unknown>;
const isObject = (v: unknown): v is Json => typeof v === "object" && v !== null;

// Names, played categories and the game in progress survive reloads (mobile
// browsers discard background tabs). Storage failures are ignored: the game
// still works without it.

export function save(store: KeyValueStore, snap: Snapshot): void {
  const { state } = snap;
  const data = {
    players: snap.players,
    played: [...snap.played],
    seen: [...snap.seen],
    game: state && {
      // Questions are stored as keys, not text, to keep the entry small.
      board: state.board.map(c => ({ name: c.name, clues: c.clues.map(clueKey) })),
      used: state.used,
      scores: state.scores,
      open: state.open,
      answering: state.answering,
      phase: state.phase,
    },
  };
  try {
    store.setItem(STORE_KEY, JSON.stringify(data));
  } catch {
    // Private mode or a full quota: play on without saving.
  }
}

/** Reads the saved data, falling back to defaults for anything missing or malformed. */
export function load(store: KeyValueStore, categories: readonly Category[]): Snapshot {
  let saved: Json = {};
  try {
    const parsed: unknown = JSON.parse(store.getItem(STORE_KEY) ?? "null");
    if (isObject(parsed)) saved = parsed;
  } catch {
    // Unreadable storage: start fresh.
  }
  const players =
    Array.isArray(saved.players) && saved.players.length >= MIN_PLAYERS
      ? saved.players.slice(0, MAX_PLAYERS).map(p => (typeof p === "string" ? p : ""))
      : DEFAULT_PLAYERS.slice();
  // Names no longer in the pool are dropped.
  const played = new Set<string>(
    Array.isArray(saved.played) ? saved.played.filter(n => categories.some(c => c.name === n)) : [],
  );
  const seen = new Set<string>(
    Array.isArray(saved.seen) ? saved.seen.filter(k => typeof k === "string") : [],
  );
  return { players, played, seen, state: restoreGame(saved.game, players, categories) };
}

/** Rebuilds a saved game, or returns null if it no longer matches the players or questions. */
function restoreGame(g: unknown, players: readonly string[], categories: readonly Category[]): GameState | null {
  if (!isObject(g) || !Array.isArray(g.board) || !Array.isArray(g.scores)) return null;

  const board: BoardColumn[] = [];
  for (const b of g.board as unknown[]) {
    const cat = isObject(b) ? categories.find(c => c.name === b.name) : undefined;
    if (!cat || !isObject(b) || !Array.isArray(b.clues)) return null;
    const clues = b.clues.map(k => cat.pool.find(c => clueKey(c) === k));
    if (clues.length !== VALUES.length) return null;
    const found = clues.filter(c => c !== undefined);
    if (found.length !== clues.length) return null;
    board.push({ name: cat.name, clues: found });
  }
  if (board.length !== BOARD_SIZE) return null;

  const scores = g.scores as unknown[];
  if (scores.length !== players.length || !scores.every(s => Number.isFinite(s))) return null;

  const game: GameState = {
    board,
    used: isObject(g.used) ? (g.used as Record<string, boolean>) : {},
    scores: scores as number[],
    open: null,
    answering: null,
    phase: "board",
  };
  // Reopen a clue that was on screen, so a reload can't replay a seen answer.
  const o = g.open;
  if (isObject(o) && typeof o.cat === "number" && typeof o.idx === "number" && typeof o.value === "number") {
    if (board[o.cat]?.clues[o.idx] && VALUES[o.idx] === o.value) {
      game.open = { cat: o.cat, idx: o.idx, value: o.value };
      const answering = g.answering;
      if (g.phase === "judge" && typeof answering === "number" && players[answering] !== undefined) {
        game.phase = "judge";
        game.answering = answering;
      } else {
        game.phase = g.phase === "answer" ? "answer" : "clue";
      }
    }
  }
  return game;
}
