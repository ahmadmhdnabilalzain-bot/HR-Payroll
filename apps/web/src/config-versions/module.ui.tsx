import { defineUi } from "../kernel/ui";
import { ConfigVersionsView } from "./ConfigVersionsView";

export default defineUi({
  id: "config-versions",
  views: () => ({ "config-versions": ConfigVersionsView }),
});
