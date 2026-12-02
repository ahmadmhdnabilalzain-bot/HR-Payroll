import { fils } from "@payroll/engine";
import { hrefOf } from "../demo/route";
import { formatDate, formatNumber } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { Money } from "../ui/Money";
import { PageFoot, PageHead, ReportPage } from "../ui/templates";
import { accountOf, accountsFor } from "./accounts";
import { abs, cell, Page, useAcct } from "./bits";
import { accountLines } from "./derive";
import { useLedger } from "./sources";
import { useSay, type WordKey } from "./words";

const LIST = hrefOf("ledger", "accounts");

/** The chart of accounts, payroll accounts marked, each opening its
 * own lines. Read only: the chart is the spec's (Appendix A). */
export function ChartPage() {
  const api = useLedger();
  const say = useSay();
  const acct = useAcct();
  const { lang } = useLocale();
  const list = accountsFor(api.mode);
  const rows = list.map((a) => [acct(a.code),
    say(`type.${a.type}` as WordKey), say(`side.${a.normal}` as WordKey),
    say(`class.${a.cls}` as WordKey),
    a.payroll === true ? say("c.payroll") : "", a.note]);
  return (
    <ReportPage title={say("c.title")} period={say("c.period")}
      figure={{ label: say("c.period"), value: say("c.count",
        { n: formatNumber(list.length, lang) }) }}
      columns={[{ label: say("col.account") }, { label: say("c.type") },
        { label: say("c.normal") }, { label: say("c.class") },
        { label: say("c.payroll") }, { label: say("c.note") }]}
      rows={rows} note={say("c.lede")} csvName="chart-of-accounts.csv"
      framed
      rowHref={(r) => {
        const a = list[r];
        return a === undefined ? undefined
          : hrefOf("ledger", "accounts", a.code);
      }} />
  );
}

/** One account's lines with the running balance; each opens its
 * journal. */
export function AccountPage(p: { code: string }) {
  const api = useLedger();
  const say = useSay();
  const acct = useAcct();
  const { lang } = useLocale();
  const a = accountOf(p.code);
  if (a === undefined) {
    return (
      <Page>
        <PageHead title={say("a.notFound")}
          crumbs={[{ label: say("c.title"), href: LIST }]} />
        <a className={`${b.btn} ${b.secondary}`} href={LIST}>
          {say("a.back")}</a>
        <PageFoot />
      </Page>
    );
  }
  const lines = accountLines(api.ledger.journals, a.code);
  const last = lines.at(-1)?.running ?? 0n;
  const side = (v: bigint): string => v === 0n ? "" : say(v > 0n
    ? "side.debit" : "side.credit");
  const rows = lines.map((x) => [formatDate(x.journal.postingDate, lang),
    x.journal.number, x.line.note === "" ? x.journal.detail : x.line.note,
    cell(x.line.debit), cell(x.line.credit),
    { fils: fils(abs(x.running)) }, side(x.running)]);
  return (
    <ReportPage title={acct(a.code)} period={say("a.lede")}
      crumbs={[{ label: say("c.title"), href: LIST }]}
      figure={{ label: `${say("a.closing")} ${side(last)}`.trim(),
        value: <Money value={fils(abs(last))} size="lg"
          tween={false} /> }}
      columns={[{ label: say("col.date") }, { label: say("col.number") },
        { label: say("col.memo") },
        { label: say("col.debit"), end: true, money: true },
        { label: say("col.credit"), end: true, money: true },
        { label: say("col.balance"), end: true, money: true },
        { label: say("col.side") }]}
      rows={rows} note={lines.length === 0 ? say("a.none") : a.note}
      csvName={`account-${a.code}.csv`}
      framed
      rowHref={(r) => {
        const x = lines[r];
        return x === undefined ? undefined
          : hrefOf("ledger", "journals", x.journal.id);
      }} />
  );
}
