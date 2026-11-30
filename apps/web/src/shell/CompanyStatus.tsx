import { Suspense, use, type ReactNode } from "react";
import { PRODUCT_NAME } from "../brand";
import { useSignOut } from "../demo/actions";
import { decisionsFor } from "../demo/approvals";
import { loadTimeSource, peekTime } from "../demo/data/time-load";
import { runPhase, type RunPhase } from "../demo/derive";
import { payStage, type PayStage } from "../home/payStage";
import { salaryFile } from "../tenant/say";
import { CHAIRMAN } from "../demo/sign-in";
import { useDemo } from "../demo/state";
import { formatDayMonth } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { busBoard } from "../intel/ops/summary";
import { okrBoard } from "../okr/summary";
import { budgetRows } from "../people/hiring/model";
import {
  expiryCounts,
  governmentLetterCounts,
  urgentCount,
} from "../people/expiry/model";
import { complianceRows } from "../people/papers/model";
import { useReportsSource } from "../reports/load";
import { todayRows } from "../time/Today";
import b from "../ui/button.module.css";
import { Money } from "../ui/Money";
import { AmountsToggle } from "./TopBar";
import { Wordmark } from "./Wordmark";
import s from "./CompanyStatus.module.css";

const PHASE: Record<RunPhase, string> = {
  "bank-details": "HR is finishing bank details before sign-off",
  approve: "Waiting for the General manager's sign-off",
  file: "Signed off; the salary file is next",
  declined: "Sent back to HR by the General manager",
};

/** The run's line: once signed off, where the salary file stands. */
const phaseText = (phase: RunPhase, stage: PayStage): string =>
  phase !== "file" ? PHASE[phase]
    : stage === "paid" ? `Signed off; the ${salaryFile()} is paid`
      : stage === "issued" ? `Signed off; the ${salaryFile()} is issued`
        : PHASE.file;

function Tile(p: { label: string; value: ReactNode; sub: string;
  i: number }) {
  return (
    <li className={s.tile} style={{ "--i": p.i } as object}>
      <span className={s.label}>{p.label}</span>
      <span className={`${s.value} tabular`}>{p.value}</span>
      <span className={s.sub}>{p.sub}</span>
    </li>
  );
}

/**
 * The chairman's sign-in: one read-only board of the whole company,
 * from the same selectors as the product (no figure is typed). No
 * buttons that decide or change anything, and no links into pages
 * that do: underneath it reads as the General manager, with nothing to
 * click. Hide amounts (a display choice, not a decision) and Sign out
 * are the only controls.
 */
export default function CompanyStatus() {
  const { lang } = useLocale();
  const signOut = useSignOut();
  return (
    <main className={s.page}>
      <div className={s.inner}>
        <header className={s.top}>
          <Wordmark label={PRODUCT_NAME[lang]} height={18} />
          <span className={s.who}>
            {`Signed in as ${CHAIRMAN.name[lang]}, ${CHAIRMAN.job[lang]}`}
          </span>
          <AmountsToggle />
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={signOut}>Sign out</button>
        </header>
        <h1 className={s.title}>Company status</h1>
        <p className={s.lede}>Read only: the whole company as it stands
          now. Decisions stay with the General manager and HR.</p>
        <Suspense fallback={<p className={s.lede}>Loading the figures</p>}>
          <Board />
        </Suspense>
      </div>
    </main>
  );
}

function Board() {
  const { data, state } = useDemo();
  const { lang } = useLocale();
  use(loadTimeSource());
  const reports = useReportsSource();
  const time = peekTime();
  const cal = data.payCalendar();
  const heads = data.papers.nationalities();
  const today = time === null ? [] : todayRows(time,
    new Set(time.activeToday));
  const inToday = today.filter((r) => r.kind === "in" || r.kind === "late")
    .length;
  const late = today.filter((r) => r.kind === "late").length;
  const absent = today.filter((r) => r.kind === "absent" ||
    r.kind === "none").length;
  const budget = budgetRows(data, state);
  const totals = data.hiring.totals(budget);
  const openPos = budget.filter((r) => r.status !== "filled").length;
  const goals = data.team.goals();
  const atRisk = goals.filter((g) => g.status === "at-risk").length;
  const okr = okrBoard(data, state);
  const bus = busBoard(data, state, time);
  const docs = urgentCount(expiryCounts(data));
  const gm = decisionsFor(data, { ...state, role: "gm" }).length;
  const trail = reports.auditWith(state.auditAdded);
  const chain = state.auditCheck ?? trail.verify(null);
  const papers = expiryCounts(data);
  const gov = governmentLetterCounts(data, state);
  const attention = complianceRows(data, state).filter((r) =>
    r.attention).length;
  const heldN = data.heldIds().length;
  const runLine = phaseText(runPhase(data, state), payStage(state));
  const held = `${String(heldN)} ${heldN === 1 ? "person" : "people"}`;
  const probation = data.people.people().filter((p) =>
    p.status === "probation").length;
  const areas: { name: string; lead: string; line: string }[] = [
    { name: "Pay run", lead: runLine,
      line: `Payday ${formatDayMonth(cal.payday, lang)}; ` +
        `${held} held back.` },
    { name: "People", lead: `${String(heads.headcount)} on the payroll`,
      line: `${String(heads.uaeNationals)} UAE nationals; ` +
        `${String(probation)} on probation.` },
    { name: "Time and attendance", lead: `${String(inToday)} in today`,
      line: `${String(late)} late, ${String(absent)} absent or with ` +
        "no attendance logged." },
    { name: "Hiring", lead: `${String(openPos)} open positions`,
      line: `${String(totals.positions)} budgeted positions.` },
    { name: "Goals and performance", lead: `${String(atRisk)} at risk`,
      line: `Of ${String(goals.length)} goals and KPIs.` },
    { name: "Papers and expiries", lead: `${String(papers.total)} end ` +
      "within 90 days or have ended",
    line: `${String(papers.byBucket.expired)} expired; ` +
      `${String(gov.open)} government letters open.` },
    { name: "Compliance", lead: `${String(attention)} areas to check`,
      line: "From the compliance board; HR owns the follow-up." },
    { name: "Decisions", lead: `${String(gm)} open for the General ` +
      "manager", line: "Decided by the General manager, not here." },
    { name: "Audit and controls", lead: `${String(trail.rows.length)} ` +
      "audit entries",
    line: chain.ok ? "The chain checks out."
      : `Chain broken at entry ${String(chain.brokenAt)}.` },
  ];
  return (
    <>
    <ul className={s.grid}>
      <Tile i={0} label="Pay run" value={runLine}
        sub={`Payday ${formatDayMonth(cal.payday, lang)}`} />
      <Tile i={1} label="Headcount" value={heads.headcount}
        sub={`${String(heads.uaeNationals)} UAE nationals`} />
      <Tile i={2} label="Attendance today" value={inToday}
        sub={`${String(late)} late, ${String(absent)} absent or with ` +
          "no attendance logged"} />
      <Tile i={3} label="Open positions" value={openPos}
        sub="Budgeted, not yet filled" />
      <Tile i={4} label="Hiring budget left"
        value={<Money value={totals.left} size="sm" />}
        sub={`${String(totals.positions)} budgeted positions`} />
      <Tile i={5} label="Goals at risk" value={atRisk}
        sub={`of ${String(goals.length)} goals and KPIs`} />
      <Tile i={6} label="Documents expiring" value={docs}
        sub="Within 30 days or already ended" />
      <Tile i={7} label="Objectives at risk" value={okr.atRisk}
        sub={`of ${String(okr.total)} open key results (company and ` +
          "department)"} />
      {bus !== null && <Tile i={7} label="Held by one person or none"
        value={bus.single} sub={`of ${String(bus.total)} skills, signing ` +
          "rights and system roles listed"} />}
      {/* Government letters: no register in the demo yet, so no tile
        * (add one here when the register lands). */}
      <Tile i={8} label="Waiting on the General manager" value={gm}
        sub="Decisions for the GM to make" />
      <Tile i={9} label="Audit trail" value={trail.rows.length}
        sub={chain.ok ? "Entries; the chain checks out"
          : `Entries; chain broken at entry ${String(chain.brokenAt)}`} />
    </ul>
    <h2 className={s.head}>By area</h2>
    <p className={s.headLede}>The same figures, read area by area. Each is a
      view: nothing here can be changed or opened from this sign-in.</p>
    <ul className={s.grid} aria-label="Areas">
      {areas.map((a) => (
        <li key={a.name} className={s.area}>
          <h3>{a.name}</h3>
          <p className={s.lead}>{a.lead}</p>
          <p>{a.line}</p>
        </li>
      ))}
    </ul>
    </>
  );
}
