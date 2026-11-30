import { defineUi } from "../kernel/ui";
import { HireCostView } from "./HireCostView";

export default defineUi({
  id: "hirecost",
  views: () => ({ hirecost: HireCostView }),
});
