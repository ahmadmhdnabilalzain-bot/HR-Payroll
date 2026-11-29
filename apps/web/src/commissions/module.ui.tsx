import { defineUi } from "../kernel/ui";
import { CommissionsView } from "./CommissionsView";
import { StatementFix } from "./StatementFix";

export default defineUi({
  id: "commissions",
  views: () => ({ commissions: CommissionsView }),
  fixes: () => ({ commissions: (f) => <StatementFix f={f} /> }),
});
