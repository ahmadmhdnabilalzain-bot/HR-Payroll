import { defineUi } from "../kernel/ui";
import { EinvxView } from "./EinvxView";

export default defineUi({
  id: "einvx",
  views: () => ({ einvx: EinvxView }),
});
