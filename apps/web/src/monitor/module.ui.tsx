import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const MonitorView = lazyNamed(
  () => import("./MonitorView"), "MonitorView");

export default defineUi({
  id: "monitor",
  views: () => ({ monitor: MonitorView }),
});
