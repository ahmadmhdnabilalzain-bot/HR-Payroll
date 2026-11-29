import { defineUi } from "../kernel/ui";
import { DocPage } from "./DocPage";

export default defineUi({
  id: "docs",
  views: () => ({
    doc: DocPage,
  }),
});
