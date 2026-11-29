import { defineUi } from "../kernel/ui";
import { LedgerView } from "./LedgerView";

export default defineUi({
  id: "ledger",
  views: () => ({ ledger: LedgerView }),
});
