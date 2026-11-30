import { formatAed, fils } from "../money";
import type { TraceLine } from "../trace-types";
import {
  LTR_ISOLATE,
  MESSAGES,
  INPUT_WORDS,
  MONEY_IDS,
  STATUS_WORDS,
  UNTRANSLATED,
  YEARS_TEXT,
  type Lang,
} from "./catalog";

/** Arabic lists use the Arabic comma. */
const LIST_SEPARATOR: Record<Lang, string> = { en: ", ", ar: "، " };

function statusList(line: TraceLine, lang: Lang): string {
  const words = STATUS_WORDS[lang];
  // A caller's override is shown as such, never as the pack's status.
  const seen = [...new Set(line.rules.map((r) =>
    r.overridden ? "overridden" : r.status))];
  if (seen.length === 0) return words["none"] ?? "";
  return seen.map((s) => words[s] ?? s).join(LIST_SEPARATOR[lang]);
}

const YEARS_PATTERN = /^(\d+) years and (\d+) days$/;

/** The catalog id of a trace line: the text before any "#code". */
export function baseId(id: string): string {
  const hash = id.indexOf("#");
  return hash === -1 ? id : id.slice(0, hash);
}

function resultText(line: TraceLine, lang: Lang): string {
  if (MONEY_IDS.includes(baseId(line.id)) && /^-?\d+$/.test(line.result)) {
    const [open, close] = LTR_ISOLATE[lang];
    return open + formatAed(fils(BigInt(line.result))) + close;
  }
  const m = line.id === "service.years" ? YEARS_PATTERN.exec(line.result)
    : null;
  if (m === null) return line.result;
  return YEARS_TEXT[lang].replace("{y}", m[1] ?? "")
    .replace("{d}", m[2] ?? "");
}

const ZERO_OUTCOMES: readonly string[] = ["not-eligible", "not-applicable"];

/** A zero gratuity line has its own message that states the reason. */
function messageKey(line: TraceLine): string {
  const outcome = line.inputs["outcome"] ?? "";
  const id = baseId(line.id);
  return id === "gratuity.total" && ZERO_OUTCOMES.includes(outcome)
    ? `${id}.${outcome}` : id;
}

function explainLine(line: TraceLine, lang: Lang): string {
  const template = MESSAGES[lang][messageKey(line)];
  const rules = statusList(line, lang);
  if (template === undefined) {
    return `${line.label}: ${line.result} (${rules}) ${UNTRANSLATED}`;
  }
  // One pass, so text substituted in is never scanned again.
  return template.replace(/\{(result|rules|in\.\w+)\}/g,
    (all, name: string) => {
      if (name === "result") return resultText(line, lang);
      if (name === "rules") return rules;
      const raw = line.inputs[name.slice(3)];
      if (raw === undefined) return all;
      return INPUT_WORDS[lang][raw] ?? raw;
    });
}

export function explainTrace(trace: TraceLine[], lang: Lang): string {
  return trace.map((line) => explainLine(line, lang)).join("\n");
}
