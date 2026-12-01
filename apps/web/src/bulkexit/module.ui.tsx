import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const BulkExitView = lazyNamed(
  () => import("./View"), "BulkExitView");

export default defineUi({
  id: "bulkexit",
  views: () => ({ bulkexit: BulkExitView }),
});
