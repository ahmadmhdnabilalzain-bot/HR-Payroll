import { rechargeJournals, type RechargeInput } from "./ic";
import type { EntitiesState, Recharge } from "./types";

/**
 * The group's intercompany history before anyone acts in the demo, so
 * the Recharges screen and the entity ledgers are not empty once Group
 * view is switched on. All of it is fictional: the entities are the
 * group's own (data.ts), the people the demo's seats (the HR manager
 * emp-028 and the General manager emp-001), and the rates the sample
 * rate sheet's rows of 23 Oct 2026.
 *
 * What it shows:
 * - IC-S001: the head office (Zarqan Demo Bank) charges the Digital
 *   Services subsidiary AED 42,500.00 for shared HR and finance
 *   services in October (both books in dirhams).
 * - IC-S002: the Digital Services subsidiary charges the Gulf Services
 *   entity USD 6,400.00 for platform support of the Riyadh office
 *   (dirhams in one book, riyals in the other, the dollars kept).
 *
 * Like the sample rates (money.ts `allRates`), the seed is not kept in
 * the state: the screens read it through `withSeed`, ahead of what the
 * session posts. So the start state holds no money (it stays plain
 * JSON), the counter (`seq`) is unchanged, and a recharge typed in the
 * session is numbered `IC-0022` as before.
 *
 * Each is a balanced pair: a receivable and recharge income in the
 * charging entity, the cost and a payable in the charged one. Inside
 * the group the two halves cancel, and the All entities view never
 * reads recharges (consolidate.ts adds pay cost only), so its totals
 * and every headline figure of the demo bank are as before. The ids
 * sit outside the running `IC-nnnn` sequence.
 */
const CTX = { rates: [], voids: [], edits: [] };
const HR = "emp-028";
const GM = "emp-001";

const seed = (id: string, input: RechargeInput, by: string, on: string)
  : Recharge => ({ id, ...input, by, on,
  journals: rechargeJournals(CTX, input, id) });

export const SEED_RECHARGES: readonly Recharge[] = [
  seed("IC-S001", { from: "e-bank", to: "e-digital", date: "2026-10-23",
    ccy: "AED", amount: 4_250_000n,
    memo: "Shared HR and finance services, October" }, HR, "2026-10-24"),
  seed("IC-S002", { from: "e-digital", to: "e-gulf", date: "2026-10-23",
    ccy: "USD", amount: 640_000n,
    memo: "Platform support for the Riyadh office, October" }, GM,
  "2026-10-26"),
];

/** The seeded memos in Arabic. A recharge's memo is one string (the
 * words its author typed); the seed is ours, so the list shows it in
 * the page's language. */
const SEED_MEMO_AR: Readonly<Record<string, string>> = {
  "IC-S001": "خدمات الموارد البشرية والمالية المشتركة، أكتوبر",
  "IC-S002": "دعم المنصة لمكتب الرياض، أكتوبر",
};

/** A recharge's memo in the page's language (seeded rows only). */
export const memoIn = (r: Pick<Recharge, "id" | "memo">,
  lang: "en" | "ar"): string =>
  lang === "ar" ? SEED_MEMO_AR[r.id] ?? r.memo : r.memo;

/** Every seeded row's id. */
export const SEEDED_ENTITIES: ReadonlySet<string> =
  new Set(SEED_RECHARGES.map((r) => r.id));

/** The state as the group screens read it: the seeded recharges first,
 * then the session's. Pure; the screens keep it with `useMemo`. */
export const withSeed = (e: EntitiesState): EntitiesState =>
  ({ ...e, recharges: [...SEED_RECHARGES, ...e.recharges] });
