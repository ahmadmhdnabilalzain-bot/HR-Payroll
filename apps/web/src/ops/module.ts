import { defineModule } from "../kernel/define";
import { AREAS as OPERATIONS_AREAS } from "../nav/areas/operations";

export default defineModule({
  id: "ops",
  areas: () => [{ group: "operations", areas: OPERATIONS_AREAS }],
});
