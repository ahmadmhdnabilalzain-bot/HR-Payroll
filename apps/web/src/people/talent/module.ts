import { defineModule } from "../../kernel/define";
import { AREAS as PEOPLE_TALENT_AREAS } from "../../nav/areas/people-talent";

export default defineModule({
  id: "people-talent",
  areas: () => [{ group: "people-talent", areas: PEOPLE_TALENT_AREAS }],
});
