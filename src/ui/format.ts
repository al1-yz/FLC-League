/** +1,200, −300 or 0. */
export const signed = (n: number) => (n > 0 ? "+" : n < 0 ? "−" : "") + Math.abs(n).toLocaleString("en-US");

/** Leaguepedia adds a real name to tell players apart: "Knight (Zhuo Ding)" is shown as Knight. */
export const playerName = (name: string) => name.replace(/ \(.*\)$/, "");
