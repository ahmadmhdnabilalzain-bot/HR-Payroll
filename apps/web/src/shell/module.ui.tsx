import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const SectionPage = lazyNamed(
  () => import("./SectionPage"), "SectionPage");

export default defineUi({
  id: "shell",
  views: () => ({
    s: SectionPage,
  }),
});
