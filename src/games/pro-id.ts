import { createHash } from "node:crypto";

/** The id a pro game is stored under: Riot's (LOLTMNT…, ESPORTSTMNT…) or, without one, made from Leaguepedia's name for the game. */
export const proIdOf = (game: string) => (/^([A-Z]+TMNT\d*_\d+|pro-[0-9a-f]{12})$/.test(game) ? game : `pro-${createHash("sha1").update(game).digest("hex").slice(0, 12)}`);
