import { defineUi } from "../kernel/ui";
import { TrailView } from "./TrailView";

export default defineUi({
  id: "locationtrail",
  views: () => ({
    trail: TrailView,
  }),
});
