import { defineUi } from "../kernel/ui";
import { LeaveAdvView } from "./LeaveAdvView";

export default defineUi({
  id: "leaveadv",
  views: () => ({ leaveadv: LeaveAdvView }),
});
