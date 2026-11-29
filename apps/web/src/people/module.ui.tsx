import { defineUi } from "../kernel/ui";
import { People } from "./People";

export default defineUi({
  id: "people",
  views: () => ({
    people: People,
  }),
});
