import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const EntitiesView = lazyNamed(
  () => import("./EntitiesView"), "EntitiesView");

export default defineUi({
  id: "entities",
  views: () => ({ entities: EntitiesView }),
});
