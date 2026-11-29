import bidiFactory from "bidi-js";

/**
 * Bidirectional text (Unicode UAX 9) through bidi-js 1.1.0. A line is
 * resolved with the paragraph direction forced (right to left on an
 * Arabic page), not guessed from its first strong letter, so a line
 * that starts with a Latin name still sits on the right.
 *
 * The result is a list of runs in VISUAL order, left to right. Each
 * run holds its text in LOGICAL (reading) order, which is what the
 * shaper needs, and says whether it reads right to left.
 */

const bidi = bidiFactory();

export interface Run {
  /** Reads right to left (an odd embedding level). */
  rtl: boolean;
  /** The run's text, in reading order, brackets already mirrored. */
  text: string;
}

/** Direction marks and isolates: they steer the algorithm, draw nothing. */
const CONTROL = /[​-‏؜‪-‮⁦-⁩﻿]/;

/** The text with every control character dropped (copy and search). */
export function stripControls(text: string): string {
  let out = "";
  for (const ch of text) if (!CONTROL.test(ch)) out += ch;
  return out;
}

export function visualRuns(text: string, base: "ltr" | "rtl"): Run[] {
  if (text === "") return [];
  const levels = bidi.getEmbeddingLevels(text, base);
  const order = bidi.getReorderedIndices(text, levels);
  const runs: Run[] = [];
  for (const i of order) {
    const ch = text[i]!;
    if (CONTROL.test(ch)) continue;
    const rtl = (levels.levels[i]! & 1) === 1;
    const shown = rtl ? bidi.getMirroredCharacter(ch) ?? ch : ch;
    const last = runs[runs.length - 1];
    if (last !== undefined && last.rtl === rtl) last.text += shown;
    else runs.push({ rtl, text: shown });
  }
  // An odd run was collected in visual order; reading order is its
  // reverse. (Surrogate pairs do not occur in the text we draw.)
  for (const r of runs) if (r.rtl) r.text = [...r.text].reverse().join("");
  return runs;
}
