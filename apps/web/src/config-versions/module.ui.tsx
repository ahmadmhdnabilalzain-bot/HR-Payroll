import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const ConfigVersionsView = lazyNamed(
  () => import("./ConfigVersionsView"), "ConfigVersionsView");

export default defineUi({
  id: "config-versions",
  views: () => ({ "config-versions": ConfigVersionsView }),
});
