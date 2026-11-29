import { defineModule } from "../../kernel/define";
import {
  AREAS as SETUP_STRUCTURE_AREAS,
} from "../../nav/areas/setup-structure";

export default defineModule({
  id: "setup-structure",
  areas: () => [{ group: "setup-structure", areas: SETUP_STRUCTURE_AREAS }],
});
