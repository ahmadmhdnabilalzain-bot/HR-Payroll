import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const WfhAgentView = lazyNamed(
  () => import("./WfhAgentView"), "WfhAgentView");

export default defineUi({
  id: "wfhagent",
  views: () => ({ "wfh-agent": WfhAgentView }),
});
