import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const ScheduleView = lazyNamed(
  () => import("./ScheduleView"), "ScheduleView");

export default defineUi({
  id: "schedule",
  views: () => ({ schedule: ScheduleView }),
});
