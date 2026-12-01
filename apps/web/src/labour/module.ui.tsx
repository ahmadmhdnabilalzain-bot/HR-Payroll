import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const LabourView = lazyNamed(
  () => import("./LabourView"), "LabourView");

export default defineUi({
  id: "labour",
  views: () => ({ labour: LabourView }),
});
