import { defineUi } from "../kernel/ui";
import { BillingView } from "./BillingView";

export default defineUi({
  id: "billing",
  views: () => ({ billing: BillingView }),
});
