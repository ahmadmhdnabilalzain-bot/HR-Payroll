import { defineUi } from "../kernel/ui";
import { RoleFix } from "./RoleFix";
import { lazyNamed } from "../kernel/lazy";

const RolesView = lazyNamed(
  () => import("./RolesView"), "RolesView");

export default defineUi({
  id: "regulated-roles",
  views: () => ({ "regulated-roles": RolesView }),
  fixes: () => ({ regrole: (f) => <RoleFix f={f} /> }),
});
