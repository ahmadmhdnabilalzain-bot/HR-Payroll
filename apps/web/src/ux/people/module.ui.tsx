import { defineUi } from "../../kernel/ui";
import { PeopleUxView } from "./PeopleUxView";

export default defineUi({
  id: "uxpeople",
  views: () => ({ uxpeople: PeopleUxView }),
});
