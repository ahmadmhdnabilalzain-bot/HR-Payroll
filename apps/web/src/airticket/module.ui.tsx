import { defineUi } from "../kernel/ui";
import { AirticketView } from "./View";

export default defineUi({
  id: "airticket",
  views: () => ({ airticket: AirticketView }),
});
