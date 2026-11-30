import { defineUi } from "../kernel/ui";
import { TaxView } from "./TaxView";

export default defineUi({
  id: "taxreturns",
  views: () => ({ taxreturns: TaxView }),
});
