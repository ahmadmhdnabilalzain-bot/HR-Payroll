import { defineUi } from "../kernel/ui";
import { MessagingView } from "./MessagingView";

export default defineUi({
  id: "messaging-channel",
  views: () => ({ messaging: MessagingView }),
});
