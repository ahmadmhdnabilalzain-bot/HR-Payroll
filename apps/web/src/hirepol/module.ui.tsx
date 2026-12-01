import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const HirePolView = lazyNamed(
  () => import("./HirePolView"), "HirePolView");

export default defineUi({
  id: "hirepol",
  views: () => ({ hirepol: HirePolView }),
});
