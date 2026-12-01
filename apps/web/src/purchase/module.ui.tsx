import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const PurchaseView = lazyNamed(
  () => import("./PurchaseView"), "PurchaseView");

export default defineUi({
  id: "purchase",
  views: () => ({ purchase: PurchaseView }),
});
