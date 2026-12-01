import { defineUi } from "../../kernel/ui";
import { PipView } from "./PipView";

export default defineUi({
  id: "perf-pip",
  views: () => ({ "perf-pip": PipView }),
});
