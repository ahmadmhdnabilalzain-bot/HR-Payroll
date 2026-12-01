import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const CareersView = lazyNamed(
  () => import("./CareersView"), "CareersView");

export default defineUi({
  id: "postings",
  views: () => ({
    careers: CareersView,
  }),
});
