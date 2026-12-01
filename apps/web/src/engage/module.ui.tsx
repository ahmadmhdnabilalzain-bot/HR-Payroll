import { defineUi } from "../kernel/ui";
import { EngageView } from "./EngageView";
import { XtraSwitches } from "./xtra/Switches";

export default defineUi({
  id: "engage",
  views: () => ({ engage: EngageView, "engage-extras": XtraSwitches }),
});
