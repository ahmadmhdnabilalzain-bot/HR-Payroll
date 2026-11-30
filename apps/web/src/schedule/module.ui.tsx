import { defineUi } from "../kernel/ui";
import { ScheduleView } from "./ScheduleView";

export default defineUi({
  id: "schedule",
  views: () => ({ schedule: ScheduleView }),
});
