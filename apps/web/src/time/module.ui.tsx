import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const TimeRouter = lazyNamed(
  () => import("./TimeRouter"), "TimeRouter");

export default defineUi({
  id: "time",
  views: () => ({
    "time-off": TimeRouter,
  }),
});
