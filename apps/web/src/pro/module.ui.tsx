import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const ProPortal = lazyNamed(
  () => import("./ProPortal"), "ProPortal");

export default defineUi({
  id: "pro",
  views: () => ({
    pro: ProPortal,
  }),
});
