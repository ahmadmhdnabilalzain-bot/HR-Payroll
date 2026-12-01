import { defineUi } from "../kernel/ui";
import { ForecastView } from "./ForecastView";

export default defineUi({
  id: "forecast",
  views: () => ({ forecast: ForecastView }),
});
