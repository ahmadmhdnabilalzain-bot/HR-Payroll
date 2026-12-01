import { defineUi } from "../kernel/ui";
import { StreaksView } from "./StreaksView";

export default defineUi({
  id: "streaks",
  views: () => ({
    streaks: StreaksView,
  }),
});
