import { defineUi } from "../kernel/ui";
import { BackFromLeave } from "./Page";

export default defineUi({
  id: "resume",
  views: () => ({ resume: BackFromLeave }),
});
