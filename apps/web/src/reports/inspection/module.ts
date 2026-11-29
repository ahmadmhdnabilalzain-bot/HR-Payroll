import { defineModule } from "../../kernel/define";
import { AREAS as AUDIT_ROOM_AREAS } from "../../nav/areas/audit-room";

export default defineModule({
  id: "reports-inspection",
  areas: () => [{ group: "audit-room", areas: AUDIT_ROOM_AREAS }],
});
