import { clash, clueKey } from "./clues.ts";
import { BOARD_SIZE } from "./constants.ts";
import type { Category, Clue, Level } from "./types.ts";

export function shuffle<T>(items: readonly T[]): T[] {
  const a = items.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Six category names: ones not played yet first, then played ones, each group shuffled. */
export function randomPick(categories: readonly Category[], played: ReadonlySet<string>): string[] {
  const names = categories.map(c => c.name);
  const fresh = names.filter(n => !played.has(n));
  const stale = names.filter(n => played.has(n));
  return shuffle(fresh).concat(shuffle(stale)).slice(0, BOARD_SIZE);
}

const LEVEL_ORDER: readonly Level[] = [1, 2, 3];

/**
 * Six questions for one category, two per level in row order. Unseen ones
 * first; once a level runs out of unseen questions it starts over (its keys
 * are removed from `seen`). Clues that clash with ones already on the board
 * (`taken`, which this appends to) are skipped if possible.
 */
export function drawClues(cat: Category, seen: Set<string>, taken: Clue[] = []): Clue[] {
  return LEVEL_ORDER.flatMap(level => {
    const tier = cat.pool.filter(c => c[0] === level);
    let fresh = tier.filter(c => !seen.has(clueKey(c)));
    if (fresh.length < 2) {
      tier.forEach(c => seen.delete(clueKey(c)));
      fresh = tier;
    }
    const stale = tier.filter(c => !fresh.includes(c));
    const order = shuffle(fresh).concat(shuffle(stale));
    const drawn: Clue[] = [];
    const take = (c: Clue) => {
      drawn.push(c);
      taken.push(c);
    };
    for (const c of order) if (drawn.length < 2 && !taken.some(t => clash(t, c))) take(c);
    for (const c of order) if (drawn.length < 2 && !drawn.includes(c)) take(c);
    return drawn;
  });
}
