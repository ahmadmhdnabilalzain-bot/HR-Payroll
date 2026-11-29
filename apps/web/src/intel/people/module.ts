import { defineModule } from "../../kernel/define";
import { AREAS as INTEL_PEOPLE_AREAS } from "../../nav/areas/intel-people";

export default defineModule({
  id: "intel-people",
  areas: () => [{ group: "intel-people", areas: INTEL_PEOPLE_AREAS }],
});
