import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const Setup = lazyNamed(
  () => import("./Setup"), "Setup");

export default defineUi({
  id: "setup",
  views: () => ({
    setup: Setup,
  }),
});
