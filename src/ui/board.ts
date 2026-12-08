import { VALUES } from "../game/constants.ts";
import type { Game } from "../game/game.ts";
import type { GameState } from "../game/types.ts";
import { $, el } from "./dom.ts";
import { catLabel } from "./screen.ts";

export function renderScores(game: Game, state: GameState): void {
  const scores = $("scores");
  scores.innerHTML = "";
  state.scores.forEach((score, i) => {
    const d = el("div", "player");
    d.appendChild(el("div", "nm", game.playerName(i)));
    d.appendChild(el("div", "sc" + (score < 0 ? " neg" : ""), String(score)));
    scores.appendChild(d);
  });
}

/** Six category headers, then the tiles row by row. */
export function renderBoard(game: Game, state: GameState): void {
  const board = $("board");
  board.innerHTML = "";
  state.board.forEach(cat => board.appendChild(el("div", "cat", catLabel(cat.name))));
  VALUES.forEach((value, row) => {
    state.board.forEach((cat, col) => {
      const tile = el("button", "clue-btn");
      const used = state.used[col + "-" + row];
      tile.setAttribute("aria-label", cat.name + " " + value + (used ? " used" : ""));
      if (used) {
        tile.disabled = true;
      } else {
        tile.textContent = String(value);
        tile.addEventListener("click", () => game.openClue(col, row, value));
      }
      board.appendChild(tile);
    });
  });
}
