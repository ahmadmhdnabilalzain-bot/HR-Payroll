import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const MessagingView = lazyNamed(
  () => import("./MessagingView"), "MessagingView");

export default defineUi({
  id: "messaging-channel",
  views: () => ({ messaging: MessagingView }),
});
