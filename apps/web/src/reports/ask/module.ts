import { defineModule } from "../../kernel/define";
import { AREAS as ASK_AREAS } from "../../nav/areas/ask";

export default defineModule({
  id: "reports-ask",
  areas: () => [{ group: "ask", areas: ASK_AREAS }],
});
