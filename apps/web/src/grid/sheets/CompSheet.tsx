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
  const { lang } = useLocale();
  const { state, dispatch } = useDemo();
  const mc = useMakerChecker();
  const hr = state.role === "hr";
  const open = (r: CompRow): boolean => hr && r.signedSteps === null &&
    r.noneReason === null;
  const cols: GridCol<CompRow>[] = [
    { key: "name", label: "Person", min: 170, grow: 1.4,
      text: (r) => r.name },
    { key: "dept", label: "Department", text: (r) => r.departmentText },
    { key: "rating", label: "Mid-year rating", text: (r) => r.ratingText },
    { key: "basic", label: "Basic now", end: true, sensitive: true,
      text: (r) => plainMoney(r.basic, lang) },
    { key: "allowed", label: "Steps allowed", end: true,
      text: (r) => r.noneReason !== null ? "None" : String(r.allowedSteps) },
    { key: STEPS, label: "Steps proposed", end: true, editable: open,
      text: (r) => r.signedSteps !== null ? String(r.signedSteps)
        : r.proposal === null ? "" : String(r.proposal.steps),
      show: (r, t) => t !== "" ? t : r.noneReason ?? (open(r) ? "" : "None"),
      check: (r, t) => {
        if (t.trim() === "") return null;
        const n = Number(t);
        if (!Number.isInteger(n) || n < 0) {
          return { message: "Use a whole number of steps, from 0." };
        }
        return n > r.allowedSteps ? { message: `The guideline allows ` +
          `${r.name} up to ${r.allowedSteps} ${r.allowedSteps === 1
            ? "step" : "steps"}.` } : null;
      } },
    { key: "status", label: "Status", text: (r) => r.signedSteps !== null
      ? "Signed off" : r.proposal !== null ? "Proposed"
        : r.noneReason !== null ? "No increase" : "Can propose" },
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
      return used > pool ? [`${name} has ${pool} ${pool === 1 ? "step"
        : "steps"} in its pool; this asks for ${used}.`] : [];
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
      lede="Type the steps to propose in the last editable column. Each
        person is held to their guideline and each department to its
        pool; the General manager signs the batch off."
      back={p.back}>
      <EditableGrid label="Compensation planning" rows={p.rows}
        rowId={(r) => r.employeeId} rowName={(r) => r.name} cols={cols}
        masked={amountsHidden(state)} readOnly={state.readOnly}
        checkAll={checkAll} onSave={onSave} toolbar={<DensityButton />} />
    </SheetPage>
  );
}
