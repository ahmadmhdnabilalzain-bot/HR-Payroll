import { defineUi } from "../kernel/ui";
import { CareersView } from "./CareersView";

export default defineUi({
  id: "postings",
  views: () => ({
    careers: CareersView,
  }),
});
