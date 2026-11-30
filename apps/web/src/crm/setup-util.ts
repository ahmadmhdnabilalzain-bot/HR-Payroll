import type { ZodError } from "zod";
import type { Say, WordKey } from "./words";

/** Helpers for the CRM templates page: wording of problems, ids, fils. */

const PATH: Record<string, WordKey> = {
  stages: "set.p.stages", fields: "set.p.fields",
  offerTypes: "set.p.offerTypes", attachmentKinds: "set.p.attachmentKinds",
  renewal: "set.p.renewal", nudge: "set.p.nudge", quote: "set.p.quote",
  tiers: "set.p.tiers", options: "set.p.options",
  probability: "set.p.probability", kind: "set.p.kind",
  label: "set.p.label", id: "set.p.id", key: "set.p.key",
  name: "set.p.name", type: "set.p.type", value: "set.p.value",
  requiredAttachments: "set.p.requiredAttachments",
  requiredFields: "set.p.requiredFields", minTotal: "set.p.minTotal",
  role: "set.p.role", validityDays: "set.p.validityDays",
  vatPercent: "set.p.vatPercent", afterDays: "set.p.afterDays",
  everyDays: "set.p.everyDays", max: "set.p.max",
  termMonths: "set.p.termMonths",
  remindDaysBefore: "set.p.remindDaysBefore",
  renewalStage: "set.p.renewalStage", attachKinds: "set.p.attachKinds",
  en: "set.p.en", ar: "set.p.ar",
};

/** An issue path in words: "Stage 2 / probability". */
export function pathWords(path: readonly PropertyKey[], say: Say): string {
  const out: string[] = [];
  path.forEach((seg) => {
    if (typeof seg === "number") {
      const last = out.length - 1;
      if (last >= 0) out[last] = `${out[last]} ${seg + 1}`;
      return;
    }
    const k = PATH[String(seg)];
    out.push(k === undefined ? String(seg) : say(k));
  });
  return out.length === 0 ? say("set.p.other") : out.join(" / ");
}

const MESSAGES: [string, WordKey][] = [
  ["duplicate stage id", "set.w.dupStage"],
  ["a won stage is 100", "set.w.won100"],
  ["a lost stage is 0", "set.w.lost0"],
  ["needs a won stage", "set.w.needWon"],
  ["needs a lost stage", "set.w.needLost"],
  ["the first stage is open", "set.w.firstOpen"],
  ["unknown attachment kind", "set.w.unknownAtt"],
  ["unknown field", "set.w.unknownField"],
  ["renewal stage is not a stage", "set.w.badRenStage"],
  ["duplicate field key", "set.w.dupField"],
  ["duplicate offer type", "set.w.dupOffer"],
  ["a choice field lists", "set.w.choice"],
  ["sign-off tiers rise", "set.w.tiers"],
];
const CODES: Record<string, WordKey> = {
  too_big: "set.w.big", too_small: "set.w.small",
  invalid_type: "set.w.type", invalid_format: "set.w.format",
  unrecognized_keys: "set.w.keys",
};

/** Every issue of a failed parse, as a sentence in the page language. */
export function issueLines(err: ZodError, say: Say): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const i of err.issues) {
    const hit = MESSAGES.find(([m]) => i.message.startsWith(m));
    const key = hit?.[1] ?? CODES[i.code] ?? "set.w.other";
    const line = say("set.issue", { where: pathWords(i.path, say),
      what: say(key) });
    if (!seen.has(line)) { seen.add(line); out.push(line); }
  }
  return out;
}

/** A slug for a stage id from its English label, unique among `taken`. */
export function slugFor(label: string, taken: ReadonlySet<string>): string {
  const base = label.toLowerCase().replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "").replace(/^[^a-z]+/, "").slice(0, 30);
  const root = base === "" ? "stage" : base;
  let id = root;
  for (let n = 2; taken.has(id); n += 1) id = `${root}-${n}`;
  return id;
}

/** Fils as an AED text for an amount field: 500000 becomes "5000.00". */
export function aedText(fils: number): string {
  const c = String(fils % 100).padStart(2, "0");
  return `${Math.floor(fils / 100)}.${c}`;
}

/** A whole number from a text box; NaN when it is not one. */
export function wholeOf(text: string): number {
  return text.trim() === "" ? Number.NaN : Number(text);
}
