import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const IntranetView = lazyNamed(
  () => import("./IntranetView"), "IntranetView");

export default defineUi({
  id: "intranet",
  views: () => ({ intranet: IntranetView }),
});
