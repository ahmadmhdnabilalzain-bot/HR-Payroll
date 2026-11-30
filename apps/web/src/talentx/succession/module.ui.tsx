import { defineUi } from "../../kernel/ui";
import { SuccessionView } from "./SuccessionView";

export default defineUi({
  id: "talentx-succession",
  views: () => ({ "talent-succession": SuccessionView }),
});
