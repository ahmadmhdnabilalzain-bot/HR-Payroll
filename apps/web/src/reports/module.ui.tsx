import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const Reports = lazyNamed(
  () => import("./Reports"), "Reports");

export default defineUi({
  id: "reports",
  views: () => ({
    reports: Reports,
  }),
});
