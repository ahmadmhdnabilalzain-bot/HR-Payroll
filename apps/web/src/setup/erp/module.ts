import { defineModule } from "../../kernel/define";
import { AREAS as ERP_AREAS } from "../../nav/areas/erp";

export default defineModule({
  id: "setup-erp",
  areas: () => [{ group: "erp", areas: ERP_AREAS }],
});
