import { fils, statementsAccount } from "@payroll/engine";
import { sumExplain } from "../../components/explain/sum";
import { money } from "../../components/explain/types";
import { hrefOf } from "../../demo/route";
import { formatDate, formatMonth } from "../../i18n/format";
import { accountOf, accountsFor } from "../../ledger/accounts";
import { Money } from "../../ui/Money";
import { ReportPage, type Cell } from "../../ui/templates";
import { PeriodControls } from "./Controls";
import { Recorded } from "./Recorded";
import { useStatementsData } from "./useStatements";
import { useSay } from "./words";

const blank = (v: bigint): Cell => v === 0n ? "" : { fils: fils(v) };

/** One account for a month: opening, its lines with the balance after
 * each, and the closing. Balances are on the account's own side. */
export function AccountPage(p: { code: string }) {
  const d = useStatementsData();
  const say = useSay();
  const { ctx } = d;
  const acct = accountOf(p.code);
  const known = acct !== undefined &&
    accountsFor(d.books.api.mode).some((a) => a.code === p.code);
  const month = formatMonth(d.period, ctx.lang);
  const back = [{ label: say("crumb"),
    href: hrefOf("books", "statements") }];
  if (!known) {
    return (
      <ReportPage title={say("crumb")} period={say("prepared", { month })}
        crumbs={back} csvName="statements-account.csv"
        columns={[{ label: say("col.account") }]} rows={[]}
        note={say("acct.unknown")} />);
  }
  const a = statementsAccount(d.journals, p.code, d.period);
  const sign = acct.normal === "debit" ? 1n : -1n;
  const nat = (v: bigint) => sign * v;
  const title = say("acct.title", { account: ctx.acct(p.code) });
  const why = sumExplain({
    id: `books-statements:account:${d.period}:${p.code}`,
    title: say("acct.closing"), subject: ctx.acct(p.code),
    summary: say("acct.note"), resultLabel: say("acct.closing"),
    parts: [{ text: say("acct.opening"), value: money(fils(nat(a.opening))) },
      ...a.lines.map((l) => ({ text: `${l.number} ${l.memo}`.trim(),
        value: money(fils(nat(l.debit - l.credit))) }))],
    scope: say("ex.scope"), notComputed: [say("ex.notComputed")] });
  const rows: Cell[][] = [
    ["", "", say("acct.opening"), "", "", { fils: fils(nat(a.opening)) }],
    ...a.lines.map((l): Cell[] => [formatDate(l.date, ctx.lang), l.number,
      l.memo, blank(l.debit), blank(l.credit),
      { fils: fils(nat(l.running)) }])];
  return (
    <Recorded onOutput={(o) => d.record("account", o, p.code)}>
      <ReportPage title={title}
        period={say("prepared", { month })} crumbs={back}
        meta={<PeriodControls d={d} compare={false} />}
        figure={{ label: say("acct.closing"), explanation: why,
          value: <Money value={fils(nat(a.closing))} size="lg"
            tween={false} /> }}
        columns={[{ label: say("col.date") },
          { label: say("col.journal") }, { label: say("col.memo") },
          { label: say("col.debit"), end: true, money: true },
          { label: say("col.credit"), end: true, money: true },
          { label: say("col.balance"), end: true, money: true }]}
        rows={rows}
        total={["", "", say("acct.closing"), blank(a.debit),
          blank(a.credit), { fils: fils(nat(a.closing)) }]}
        rowHref={(r) => r === 0 ? undefined : hrefOf("ledger", "journals",
          a.lines[r - 1]?.journalId ?? "")}
        note={a.lines.length === 0 ? say("acct.none", { month })
          : say("acct.note")}
        csvName={`statements-account-${p.code}-${d.period}.csv`} />
    </Recorded>
  );
}
