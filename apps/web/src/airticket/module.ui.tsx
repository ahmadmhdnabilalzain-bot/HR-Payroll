import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const AirticketView = lazyNamed(
  () => import("./View"), "AirticketView");

export default defineUi({
  id: "airticket",
  views: () => ({ airticket: AirticketView }),
});
