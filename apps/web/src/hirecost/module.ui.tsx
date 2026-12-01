import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const HireCostView = lazyNamed(
  () => import("./HireCostView"), "HireCostView");

export default defineUi({
  id: "hirecost",
  views: () => ({ hirecost: HireCostView }),
});
