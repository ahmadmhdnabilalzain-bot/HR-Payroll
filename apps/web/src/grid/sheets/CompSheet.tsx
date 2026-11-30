import type { ReactNode } from "react";
import type { Fils } from "@payroll/engine";
import type { MeritRow } from "../../reports/planning/source";
import { useMakerChecker } from "../../demo/makerChecker";
import type { PlanProposal } from "../../demo/planning-state";
import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import { amountsHidden } from "../../ui/mask";
import { EditableGrid, type GridCol, type SaveResult } from "../EditableGrid";
import type { Change } from "../model";
import { DensityButton, SheetPage } from "../SheetPage";
import { plainMoney } from "./shared";

export type CompRow = MeritRow & { proposal: PlanProposal | null;
  signedSteps: number | null };

const STEPS = "steps";

/**
 * Compensation planning as a spreadsheet: one editable column, the
 * steps HR proposes for each person, held to the same rules as the
 * Propose form (a whole number up to the guideline, and each
 * department's pool). Saving sends the proposals for the General
 * manager's sign-off; nothing becomes a salary change before that.
 */
export function CompSheet(p: { rows: CompRow[]; poolSteps: Record<string,
  number>; stepFils: Fils; back: ReactNode; title: string }) {
  const { lang, t: tr } = useLocale();
  const { state, dispatch } = useDemo();
  const mc = useMakerChecker();
  const hr = state.role === "hr";
  const open = (r: CompRow): boolean => hr && r.signedSteps === null &&
    r.noneReason === null;
  const cols: GridCol<CompRow>[] = [
    { key: "name", label: tr("swMisc.compColPerson"), min: 170, grow: 1.4,
      text: (r) => r.name },
    { key: "dept", label: tr("swMisc.compColDepartment"), text: (r) =>
      r.departmentText },
    { key: "rating", label: tr("swMisc.compColRating"), text: (r) =>
      r.ratingText },
    { key: "basic", label: tr("swMisc.compColBasic"), end: true, sensitive:
      true,
      text: (r) => plainMoney(r.basic, lang) },
    { key: "allowed", label: tr("swMisc.compColAllowed"), end: true,
      text: (r) => r.noneReason !== null ? tr("swMisc.compNone")
        : String(r.allowedSteps) },
    { key: STEPS, label: tr("swMisc.compColProposed"), end: true, editable:
      open,
      text: (r) => r.signedSteps !== null ? String(r.signedSteps)
        : r.proposal === null ? "" : String(r.proposal.steps),
      show: (r, t) => t !== "" ? t : r.noneReason ?? (open(r) ? ""
        : tr("swMisc.compNone")),
      check: (r, t) => {
        if (t.trim() === "") return null;
        const n = Number(t);
        if (!Number.isInteger(n) || n < 0) {
          return { message: tr("swMisc.compWholeNumber") };
        }
        return n > r.allowedSteps ? { message: tr("swMisc.compGuideline",
          { name: r.name, count: r.allowedSteps }) } : null;
      } },
    { key: "status", label: tr("swMisc.compColStatus"), text: (r) =>
      r.signedSteps !== null
      ? tr("swMisc.compSignedOff") : r.proposal !== null
        ? tr("swMisc.compProposed") : r.noneReason !== null
          ? tr("swMisc.compNoIncrease") : tr("swMisc.compCanPropose") },
  ];

  const stepsOf = (r: CompRow, edits: Map<string, number>): number =>
    r.signedSteps ?? edits.get(r.employeeId) ?? r.proposal?.steps ?? 0;
  const checkAll = (changes: Change[]): string[] => {
    const edits = new Map(changes.filter((c) => c.colKey === STEPS)
      .map((c) => [c.rowId, Number(c.text) || 0]));
    return Object.entries(p.poolSteps).flatMap(([dept, pool]) => {
      const used = p.rows.filter((r) => r.departmentId === dept)
        .reduce((n, r) => n + stepsOf(r, edits), 0);
      const name = p.rows.find((r) => r.departmentId === dept)
        ?.departmentText ?? dept;
      return used > pool ? [tr("swMisc.compPoolOver",
        { name, count: pool, used })] : [];
    });
  };
  const onSave = (changes: Change[]): SaveResult => {
    const mine = changes.filter((c) => c.colKey === STEPS);
    const before = new Map(p.rows.map((r) => [r.employeeId, r.proposal]));
    mine.forEach((c) => {
      const n = Number(c.text) || 0;
      dispatch({ type: "plan-set", employeeId: c.rowId, proposal: n === 0
        ? null : { steps: n, by: mc.makerId, role: state.role,
          on: mc.today } });
    });
    return { ok: true, message: `${mine.length} ${mine.length === 1
      ? "proposal" : "proposals"} saved, for ${mc.checker} to sign off.`,
    undo: () => mine.forEach((c) => dispatch({ type: "plan-set",
      employeeId: c.rowId, proposal: before.get(c.rowId) ?? null })) };
  };
  return (
    <SheetPage title={p.title}
      lede={tr("swMisc.compLede")}
      back={p.back}>
      <EditableGrid label={tr("swMisc.compPlanning")} rows={p.rows}
        rowId={(r) => r.employeeId} rowName={(r) => r.name} cols={cols}
        masked={amountsHidden(state)} readOnly={state.readOnly}
        checkAll={checkAll} onSave={onSave} toolbar={<DensityButton />} />
    </SheetPage>
  );
}
