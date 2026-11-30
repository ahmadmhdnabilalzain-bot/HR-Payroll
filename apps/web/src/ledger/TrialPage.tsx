import { fils } from "@payroll/engine";
import { hrefOf } from "../demo/route";
import { Money } from "../ui/Money";
import { ReportPage, type Cell } from "../ui/templates";
import { abs, useAcct } from "./bits";
import { trialOf } from "./derive";
import { useLedger } from "./sources";
import { trialRowExplain, trialTotalExplain } from "./trialExplain";
import { useSay } from "./words";

const money = (v: bigint | null): Cell =>
  v === null || v === 0n ? "" : { fils: fils(v) };

/** The trial balance: the engine's builder over every posted journal.
 * The two columns add up to the same figure, and a test holds it. */
export function TrialPage() {
  const api = useLedger();
  const say = useSay();
  const acct = useAcct();
  const tb = trialOf(api.ledger.journals, api.mode, true);
  const rows: Cell[][] = tb.rows.map((r) => [r.accountCode === null
    ? r.name : acct(r.accountCode), money(r.debit), money(r.credit),
  r.closing === null ? "" : { fils: fils(abs(r.closing)) },
  r.closing === null || r.closing === 0n ? "" : say(r.closing > 0n
    ? "side.debit" : "side.credit")]);
  const ok = tb.balanced && tb.totals.debit === tb.totals.credit;
  const empty = tb.rows.length === 0;
  // The dotted working only exists once something is posted.
  const why = empty ? undefined
    : trialTotalExplain(say, tb, "debit", acct);
  return (
    <ReportPage title={say("t.title")} period={say("t.period")}
      figure={{ label: ok ? say("t.ok") : say("t.bad"),
        explanation: why,
        value: <Money value={fils(tb.totals.debit ?? 0n)} size="lg"
          tween={false} /> }}
      columns={[{ label: say("col.account") },
        { label: say("col.debit"), end: true, money: true },
        { label: say("col.credit"), end: true, money: true },
        { label: say("col.balance"), end: true, money: true },
        { label: say("col.side") }]}
      rows={rows}
      {...(empty ? {} : { explain: (r: number, c: number) => {
        if (c !== 1 && c !== 2) return undefined;
        const side = c === 1 ? "debit" : "credit";
        if (r === tb.rows.length) {
          return trialTotalExplain(say, tb, side, acct);
        }
        const code = tb.rows[r]?.accountCode;
        return code == null ? undefined
          : trialRowExplain(say, api.ledger.journals, code, side, acct);
      } })}
      {...(empty ? {} : { total: [say("col.total"), money(tb.totals.debit),
        money(tb.totals.credit), "", ""] })}
      {...(empty ? { empty: { title: say("t.none") } } : {})}
      note={empty ? undefined : say("t.note")}
      csvName="trial-balance-2026-10.csv"
      rowHref={(r) => {
        const row = tb.rows[r];
        return row?.accountCode == null ? undefined
          : hrefOf("ledger", "accounts", row.accountCode);
      }} />
  );
}
