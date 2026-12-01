import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const AttendancePay = lazyNamed(
  () => import("./Page"), "AttendancePay");

export default defineUi({
  id: "attpay",
  views: () => ({ attpay: AttendancePay }),
});
