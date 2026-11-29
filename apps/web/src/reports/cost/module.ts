import { defineModule } from "../../kernel/define";
import { AREAS as COST_AREAS } from "../../nav/areas/cost";

export default defineModule({
  id: "reports-cost",
  areas: () => [{ group: "cost", areas: COST_AREAS }],
});
