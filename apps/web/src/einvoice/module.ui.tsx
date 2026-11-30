import { defineUi } from "../kernel/ui";
import { EinvoiceView } from "./EinvoiceView";

export default defineUi({
  id: "einvoice",
  views: () => ({ einvoice: EinvoiceView }),
});
