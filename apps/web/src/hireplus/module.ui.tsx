import { defineUi } from "../kernel/ui";
import { HirePlusSwitches } from "./Switches";

export default defineUi({
  id: "hireplus",
  views: () => ({ "hire-extras": HirePlusSwitches }),
});
