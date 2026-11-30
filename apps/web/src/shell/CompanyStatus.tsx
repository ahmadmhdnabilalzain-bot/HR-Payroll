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
  const { lang, t } = useLocale();
  const signOut = useSignOut();
  return (
    <main className={s.page}>
      <div className={s.inner}>
        <header className={s.top}>
          <Wordmark label={PRODUCT_NAME[lang]} height={18} />
          <span className={s.who}>
            {t("swMisc.csSignedIn", { name: CHAIRMAN.name[lang],
              job: CHAIRMAN.job[lang] })}
          </span>
          <AmountsToggle />
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={signOut}>{t("swMisc.csSignOut")}</button>
        </header>
        <h1 className={s.title}>{t("swMisc.csTitle")}</h1>
        <p className={s.lede}>{t("swMisc.csLede")}</p>
        <Suspense fallback={<p className={s.lede}>
          {t("swMisc.csLoading")}</p>}>
          <Board />
        </Suspense>
      </div>
    </main>
  );
}

function Board() {
  const { data, state } = useDemo();
  const { lang, t } = useLocale();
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
  const held = t("swMisc.csHeld", { count: heldN });
  const probation = data.people.people().filter((p) =>
    p.status === "probation").length;
  const areas: { name: string; lead: string; line: string }[] = [
    { name: t("swMisc.csPayRun"), lead: runLine,
      line: t("swMisc.csPayRunLine",
        { date: formatDayMonth(cal.payday, lang), held }) },
    { name: t("swMisc.csPeople"),
      lead: t("swMisc.csOnPayroll", { count: heads.headcount }),
      line: t("swMisc.csPeopleLine", { nationals: heads.uaeNationals,
        probation }) },
    { name: t("swMisc.csTime"),
      lead: t("swMisc.csInToday", { count: inToday }),
      line: t("swMisc.csTimeLine", { late, absent }) },
    { name: t("swMisc.csHiring"),
      lead: t("swMisc.csOpenPositions", { count: openPos }),
      line: t("swMisc.csBudgeted", { count: totals.positions }) },
    { name: t("swMisc.csGoals"),
      lead: t("swMisc.csAtRisk", { count: atRisk }),
      line: t("swMisc.csOfGoals", { count: goals.length }) },
    { name: t("swMisc.csPapers"),
      lead: t("swMisc.csPapersLead", { count: papers.total }),
      line: t("swMisc.csPapersLine", { expired: papers.byBucket.expired,
        open: gov.open }) },
    { name: t("swMisc.csCompliance"),
      lead: t("swMisc.csAreasToCheck", { count: attention }),
      line: t("swMisc.csComplianceLine") },
    { name: t("swMisc.csDecisions"),
      lead: t("swMisc.csOpenForGm", { count: gm }),
      line: t("swMisc.csDecisionsLine") },
    { name: t("swMisc.csAudit"),
      lead: t("swMisc.csAuditEntries", { count: trail.rows.length }),
      line: chain.ok ? t("swMisc.csChainOk") : t("swMisc.csChainBroken",
        { entry: String(chain.brokenAt) }) },
  ];
  return (
    <>
    <ul className={s.grid}>
      <Tile i={0} label={t("swMisc.csPayRun")} value={runLine}
        sub={t("swMisc.csTilePayday",
          { date: formatDayMonth(cal.payday, lang) })} />
      <Tile i={1} label={t("swMisc.csHeadcount")} value={heads.headcount}
        sub={t("swMisc.csNationals", { count: heads.uaeNationals })} />
      <Tile i={2} label={t("swMisc.csAttendance")} value={inToday}
        sub={t("swMisc.csTileTime", { late, absent })} />
      <Tile i={3} label={t("swMisc.csOpenPos")} value={openPos}
        sub={t("swMisc.csNotFilled")} />
      <Tile i={4} label={t("swMisc.csBudgetLeft")}
        value={<Money value={totals.left} size="sm" />}
        sub={t("swMisc.csTileBudgeted", { count: totals.positions })} />
      <Tile i={5} label={t("swMisc.csGoalsAtRisk")} value={atRisk}
        sub={t("swMisc.csTileOfGoals", { count: goals.length })} />
      <Tile i={6} label={t("swMisc.csDocsExpiring")} value={docs}
        sub={t("swMisc.csWithin30")} />
      <Tile i={7} label={t("swMisc.csObjAtRisk")} value={okr.atRisk}
        sub={t("swMisc.csOfKeyResults", { count: okr.total })} />
      {bus !== null && <Tile i={7} label={t("swMisc.csHeldByOne")}
        value={bus.single}
        sub={t("swMisc.csOfSkills", { count: bus.total })} />}
      {/* Government letters: no register in the demo yet, so no tile
        * (add one here when the register lands). */}
      <Tile i={8} label={t("swMisc.csWaitingGm")} value={gm}
        sub={t("swMisc.csGmDecisions")} />
      <Tile i={9} label={t("swMisc.csAuditTrail")} value={trail.rows.length}
        sub={chain.ok ? t("swMisc.csTileChainOk")
          : t("swMisc.csTileChainBroken",
            { entry: String(chain.brokenAt) })} />
    </ul>
    <h2 className={s.head}>{t("swMisc.csByArea")}</h2>
    <p className={s.headLede}>{t("swMisc.csByAreaLede")}</p>
    <ul className={s.grid} aria-label={t("swMisc.csAreas")}>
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
