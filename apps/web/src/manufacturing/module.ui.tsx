import { defineUi } from "../kernel/ui";
import { MfgView } from "./MfgView";

export default defineUi({
  id: "manufacturing",
  views: () => ({ mfg: MfgView }),
});
