import { defineUi } from "../kernel/ui";
import { SelectivePayments } from "./Page";

export default defineUi({
  id: "selpay",
  views: () => ({ selpay: SelectivePayments }),
});
