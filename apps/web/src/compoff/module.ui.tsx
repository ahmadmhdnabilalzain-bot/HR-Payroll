import { defineUi } from "../kernel/ui";
import { CompOffView } from "./CompOffView";

export default defineUi({
  id: "compoff",
  views: () => ({ compoff: CompOffView }),
});
