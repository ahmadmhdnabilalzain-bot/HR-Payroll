import { defineUi } from "../kernel/ui";
import { InsightsView } from "./InsightsView";

export default defineUi({
  id: "insights",
  views: () => ({ insights: InsightsView }),
});
