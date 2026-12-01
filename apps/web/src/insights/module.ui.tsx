import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const InsightsView = lazyNamed(
  () => import("./InsightsView"), "InsightsView");

export default defineUi({
  id: "insights",
  views: () => ({ insights: InsightsView }),
});
