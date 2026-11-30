import { defineUi } from "../kernel/ui";
import { BudgetsView } from "./BudgetsView";

export default defineUi({
  id: "budgets",
  views: () => ({ budgets: BudgetsView }),
});
