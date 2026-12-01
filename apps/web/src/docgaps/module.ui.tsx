import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const DocGapsView = lazyNamed(
  () => import("./DocGapsView"), "DocGapsView");

export default defineUi({
  id: "docgaps",
  views: () => ({ docgaps: DocGapsView }),
});
