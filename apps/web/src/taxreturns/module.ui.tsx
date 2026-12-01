import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const TaxView = lazyNamed(
  () => import("./TaxView"), "TaxView");

export default defineUi({
  id: "taxreturns",
  views: () => ({ taxreturns: TaxView }),
});
