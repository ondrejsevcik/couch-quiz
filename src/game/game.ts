import { clueKey } from "./clues.ts";
import { BOARD_SIZE, MAX_PLAYERS, MIN_PLAYERS } from "./constants.ts";
import { drawClues, randomPick, shuffle } from "./draw.ts";
import { load, save, type KeyValueStore } from "./storage.ts";
import type { Category, Clue, GameState, View } from "./types.ts";

/**
 * All game state and rules, with no DOM access. Every action saves to the
 * store and notifies subscribers; the UI re-renders from the public fields.
 */
export class Game {
  readonly categories: readonly Category[];
  players: string[];
  /** Category names used in past games. */
  played: Set<string>;
  /** Keys of questions already shown, so new boards draw fresh ones first. */
  seen: Set<string>;
  /** The game in progress, or null before the first board. */
  state: GameState | null;
  /** Category names chosen on the setup screen. */
  picked: string[] = [];
  view: View;

  private readonly store: KeyValueStore;
  private readonly listeners: Array<() => void> = [];

  constructor(categories: readonly Category[], store: KeyValueStore) {
    this.categories = categories;
    this.store = store;
    const saved = load(store, categories);
    this.players = saved.players;
    this.played = saved.played;
    this.seen = saved.seen;
    this.state = saved.state;
    this.view = this.state ? "game" : "setup";
  }

  subscribe(listener: () => void): void {
    this.listeners.push(listener);
  }

  /** "Player N" for a blank name. */
  playerName(i: number): string {
    return (this.players[i] || "").trim() || "Player " + (i + 1);
  }

  /* ---------- setup ---------- */

  toggleCategory(name: string): void {
    if (this.picked.includes(name)) this.picked = this.picked.filter(n => n !== name);
    else if (this.picked.length < BOARD_SIZE) this.picked = this.picked.concat(name);
    this.changed();
  }

  pickRandom(): void {
    this.picked = randomPick(this.categories, this.played);
    this.changed();
  }

  clearPicked(): void {
    this.picked = [];
    this.changed();
  }

  /** Saves without notifying: re-rendering on every keystroke would drop input focus. */
  renamePlayer(i: number, name: string): void {
    this.players[i] = name;
    this.persist();
  }

  addPlayer(): void {
    if (this.players.length >= MAX_PLAYERS) return;
    this.players.push("");
    this.state?.scores.push(0);
    this.changed();
  }

  /** Drops only that player's score, so scores stay aligned with names. */
  removePlayer(i: number): void {
    if (this.players.length <= MIN_PLAYERS) return;
    this.players.splice(i, 1);
    this.state?.scores.splice(i, 1);
    this.changed();
  }

  showSetup(): void {
    this.picked = [];
    this.view = "setup";
    this.changed();
  }

  backToGame(): void {
    if (!this.state) return;
    this.view = "game";
    this.changed();
  }

  /** Deals a new board for the given categories. Scores carry over. */
  start(names: readonly string[] = this.picked): void {
    // A board of any other size could not be restored after a reload.
    if (names.length !== BOARD_SIZE || new Set(names).size !== BOARD_SIZE) return;
    const taken: Clue[] = [];
    const columns = names.map(name => {
      const cat = this.categories.find(c => c.name === name);
      if (!cat) throw new Error("Unknown category: " + name);
      return { name, clues: drawClues(cat, this.seen, taken) };
    });
    this.state = {
      board: shuffle(columns),
      used: {},
      scores: this.state ? this.state.scores : new Array<number>(this.players.length).fill(0),
      open: null,
      answering: null,
      phase: "board",
    };
    names.forEach(n => this.played.add(n));
    // Once everything has been played, start the "fresh" cycle again.
    if (this.categories.every(c => this.played.has(c.name))) this.played = new Set(names);
    this.view = "game";
    this.changed();
  }

  /* ---------- play ---------- */

  openClue(cat: number, idx: number, value: number): void {
    const state = this.state;
    if (!state) return;
    state.open = { cat, idx, value };
    this.seen.add(clueKey(state.board[cat].clues[idx]));
    state.phase = "clue";
    this.changed();
  }

  pickPlayer(i: number): void {
    const state = this.state;
    if (!state?.open) return;
    state.answering = i;
    state.phase = "judge";
    this.changed();
  }

  /** "Nobody knows": shows the answer without changing any score. */
  reveal(): void {
    const state = this.state;
    if (!state?.open) return;
    state.phase = "answer";
    this.changed();
  }

  judge(correct: boolean): void {
    const state = this.state;
    // Guards against a double tap landing after the clue already closed.
    if (!state?.open || state.answering === null) return;
    const { value } = state.open;
    state.scores[state.answering] += correct ? value : -value;
    this.closeClue();
  }

  closeClue(): void {
    const state = this.state;
    if (!state?.open) return;
    const { cat, idx } = state.open;
    state.used[cat + "-" + idx] = true;
    state.open = null;
    state.answering = null;
    state.phase = "board";
    this.changed();
  }

  resetScores(): void {
    if (!this.state) return;
    this.state.scores = new Array<number>(this.players.length).fill(0);
    this.changed();
  }

  /* ---------- internals ---------- */

  private persist(): void {
    save(this.store, { players: this.players, played: this.played, seen: this.seen, state: this.state });
  }

  private changed(): void {
    this.persist();
    this.listeners.forEach(fn => fn());
  }
}
