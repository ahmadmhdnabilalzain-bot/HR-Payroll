import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const EinvoiceView = lazyNamed(
  () => import("./EinvoiceView"), "EinvoiceView");

export default defineUi({
  id: "einvoice",
  views: () => ({ einvoice: EinvoiceView }),
});
