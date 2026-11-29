import { defineUi } from "../kernel/ui";
import { TimeRouter } from "./TimeRouter";

export default defineUi({
  id: "time",
  views: () => ({
    "time-off": TimeRouter,
  }),
});
