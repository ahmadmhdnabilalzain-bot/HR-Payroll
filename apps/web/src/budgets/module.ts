import { audit, defineModule, slice } from "../kernel/define";
import { AREAS as BUDGETS_AREAS } from "./areas";
import { budgetsAudit } from "./audit";
import type { BudgetsSlice } from "./model";
import { BUDGETS_INITIAL } from "./model";
import {
  BUDGETS_TYPES,
  reduceBudgets,
  type BudgetsAction,
} from "./state";
import { budgetsNotes, budgetsTasks } from "./work";

declare module "../demo/state" {
  interface DemoState extends BudgetsSlice {}
  interface ActionMap { budgets: BudgetsAction }
  interface SectionMap { budgets: true }
}

const TYPES = Object.fromEntries(BUDGETS_TYPES.map((t) => [t, true])) as
  Record<BudgetsAction["type"], true>;

export default defineModule({
  id: "budgets",
  title: "Budgets",
  sections: ["budgets"],
  slices: () => [
    slice<BudgetsAction>({ id: "budgets",
      initial: { budgets: BUDGETS_INITIAL }, types: TYPES,
      reduce: reduceBudgets }),
  ],
  areas: () => [{ group: "budgets", areas: BUDGETS_AREAS }],
  audit: () => [
    audit<BudgetsAction>(TYPES, (a, c) => budgetsAudit(a, c)),
  ],
  notes: () => [
    { id: "budgets", place: "main",
      provide: (d, s) => budgetsNotes(d, s) },
  ],
  tasks: () => [
    { id: "budgets", provide: (d, s) => budgetsTasks(d, s) },
  ],
});
