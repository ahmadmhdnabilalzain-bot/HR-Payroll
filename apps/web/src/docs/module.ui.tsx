import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const DocPage = lazyNamed(
  () => import("./DocPage"), "DocPage");

export default defineUi({
  id: "docs",
  views: () => ({
    doc: DocPage,
  }),
});
