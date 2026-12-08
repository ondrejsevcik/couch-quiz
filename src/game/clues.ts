import type { Clue } from "./types.ts";

/** Short stable key for a question (hash of its English text), for storage. */
export function clueKey(clue: Clue): string {
  let h = 5381;
  for (const ch of clue[1]) h = (h * 33 + ch.charCodeAt(0)) >>> 0;
  return h.toString(36);
}

// An answer as another clue would mention it: no "the", no brackets.
const answerText = (c: Clue): string =>
  c[2].toLowerCase().replace(/\(.*?\)/g, "").replace(/^(the|a|an) /, "").trim();

// Numbers ("Two", "1969") are too common in questions to count as mentions.
const NUMBER = /^(\d[\d,.]*|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)$/;

// Whole-word match. Letters and digits are tested the Unicode way: `\b` only
// knows ASCII, so it misses answers ending in punctuation ("Washington, D.C.")
// and sees word edges inside accented words ("bon appétit").
const mentions = (c: Clue, answer: string): boolean =>
  answer.length > 2 &&
  !NUMBER.test(answer) &&
  new RegExp("(?<![\\p{L}\\p{N}])" + answer.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(?![\\p{L}\\p{N}])", "u").test(
    (c[1] + " " + c[3]).toLowerCase(),
  );

/** Two clues clash on one board if they share an answer or one names the other's. */
export const clash = (a: Clue, b: Clue): boolean =>
  answerText(a) === answerText(b) || mentions(a, answerText(b)) || mentions(b, answerText(a));
