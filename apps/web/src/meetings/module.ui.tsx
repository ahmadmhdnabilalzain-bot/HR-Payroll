import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const MeetingsView = lazyNamed(
  () => import("./MeetingsView"), "MeetingsView");

export default defineUi({
  id: "meetings",
  views: () => ({ meetings: MeetingsView }),
});
