import type { Level } from "./types.ts";

export const VALUES: readonly number[] = [100, 200, 300, 400, 500, 600];
/** Question level for each board row. */
export const LEVELS: readonly Level[] = [1, 1, 2, 2, 3, 3];
export const BOARD_SIZE = 6;
export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 6;
/** Blank names: the UI shows "Player N" instead. */
export const DEFAULT_PLAYERS: readonly string[] = ["", "", ""];
export const STORE_KEY = "couchquiz.v1";
