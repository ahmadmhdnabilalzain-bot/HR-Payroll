import { defineUi } from "../kernel/ui";
import { SwitchesRefused } from "./Refused";
import { Switches } from "./Switches";

export default defineUi({
  id: "feature-switch",
  views: () => ({ "feature-switches": Switches }),
  refusals: () => ({ "feature-switches": SwitchesRefused }),
});
