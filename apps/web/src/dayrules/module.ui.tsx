import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const DayrulesView = lazyNamed(
  () => import("./View"), "DayrulesView");

export default defineUi({
  id: "dayrules",
  views: () => ({ dayrules: DayrulesView }),
});
