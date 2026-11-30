import { defineUi } from "../../kernel/ui";
import { AssessView } from "./AssessView";

export default defineUi({
  id: "talentx-assess",
  views: () => ({ "talent-assess": AssessView }),
});
