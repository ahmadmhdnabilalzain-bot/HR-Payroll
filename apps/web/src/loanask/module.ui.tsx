import { defineUi } from "../kernel/ui";
import { LoanAskView } from "./LoanAskView";

export default defineUi({
  id: "loanask",
  views: () => ({ loanask: LoanAskView }),
});
