import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const CompOffView = lazyNamed(
  () => import("./CompOffView"), "CompOffView");

export default defineUi({
  id: "compoff",
  views: () => ({ compoff: CompOffView }),
});
