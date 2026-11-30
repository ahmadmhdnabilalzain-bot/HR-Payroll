import { defineUi } from "../kernel/ui";
import { WfhAgentView } from "./WfhAgentView";

export default defineUi({
  id: "wfhagent",
  views: () => ({ "wfh-agent": WfhAgentView }),
});
