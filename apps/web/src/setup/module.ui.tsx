import { defineUi } from "../kernel/ui";
import { Setup } from "./Setup";

export default defineUi({
  id: "setup",
  views: () => ({
    setup: Setup,
  }),
});
