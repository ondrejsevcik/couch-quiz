import { BOARD_SIZE } from "../game/constants.ts";
import type { Game } from "../game/game.ts";
import type { OpenClue } from "../game/types.ts";
import { renderBoard, renderScores } from "./board.ts";
import { renderClue } from "./clue.ts";
import { $ } from "./dom.ts";
import { narrowScreen } from "./screen.ts";
import { renderSetup } from "./setup.ts";

/** Wires the page's controls to the game and re-renders on every change. */
export function mountApp(game: Game): void {
  // The clue on screen at the last render, to return focus when it closes.
  let lastOpen: OpenClue | null = null;

  function render(): void {
    const { state, view } = game;
    $("setup").classList.toggle("show", view === "setup");
    // Keep keyboard and screen-reader focus inside whichever panel is on top.
    const covered = view === "setup" || !!state?.open;
    for (const id of ["header", "scores", "board"]) $(id).inert = covered;
    if (view === "setup" || !state) {
      renderSetup(game);
      return;
    }
    renderScores(game, state);
    renderBoard(game, state);
    renderClue(game, state);
    if (lastOpen && !state.open) {
      // Focus the closed tile's next open neighbour, so keyboard play continues.
      const tiles = [...$("board").querySelectorAll("button")];
      const from = lastOpen.idx * BOARD_SIZE + lastOpen.cat;
      tiles.slice(from).concat(tiles).find(t => !t.disabled)?.focus();
    }
    lastOpen = state.open && { ...state.open };
  }

  $("toSetup").addEventListener("click", () => game.showSetup());
  $("resetScores").addEventListener("click", () => {
    if (confirm("Reset all scores to zero?")) game.resetScores();
  });
  $("addPlayer").addEventListener("click", () => game.addPlayer());
  $("randomCats").addEventListener("click", () => game.pickRandom());
  $("clearCats").addEventListener("click", () => game.clearPicked());
  $("startGame").addEventListener("click", () => {
    if (game.picked.length === BOARD_SIZE) game.start();
  });
  $("backToGame").addEventListener("click", () => game.backToGame());
  // Category labels gain soft hyphens below the phone breakpoint.
  narrowScreen.addEventListener("change", render);
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && game.view === "game" && game.state?.phase === "answer") game.closeClue();
  });

  game.subscribe(render);
  render();
}
