export type Level = 1 | 2 | 3;

/** One question: level 1 fills the 100/200 rows, 2 the 300/400, 3 the 500/600. */
export type Clue = readonly [level: Level, question: string, answer: string, estonian: string];

export interface Category {
  readonly name: string;
  readonly pool: readonly Clue[];
}

export type View = "setup" | "game";
export type Phase = "board" | "clue" | "judge" | "answer";

export interface OpenClue {
  /** Board column. */
  cat: number;
  /** Board row. */
  idx: number;
  value: number;
}

export interface BoardColumn {
  name: string;
  clues: Clue[];
}

export interface GameState {
  board: BoardColumn[];
  /** "col-row" -> true for tiles already played. */
  used: Record<string, boolean>;
  /** One score per player, in player order. */
  scores: number[];
  open: OpenClue | null;
  /** Player index while judging. */
  answering: number | null;
  phase: Phase;
}
