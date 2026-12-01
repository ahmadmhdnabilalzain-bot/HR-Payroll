import { defineUi } from "../kernel/ui";
import { NoticeView } from "./NoticeView";

export default defineUi({
  id: "notice-channels",
  views: () => ({ "notice-channels": NoticeView }),
});
