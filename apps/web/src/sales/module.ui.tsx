import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const SalesView = lazyNamed(
  () => import("./SalesView"), "SalesView");

export default defineUi({
  id: "sales",
  views: () => ({ sales: SalesView }),
});
