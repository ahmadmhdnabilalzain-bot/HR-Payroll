import { defineUi } from "../kernel/ui";
import { RoleFix } from "./RoleFix";
import { RolesView } from "./RolesView";

export default defineUi({
  id: "regulated-roles",
  views: () => ({ "regulated-roles": RolesView }),
  fixes: () => ({ regrole: (f) => <RoleFix f={f} /> }),
});
