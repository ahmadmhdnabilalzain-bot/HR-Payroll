import { defineUi } from "../../kernel/ui";
import { Switches } from "./Switches";

export default defineUi({
  id: "talentx-switch",
  views: () => ({ "talent-extras": Switches }),
});
