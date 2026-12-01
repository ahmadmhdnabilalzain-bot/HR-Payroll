import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const PayablesView = lazyNamed(
  () => import("./PayablesView"), "PayablesView");

export default defineUi({
  id: "payables",
  views: () => ({ payables: PayablesView }),
});
