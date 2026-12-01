import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const WorkflowView = lazyNamed(
  () => import("./WorkflowView"), "WorkflowView");

export default defineUi({
  id: "workflow",
  views: () => ({ workflow: WorkflowView }),
});
