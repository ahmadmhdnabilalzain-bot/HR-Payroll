import { defineUi } from "../kernel/ui";
import { EngageView } from "./EngageView";

export default defineUi({
  id: "engage",
  views: () => ({ engage: EngageView }),
});
