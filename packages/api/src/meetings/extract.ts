import { EXTRACTION_LIMITS } from "@payroll/contract";
import { z } from "zod";

/**
 * Pure (Ruling 16). Model output is validated, not trusted: every
 * accepted line has a verbatim quote from the segments it cites
 * (whitespace aside), times come from those segments, and due and
 * assignee suggestions survive only when said in the quote. Nothing
 * here maps anything to a user id.
 */
export type RejectReason = "NOT_JSON" | "SCHEMA" | "NO_QUOTE" |
  "BAD_SEGMENT" | "SPAN_TOO_LONG" | "QUOTE_NOT_FOUND" | "DUPLICATE" |
  "OVER_LIMIT" | "TOO_LONG";

export interface ExtractSegment {
  index: number;
  startMs: number;
  endMs: number;
  label: string;
  text: string;
}

export interface Accepted {
  text: string;
  quote: string;
  segmentFrom: number;
  segmentTo: number;
  startMs: number;
  endMs: number;
  segmentText: string;
  speakerLabels: string[];
  suggestedAssignee: string | null;
  suggestedDue: string | null;
}

export interface Extraction {
  points: Accepted[];
  items: Accepted[];
  rejected: { kind: "point" | "item"; reason: RejectReason }[];
  flags: string[];
}

export function normalizeQuote(s: string): string {
  return s.normalize("NFC").replace(/\s+/g, " ").trim();
}

// Unknown keys on an item (a model's own times) are dropped, never
// used; unknown keys at the top level make the output invalid.
const Line = z.object({ text: z.string(), quote: z.string(),
  segmentFrom: z.number(), segmentTo: z.number() });
const Action = Line.extend({ suggestedAssignee: z.string().nullable(),
  suggestedDue: z.string().nullable() });
const Output = z.strictObject({ points: z.array(Line),
  actions: z.array(Action) });
type RawLine = z.infer<typeof Action> | z.infer<typeof Line>;

interface Ctx { segs: ExtractSegment[]; names: Map<string, string>;
  out: Extraction; seen: Set<string> }

function cite(c: Ctx, r: RawLine): RejectReason | Omit<Accepted,
  "suggestedAssignee" | "suggestedDue"> {
  if (normalizeQuote(r.quote) === "") return "NO_QUOTE";
  const [from, to] = [r.segmentFrom, r.segmentTo];
  if (!Number.isInteger(from) || !Number.isInteger(to) || from < 0 ||
    to < from || to >= c.segs.length) return "BAD_SEGMENT";
  if (to - from + 1 > EXTRACTION_LIMITS.spanMaxSegments) {
    return "SPAN_TOO_LONG";
  }
  if (r.quote.length > EXTRACTION_LIMITS.quoteMaxChars ||
    normalizeQuote(r.text) === "" ||
    r.text.length > EXTRACTION_LIMITS.textMaxChars) return "TOO_LONG";
  const cited = c.segs.slice(from, to + 1);
  const segmentText = cited.map((s) => s.text).join(" ");
  const quote = normalizeQuote(r.quote);
  if (!normalizeQuote(segmentText).includes(quote)) return "QUOTE_NOT_FOUND";
  return { text: normalizeQuote(r.text), quote, segmentFrom: from,
    segmentTo: to, startMs: cited[0]!.startMs,
    endMs: cited.at(-1)!.endMs, segmentText,
    speakerLabels: [...new Set(cited.map((s) => s.label))] };
}

function suggestions(c: Ctx, a: Omit<Accepted, "suggestedAssignee" |
  "suggestedDue">, r: RawLine): Accepted {
  const raw = r as Partial<z.infer<typeof Action>>;
  const due = raw.suggestedDue ?? null;
  const who = raw.suggestedAssignee ?? null;
  const inQuote = (v: string) => a.quote.includes(normalizeQuote(v));
  const speakers = a.speakerLabels.map((l) => c.names.get(l) ?? l);
  const keepDue = due !== null && normalizeQuote(due) !== "" && inQuote(due);
  const keepWho = who !== null && normalizeQuote(who) !== "" &&
    (inQuote(who) || speakers.includes(normalizeQuote(who)));
  if (due !== null && !keepDue) c.out.flags.push("DUE_NOT_IN_QUOTE");
  if (who !== null && !keepWho) c.out.flags.push("ASSIGNEE_NOT_IN_QUOTE");
  return { ...a, suggestedDue: keepDue ? normalizeQuote(due!) : null,
    suggestedAssignee: keepWho ? normalizeQuote(who!) : null };
}

function take(c: Ctx, kind: "point" | "item", r: RawLine): void {
  const list = kind === "point" ? c.out.points : c.out.items;
  const max = kind === "point" ? EXTRACTION_LIMITS.points
    : EXTRACTION_LIMITS.items;
  const a = cite(c, r);
  const reject = (reason: RejectReason) =>
    void c.out.rejected.push({ kind, reason });
  if (typeof a === "string") return reject(a);
  const key = `${kind}|${a.text}|${a.quote}`;
  if (c.seen.has(key)) return reject("DUPLICATE");
  if (list.length >= max) return reject("OVER_LIMIT");
  c.seen.add(key);
  list.push(suggestions(c, a, r));
}

/** `speakerNames`: label to the organiser's mapped name, if any. */
export function validateExtraction(raw: string, segments: ExtractSegment[],
  speakerNames: Map<string, string>): Extraction {
  const out: Extraction = { points: [], items: [], rejected: [], flags: [] };
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    out.rejected.push({ kind: "item", reason: "NOT_JSON" });
    return out;
  }
  const p = Output.safeParse(json);
  if (!p.success) {
    out.rejected.push({ kind: "item", reason: "SCHEMA" });
    return out;
  }
  const c: Ctx = { segs: segments, names: speakerNames, out,
    seen: new Set() };
  for (const r of p.data.points) take(c, "point", r);
  for (const r of p.data.actions) take(c, "item", r);
  out.flags = [...new Set(out.flags)];
  return out;
}
