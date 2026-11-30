import {
  EMIRATI_RULES,
  emiratiRule,
  formatAed,
  fils,
  type EmiratiRule,
  type EmiratiStatus,
} from "@payroll/engine";
import type { ReactNode } from "react";
import { useMaskText } from "../ui/mask";
import s from "../intel/workforce/intel.module.css";
import type { Say, WordKey } from "./words";

const ST: Record<EmiratiStatus, WordKey> = { official: "st.official",
  "single-source": "st.single-source", convention: "st.convention",
  unsourced: "st.unsourced" };

/**
 * A figure is never shown bare. `Fig` prints the value and, beside it,
 * the weakest status of the rules it rests on, the weakest tier, and the
 * lawyer flag; `data-figure` and `data-flag` let a test prove none is
 * missing. A plain count of people carries no rule and says so.
 */
const WEAK: readonly EmiratiStatus[] = ["unsourced", "convention",
  "single-source", "official"];

export interface Marks { status: EmiratiStatus; tier: number | null;
  lawyer: boolean; rules: EmiratiRule[] }

export function marksOf(keys: readonly string[]): Marks {
  const rules = keys.map((k) => emiratiRule(k));
  const status = rules.map((r) => r.status).sort((a, b) =>
    WEAK.indexOf(a) - WEAK.indexOf(b))[0] ?? "unsourced";
  const tiers = rules.map((r) => r.tier).filter((t) => t !== null);
  return { status, tier: tiers.length === 0 ? null : Math.max(...tiers),
    lawyer: rules.some((r) => r.lawyerVerify), rules };
}

/** The flag: status, tier and the lawyer mark. */
export function RuleFlag(p: { keys: readonly string[]; say: Say }) {
  const m = marksOf(p.keys);
  const tip = m.rules.map((r) => `${r.key}: ${r.note}`).join(" ");
  return (
    <span className={s.row} data-flag={m.status} title={tip}>
      <span className={s.mark}>{p.say(ST[m.status])}
        {m.tier === null ? "" : `, ${p.say("flag.tier", { n: m.tier })}`}
      </span>
      {m.lawyer && <span className={`${s.mark} ${s.markStrong}`}>
        {p.say("flag.lawyer")}</span>}
    </span>
  );
}

/** A value with its flag. Keys null: a count of people, no rule. */
export function Fig(p: { id: string; keys: readonly string[] | null;
  say: Say; children: ReactNode }) {
  if (p.keys === null) {
    return <span data-count={p.id}>{p.children}</span>;
  }
  if (p.keys.length === 0) return <span>{p.children}</span>;
  return (
    <span data-figure={p.id}>
      {p.children}{" "}
      <RuleFlag keys={p.keys} say={p.say} />
    </span>
  );
}

const PERCENT = /Bps|sectorTarget/;
const MONEY = /Fils$|\.fine_\d$|\.fine\./;

/** A rule's value for a table: percent, AED or plain. */
export function valueText(r: EmiratiRule, say: Say): string {
  if (r.value === null) return say("rules.notFound");
  if (typeof r.value === "number") {
    if (PERCENT.test(r.key)) return `${(r.value / 100).toFixed(
      r.value % 100 === 0 ? 0 : 1)}%`;
    if (MONEY.test(r.key)) return formatAed(fils(BigInt(r.value)));
  }
  return String(r.value);
}

function datesText(r: EmiratiRule, say: Say): string {
  const from = r.effectiveFrom === null ? null
    : say("rules.since", { from: r.effectiveFrom });
  const to = r.effectiveTo === null ? null
    : say("rules.until", { to: r.effectiveTo });
  return [from, to].filter((x) => x !== null).join(" ") ||
    say("rules.notStated");
}

/** The rules a screen used, with value, status, dates and source. */
export function RulesTable(p: { keys: readonly string[]; say: Say }) {
  const rules = p.keys.map((k) => emiratiRule(k));
  const mask = useMaskText();
  return (
    <details>
      <summary className={s.muted}>{p.say("rules.title")}</summary>
      <div className={s.tableWrap}>
        <table className={s.table} data-rules="">
          <thead><tr>
            <th scope="col">{p.say("rules.key")}</th>
            <th scope="col">{p.say("rules.value")}</th>
            <th scope="col">{p.say("rules.status")}</th>
            <th scope="col">{p.say("rules.dates")}</th>
            <th scope="col">{p.say("rules.source")}</th></tr></thead>
          <tbody>
            {rules.map((r) => (
              <tr key={r.key}>
                <td>{r.key}</td>
                <td>{mask(valueText(r, p.say))}</td>
                <td><RuleFlag keys={[r.key]} say={p.say} /></td>
                <td>{datesText(r, p.say)}</td>
                <td>{r.note}{" "}{r.sourceIds.length === 0 ? "" :
                  r.sourceIds.join(", ")}</td>
              </tr>))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

/** Every rule of the pack, for a complete table. */
export const ALL_KEYS: readonly string[] = EMIRATI_RULES.map((r) => r.key);
