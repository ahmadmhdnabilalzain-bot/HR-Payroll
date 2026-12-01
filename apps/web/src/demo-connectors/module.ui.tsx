import { defineUi } from "../kernel/ui";
import { DemoConnectorsView } from "./DemoConnectorsView";

export default defineUi({
  id: "demo-connectors",
  views: () => ({ "demo-connectors": DemoConnectorsView }),
});
