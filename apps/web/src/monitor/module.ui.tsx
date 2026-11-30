import { defineUi } from "../kernel/ui";
import { MonitorView } from "./MonitorView";

export default defineUi({
  id: "monitor",
  views: () => ({ monitor: MonitorView }),
});
