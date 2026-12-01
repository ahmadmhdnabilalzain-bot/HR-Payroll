import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const Messages = lazyNamed(
  () => import("./Messages"), "Messages");

export default defineUi({
  id: "messages",
  views: () => ({
    messages: Messages,
  }),
});
