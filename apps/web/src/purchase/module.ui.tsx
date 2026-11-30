import { defineUi } from "../kernel/ui";
import { PurchaseView } from "./PurchaseView";

export default defineUi({
  id: "purchase",
  views: () => ({ purchase: PurchaseView }),
});
