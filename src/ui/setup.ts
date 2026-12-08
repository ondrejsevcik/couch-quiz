import { BOARD_SIZE, MAX_PLAYERS, MIN_PLAYERS } from "../game/constants.ts";
import type { Game } from "../game/game.ts";
import { $, button, el } from "./dom.ts";
import { catLabel } from "./screen.ts";

export function renderSetup(game: Game): void {
  const list = $("playerList");
  list.innerHTML = "";
  game.players.forEach((name, i) => {
    const row = el("div", "pl");
    const input = el("input");
    input.value = name;
    input.placeholder = "Player " + (i + 1);
    input.maxLength = 16;
    input.setAttribute("aria-label", "Player " + (i + 1) + " name");
    const remove = button("", "×", () => game.removePlayer(i));
    remove.title = "Remove player";
    remove.setAttribute("aria-label", "Remove " + game.playerName(i));
    // Typing saves without a re-render, so keep the remove button's label in step here.
    input.addEventListener("input", () => {
      game.renamePlayer(i, input.value);
      remove.setAttribute("aria-label", "Remove " + game.playerName(i));
    });
    row.appendChild(input);
    remove.disabled = game.players.length <= MIN_PLAYERS;
    row.appendChild(remove);
    list.appendChild(row);
  });
  $<HTMLButtonElement>("addPlayer").disabled = game.players.length >= MAX_PLAYERS;

  const grid = $("catGrid");
  grid.innerHTML = "";
  game.categories.forEach(cat => {
    const on = game.picked.includes(cat.name);
    const chip = button("chip" + (on ? " on" : ""), catLabel(cat.name), () => game.toggleCategory(cat.name));
    chip.setAttribute("aria-pressed", String(on));
    if (game.played.has(cat.name)) chip.appendChild(el("span", "tag", "played"));
    grid.appendChild(chip);
  });

  const left = BOARD_SIZE - game.picked.length;
  $("catHead").textContent =
    left > 0
      ? "Pick " + left + (game.picked.length ? " more" : "") + " categor" + (left === 1 ? "y" : "ies")
      : "Categories ready";
  const start = $<HTMLButtonElement>("startGame");
  start.disabled = game.picked.length !== BOARD_SIZE;
  start.textContent = game.state ? "Start (keep scores)" : "Start";
  $("backToGame").classList.toggle("hidden", !game.state);
}
