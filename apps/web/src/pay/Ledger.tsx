import type { Fils } from "@payroll/engine";
import { bonusStatus } from "../demo/bonus-state";
import { settlementTotal } from "../demo/figures";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { Avatar } from "../ui/kit";
import { Money } from "../ui/Money";
import { FilterList } from "../ui/templates";
import { usePay } from "./load";
import p from "./person.module.css";
import s from "./pay.module.css";
import type { DeductionLine } from "./types";

/** R22: every deduction taken in the pay runs, June to October. */
export function Deductions() {
  const pay = usePay();
  const { t } = useLocale();
  const latest = pay.deductions[0]?.month ?? "";
  return (
    <FilterList title={t("swPay.ledTitle")}
      lede={t("swPay.ledLede", { run: pay.thisRun })}
      rows={pay.deductions} rowKey={(d) => d.id}
      searchText={(d) => `${d.name} ${d.label} ${d.month}`}
      rowHref={(d: DeductionLine) => d.ref === null
        ? hrefOf("people", d.employeeId) : hrefOf("pay-run", "loans", d.ref)}
      segments={[
        { id: "all", label: t("swPay.shAll"), match: () => true },
        { id: "now", label: latest, match: (d) => d.month === latest },
      ]}
      columns={[
        { key: "who", label: t("swPay.shPerson"), render: (d) => (
          <span className={p.person}>
            <Avatar id={d.employeeId} name={d.name} size={32} />
            {d.name}
          </span>) },
        { key: "what", label: t("swPay.ledColDeduction"),
          render: (d) => d.label },
        { key: "m", label: t("swPay.shMonth"), render: (d) => d.month },
        { key: "amt", label: t("swPay.shAmount"), end: true, render: (d) =>
          <Money value={d.amount} size="sm" /> },
      ]}
      empty={t("swPay.ledEmpty")} />
  );
}

type Item = { key: string; name: string; what: string; when: string;
  amount: Fils; outside: boolean; href: string };

/**
 * R13, as far as the records go: money paid outside the monthly run
 * (a final settlement, a salary advance) and what joins the next run
 * (corrections), and the bonus runs HR has prepared (bonus runs have
 * their own screens; they show here as one line each).
 */
export function OffCycle() {
  const pay = usePay();
  const { t } = useLocale();
  const { state } = useDemo();
  const items: Item[] = [
    ...state.bonusRuns.map((r) => ({ key: r.id, name: r.label,
      what: t("swPay.ledBonusRun", { count: r.totals.count }),
      when: bonusStatus(r) === "signed" ? (state.otherPay.runsPaid?.[r.id]
        === undefined ? t("swPay.ledBonusSigned")
        : t("swPay.ledBonusPaid"))
        : bonusStatus(r) === "declined" ? t("swPay.partsDeclined")
          : bonusStatus(r) === "waiting" ? t("swPay.ledBonusWaiting")
            : t("swPay.ledBonusDraft"), amount: r.totals.gross, outside: true,
      href: hrefOf("pay-run", "bonus", r.id) })),
    ...pay.settlements.map((x) => ({ key: `fs-${x.employeeId}`,
      name: x.name, what: t("swPay.ledFinal"),
      when: t("swPay.ledPayBy", { date: x.due }),
      amount: settlementTotal(x.total, state, x.employeeId), outside: true,
      href: hrefOf("pay-run", "settlements", x.employeeId) })),
    ...pay.loans.filter((l) => l.kind === "advance" &&
      l.status !== "closed").map((l) => ({
      key: l.ref, name: l.name, what: t("swPay.ledAdvance", { ref: l.ref }),
      when: t("swPay.ledRecovered", { month: l.firstDeduction }),
      amount: l.principal, outside: true,
      href: hrefOf("pay-run", "loans", l.ref) })),
    ...pay.corrections.map((c) => ({ key: c.id, name: c.name,
      what: t("swPay.corrLedeTo", { month: c.month }),
      when: t("swPay.ledRunOf", { run: pay.nextRun }),
      amount: c.amount, outside: false,
      href: hrefOf("pay-run", "corrections", c.id) })),
  ];
  return (
    <FilterList title={t("swPay.ledOffTitle")}
      lede={t("swPay.ledOffLede")}
      actions={state.role === "hr" ? (
        <a className={`${b.btn} ${b.primary}`}
          href={hrefOf("pay-run", "bonus")}>
          {t("swPay.shBonusRuns")}</a>) : undefined}
      rows={items} rowKey={(x) => x.key} rowHref={(x) => x.href}
      searchText={(x) => `${x.name} ${x.what}`}
      segments={[
        { id: "all", label: t("swPay.shAll"), match: () => true },
        { id: "out", label: t("swPay.ledOutside"), match: (x) => x.outside },
        { id: "next", label: t("swPay.ledInRun", { run: pay.nextRun }),
          match: (x) => !x.outside },
      ]}
      columns={[
        { key: "who", label: t("swPay.shPerson"), render: (x) => x.name },
        { key: "what", label: t("swPay.ledColWhat"), render: (x) => x.what },
        { key: "when", label: t("swPay.ledColWhen"), render: (x) =>
          <span className={s.muted}>{x.when}</span> },
        { key: "amt", label: t("swPay.shAmount"), end: true, render: (x) =>
          <Money value={x.amount} size="sm" /> },
      ]}
      empty={t("swPay.ledOffEmpty")} />
  );
}
