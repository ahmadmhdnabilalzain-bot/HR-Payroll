import { defineUi } from "../kernel/ui";
import { Switches } from "./Switches";

export default defineUi({
  id: "feature-switch",
  views: () => ({ "feature-switches": Switches }),
});
