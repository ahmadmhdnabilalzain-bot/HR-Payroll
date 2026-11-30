import { defineUi } from "../kernel/ui";
import { EntitiesView } from "./EntitiesView";

export default defineUi({
  id: "entities",
  views: () => ({ entities: EntitiesView }),
});
