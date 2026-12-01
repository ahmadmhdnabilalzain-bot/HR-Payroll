import { defineUi } from "../kernel/ui";
import { CandidateLinkView } from "./LinkView";

export default defineUi({
  id: "candidateportal",
  views: () => ({ candidate: CandidateLinkView }),
});
