import { defineUi } from "../kernel/ui";
import { MeetingsView } from "./MeetingsView";

export default defineUi({
  id: "meetings",
  views: () => ({ meetings: MeetingsView }),
});
