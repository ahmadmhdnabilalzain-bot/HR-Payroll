import { Suspense, type ReactNode } from "react";
import { waitingCount } from "../demo/approvals";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { formatNumber } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { usePay } from "../pay/load";
import { Money } from "../ui/Money";
import { Sparkline } from "../reports/dash/Sparkline";
import { gmBoard, hrBoard } from "./board/tiles";
import s from "./Kpis.module.css";

/** Weeks the documents line looks ahead. */
const WEEKS = 8;

/**
 * Four facts under the spine, each a link to where it is made: people
 * on payroll (with the months' headcount as a hairline), held pay,
 * documents expiring in 30 days (the next eight weeks as a hairline)
 * and requests open. A tile without a real series draws no line
 * rather than an invented one. Amounts go through <Money/>, so Hide
 * amounts masks them.
 */
export function Kpis() {
  const { lang, t } = useLocale();
  const { data, state } = useDemo();
  const h = data.headline();
  const today = data.board.today();
  const docs = data.documents();
  const in30 = docs.filter((d) => d.daysLeft <= 30).length;
  const in60 = docs.filter((d) => d.daysLeft <= 60).length;
  const weekly = Array.from({ length: WEEKS }, (_, w) =>
    docs.filter((d) => d.daysLeft >= w * 7 && d.daysLeft < w * 7 + 7)
      .length);
  const tiles = state.role === "gm" ? gmBoard(data, state)
    : hrBoard(data, state);
  const asks = tiles.find((x) => x.id === "requests");
  const open = asks?.count ?? waitingCount(data, state);
  const n = (v: number): string => formatNumber(v, lang);
  return (
    <ul className={s.strip} aria-label={t("home.kpiLabel")}>
      <Tile href={hrefOf("people")} label={t("home.kpiStaff")}
        value={n(h.headcount)}
        sub={t("home.kpiStaffSub", { n: n(today.present) })}
        line={<Suspense fallback={null}><Headcount /></Suspense>} />
      <Tile href={hrefOf("pay-run", "fix")} label={t("home.kpiHeld")}
        value={<Money value={h.heldNetFils} size="lg" />}
        sub={t("home.kpiHeldSub", {
          count: h.headcount - h.sifPeople })}
        line={null} />
      <Tile href={tiles.find((x) => x.id === "documents")?.href ??
        hrefOf("people")} label={t("home.kpiDocs")}
        value={n(in30)} sub={t("home.kpiDocsSub", { n: n(in60) })}
        line={weekly.some((x) => x > 0)
          ? <Sparkline series={weekly} /> : null} />
      <Tile href={asks?.href ?? hrefOf("people")}
        label={t("home.kpiAsks")} value={n(open)}
        sub={asks?.worst ?? ""} line={null} />
    </ul>
  );
}

function Headcount() {
  const { runs } = usePay();
  const series = runs.map((r) => r.headcount);
  return series.length > 1 ? <Sparkline series={series} /> : null;
}

function Tile(p: { href: string; label: string; value: ReactNode;
  sub: string; line: ReactNode }) {
  return (
    <li className={s.tile}>
      <a className={s.link} href={p.href}>
        <span className={s.label}>{p.label}</span>
        <span className={s.row}>
          <span className={s.value}>{p.value}</span>
          <span className={s.line} aria-hidden="true">{p.line}</span>
        </span>
        <span className={s.sub}>{p.sub}</span>
      </a>
    </li>
  );
}
