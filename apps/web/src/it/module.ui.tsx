import { defineUi } from "../kernel/ui";
import { ItView } from "./ItView";

export default defineUi({
  id: "it",
  views: () => ({
    it: ItView,
  }),
});
