import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const LedgerView = lazyNamed(
  () => import("./LedgerView"), "LedgerView");

export default defineUi({
  id: "ledger",
  views: () => ({ ledger: LedgerView }),
});
