import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const MidMonthChange = lazyNamed(
  () => import("./Page"), "MidMonthChange");

export default defineUi({
  id: "midmonth",
  views: () => ({ midmonth: MidMonthChange }),
});
