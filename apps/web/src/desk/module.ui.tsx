import { defineUi } from "../kernel/ui";
import { DeskRouter } from "./DeskRouter";

export default defineUi({
  id: "desk",
  views: () => ({ desk: DeskRouter }),
});
