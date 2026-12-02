import { fils } from "@payroll/engine";
import { hrefOf } from "../demo/route";
import { Money } from "../ui/Money";
import { Guide, PageHead, ReportPage, type Cell } from "../ui/templates";
import { Page, abs, useAcct } from "./bits";
import { trialOf } from "./derive";
import { useLedger } from "./sources";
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
  if (empty) {
    return (
      <Page>
        <PageHead title={say("t.title")} lede={say("t.lede")} />
        <Guide title={say("t.none")} why={say("t.noneWhy")}
          steps={[say("t.noneS1"), say("t.noneS2"), say("t.noneS3")]}
          way={{ label: say("t.noneWay"),
            href: hrefOf("ledger", "journals") }} />
      </Page>
    );
  }
  return (
    <ReportPage title={say("t.title")} period={say("t.period")}
      figure={{ label: ok ? say("t.ok") : say("t.bad"),
        value: <Money value={fils(tb.totals.debit ?? 0n)} size="lg"
          tween={false} /> }}
      columns={[{ label: say("col.account") },
        { label: say("col.debit"), end: true, money: true },
        { label: say("col.credit"), end: true, money: true },
        { label: say("col.balance"), end: true, money: true },
        { label: say("col.side") }]}
      rows={rows}
      total={[say("col.total"), money(tb.totals.debit),
        money(tb.totals.credit), "", ""]}
      note={say("t.note")}
      csvName="trial-balance-2026-10.csv"
      framed
      rowHref={(r) => {
        const row = tb.rows[r];
        return row?.accountCode == null ? undefined
          : hrefOf("ledger", "accounts", row.accountCode);
      }} />
  );
}
