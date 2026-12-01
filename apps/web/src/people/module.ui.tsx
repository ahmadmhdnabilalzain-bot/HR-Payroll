import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const People = lazyNamed(
  () => import("./People"), "People");

export default defineUi({
  id: "people",
  views: () => ({
    people: People,
  }),
});
