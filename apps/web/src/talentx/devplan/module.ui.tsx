import { defineUi } from "../../kernel/ui";
import { DevplanView } from "./DevplanView";

export default defineUi({
  id: "talentx-devplan",
  views: () => ({ "talent-devplan": DevplanView }),
});
