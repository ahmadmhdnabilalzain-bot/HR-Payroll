import { defineUi } from "../../kernel/ui";
import { NotifyEmailView } from "./View";

export default defineUi({
  id: "notify-email",
  views: () => ({ "notify-email": NotifyEmailView }),
});
