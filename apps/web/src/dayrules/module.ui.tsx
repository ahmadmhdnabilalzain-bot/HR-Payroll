import { defineUi } from "../kernel/ui";
import { DayrulesView } from "./View";

export default defineUi({
  id: "dayrules",
  views: () => ({ dayrules: DayrulesView }),
});
