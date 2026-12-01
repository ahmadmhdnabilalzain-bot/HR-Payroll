import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const SelectivePayments = lazyNamed(
  () => import("./Page"), "SelectivePayments");

export default defineUi({
  id: "selpay",
  views: () => ({ selpay: SelectivePayments }),
});
