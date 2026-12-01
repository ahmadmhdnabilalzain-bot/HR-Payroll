import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const MailMergeView = lazyNamed(
  () => import("./MailMergeView"), "MailMergeView");

export default defineUi({
  id: "mailmerge",
  views: () => ({ mailmerge: MailMergeView }),
});
