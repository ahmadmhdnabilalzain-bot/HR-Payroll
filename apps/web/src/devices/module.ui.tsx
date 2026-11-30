import { defineUi } from "../kernel/ui";
import { DevicesView } from "./DevicesView";

export default defineUi({
  id: "devices",
  views: () => ({
    devices: DevicesView,
  }),
});
