import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const BillingView = lazyNamed(
  () => import("./BillingView"), "BillingView");

export default defineUi({
  id: "billing",
  views: () => ({ billing: BillingView }),
});
