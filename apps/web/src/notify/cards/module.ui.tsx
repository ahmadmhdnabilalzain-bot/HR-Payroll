import { defineUi } from "../../kernel/ui";
import { ChatCards } from "./ChatCards";

export default defineUi({
  id: "notify-cards",
  views: () => ({ "notify-cards": ChatCards }),
});
