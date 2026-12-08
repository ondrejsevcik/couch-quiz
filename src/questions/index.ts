// The category pool, in the order the setup screen lists it.
// One file per category; see CLAUDE.md for the rules on writing questions.
import type { Category } from "../game/types.ts";
import generalKnowledge from "./general-knowledge.ts";
import movies from "./movies.ts";
import food from "./food.ts";
import socialMedia from "./social-media.ts";
import internet from "./internet.ts";
import history from "./history.ts";
import geography from "./geography.ts";
import science from "./science.ts";
import space from "./space.ts";
import mythology from "./mythology.ts";
import literature from "./literature.ts";
import art from "./art.ts";
import music from "./music.ts";
import words from "./words.ts";
import architecture from "./architecture.ts";
import techGiants from "./tech-giants.ts";
import videoGames from "./video-games.ts";
import television from "./television.ts";
import sport from "./sport.ts";
import drinks from "./drinks.ts";
import animals from "./animals.ts";
import humanBody from "./human-body.ts";
import inventions from "./inventions.ts";
import crime from "./crime.ts";
import programming from "./programming.ts";
import startups from "./startups.ts";
import gadgets from "./gadgets.ts";
import fashion from "./fashion.ts";
import brands from "./brands.ts";
import boardGames from "./board-games.ts";

export const CATEGORIES: readonly Category[] = [
  generalKnowledge,
  movies,
  food,
  socialMedia,
  internet,
  history,
  geography,
  science,
  space,
  mythology,
  literature,
  art,
  music,
  words,
  architecture,
  techGiants,
  videoGames,
  television,
  sport,
  drinks,
  animals,
  humanBody,
  inventions,
  crime,
  programming,
  startups,
  gadgets,
  fashion,
  brands,
  boardGames,
];
