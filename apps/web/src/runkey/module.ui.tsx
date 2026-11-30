import { defineUi } from "../kernel/ui";
import { StartRun } from "./Page";

export default defineUi({
  id: "runkey",
  views: () => ({ runkey: StartRun }),
});
