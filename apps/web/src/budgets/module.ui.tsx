import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const BudgetsView = lazyNamed(
  () => import("./BudgetsView"), "BudgetsView");

export default defineUi({
  id: "budgets",
  views: () => ({ budgets: BudgetsView }),
});
