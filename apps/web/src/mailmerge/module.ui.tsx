import { defineUi } from "../kernel/ui";
import { MailMergeView } from "./MailMergeView";

export default defineUi({
  id: "mailmerge",
  views: () => ({ mailmerge: MailMergeView }),
});
