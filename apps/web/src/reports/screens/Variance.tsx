import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { areaHref } from "../dash/itemSeam";
import { Icon } from "../../ui/Icon";
import { MINUS } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import type { T } from "../../i18n/t";
import { Money } from "../../ui/Money";
import { ReportPage, Waterfall, type Cell } from "../../ui/templates";
import { percent, useMoney, useReportCrumbs } from "../fmt";
import { useReportsSource } from "../load";
import p from "../Pick.module.css";

function Stepper(p2: { prev: string | null;
  next: string | null; label: string }) {
  const { t } = useLocale();
  const link = (to: string | null, dir: "start" | "end", name: string) => {
    const icon = (
      <span className={dir === "start" ? p.flip : p.same}>
        <Icon name="chevronEnd" size={20} />
      </span>);
    return to === null
      ? <span className={`${p.step} ${p.off}`} aria-hidden="true">{icon}</span>
      : <a className={p.step} aria-label={name}
        href={hrefOf("reports", "variance", to)}>{icon}</a>;
  };
  return (
    <nav className={p.strip} aria-label={t("swReports.vrCompare")}>
      {link(p2.prev, "start", t("swReports.vrEarlier"))}
      <span className={p.label} aria-live="polite">{p2.label}</span>
      {link(p2.next, "end", t("swReports.vrLater"))}
    </nav>
  );
}

export function Variance(props: { rest: string[] }) {
  const src = useReportsSource();
  const crumbs = useReportCrumbs();
  const { m, signed } = useMoney();
  const { t } = useLocale();
  const keys = src.months.map((x) => x.month);
  const asked = keys.indexOf(props.rest[1] ?? "");
  const at = asked > 0 ? asked : keys.length - 1;
  const v = src.variance(keys[at]!, keys[at - 1]!);
  const rows: Cell[][] = v.drivers.map((d) => [d.label,
    d.people.join(", "), { fils: d.amount, signed: true }]);
  const short = (label: string): string => label.split(" ")[0] ?? label;
  // A cause opens the person it is about; one spread over several
  // people opens the report of its kind, else its first person.
  const { data } = useDemo();
  const personHref = (name: string | undefined): string | undefined => {
    const x = data.people.people().find((q) => q.name.en === name);
    return x === undefined ? undefined : hrefOf("people", x.id);
  };
  const rowHref = (r: number): string | undefined => {
    const d = v.drivers[r];
    if (d === undefined) return undefined;
    // Never this report itself: a cause named a "change" is not a page.
    const area = areaHref(d.label);
    return (d.people.length === 1 ? personHref(d.people[0]) : undefined)
      ?? (area?.startsWith(hrefOf("reports", "variance")) === true
        ? undefined : area) ?? personHref(d.people[0]);
  };
  return (
    <ReportPage framed crumbs={crumbs} title={t("swReports.vrTitle")}
      period=""
      meta={<Stepper label={t("swReports.vrStepper",
        { month: v.monthLabel, against: v.againstLabel })}
        prev={at > 1 ? keys[at - 1]! : null}
        next={at < keys.length - 1 ? keys[at + 1]! : null} />}
      figure={{ label: t("swReports.vrFigure",
        { pct: percent(v.grossChange, v.grossBefore) }), value: (
        <Money value={v.grossChange} signed tween={false} />),
      explanation: v.explanation, swap: v.month }}
      explain={(r, c) => c !== 2 ? undefined
        : r < v.drivers.length ? v.driverExplain[v.drivers[r]!.key]
          : v.explanation}
      chart={<Waterfall label={t("swReports.vrChart",
        { from: v.againstLabel, to: v.monthLabel })} steps={[
        { label: t("swReports.vrGross", { month: short(v.againstLabel) }),
          kind: "total",
          value: v.grossBefore },
        ...v.drivers.map((d) => ({ label: d.label, kind: "change" as const,
          value: d.amount })),
        { label: t("swReports.vrGross", { month: short(v.monthLabel) }),
          kind: "total",
          value: v.grossNow }]} />}
      columns={[{ label: t("swReports.vrColCause") },
        { label: t("swReports.shWho") },
        { label: t("swReports.vrChange"), end: true }]}
      rows={rows} rowHref={rowHref}
      total={[t("swReports.vrChange"), headcountText(v.headcountChange, t),
        { fils: v.grossChange, signed: true }]}
      csvName={`variance-${v.month}-against-${v.against}.csv`}
      note={t("swReports.vrNote", { before: m(v.grossBefore),
        now: m(v.grossNow), net: signed(v.netChange) })} />
  );
}

function headcountText(n: number, t: T): string {
  if (n === 0) return t("swReports.vrSame");
  return `${n > 0 ? "+" : MINUS}${t("swReports.otPeople",
    { count: Math.abs(n) })}`;
}
