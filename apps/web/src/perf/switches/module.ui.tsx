import { defineUi } from "../../kernel/ui";
import { PerfSwitches } from "./Switches";

export default defineUi({
  id: "perf-switches",
  views: () => ({ "perf-extras": PerfSwitches }),
});
