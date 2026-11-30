import { defineUi } from "../kernel/ui";
import { StaffingView } from "./Staffing";

export default defineUi({
  id: "staffing",
  views: () => ({ staffing: StaffingView }),
});
