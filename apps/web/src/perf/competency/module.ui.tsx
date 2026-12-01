import { defineUi } from "../../kernel/ui";
import { CompetencyView } from "./View";

export default defineUi({
  id: "perf-competency",
  views: () => ({ "perf-competency": CompetencyView }),
});
