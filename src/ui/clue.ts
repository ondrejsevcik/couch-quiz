import type { Game } from "../game/game.ts";
import type { GameState } from "../game/types.ts";
import { $, button, el } from "./dom.ts";

/** The full-screen clue: question, then who answers, then the answer and its verdict. */
export function renderClue(game: Game, state: GameState): void {
  const modal = $("modal");
  const stage = $("mStage");
  stage.innerHTML = "";
  if (!state.open) {
    modal.classList.remove("show");
    return;
  }
  modal.classList.add("show");
  const { cat, idx, value } = state.open;
  const category = state.board[cat];
  const [, question, answer, estonian] = category.clues[idx];

  $("mCat").textContent = category.name + " — " + value;
  $("mText").textContent = question;
  $("mTextEt").textContent = estonian || "";
  $("mTextEt").classList.toggle("hidden", !estonian);
  $("mQ").classList.toggle("bi", !!estonian);

  const answerEl = $("mAnswer");
  answerEl.textContent = "Answer: " + answer;
  answerEl.classList.toggle("hidden", state.phase === "clue");

  const addRow = (buttons: HTMLButtonElement[], label?: string, className?: string) => {
    if (label) stage.appendChild(el("div", "hint", label));
    const row = el("div", "row" + (className ? " " + className : ""));
    row.style.marginTop = "14px";
    buttons.forEach(b => row.appendChild(b));
    stage.appendChild(row);
  };

  if (state.phase === "clue") {
    addRow(
      state.scores.map((_, i) => button("btn", game.playerName(i), () => game.pickPlayer(i))),
      "Who is answering?",
      "players",
    );
    addRow([button("btn ghost", "Nobody knows — reveal", () => game.reveal())]);
  }

  if (state.phase === "judge" && state.answering !== null) {
    // Everyone shares one screen, so the answer is already public.
    // No steals: score it and move straight on.
    addRow(
      [
        button("btn", "Correct  +" + value, () => game.judge(true)),
        button("btn bad", "Wrong  −" + value, () => game.judge(false)),
      ],
      game.playerName(state.answering) + " answering — was it right?",
    );
  }

  if (state.phase === "answer") {
    addRow([button("btn", "Back to board", () => game.closeClue())]);
  }

  modal.scrollTop = 0;
  // Move keyboard focus to the first action of each step.
  stage.querySelector("button")?.focus();
}
