import { defineUi } from "../kernel/ui";
import { JobBoards } from "./JobBoards";

export default defineUi({
  id: "jobboards",
  views: () => ({ "job-boards": JobBoards }),
});
