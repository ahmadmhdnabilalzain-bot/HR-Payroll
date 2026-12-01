import { defineUi } from "../kernel/ui";
import { Switches } from "./Switches";

export default defineUi({
  id: "finance-switch",
  views: () => ({ "fin-switch": Switches }),
});
