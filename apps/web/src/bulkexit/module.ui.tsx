import { defineUi } from "../kernel/ui";
import { BulkExitView } from "./View";

export default defineUi({
  id: "bulkexit",
  views: () => ({ bulkexit: BulkExitView }),
});
