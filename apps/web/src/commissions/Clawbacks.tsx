import type { Fils } from "@payroll/engine";
import { useDemo } from "../demo/state";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { itemHref } from "../item/href";
import { Money } from "../ui/Money";
import { FilterList } from "../ui/templates";
import { NotPayroll } from "./NotPayroll";
import s from "./commissions.module.css";
import {
  LINE_WORD,
  statements,
  windowDays,
  type AgentStatement,
} from "./source";

interface Row {
  key: string;
  statement: AgentStatement;
  ref: string;
  line: string;
  cancelledOn: string;
  days: number;
  inWindow: boolean;
  amount: Fils;
}

/**
 * The cancelled policies of the month, one row each. A policy cancelled
 * inside the window gives its commission back against the payee's later
 * commission; one cancelled outside it gives nothing back. The window
 * is the company's setting.
 */
export function Clawbacks() {
  const { lang, t } = useLocale();
  const { state } = useDemo();
  const days = windowDays(state);
  const rows: Row[] = statements(days).flatMap((s) => s.clawbacks.map((c) =>
    ({ key: `${s.payee.id}:${c.ref}`, statement: s, ref: c.ref,
      line: LINE_WORD(c.line), cancelledOn: c.cancelledOn,
      days: c.daysInForce, inWindow: c.inWindow, amount: c.amount })));
  return (
    <FilterList title={t("swMisc.comCancelled")}
      lede={t("swMisc.comClawLede", { days })}
      meta={<NotPayroll />}
      back={{ label: t("swMisc.comTitle"),
        href: "#/commissions/statements" }}
      rows={rows} rowKey={(x) => x.key} summary={[]}
      searchText={(x) => `${x.statement.payee.name} ${x.ref} ${x.line}`}
      rowHref={(x) => itemHref("agent-statement", x.statement.payee.id)}
      columns={[
        { key: "p", label: t("swMisc.comColPolicy"), render: (x: Row) => (
          <span className={s.cell}>{x.ref}
            <small>{x.statement.payee.name}, {x.line}</small>
          </span>) },
        { key: "d", label: t("swMisc.comColCancelled"), render: (x) =>
          t("swMisc.comCancelledDay", { date: formatDate(x.cancelledOn,
            lang), days: x.days }) },
        { key: "w", label: t("swMisc.comColWindow"), render: (x) =>
          x.inWindow ? t("swMisc.comInside") : t("swMisc.comOutside") },
        { key: "a", label: t("swMisc.comColGivenBack"), end: true,
          render: (x) => x.amount === 0n ? t("swMisc.comNone")
            : <Money value={x.amount} size="sm" /> },
      ]}
      empty={t("swMisc.comNoneCancelled")} />
  );
}
