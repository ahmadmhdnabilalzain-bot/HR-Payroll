/**
 * Pure. Word and character error rates for choosing a transcription
 * provider on our own audio (Ruling 19). Arabic is normalised the way
 * evaluations usually do: diacritics and tatweel removed, alef forms,
 * alef maqsura and taa marbuta folded.
 */
const DIACRITICS = /[ً-ْٰـ]/g;
const PUNCT = /\p{P}/gu;

export function normalizeForWer(s: string): string[] {
  const t = s.normalize("NFC").replace(DIACRITICS, "")
    .replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه")
    .toLowerCase().replace(PUNCT, " ");
  return t.split(/\s+/).filter((w) => w !== "");
}

export interface WerResult {
  wer: number;
  substitutions: number;
  deletions: number;
  insertions: number;
  refWords: number;
}

type Cell = { cost: number; s: number; d: number; i: number };

function step(prev: Cell[], cur: Cell[], j: number, same: boolean): Cell {
  const sub = prev[j - 1]!;
  const del = prev[j]!;
  const ins = cur[j - 1]!;
  const options: Cell[] = [
    { ...sub, cost: sub.cost + (same ? 0 : 1), s: sub.s + (same ? 0 : 1) },
    { ...del, cost: del.cost + 1, d: del.d + 1 },
    { ...ins, cost: ins.cost + 1, i: ins.i + 1 },
  ];
  return options.reduce((a, b) => b.cost < a.cost ? b : a);
}

/** Levenshtein over tokens, keeping the kind of each edit. */
export function alignCounts(ref: string[], hyp: string[]): Cell {
  let prev: Cell[] = hyp.map((_, j) => ({ cost: j, s: 0, d: 0, i: j }));
  prev.push({ cost: hyp.length, s: 0, d: 0, i: hyp.length });
  for (let r = 1; r <= ref.length; r++) {
    const cur: Cell[] = [{ cost: r, s: 0, d: r, i: 0 }];
    for (let j = 1; j <= hyp.length; j++) {
      cur.push(step(prev, cur, j, ref[r - 1] === hyp[j - 1]));
    }
    prev = cur;
  }
  return prev[hyp.length]!;
}

export function wordErrorRate(ref: string, hyp: string): WerResult {
  const r = normalizeForWer(ref);
  const h = normalizeForWer(hyp);
  const c = alignCounts(r, h);
  const wer = r.length === 0 ? (h.length === 0 ? 0 : 1)
    : c.cost / r.length;
  return { wer, substitutions: c.s, deletions: c.d, insertions: c.i,
    refWords: r.length };
}

/** Over the normalised text without spaces. */
export function characterErrorRate(ref: string, hyp: string): number {
  const r = [...normalizeForWer(ref).join("")];
  const h = [...normalizeForWer(hyp).join("")];
  if (r.length === 0) return h.length === 0 ? 0 : 1;
  return alignCounts(r, h).cost / r.length;
}

/** Arabic and Latin letters both present (code-switched speech). */
export function isCodeSwitched(ref: string): boolean {
  return /[؀-ۿ]/.test(ref) && /[A-Za-z]/.test(ref);
}
