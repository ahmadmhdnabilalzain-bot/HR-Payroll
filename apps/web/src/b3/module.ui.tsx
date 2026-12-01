import { defineUi } from "../kernel/ui";
import { B3Switches } from "./Switches";

export default defineUi({
  id: "b3-optional",
  views: () => ({ "b3-extras": B3Switches }),
});
