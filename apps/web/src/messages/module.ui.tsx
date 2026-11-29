import { defineUi } from "../kernel/ui";
import { Messages } from "./Messages";

export default defineUi({
  id: "messages",
  views: () => ({
    messages: Messages,
  }),
});
