import { defineUi } from "../kernel/ui";
import { VerifyOrdersView } from "./VerifyOrdersView";

export default defineUi({
  id: "verifyorders",
  views: () => ({ "verify-orders": VerifyOrdersView }),
});
