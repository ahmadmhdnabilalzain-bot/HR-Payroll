import { defineUi } from "../kernel/ui";
import { AcctSplitEmployee, AcctSplitHr } from "./Page";

export default defineUi({
  id: "acct-split",
  views: () => ({ "acct-split": AcctSplitHr,
    "acct-split-me": AcctSplitEmployee }),
});
