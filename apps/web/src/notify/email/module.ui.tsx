import { defineUi } from "../../kernel/ui";
import { lazyNamed } from "../../kernel/lazy";

const NotifyEmailView = lazyNamed(
  () => import("./View"), "NotifyEmailView");

export default defineUi({
  id: "notify-email",
  views: () => ({ "notify-email": NotifyEmailView }),
});
