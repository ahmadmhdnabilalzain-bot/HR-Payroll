import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const PayRun = lazyNamed(
  () => import("./PayRun"), "PayRun");

export default defineUi({
  id: "payrun",
  views: () => ({
    "pay-run": PayRun,
  }),
});
