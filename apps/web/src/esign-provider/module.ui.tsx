import { defineUi } from "../kernel/ui";
import { EsignProviderView } from "./View";

export default defineUi({
  id: "esign-provider",
  views: () => ({ "esign-provider": EsignProviderView }),
});
