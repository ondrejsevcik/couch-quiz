// Reports clues that may give away their own answer: an answer word appearing
// in the English or Estonian question, exactly or as a stem.
//
//   npm run leaks
//
// It over-reports on purpose (short shared words trip it), so read the output
// rather than trusting the count. Clues naming *each other's* answers are kept
// off the same board at runtime (clash() in src/game/clues.ts), so they are
// not reported here.
import { CATEGORIES } from "../src/questions/index.ts";

const STOP = new Set(["the", "this", "a", "of", "and", "in", "on", "to", "for", "is", "was", "it", "its", "his", "her", "their", "with", "by", "from", "at", "an", "as", "that", "one", "two", "three", "all", "not", "he", "she", "they"]);
// Generic words an answer may share with its clue without giving it away
// ("Which vitamin...?" -> "Vitamin C", "What kind of rock...?" -> "Igneous rock").
const GENERIC = new Set(["vitamin", "rock", "light", "energy", "degrees", "celsius", "fahrenheit", "percent", "about", "gases", "scale", "layer", "system", "cells", "bone", "lung", "nerve", "gland", "your", "reaction", "sign", "museum", "constant", "calendar", "mount", "king", "captain", "brothers", "river", "lake", "ocean", "island", "city", "game", "games", "company", "language", "film", "movie", "series", "book", "band", "team", "planet", "star", "theory", "effect", "law", "acid", "sauce", "cheese", "wine", "beer", "dance", "style", "festival", "prize", "award", "cup", "tower", "bridge", "palace", "temple", "church", "cathedral", "wall", "gate", "square", "street", "park", "station", "mountains", "desert", "islands", "strait", "canal", "bay", "gulf", "falls", "century", "dynasty", "empire", "war", "revolution"]);

const norm = (s: string): string =>
  s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9 ]/g, " ");

let issues = 0;
for (const cat of CATEGORIES) {
  for (const [, question, answer, estonian] of cat.pool) {
    for (const text of [question, estonian]) {
      const padded = " " + norm(text) + " ";
      const words = norm(answer).split(/\s+/).filter(w => w.length > 3 && !STOP.has(w) && !GENERIC.has(w));
      const exact = words.filter(w => padded.includes(" " + w));
      const stem = words.filter(w => !exact.includes(w) && padded.includes(w.slice(0, Math.max(5, w.length - 2))));
      if (exact.length || stem.length) {
        issues++;
        console.log(`[${cat.name}] "${answer}"\n   clue: ${text}\n   exact: ${exact.join(", ") || "-"}  stem: ${stem.join(", ") || "-"}\n`);
      }
      if (norm(text).includes(norm(cat.name))) console.log(`[${cat.name}] clue repeats category name: ${text}\n`);
    }
  }
}
console.log(issues ? `${issues} potential leak(s)` : "no leaks found");
