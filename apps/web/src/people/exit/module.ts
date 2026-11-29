import { defineModule } from "../../kernel/define";
import { AREAS as EXIT_FILES_AREAS } from "../../nav/areas/exit-files";

export default defineModule({
  id: "people-exit",
  areas: () => [{ group: "exit-files", areas: EXIT_FILES_AREAS }],
});
