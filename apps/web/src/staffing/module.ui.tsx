import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const StaffingView = lazyNamed(
  () => import("./Staffing"), "StaffingView");

export default defineUi({
  id: "staffing",
  views: () => ({ staffing: StaffingView }),
});
