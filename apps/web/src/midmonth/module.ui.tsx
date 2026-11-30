import { defineUi } from "../kernel/ui";
import { MidMonthChange } from "./Page";

export default defineUi({
  id: "midmonth",
  views: () => ({ midmonth: MidMonthChange }),
});
