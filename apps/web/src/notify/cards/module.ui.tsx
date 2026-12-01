import { defineUi } from "../../kernel/ui";
import { lazyNamed } from "../../kernel/lazy";

const ChatCards = lazyNamed(
  () => import("./ChatCards"), "ChatCards");

export default defineUi({
  id: "notify-cards",
  views: () => ({ "notify-cards": ChatCards }),
});
