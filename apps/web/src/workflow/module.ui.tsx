import { defineUi } from "../kernel/ui";
import { WorkflowView } from "./WorkflowView";

export default defineUi({
  id: "workflow",
  views: () => ({ workflow: WorkflowView }),
});
