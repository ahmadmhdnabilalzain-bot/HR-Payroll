import { defineUi } from "../kernel/ui";
import { SubsView } from "./SubsView";

export default defineUi({
  id: "subscriptions",
  views: () => ({ subscriptions: SubsView }),
});
