import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const LeaveAdvView = lazyNamed(
  () => import("./LeaveAdvView"), "LeaveAdvView");

export default defineUi({
  id: "leaveadv",
  views: () => ({ leaveadv: LeaveAdvView }),
});
