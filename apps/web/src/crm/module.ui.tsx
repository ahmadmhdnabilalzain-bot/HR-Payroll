import { defineUi } from "../kernel/ui";
import { CrmView } from "./CrmView";

export default defineUi({
  id: "crm",
  views: () => ({ crm: CrmView }),
});
