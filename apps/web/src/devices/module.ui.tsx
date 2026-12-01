import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const DevicesView = lazyNamed(
  () => import("./DevicesView"), "DevicesView");

export default defineUi({
  id: "devices",
  views: () => ({
    devices: DevicesView,
  }),
});
