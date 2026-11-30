import vo from "./vo.json";
import { FPS } from "./theme";

type Word = { w: string; s: number; e: number };
type Line = { id: string; scene: string; text: string; start: number; end: number; words: Word[] };
export const LINES = (vo as unknown as { lines: Line[] }).lines;
export const SCENES = (vo as unknown as { scenes: { id: string; name: string; start: number; end: number }[] }).scenes;

/** A moment: absolute seconds, or [voice line id, word index, offset seconds] (the start of that word). */
export type At = number | readonly [string, number, number?];
export const sec = (a: At): number => {
  if (typeof a === "number") return a;
  const l = LINES.find((x) => x.id === a[0]);
  if (!l) throw new Error("no voice line " + a[0]);
  return l.words[Math.min(a[1], l.words.length - 1)].s + (a[2] ?? 0);
};
export const fr = (a: At): number => Math.round(sec(a) * FPS);
