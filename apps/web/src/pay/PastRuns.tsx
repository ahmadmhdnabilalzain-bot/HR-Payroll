import { fils } from "@payroll/engine";
import { Explainable } from "../components/explain";
import { hrefOf } from "../demo/route";
import { useLocale } from "../i18n/LocaleProvider";
import type { MessageKey, T } from "../i18n/t";
import { Money } from "../ui/Money";
import { FilterList, RecordTabs } from "../ui/templates";
import { usePay } from "./load";
import { NotFound, Status } from "./parts";
import s from "./pay.module.css";
import type { PastRunView } from "./types";

const LIST = hrefOf("pay-run", "runs");

/** A month's run. A bonus run is an Other payment, "Not a payroll"
 * (LEDGER 24ba): it is listed in Other payments, not here. */
type HistoryRow = { kind: "run"; r: PastRunView };

/** "+AED 2,000.00" or "−AED 1,180.64", signed by <Money signed>. */
export function Change(p: { value: bigint; size?: "sm" | "lg" }) {
  const { t } = useLocale();
  if (p.value === 0n) {
    return <span className={s.muted}>{t("swPay.runNoChange")}</span>;
  }
  return (
    <span className={s.change} data-sign={p.value < 0n ? "down" : "up"}>
      <Money value={fils(p.value)} size={p.size ?? "sm"} signed />
    </span>
  );
}

/** The package's reason words, as a plain sentence. */
const REASON: Record<string, MessageKey> = {
  joined: "swPay.runWhyJoined", ["left"]: "swPay.runWhyLeft",
  "basic revised": "swPay.runWhyBasic", "back pay": "swPay.runWhyBackPay",
  overtime: "swPay.runWhyOvertime", "unpaid leave": "swPay.runWhyUnpaid",
  "sick day unpaid": "swPay.runWhySick",
  "loan deduction": "swPay.runWhyLoan", other: "swPay.runWhyOther",
};
const reasonText = (t: T, xs: string[]): string => {
  const text = xs.map((x) => {
    const k = REASON[x];
    return k === undefined ? x : t(k);
  }).join(t("swPay.runListSep"));
  return text.charAt(0).toUpperCase() + text.slice(1);
};

/** R11: pay runs month by month, June to this month, with the trend. */
export function PastRuns() {
  const pay = usePay();
  const { t } = useLocale();
  const rows: HistoryRow[] = [...pay.runs].reverse().map((r) =>
    ({ kind: "run", r }));
  return (
    <FilterList title={t("swPay.runTitle")} lede={t("swPay.runLede")}
      rows={rows} rowKey={(x) => x.r.id}
      rowHref={(x) => x.r.paid
        ? hrefOf("pay-run", "runs", x.r.key) : hrefOf("pay-run", "review")}
      columns={[
        { key: "m", label: t("swPay.shMonth"), render: (x) => x.r.label },
        { key: "n", label: t("swPay.runPeople"), end: true, render: (x) =>
          <span className="tabular">{x.r.headcount}</span> },
        { key: "g", label: t("swPay.shGross"), end: true, render: (x) =>
          <Money value={x.r.gross} size="sm" /> },
        { key: "net", label: t("swPay.runNet"), end: true, render: (x) =>
          <Money value={x.r.net} size="sm" /> },
        { key: "c", label: t("swPay.runAgainst"), end: true,
          render: (x) => x.r.change === null
            ? <span className={s.muted}>{t("swPay.runFirst")}</span>
            : <Change value={x.r.change} /> },
        { key: "st", label: t("swPay.shStatus"), render: (x) => x.r.paid
          ? <Status tone="done">
            {t("swPay.runPaidOn", { date: x.r.paidOn })}</Status>
          : <Status tone="check">{t("swPay.runThisMonth")}</Status> },
      ]}
      empty={t("swPay.runEmpty")} />
  );
}

export function RunRecord(p: { id: string }) {
  const pay = usePay();
  const { t } = useLocale();
  const run = pay.runs.find((r) => r.key === p.id && r.paid);
  if (run === undefined) {
    return <NotFound what={t("swPay.runNoun")}
      back={{ label: t("swPay.runTitle"), href: LIST }} />;
  }
  return <RunPage r={run} />;
}

function RunPage(p: { r: PastRunView }) {
  const r = p.r;
  const { t } = useLocale();
  return (
    <RecordTabs title={r.label}
      lede={t("swPay.runLedePaid", { date: r.paidOn, count: r.headcount })}
      back={{ label: t("swPay.runTitle"), href: LIST }}
      stats={[
        { label: t("swPay.shNetPay"), value: (
          <Explainable explanation={r.explanation}>
            <Money value={r.net} size="lg" />
          </Explainable>) },
        { label: t("swPay.shGrossPay"), value: (
          <Explainable explanation={r.grossExplanation}>
            <Money value={r.gross} size="lg" />
          </Explainable>) },
        { label: t("swPay.runAgainst"), value: r.change === null
          ? t("swPay.runFirst") : (
            <Explainable explanation={r.changeExplanation ?? undefined}>
              <Change value={r.change} size="lg" />
            </Explainable>) },
      ]}
      tabs={[
        { id: "changes", label: t("swPay.runWho"), render: () =>
          r.changes.length === 0 ? (
            <p className={s.muted}>{t("swPay.runNoCompare")}</p>
          ) : (
            <ul className={s.list} aria-label={t("swPay.runWho")}>
              {r.changes.map((c) => (
                <li key={c.employeeId} className={s.row}>
                  <span className={s.rowText}>{c.name}
                    <small>{reasonText(t, c.reasons)}</small></span>
                  <span className={s.rowEnd}><Change value={c.change} />
                  </span>
                </li>
              ))}
            </ul>
          ) },
        { id: "payslips",
          label: t("swPay.runPayslipsN", { count: r.slips.length }),
          render: () => (
            <ul className={s.list} aria-label={t("swPay.runPayslips")}>
              {r.slips.map((x) => (
                <li key={x.employeeId} className={s.row}>
                  <span className={s.rowText}>{x.name}
                    <small>{t("swPay.shGross")}{" "}
                      <Money value={x.gross} size="sm" /></small>
                  </span>
                  <span className={s.rowEnd}>
                    <Money value={x.net} size="sm" /></span>
                </li>
              ))}
            </ul>
          ) },
      ]} />
  );
}
