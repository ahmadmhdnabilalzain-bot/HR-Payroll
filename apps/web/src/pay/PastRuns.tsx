import { fils } from "@payroll/engine";
import { Explainable } from "../components/explain";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import type { MessageKey, T } from "../i18n/t";
import { Avatar, Card, StatusChip } from "../ui/kit";
import { Money } from "../ui/Money";
import { LinkItem } from "../ui/RowLink";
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
      rowHref={(x) => hrefOf("pay-run", "runs", x.r.key)}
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
  const run = pay.runs.find((r) => r.key === p.id);
  if (run === undefined) {
    return <NotFound what={t("swPay.runNoun")}
      back={{ label: t("swPay.runTitle"), href: LIST }} />;
  }
  return <RunPage r={run} />;
}

/** The state words a payslip row carries: held, left, joined. */
function SlipState(p: { id: string; month: string; held: boolean }) {
  const { t } = useLocale();
  const { data } = useDemo();
  const who = data.people.person(p.id);
  const month = p.month;
  return (
    <>
      {p.held && (
        <StatusChip tone="attention">{t("swPay.runSlipHeld")}</StatusChip>)}
      {who?.leftOn?.startsWith(month) === true && (
        <StatusChip tone="neutral">{t("swPay.runSlipLeft")}</StatusChip>)}
      {who?.joinedOn.startsWith(month) && (
        <StatusChip tone="neutral">{t("swPay.runSlipJoined")}</StatusChip>)}
    </>
  );
}

/** One person's payslip for the month: the row opens it, line by line. */
function SlipRow(p: { r: PastRunView; x: PastRunView["slips"][number] }) {
  const { t } = useLocale();
  const { data } = useDemo();
  const current = !p.r.paid;
  const held = current &&
    (data.people.payslip(p.x.employeeId)?.held ?? null) !== null;
  return (
    <LinkItem className={s.row} href={current
      ? hrefOf("people", p.x.employeeId, "payslip")
      : hrefOf("people", p.x.employeeId, "payslip", p.r.key)}>
      <Avatar id={p.x.employeeId} name={p.x.name} size={32} />
      <span className={s.rowText}>{p.x.name}
        <small>{t("swPay.shGross")}{" "}
          <Money value={p.x.gross} size="sm" /></small>
      </span>
      <SlipState id={p.x.employeeId} month={p.r.key} held={held} />
      <span className={s.rowEnd}>
        <Money value={p.x.net} size="sm" /></span>
    </LinkItem>
  );
}

function RunPage(p: { r: PastRunView }) {
  const r = p.r;
  const { t } = useLocale();
  return (
    <RecordTabs title={r.label}
      lede={r.paid
        ? t("swPay.runLedePaid", { date: r.paidOn, count: r.headcount })
        : t("swPay.runLedePrepared", { date: r.paidOn,
          count: r.headcount })}
      back={{ label: t("swPay.runTitle"), href: LIST }}
      {...(r.paid ? {} : { actions: (
        <a href={hrefOf("pay-run", "review")}>{t("swPay.runReview")}</a>) })}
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
            <Card variant="flat" pad="none">
              <ul className={s.list} aria-label={t("swPay.runWho")}>
                {r.changes.map((c) => (
                  <li key={c.employeeId} className={s.row}>
                    <Avatar id={c.employeeId} name={c.name} size={32} />
                    <span className={s.rowText}>{c.name}
                      <small>{reasonText(t, c.reasons)}</small></span>
                    <span className={s.rowEnd}><Change value={c.change} />
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
          ) },
        { id: "payslips",
          label: t("swPay.runPayslipsN", { count: r.slips.length }),
          render: () => (
            <Card variant="flat" pad="none">
              <ul className={s.list} aria-label={t("swPay.runPayslips")}>
                {r.slips.map((x) => (
                  <SlipRow key={x.employeeId} r={r} x={x} />
                ))}
              </ul>
            </Card>
          ) },
      ]} />
  );
}
