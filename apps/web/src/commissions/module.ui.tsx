import { defineUi } from "../kernel/ui";
import { StatementFix } from "./StatementFix";
import { lazyNamed } from "../kernel/lazy";

const CommissionsView = lazyNamed(
  () => import("./CommissionsView"), "CommissionsView");

export default defineUi({
  id: "commissions",
  views: () => ({ commissions: CommissionsView }),
  fixes: () => ({ commissions: (f) => <StatementFix f={f} /> }),
});
