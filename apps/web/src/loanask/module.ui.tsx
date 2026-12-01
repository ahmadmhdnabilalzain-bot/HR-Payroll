import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const LoanAskView = lazyNamed(
  () => import("./LoanAskView"), "LoanAskView");

export default defineUi({
  id: "loanask",
  views: () => ({ loanask: LoanAskView }),
});
