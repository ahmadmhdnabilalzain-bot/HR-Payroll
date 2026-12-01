import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const DocreadView = lazyNamed(
  () => import("./DocreadView"), "DocreadView");

export default defineUi({
  id: "docread",
  views: () => ({ docread: DocreadView }),
});
