import { defineUi } from "../kernel/ui";
import { PayRun } from "./PayRun";

export default defineUi({
  id: "payrun",
  views: () => ({
    "pay-run": PayRun,
  }),
});
