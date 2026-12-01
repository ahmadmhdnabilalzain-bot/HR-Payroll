import { defineUi } from "../kernel/ui";
import { PayRun } from "./PayRun";

/* The pay run's landing is the screen Home's primary action opens, so
 * it stays in the first load (a cold click must find it at once). Its
 * deeper steps are separate lazy views in their own modules. */
export default defineUi({
  id: "payrun",
  views: () => ({
    "pay-run": PayRun,
  }),
});
