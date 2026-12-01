import { defineUi } from "../kernel/ui";
import { CandidatePage } from "./Page";

export default defineUi({
  id: "candidateportal",
  views: () => ({ candidate: CandidatePage }),
});
