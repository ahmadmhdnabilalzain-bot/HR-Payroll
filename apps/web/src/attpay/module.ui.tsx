import { defineUi } from "../kernel/ui";
import { AttendancePay } from "./Page";

export default defineUi({
  id: "attpay",
  views: () => ({ attpay: AttendancePay }),
});
